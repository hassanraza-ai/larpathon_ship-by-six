// The current route stays selected. At the fork a packet adds 2–3 heat,
// idle servers cool, and occasional outside traffic occupies a lane.
function random(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}
const lanes = [0, 1, 2]
const cap = 5
export function trafficPlan(seed, level, relaxed = false) {
  const roll = random(seed ^ 0xa1cc1e)
  const count = 22 + 4 * level
  const waves = Array.from({length:count}, (_,i) => ({
    load: i < 3 ? 3 : roll() < .52 ? 3 : 2,
    burst: i > 3 && i % (5-level) === 0 ? Math.floor(roll()*3) : -1,
    seconds: (relaxed ? 1.4 : 1) * (!i ? 2.7 : (26.5/(count-1)) * (1.21 - .42*i/count))
  }))
  return { waves, heat:[0,0,0], lane:1, index:0, elapsed:0, sent:0, combo:0, best:0 }
}
export function available(g, i) {
  return g.heat[i] + (g.waves[g.index]?.load ?? 0) <= cap
}
export function routePacket(g) {
  if (g.index >= g.waves.length) return
  const ok = available(g,g.lane)
  if (ok) {
    g.sent++
    g.best = Math.max(g.best, ++g.combo)
  } else g.combo = 0
  g.heat = g.heat.map((heat,i) => i === g.lane
    ? Math.min(cap, heat + g.waves[g.index].load) : Math.max(0,heat-2))
  g.index++
  const next = g.waves[g.index]
  if (next && next.burst >= 0 && lanes.some(i => i !== next.burst && available(g,i))) {
    g.heat[next.burst] = Math.max(4,g.heat[next.burst])
  }
  // If every lane would be hot, shed load on the coolest backup.
  if (next && !lanes.some(i => available(g,i))) g.heat[g.heat.indexOf(Math.min(...g.heat))] = 0
  return ok
}
export function trafficStars(sent,total) {
  const ratio = sent/total
  return ratio >= .95 ? 3 : ratio >= .8 ? 2 : ratio >= .6 ? 1 : 0
}

const mint = '#66f3c2', pink = '#fc7097', gold = '#ffcf53', ink = '#17132e', paper = '#fff6df'
const chassis = ['#82ceff','#bc9aff','#ffa875']
function renderer(canvas,seed) {
  const c = canvas.getContext('2d')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const rng = random(seed)
  let w, mid, height = 156, time = 0, stars, hills, reduced
  const laneX = i => Math.round(w*(i+.5)/3)
  function resize() {
    const width = Math.max(178, Math.round(canvas.offsetWidth / canvas.offsetHeight * height))
    if (width === w) return
    w = canvas.width = width
    canvas.height = height
    mid = Math.round(w/2)
    c.imageSmoothingEnabled = false
    stars = Array.from({length:w/3}, () => [rng()*w,rng()*115,1+Math.floor(rng()*3)])
    hills = Array.from({length:Math.ceil(w/9)}, () => Math.floor(rng()*36)+5)
  }
  function rect(x,y,a,b,color) {
    c.fillStyle=color
    c.fillRect(Math.round(x),Math.round(y),a,b)
  }
  function path(points, stroke, width, dash=[]) {
    c.beginPath()
    c.strokeStyle=stroke
    c.lineWidth=width
    c.setLineDash(dash)
    c.lineDashOffset=-time*32
    points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y))
    c.stroke()
  }
  function sky() {
    const sky = c.createLinearGradient(0,0,0,125)
    sky.addColorStop(0,'#161131')
    sky.addColorStop(.58,'#533191')
    sky.addColorStop(.84,'#e76b95')
    sky.addColorStop(1,'#ffb175')
    rect(0,0,w,125,sky)
    for (const [x,y,v] of stars) {
      const p = (x+time*v*2)%w
      rect(p,y,1,1,v===3 ? paper:'#a493dc')
      if (v===3 && Math.sin(x+time*3)>.64) {
        rect(p-1,y,3,1,paper)
        rect(p,y-1,1,3,paper)
      }
    }
    // Ringed planet, with a tiny moon in the opposite corner.
    const px=Math.round(w*.79), py=32+Math.round(Math.sin(time*.8)*2)
    for(let dy=-15;dy<=15;dy++) {
      const half=Math.round(Math.sqrt(225-dy*dy))
      rect(px-half,py+dy,2*half+1,1,dy<-11?'#fcd99c':dy<-8||dy===-3?'#ee8e8e':dy>7?'#aa4c8c':'#de628a')
    }
    for(let dx=-25;dx<=25;dx++) rect(px+dx,py+1-dx*.28,1,Math.abs(dx)>22?1:3,'#ffd17c')
    rect(px-24,py+6,5,1,'#fff9da')
    rect(w*.14,21,8,10,'#a5beff')
    rect(w*.14-1,23,10,6,'#a5beff')
    rect(w*.14+3,21,3,8,'#7589d4')
    rect(w*.14+6,23,2,5,'#7589d4')
    hills.forEach((h,i)=>{
      const x=i*9
      rect(x,127-h,10,h,'#462568')
      rect(x+2,124-h,6,3,'#462568')
      rect(x+2,130-h,2,3,'#af76cc')
      rect(x+6,130-h,1,3,'#af76cc')
      rect(x-2,127-h*.5,12,Math.ceil(h*.5),'#291e50')
    })
    rect(0,125,w,31,'#1b183b')
    for(let j=-14;j<=14;j++) path([[mid+j*14,125],[mid+j*24,156]],'#523375',1)
    for(const y of [126,130,137,148]) rect(0,y,w,1,'#533379')
  }
  function bot(x,i,hot,selected,hit) {
    const color = hot ? pink : chassis[i]
    const y = 116 + (reduced ? 0 : hit ? 4 : Math.round(Math.sin(time*4+i)*1.5))
    rect(x-23,149,46,4,'#0e0b26')
    rect(x-17,147,34,2,selected?gold:'#6e5296')
    for (const sign of [-1,1]) {
      const leg=x+10*sign
      rect(leg-5,139,10,8,ink)
      rect(leg-4,143,8,3,color)
      const ear=x+sign*14
      rect(ear-3,y-6,6,9,ink)
      rect(ear-2,y-5,4,6,color)
      const ax=x+sign*20
      const ay=y+12+(reduced?0:Math.round(Math.sin(time*3+i)*2))
      rect(ax-4,ay,8,10,ink)
      rect(ax-3,ay+1,6,6,color)
    }
    if (i===1) { rect(x-1,y-10,2,11,ink);rect(x-3,y-12,6,5,gold) }
    if (i===2) { rect(x-8,y-3,16,4,ink);rect(x-6,y-4,12,3,color) }
    rect(x-19,y,38,26,ink)
    rect(x-16,y+24,32,5,ink)
    rect(x-17,y+2,34,21,color)
    rect(x-14,y+2,28,2,'#fffd')
    rect(x-14,y+6,28,12,ink)
    rect(x-10,y+24,20,3,color)
    rect(x-6,y+24,12,2,'#7e5799')
    const blink = !reduced && (time+i)%3.5 < .12
    for(const sign of [-1,1]) {
      const eye=x+sign*8
      rect(eye-2,y+9,4,blink?1:5,hot?pink:paper)
      if(hot) rect(eye-sign*2-1,y+11,3,2,pink)
    }
    rect(x-3,y+(hot?12:14),6,1,hot?pink:mint)
    if(hot) for(let j=0;j<3;j++){
      const t = (time*1.5+j/3)%1
      rect(x+9+j*3+Math.sin(t*6)*2,y-3-16*t,2,4,t>.6?'#fff6df88':'#ffcc8d')
    }
  }
  function packet(x,y,color,scale=1) {
    const size=Math.round(7*scale)
    rect(x-size-2,y-size-2,size*2+4,size*2+4,ink)
    rect(x-size,y-size,size*2,size*2,color)
    rect(x-size+1,y-size+1,size*2-2,2,paper)
    rect(x-1,y-size,2,size*2,'#694181')
    rect(x-size,y-1,size*2,2,'#694181')
  }
  const forkY=66
  function point(i,t) {
    const x=laneX(i)
    const bend=Math.min(18,Math.abs(x-mid)/2)
    const sign=Math.sign(x-mid)
    const pts=[[mid,forkY],[mid+sign*bend,84],[x,84],[x,114]]
    const k=Math.min(2,Math.floor(t*3))
    return pts[k].map((p,j)=>p+(pts[k+1][j]-p)*(t*3-k))
  }
  return (g, stamp, last) => {
    resize()
    reduced=motion.matches
    time=reduced?0:stamp
    sky()
    const settled = g.index===g.waves.length
    const activeColor = available(g,g.lane) ? gold : pink
    const age=stamp-last.time
    const slots = lanes.filter(i=>i!==g.lane).concat(g.lane)
    for (const i of slots) {
      const selected = i===g.lane
      const rail=[0,1/3,2/3,1].map(t=>point(i,t))
      path(rail,ink,10)
      path(rail,selected?activeColor:'#766494',6)
      path(rail,selected?paper:'#a790c2',2,[4,5])
      bot(laneX(i),i,!available(g,i),selected,last.lane===i&&age>.26&&age<.4)
    }
    for(const dx of [-11,8]) {
      rect(mid+dx,0,3,forkY,'#342054')
      rect(mid+dx,0,1,forkY,'#967dfa')
      for(let y=0;y<forkY-5;y+=14) rect(mid+dx,y+time*27%14,3,3,'#f3eaff')
    }
    rect(mid-12,forkY-9,24,18,ink)
    rect(mid-10,forkY-7,20,14,activeColor)
    for(let i=-3;i<=3;i++)rect(mid+i-1,forkY+2-Math.abs(i),3,3,ink)
    if (!settled) {
      const fraction = Math.min(1,g.elapsed/g.waves[g.index].seconds)
      const y = reduced ? 31 : 6+fraction*60
      if(!reduced) for (let i=0;i<4;i++)rect(mid-5+i,y-12-i*6,10-i*2,4,'#ffcf5377')
      packet(mid,y,g.waves[g.index].load===3?'#ffbb56':mint)
    }
    if (last.lane>=0 && age<.68 && !reduced) {
      const x=laneX(last.lane)
      if(age<.29) packet(...point(last.lane,age/.29),last.ok?gold:pink,.7)
      else {
        const t=(age-.29)/.39
        for(let n=0;n<14;n++){
          const a=n*2.4, radius=8+t*(16+n)
          rect(x+Math.cos(a)*radius,112+Math.sin(a)*radius*.65-t*8,2,2,last.ok?[mint,gold,paper][n%3]:pink)
        }
      }
    }
  }
}

export function traffic(ctx) {
  const {root,level,seed,relaxed,signal,sound} = ctx
  const g = trafficPlan(seed,level,relaxed)
  const total=g.waves.length
  root.innerHTML=`<div class="tf-game">
    <div class="tf-rule">Tap a cool server before the packet hits the fork. Switch away from HOT!</div>
    <div class="tf-hud"><b class="tf-score"></b><span class="tf-streak"></span><strong class="tf-load"></strong></div>
    <div class="tf-clock"><i></i></div>
    <canvas aria-label="Incoming packet and three routes"></canvas>
    <div class="tf-servers">${lanes.map(i=>`<button type="button" class="tf-server" data-slot="${i}"><span><kbd>${i+1}</kbd><b></b></span><span class="tf-heat">${'<i></i>'.repeat(cap)}</span></button>`).join('')}</div>
    <div class="tf-note" role="status"></div>
  </div>`
  const find=s=>root.querySelector(s)
  const canvas=find('canvas'), draw=renderer(canvas,seed)
  const buttons=[...root.querySelectorAll('.tf-server')]
  const note=find('.tf-note'), bar=find('.tf-clock i')
  let done=false, stamp=0, last={lane:-1,time:-2}, previous=performance.now(), id
  function render() {
    find('.tf-score').textContent=`${g.sent}/${total} sent`
    find('.tf-streak').textContent=`×${g.combo} combo`
    find('.tf-load').textContent=g.index===total ? 'Done!' : `Heat +${g.waves[g.index].load}`
    for(const [i,b] of buttons.entries()) {
      const safe=available(g,i)
      b.dataset.heat=g.heat[i]
      b.dataset.safe=safe
      b.setAttribute('aria-pressed',i===g.lane)
      const label=!safe?'HOT!':i===g.lane?'Linked':'Cool'
      b.setAttribute('aria-label',`Server ${i+1} ${label}, heat ${g.heat[i]} of ${cap}`)
      b.querySelector('b').textContent=label
      b.querySelectorAll('i').forEach((cell,j)=>cell.className=j<g.heat[i]?'tf-on':'')
    }
    const risk=!available(g,g.lane)
    bar.style.background=risk?pink:gold
    note.dataset.warn=risk
    note.textContent=g.index===total ? `Rush over! Best combo ×${g.best}` : risk?'Switch now! Tap a cool server.'
      : !g.index?'Route with 1, 2, 3 or tap. Idle servers cool down.'
      : last.ok ? (g.combo%5===0?`Perfect streak ×${g.combo}!`:'Connected • stay on this route') : 'Packet lost • back on a safe route'
  }
  function select(i) {
    if(done||ctx.paused()||g.index===total||i===g.lane)return
    g.lane=i
    sound('tick')
    render()
  }
  buttons.forEach((b,i)=>b.addEventListener('click',()=>select(i),{signal}))
  canvas.addEventListener('click',e=>select(Math.min(2,Math.floor(3*e.offsetX/canvas.clientWidth))),{signal})
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||ctx.paused()||done)return
    let i=['1','2','3'].indexOf(e.key)
    if(e.key==='ArrowLeft')i=Math.max(0,g.lane-1)
    if(e.key==='ArrowRight')i=Math.min(2,g.lane+1)
    if(i>=0){e.preventDefault();select(i)}
  },{signal})
  function tick(now) {
    if(signal.aborted)return
    const dt=Math.max(0,Math.min(.1,(now-previous)/1000))
    previous=now
    if(!ctx.paused()){
      stamp+=dt
      const w=g.waves[g.index]
      if(w){
        g.elapsed+=dt
        if(g.elapsed>=w.seconds) {
          g.elapsed-=w.seconds
          last={lane:g.lane,time:stamp,ok:routePacket(g)}
          sound(!last.ok?'bad':g.combo%5===0?'level':'ding')
          render()
        }
        bar.style.transform=`scaleX(${g.index===total?0:1-g.elapsed/g.waves[g.index].seconds})`
      } else if(stamp-last.time>.85){
        done=true
        ctx.finish({stars:trafficStars(g.sent,total),summary:`${g.sent}/${total} packets delivered. Best combo ×${g.best}. Deliver ${Math.ceil(total*.95)} for 3 stars.`})
        return
      }
      draw(g,stamp,last)
    }
    id=requestAnimationFrame(tick)
  }
  render()
  id=requestAnimationFrame(tick)
  signal.addEventListener('abort',()=>cancelAnimationFrame(id),{once:true})
}
