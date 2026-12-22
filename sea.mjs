// Chart units are independent of CSS pixels and orientation.
export const W=1080,H=600, clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const labels=['Build','Test','Demo','Dark mode','Chat','Badges','Confetti','New logo','Analytics','Themes','Music']
export const charts=[
  {name:'Launch Bay', time:36, start:[92,300], port:[980,298],
   islands:[[275,287,72,0],[570,132,53,2],[566,464,64,3],[801,296,66,0]],
   core:[[211,110],[474,485],[833,105]],
   extra:[[317,154],[401,335],[683,290],[877,438],[609,550]]},
  {name:'Detour Reef', time:30, start:[85,495], port:[984,119],
   islands:[[198,286,75,3],[420,430,63,2],[438,95,52,0],[645,257,71,2],[856,433,68,0],[824,107,41,2]],
   core:[[111,94],[550,320],[710,522]],
   extra:[[98,308],[325,189],[435,289],[594,435],[775,268],[959,397],[572,96]]},
  {name:'Crunch Strait', time:24, start:[94,302], port:[985,297],
   islands:[[258,132,61,2],[229,460,66,0],[447,288,80,3],[654,130,59,0],[681,460,58,2],[855,292,58,2]],
   core:[[378,518],[478,76],[817,484]],
   extra:[[235,299],[349,384],[404,173],[560,431],[742,294],[822,147],[951,492],[591,247]]}
]
const point=([x,y])=>({x,y})
export function create(level=0,names=labels){
  const c=charts[level]
  return {level,boat:{...point(c.start),vx:0,vy:0,angle:0},port:point(c.port),
    islands:c.islands.map(([x,y,r,type])=>({x,y,r,type})),
    items:[...c.core,...c.extra].map((p,id)=>({...point(p),id,name:names[id],extra:id>=3,state:'sea'})),
    tow:[],elapsed:0,limit:c.time,boost:0,bump:0,cut:0,dragTime:0,phase:'ready',events:[],trail:[],nextSample:0}
}
export const extras=s=>s.tow.filter(i=>i.extra).length
export const essentials=s=>s.tow.length-extras(s)
export const speed=(n,k)=>154/(1+n*.075+k*.81)
export const score=s=>s.phase==='won'?1000+300*extras(s)+Math.floor((s.limit-s.elapsed)*10):0
export const clock=m=>{const t=Math.max(180,Math.floor(m));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+' PM'}
export const gameTime=s=>180+180*s.elapsed/s.limit
export function cut(s){
  if(s.phase!=='sailing')return
  const index=s.tow.findLastIndex(i=>i.extra)
  if(index<0)return
  const [item]=s.tow.splice(index,1)
  item.state='cut';s.boost=.63;s.cut++
  s.events.push({type:'cut',item})
}
export function tick(s,dt,dx,dy){
  if(s.phase==='ready' && (dx||dy))s.phase='sailing'
  if(s.phase!=='sailing')return
  const b=s.boat
  s.elapsed+=dt
  if(s.elapsed>=s.limit){s.elapsed=s.limit;s.phase='lost';return}
  if(s.elapsed>=s.nextSample){s.trail.push([Math.round(b.x),Math.round(b.y)]);s.nextSample+=.1}
  s.boost=Math.max(0,s.boost-dt);s.bump=Math.max(0,s.bump-dt)
  const before={x:b.x,y:b.y},count=essentials(s),load=extras(s)
  const max=speed(count,load)*(s.boost>0?1.9:1)/Math.max(1,Math.hypot(dx,dy))
  const k=1-Math.exp(-dt*(dx||dy?9:12))
  b.vx+=(dx*max-b.vx)*k;b.vy+=(dy*max-b.vy)*k
  b.x=clamp(b.x+dt*b.vx,23,W-23);b.y=clamp(b.y+dt*b.vy,23,H-23)
  if(dx||dy){
    const a=Math.atan2(dy,dx)-b.angle
    b.angle+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*14))
  }
  for(const o of s.islands){
    const d=dist(b,o),r=o.r+17
    if(d>=r)continue
    const nx=(b.x-o.x)/d,ny=(b.y-o.y)/d,vn=b.vx*nx+b.vy*ny
    b.x=o.x+nx*r;b.y=o.y+ny*r
    if(vn<0){b.vx-=nx*vn*1.3;b.vy-=ny*vn*1.3}
    if(s.bump<=0&&vn<-50){s.bump=.5;s.events.push({type:'bump'})}
  }
  // The same distance at loaded vs. essential-only cruising speeds.
  s.dragTime+=dist(b,before)*(1/speed(count,load)-1/speed(count,0))/(s.boost>0?1.9:1)
  for(const i of s.items){
    if(i.state!=='sea'||dist(i,b)>(i.extra?36:46))continue
    i.state='tow';s.tow.push(i);s.events.push({type:'pickup',item:i})
  }
  // Follow the preceding link with a taut constraint and a little sideways swing.
  let last=b
  for(const i of s.tow){
    const d=dist(last,i)||.01,rest=last===b?46:36
    i.vx=((i.vx||0)+((last.x-i.x)/d)*(d-rest)*dt*44)*Math.exp(-dt*7)
    i.vy=((i.vy||0)+((last.y-i.y)/d)*(d-rest)*dt*44)*Math.exp(-dt*7)
    i.x+=i.vx*dt;i.y+=i.vy*dt
    const scale=Math.min(1,rest/dist(i,last))
    i.x=last.x+(i.x-last.x)*scale;i.y=last.y+(i.y-last.y)*scale
    last=i
  }
  if(dist(b,s.port)<56 && essentials(s)===3)s.phase='won'
}
