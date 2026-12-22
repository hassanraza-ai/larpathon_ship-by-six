import { cases, execute } from '../cases.mjs'

// The speech bubbles describe the actual shortcuts taken by the functions in cases.mjs.
const claims = [
  [0,'Find the biggest number.','I start at zero and keep anything bigger.','Zero beats every negative number. Start with the first entry.'],
  [1,'Add up the whole list.','I add everything up to the last slot. That slot is always zero.','The last number counts too. Include it in the sum.'],
  [2,'Count every A, uppercase or lowercase.','Easy! I count the little a’s.','Uppercase A was invisible to the bot. Check both forms.'],
  [3,'Give the first number, or null if empty.','No first number? Zero? Both mean empty to me.','Zero is a real entry. Check the length before returning null.'],
  [4,'Let everyone aged 18 and up enter.','Done. Only people older than 18 get in.','Exactly 18 qualifies. Include the cutoff.'],
  [8,'Sort numbers from low to high.','I sort them like words in a dictionary.','In a dictionary, 10 comes before 2. Compare numerical values.'],
  [9,'Keep zero and all positive numbers.','I saved everything above zero.','Zero belongs in the result. Include the boundary.'],
  [10,'Check whether the list contains 7.','I look for a 7 after the first slot.','Seven can appear first. Search from the very beginning.'],
  [11,'Check if a word reads the same backward, ignoring case.','I compare letters exactly. Capital letters stay capital.','A capital R and a little r should match. Lowercase both sides.'],
  [12,'Spot any repeated number.','I compare each number with its neighbor.','Repeats can sit far apart. Remember all previous numbers.'],
  [14,'Delete every space.','I find the first space and erase it. Done!','There can be several spaces. Keep going after the first one.'],
  [17,'Can two different entries add up to 10?','For each number I search the whole list for its partner.','A lone 5 can match itself. Look only at other positions.'],
  [18,'Find the second highest distinct score, or null if none.','I sort high to low and take slot two.','A tie can fill both slots. Remove duplicates first.'],
  [19,'Count all vowels, including repeats.','I keep one of each letter, then count vowels.','Each repeated vowel counts. Keep the original letters.'],
  [21,'Check that parentheses open and close in the right order.','I just check for equal numbers of left and right brackets.','A closing bracket needs an opener before it. Check the order.'],
  [22,'Square each number, then sort low to high.','I sort low to high first, then square each number.','A negative can become the biggest square. Sort at the end.']
]
function random(seed) {
  return n => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return Math.floor(n * seed / 4294967296)
  }
}
function shuffled(items, pick) {
  const a = items.slice()
  for(let i=a.length-1; i>0; i--) {
    const j=pick(i+1)
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
export function challenges(level, seed) {
  const pick = random(seed)
  return shuffled(claims.filter(([id])=>cases[id].level===level),pick)
    .slice(0,3).map(([id,goal,claim,lesson])=>({
      id,goal,claim,lesson,inputs:shuffled(cases[id].exhibits,pick)
    }))
}

// Pixel sprites use a shared 20 × 18 grid.
const bot = `<path fill="var(--paper)" d="M9 2h2v4H9zM4 4h12v1h2v2h2v6h-2v2h-2v1H4v-1H2v-2H0V7h2V5h2z"/>
  <path fill="#9087d9" d="M0 8h2v5H0zm18 0h2v5h-2zM4 14h12v2H4z"/>
  <path class="rv-siren" fill="var(--pink)" d="M8 0h4v3H8z"/>
  <path fill="var(--ink)" d="M5 6h10v1h1v5h-1v1H5v-1H4V7h1z"/>
  <g class="rv-face"><path fill="var(--mint)" d="M6 8h2v3H6zm6 0h2v3h-2zm-3 3h2v1H9z"/></g>
  <path class="rv-fried" fill="var(--pink)" d="M5 7h1v1h1V7h1v1H7v1h1v1H7V9H6v1H5V9h1V8H5zm7 0h1v1h1V7h1v1h-1v1h1v1h-1V9h-1v1h-1V9h1V8h-1zM9 9h2v3H9z"/>`
const bug = `<path class="rv-legs" fill="var(--gold)" d="M5 0h2v2H5zm2 2h1v2H7zm6-2h2v2h-2zm-1 2h1v2h-1zM1 4h2v2h2v2H2V7H1zm14 2h2V4h2v3h-1v1h-3zM0 10h5v2H0zm15 0h5v2h-5zM3 14h3v2H4v2H2v-3h1zm11 0h3v1h1v3h-2v-2h-2z"/>
  <path fill="var(--pink)" d="M6 4h8v2h2v2h1v6h-2v2h-2v1H7v-1H5v-2H3V8h1V6h2z"/>
  <path fill="var(--ink)" d="M6 7h3v2H6zm5 0h3v2h-3zM4 11h12v1h-5v5H9v-5H4z"/>
  <path fill="var(--paper)" d="M6 5h5v1H6zm-1 8h2v1H5z"/>`
const shield = `<path fill="var(--mint)" d="M8 0h4v1h4v1h3v8h-2v3h-3v2h-2v2H8v-2H6v-2H3v-3H1V2h3V1h4z"/><path fill="#249789" d="M10 2h4v1h3v6h-2v3h-3v2h-2z"/><path fill="var(--ink)" d="M5 7h2v2h2V7h2V5h2V3h2v4h-2v2h-2v2H9v2H7v-2H5z"/>`
const sprite = art => `<svg class="rv-art" viewBox="0 0 20 18" shape-rendering="crispEdges" aria-hidden="true">${art}</svg>`
function banner(title,index,wins) {
  return `<div class="rv-bar"><strong>${title} 0${index+1}/03</strong>
  <span aria-label="${wins.filter(Boolean).length} stars earned">${[0,1,2].map(i=>`<svg class="${i===index&&wins[i]===true?'rv-prize':''}" viewBox="0 0 13 12" aria-hidden="true" fill="${wins[i]?'var(--gold)':wins[i]===false?'var(--pink)':'#625884'}">
    <path d="${wins[i]===false?'M2 1h2v2h2v2h1V3h2V1h2v3H9v4h2v3H9V9H7V7H6v2H4v2H2V8h2V4H2z':'M5 0h3v2h1v2h4v2h-2v2h-1v4H8v-1H5v1H3V8H2V6H0V4h4V2h1z'}"/></svg>`).join('')}</span></div>`
}
const next = (round,label) => `<button class="rv-next" data-go="next">${round===2?'See results':label} →</button>`
function listen(ctx,handler) {
  const click = e=>{
    const choice=e.target.closest('button[data-go]')
    if (!choice || choice.disabled || ctx.paused()) return
    const keyInput=e.detail===0
    handler(choice.dataset.go)
    if(keyInput && !choice.isConnected && !ctx.signal.aborted) {
      const targets=[...ctx.root.querySelectorAll('button[data-go]:enabled')]
      const nearest=targets.find(b=>Number(b.dataset.go)>Number(choice.dataset.go))
      const target=nearest ?? (choice.dataset.go==='next'?targets[0]:targets.at(-1))
      target?.focus()
    }
  }
  ctx.root.addEventListener('click',click,{signal:ctx.signal})
  return ()=>ctx.root.removeEventListener('click',click)
}

export function review(ctx) {
  const rounds=challenges(ctx.level,ctx.seed), wins=[]
  let index=0
  function render(chosen) {
    const {id,goal,claim,lesson,inputs}=rounds[index]
    const done=chosen!==undefined
    const outcomes=done?inputs.map(x=>execute(cases[id],x)):[]
    const answer=outcomes.findIndex(o=>o.broken)
    if(done) {
      wins.push(chosen===answer)
      ctx.sound(wins[index]?'good':'bad')
    }
    const cards=inputs.map((x,i)=>{
      const state=i===answer?'rv-hit':i===chosen?'rv-miss':''
      return `<button class="rv-test ${state} ${i===chosen?'rv-picked':''}" data-go="${i}" ${done?'disabled':''}>
        <small>${done?(i===answer?'BUG':i===chosen?'PASSES':'OK'):'TEST 0'+(i+1)}</small>${JSON.stringify(x)}</button>`
    }).join('')
    const reaction=done?(wins[index]?'Oops. You found the bug!':'That test passed. One slipped through.'):''
    ctx.root.innerHTML=`<section class="rv-game rv-review ${done?'rv-verdict':''}">
      ${banner('PATCH',index,wins)}
      <h3>${goal}</h3>
      <div class="rv-dialog"><span class="rv-actor">${sprite(bot)}</span><div><b>${done?'AI · CONFIDENCE 0%':'AI · CONFIDENCE 100%'}</b>${reaction||claim}</div></div>
      <p class="rv-guide">${done?'Test results':'Which test proves the AI wrong?'}</p>
      <div class="rv-tests">${cards}</div>
      <div aria-live="polite" class="rv-response">${done?`
        <div class="rv-trace">
          <strong class="${wins[index]?'rv-yes':'rv-no'}">${wins[index]?'Caught!':'Missed!'} <code>${JSON.stringify(inputs[answer])}</code></strong>
          <i aria-hidden="true"></i><span>AI gave <code>${outcomes[answer].actual}</code></span>
          <i aria-hidden="true"></i><span>Expected <code>${outcomes[answer].expected}</code></span>
        </div>
        <p>${lesson}</p>${next(index,'Next patch')}`:'One star per bug caught on the first try.'}</div>
    </section>`
  }
  const stop=listen(ctx,value=>{
    if (wins.length===index) return render(Number(value))
    if (value!=='next') return
    if (++index<3) return render()
    stop()
    const stars=wins.filter(Boolean).length
    ctx.finish({stars,summary:`You caught ${stars} of 3 faulty patches. Test the cases the AI assumes away.`})
  })
  render()
}

const repairs={
  'Login loops forever':'Restored the missing sign-in cookie.',
  'Cart total doubles':'Removed a duplicate charge.',
  'Save button freezes':'Fixed an endless save loop.',
  'Search goes blank':'Rebuilt the search index.',
  'Messages vanish':'Reconnected the message queue.',
  'Uploads stall':'Fixed a broken retry timer.'
}
const incidents=Object.keys(repairs)
export function hunts(level,seed,relaxed=false) {
  const pick=random(seed)
  return shuffled(incidents,pick).slice(0,3).map((name,i)=>{
    const count=Math.min(16,4*(level+1+i))
    return {name,count,secret:1+pick(count),limit:Math.ceil(Math.log2(count))+(relaxed?2:3-level),
      low:0,high:count,used:0}
  })
}
export function probe(s,n) {
  if (!Number.isInteger(n)||n<=s.low||n>=s.high) return
  const fails=n>=s.secret
  if (fails) s.high=n
  else s.low=n
  s.used++
  return fails
}
const tag=n=>'#'+String(n).padStart(2,'0')
export function debug(ctx) {
  const rounds=hunts(ctx.level,ctx.seed,ctx.relaxed), wins=[]
  let index=0
  function render(last='',previous) {
    const {low,high,name,count,limit,used}=rounds[index]
    const found=high-low===1
    const tiles=Array.from({length:count},(_,i)=>{
      const n=i+1
      const status=n<=low?'safe':found&&n===high?'bug':n>=high?'fail':'unknown'
      const active=status==='unknown'
      const hint=active&&ctx.relaxed&&n===Math.floor((low+high)/2)
      const scanned=previous&&n>previous.low&&n<previous.high&&!active
      return `<button class="rv-tile rv-${status} ${hint?'rv-hint':''} ${scanned?'rv-scanned':''}" style="--rv-delay:${scanned?Math.abs(n-previous.probe)*24:0}ms" data-go="${n}" aria-label="Build ${n}, ${active?'test':status}" ${active?'':'disabled'}>
        <span>${status==='bug'?sprite(bug):{unknown:'?',fail:'×',safe:'✓'}[status]}</span>${tag(n)}</button>`
    }).join('')
    const track=Array.from({length:count},(_,i)=>{
      const n=i+1,state=n<=low?'good':n===high&&found?'caught':n>=high?'bad':'open'
      return `<i class="rv-mark-${state}"></i>`
    }).join('')
    ctx.root.innerHTML=`<section class="rv-game rv-debug ${found?'rv-fixed':''}">
      ${banner('INCIDENT',index,wins)}
      <div class="rv-incident"><span class="rv-actor">${sprite(found?shield:bug)}</span><div><h3>${found?'Hotfix shipped!':name}</h3>
      <p>${found?repairs[name]:'Find the first broken build. Every later build fails too.'}</p></div></div>
      <div class="rv-budget"><b>${tag(low)} good → ${tag(high)} bad</b><span>Tests ${used} / ${limit}</span></div>
      <div class="rv-track" aria-hidden="true">${track}</div>
      <div class="rv-grid" style="--rv-cols:${count===12?6:8}">${tiles}</div>
      <div class="rv-feedback" aria-live="polite">${found?`
        <b class="${wins[index]?'rv-yes':'rv-no'}">${tag(high)} broke it! ${wins[index]?'Star earned.':'Over budget.'}</b>
        ${next(index,'Next incident')}`:`
        <b>${last||'Tap a ? build near the middle.'}</b>
        <p>${used>=limit?'Over budget. Keep testing to catch the bug.':used?'Split the remaining range in half.':'Earn a star by solving it in '+limit+' tests or fewer.'}</p>`}</div>
    </section>`
  }
  const stop=listen(ctx,value=>{
    const s=rounds[index]
    if(value==='next') {
      if(++index<3) return render()
      stop()
      const stars=wins.filter(Boolean).length
      ctx.finish({stars,summary:`You isolated all 3 regressions, ${stars} within budget. Testing halfway rules out half the range.`})
      return
    }
    const previous={low:s.low,high:s.high,probe:Number(value)}
    const fails=probe(s,Number(value))
    if(fails===undefined) return
    const found=s.high-s.low===1
    if(found) wins.push(s.used<=s.limit)
    ctx.sound(found?(wins[index]?'good':'bad'):'tap')
    render(fails?`${tag(value)} fails. Check earlier builds.`:`${tag(value)} works. Check later builds.`,previous)
  })
  render()
}
