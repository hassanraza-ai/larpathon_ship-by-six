import {create,tick,charts,cut,extras,essentials,clock,gameTime,score,clamp} from './sea.mjs'
import {plan} from './mate.mjs'
import {draw,splash,location as target} from './draw.mjs'
const $=s=>document.querySelector(s),panel=$('#panel')
const icon=id=>'<svg><use href="#'+id+'"/></svg>'
const read=(key,d)=>{try{return JSON.parse(localStorage.getItem('sbs-'+key))??d}catch{return d}}
function write(key,value){try{localStorage.setItem('sbs-'+key,JSON.stringify(value))}catch{}}
let audio,sound=read('sound',true),ai=read('route',true),best=read('bests',{}),ghost=read('ghost',false)
let s,nav,previous=0,visualTime=0,lastNav=-1,pointer=null,keys=new Set(),level=0,trail,opened=''
function ping(freq,when=0,length=.14,vol=.06,type='sine'){
  if(!sound||!audio)return
  const o=audio.createOscillator(),g=audio.createGain(),start=audio.currentTime+when
  o.type=type;o.frequency.value=freq
  o.connect(g);g.connect(audio.destination)
  g.gain.setValueAtTime(.0001,start)
  g.gain.exponentialRampToValueAtTime(vol,start+.012)
  g.gain.exponentialRampToValueAtTime(.0001,start+length)
  o.start(start);o.stop(start+length+.01)
}
function chord(...notes){notes.forEach((v,i)=>ping(v,.082*i,.32,.081,'triangle'))}
function unlock(){
  try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}
}
function updateSound(){
  $('.sound').innerHTML=icon(sound?'sound':'mute')
  $('.sound').setAttribute('aria-pressed',sound)
}
function toggleSound(){sound=!sound;write('sound',sound);updateSound();ping(540)}
updateSound();$('.sound').onclick=toggleSound
if(!document.fullscreenEnabled)$('#full').hidden=true
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})
function release(){keys.clear();pointer=null}
function modal(kind,title,html,buttons,canClose=true){
  release();opened=kind
  $('#headline').textContent=title;$('#details').innerHTML=html
  $('#actions').replaceChildren()
  buttons.forEach(([name,action],i)=>{
    const b=document.createElement('button')
    b.textContent=name
    if(!i)b.className='primary'
    b.onclick=action;$('#actions').append(b)
  })
  $('#close').hidden=!canClose
  if(!panel.open)panel.showModal()
  $('#actions button').focus({preventScroll:true})
}
function close(){panel.close();opened='';previous=performance.now();release()}
$('#close').onclick=close;panel.oncancel=e=>{e.preventDefault();if(!$('#close').hidden)close()}
function home(){close();s=null;$('#home').hidden=false;$('#game').hidden=true}
function rules(){
  modal('rules','How to play',
    '<p>It’s 3 PM. My project is due at six, and I keep thinking of one more feature.</p>'+
    '<div class="rule">'+icon('star')+'<span>Tow <b>Build, Test and Demo</b> in any order. Steer into port before 6 PM.</span></div>'+
    '<div class="rule pink">'+icon('scissors')+'<span>Pink extras earn 300 points each but slow you down. Cut the newest extra for a burst of speed.</span></div>'+
    '<div class="rule green">'+icon('compass')+'<span>First Mate AI plots a course and estimates when to cut. You steer.</span></div>'+
    '<p class="note">Drag toward a target, or use WASD / arrows. Space cuts an extra. P pauses.</p>',
    [['Set sail',()=>start(0)]])
}
$('#help').onclick=rules
$('#start').onclick=()=>start(0)
function start(i){
  close();level=i;s=create(i);nav=plan(s);lastNav=0
  trail=read('trail'+i,[])
  splash(s.boat,'reset');chord(330,440,554,659)
  $('#home').hidden=true;$('#game').hidden=false
  $('#tutorial').hidden=false
  $('#tutorial').innerHTML='<b>'+charts[i].name+'</b> · Tow 3 stars to port by 6 PM<br>'+(matchMedia('(pointer:coarse)').matches?'Drag to steer':'Drag or use arrows to steer')+' · Pink extras add weight'
  $('#tasks').innerHTML=s.items.slice(0,3).map(i=>'<span>'+icon('star')+i.name+'</span>').join('')
  hud();draw(s,visualTime,ai&&nav.path,ghost&&trail)
}
function pause(){
  if(!s||panel.open)return
  modal('pause','Paused',
    '<p>'+charts[level].name+' · '+clock(gameTime(s))+'</p><p class="note">Collect the 3 gold stars, then reach port. Each pink extra adds 300 points and slows your tug. Cut one to boost.</p>',
    [['Resume',close],['Restart harbor',()=>start(level)],['Sound '+(sound?'on':'off')+'  /  Ghost '+(ghost?'on':'off'),settings],['Main menu',home]])
}
function settings(){
  modal('settings','Options','<p class="note">Ghost replays the path of your highest scoring run on this harbor, once you have one.</p>',
  [['Sound · '+(sound?'On':'Off'),()=>{toggleSound();settings()}],['Ghost · '+(ghost?'On':'Off'),()=>{ghost=!ghost;write('ghost',ghost);settings()}],['Resume',close]])
}
function finish(){
  const win=s.phase==='won',pts=score(s),record=pts>(best[level]||0)
  if(record){best[level]=pts;write('bests',best);write('trail'+level,s.trail)}
  if(win)chord(392,494,587,784,988,1175)
  else chord(392,330,294,196)
  const stat=(val,label)=>'<div>'+val+'<small>'+label+'</small></div>'
  const buttons=[]
  if(win&&level<2)buttons.push(['Next · '+charts[level+1].name,()=>start(level+1)])
  buttons.push(['Retry '+charts[level].name,()=>start(level)],['Main menu',home])
  const cost=Math.round(s.dragTime*180/s.limit)
  const recap=cost?'<p class="recap">Extra weight cost ~'+cost+' in-game min on this route.</p>':''
  const reason=extras(s)?'The extras weighed you down. Cut one earlier to pick up speed.':essentials(s)<3?'Follow the dotted route to the three gold crates, then head to port.':'Make a beeline for port once you have all three stars.'
  modal('end',win?'Shipped!':'Missed the boat',
    '<p>'+charts[level].name+' · '+clock(gameTime(s))+'</p>'+
    '<div class="stats">'+stat(essentials(s)+'/3','Essentials')+stat(s.cut,'Cuts')+stat(extras(s),'Extras')+'</div>'+
    (win?'<p><b>'+pts+' points</b> · '+(record?'New best!':'Best '+best[level])+'</p><p class="note">1,000 delivered + '+extras(s)*300+' extras + '+(pts-1000-extras(s)*300)+' for time saved</p><p>'+(level===2?'All three harbors shipped! ': '')+(s.cut?'You made it by letting go.':extras(s)?'You found room for extras.':'A clean run. Just the essentials.')+'</p>':'<p>'+reason+'</p>')+recap,buttons,false)
}
function hud(){
  const n=extras(s),need=3-essentials(s),left=s.limit-s.elapsed
  $('#clock').textContent=clock(gameTime(s))
  $('#clock').style.color=left<7?'#ff8d80':''
  Array.from($('#tasks').children).forEach((el,j)=>{
    if(el.classList.contains('done')!==(s.items[j].state==='tow')){
      el.classList.add('done');el.innerHTML='✓ '+s.items[j].name
    }
  })
  $('#cut').disabled=!n;$('#cut span').textContent=n?'Cut '+s.tow.findLast(i=>i.extra).name:'Cut extra'

  $('#mate').setAttribute('aria-pressed',ai)
  const time=clock(gameTime(s)+180*nav.eta/s.limit)
  const save=nav.choices[1]?Math.ceil(nav.eta-nav.choices[1].eta):0
  let msg=need?'Tow the gold stars':'Head to port!'
  if(ai&&Number.isFinite(nav.eta)){
    msg=nav.suggested.drop?'<strong>Cut '+nav.suggested.drop+' now</strong> · ETA '+time:(!need?'Dock now!':n?'+'+n*300+' pts':'ETA '+time)
    if(n)msg+='<br>'+(nav.suggested.drop?'':('ETA '+time+' · '))+'Cut saves ~'+save+'s'
    else if(need)msg+='<br>'+Math.ceil(left)+'s left'
  }else if(n)msg+=' · +'+300*n+' pts'
  if($('#advice').innerHTML!==msg)$('#advice').innerHTML=msg
}
function drop(){if(s&&extras(s)&&!panel.open){cut(s);lastNav=-1;hud()}}
$('#cut').onclick=drop
$('#mate').onclick=()=>{ai=!ai;write('route',ai);hud();ping(ai?620:320)}
$('#stop').onclick=pause
document.addEventListener('pointerdown',unlock,{passive:true})
window.addEventListener('keydown',e=>{
  unlock()
  const k=e.key.toLowerCase()
  if(panel.open){
    if(k==='p'&&opened==='pause')close()
    return
  }
  if(!s){
    if(k==='enter'&&!e.target.closest('button'))start(0)
    return
  }
  if(k==='escape'||k==='p'){e.preventDefault();if(!e.repeat)pause();return}
  if(k===' '){e.preventDefault();if(!e.repeat)drop();return}
  if(k==='r'&&!e.repeat){start(level);return}
  if(['arrowleft','arrowright','arrowdown','arrowup','a','s','w','d'].includes(k)){e.preventDefault();keys.add(k)}
})
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
const sea=$('#sea')
sea.onpointerdown=e=>{if(!pointer){sea.setPointerCapture(e.pointerId);pointer={...target(e),id:e.pointerId}}}
sea.onpointermove=e=>{if(pointer?.id===e.pointerId)Object.assign(pointer,target(e))}
sea.onlostpointercapture=e=>{if(pointer?.id===e.pointerId)pointer=null}
window.addEventListener('blur',()=>{release();if(s?.phase==='sailing')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&s?.phase==='sailing')pause()})
function input(){
  if(pointer)return [(pointer.x-s.boat.x)/25,(pointer.y-s.boat.y)/25]
  const down=(a,b)=>Number(keys.has(a)||keys.has(b))
  const x=down('d','arrowright')-down('a','arrowleft'),y=down('s','arrowdown')-down('w','arrowup')
  return matchMedia('(max-aspect-ratio:1/1)').matches?[y,x]:[x,y]
}
function frame(now){
  requestAnimationFrame(frame)
  let delta=clamp((now-previous)/1000,0,.12);previous=now
  if(!s||panel.open)return
  visualTime+=delta
  const before=Math.ceil(s.limit-s.elapsed)
  while(delta>0){
    const dt=Math.min(delta,1/90)
    tick(s,dt,...input());delta-=dt
  }
  if(Math.ceil(s.limit-s.elapsed)!==before&&before<=7)ping(720,0,.105,.04)
  for(const {type,item} of s.events){
    splash(item||s.boat,type)
    if(type==='bump')ping(96,0,.2,.09,'triangle')
    else if(type==='cut')chord(370,740,1109)
    else if(item.extra)chord(440,330,220)
    else chord(523,659,784,1046)
  }
  if(s.phase!=='ready')$('#tutorial').hidden=true
  if(s.events.length||s.elapsed-lastNav>.16||lastNav<0){
    nav=plan(s);lastNav=s.elapsed;hud()
  }
  s.events=[]
  draw(s,visualTime,ai&&nav.path,ghost&&trail)
  if(s.phase==='won'||s.phase==='lost')finish()
}
requestAnimationFrame(frame)
