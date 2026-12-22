import {icon} from './icons.mjs'

// Simulation time is in seconds. Relaxed mode stretches wall time, so the
// same jump arcs, takeoff marks and collision windows work in both modes.
export const flight = .92
export function height(age) {
  const phase = age / flight
  return Math.max(0, 56 * 4 * phase * (1 - phase))
}
export function course(seed,level=1) {
  let state = seed >>> 0
  const random = () => (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296
  const count = 10 + level*2
  return Array.from({length:count},(_,i) => {
    const f = i/(count-1)
    const ramp = level===3 ? .025 : .14
    const jitter = [0,.24,.08,.03][level]
    const time = 2.45 + 21.4*(f + ramp*f*(1-f)) + (i && i<count-1?(random()-.5)*jitter:0)
    const tall = i>=3 && random() < .38
    return {time,tall,kind:Math.floor(random()*3)}
  })
}
export function crossing(gate,launch) {
  const age = gate.time-launch
  if (Math.min(height(age-.055),height(age+.055)) < (gate.tall ? 23 : 16)) return 'crash'
  return height(age)>=(gate.tall?40:34) ? 'check' : 'clear'
}
export function buildStars(checks,count,hits) {
  return hits>=4 || !checks ? 0 : checks>=Math.ceil(count*.9) ? 3 : checks>=Math.ceil(count*.6) ? 2 : 1
}

const ink='#15132b', mint='#65ffce', pink='#ff547b', white='#fff8dc', gold='#ffcc53'
const floor=131
function painter(c) {
  return (x,y,w,h,color) => {
    c.fillStyle=color
    c.fillRect(Math.round(x),Math.round(y),w,h)
  }
}

// Cache the scenery in repeating strips, then scroll each at a different rate.
function landscape(type) {
  const sheet=document.createElement('canvas')
  const width=sheet.width=480
  sheet.height=162
  const box=painter(sheet.getContext('2d'))
  let seed=900+type
  const rand=n=>Math.floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*n)
  if (type===0) {
    for(let i=0;i<66;i++) {
      const x=rand(width),y=rand(72)
      box(x,y,1,1,'#ffdbed')
      if(i%11===0){box(x-1,y,3,1,'#c8a8ff');box(x,y-1,1,3,'#e2cfff')}
    }
    for(let i=0;i<13;i++) {
      const x=rand(width-50), y=18+rand(47)
      box(x,y,24+rand(25),2,'#ffc8dc44')
      box(x+7,y-2,12+rand(12),2,'#ffc8dc44')
      box(x+12,y-4,8,2,'#ffc8dc44')
    }
  } else if(type===1) {
    for(let x=0;x<width;x+=2){
      const y=87+Math.round(12*Math.sin(x*Math.PI/60)+8*Math.cos(x*Math.PI/24)+rand(3))
      box(x,y,2,68,'#805192')
      box(x,y,2,3,'#d875a6')
    }
  } else {
    for(let x=0;x<width;x+=24) {
      const y=88+rand(29)
      box(x,y,22,60,'#423874')
      box(x+3,y-4,14,4,'#423874')
      box(x+5,y-3,3,1,'#be8ee9')
      box(x+16,y,6,48,'#382c62')
      for(let j=0;j<3;j++) for(let k=y+3;k<130;k+=5){
        box(x+2+j*5,k,3,2,rand(5)?'#695393':'#ffb075')
      }
      if(rand(4)===0) {
        box(x+11,y-20,1,17,'#443471')
        box(x+10,y-21,3,2,'#ff7479')
      }
    }
  }
  return sheet
}

function scene(c,box,layers,w,distance,t,reduced) {
  const sky=c.createLinearGradient(0,0,0,110)
  sky.addColorStop(0,'#342b71')
  sky.addColorStop(.37,'#8254b2')
  sky.addColorStop(.72,'#ff8c93')
  sky.addColorStop(1,'#ffc172')
  box(0,0,w,162,sky)
  const sunX=Math.round(w*.73)
  for(let y=-27;y<=27;y++) {
    const dx=Math.floor(Math.sqrt(729-y*y))
    if(y>2 && y%5===0)continue
    box(sunX-dx,54+y,dx*2,1,y<0?'#ffe5a4':'#ffc173')
  }
  layers.forEach((layer,i)=>{
    const pos=reduced ? 0 : Math.round(distance*[.037,.12,.29][i])%480
    c.drawImage(layer,-pos,0)
    c.drawImage(layer,480-pos,0)
  })
  // Suspended server rail, with illuminated status LEDs and copper cable.
  box(0,floor-5,w,38,ink)
  box(0,floor-4,w,2,'#755dba')
  box(0,floor,w,3,'#94dafb')
  box(0,floor+3,w,3,'#4676af')
  box(0,floor+13,w,3,'#ad466a')
  box(0,floor+16,w,1,'#fe946f')
  box(0,floor+20,w,3,'#504070')
  for(let x=-Math.round(reduced ? 0:distance)%48;x<w;x+=48) {
    box(x,floor+6,44,6,'#393360')
    box(x+2,floor+7,22,3,'#746897')
    box(x+31,floor+7,5,2,mint)
    box(x+38,floor+7,3,2,Math.sin(t*5)>0?gold:'#655875')
    box(x+2,floor+13,8,18,'#332b55')
    box(x+3,floor+14,2,7,'#735ca2')
    box(x+13,floor+25,28,3,'#483568')
    box(x+43,floor,4,6,'#28305a')
  }
}

function runner(box,x,y,t,air,hit,reduced) {
  const phase=reduced?0:Math.sin(t*24)
  const step=air?4:Math.round(5*phase)
  const bob=air||reduced?0:Math.round(Math.abs(phase)*2)
  const r=(a,b,w,h,color)=>box(x+a,y+b-bob,w,h,color)
  // Boots and legs swing in opposite phases. The rear leg tucks in flight.
  for (const side of [-1,1]) {
    const toe=side*(4+step), lift=air ? (side<0?6:3):Math.max(0,-side*step*.6)
    box(x+side*4-2,y-9-bob,5,6,ink)
    box(x+toe-3,y-5-lift,9,5,ink)
    box(x+toe-2,y-4-lift,6,2,side>0?gold:'#e8764d')
  }
  // Streaming scarf and drive pack.
  for(let i=0;i<7;i++)r(-8-i*3,-14+Math.round(Math.sin(i*.95+t*15)*i*.5)-i*.5,4,4,i>4?'#d33661':pink)
  r(-11,-15,18,9,ink);r(-8,-12,12,5,'#6b68bf');r(-6,-12,6,4,white)
  r(5,-12,6,5,ink);r(6,-11,4,3,gold)
  r(-9,-16,17,3,pink)
  r(-4,-34,2,6,ink);r(-6,-36,6,4,ink);r(-5,-35,4,2,gold)
  r(-10,-30,21,2,ink);r(-12,-28,25,12,ink);r(-9,-16,19,2,ink)
  r(-9,-28,19,12,'#ada6e9');r(-10,-26,21,7,white);r(-8,-28,16,9,white)
  r(-4,-26,16,9,ink);r(-2,-25,13,6,'#2d355b')
  const eye=hit?pink:mint
  r(0,-24,3,5,eye);r(7,-24,3,5,eye)
  r(-12,-24,5,7,ink);r(-11,-23,3,5,'#6cd3ee')
}

function gateArt(box,x,gate,t,reduced,collected) {
  const h=gate.tall?25:18,y=floor-h
  box(x-11,y,22,h,ink);box(x-13,y+3,26,h-6,ink)
  box(x-10,y+2,20,h-4,'#b51f54');box(x-9,y+2,18,h-7,pink)
  box(x-8,y+2,16,2,'#ffac95')
  for(let i=0;i<5;i++) {
    box(x-6+i*2,y+5+i*2,4,3,ink)
    box(x+2-i*2,y+5+i*2,4,3,ink)
  }
  if(gate.tall)box(x-8,y+19,16,2,gold)
  for (const dir of [-1,1]) {
    const wave=reduced ? 0:Math.round(Math.cos(t*13)*2)
    box(x+dir*12-2,y-4,4,9,ink)
    box(x+dir*12-3,y-5+wave,6,4,pink)
  }
  if(gate.kind===1)box(x-6,y-3,12,3,ink)
  if(gate.kind===2)for(const off of [-6,4])box(x+off,y-3,3,3,pink)
  if(collected) return
  const cy=floor-(gate.tall?71:65)+(reduced?0:Math.sin(t*5)*1.5)
  for(const [size,color] of [[13,ink],[11,'#12a98d'],[9,mint]]){
    box(x-size,cy-size+4,2*size,2*size-8,color)
    box(x-size+4,cy-size,2*size-8,2*size,color)
    box(x-size+2,cy-size+2,2*size-4,2*size-4,color)
  }
  for(let i=0;i<3;i++)box(x-7+i*2,cy-1+i*2,4,4,ink)
  for(let i=0;i<5;i++)box(x-3+i*2,cy+3-i*2,4,4,ink)
  box(x-5,cy-9,6,2,white)
  if(!reduced && Math.sin(t*6)>.3){
    box(x+12,cy-16,1,7,white);box(x+9,cy-13,7,1,white)
  }
}

export function build(ctx) {
  const {root,signal,paused,sound} = ctx
  const gates=course(ctx.seed,ctx.level)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const layers=[0,1,2].map(landscape)
  root.innerHTML=`<div class="br-game">
    <div class="br-status"><span class="br-hp"></span><b class="br-count"></b><span class="br-time">${icon('clock')} <b></b></span></div>
    <div class="br-meter"><i></i></div>
    <button class="br-stage" type="button" aria-label="Jump over broken tests and collect green checks">
      <canvas height="162" width="390" aria-hidden="true"></canvas>
      <span class="br-cue" aria-live="polite"></span>
    </button>
    <div class="br-guide"><b>Jump over <span>×</span> to collect <em>✓</em></b><span>Tap the track or press Space</span></div>
  </div>`
  const get=q=>root.querySelector(q)
  const field=get('.br-stage'), canvas=get('canvas'), cue=get('.br-cue')
  const c=canvas.getContext('2d'),box=painter(c)
  const clock=get('.br-time b'),meter=get('.br-meter i')
  const target=Math.ceil(gates.length*.9)
  let frame,last,t=0,next=0,launch=-10,checks=0,hits=0,streak=0,over=false,burst=null
  const finishAt=25
  function update() {
    get('.br-count').textContent=checks+'/'+gates.length+' checks'
    get('.br-hp').innerHTML=Array.from({length:4},(_,i)=>`<i class="${i<4-hits?'':'br-empty'}">${icon('heart')}</i>`).join('')
    get('.br-hp').setAttribute('aria-label',(4-hits)+' lives')
  }
  function jump(){
    if(over||signal.aborted||paused()||t-launch<flight) return
    launch=t
    sound('tap')
  }
  field.addEventListener('pointerdown',e=>{if(e.button===0)jump()},{signal})
  field.addEventListener('click',e=>{if(e.detail===0)jump()},{signal})
  document.addEventListener('keydown',e=>{
    if (!e.altKey&&!e.ctrlKey&&!e.metaKey&&!paused()&&(e.code==='Space'||e.key==='ArrowUp')) {
      if(e.code==='Space' && e.target.closest('button') && e.target!==field) return
      e.preventDefault()
      if(!e.repeat)jump()
    }
  },{signal})
  function complete() {
    over=true
    const stars=buildStars(checks,gates.length,hits)
    ctx.finish({stars,summary:`${checks} of ${gates.length} checks passed. ${hits>=4?'The build stopped. Jump when the gold cue appears.':stars===3?'Green build! The pipeline is clear.':'Aim for '+target+' checks and keep a heart for three stars.'}`})
  }
  let width=0
  function resize() {
    width=Math.max(240,Math.min(430,Math.round(field.clientWidth/1.8)))
    canvas.width=width
  }
  const observer=new ResizeObserver(resize)
  observer.observe(field)
  resize()
  function draw(now) {
    if(signal.aborted||over)return
    if (!paused()) {
      t+=Math.min(.075,Math.max(0,(now-last)/1000))*(ctx.relaxed ? .74 : 1)
      while(next<gates.length && gates[next].time<=t) {
        const result=crossing(gates[next],launch)
        if(result==='crash')hits++
        if(result==='check'){checks++;streak++}else streak=0
        sound(result==='crash'?'bad':result==='check'?'good':'tap')
        burst={result,start:t}
        next++
        update()
      }
      if(t>=finishAt || (hits>=4 && t-burst.start>.5)) {
        observer.disconnect()
        complete()
        return
      }
      const speed=width*.36, x=width*.2
      const airborne=t-launch<flight
      const dt=(gates[next]?.time??100)-t
      const jumpNow=dt<=.65 && dt>.18 && !airborne
      const age=burst?t-burst.start:10
      const hit=burst?.result==='crash' && age<.5
      const label=jumpNow?'Jump!':hit?'Ouch!':age<.52?(burst.result==='clear'?'Clear!':streak>=3?streak+' in a row!':'+1 check'):t<1.65?'Get ready…':next===gates.length?'Finish!':''
      if(label!==cue.textContent)cue.textContent=label
      const state=jumpNow?'jump':hit?'hit':age<.52?'bonus':'run'
      if(field.dataset.cue!==state)field.dataset.cue=state
      const seconds=Math.ceil(finishAt-t)+'s'
      if(clock.textContent!==seconds)clock.textContent=seconds
      meter.style.transform='scaleX('+t/finishAt+')'
      scene(c,box,layers,width,speed*t,reduced?0:t,reduced)
      if (next<gates.length) {
        const mark=x+speed*.46
        for (let i=0;i<4;i++) {
          box(mark-9+i*2,floor+10-i*2,18-i*4,2,jumpNow?gold:'#a791d6')
        }
      }
      for (let i=Math.max(next-1,0);i<gates.length;i++) {
        const dx=(gates[i].time-t)*speed
        if(x+dx>width+20)break
        if(i>=next || burst?.result!=='crash')gateArt(box,x+dx,gates[i],reduced?0:t,reduced,i<next && burst?.result==='check')
      }
      if(next===gates.length) {
        const fx=x+(24.86-t)*speed
        box(fx,floor-93,3,93,white)
        for(let i=0;i<6;i++)for(let j=0;j<4;j++)box(fx+3+i*5,floor-92+j*5,5,5,(i+j)%2?mint:ink)
      }
      box(x-13,floor-2,27,2,'#16162e')
      const y=floor-height(t-launch)
      runner(box,x,y,reduced?0:t,airborne,hit,reduced)
      if (!reduced) {
        for(let i=0;i<5;i++) {
          const u=(t*3+i/5)%1
          box(x-10-u*29,y-6-u*3,Math.ceil(5-u*4),2,airborne?gold:'#b3c7e5')
        }
        if(age<.52)for(let k=0;k<16;k++){
          const a=k*Math.PI/8,r=age*(52+(k%3)*25)
          box(x+Math.cos(a)*r,y-18+Math.sin(a)*r+age*age*35,3,3,hit?pink:k%2?gold:mint)
        }
      }
    }
    last=now
    frame=requestAnimationFrame(draw)
  }
  update()
  last=performance.now()
  draw(last)
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);observer.disconnect()},{once:true})
}
