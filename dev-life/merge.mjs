// Both games run entirely on the shell's clock. Game state is separate from rendering.
function random(seed) {
  let state = seed >>> 0
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
}
function shuffle(array, rng) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[array[i], array[j]] = [array[j], array[i]]
  }
  return array
}

const ids = [0, 1, 2, 3]
const files = ['api.js', 'ui.js', 'test.js', 'docs.md']
const crew = ['ZAP', 'PIX', 'DOT', 'NIX']
const waves = 8

// Enumerate legal matchings. A bot can jump directly to any of its available sockets.
function route(board) {
  let best = { cost: Infinity }
  function visit(path, cost) {
    if (cost >= best.cost) return
    const i = path.length
    if (i === 4) {
      best = { cost, path }
      return
    }
    for (const file of board.allowed[i]) {
      if (!path.includes(file)) visit([...path, file], cost + Number(board.picks[i] !== file))
    }
  }
  visit([], 0)
  return best
}

function puzzle(seed, wave, level) {
  const rng = random(seed + wave * 9131 + level * 37)
  const depth = wave === 0 ? 1 : wave < 3 ? Math.min(2, level) : wave < 6 ? 2 : level === 1 ? 2 : 3
  const order = shuffle([...ids], rng)
  const target = shuffle([...ids], rng)
  const picks = [...target]
  const allowed = target.map(file => [file])
  // A locked bot starts a chain, a three-way collision, or two separate jams.
  // Add alternate ports only when they preserve the intended difficulty.
  const split = depth === 2 && wave === 3
  const pileup = depth >= 2 && (wave === 4 || wave === 6)
  for (let i = 1; i <= depth; i++) {
    const bot = order[i]
    const source = split && i === 2 ? 3 : pileup && i === 2 ? 0 : i - 1
    picks[bot] = target[order[source]]
    allowed[bot].push(picks[bot])
  }
  for (const bot of order.slice(1)) {
    const extras = shuffle(ids.filter(file => !allowed[bot].includes(file)), rng)
    const count = wave === 0 ? 0 : level === 1 ? 1 : Math.floor(rng() * 3)
    for (const file of extras.slice(0, count)) {
      allowed[bot].push(file)
      if (route({ picks, allowed }).cost < depth) allowed[bot].pop()
    }
  }
  return { picks, allowed, par: depth, moves: 0 }
}

function clock(ctx, tick) {
  let last = performance.now()
  const scene = ctx.root.querySelector('.mg-game')
  function frame(now) {
    if (ctx.signal.aborted) return
    const dt = Math.min(.1, Math.max(0, (now-last) / 1000))
    last = now
    const paused = ctx.paused()
    scene.classList.toggle('mg-paused', paused)
    if (!paused && tick(dt)) return
    id = requestAnimationFrame(frame)
  }
  let id = requestAnimationFrame(frame)
  ctx.signal.addEventListener('abort', () => cancelAnimationFrame(id), { once: true })
}

function bindKeys(ctx, getButton) {
  document.addEventListener('keydown',e => {
    if (ctx.paused() || e.repeat || e.altKey || e.metaKey || e.ctrlKey) return
    const button = getButton(e.key.toLowerCase())
    if (!button || button.disabled) return
    e.preventDefault()
    button.click()
  }, { signal:ctx.signal })
}

function glitter(count=12) {
  return `<span class="mg-glitter" aria-hidden="true">${Array.from({length:count},(_,i) => {
    const angle = i*2.4
    return `<i style="--dx:${Math.round(Math.cos(angle)*54)}px;--dy:${Math.round(Math.sin(angle)*32)-11}px;--d:${i%5*37}ms"></i>`
  }).join('')}</span>`
}

// Draw in CSS pixels so the signal reaches its own socket after any resize.
function patchCables(grid) {
  const wires = grid.querySelector('.mg-cables')
  const bounds = grid.getBoundingClientRect()
  if (!bounds.width || !wires) return
  const x = rect => Math.round(rect.left-bounds.left+rect.width/2)
  const y = rect => Math.round(rect.bottom-bounds.top)
  wires.innerHTML = [...grid.querySelectorAll('.mg-row')].map(row => {
    const socket = row.querySelector('[aria-pressed=true]')
    const button = socket.getBoundingClientRect()
    const bot = row.querySelector('.mg-name').getBoundingClientRect()
    const start = x(bot), end = x(button)
    const baseline = y(button)+7
    const track = `M${start} ${y(bot)-1} V${baseline-4} l4 4 H${end-4} l4 -4 V${y(button)-2}`
    return `<g data-state="${socket.dataset.state}">
      <path d="${track}" stroke="var(--ink)" stroke-width="6"/>
      <path d="${track}" stroke="currentColor" stroke-width="3"/>
      <path class="mg-signal" d="${track}" stroke="#fff" stroke-width="2" stroke-dasharray="8 35"/>
      <rect x="${start-3}" y="${y(bot)-2}" width="6" height="5" fill="currentColor"/>
      <rect x="${end-4}" y="${y(button)-3}" width="8" height="5" fill="currentColor"/>
    </g>`
  }).join('')
}

const paths = {
  lock:'M4 5V2H5V1H11V2H12V5H14V15H2V5ZM6 5H10V3H6ZM7 8V12H9V8Z',
  check:'M1 8H3V10H5V12H7V10H9V8H11V6H13V4H15V8H13V10H11V12H9V14H5V13H3V11H1Z',
  warn:'M6 1H10V10H6ZM6 12H10V15H6Z',
  push:'M7 1H9V3H11V5H13V7H15V9H10V15H6V9H1V7H3V5H5V3H7Z',
  undo:'M1 6H3V4H5V2H7V5H13V7H15V13H13V15H5V12H12V8H7V11H5V9H3V7H1Z'
}
function icon(id) {
  return `<svg class="mg-icon" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${paths[id]}"/></svg>`
}
function face(i) {
  const ornament = [
    'M8 4V1H12V3H10V4Z','M4 5V1H6V3H8V5ZM12 5V3H14V1H16V5Z',
    'M6 4V2H8V1H12V2H14V4Z','M3 5V2H5V5ZM15 5V2H17V5Z'
  ][i]
  return `<svg class="mg-bot" viewBox="0 0 20 17" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="currentColor" d="${ornament}M2 6H4V4H16V6H18V8H20V12H18V14H16V15H4V14H2V12H0V8H2Z"/>
    <path fill="#fff" opacity=".6" d="M4 4H16V5H4ZM2 6H3V8H2Z"/>
    <path fill="var(--ink)" d="M4 7H16V13H4Z"/>
    <path fill="currentColor" class="mg-eyes" d="M6 8H8V11H6ZM12 8H14V11H12Z"/>
    <path fill="var(--pink)" class="mg-scowl" d="M5 8H7V9H9V11H7V10H5ZM11 9H13V8H15V10H13V11H11Z"/>
    <path fill="#000" opacity=".25" d="M4 14H16V15H4ZM0 8H2V12H0ZM18 8H20V12H18Z"/>
  </svg>`
}

function mergeStars(cleared, extra) {
  return cleared === waves && extra <= 4 ? 3 : cleared >= 6 ? 2 : cleared >= 4 ? 1 : 0
}

export function merge(ctx) {
  const { root, level, seed, signal, sound } = ctx
  let wave = 0, cleared = 0, extra = 0, done = false
  let board, time, budget, breakTime = 0, streak = 0
  root.innerHTML = `<div class="mg-game mg-merge">
    <div class="mg-rule">One bot per file. Tap an empty socket<span class="mg-keys"> or press its number</span> to reroute.</div>
    <div class="mg-hud"><b class="mg-wave"></b><span class="mg-chain"></span><span class="mg-count"></span><strong class="mg-time"></strong></div>
    <div class="mg-bar"><div></div></div>
    <div class="mg-switch"></div>
    <div class="mg-note" role="status"></div>
    <div class="mg-foot"><span>${icon('lock')} Fixed</span><span>— Blocked</span><span class="mg-moves"></span></div>
  </div>`
  const $ = query => root.querySelector(query)
  const grid = $('.mg-switch'), note = $('.mg-note'), bar = $('.mg-bar div'), timer = $('.mg-time')
  function renderBoard() {
    const { picks, allowed } = board
    const counts = ids.map(f => picks.filter(target => target === f).length)
    let key = 0
    for (const f of ids) {
      grid.children[f+1].dataset.state = counts[f] > 1 ? 'hot' : counts[f] === 0 ? 'free' : 'set'
      grid.children[f+1].lastElementChild.textContent = counts[f] > 1 ? `${counts[f]} BOTS` : counts[f] ? 'OK' : 'OPEN'
    }
    for (const [i, row] of [...grid.querySelectorAll('.mg-row')].entries()) {
      const hot = counts[picks[i]] > 1
      row.classList.toggle('mg-conflict', hot)
      for (const button of row.querySelectorAll('button')) {
        const f = Number(button.dataset.file)
        const chosen = picks[i] === f
        button.dataset.state = chosen ? (hot ? 'hot' : 'set') : 'empty'
        button.setAttribute('aria-pressed', chosen)
        button.dataset.key = chosen ? '' : String(++key)
        button.innerHTML = chosen ? icon(allowed[i].length === 1 ? 'lock' : hot ? 'warn' : 'check') + (hot ? glitter(6) : '')
          : `<i><kbd class="mg-keys">${key}</kbd></i>`
      }
    }
    $('.mg-moves').textContent = `Moves ${board.moves} / par ${board.par}`
    const clashes = files.filter((_, f) => counts[f] > 1)
    note.textContent = clashes.length ? `Conflict on ${clashes.join(' + ')}` : 'All clear • merged!'
    note.dataset.state = clashes.length ? 'hot' : 'set'
    patchCables(grid)
    return clashes.length === 0
  }
  function countdown() {
    timer.textContent = `${Math.max(0, time).toFixed(1)}s`
    timer.classList.toggle('mg-low',time<2)
    bar.style.transform = `scaleX(${Math.max(0, time/budget)})`
    bar.style.background = time / budget < .3 ? 'var(--pink)' : 'var(--gold)'
  }
  function next() {
    breakTime = 0
    board = puzzle(seed, wave, level)
    budget = time = (5.4 + board.par * 1.15 - level * .65 + (wave === 0 ? 4 : 0)) * (ctx.relaxed ? 1.65 : 1)
    $('.mg-wave').textContent = `Batch ${wave+1}/${waves}`
    $('.mg-count').textContent = `${cleared} merged`
    grid.classList.remove('mg-merged','mg-crash')
    grid.innerHTML = `<div class="mg-heading">BOT</div>` +
      files.map(file => `<div class="mg-file">${file}<small></small></div>`).join('') +
      crew.map((name,i) => `<div class="mg-row">
        <div class="mg-name">${face(i)}${name}</div>
        ${ids.map(f => board.allowed[i].includes(f)
          ? `<button type="button" class="mg-port" data-bot="${i}" data-file="${f}" aria-label="${name}, ${files[f]}" ${board.allowed[i].length === 1 ? 'disabled' : ''}></button>`
          : '<div class="mg-block">—</div>').join('')}
        </div>`).join('') + '<svg class="mg-cables" fill="none" aria-hidden="true"></svg>'
    renderBoard()
    countdown()
  }
  grid.addEventListener('click', e => {
    const button = e.target.closest('.mg-port')
    if (!button || button.disabled || breakTime || done || ctx.paused()) return
    const i = +button.dataset.bot, f = +button.dataset.file
    if (board.picks[i] === f) return
    board.picks[i] = f
    board.moves++
    if (renderBoard()) {
      cleared++
      extra += board.moves - board.par
      const clean = board.moves === board.par
      streak = clean ? streak+1 : 0
      $('.mg-chain').textContent = streak ? `×${streak} par` : ''
      $('.mg-count').textContent = `${cleared} merged`
      grid.classList.add('mg-merged')
      grid.insertAdjacentHTML('beforeend',`<div class="mg-payoff" aria-hidden="true">${glitter(24)}${clean?'PERFECT!':'MERGED!'}</div>`)
      sound(clean && streak%3===0 ? 'level' : 'good')
      breakTime = .88
    } else sound('tap')
  }, { signal })
  next()
  bindKeys(ctx,key=>/^[1-9]$/.test(key) && grid.querySelector(`[data-key="${key}"]`))
  const observer = new ResizeObserver(()=>patchCables(grid))
  observer.observe(grid)
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
  clock(ctx, dt => {
    if (breakTime > 0) {
      breakTime -= dt
      if (breakTime <= 0) {
        if (++wave < waves) next()
        else {
          done = true
          ctx.finish({ stars: mergeStars(cleared, extra), summary: `${cleared} of ${waves} batches merged. ${extra} extra moves on clean batches. For 3 stars, clear all eight within 4 moves of total par.` })
          return true
        }
      }
    } else {
      time -= dt
      countdown()
      if (time <= 0) {
        grid.classList.add('mg-crash')
        streak = 0
        $('.mg-chain').textContent = ''
        breakTime = 1.4
        sound('bad')
        const solution = route(board).path
        for (const [i,file] of solution.entries()) {
          if (board.picks[i] !== file) grid.querySelector(`[data-bot="${i}"][data-file="${file}"]`).classList.add('mg-hint')
        }
        note.textContent = 'Crash! Gold shows the fix.'
      }
    }
  })
}

const stages = [0, 5, 15, 35, 65, 100]
const regions = ['US', 'EU', 'Asia']
const gracePeriod = game => (1.25 - game.level * .2) * (game.relaxed ? 2 : 1)
const trustRate = (game,stage) => (4 + stages[stage] * .065) * (game.relaxed ? .5 : 1)
function rollout(seed, level, relaxed) {
  const rng = random(seed)
  const sites = ids.slice(0,3).map(i => {
    const count = level === 1 ? (i === 1 ? 2 : 1) : level === 3 && i !== 1 ? 3 : 2
    const faults = shuffle([1,2,3,4,5], rng).slice(0,count)
    const duration = stages.map(() => 2.1 + rng() * .9)
    return { stage: 0, state: 'ready', faults, duration, elapsed: 0, loss: 0 }
  })
  return { sites, trust: 100, recoveries: 0, mistakes: 0, level, relaxed }
}
function action(game, site, push) {
  if (game.trust <= 0 || !['ready','alarm'].includes(site.state)) return
  if (site.state === 'ready' && push) {
    site.stage++
    site.state = 'scan'
    site.elapsed = 0
    return 'tap'
  }
  if (site.state === 'alarm' && !push) {
    site.quick = site.elapsed <= gracePeriod(game)
    site.faults = site.faults.filter(s => s !== site.stage)
    site.stage--
    site.state = 'patch'
    site.elapsed = 0
    game.recoveries++
    return 'good'
  }
  if (site.state === 'ready' && !site.stage) return
  // The safety interlock blocks an unsafe expansion or an unnecessary undo.
  game.trust = Math.max(0, game.trust - 10)
  game.mistakes++
  site.loss = .85
  return 'bad'
}
function advance(game, dt, sound) {
  for (const site of game.sites) {
    site.elapsed += dt
    site.loss = Math.max(0, site.loss - dt)
    if (site.state === 'scan' && site.elapsed >= site.duration[site.stage]) {
      site.state = site.faults.includes(site.stage) ? 'alarm' : site.stage === stages.length - 1 ? 'live' : 'ready'
      site.elapsed = 0
      sound(site.state === 'alarm' ? 'bad' : site.state === 'live' ? 'unlock' : 'ding')
    } else if (site.state === 'patch' && site.elapsed >= .85) {
      site.state = 'ready'
      site.elapsed = 0
    } else if (site.state === 'alarm') {
      const billed = Math.min(dt, Math.max(0, site.elapsed - gracePeriod(game)))
      const rate = trustRate(game,site.stage)
      game.trust = Math.max(0, game.trust - billed * rate)
    }
  }
  if (game.trust <= 0) return 0
  if (game.sites.every(s => s.state === 'live')) return game.trust >= 85 ? 3 : game.trust >= 55 ? 2 : 1
}

function skyline(seed) {
  const rng = random(seed)
  let art = `<g class="mg-sun"><path fill="#ffd387" d="M90 9H109V12H114V16H117V33H83V16H86V12H90Z"/>
    <path d="M83 22H117M83 25H117M83 29H117" stroke="#e97992"/></g>`
  for (let i = 0; i < 25; i++) {
    art += `<rect x="${~~(rng()*300)}" y="${~~(rng()*16)}" width="1" height="1" fill="#ffecd8"/>`
  }
  art += `<g class="mg-clouds" fill="#ffc0c9" opacity=".5">
   ${[0,1].map(offset=>`<path transform="translate(${offset*300} 0)" d="M6 20H24V16H29V13H42V16H51V18H64V21H6ZM129 12H149V9H159V7H169V11H179V13H129ZM203 18H208V16H212V13H225V16H237V19H203Z"/>`).join('')}
   </g>
   <g class="mg-ship">
    <path d="M0 6H6V5H13V2H19V4H24V6H27V9H5V8H0Z" fill="#17132e"/>
    <path d="M13 3H19V5H13Z" fill="#8df7ff"/>
    <path d="M2 5H16V6H23V8H4V7H2Z" fill="#ffc053"/>
    <path d="M8 9H12V11H8ZM19 9H23V11H19Z" fill="#50caff"/>
    <path d="M0 7H-6M-12 7H-17" stroke="#a2ffff"/>
   </g>`
  for (const color of ['#694577','#372c59']) {
    for (let x = 0; x < 300;) {
      const w = 5 + ~~(rng()*16)
      const h = 5 + ~~(rng()*(color === '#694577' ? 24 : 18))
      art += `<rect x="${x}" y="${48-h}" width="${w}" height="${h}" fill="${color}"/>`
      for (let y = 47-h+3; y < 48; y+=4) {
        for (let dx = 2; dx < w-1; dx+=3) {
          if (rng() < .4) art += `<rect x="${x+dx}" y="${y}" width="1" height="2" fill="#ffc679"/>`
        }
      }
      x+=w
    }
  }
  art += `<path d="M0 45H300" stroke="var(--ink)" stroke-width="4"/>
    <g class="mg-train" fill="#76d6ff">
    ${[0,1,2,3,4].map(n=>`<path transform="translate(${n*13} 0)" d="M0 46V42H12V46ZM2 43V44H4V43ZM6 43V44H8V43Z" fill-rule="evenodd"/>`).join('')}</g>`
  return `<svg class="mg-sky" viewBox="0 0 300 48" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${art}</svg>`
}
function tower() {
  return `<svg class="mg-tower" viewBox="0 0 40 37" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="var(--ink)" d="M0 37V14H3V10H5V7H9V2H11V7H29V2H31V7H35V10H37V14H40V37Z"/>
    <path fill="currentColor" d="M8 1H12V5H8ZM28 1H32V5H28ZM4 12H36V37H4Z"/>
    <path fill="#efe0ff" d="M7 9H33V12H7Z"/>
    <path fill="#0004" d="M31 12H36V37H31Z"/>
    <path fill="var(--ink)" d="M7 15H33V26H7ZM7 28H33V35H7Z"/>
    <path class="mg-led" fill="currentColor" d="M10 30H13V33H10ZM15 30H18V33H15ZM23 31H30V32H23Z"/>
    <path class="mg-happy" fill="currentColor" d="M10 19H12V17H15V19H17V21H15V20H12V21H10ZM23 19H25V17H28V19H30V21H28V20H25V21H23ZM17 21H19V22H21V21H23V23H17Z"/>
    <path class="mg-eyes" fill="currentColor" d="M12 17H15V22H12ZM25 17H28V22H25ZM17 21H23V23H17Z"/>
    <path class="mg-scowl" fill="currentColor" d="M10 17H13V19H15V22H12V20H10ZM25 19H27V17H30V20H28V22H25ZM17 21H23V23H17ZM17 23V24H15V23ZM23 23H25V24H23Z"/>
  </svg>`
}

export function deploy(ctx) {
  const { root, seed, level, relaxed, signal, sound } = ctx
  const game = rollout(seed, level, relaxed)
  let done = false, traceClock = 0
  const rng = random(seed ^ 42)
  root.innerHTML = `<div class="mg-game mg-deploy">
    <div class="mg-rule">Push each region to 100%. Roll back red spikes fast to save trust.</div>
    <div class="mg-hud"><b>Trust <span class="mg-trust">100</span></b><span class="mg-risk"></span><span class="mg-live"></span></div>
    <div class="mg-bar"><div></div></div>
    <div class="mg-flight">${skyline(seed)}
      ${regions.map((name,i) => `<section class="mg-site" data-i="${i}" aria-label="${name} rollout">
        <div class="mg-launch">${tower()}${glitter(18)}
          <div class="mg-fx" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="mg-banner"></div>
        </div><div class="mg-rack">
        <div class="mg-traffic">${name} <b>0%</b></div>
        <div class="mg-steps">${'<i></i>'.repeat(5)}</div>
        <svg class="mg-trace" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
          <path stroke="#493767" fill="none" d="M0 8H100M0 16H100M0 24H100M20 0V32M40 0V32M60 0V32M80 0V32"/>
          <path stroke="#f9749866" stroke-dasharray="3 3" d="M0 12H100"/>
          <polygon fill="currentColor" opacity=".12"/>
          <polyline fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
          <rect x="97" width="3" height="3" fill="var(--paper)"/>
        </svg>
        <div class="mg-state" role="status"></div>
        <button type="button" class="mg-push" aria-label="Push ${name}">${icon('push')} Push <kbd class="mg-keys">${i+1}</kbd></button>
        <button type="button" class="mg-undo" aria-label="Roll back ${name}">${icon('undo')} Roll back <kbd class="mg-keys">${'QWE'[i]}</kbd></button>
        </div></section>`).join('')}
    </div>
    <div class="mg-log" role="status"></div>
  </div>`
  const sites = [...root.querySelectorAll('.mg-site')].map(el => ({
    el, push: el.querySelector('.mg-push'), undo: el.querySelector('.mg-undo'),
    status: el.querySelector('.mg-state'), label: el.querySelector('b'),
    steps: el.querySelectorAll('.mg-steps i'), line: el.querySelector('polyline'),
    fill: el.querySelector('polygon'), point: el.querySelector('.mg-trace rect'),
    banner: el.querySelector('.mg-banner'),
    trace: Array.from({length: 26}, () => 25 + ~~(rng()*4))
  }))
  const trust = root.querySelector('.mg-trust'), live = root.querySelector('.mg-live')
  const bar = root.querySelector('.mg-bar div'), log = root.querySelector('.mg-log')
  const sky = root.querySelector('.mg-sky'), warning = root.querySelector('.mg-risk')
  const put = (el, text) => { if (el.textContent !== text) el.textContent = text }
  function draw(sample) {
    const count = game.sites.filter(s => s.state === 'live').length
    const bad = game.sites.filter(s => s.state === 'alarm').length
    const mistake = game.sites.findIndex(s => s.loss > 0)
    put(live, `${count}/3 live`)
    put(trust, String(Math.floor(game.trust)))
    const drain = game.sites.reduce((rate,s)=>rate+(s.state==='alarm' && s.elapsed>gracePeriod(game)?trustRate(game,s.stage):0),0)
    put(warning,drain ? `−${drain.toFixed(1)} / sec` : bad ? 'Roll back!' : `${game.recoveries} fixed`)
    warning.classList.toggle('mg-low',!!bad)
    sky.classList.toggle('mg-danger',!!bad)
    bar.style.transform = `scaleX(${game.trust/100})`
    bar.style.background = bad ? 'var(--pink)' : 'var(--mint)'
    log.dataset.state = bad || mistake >= 0 ? 'hot' : 'set'
    put(log, mistake >= 0 ? `${regions[mistake]} • unsafe command, −10 trust`
      : bad ? `${bad} outage${bad > 1 ? 's' : ''}! Roll back flashing regions.`
      : count === 3 ? 'Shipped worldwide!' : game.recoveries ? `${game.recoveries} fixed • push again when ready` : 'Push in parallel or handle one region at a time.')
    sites.forEach((ui, i) => {
      const { stage, state, elapsed, duration } = game.sites[i]
      if (ui.el.dataset.state !== state) {
        ui.el.dataset.state = state
        put(ui.banner,{ready:'',scan:'',alarm:'!!',patch:game.sites[i].quick?'No loss!':'Patched',live:'Live!'}[state])
        put(ui.label, `${stages[stage]}%`)
        put(ui.status, { ready:'Ready', alarm:'Outage!', patch:'Fixing…', scan:'Checking', live:'Live!' }[state])
        ui.push.disabled = !['ready','alarm'].includes(state)
        ui.undo.disabled = ui.push.disabled || stage === 0
        ui.steps.forEach((step, j) => step.classList.toggle('mg-lit', j < stage))
        if (state === 'alarm') ui.trace.splice(-3,3,9,4,7)
      }
      if (state === 'scan') ui.steps[stage-1].style.setProperty('--progress', (elapsed/duration[stage]).toFixed(3))
      if (sample) {
        ui.trace.shift()
        ui.trace.push(state === 'alarm' ? 2 + ~~(rng()*9) : state === 'scan' ? 16 + ~~(rng()*11) : 24 + ~~(rng()*5))
        const points = ui.trace.map((v,j) => `${j*4},${v}`).join(' ')
        ui.line.setAttribute('points', points)
        ui.fill.setAttribute('points','0,32 '+points+' 100,32')
        ui.point.setAttribute('y',ui.trace.at(-1)-1.5)
      }
    })
  }
  function result(stars) {
    done = true
    ctx.finish({ stars, summary: `${game.sites.filter(s => s.state === 'live').length}/3 regions live. ${game.recoveries} outages fixed. ${Math.floor(game.trust)} trust left. Keep 85 for 3 stars.` })
  }
  root.querySelector('.mg-flight').addEventListener('click', e => {
    const button = e.target.closest('button')
    if (!button || button.disabled || ctx.paused() || done) return
    const site = game.sites[+button.closest('.mg-site').dataset.i]
    const effect = action(game, site, button.classList.contains('mg-push'))
    if (effect) sound(effect)
    draw(true)
  }, { signal })
  bindKeys(ctx,key=>{
    const n='123qwe'.indexOf(key)
    return n>=0 && sites[n%3][n<3?'push':'undo']
  })
  draw(true)
  clock(ctx, dt => {
    const stars = advance(game, dt, sound)
    traceClock += dt
    draw(traceClock >= .085)
    if (traceClock >= .085) traceClock = 0
    if (stars !== undefined) {
      result(stars)
      return true
    }
  })
}

export const mergeLogic = { puzzle, route, mergeStars, rollout, action, advance }
