// Bits 1, 2, 4, 8 point north, east, south, west. A wire needs both ends.
const directions=['north','east','south','west']
export const turn=mask=>((mask<<1)&15)|(mask>>3)
function neighbors(index,w,h){
  return [index>=w?index-w:-1,index%w<w-1?index+1:-1,index+w<w*h?index+w:-1,index%w?index-1:-1]
}
export function powered({w,h,chips,source},depth=[]){
  depth[source]=0
  const lit=new Set([source])
  for(const i of lit){
    neighbors(i,w,h).forEach((j,d)=>{
      if(j>=0 && !lit.has(j) && (chips[i]&(1<<d)) && (chips[j]&(1<<((d+2)%4)))){
        depth[j]=depth[i]+1
        lit.add(j)
      }
    })
  }
  return lit
}
function steps(from,to){
  for(let n=0;n<4;n++,from=turn(from)) if(from===to) return n
  throw new Error('Incompatible wire shape')
}
// Generate a spanning tree so connecting every chip uses every wire exactly once.
export function board(seed,level=1,relaxed=false){
  const roll=n=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed/4294967296*n)
  }
  const w=level===3?5:4,h=level===1?3:4, size=w*h
  const source=roll(size),target=Array(size).fill(0),edges=[]
  function expand(i){
    neighbors(i,w,h).forEach((j,d)=>{
      if(j>=0 && j!==source && !target[j]) edges.push([i,j,d])
    })
  }
  expand(source)
  while(edges.length){
    const [a,b,d]=edges.splice(roll(edges.length),1)[0]
    if(target[b])continue
    target[a]|=1<<d
    target[b]|=1<<((d+2)%4)
    expand(b)
  }
  const chips=target.map((m,i)=>{
    if(i===source)return m
    const n=roll(4)
    for(let k=0;k<n;k++)m=turn(m)
    return m
  })
  // Even a lucky shuffle must leave at least half the packages to repair.
  let misplaced=chips.filter((m,i)=>m!==target[i]).length
  for(let i=0;misplaced<size/2 && i<size;i++){
    if(i!==source && chips[i]!==15 && chips[i]===target[i]){
      chips[i]=turn(chips[i])
      misplaced++
    }
  }
  const par=chips.reduce((n,m,i)=>n+steps(m,target[i]),0)
  return {w,h,source,target,chips,par,budget:par+(relaxed?10:3),moves:0,history:[]}
}
export function rotate(state,i){
  if(!Number.isInteger(i)||!state.chips[i]||i===state.source||state.chips[i]===15)return false
  state.history.push(i)
  state.chips[i]=turn(state.chips[i])
  state.moves++
  return true
}
export function undo(state){
  const i=state.history.pop()
  if(i===undefined)return
  state.chips[i]=turn(turn(turn(state.chips[i])))
  state.moves--
  return i
}

export function reward({moves,budget}){
  return moves<=budget?3:moves<=budget+8?2:1
}
const glyphs={
  bolt:'M10 2h10v4h-2v4h-2v2h7v4h-3v4h-3v4h-3v4h-4v-6h2v-4H5v-4h2v-4h2V6h1z',
  lamp:'M5 0h6v1h2v2h1v5h-2v2h-1v2H5v-2H4V8H2V3h1V1h2zM5 13h6v2H5z',
  cube:'M6 1h4v1h3v1h2v10h-2v1h-3v1H6v-1H3v-1H1V3h2V2h3zM3 4v2h2v1h2v6h2V7h2V6h2V4h-2v1H9v1H7V5H5V4z',
  star:'M7 0h2v2h1v2h1v1h5v2h-2v2h-2v2h1v4h-2v-1H9v-1H7v1H5v1H3v-4h1V9H2V7H0V5h5V4h1V2h1z'
}
const icon=id=>`<svg aria-hidden="true" class="dp-icon" viewBox="0 0 16 16"><path fill="currentColor" fill-rule="evenodd" d="${glyphs[id]}"/></svg>`
function artwork(mask,source,lit,flow){
  // Draw a copper contact at each open end, and an inset strip on live traces.
  const leads=directions.map((_,d)=>mask&(1<<d)?
    `<g transform="rotate(${d*90} 16 16)"><path fill="var(--dp-track)" d="M13 0h6v17h-6z"/>
    <path fill="#fff" opacity=".42" d="M14 0h1v11h-1z"/><path fill="var(--dp-tip)" d="M12 0h8v2h-8z"/>
    ${lit?`<path class="dp-charge ${flow[d]==='in'?'dp-in':''}" fill="#fff" d="M15 0h2v3h-2z"/>`:''}</g>`:'').join('')
  return `<svg aria-hidden="true" viewBox="0 0 32 32" shape-rendering="crispEdges"><g class="dp-leads">${leads}</g>
    <path fill="#100e21" d="M11 9h10v2h2v10h-2v2H11v-2H9V11h2z"/>
    ${source?`<path fill="#100e21" d="M9 6h14v3h3v14h-3v3H9v-3H6V9h3z"/><path fill="var(--gold)" transform="translate(7 7) scale(.62)" d="${glyphs.bolt}"/>`:
    `<path fill="var(--dp-track)" d="M11 11h10v10H11z"/><path fill="var(--ink)" d="${lit?'M12 13h2v3h-2zm6 0h2v3h-2zm-4 4h4v2h-4z':'M12 15h3v1h-3zm5 0h3v1h-3z'}"/>`}
    </svg>`
}

export function deps(ctx){
  const state=board(ctx.seed,ctx.level,ctx.relaxed)
  const {chips,target,w,source}=state
  const root=ctx.root
  const fee=ctx.relaxed?0:2
  root.innerHTML=`<div class="dp-game"><div class="dp-layout">
    <div class="dp-board" style="--dp-cols:${w}">${chips.map((m,i)=>
      `<button type="button" class="dp-chip" data-index="${i}" ${i===source||m===15?'disabled':''}></button>`).join('')}</div>
    <div class="dp-info">
      <div class="dp-title">${icon('cube')}<b>Package power</b></div>
      <p>Tap a tile to turn its wires clockwise. Connect every package to the gold bolt.</p>
      <div class="dp-meter"><strong></strong><span></span></div>
      <div class="dp-progress" aria-hidden="true">${chips.map(()=>'<i></i>').join('')}</div>
      <div class="dp-rating"></div>
      <div class="dp-status" role="status"></div>
      <div class="dp-controls">
        <button type="button" class="dp-action"></button>
        <button type="button" class="dp-undo" aria-label="Undo last rotation">Undo</button>
      </div>
    </div></div></div>`
  const get=sel=>root.querySelector(sel)
  const buttons=Array.from(root.querySelectorAll('.dp-chip'))
  const bars=Array.from(root.querySelectorAll('.dp-progress i'))
  const action=get('.dp-action')
  const back=get('.dp-undo')
  let depth=[],current=powered(state,depth),hint=-1,done=false
  function render(note,changed=-1,reverse=false){
    done=current.size===chips.length
    get('.dp-game').classList.toggle('dp-complete',done)
    back.hidden=done
    back.disabled=!state.history.length
    if(done)hint=-1
    buttons.forEach((button,i)=>{
      const lit=current.has(i),bolt=i===source
      const mask=chips[i]
      const name=bolt?'Power source':`Package ${i+1}, ${lit?'powered':'offline'}`
      const ports=directions.filter((_,d)=>mask&(1<<d)).join(', ')
      button.setAttribute('aria-label',name+', '+ports+(i===hint?', hint':''))
      button.classList.toggle('dp-live',lit)
      button.classList.toggle('dp-source',bolt)
      button.classList.toggle('dp-hint',i===hint)
      button.disabled=done||bolt||mask===15
      const flow=neighbors(i,w,state.h).map(j=>current.has(j)&&depth[j]<depth[i]?'in':'out')
      const flowKey=lit?flow.join('/'):''
      button.style.setProperty('--dp-lag',(depth[i]||0)*40+'ms')
      if(button.dataset.wires!==String(mask)||button.dataset.flow!==flowKey){
        const fresh=lit&&button.dataset.flow===''
        button.dataset.wires=mask
        button.dataset.flow=flowKey
        button.innerHTML=artwork(mask,bolt,lit,flow)
        if(fresh)button.querySelector('svg').classList.add('dp-surge')
        if(i===changed)button.querySelector('.dp-leads').classList.add(reverse?'dp-back':'dp-turn')
      }
      bars[i].classList.toggle('dp-filled',i<current.size-1)
    })
    get('.dp-meter strong').textContent=(current.size-1)+'/'+(chips.length-1)+' online'
    get('.dp-meter span').textContent=state.moves+(state.moves===1?' move':' moves')
    const stars=reward(state)
    get('.dp-rating').innerHTML=icon('star').repeat(stars)+
      '<span>'+(done?'All systems live!':stars===1?'Finish to earn a star':'Up to '+(state.budget+(stars===2?8:0))+' moves')+'</span>'
    get('.dp-status').textContent=done?'Every package has a path to power.':note
    action.classList.toggle('dp-ready',done)
    action.disabled=hint>=0
    action.innerHTML=done?'Run build →':icon('lamp')+' Hint · '+(fee?'+'+fee+' moves':'Free')
  }
  function click(e){
    const tile=e.target.closest('.dp-chip')
    const help=e.target.closest('.dp-action')
    const reverse=e.target.closest('.dp-undo')
    if(ctx.paused() || ctx.signal.aborted || (!help&&!tile&&!reverse))return
    if(done && help){
      root.removeEventListener('click',click)
      ctx.finish({stars:reward(state),summary:`Powered ${chips.length-1} packages in ${state.moves} moves. Trace broken dependencies back to the source.`})
      return
    }
    if(done)return
    if(reverse){
      const i=undo(state)
      if(i===undefined)return
      hint=-1
      depth=[]
      current=powered(state,depth)
      ctx.sound('tap')
      render('Rotation undone. Try another route.',i,true)
    }else if(help && hint<0){
      const wrong=Array.from(chips.keys()).filter(i=>chips[i]!==target[i])
      hint=wrong.find(i=>current.has(i))??wrong.find(i=>neighbors(i,w,state.h).some(j=>current.has(j)))??wrong[0]
      state.moves+=fee
      const n=steps(chips[hint],target[hint])
      ctx.sound('tap')
      render('Turn the gold outline '+n+(n===1?' time.':' times.'))
    }else if(tile && !tile.disabled){
      const i=Number(tile.dataset.index)
      if(!rotate(state,i))return
      if(hint!==i || chips[i]===target[i])hint=-1
      const before=current.size
      depth=[]
      current=powered(state,depth)
      const diff=current.size-before
      ctx.sound(diff>0?'good':'tap')
      const off=neighbors(i,w,state.h).some((j,d)=>j<0&&(chips[i]&(1<<d)))
      if(hint>=0){
        const more=steps(chips[hint],target[hint])
        render('Keep turning! '+more+' more '+(more===1?'tap.':'taps.'),i)
      }else render(off?'That wire hits a wall. Turn it inward.':diff>0?'+'+diff+' online! Follow the live wires.':
        diff<0?'Power dropped. Reconnect the gap.':'Match wire ends across the tiles.',i)
      if(done && e.detail===0)action.focus()
    }
  }
  root.addEventListener('click',click,{signal:ctx.signal})
  render('Start at the bolt or fix a corner.')
}
