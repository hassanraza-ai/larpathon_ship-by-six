// First Mate: build a sparse visibility graph, route around reefs and optional cargo,
// then solve the small ordered delivery problem for every possible cut decision.
import {dist,extras,essentials,speed,W,H,clamp} from './sea.mjs'
function clear(a,b,obstacles){
  const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy||1
  for(const o of obstacles){
    const t=clamp(((o.x-a.x)*dx+(o.y-a.y)*dy)/l,0,1)
    const x=a.x+dx*t-o.x,y=a.y+dy*t-o.y
    if(x*x+y*y<o.r*o.r)return false
  }
  return true
}
function graph(s,avoid){
  const targets=[...s.items.filter(i=>!i.extra&&i.state==='sea'),s.port]
  const obs=s.islands.map(i=>({...i,r:i.r+16.99999}))
  if(avoid)for(const c of s.items)if(c.extra&&c.state==='sea')obs.push({...c,r:36})
  const nodes=[...targets]
  for(const o of obs){
    const count=o.r>40?14:10
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count,r=o.r/Math.cos(Math.PI/count)+4
      const p={x:o.x+r*Math.cos(a),y:o.y+r*Math.sin(a)}
      if(p.x>=23&&p.x<=W-23&&p.y>=23&&p.y<=H-23&&clear(p,p,obs))nodes.push(p)
    }
  }
  const edges=nodes.map(()=>[])
  nodes.forEach((a,i)=>{
    for(let j=0;j<i;j++)if(clear(a,nodes[j],obs)){
      const len=dist(a,nodes[j]);edges[i].push([j,len]);edges[j].push([i,len])
    }
  })
  // Run Dijkstra backwards from each destination. Reuse these trees while steering.
  const trees=targets.map((_,source)=>{
    const cost=nodes.map(()=>Infinity),next=nodes.map(()=>-1),done=new Set()
    cost[source]=0
    while(true){
      let u=-1,min=Infinity
      for(let i=0;i<nodes.length;i++)if(!done.has(i)&&cost[i]<min){u=i;min=cost[i]}
      if(u<0)break
      done.add(u)
      for(const [v,d] of edges[u])if(min+d<cost[v]){cost[v]=min+d;next[v]=u}
    }
    return {cost,next}
  })
  return {targets,nodes,trees,obs}
}
function leg(g,a,to){
  const {cost,next}=g.trees[to]
  let best=Infinity,index=-1
  g.nodes.forEach((p,i)=>{
    const d=dist(a,p)+cost[i]
    if(d<best&&clear(a,p,g.obs)){best=d;index=i}
  })
  const path=[]
  for(let i=index;i>=0;i=next[i])path.push(g.nodes[i])
  return {distance:best,path}
}
function orders(ids){
  return ids.length?ids.flatMap(id=>orders(ids.filter(i=>i!==id)).map(rest=>[id,...rest])):[[]]
}
export function plan(s){
  const key=s.items.map(i=>i.state[0]).join('')
  if(s.nav?.key!==key)s.nav={key,safe:graph(s,true)}
  let g=s.nav.safe
  function solve(){
    const dock=g.targets.length-1, routes=orders(Array.from({length:dock},(_,i)=>i))
    const legs=[s.boat,...g.targets].map(a=>g.targets.map((_,j)=>leg(g,a,j)))
    const options=[]
    for(let drop=0;drop<=extras(s);drop++){
      let best={eta:Infinity,path:[],drop}
      for(const order of routes){
        let from=0,eta=0,n=essentials(s),path=[]
        for(const to of [...order,dock]){
          const l=legs[from][to]
          eta+=l.distance/speed(n++,extras(s)-drop)
          path.push(...l.path.filter(p=>p!==path.at(-1)));from=to+1
        }
        if(eta<best.eta)best={eta,path,drop}
      }
      options.push(best)
    }
    return options
  }
  let choices=solve()
  // Right against the rim of a reef, allow departure despite floating-point drift.
  if(!isFinite(choices[0].eta)){
    g=s.nav.fallback??=graph(s,false)
    choices=solve()
  }
  const remaining=s.limit-s.elapsed
  const suggested=choices.find(o=>o.eta*1.12<remaining)||choices.at(-1)
  return {...choices[0],suggested,choices}
}
