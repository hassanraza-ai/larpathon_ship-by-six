import {deadline} from './shift.mjs'
import {rect,drone,star,cloud,glow,sprite,city} from './skyline.mjs'
// Keep hotspots registered to a 2:1 scene at every size, including portrait.
const desk=document.querySelector('#desk'), art=document.querySelector('#art')
const ctx=art.querySelector('canvas').getContext('2d')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
export function layout(){
  const w=desk.clientWidth,h=desk.clientHeight
  const card=document.querySelector('#quest')
  const open=card.offsetTop
  // Place the desk just above the mission card. On phones, crop the side walls.
  const compact=w<=(h-55)*.72 && w<=540
  desk.classList.toggle('portrait',compact)
  const height=compact? Math.min(w*.92,open-72) : Math.min(Math.max(w/2,open/.74),Math.max(w/2,w*1.04))
  const shortcut=document.querySelector('#shortcuts')
  shortcut.style.top=Math.min(open-60,(height+open-50)/2)+'px'
  const width=height*2
  const left=Math.max(w-width,Math.min(0,w*.5-width*(w/height<1.3?.578:.5)))
  const top=compact?0:Math.min(0,Math.max(h-height, open-height*.74))
  Object.assign(art.style,{width:width+'px',height:height+'px',left:left+'px',top:top+'px'})
  // Keep keyboard focus inside the visible crop on narrower tablets.
  for(const button of art.querySelectorAll('.hotspot:not(#post)')){
    const x=left+button.offsetLeft
    button.inert=x+button.offsetWidth<24||x>w-24
  }
}
new ResizeObserver(layout).observe(desk)
new ResizeObserver(layout).observe(document.querySelector('#quest'))
const picture=art.querySelector('img'),modal=document.querySelector('#modal'),game=document.querySelector('#game')
const R=(...args)=>rect(ctx,...args)
const dots=Array.from({length:90},()=>[240+Math.random()*530,29+Math.random()*201,Math.random()*10])
const rain=Array.from({length:148},()=>[Math.random()*580,Math.random()*261,100+Math.random()*190])
const shades=['#67ffda','#ff8bb7','#ffc367','#84bfff']
let stamp=0,t=0,petUntil=-1,waterUntil=-1,coffeeUntil=-1,arrived=-10
let sun=0,weather='auto',scene={day:1,progress:0,time:0,energy:100,skin:0}
let power=false
export function light(time,day=1,progress=0,energy=100,skin=0,climate='auto',milestones=0){
  if(scene.progress!==progress || scene.day!==day)arrived=t
  weather=climate
  scene={time,day,progress,energy,skin,milestones}
  const dusk=weather==='night'?1:weather==='clear'?0:Math.min(1,Math.max(0,(time-270)/230))
  const wet=weather==='rain'||weather==='auto'&&(day%3===2||time>=140&&time<230)
  scene.wet=wet
  scene.target=dusk
  if(reduce.matches||!stamp)sun=dusk
  picture.style.filter='brightness('+(1-.28*dusk-(wet?.12:0))+') hue-rotate('+(-19*dusk+(wet?9:0))+'deg) saturate('+(1+dusk*.22)+')'
  draw()
}
export function pet(){petUntil=t+2.45}
export function water(){waterUntil=t+3.2}
export function drink(){coffeeUntil=t+2.25}
export function radio(v){power=v}
function mask(){
  ctx.beginPath()
  ctx.moveTo(240,89);ctx.lineTo(266,22)
  for(const [x,y] of [[777,22],[777,239],[731,239],[724,204],[690,204],[686,239],[629,239],[624,220],[543,220],[538,201],[380,201],[365,175],[344,163],[308,167],[296,178],[282,200],[240,200]])ctx.lineTo(x,y)
  ctx.closePath()
  ctx.clip()
}
function released(){
  return scene.progress===6&&scene.time<=deadline
}
function sky(){
  ctx.save()
  mask()
  const dusk=sun,wet=scene.wet
  // Daylight across the window. Sunrise, sun showers, violet dusk.
  const sky=ctx.createLinearGradient(0,22,0,235)
  sky.addColorStop(0,'rgba(20,22,97,'+(.04+dusk*.84)+')')
  sky.addColorStop(.61,'rgba(64,36,123,'+(dusk*.62)+')')
  sky.addColorStop(1,'rgba(53,26,98,'+(dusk*.31)+')')
  R(239,21,542,220,sky)
  if(wet)R(239,21,542,220,'#333a83a8')
  if(dusk>.35){
    ctx.globalAlpha=(dusk-.35)*1.45
    for(const [x,y,p] of dots){
      if(y<120)star(ctx,x,y,p>8.5&&Math.sin(p+t)>0?1:0,'#fff5d6')
    }
    ctx.globalAlpha=1
  }
  for(let i=0;i<6;i++){
    const speed=i%3+1
    const x=130+((i*227+speed*t*3)%670)
    ctx.globalAlpha=wet?.54:.29
    cloud(ctx,x,33+(i*31)%92,speed+1,wet?'#777abd':dusk>.55?'#b5509a':'#fa8887',wet?'#dca8de':'#ffe3a6')
    ctx.globalAlpha=1
  }
  // Local apartment lights and air traffic.
  for(const [i,[x,y,w,h]] of [[257,133,8,13],[272,133,8,13],[329,135,6,8],[351,139,9,11],[382,157,8,12],[393,157,8,12],[437,186,6,9],[517,194,5,6],[633,212,7,8],[641,211,8,8],[712,169,6,10],[731,184,7,9],[278,190,6,7],[584,194,5,8]].entries()){
    let lit=(Math.sin(i*35+.5*t)+dusk*.45)>.32
    if(lit)glow(ctx,x+3,y+4,15,'#ffe4896e')
    R(x,y,w,h,lit?'#fff299bd':'#3c3169a6')
    R(x,y+Math.floor(h/2),w,1,'#8a42686e')
  }
  const planeX=234+(t*11+180)%570
  const planeY=73+Math.round(Math.sin(t*.2)*9)
  R(planeX,planeY,8,2,'#634070');R(planeX+2,planeY-1,3,4,'#634070')
  R(planeX+6,planeY,2,1,'#ffeead')
  for(let j=0;j<3;j++)R(planeX-4-11*j,planeY,7,1,'#ffebc657')
  for(let i=0;i<5;i++){
    const x=241+((t*19+112+i*533)%570), y=71+Math.sin(t*.7+i*.7)*6+i*5
    const f=Math.round(Math.sin(t*6+i)*2)
    R(x,y,4,2,'#693760')
    R(x-2,y+f,3,2,'#693760');R(x+3,y+f,3,2,'#693760')
  }
  if(wet){
    // Rain streaks behind the glass and individual beads sliding down it.
    for(const [x,y,v] of rain){
      const py=(y+t*v)%265
      const px=239+(x+570-py*.15)%570
      R(px,py,1,6,'#d4efffa8');R(px-1,py+6,1,3,'#c4c9ffaa')
    }
    for(let j=0;j<18;j++){
      const y=(j*171+t*(6+j%4))%250
      R(253+j*29,y,2,3,'#fffbff6c')
      R(253+j*29,y-11,1,11,'#fffbff33')
    }
  }
  // A little courier carrying the package being built at the desk.
  const post=document.querySelector('#post')
  const hovering=post?.style.left&&post.matches(':hover,:focus-visible')
  const x=541+45*Math.sin(t*.57)+22*Math.sin(t*.31)
  const y=(desk.clientWidth<=540?128:82)+9*Math.cos(t*1.7)+5*Math.sin(t*.42)
  // Keep the clickable region fixed during pointer interaction.
  if(post&&!hovering){
    post.style.left=(x/8.88)+'%'
    post.style.top=(y/4.44)+'%'
  }
  const ax=hovering?parseFloat(post.style.left)*8.88:x
  const ay=hovering?parseFloat(post.style.top)*4.44:y
  if(Number.isFinite(ax)&&Number.isFinite(ay)){
    glow(ctx,ax,ay,36,'#ffdc8e66')
    drone(ctx,ax,ay,t,1.55,true,scene.skin,Math.cos(t*.57)*.05)
    if(hovering)star(ctx,ax+28,ay-9,3,'#fffcc3')
  }
  if(released()&&!reduce.matches){
    for(let k=0;k<3;k++){
      const phase=(t*.6+k/3)%1
      const x=[338,623,720][k],y=[84,71,94][k]
      ctx.globalAlpha=1-phase
      for(let i=0;i<18;i++){
        const a=i/18*Math.PI*2,r=phase*(i%2?27:42)
        star(ctx,x+Math.cos(a)*r,y+Math.sin(a)*r+10*phase**2,1,shades[k])
      }
      ctx.globalAlpha=1
    }
  }
  ctx.restore()
  if(wet){
    ctx.save()
    ctx.beginPath();ctx.rect(793,23,68,40);ctx.clip()
    R(793,23,68,40,'#30346e73')
    ctx.restore()
  }
}
function editor(){
  const phase=(t%16)
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(385,208);ctx.lineTo(534,208);ctx.lineTo(534,273);ctx.lineTo(397,273);ctx.lineTo(385,255);ctx.closePath();ctx.clip()
  R(385,208,150,67,'#201836')
  // Watch code compile into the playable courier scene.
  if(released() || phase>=10&&phase<15 || t-arrived<2.6){
    ctx.translate(385,208)
    ctx.scale(.36,.35)
    city(ctx,420,192,t,sun>.65,reduce.matches)
    drone(ctx,176,92+Math.sin(t*2)*19,t,2.4,true,scene.skin)
    for(let i=0;i<4;i++){
      const x=410-((t*75+i*115)%470)
      star(ctx,x,80+Math.sin(i+t)*22,5,'#ffefa7')
    }
  }else{
    R(385,208,149,5,'#392b54')
    for(let j=0;j<3;j++)R(389+5*j,210,3,2,shades[j])
    const z=Math.floor(t*1.75)
    const colors=['#ff73ad','#79f7d5','#ee8dac','#b389ff','#55bfe4']
    for(let i=0;i<9;i++){
      const y=216+i*6,n=(i+z)%10
      R(392,y,3,3,'#926fa4')
      let x=401+[0,6,12,5,0,8,11,16,8,0][n]
      const max=i===8?x+Math.floor((t*1.75%1)*20)*5:532
      for(let k=0;k<2+n%4;k++){
        const w=Math.min(8+((n*11+k*7)%27),max-x)
        if(w>1)R(x,y,w,3,colors[(k+n)%5])
        x+=w+3
      }
      if(i===8&&t%1<.8)R(Math.min(x,529),y-1,2,5,'#fff3c3')
    }
  }
  ctx.restore()
  // Build monitor and keyboard backlight.
  for(let j=0;j<6;j++){
    const y=212+j*10
    R(233,y,28,3,'#24193a')
    R(233,y,5+Math.floor(17*(.5+Math.sin(.8*t+j*32)*.5)),3,j<scene.progress?'#6ff3bc':'#ec78a5')
  }
  for(let i=0;i<7;i++){
    const k=Math.floor((t*6+i*19)%32)
    R(439+5*(k%12),300+Math.floor(k/12)*4,4,2,shades[(i+scene.skin)%4]+'b6')
  }
  // Oscillating blades under the glass of the PC case.
  for(let i=0;i<5;i++){
    const a=i*1.257+t*4
    R(557+Math.cos(a)*6,253+Math.sin(a)*6,3,3,'#6afff1')
  }
  glow(ctx,559,254,19,'#29f4e348')
  if(power)for(let j=0;j<8;j++){
    R(358+Math.sin(j*.37)*3,212+j*2,2,2,shades[(Math.floor(t*4)+j)%4])
  }
}
function tail(){
  // Paint the small patch behind Pixel and articulate the tail from its base.
  R(747,282,32,18,'#2b1b38')
  R(746,300,36,2,'#421e32')
  R(726,302,53,13,'#cd6041')
  R(725,309,55,4,'#f18745')
  R(738,306,40,1,'#ed7b45')
  R(730,313,43,3,'#923534')
  const happy=petUntil>t
  const lift=happy?22+4*Math.sin(t*12):9+8*Math.sin(t*2)+3*Math.cos(t*3)
  const pts=[]
  for(let i=0;i<=22;i++){
    const q=i/22
    const x=723+q*42-q*q*q*(lift*.23)
    const y=303+Math.sin(q*Math.PI)*5-lift*Math.pow(q,3)
    pts.push([x,y])
  }
  // Circular cross-sections with short ginger bands and a cream tip.
  for(let layer=0;layer<3;layer++)pts.forEach(([x,y],i)=>{
    const r=layer===0?7:layer===1?6:3
    const stripe=(i>=9&&i<12)||(i>=3&&i<5)
    const colors=layer===0?'#4f2331':i>16?layer===1?'#f9b889':'#ffe9a8':stripe?layer===1?'#b84223':'#cf532b':layer===1?'#e65b25':'#ff8733'
    R(x-r+1,y-r-(layer===2?3:0),r*2-2,r*2,colors)
    R(x-r,y-r+2-(layer===2?3:0),r*2,r*2-4,colors)
  })
}
function cat(){
  tail()
  const happy=petUntil>t,hover=document.querySelector('#cat').matches(':hover,:focus-visible')
  const turning=t%17>13||happy||hover
  if(turning){
    // Ears perk, whiskers spread and eyes blink independently of the tail.
    const blink=happy||t%3.8>3.57
    const offset=hover?1:-1
    for(let side of [-1,1]){
      const x=709+side*10+offset,y=224
      R(x-2,y,5,blink?2:5,'#411932')
      if(!blink)R(x-2,y,2,2,'#fff9c8')
      else R(x-1,y-1,3,1,'#50152b')
      R(x-3,y+6,6,2,'#ff9e68')
      R(709+side*16-4,232,8,1,'#ffe1a5')
    }
    R(706,229,8,6,'#ffc583');R(708,229,4,2,'#a73935')
    R(709,231,2,2,'#662539');R(707,233,2,1,'#662539');R(711,233,2,1,'#662539')
  }else if(t%10>6.8){
    const a=(t%10-6.8)/3.2
    ctx.globalAlpha=Math.min(1,4*a,4*(1-a))
    ctx.font='bold 11px monospace';ctx.fillStyle='#fff8c8'
    ctx.fillText('z',731,208-a*13);ctx.fillText('Z',738,197-a*13)
    ctx.globalAlpha=1
  }
  if(happy){
    for(let i=0;i<3;i++){
      const a=t-(petUntil-2.45)-i*.39
      if(a<0||a>1.45)continue
      sprite(ctx,['.rr.rr.','rrrrrrr','rrrrrrr','.rrrrr.','..rrr..','...r...'],700+Math.sin(a*5+i*3)*8,187-a*22,{r:i===1?'#fff5e9':'#ff5586'},2)
    }
  }
}
function deskFX(){
  const brightness=.24+.12*Math.sin(t*2)
  glow(ctx,127,227,71,'rgba(255,168,58,'+brightness+')')
  for(let j=0;j<7;j++){
    const a=(t*.48+j/7)%1
    if(coffeeUntil>t)continue
    R(605+4*Math.sin(a*7+t*3),285-a*34,3,6,'rgba(255,245,206,'+(.49-.49*a)+')')
  }
  for(let i=0;i<6;i++){
    const x=[866,882,876,874,870,878][i],y=[15,41,103,137,166,218][i]
    if(Math.sin(t*2+i)>.05)glow(ctx,x,y,22,'#ffbf5677')
  }
  if(power){
    for(let i=0;i<3;i++){
      const p=(t*.3+i*.33)%1
      ctx.globalAlpha=Math.sin(p*3.14)
      sprite(ctx,['...xx','...xx','...x.','...x.','.xxx.','xxxx.','.xx..'],95+i*18+4*Math.sin(t*3+i),105-31*p,{x:shades[i]},1.4)
    }
    ctx.globalAlpha=1
  }
  if(waterUntil>t){
    for(let i=0;i<24;i++)R(805+i*3,181+((t*78+23*i)%90),2,5,'#6dfff0')
    for(let j=0;j<5;j++)star(ctx,800+j*17,235+Math.sin(j+t*4)*32,3,'#fdffc1')
  }
  // A sticker for each career milestone on the laptop chassis.
  for(let i=0;i<Math.min(5,scene.milestones);i++)star(ctx,554+i*7,291,2,shades[i%4])
}
function draw(){
  ctx.clearRect(0,0,888,444)
  sky();editor();cat();deskFX()
  if(reduce.matches)return
  for(const [x,y,phase] of dots){
    const a=Math.sin(phase+ t*1.8)
    if(a>.7)R(x+9*Math.cos(phase+t*.38),y+13*Math.sin(phase+t*.7),2,2,'rgba(255,241,179,'+(a-.5)+')')
  }
  if(arrived>0&&t-arrived<2){
    for(let i=0;i<14;i++){
      const p=(t-arrived)*.5
      star(ctx,410+i*8+15*Math.sin(i+p*4),222-p*(70+(i%5)*15),p<.65?2:1,shades[i%4])
    }
  }
}
function ambient(now){
  requestAnimationFrame(ambient)
  if(document.hidden||reduce.matches||!game.hidden||(modal.open&&!released())){stamp=now;return}
  if(now-stamp<1000/30)return
  if(stamp)t+=Math.min(.1,(now-stamp)/1000)
  stamp=now
  sun+=.07*(scene.target-sun)
  draw()
}
requestAnimationFrame(ambient)
