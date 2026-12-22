import {icon} from './icons.mjs'

// Original 16-pixel tab art alongside the desktop's familiar application icons.
const art = {
  Files: '<path fill="#ed8a3a" d="M1 3h5v2h9v9H1z"/><path fill="#fff6df" d="M3 6h11v5H3z"/><path fill="#ffcf53" d="M0 7h6v1h10v5h-1v1H1v-1H0z"/><path fill="#fff4a4" d="M1 8h4v1H1z"/><path fill="#df7322" d="M1 13h14v1H1z"/>',
  Mail: '<path fill="#fff6df" d="M0 3h16v11H0z"/><path fill="#93dafa" d="M0 4h2v2h2v2h2v1h4V8h2V6h2V4h2v10H0z"/><path fill="#468ace" d="M0 3h2v2h2v2h2v1h4V7h2V5h2V3h2v2h-2v2h-2v2h-2v1H6V9H4V7H2V5H0zM0 12h2v-2h2v2H2v2H0zm16 0h-2v-2h-2v2h2v2h2z"/>',
  Tests: '<path fill="#fff6df" d="M4 0h8v2h-1v5h1v2h2v2h1v4H1v-4h1V9h2V7h1V2H4z"/><path fill="#9cd6ec" d="M7 2h2v6H7z"/><path fill="#57e885" d="M5 9h6v2h2v3H3v-3h2z"/><path fill="#169a73" d="M3 13h10v1H3zm6-2h2v1H9z"/><path fill="#fff" d="M5 11h2v1H5z"/>',
  Shell: '<path fill="#b4a7ed" d="M0 1h16v14H0z"/><path fill="#191732" d="M1 4h14v10H1z"/><path fill="#66f3c2" d="M2 6h2v1h2v1h1v2H6v1H4v1H2v-2h2V8H2zm6 5h5v1H8z"/><path fill="#fff" d="M1 2h2v1H1zm3 0h2v1H4z"/>',
  Docs: '<path fill="#f4f1ff" d="M2 0h8v2h2v2h2v12H2z"/><path fill="#a49cdd" d="M10 0h1v2h2v2h1v1h-4zM2 14h12v2H2z"/><path fill="#584b9d" d="M4 4h4v1H4zm0 3h8v1H4zm0 2h8v1H4zm0 2h5v1H4z"/>',
  Music: '<path fill="#fa77ae" d="M5 2h5V1h5v11h-1v1h-4v-1H9V9h1V8h3V5h-3v1H7v8H6v1H2v-1H1v-3h1v-1h3z"/><path fill="#fff6df" d="M6 3h4V2h4v1h-4v1H6zm-4 8h2v1H2zm8-2h2v1h-2z"/><path fill="#c33b79" d="M2 14h4v1H2zm8-2h4v1h-4z"/>'
}
const shared = {Chat:'focus', Agenda:'scope', Git:'merge', Bot:'review', Issues:'debug', Build:'deploy'}
const names = [...Object.keys(art), ...Object.keys(shared)]
function image(name) {
  return shared[name] ? icon(shared[name]) :
    `<svg class="ico" aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">${art[name]}</svg>`
}

export function tabRounds(seed,level=1) {
  let state = seed >>> 0
  function mix(list) {
    const a = list.slice()
    for (let end=a.length-1; end>0; end--) {
      state = (Math.imul(1664525,state)+1013904223) >>> 0
      const i = Math.floor((end+1)*state/4294967296)
      ;[a[end],a[i]] = [a[i],a[end]]
    }
    return a
  }
  // Nine distinct targets, with previous work allowed to become a distraction.
  const pool = mix(names)
  return [2,3,4].map(n => {
    const keep = pool.splice(0,n)
    const extras = mix(names.filter(x => !keep.includes(x))).slice(0,Math.min(n+level-1,8-n))
    const cards = mix([...keep,...extras])
    // Never leave all the original apps together at the front.
    if (cards.slice(0,n).every(x=>keep.includes(x))) cards.unshift(cards.pop())
    return {keep,cards,study:3000 + n*500 - (level-1)*350}
  })
}

// Closing one original loses this round. A repeated close has no effect.
export function closeTab(round,closed,name) {
  if (!round.cards.includes(name) || closed.includes(name)) return null
  if (round.keep.includes(name)) return {state:'miss',closed}
  const next = [...closed,name]
  return {state:next.length===round.cards.length-round.keep.length?'clear':'play',closed:next}
}

export function tabs(ctx) {
  const {root,signal,sound,relaxed} = ctx
  const rounds = tabRounds(ctx.seed,ctx.level)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const marks = []
  let phase, round, remaining, closed, frame, last, stopped = false
  const find = q => root.querySelector(q)
  const paused = () => signal.aborted || stopped || ctx.paused()
  root.innerHTML = `<div class="tb-game">
    <div class="tb-top"><span></span><div class="tb-stars"></div></div>
    <div class="tb-prompt" role="status"><h3></h3><p></p></div>
    <div class="tb-desktop"><div class="tb-grid"></div></div>
    <div class="tb-bottom"></div>
  </div>`
  const board = find('.tb-grid')
  const footer = find('.tb-bottom')
  const panel = find('.tb-game')
  function burst(tab,win) {
    if(reduced) return
    const bounds=panel.getBoundingClientRect(), card=tab.getBoundingClientRect()
    const originX=card.left-bounds.left+card.width/2
    const originY=card.top-bounds.top+card.height/2
    const destination=win ? find('.tb-stars').children[marks.length].getBoundingClientRect() : null
    function trail(star,i) {
      const pixel=document.createElement('span')
      pixel.className=star?'tb-prize':'tb-bit'
      if(star) pixel.innerHTML=icon('star')
      pixel.style.left=originX+'px'
      pixel.style.top=originY+'px'
      panel.append(pixel)
      const y=star ? destination.top-bounds.top-originY+12 : Math.sin(i*1.047)*36
      const x=star ? destination.left-bounds.left-originX+12 : Math.cos(i*1.047)*card.width*.5
      const animation=pixel.animate([
        {transform:'translate(-50%,-50%) scale(.5)',opacity:1},
        {transform:`translate(calc(-50% + ${x*.45}px),calc(-50% + ${y*.5-16}px)) scale(1)`,opacity:1,offset:.5},
        {transform:`translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) scale(.7)`,opacity:0}
      ],{duration:star?580:310,easing:'ease-out'})
      animation.onfinish=()=>pixel.remove()
    }
    for(let i=0;i<6;i++) trail(false,i)
    if(win)trail(true)
  }
  function header(){
    find('.tb-stars').innerHTML = rounds.map((_,i) => {
      const symbol = marks[i]===false ? 'close' : 'star'
      const status = marks[i]===false ? 'missed' : marks[i] ? 'earned' : 'open'
      return `<span class="tb-${status}" aria-label="Round ${i+1}, ${status}">${icon(symbol)}</span>`
    }).join('')
  }
  function prompt(heading,sub){
    panel.dataset.phase = phase
    find('.tb-prompt h3').textContent = heading
    find('.tb-prompt p').textContent = sub
  }
  function card(name,i,preview) {
    const element = preview ? 'div' : 'button'
    const attrs = preview ? '' : `type="button" data-index="${i}" aria-label="Close ${name}, key ${i+1}"`
    const chrome = preview ? '<b></b><b></b><b></b>' : `<kbd>${i+1}</kbd>${icon('close')}`
    return `<${element} ${attrs} class="tb-window">
      <span class="tb-chrome">${chrome}</span>
      <span class="tb-app">${image(name)}</span><strong>${name}</strong>
    </${element}>`
  }
  function grid(list,preview) {
    const cols = preview ? list.length : Math.ceil(list.length/2)
    board.style.setProperty('--tb-cols',cols)
    board.innerHTML = list.map((name,i)=>card(name,i,preview)).join('')
  }
  function begin() {
    if (marks.length===3) {
      stopped = true
      const stars = marks.filter(Boolean).length
      ctx.finish({stars,summary: `You kept your work intact in ${stars} of 3 rounds. ${stars===3?'Every distraction closed!':'Try naming the tabs you need before switching tasks.'}`})
      return
    }
    round = rounds[marks.length]
    closed = []
    phase = 'study'
    remaining = round.study
    find('.tb-top>span').textContent = 'ROUND 0'+(marks.length+1)+' / 03'
    header()
    prompt(`Remember these ${round.keep.length} tabs`, 'Keep these open. Close only the new tabs that appear.')
    grid(round.keep,true)
    footer.innerHTML = `${relaxed ? '<span>Take your time</span>' : '<span class="tb-timer"><i></i></span>'}
      <button type="button" class="tb-ready">Ready ${icon('arrow')}</button>`
  }
  function recall(keyboard) {
    if (phase!=='study') return
    phase = 'play'
    sound('open')
    prompt('Close only the new tabs', 'Leave the ones you memorized open.')
    grid(round.cards,false)
    footer.innerHTML = `<span>Tap a tab or press 1–${round.cards.length}</span><strong aria-live="polite"></strong>`
    update()
    if (keyboard) board.firstElementChild.focus({preventScroll:true})
  }
  function update() {
    const left = round.cards.length - round.keep.length - closed.length
    find('.tb-bottom strong').textContent = `${left} left to close`
  }
  function choose(index,keyboard) {
    if (phase!=='play') return
    const name = round.cards[index]
    const outcome = closeTab(round,closed,name)
    if (!outcome) return
    closed = outcome.closed
    const tab = board.children[index]
    const missed = outcome.state==='miss'
    sound(missed?'bad':outcome.state==='clear'?'level':'ding')
    if (!missed) {
      burst(tab,outcome.state==='clear')
      tab.disabled = true
      tab.classList.add('tb-gone')
      tab.setAttribute('aria-label',name+' closed')
      tab.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M0 7h3v2h2v2h1V9h2V7h2V5h2V3h4v4h-2v2h-2v2h-2v2H8v2H4v-2H2v-2H0z"/></svg><span>Closed</span>'
    }
    if (outcome.state==='play') {
      update()
      if (keyboard) {
        const open = [...board.querySelectorAll('button:enabled')]
        const next = open.find(b=>Number(b.dataset.index)>index) ?? open[0]
        next.focus({preventScroll:true})
      }
      return
    }
    phase = outcome.state
    marks.push(!missed)
    header()
    prompt(missed ? name + ' was needed!' : 'Back in the zone!',
      missed ? 'Your original tabs are highlighted.' : 'All the new tabs are gone. One star earned!')
    for (const b of board.children) {
      if (b.disabled) continue
      b.disabled = true
      const keep = round.keep.includes(round.cards[Number(b.dataset.index)])
      b.classList.add(keep?'tb-original':'tb-extra')
      b.querySelector('.tb-chrome').textContent = keep ? 'KEEP' : 'NEW'
    }
    if (missed) tab.classList.add('tb-oops')
    footer.textContent = marks.length<3?'Next round…':'Checking your score…'
    remaining = missed ? 2100 : 1350
  }
  panel.addEventListener('click',e=>{
    if (paused()) return
    const button = e.target.closest('button')
    if (!button || button.disabled) return
    if (button.classList.contains('tb-ready')) recall(e.detail===0)
    else choose(Number(button.dataset.index),e.detail===0)
  },{signal})
  document.addEventListener('keydown',e=>{
    if (e.repeat && e.key==='Enter' && panel.contains(e.target)) e.preventDefault()
    if (paused() || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
    if (phase==='play' && /^[1-8]$/.test(e.key)) choose(Number(e.key)-1,false)
    if (phase==='study' && e.key==='Enter' && (!e.target.closest('button') || e.target.closest('.tb-ready'))) {
      e.preventDefault()
      recall(true)
    }
  },{signal})
  function tick(now) {
    if (signal.aborted || stopped) return
    if (panel.classList.contains('tb-frozen')!==paused()) panel.classList.toggle('tb-frozen',paused())
    const dt = Math.max(0,Math.min(100,now-last))
    last = now
    if (!paused() && phase!=='play' && !(phase==='study' && relaxed)) {
      remaining -= dt
      if (phase==='study') {
        find('.tb-timer i').style.transform = 'scaleX('+Math.max(0,remaining/round.study)+')'
        if (remaining<=0) recall(document.activeElement===find('.tb-ready'))
      } else if (remaining<=0) begin()
    }
    if (!stopped && !signal.aborted) frame = requestAnimationFrame(tick)
  }
  begin()
  last = performance.now()
  frame = requestAnimationFrame(tick)
  signal.addEventListener('abort',()=> cancelAnimationFrame(frame),{once:true})
}
