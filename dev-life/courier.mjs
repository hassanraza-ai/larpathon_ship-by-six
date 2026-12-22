import {rect,city,drone,glow,star,sprite} from './skyline.mjs'

const clamp=(a,lo,hi)=>Math.min(hi,Math.max(lo,a))
export function route(seed,level,relaxed){
  const interval=([1.9,1.65,1.45][level-1])*(relaxed?1.25:1)
  const marks=[]
  let y=92
  for(let i=0;i<12;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const delta=(i?1:0)*(22+((seed>>>5)%30))
    y=clamp(y+(y>114?-1:y<68?1:seed%2?1:-1)*delta,35,150)
    marks.push({time:2.25+i*interval,y,hazard:y<92?y+67:y-67})
  }
  return {marks,interval,radius:relaxed?35:26-level*2,time:0,y:92,vy:0,next:0,combo:0,score:0,hits:0}
}
export const courierStars=score=>score>=11?3:score>=8?2:score>=4?1:0
export function advance(f,dt,up){
  f.time+=dt
  // Drag gives a smooth terminal speed and a small braking distance.
  f.vy+=(up?-1:1)*dt*385
  f.vy*=Math.exp(-4.3*dt)
  f.y+=f.vy*dt
  if(f.y<17||f.y>166){f.y=clamp(f.y,17,166);f.vy*=.12}
  const m=f.marks[f.next]
  if(!m||f.time<m.time)return
  f.next++
  if(Math.abs(f.y-m.y)<=f.radius){
    f.combo++;f.score++;return 'catch'
  }
  f.combo=0
  if(Math.abs(f.y-m.hazard)<21){f.vy=0;f.hits++;return 'zap'}
  return 'miss'
}
const mail=['..xxxxxxxxxxxxxx..','.xwwwwwwwwwwwwwwx.','xxggwwwwwwwwwwggxx','xwxxggwwwwwwggxxwx','xwwwxxggwwggxxwwwx','xwwwwwxxggxxwwwwwx','xwwwwwwwxxwwwwwwwx','xwwwwwwwwwwwwwwwwx','xggggggggggggggggx','.xxxxxxxxxxxxxxxx.']
const storm=['.....pppppp.....','...pprrrrrrpp...','..prrxxxxxxrrp..','.prxwwxxxxwwxrp.','prrxxwwxxwwxxrrp','prrxxxxxxxxxxrrp','.ppppppyypppppp.','......yy........','.....yyyyy......','.......yy.......','......yy........']
export function courier(ctx){
  const f=route(ctx.seed,ctx.level,ctx.relaxed)
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
  ctx.root.innerHTML=`<section class="sky-run">
    <div class="sky-data"><b>Mail <span>0/12</span></b><b>4 / 8 / 11 for ★</b><b class="sky-chain">Ready</b></div>
    <button class="sky-field" aria-label="Hold to climb and release to descend">
      <canvas width="420" height="192"></canvas>
      <span class="sky-cta">Hold to fly</span>
    </button>
    <p>Hold the sky or Space to climb. Release to dive. Collect mail and steer clear of storms.</p>
  </section>`
  const field=ctx.root.querySelector('.sky-field')
  const canvas=field.querySelector('canvas'),g=canvas.getContext('2d')
  const chain=ctx.root.querySelector('.sky-chain')
  const score=ctx.root.querySelector('.sky-data span')
  const options={signal:ctx.signal}
  let active=false,up=false,event='',flash=0,last=performance.now(),frame,clock=0
  function fit(){
    const bounds=field.getBoundingClientRect()
    canvas.width=Math.max(242,Math.min(420,Math.round(192*bounds.width/bounds.height)))
    draw()
  }
  const observer=new ResizeObserver(fit)
  observer.observe(field)
  ctx.signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
  const down=()=>{
    if(ctx.paused())return
    if(!active){active=true;field.querySelector('span').remove();ctx.sound('open');chain.textContent='In flight'}
    up=true
  }
  const release=()=>{up=false}
  field.addEventListener('pointerdown',e=>{
    field.setPointerCapture(e.pointerId)
    down()
  },options)
  for(const type of ['lostpointercapture','pointerup','pointercancel'])field.addEventListener(type,release,options)
  document.addEventListener('keydown',e=>{
    if(!e.repeat&&!ctx.paused()&&['Space','ArrowUp'].includes(e.code)){
      if(e.target.closest('button')&&e.target!==field)return
      e.preventDefault()
      down()
    }
  },options)
  document.addEventListener('keyup',e=>{if(['Space','ArrowUp'].includes(e.code))release()},options)
  window.addEventListener('blur',release,options)
  function draw(){
    const t=active?f.time:clock*.35
    city(g,canvas.width,192,t,ctx.level===3,quiet)
    for(let j=f.next;j<f.marks.length;j++){
      const m=f.marks[j],x=72+(m.time-f.time)*Math.min(115,(canvas.width-90)/2.25)
      if(x>canvas.width+38)break
      const r=f.radius
      glow(g,x,m.y,32,'#98ffbf9c')
      g.strokeStyle='#211641'
      g.lineWidth=4
      g.beginPath();g.ellipse(x,m.y,15,r,0,0,Math.PI*2);g.stroke()
      g.strokeStyle='#7effd0';g.lineWidth=2;g.stroke()
      sprite(g,mail,x-9,m.y-5,{x:'#281e4c',w:'#fffce2',g:'#4cceb7'})
      glow(g,x,m.hazard,24,'#fb356a77')
      sprite(g,storm,x-16,m.hazard-10,{x:'#392257',w:'#fff7e1',p:'#ffafba',r:'#d73365',y:'#ffda4f'},2)
      if(j===f.next){
        for(let k=1;k<=7;k++)rect(g,72+(x-72)*k/8,f.y+(m.y-f.y)*k/8,2,2,'#fffcdbab')
      }
    }
    const y=active?f.y:92+Math.sin(t*6)*4
    drone(g,72,y,t,1.32,true,ctx.skin??0,f.vy*.0016)
    if(flash>0){
      const color=event==='catch'?'#9dffdb':'#ffc5b6'
      for(let j=0;j<10;j++){
        const angle=j*Math.PI*.2
        star(g,72+Math.cos(angle)*(1-flash)*39,y+Math.sin(angle)*(1-flash)*39,1,color)
      }
      g.font='bold 10px monospace';g.fillStyle='#1a1435'
      const words={catch:'+1 MAIL',miss:'MISSED',zap:'ZAPPED!'}[event]
      const ty=clamp(y-12-26*(1-flash),14,180)
      g.fillText(words,91,ty+1);g.fillStyle=color;g.fillText(words,91,ty)
    }
    const target=f.marks[f.next]
    field.dataset.pilot=[Math.round(f.y),Math.round(f.vy),target?.y??92,Math.round((target?.time-f.time)*100)/100].join(',')
  }
  function tick(now){
    if(ctx.signal.aborted)return
    let dt=Math.min(.075,(now-last)/1000)
    last=now
    if(ctx.paused())up=false
    else {
      clock+=dt;flash-=dt*1.6
      if(active){
        while(dt>0){
          const step=Math.min(dt,1/120)
          const result=advance(f,step,up)
          if(result){
            event=result;flash=1
            score.textContent=f.score+'/12'
            chain.textContent=result==='catch'?f.combo+' in a row!':result==='zap'?'Storm hit':'Missed'
            ctx.sound(result==='catch'?'good':'bad')
          }
          dt-=step
        }
        if(f.time>f.marks.at(-1).time+.85){
          ctx.finish({stars:courierStars(f.score),summary:'You delivered '+f.score+' of 12 letters over the city. '+(f.score>=11?'The neighborhood loves your game!':'Start braking before the next ring.')})
          return
        }
      }
      if(active||!quiet)draw()
    }
    frame=requestAnimationFrame(tick)
  }
  draw()
  frame=requestAnimationFrame(tick)
  ctx.signal.addEventListener('abort',()=>cancelAnimationFrame(frame),{once:true})
}
