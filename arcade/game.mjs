import {jobs,verify} from './repairs.mjs'
import {newRun,judge,missions,attack,sample,task} from './engine.mjs'
import {actor} from './actor.mjs'
import {unlock,audible,mute,talking,speak,music,effect,note,jingle,hush} from './sound.mjs'
const $=s=>document.querySelector(s)
const hero=actor($('#villain')),panel=$('dialog'),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const svg=id=>'<svg viewBox="0 0 24 24"><use href="#'+id+'"/></svg>'
const hammer='<svg viewBox="0 0 120 120"><use href="#hammer"/></svg>'
const style=['#ffcb32','#77edc6','#cbb4ff']
const chapters=['Power grid','Ticket office','Metro signs','City hall']
const story=[
 '',
 'Power restored. The ticket office is losing money on every sale. Check each fare before the till closes.',
 'Fares fixed. Now 404 has reversed the station signs. Nobody can find the last train home.',
 '“I rushed because I wanted to be useful.” 404 has one last batch of updates. Check every rule before the city goes live.'
]
const wins=['The lights come back on across Compiler City.','The till balances. Pip can finally close up.','The last train pulls in. The signs finally make sense.','Midnight. The release is clean, and the city is safe.']
let previous=performance.now(),clock=0,state='home',run=newRun(),bots=[],delay=0,queued=[],tutorial=0,freeze=0,focus=0,focusTime=0,elapsed=0,flashUntil=0,spokenUntil=0,checkpoint=0,mode='normal',stars=[0,0,0,0],best=0,saved=0
try{const data=JSON.parse(localStorage.getItem('objection.arcade')||'null')
 if(data){stars=data.stars;best=data.best;saved=data.saved;mode=data.mode||mode}}catch{}
const save=()=>{try{localStorage.setItem('objection.arcade',JSON.stringify({stars,best,saved,mode}))}catch{}}
const samples=[
 'max(-8, -3) → 0 <s>✕</s> <b>−3 ✓</b>',
 'sum([4, 2]) → 4 <s>✕</s> <b>6 ✓</b>',
 'reverse("POT") → POT <s>✕</s> <b>TOP ✓</b>'
]
const skyline=n=>'<div class="skyline" aria-label="'+n+' of 4 districts restored">'+chapters.map((name,i)=>'<span class="'+(i<n?'lit':'')+'"><i></i><b>'+name+'</b></span>').join('')+'</div>'
const starsFor=n=>'★'.repeat(n)+'☆'.repeat(3-n)
const art=()=>$('#sound').innerHTML=svg(audible()?'audio':'quiet')
art()
$('#sound').onclick=()=>{mute();art();note(494,659)}
function popup(head,html,buttons){
 $('#headline').textContent=head;$('#details').innerHTML=html
 $('#actions').replaceChildren()
 buttons.forEach(([text,fn,cls],i)=>{
  const btn=document.createElement(typeof fn==='string'?'a':'button')
  btn.innerHTML=text;btn.className=cls??(i?'':'action')
  if(!fn)btn.disabled=true
  else if(typeof fn==='string')btn.href=fn
  else btn.onclick=()=>{unlock();panel.close();note(380,630);fn()}
  $('#actions').append(btn)
 })
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
panel.oncancel=e=>{e.preventDefault();if(state==='pause')resume();else if(state==='home')panel.close()}
function front(){
 hush()
 state='home';$('#game').hidden=true;$('#intro').hidden=false;$('#pauseBtn').hidden=true;$('#explain').hidden=false
 $('#start').textContent=saved===4?'▶︎   Play again':saved?'▶︎   Continue mission '+(saved+1):'▶︎   Start mission 1'
 $('#best').textContent=best?'Best '+best+'  •  '+stars.reduce((a,b)=>a+b,0)+'/12 stars':'4 missions   •   Tap or use keys 1 2 3'
 $('#fx').replaceChildren();clear()
}
function menu(){
 popup('Choose a mission','<p>Save Compiler City before midnight.</p>'+skyline(saved),[...missions.map((m,i)=>['0'+(i+1)+' · '+m.name+'<span>'+(i<=saved?starsFor(stars[i]):'Locked')+'</span>',i<=saved?()=>start(i):null,'missionBtn']),['Back',front]])
}
function guide(){
 popup('Your gavel. Your call.',
 '<p>Model 404 sends answers down three lanes. <b>Tap the wrong ones</b> before they cross the release line. Leave good answers alone.</p><div class="demo"><span>3 + 4 → 8<b>SMASH!</b></span><span>3 + 4 → 7<b>Let it pass</b></span></div><p>Three hits charge slow time. A wrong hit or a missed bug costs a heart.</p><p>When the border flashes gold, a hit earns an extra 75 points. Risk it if you dare!</p><p class="note">Keys 1–3 hit lanes · Space slows time · P pauses</p>',[['Play now',()=>start(0)],['Pace · '+(mode==='normal'?'Normal':'Relaxed'),()=>{pace();guide()}],['Back',front]])
}
function pace(){mode=mode==='normal'?'relaxed':'normal';save()}
$('#start').onclick=()=>{unlock();start(saved===4?0:saved)}
$('#map').onclick=menu;$('#explain').onclick=guide
$('.logo').onclick=()=>pause()
function start(level){
 run=newRun(level);checkpoint=0;launch()
}
function clear(){
 bots=[];$('#bots').replaceChildren();$('#message').textContent='';$('#guide').textContent='';$('.belt').classList.remove('cold','pass')
}
function launch(){
 clear()
 run.score=checkpoint;run.combo=run.hits=run.loss=run.charge=0;run.lives=4
 $('#district').textContent='0'+(run.level+1)+' · '+chapters[run.level]
 const m=missions[run.level]
 elapsed=freeze=spokenUntil=0
 $('#intro').hidden=true;$('#game').hidden=false;$('#pauseBtn').hidden=false;$('#explain').hidden=true
 $('#mission').textContent='0'+(run.level+1)+' / 04 · '+chapters[run.level]
 $('#rule').textContent=m.rule
 $('#goal').textContent='Smash wrong answers. Let correct ones pass.'
 $('.arena').classList.toggle('last',run.level===3)
 $('#speech').textContent=m.brief
 state='brief';hud()
 if(run.level===0){
   if(!best)$('#goal').textContent='Save the power grid! Smash wrong answers only.'
   say('I never make mistakes!','start')
   begin()
 }else{
   const ex=['','<span>3 + 2 → 6<b>Smash!</b></span><span>3 + 2 → 5<b>Pass</b></span>','<span>CAT → ACT<b>Smash!</b></span><span>CAT → TAC<b>Pass</b></span>','<span>BIGGEST<br>1, 5 → 1<b>Smash!</b></span><span>REVERSE<br>BUG → GUB<b>Pass</b></span>'][run.level]
   popup('0'+(run.level+1)+' · '+m.name,'<p>'+story[run.level]+'</p><p><b>'+m.rule+' Smash '+m.goal+' wrong answers.</b></p><div class="demo">'+ex+'</div><code>'+m.code+'</code>',[['Start mission',begin],['Save & exit',front]])
 }
}
function begin(){
 state='play'
 tutorial=run.level===0?1:0;delay=.28;queued=[];previous=performance.now()
 if(tutorial){$('#guide').textContent='8 is bigger than 3. Tap the bot saying 3!';spawn(1,{type:0,question:'8, 3',answer:8,output:3,lie:true},.36)}
 else{
  say(missions[run.level].brief,run.level===3?'boss':'revenge')
  popText(run.level===3?'FINAL BOSS!':'MISSION 0'+(run.level+1),innerWidth*.5,innerHeight*.48,'banner')
  delay=1.15
 }
}
function hud(){
 $('#hearts').innerHTML=[1,2,3,4].map(i=>'<span class="'+(run.lives<i?'off':'')+'">'+svg('heart')+'</span>').join('')
 $('#hearts').setAttribute('aria-label',run.lives+' lives')
 $('#points').textContent=String(run.score).padStart(4,'0')+' PTS'
 const m=missions[run.level]
 $('#hp').textContent=(m.goal-run.hits)+(m.goal-run.hits===1?' bug left':' bugs left')
 $('#bar').innerHTML=Array.from({length:m.goal},(_,i)=>'<i class="'+(i<run.hits?'hit':'')+'"></i>').join('')
 $('#charge').innerHTML=[1,2,3].map(n=>'<i class="'+(n<=run.charge?'filled':'')+'"></i>').join('')
 $('#freeze').disabled=run.charge<3||freeze>0
 $('#freeze span').textContent=freeze>0?'❄ Frozen':run.charge===3?'❄ Slow now!':'❄ Slow time'
}
function say(msg,key){
 $('#speech').textContent=msg
 if(!reduced)$('#speech').animate([{transform:'scale(.8)'},{transform:'scale(1.06)'},{transform:'scale(1)'}],{duration:250})
 if(key){speak(key);spokenUntil=clock+2.2}
}
function toast(text,duration=1.4){
 $('#message').textContent=text;flashUntil=clock+duration
}
function botFace(){
 return '<svg viewBox="0 0 90 52" aria-hidden="true"><path class="wing" d="M9 7h72" stroke="#ffb81a" stroke-width="6"/><path d="M45 6v11" stroke-width="6"/><rect x="9" y="12" width="72" height="40" rx="12" fill="#ffbc59"/><rect x="13" y="10" width="64" height="39" rx="10" fill="#fff3c5"/><rect x="19" y="17" width="52" height="24" rx="8" fill="#232137"/><g fill="#75f9ef" stroke="none"><rect x="30" y="21" height="14" width="7" rx="3"/><rect x="53" y="21" height="14" width="7" rx="3"/></g><circle fill="#ff4430" cx="45" cy="6" r="5"/></svg>'
}
function spawn(lane,data,p=0){
 const el=document.createElement('button')
 el.className='bot'+(tutorial===1?' intro':'')
 el.style.setProperty('--tag',style[data.type])
 el.innerHTML=botFace()+'<div class="card"><div class="tag">'+missions[data.type].label+'</div><div class="question">'+data.question+'</div><div class="answer">'+data.output+'</div></div>'
 const b={...data,lane,p,el}
 el.setAttribute('aria-label','Lane '+(lane+1)+' '+missions[b.type].label+' '+b.question+' gives '+b.output)
 el.onclick=()=>hit(lane)
 $('#bots').append(el);bots.push(b)
 place(b);note(195+lane*42,336+lane*44,.09,.027,'sine')
}
function place(b){
 const belt=$('#bots'),h=belt.clientHeight
 const half=b.el.offsetHeight*.5
 const top=half+4,bottom=Math.max(top+2,h*.94-half)
 const wobble=reduced||tutorial===1?0:Math.sin(clock*2.9+b.lane)*belt.clientWidth*.005
 b.el.style.transform='translate('+((b.lane+.5)*belt.clientWidth/3+wobble)+'px,'+(top+(bottom-top)*b.p)+'px)'
 b.el.style.opacity=Math.min(1,.65+6*b.p)
 b.el.classList.toggle('urgent',b.p>=.78)
}
function nextBot(){
 const available=[0,1,2].filter(n=>bots.every(b=>b.lane!==n))
 if(!available.length)return false
 const lane=sample(available)
 const kind=run.level===3?attack(run.history):run.level
 if(!queued.length)queued=sample([[true,false,true],[false,true,true],[true,true,false]]).slice()
 let lie=queued.shift()
 if(run.hits===0&&elapsed<2 || run.level===0&&elapsed<5)lie=true
 const hard=run.level===3||run.level===0&&run.hits>=3||run.level===2&&run.hits>=4
 let data=task(kind,lie,hard)
 for(let i=0;i<6&&bots.some(b=>b.question===data.question);i++)data=task(kind,lie,hard)
 if(lie&&run.level===0&&run.hits>=3)data.output=0
 if(lie&&run.level===1&&run.hits>=4)data.output=Number(data.question.split(' ')[0])
 if(lie&&run.level===2&&run.hits>=5)data.output=data.question
 spawn(lane,data)
 return true
}
function animate(el,frames,opts){
 const a=el.animate(frames,opts)
 a.onfinish=()=>el.remove()
}
function fx(tag,x,y,cls=''){
 const el=document.createElement(tag);el.className=cls;el.style.left=x+'px';el.style.top=y+'px'
 $('#fx').append(el);return el
}
function popText(text,x,y,cls=''){
 const e=fx('strong',x,y,cls);e.textContent=text
 const b=e.getBoundingClientRect()
 e.style.left=Math.max(b.width*.5+6,Math.min(innerWidth-b.width*.5-6,x))+'px'
 animate(e,reduced?[{opacity:1},{opacity:0}]:[{transform:'scale(.42)'},{transform:'scale(1.16)',offset:.17},{transform:'translateY(-12px)',opacity:1,offset:.68},{transform:'translateY(-44px)',opacity:0}],{duration:cls==='banner'?1070:820,easing:'ease-out'})
}
function burst(x,y,good,num=18){
 if(reduced)return
 for(let i=0;i<num;i++){
   const a=i*6.28/num,r=30+Math.random()*145
   const p=fx('i',x,y);p.style.background=sample(good?['#ffdc33','#ff4b36','#66f9ef','#fffbd4']:['#ff5842','#ff8a54'])
   animate(p,[{transform:'scale(.5)'},{transform:'translate('+r*Math.cos(a)+'px,'+r*Math.sin(a)+'px) rotate(270deg)'},{transform:'translate('+r*1.35*Math.cos(a)+'px,'+(r*Math.sin(a)+90)+'px) rotate(350deg)',opacity:0}],{duration:360+Math.random()*350,easing:'ease-out'})
 }
}
function whack(x,y){
 if(reduced)return
 const g=fx('div',x-19,y-14);g.innerHTML=hammer
 animate(g,[{transform:'translate(-30px,-80px) rotate(-92deg)'},{transform:'rotate(15deg)',offset:.32},{transform:'rotate(-15deg)',offset:.6},{opacity:0,transform:'translateY(-42px) rotate(-36deg)'}],{duration:340,easing:'ease-out'})
}
function resolve(b,smash){
 const r=b.el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
 const ok=b.lie===smash
 const points=judge(run,b,smash)
 bots.splice(bots.indexOf(b),1);b.el.remove()
 const copy=fx('div',x,y,'bot echoBot')
 copy.style.width=r.width+'px';copy.style.setProperty('--tag',style[b.type]);copy.innerHTML=b.el.innerHTML
 animate(copy,[{transform:'scale(1)'},{transform:reduced?'none':smash?'scale(.1) rotate(85deg)':'translateY(60px) scale(.5)',opacity:0}],{duration:240})
 if(smash){whack(x,y);burst(x,y,ok)}
 if(ok&&smash){
  effect(true,run.combo);hero.pulse(true,clock,b.lane-1)
  popText((b.p>=.78?'CLUTCH!  ':run.combo>=3?'×'+run.combo+'  ':'')+'+'+points,x,y)
  toast('Correct answer: '+b.answer,.97)
  const lines=[['Ow! My perfect record!','ouch'],['That was a feature!','glitch'],['I demand a recount!','dodge'],['Is that gavel really necessary?','ouch2'],['This is highly irregular.','over']]
  if(run.hits===missions[run.level].goal-1)say('Objection! Objection!','panic')
  else if(clock>spokenUntil)say(...sample(lines))
  if(run.charge===3&&freeze===0&&run.combo===3)toast('Slow time is ready! Tap ❄ or press Space.',1.9)
 }else if(ok){
  popText('✓ +15',x,y,'green');note(529,790,.14,.045,'sine')
 }else{
  effect(false);hero.pulse(false,clock,b.lane)
  popText('−1 ♥',x,y,'red')
  say(smash?'Hey! That one was right!':'Ha! You missed one.',smash?'wrong':'smug')
  toast((smash?'Already right! ':'Missed! ')+b.question+' → '+b.answer,1.9)
  if(!reduced)$('.machine').animate([{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'none'}],{duration:205})
 }
 hud()
 if(!bots.length&&!tutorial)delay=Math.min(delay,.53)
 if(run.lives<=0)return lost()
 if(run.hits>=missions[run.level].goal)return knock()
 if(tutorial===1){
   $('#goal').textContent='Smash wrong answers. Let correct ones pass.';tutorial=2;delay=.55;$('.belt').classList.add('pass');$('#guide').textContent='This next one is right. Let it pass!'
 }else if(tutorial===2){
   tutorial=0;delay=.5;$('.belt').classList.remove('pass');$('#guide').textContent=''
   if(ok){toast('Perfect pass! Now catch the bugs.',1.3);say('Lucky guess. Try a whole wave!')}
 }
}
function hit(lane){
 if(state!=='play'||panel.open)return
 const b=bots.find(b=>b.lane===lane)
 focus=lane-1;focusTime=clock+1.25
 const el=$('#rows').children[lane]
 el.animate([{background:'#ffce5766'},{background:'#ffce5700'}],{duration:260})
 if(!b){
  const r=el.getBoundingClientRect()
  whack(r.x+r.width/2,r.bottom-90);note(140,40)
  return
 }
 resolve(b,true)
}
for(let i=0;i<3;i++){
 const lane=document.createElement('div')
 lane.className='lane';lane.onclick=()=>hit(i);$('#rows').append(lane)
 const btn=document.createElement('button')
 btn.innerHTML=hammer+'Smash <span>'+(i+1)+'</span>'
 btn.setAttribute('aria-label','Smash lane '+(i+1));btn.onclick=()=>hit(i)
 $('#keys').append(btn)
}
$('#freeze').onclick=()=>{
 if(state!=='play'||run.charge<3||freeze>0)return
 run.charge=0;freeze=4.5;hud()
 $('.belt').classList.add('cold');note(900,100,.64,.12);say('Hey! Who froze my clock?','cold')
 popText('SLOW TIME!',innerWidth*.5,innerHeight*.4)
}
function lost(){
 state='lost';say('Better luck next build!','lose')
 popup('Buggy release!','<p>You smashed <b>'+run.hits+' of '+missions[run.level].goal+'</b> bugs. The last update slipped out.</p><p>'+missions[run.level].rule+' Hit only wrong answers.</p>',[['Retry mission',launch],['Pace · '+(mode==='normal'?'Normal':'Relaxed'),()=>{pace();lost()}],['Exit to menu',front]])
}
function knock(){
 state='ko';clear();jingle()
 const n=run.level===3
 say(n?'Wait! Can we settle?':'I demand a recount!',n?'knock':'dodge')
 popText(n?'FINAL HIT!':'OBJECTION!',innerWidth*.5,innerHeight*.42,'banner')
 burst(innerWidth*.5,innerHeight*.45,true,46)
 if(n){
  award()
  setTimeout(()=>{
   if(state!=='ko')return
   state='ending'
   popup('One last objection','<p>404 lowers his voice. “I wanted to be the fastest coder in town. I forgot to check my work.”</p><p>He hands you the release key. What should happen next?</p>',[['Teach 404 to test',()=>end(true)],['Keep him on review duty',()=>end(false)]])
  },1300)
  return
 }
 setTimeout(()=>{if(state==='ko')repair()},1120)
}
function award(){
 const earned=run.loss===0?3:run.loss===1?2:1
 if(run.score>best)best=run.score
 stars[run.level]=Math.max(earned,stars[run.level]);saved=Math.max(saved,run.level+1);save()
 return earned
}
function repair(){
 state='repair'
 const job=jobs[run.level]
 let tried=false
 const check=index=>{
   const results=verify(job,index),ok=results.every(t=>t.pass)
   const row=results.map((t,i)=>'<i class="'+(t.pass?'pass':'fail')+'" style="--i:'+i+'">'+(t.pass?'✓':'✕')+' Test '+(i+1)+'</i>').join('')
   const message=ok?tried?'Patch accepted!':'First try! +200':'The first test got '+results[0].actual+'. It needs '+results[0].correct+'. Try again.'
   if(ok&&!tried){run.score+=200;hud()}
   tried=true
   if(ok)jingle();else note(186,78,.32)
   $('#details .patchReport').innerHTML='<div class="checks">'+row+'</div><p>'+message+'</p>'
   const buttons=[...document.querySelectorAll('#actions button')]
   buttons.forEach(b=>b.disabled=ok||Number(b.dataset.idx)===index)
   if(ok)setTimeout(()=>{if(state==='repair')complete()},reduced?850:1500)
 }
 const order=Math.random()<.5?[0,1]:[1,0]
 popup(job.title,'<div class="dispatch"><b>'+job.contact+'</b><p>“'+job.line+'”</p></div><code>'+job.example+' → '+job.result+'</code><p><b>Pick a patch</b> · '+job.goal+'</p><div class="patchReport" role="status"></div>',order.map(i=>['',()=>{},'patch']))
 ;[...document.querySelectorAll('#actions button')].forEach((button,i)=>{
  const n=order[i]
  button.textContent=job.patches[n].label;button.dataset.idx=n
  button.onclick=()=>check(n)
 })
}
function complete(){
  state='between'
  const earned=award()
  popup('Mission clear!','<div class="stars">'+starsFor(earned)+'</div><p><b>'+wins[run.level]+'</b></p>'+skyline(run.level+1)+'<code>'+samples[run.level]+'</code><p>'+missions[run.level].lesson+'</p><p class="note">Score '+run.score+' · Best combo ×'+run.streak+'</p>',[['Next · '+missions[run.level+1].name,()=>{run.level++;checkpoint=run.score;launch()}],['Replay mission',launch],['Main menu',front]])
}
function end(teach){
 state='ending';speak('win');hero.paint(clock+1,'happy',3,0,true)
 popup(teach?'A new partner':'Release approved','<div class="stars">'+starsFor(run.loss===0?3:run.loss===1?2:1)+'</div><p>'+wins[3]+'</p>'+skyline(4)+'<p>'+(teach?'404 writes his first test. It fails. For the first time tonight, you both cheer.':'404 pins a note to his desk. “One more test before I ship.” Tomorrow he joins you in code court.')+'</p><p class="note">'+run.score+' points · Best combo ×'+run.streak+'</p>',[['Try the code trials ↗','trial.html'],['Play again',()=>start(0)],['Mission select',()=>{front();menu()}]])
}
function pause(){
 if(state!=='play'&&state!=='pause')return
 state='pause';hush()
 popup('Court in recess','<p>'+missions[run.level].rule+'<br>Smash wrong answers. Let correct ones pass.</p><p class="note">Keys 1–3 hit lanes. Space slows time.</p>',[['Resume',resume],['Pace · '+(mode==='normal'?'Normal':'Relaxed'),()=>{pace();pause()}],['Retry mission',launch],['Exit to menu',front]])
}
function resume(){panel.close();state='play';previous=performance.now()}
$('#pauseBtn').onclick=pause
window.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||panel.open)return
 if(state==='home'&&e.key==='Enter'&&e.target===document.body)$('#start').click()
 if(state!=='play')return
 if(['1','2','3'].includes(e.key)){e.preventDefault();hit(+e.key-1)}
 if(e.key===' '){e.preventDefault();$('#freeze').click()}
 if(e.key==='Escape'||e.key.toLowerCase()==='p'){e.preventDefault();pause()}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()})
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.max(0,Math.min(.08,(now-previous)/1000));previous=now
 if(state==='home')return
 if(panel.open&&state!=='ending')return
 clock+=dt
 const mood=state==='ending'?'happy':state==='ko'?'ko':freeze>0?'cold':missions[run.level].goal-run.hits<=2?'low':''
 hero.paint(clock,mood,run.level,clock<focusTime?focus:.55*Math.sin(clock*1.8),talking())
 if(state!=='play')return
 if(clock>flashUntil&&$('#message').textContent)$('#message').textContent=''
 if(tutorial===1){for(const b of bots)place(b);return}
 music(run.level,freeze>0)
 if(freeze>0){freeze-=dt;if(freeze<=0){freeze=0;$('.belt').classList.remove('cold','pass');hud()}}
 const speed=(mode==='relaxed'?.69:1)*(freeze>0?.22:1)
 const m=missions[run.level]
 delay-=dt*speed;elapsed+=dt*speed
 if(delay<=0){
   if(tutorial===2){
    spawn(0,{type:0,question:'6, 2',answer:6,output:6,lie:false});delay=20
   }else if(nextBot())delay=m.delay*(1-.12*run.hits/m.goal)
 }
 for(const b of [...bots]){
   b.p+=dt*speed/(tutorial===2?2.75:m.time)
   place(b)
   if(b.p>=1){resolve(b,false);if(state!=='play')return}
 }
}
front();requestAnimationFrame(frame)
