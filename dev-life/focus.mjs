// Shared pixel sprites and deterministic mission generators. No external assets.
function random(seed) {
  let state = seed >>> 0
  return n => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor(state / 4294967296 * n)
  }
}
const art = {
  shield: '<path d="M6 0h4v1h3v1h2v7h-1v2h-2v2h-2v2H6v-2H4v-2H2V9H1V2h2V1h3z"/><path fill="#191430" d="M7 3h2v8H7zM4 6h8v2H4z"/>',
  alert: '<path d="M6 1h4v2h2v3h2v4h2v3H0v-3h2V6h2V3h2z"/><path fill="var(--fc-cut)" d="M7 4h2v4H7zm0 6h2v2H7z"/>',
  chat: '<path d="M2 1h12v2h2v8h-2v2H7v1H5v1H3v-2H2v-2H0V3h2z"/><path fill="var(--fc-cut)" d="M3 6h2v2H3zm4 0h2v2H7zm4 0h2v2h-2z"/>',
  heart: '<path d="M2 2h4v2h4V2h4v2h2v6h-2v2h-2v2h-2v2H6v-2H4v-2H2v-2H0V4h2z"/><path fill="#fff9" d="M2 4h3v2H2z"/>',
  gem: '<path d="M4 1h8v2h2v2h2v4h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V5h2V3h2z"/><path fill="#fff9" d="M4 3h5v2H6v2H3V5h1z"/><path fill="#35135d55" d="M12 3h2v2h2v4h-2v2h-2v2h-2v2H6v-2h2v-2h2V9h2z"/>',
  lock: '<path d="M5 1h6v2h2v4h2v8H1V7h2V3h2zm1 3v3h4V4zm1 5v3h2V9z" fill-rule="evenodd"/>',
  check: '<path d="M0 7h3v2h2v2h1V9h2V7h2V5h2V3h4v4h-2v2h-2v2h-2v2H8v2H4v-2H2v-2H0z"/>',
  time: '<path d="M4 0h8v2h2v2h2v8h-2v2h-2v2H4v-2H2v-2H0V4h2V2h2zm3 3v6h5V7H9V3z" fill-rule="evenodd"/>',
  deploy: '<path d="M6 0h4v2h2v3h1v4h2v5h-2v-2H3v2H1V9h2V5h1V2h2zm0 5v3h4V5zM5 13h6v2H9v1H7v-1H5z" fill-rule="evenodd"/>'
}
const icon = name => `<svg class="fc-ico" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges" fill="currentColor">${art[name]}</svg>`

const alerts = ['Fix build', 'API down', 'App crash', 'Disk full', 'Login bug', 'Site down', 'DB stuck']
const chatter = ['Cat pics', 'Lunch?', 'New meme', 'GIF war', 'Poll', 'Coffee?', 'Off topic']

export function stormPlan(seed, level, relaxed) {
  const roll = random(seed)
  const tick = [1020, 840, 705][level - 1] * (relaxed ? 1.38 : 1)
  const count = [24, 30, 36][level - 1]
  const lanes = []
  const beats = []
  let sinceBlocker = 0
  for (let i = 0; i < count; i++) {
    // Split into short waves. At the break the last ping has left every lane.
    const wave = Math.floor(i / 6)
    if (!(i % 6)) {
      lanes.length = 0
      lanes.push(0, 1, 2)
      const first = i ? roll(3) : 1
      ;[lanes[0], lanes[first]] = [lanes[first], lanes[0]]
      if (roll(2)) [lanes[1], lanes[2]] = [lanes[2], lanes[1]]
    }
    const blocker = !i || i === count - 1 || sinceBlocker >= 2 || (i > 1 && roll(100) < 52)
    sinceBlocker = blocker ? 0 : sinceBlocker + 1
    const labels = blocker ? alerts : chatter
    const start = tick * (i + wave * 1.65)
    const end = start + tick * (i ? 2.54 : 2.28)
    beats.push({start, end, lane: lanes[i % 3], blocker, label: labels[roll(labels.length)]})
  }
  return beats
}

function skyline() {
  const roll = random(65)
  let city = ''
  for (let i = 0; i < 68; i++) {
    const x = roll(300), y = roll(82)
    city += `<path fill="${i%4 ? '#8071c5' : '#ffdfa2'}" d="M${x} ${y}h1v1h-1z"/>`
  }
  city += `<path fill="#f1c9ff" opacity=".22" d="M8 45h18v-4h10v4h13v2H8zM162 28h21v-3h15v3h6v2h-42zM237 52h16v-3h7v3h24v2h-47z"/>
    <path fill="#bc8bf4" opacity=".22" d="M0 58h40v-2h23v2h10v3H0zM92 40h15v-2h18v2h11v2H92zM235 37h44v2h-44z"/>
    <g class="fc-comet"><path fill="#fff4c8" d="M3 15h3v2H3zM6 14h4v1H6zM10 13h4v1h-4z"/><path fill="#ff9ebc" d="M14 12h5v1h-5zm6-1h6v1h-6z"/></g>`
  for (const layer of [0, 1]) {
    for (let x = -1; x < 300; x += 12) {
      const y = 58 + layer * 17 + roll(21)
      city += `<path fill="${layer ? '#1b183b' : '#493a79'}" d="M${x} ${y}h4v-3h5v3h4v50H${x}z"/>`
      if(x%60===11)city += `<path fill="#282249" d="M${x+6} ${y-13}h1v12h-1z"/><path class="fc-radio" fill="#ff82aa" d="M${x+5} ${y-14}h3v2h-3z"/>`
      for (let j=y+2; j<100; j+=4) for (let k=x+2; k<x+11; k+=3) {
        if (!roll(3)) city += `<path ${(j+k)%7===0?'class="fc-flicker"':''} fill="${roll(2) ? '#ff9d87' : '#a78bff'}" d="M${k} ${j}h1v2h-1z"/>`
      }
    }
  }
  return `<svg class="fc-moon" aria-hidden="true" viewBox="0 0 32 32" shape-rendering="crispEdges">
  <path fill="#ffdaa7" d="M10 1h12v2h4v3h3v5h2v10h-2v5h-3v3h-4v2H10v-2H6v-3H3v-5H1V11h2V6h3V3h4z"/>
  <path fill="#fff2bc" d="M10 1h12v2h4v3h3v5h2v4H1v-4h2V6h3V3h4z"/>
  <path fill="#f8afa0" d="M1 17h30v2H1zm2 5h26v2H3zm3 5h20v2H6z"/></svg>
  <svg class="fc-city" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 300 100" shape-rendering="crispEdges">${city}</svg>`
}

export function stormStars(mistakes) {
  return mistakes >= 4 ? 0 : mistakes >= 2 ? 1 : mistakes ? 2 : 3
}

// Shield charge is spent before focus. Only one charge can be held at a time.
export function strike(streak,shield,good) {
  return good ? {streak:streak+1,shield:shield||streak===3,damage:0} :
    {streak:0,shield:false,damage:Number(!shield)}
}

export function focus(ctx) {
  const {root, signal, sound, paused} = ctx
  let shield=false, saves=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const beats = stormPlan(ctx.seed, ctx.level, ctx.relaxed)
  const total = beats.filter(b => b.blocker).length
  const active = [null, null, null]
  let next = 0, caught = 0, streak = 0, mistakes = 0, missed = 0, t = 0, previous, over = false
  root.innerHTML = `<div class="fc-game fc-storm">
    <div class="fc-how"><span>${icon('alert')} Tap blockers</span><span>${icon('chat')} Ignore chatter</span></div>
    <div class="fc-stats">
      <span class="fc-hp" aria-label="Focus"></span>
      <span class="fc-caught"></span><span class="fc-time">${icon('time')}<b></b></span>
    </div>
    <div class="fc-field">${skyline()}${[1,2,3].map(k=>`<button type="button" class="fc-lane" aria-label="Lane ${k}">
      <span class="fc-track"><span class="fc-card" hidden></span><span class="fc-flash"></span></span>
      <span class="fc-key"><i></i>${k}<i></i></span>
    </button>`).join('')}</div>
    <div class="fc-footer"><span class="fc-tip"></span>
    <span class="fc-power">${icon('shield')}<b></b><b></b><b></b><b></b></span></div>
  </div>`
  const lanes = [...root.querySelectorAll('.fc-lane')]
  const hearts = root.querySelector('.fc-hp')
  const score = root.querySelector('.fc-caught')
  const seconds = root.querySelector('.fc-time b')
  const end = beats.at(-1).end
  const panel = root.querySelector('.fc-storm')
  const tip = panel.querySelector('.fc-tip')
  const charge = panel.querySelector('.fc-power')
  function update() {
    hearts.innerHTML = Array.from({length:4}, (_,i)=>`<i class="${i < 4-mistakes ? '' : 'fc-lost'}">${icon('heart')}</i>`).join('')
    hearts.setAttribute('aria-label', `${4 - mistakes} focus remaining`)
    score.textContent = `${caught}/${total} fixed`
    tip.textContent = shield ? 'Shield on! One mistake is covered.' :
      caught+mistakes ? 'Fix 4 in a row for a shield.' : 'Tap a lane or press 1–3.'
    charge.querySelectorAll('b').forEach((el,i)=>el.classList.toggle('fc-lit',i<streak))
    charge.setAttribute('aria-label',shield?'Shield ready':streak+' of 4 shield charges')
    panel.classList.toggle('fc-shielded',shield)
  }
  function finish() {
    if (over || signal.aborted) return
    over = true
    const stars = stormStars(mistakes)
    ctx.finish({stars, summary: `You fixed ${caught} of ${total} blockers. ${saves ? 'Your shield saved '+saves+' heart'+(saves===1?'':'s')+'!' : !mistakes ? 'All the chatter could wait. Perfect focus!' : missed > mistakes - missed ? 'Catch the mint alerts before they land.' : 'Let pink messages pass. They can wait.'}`})
  }
  function feedback(lane, beat, good, tapped, saved) {
    const flash = lane.querySelector('.fc-flash')
    flash.style.color = saved||streak===4 ? 'var(--gold)' : good ? 'var(--mint)' : 'var(--pink)'
    flash.style.top = `${Math.min(85, 12 + 74 * (t-beat.start)/(beat.end-beat.start))}%`
    flash.textContent = saved ? 'Saved!' : streak===4 ? 'Shield!' : good ? (streak >= 2 ? '×'+streak+' combo' : 'Fixed!') : tapped ? 'Chatter!' : 'Missed!'
    flash.getAnimations().forEach(a => a.cancel())
    if(!reduced) {
      const color=flash.style.color
      lane.animate([{backgroundColor:color,opacity:.78},{backgroundColor:'transparent',opacity:1}],{duration:210})
      const key=lane.querySelector('.fc-key')
      key.animate([{transform:'translateY(4px)',color,filter:'brightness(1.6)'},{transform:'translateY(0)'}],{duration:260,easing:'ease-out'})
      if(saved||streak===4)charge.animate([{scale:1},{scale:1.15},{scale:1}],{duration:430})
    }
    flash.animate([{opacity:1,transform:'translateY(0)'},{opacity:1,offset:0.45},
      {opacity:0,transform:reduced ? 'none' : 'translateY(-26px)'}], {duration:570})
    if (!good || reduced) return
    for (let n=0; n<8; n++) {
      const pixel = document.createElement('i')
      pixel.className = 'fc-spark'
      flash.append(pixel)
      const dx = (n%2 ? 1 : -1) * (22 + Math.floor(n/2)*8)
      const dy = 26 - (n%4) * 20
      pixel.animate([{transform:'translate(0,0)'},{transform:`translate(${dx}px,${dy}px)`,opacity:0}],{duration:420,easing:'ease-out'})
    }
  }
  function resolve(i, tapped) {
    const beat = active[i]
    if (!beat || over) return
    active[i] = null
    const lane = lanes[i]
    lane.querySelector('.fc-card').hidden = true
    lane.setAttribute('aria-label', `Lane ${i+1}`)
    if (!tapped && !beat.blocker) return
    const good = beat.blocker && tapped
    const saved = !good && shield
    const result = strike(streak,shield,good)
    streak=result.streak
    shield=result.shield
    mistakes+=result.damage
    if(saved) saves++
    if(good) caught++
    if(!tapped&&!saved) missed++
    feedback(lane,beat,good,tapped,saved)
    sound(saved?'tap':streak===4?'win':good?'good':'bad')
    update()
    if (mistakes >= 4) finish()
  }
  function tap(i) {
    if (!over && !signal.aborted && !paused()) resolve(i, true)
  }
  lanes.forEach((lane, i) => lane.addEventListener('click', () => tap(i), {signal}))
  document.addEventListener('keydown', e => {
    if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && /^[123]$/.test(e.key)) tap(Number(e.key)-1)
  }, {signal})
  let frame
  function draw(now) {
    if (signal.aborted || over) return
    if (panel.classList.contains('fc-frozen')!==paused()) panel.classList.toggle('fc-frozen',paused())
    if (previous != null && !paused()) t += Math.max(0,Math.min(80, now - previous))
    previous = now
    if (!paused()) {
      for (const b of active) if (b && t >= b.end) resolve(b.lane, false)
      if (over || signal.aborted) return
      if (t >= end) return finish()
      while (next < beats.length && beats[next].start <= t) {
        const b = beats[next++], lane = lanes[b.lane]
        active[b.lane] = b
        const card = lane.querySelector('.fc-card')
        card.className = 'fc-card ' + (b.blocker ? 'fc-urgent' : 'fc-noise')
        card.innerHTML = icon(b.blocker ? 'alert' : 'chat') + `<span>${b.label}</span>`
        if(next===1) card.classList.add('fc-first')
        if(!reduced)card.animate([{opacity:.45,scale:.83},{scale:1.035,offset:.72},{opacity:1,scale:1}],{duration:200,easing:'ease-out'})
        lane.setAttribute('aria-label', `Lane ${b.lane+1}, ${b.blocker ? 'blocker' : 'chatter'}, ${b.label}`)
        card.hidden = false
      }
      for (const b of active) if (b) {
        const fraction = (t-b.start)/(b.end-b.start)
        const y = (reduced ? fraction : .78*fraction + .22*fraction*fraction)*100
        const card = lanes[b.lane].querySelector('.fc-card')
        card.style.top = y + '%'
        card.style.transform = `translateY(-${y}%)`
      }
      const left = Math.ceil((end-t) / 1000) + 's'
      if (seconds.textContent !== left) seconds.textContent = left
    }
    frame = requestAnimationFrame(draw)
  }
  update()
  draw(performance.now())
  signal.addEventListener('abort', () => cancelAnimationFrame(frame), {once:true})
}

// A set bit represents a half-hour already booked. A task can't cross lunch.
export function fits(mask, start, size) {
  return start >= 0 && start + size <= 16 && start % 8 + size <= 8 &&
    !(mask & (((1 << size) - 1) << start))
}

export function scopePlan(seed, level) {
  const roll = random(seed)
  const jobs = [
    ['Fix login', 'Fix sync', 'Patch API'][roll(3)],
    ['Test fix', 'Run tests', 'Test API'][roll(3)],
    ['Review', 'QA run', 'Release'][roll(3)],
    'Dark UI', 'Hotkeys', 'Polish', 'Icons'
  ]
  const sizes = [[3,2,2,3,3,2,1],[3,3,2,3,2,2,1],[4,3,2,3,2,2,1]][level-1]
  const tasks = jobs.map((label, i) => ({
    label, size:sizes[i], gems: i < 3 ? 0 : sizes[i] + roll(3)
  }))
  const locks = [1+roll(6), 9+roll(6)]
  const mask = (1 << locks[0]) | (1 << locks[1])
  // Bin packing over gaps gives the true bonus ceiling, including fragmented days.
  const gaps = [locks[0], 7-locks[0], locks[1]-8, 15-locks[1]]
  function best(i) {
    if (i === tasks.length) return 0
    const {size,gems} = tasks[i]
    let top = gems ? best(i+1) : -Infinity
    for (let j=0; j<gaps.length; j++) {
      if (size > gaps[j]) continue
      gaps[j] -= size
      top = Math.max(top, gems + best(i+1))
      gaps[j] += size
    }
    return top
  }
  return {tasks, locks, mask, max:best(0)}
}

export function scope(ctx) {
  const {root, signal, sound} = ctx
  const {tasks, locks, mask, max} = scopePlan(ctx.seed,ctx.level)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const positions = tasks.map(() => -1)
  let selected = 0, over = false
  root.innerHTML = `<div class="fc-game fc-scope">
    <div class="fc-plan"><span>${icon('time')} Plan your day</span><span class="fc-bonus"></span></div>
    <div class="fc-calendar"></div>
    <div class="fc-guide" role="status"></div>
    <div class="fc-caption"><span>Must ship</span><span class="fc-count"></span></div>
    <div class="fc-jobs fc-core"></div>
    <div class="fc-caption fc-extra"><span>Extras</span><span>Cut what won’t fit</span></div>
    <div class="fc-jobs fc-perks"></div>
    <div class="fc-actions"><button type="button" data-reset>Reset</button><button type="button" data-ship>${icon('deploy')} Ship it</button></div>
  </div>`
  const get = selector => root.querySelector(selector)
  const guide = get('.fc-guide')
  const ship = get('[data-ship]')
  const cards = tasks.map(({label,size,gems}, index) => {
    const card = document.createElement('button')
    card.type = 'button'
    card.className = 'fc-job fc-j' + index
    card.dataset.job = index
    card.innerHTML = `<strong>${label}</strong><span class="fc-units">${'<i></i>'.repeat(size)}${gems ? `<b>${icon('gem')}${gems}</b>` : ''}</span>`
    get(gems ? '.fc-perks' : '.fc-core').append(card)
    return card
  })
  const placed = i => positions[i] >= 0
  const essentials = () => positions.slice(0,3).filter(p => p >= 0).length
  const bonus = () => tasks.reduce((sum, job, i) => sum + (placed(i) ? job.gems : 0), 0)
  const booked = () => tasks.reduce((busy, job, i) =>
    placed(i) ? busy | (((1 << job.size)-1) << positions[i]) : busy, mask)

  // Allow a tap anywhere in a fitting gap, preferring to start under the finger.
  function placement(slot) {
    if (selected < 0) return -1
    const {size} = tasks[selected], busy = booked()
    for (let offset = 0; offset < size; offset++) {
      if (fits(busy, slot - offset, size)) return slot - offset
    }
    return -1
  }
  function render(added = -1) {
    get('.fc-bonus').innerHTML = `${icon('gem')} ${bonus()} / ${max}`
    get('.fc-count').textContent = essentials() + '/3 ready'
    ship.disabled = essentials() < 3
    let html = ''
    for (let slot=0; slot<16; slot++) {
      if (!(slot%8)) html += `<strong>${slot ? 'PM' : 'AM'}</strong>`
      const i = positions.indexOf(slot)
      const time = (slot < 8 ? 9 : 14) + Math.floor((slot%8)/2)
      const hour = time + (slot%2 ? ':30' : ':00')
      if (i >= 0) {
        const {size,label} = tasks[i]
        html += `<button type="button" data-job="${i}" class="fc-piece fc-j${i}${added === i ? ' fc-drop' : ''}" style="grid-column:span ${size}" aria-label="Remove ${label} at ${hour}">${size === 1 ? icon('gem') : label}</button>`
        slot += size - 1
      } else if (locks.includes(slot)) {
        html += `<span class="fc-meet" title="Meeting at ${hour}" aria-label="Meeting at ${hour}">${icon('lock')}</span>`
      } else {
        const ok = placement(slot) >= 0
        html += `<button type="button" class="fc-space ${ok ? 'fc-fits' : ''}" data-slot="${slot}" aria-label="${hour}, ${ok ? 'fits' : 'free'}">+</button>`
      }
    }
    get('.fc-calendar').innerHTML = html
    cards.forEach((card,i) => {
      card.classList.toggle('fc-chosen', i===selected)
      card.classList.toggle('fc-done', placed(i))
      card.setAttribute('aria-pressed', String(i===selected))
      const job = tasks[i]
      card.setAttribute('aria-label', `${placed(i) ? 'Remove' : 'Select'} ${job.label}, ${job.size} slots, ${job.gems ? job.gems + ' gems' : 'required'}`)
    })
    if(added>=0 && !reduced) {
      const target=get(tasks[added].gems ? '.fc-bonus' : '.fc-count')
      target.animate([{scale:.85},{scale:1.12,color:'#fff6df'},{scale:1}],{duration:340})
      const start=get('.fc-drop').getBoundingClientRect()
      const end=target.getBoundingClientRect()
      const area=get('.fc-scope').getBoundingClientRect()
      const token=document.createElement('span')
      const gems=tasks[added].gems
      token.className='fc-token'
      token.innerHTML=gems?icon('gem')+'+'+gems:icon('check')
      token.style.left=(start.left+start.width/2-area.left)+'px'
      token.style.top=(start.top+start.height/2-area.top)+'px'
      const x=end.left+end.width/2-start.left-start.width/2
      const y=end.top+end.height/2-start.top-start.height/2
      get('.fc-scope').append(token)
      const fly=token.animate([{opacity:0,transform:'translate(-50%,-50%) scale(.7)'},{offset:.25,opacity:1,transform:'translate(-50%,-85%) scale(1)'},{opacity:0,transform:`translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.7)`}],{duration:580,easing:'ease-in-out'})
      fly.onfinish=()=>token.remove()
    }
    const any = !!get('.fc-fits')
    guide.textContent = bonus()===max && essentials()===3 ? 'Perfect fit! Ship for three stars.' : selected < 0 ? 'Fit extras for gems, or ship now. Tap work to undo.' :
      any ? `Tap + to fit ${tasks[selected].label} (${tasks[selected].size} slot${tasks[selected].size===1?'':'s'}). Tap work to undo.` :
      'No room. Tap a placed task to take it back.'
  }
  function act(event) {
    if (signal.aborted || ctx.paused() || over) return
    const button = event.target.closest('button')
    if (!button) return
    const action = button.dataset
    const focusedByKey = event.detail === 0
    let follow, added
    if ('ship' in action) {
      if (essentials() < 3) return
      over = true
      const gems = bonus()
      ctx.finish({stars:gems === max ? 3 : gems ? 2 : 1,
        summary:`All three essentials shipped with ${gems}/${max} bonus gems. ${gems === max ? 'You made every gap count!' : 'Try grouping small tasks around meetings for more gems.'}`})
      return
    } else if ('reset' in action) {
      positions.fill(-1)
      selected = 0
      sound('tap')
    } else if ('job' in action) {
      selected = Number(action.job)
      positions[selected] = -1
      sound('tap')
      follow = '.fc-fits'
    } else if ('slot' in action) {
      const start = placement(Number(action.slot))
      if (start < 0) {
        sound('bad')
        if(!reduced) button.animate([{translate:'-4px 0'},{translate:'4px 0'},{translate:'0 0'}],{duration:180})
        guide.textContent = bonus()===max && essentials()===3 ? 'Perfect fit! Ship for three stars.' : selected < 0 ? 'Pick an extra below, or ship now.' :
          get('.fc-fits') ? 'Pick a bright + with room for the entire task.' : 'No room. Tap a placed task to take it back.'
        return
      }
      added = selected
      positions[selected] = start
      selected = positions.findIndex((p,i) => i < 3 && p < 0)
      sound('good')
      follow = selected < 0 ? '.fc-perks .fc-job:not(.fc-done)' : '.fc-fits'
    }
    render(added)
    if (focusedByKey && follow) (get(follow) ?? get('.fc-chosen') ?? ship).focus()
  }
  // Preview every cell a block would cover before committing a move.
  const calendar=get('.fc-calendar')
  function preview(e) {
    calendar.querySelectorAll('.fc-preview').forEach(cell=>cell.classList.remove('fc-preview'))
    const cell=e.target.closest('.fc-fits')
    if(!cell) return
    const first=placement(Number(cell.dataset.slot))
    if(first>=0) for(let i=0;i<tasks[selected].size;i++) get('[data-slot="'+(first+i)+'"]').classList.add('fc-preview')
  }
  calendar.addEventListener('pointerover',preview,{signal})
  calendar.addEventListener('focusin',preview,{signal})
  calendar.addEventListener('pointerleave',()=>calendar.querySelectorAll('.fc-preview').forEach(cell=>cell.classList.remove('fc-preview')),{signal})
  get('.fc-scope').addEventListener('click', act, {signal})
  render()
}
