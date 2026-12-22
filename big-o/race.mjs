import {circuits,generate,winner} from './engine.mjs'
const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d')
const labels=['Bolt','Wave','Sunny'],colors=['#ff8961','#62d4ff','#ffd441']
function sprite(name){const i=new Image();i.src=name+'.png';return i}
const cars=['car_red_1','car_blue_2','car_yellow_3'].map(sprite)
const [stand,tree,tire,cone]=['tribune_full','tree_large','tires_red','cone_straight'].map(sprite)
const fmt=n=>n.toLocaleString('en-US')
let audio,muted=false,history=[],score=0,streak=0,charges=2,turbo=false,heat,pick=-1,state='pick',started=0
let best=0
try{best=+localStorage.getItem('gp-best')||0}catch{}
function beep(f,d=.12,type='square',gain=.04){
 if(muted)return
 try{
  audio??=new AudioContext()
  const osc=audio.createOscillator(),v=audio.createGain()
  osc.type=type;osc.frequency.value=f
  osc.connect(v);v.connect(audio.destination)
  v.gain.setValueAtTime(gain,audio.currentTime)
  v.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d)
  osc.start();osc.stop(audio.currentTime+d)
 }catch{}
}
$('#mute').onclick=()=>{muted=!muted;$('#mute').textContent=muted?'×':'♫';beep(440)}
function dialog(title,html,btn='Back to track'){
 $('#heading').textContent=title;$('#description').innerHTML=html;$('#dismiss').textContent=btn;$('dialog').showModal()
}
$('#help').onclick=()=>dialog('Rules of the road',
 '<p>Pick the lowest operation count in eight races. A smaller growth class can still lose on small inputs.</p><p><b>n</b> is the input size. The formula below each Big O label gives exact work for that car. For example, 5 + 2 × n costs 21 when n = 8. The first five operations happen before the car moves.</p><p>Earn 100 per win, plus 20 per consecutive prior win up to 100. Two turbos double the points for a race. Use 1–3 to choose, T for turbo and Enter to race.</p><p>Personal best · '+best+' pts</p>')
function close(){
 $('dialog').close()
 if(state==='done'){score=0;history=[];streak=0;charges=2;start()}
}
$('#dismiss').onclick=close
$('dialog').oncancel=e=>{e.preventDefault();close()}
function hud(){
 $('#points').textContent=fmt(score)+' PTS'
 $('#laps').innerHTML=circuits.map((_,i)=>'<i class="'+(i<history.length?history[i]?'hit':'miss':history.length===i?'active':'')+'"></i>').join('')
}
function start(){
 $('#scale').hidden=true;heat=generate(history.length);pick=-1;state='pick';turbo=false
 $('#heat').textContent='Heat 0'+(history.length+1)+' / 08  ·  '+heat.title
 $('#ask').innerHTML='Which car wins at <b>n = '+heat.n+'</b>?'
 $('#math').textContent='log₂ '+heat.n+' = '+Math.log2(heat.n)
 $('#explain').textContent='Choose the fewest operations. Check the formula below each car.'
 $('#out').textContent=streak?streak+' in a row · Keep your streak alive!':'Pick a car to enter the race.'
 $('#race').disabled=true;$('#race').textContent='Race →'
 $('#double').hidden=false;$('#double').disabled=!charges;$('#double').setAttribute('aria-pressed','false')
 $('#double').textContent='2× turbo · '+charges+' left'
 $('#teams').replaceChildren()
 heat.cars.forEach((car,i)=>{
   const btn=document.createElement('button')
   btn.innerHTML='<div class="head">'+labels[i]+' <span>0'+(i+1)+'</span></div><strong>'+car.name+'</strong><small>'+car.formula+'</small>'
   btn.style.setProperty('--car',colors[i]);btn.setAttribute('aria-pressed','false');btn.onclick=()=>choose(i)
   $('#teams').append(btn)
 })
 hud()
}
function choose(i){
 if(state!=='pick')return
 pick=i;beep(440+i*120)
 Array.from($('#teams').children).forEach((b,j)=>{b.classList.toggle('sel',i===j);b.setAttribute('aria-pressed',i===j)})
 $('#race').disabled=false
 $('#out').textContent=labels[pick]+' selected · '+(turbo?2:1)*(100+Math.min(100,streak*20))+' pts on a win'
}
$('#double').onclick=()=>{if(charges&&state==='pick'){turbo=!turbo;$('#double').setAttribute('aria-pressed',turbo);if(pick>=0)choose(pick);else beep(780)}}
function flash(t){
 const el=$('#flash');el.textContent=t
 el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')
 setTimeout(()=>{if(el.textContent===t)el.textContent=''},470)
}
function race(){
 if(state==='result'){
  if(history.length<8)return start()
  state='done'
  best=Math.max(best,score);try{localStorage.setItem('gp-best',best)}catch{}
  return dialog('Finish line','<p><b>'+history.filter(Boolean).length+' / 8 correct · '+score+' points</b></p><p>Personal best · '+best+'</p><p>Big O describes growth as n increases. Your winner depended on the actual size, setup and per-step cost.</p>','Race again')
 }
 if(pick<0||state!=='pick')return
 if(turbo)charges--
 state='race';started=performance.now()
 $('#race').disabled=true;$('#double').hidden=true;$('#help').disabled=true
 for(const b of $('#teams').children)b.disabled=true
 $('#out').textContent='Running the three cost models…'
 beep(330);flash('READY')
 setTimeout(()=>{beep(660,.32);flash('GO!')},520)
}
$('#race').onclick=race
function finish(){
 state='result'
 const w=winner(heat.cars,heat.n),win=pick===w
 const pts=win?(turbo?2:1)*(100+Math.min(streak*20,100)):0
 history.push(win);score+=pts;streak=win?streak+1:0;hud()
 $('#ask').innerHTML=win?'<b>First place! +'+pts+' pts</b>':labels[w]+' wins in '+fmt(heat.cars[w].cost(heat.n))+' ops'
 $('#explain').textContent=heat.tip
 $('#out').textContent='n = '+heat.n+' · '+labels[w]+' takes the flag.'
 Array.from($('#teams').children).forEach((b,i)=>{
  b.classList.toggle('fastest',i===w)
  b.querySelector('small').textContent=fmt(heat.cars[i].cost(heat.n))+' ops'+(w===i?' ✓':'')
 })
 $('#race').disabled=false;$('#help').disabled=false
 $('#race').textContent=history.length===8?'Results →':'Next heat →'
 $('#scale').hidden=false;$('#scale input').value=Math.log2(heat.n)
 replay()
 beep(win?784:146,.45,'triangle',.14);if(win)setTimeout(()=>beep(1046,.33),130)
}
function replay(){
 const n=2**Number($('#scale input').value),best=Math.min(...heat.cars.map(c=>c.cost(n)))
 $('#newN').textContent='n = '+fmt(n)
 const leaders=[]
 Array.from($('#teams').children).forEach((b,i)=>{
  const cost=heat.cars[i].cost(n)
  if(cost===best)leaders.push(labels[i])
  b.classList.toggle('fastest',cost===best)
  b.querySelector('small').textContent=fmt(cost)+' ops'+(cost===best?' ✓':'')
 })
 $('#fast').textContent=leaders.join(' + ')+(leaders.length>1?' tie':' leads')
}
$('#scale input').oninput=replay
window.onkeydown=e=>{
 if($('dialog').open||e.repeat)return
 if(['1','2','3'].includes(e.key))choose(+e.key-1)
 if(e.key.toLowerCase()==='t')$('#double').click()
 if(e.key==='Enter'&&!e.target.closest('#help,#mute')){e.preventDefault();race()}
}
const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
function image(img,x,y,w,h,angle=0){
 if(!img.naturalWidth)return
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore()
}
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
function paint(now){
 requestAnimationFrame(paint)
 const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio)
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0)
 const top=h*.18,lane=h*.235,cw=Math.min(lane*1.25,w*.115),start=cw*.88+25,end=w-cw*.65-17
 rect(0,0,w,h,'#53a768')
 for(let x=0;x<w;x+=54)rect(x,0,27,h,'#60b575')
 for(let x=0;x<w+h;x+=h*.44)image(stand,x,top*.36,h*.42,h*.2)
 rect(0,top,w,3*lane,'#424756')
 for(let j=0;j<2;j++)for(let x=0;x<w;x+=17)rect(x,j?top+3*lane:top-7,17,7,x%2?'#e75145':'#ece9de')
 for(let j=0;j<2;j++)for(let x=0;x<w;x+=34)rect(x,top+(j+1)*lane,20,2,'#e4e8e37a')
 for(let i=0;i<5;i++)for(let j=0;j<21;j++){
   const side=lane/7
   rect(end+i*side*.6,top+j*side,side*.6+.3,side+.3,(i+j)%2?'#eeeae1':'#202332')
 }
 for(let x=10;x<w+60;x+=69){image(x%2?tire:cone,x,h-4,14,14)}
 for(let x=0;x<w+90;x+=190)image(tree,x,h+8,h*.2,h*.2)
 const time=state==='result'||state==='done'?1:state==='race'?Math.min(1,Math.max(0,(now-started-520)/(reduced?220:1950))):0
 const n=state==='result'||state==='done'?2**Number($('#scale input').value):heat.n
 const least=Math.min(...heat.cars.map(c=>c.cost(n)))
 heat.cars.forEach((car,i)=>{
   const work=least*time,run=car.cost(n)-car.setup
   const progress=Math.max(0,(work-car.setup)/run)
   const y=top+lane*(i+.5)
   const x=start+(end-start)*progress
   ctx.fillStyle=colors[i];ctx.font='800 '+Math.min(19,w/24)+'px M';ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.fillText(i+1,16,y)
   if(i===pick){
    rect(0,y-lane*.46,w,lane*.92,'#d0ff4f13')
    rect(0,y-lane*.45,4,lane*.9,'#d0ff4f')
   }
   if(time>0&&progress>0){
     rect(start,y-4,x-start,8,colors[i]+'55')
     for(let k=0;k<7;k++)rect(x-cw*.6-((now*.18+k*12)%76),y+(k-3)*3,14,2,colors[i])
   }
   ctx.shadowColor='#0c0c2177';ctx.shadowOffsetY=3
   image(cars[i],x,y+(reduced?0:Math.sin(now*.03+i)*(time>0&&time<1?1:.33)),cw*.57,cw,Math.PI/2)
   ctx.shadowOffsetY=0;ctx.shadowColor='transparent'
   if(state==='pick'||(state==='race'&&time===0)){
    ctx.textAlign='left';ctx.fillStyle='#fff';ctx.font='800 '+Math.min(17,w/28)+'px M'
    ctx.fillText(car.name,x+cw*.73,y)
   }
 })
 if(state==='race'&&time>=1)finish()
}
start();requestAnimationFrame(paint)
