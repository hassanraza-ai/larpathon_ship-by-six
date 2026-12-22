// Each allocation keeps its identity as it falls through the heap.
const W=6,H=5
const names=['live heart','pink ghost','blue jelly','gold sun','purple bat']
function roll(s,limit){
  s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0
  return Math.floor(s.seed*limit/4294967296)
}
function spawn(s){
  return {id:s.next++,type:roll(s,100)<10+s.level*2?0:1+roll(s,s.level===3?4:3)}
}
function neighbors(i){
  return [i>=W?i-W:-1,i<W*(H-1)?i+W:-1,i%W>0?i-1:-1,i%W<W-1?i+1:-1]
}
export function cluster(cells,i){
  const type=cells[i]?.type
  if(!type)return []
  const group=new Set([i])
  for(const j of group)for(const k of neighbors(j))if(cells[k]?.type===type)group.add(k)
  return [...group]
}
// Retire a live process at the end of its lifetime, so the board never clogs.
function refresh(s){
  const live=s.cells.filter(c=>!c.type)
  for(const c of live.sort((a,b)=>a.id-b.id).slice(0,Math.max(0,live.length-6)))c.type=1+roll(s,3)
  // If only tiny groups remain, grow one by recycling a neighboring allocation.
  // This also prevents a run of isolated cells from wasting the player's clock.
  const groups=s.cells.map((_,i)=>cluster(s.cells,i))
  if(groups.some(g=>g.length>=3))return
  const pairs=groups.filter(g=>g.length===2)
  if(pairs.length){
    const pair=pairs[roll(s,pairs.length)]
    const adjacent=pair.flatMap(neighbors).filter(j=>j>=0&&!pair.includes(j))
    const j=adjacent.sort((a,b)=>s.cells[b].id-s.cells[a].id)[0]
    s.cells[j].type=s.cells[pair[0]].type
  }else{
    const i=roll(s,W-2)
    s.cells[i].type=s.cells[i+1].type=s.cells[i+2].type=s.cells[i].type||1
  }
}
export function heap(seed,level=1,relaxed=false){
  const s={seed,level,next:0,freed:0,unit:20+4*level,seconds:relaxed?45:30,hits:0,running:false}
  s.cells=Array.from({length:W*H},()=>spawn(s))
  for(let i=0;i<2;i++){
    const row=i*W*2+roll(s,W*2)
    s.cells[row].type=0
  }
  refresh(s)
  return s
}
export const memoryStars=s=>Math.min(3,Math.floor(s.freed/s.unit))
export const complete=s=>memoryStars(s)===3||s.seconds<=0
export function release(s,i){
  if(!s.cells[i]||complete(s))return
  s.running=true
  const old=s.cells
  const group=cluster(old,i)
  if(!group.length){
    s.seconds=Math.max(0,s.seconds-5)
    s.hits++
    return {kind:'live'}
  }
  if(group.length<2)return {kind:'single'}
  const drop=new Map()
  const cells=Array(W*H)
  for(let x=0;x<W;x++){
    let dest=x+(H-1)*W
    for(let src=dest;src>=0;src-=W){
      if(group.includes(src))continue
      cells[dest]=old[src]
      drop.set(dest,(dest-src)/W)
      dest-=W
    }
    const depth=Math.floor(dest/W)+1
    for(;dest>=0;dest-=W){
      cells[dest]=spawn(s)
      drop.set(dest,depth)
    }
  }
  s.cells=cells
  refresh(s)
  const gained=group.length+(group.length>=4?2:0)
  s.freed+=gained
  return {kind:'pop',gained,group,drop}
}

// Original 20-pixel characters: separate silhouette, highlight, eyes and feet.
const silhouettes=[
 'M3 3h5v2h4V3h5v2h2v6h-2v2h-2v2h-2v2h-2v2H9v-2H7v-2H5v-2H3v-2H1V5h2z',
 'M6 2h8v2h2v2h2v12h-3v-2h-3v2H8v-2H5v2H2V6h2V4h2z',
 'M7 3h6v2h3v2h2v5h-2v4h-2v2h-2v-4H8v4H6v-2H4v-4H2V7h2V5h3z',
 'M8 1h4v3h3V2h3v4h-2v2h3v4h-3v2h2v4h-3v-2h-3v3H8v-3H5v2H2v-4h2v-2H1V8h3V6H2V2h3v2h3z',
 'M1 5h3v2h2V2h2v3h4V2h2v5h2V5h3v7h-2v2h-3v2h-2v2H8v-2H6v-2H3v-2H1z'
]
const faces=[
 'M9 6h2v3h3v2h-3v3H9v-3H6V9h3z',
 'M5 8h3v4H5zm7 0h3v4h-3zm-3 4h2v2H9z',
 'M5 9h4v2H5zm6 0h4v2h-4z',
 'M6 7h2v3H6zm6 0h2v3h-2zm-4 4h4v2H8z',
 'M5 8h2v1h2v2H6v-1H5zm10 0v2h-1v1h-3V9h2V8z'
]
function blob(type){
  return `<svg class="ml-sprite ml-c${type}" viewBox="0 0 20 20" aria-hidden="true" shape-rendering="crispEdges">
    <path d="${silhouettes[type]}" fill="#0d0a24" transform="translate(0 1)" stroke="#0d0a24" stroke-width="1.4"/>
    <path d="${silhouettes[type]}" fill="currentColor"/>
    <path d="${['M3 5h4v2H3z','M6 4h6v1H6v2H4V5h2z','M7 5h5v1H7v2H5V6h2z','M5 5h5v1H5z','M8 6h4v1H8z'][type]}" fill="#fff" opacity=".75"/>
    <path class="ml-face" d="${faces[type]}" fill="#231535"/>
  </svg>`
}
const star='<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M7 0h2v2h1v2h1v1h5v2h-2v2h-2v2h1v4h-2v-1H9v-1H7v1H5v1H3v-4h1V9H2V7H0V5h5V4h1V2h1z"/></svg>'
export function memory(ctx){
  const {root,signal}=ctx
  const s=heap(ctx.seed,ctx.level,ctx.relaxed)
  const duration=s.seconds
  root.innerHTML=`<section class="ml-game">
    <div class="ml-how"><span>${blob(1)}${blob(1)} Tap matching groups of 2+</span><span>${blob(0)} Live · −5s</span></div>
    <div class="ml-readout"><b class="ml-score"></b><div class="ml-meter">${[1,2,3].map(i=>`<span><i></i>${star}</span>`).join('')}</div><strong class="ml-clock"></strong></div>
    <div class="ml-board">
      <div class="ml-rack">${s.cells.map((_,i)=>`<button type="button" class="ml-cell" data-slot="${i}"></button>`).join('')}</div>
      <div class="ml-effects" aria-hidden="true"></div>
    </div>
    <div class="ml-floor"><i></i><i></i><i></i><span></span><b></b></div>
    <div class="ml-note" role="status">First tap starts play. ${s.unit} MB per star.</div>
  </section>`
  const get=sel=>root.querySelector(sel)
  const panel=get('.ml-game'),effects=get('.ml-effects'),clock=get('.ml-clock')
  const buttons=[...root.querySelectorAll('.ml-cell')],meters=[...root.querySelectorAll('.ml-meter span')]
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let frame,previous,lastSecond,ended=false
  function timer(){
    const second=Math.ceil(s.seconds)
    if(second!==lastSecond){
      clock.textContent=second+'s'
      panel.classList.toggle('ml-low',second<=8)
      lastSecond=second
    }
    get('.ml-floor b').style.transform='scaleX('+(s.seconds/duration)+')'
  }
  function draw(result){
    const groups=new Map()
    buttons.forEach((button,i)=>{
      const c=s.cells[i]
      if(!groups.has(i)){
        const group=cluster(s.cells,i)
        for(const j of group)groups.set(j,group)
      }
      const members=groups.get(i)||[]
      button.dataset.type=c.type
      button.dataset.size=members.length
      button.className='ml-cell ml-c'+c.type+(members.length>=2?' ml-linked':'')
      button.setAttribute('aria-label',names[c.type]+(c.type?', group of '+members.length:', avoid'))
      const links=neighbors(i).map((j,k)=>members.includes(j)?'<i class="ml-link ml-dir'+k+'"></i>':'').join('')
      const depth=result?.drop?.get(i)||0
      if(button.dataset.key!==c.id+':'+c.type || button.dataset.links!==links){
        button.dataset.key=c.id+':'+c.type
        button.dataset.links=links
        button.innerHTML=links+'<span>'+blob(c.type)+'</span>'
        const wrap=button.querySelector('span')
        wrap.style.setProperty('--ml-drop',depth*(-100)+'%')
        if(depth)wrap.className='ml-fall'
      }
    })
    meters.forEach((segment,i)=>{
      segment.classList.toggle('ml-earned',memoryStars(s)>i)
      segment.firstElementChild.style.transform='scaleX('+Math.max(0,Math.min(1,s.freed/s.unit-i))+')'
    })
    get('.ml-score').textContent=s.freed+' / '+s.unit*3+' MB'
    timer()
  }
  function burst(i,text){
    if(reduced)return
    const node=document.createElement('span')
    node.style.left=(i%W+.5)*100/W+'%'
    node.style.top=(Math.floor(i/W)+.5)*100/H+'%'
    node.textContent=text
    node.className=text?'ml-points':'ml-debris'
    node.addEventListener('animationend',()=>node.remove(),{once:true})
    effects.append(node)
  }
  function end(){
    if(ended)return
    ended=true
    cancelAnimationFrame(frame)
    ctx.finish({stars:memoryStars(s),summary:`Freed ${s.freed} MB. ${s.hits?'You stopped '+s.hits+' live '+(s.hits===1?'process.':'processes.'):'Every live process stayed safe!'} Groups of four or more free 2 bonus MB.`})
  }
  function tick(now){
    if(signal.aborted || ended)return
    const dt=Math.min(.1,Math.max(0,(now-(previous??now))/1000))
    previous=now
    const paused=ctx.paused()
    panel.classList.toggle('ml-paused',paused)
    if(!paused && s.running){
      if(complete(s)) {
        panel.classList.add('ml-finished')
        hold-=dt
        if(hold<=0)return end()
      }else{
        s.seconds=Math.max(0,s.seconds-dt)
        timer()
        if(!s.seconds)get('.ml-note').textContent='Time up! '+s.freed+' MB freed.'
      }
    }
    frame=requestAnimationFrame(tick)
  }
  let hold=.72
  function tap(i){
    if(signal.aborted || ctx.paused() || ended || complete(s))return
    const result=release(s,i)
    const note=get('.ml-note')
    if(result.kind==='pop'){
      ctx.sound('good')
      for(const j of result.group)burst(j,'')
      burst(i,'+'+result.gained)
      note.textContent=complete(s)?'Memory stable! All three stars earned.':
        result.gained>=6?'Chain bonus! +'+result.gained+' MB freed.':'+'+result.gained+' MB freed. Match 4+ for a 2 MB bonus.'
      draw(result)
    }else{
      const live=result.kind==='live'
      ctx.sound(live?'bad':'tap')
      note.textContent=!s.seconds?'Time up! '+s.freed+' MB freed.':live?'Live process stopped! −5 seconds.':'Find matching neighbors. Diagonals don’t connect.'
      burst(i,live?'−5s':'×')
      timer()
    }
  }
  const grid=get('.ml-rack')
  grid.addEventListener('click',event=>{
    const button=event.target.closest('.ml-cell')
    if(button)tap(Number(button.dataset.slot))
  },{signal})
  grid.addEventListener('keydown',event=>{
    const k=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(event.key)
    if(k<0||ctx.paused())return
    event.preventDefault()
    buttons[neighbors(Number(event.target.dataset.slot))[k]]?.focus()
  },{signal})
  signal.addEventListener('abort',()=>cancelAnimationFrame(frame),{once:true})
  draw()
  frame=requestAnimationFrame(tick)
}
