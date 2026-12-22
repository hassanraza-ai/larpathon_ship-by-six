import {saveCard} from './card.mjs'
import {icon} from './icons.mjs'
import {layout,light,pet,water,drink,radio} from './room.mjs'
import {sound,setMode,setMusic,setSound} from './audio.mjs'
import {roster,catalog,deadline,pad,time,shift,count,ended,shipped,ready,extra,energyCost,bonus,score,rests,settle,decide,rest,forecast,gigs,takeGig} from './shift.mjs'
import {focus,scope} from './focus.mjs'
import {merge,deploy} from './merge.mjs'
import {review,debug} from './review.mjs'

import {tabs} from './tabs.mjs'
import {deps} from './deps.mjs'

import {build} from './build.mjs'
import {memory} from './memory.mjs'
import {traffic} from './traffic.mjs'
import {courier} from './courier.mjs'

const games={focus,scope,merge,review,debug,deploy,tabs,deps,build,memory,traffic,courier}
const $=q=>document.querySelector(q)
const modal=$('#modal'),arena=$('#arena'),game=$('#game')
const key='dev-life-save-v1'
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0]
let saved={}
try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
let {state:s=shift(seed()),history={},muted=false,music=true,relaxed=false,best=0,selected='focus'}=saved
let session=null, view='', toastTimer, practice=null, arcadeLevel=1
let gig=null, playtest=false
let records=saved.records||{}
let tasks=roster(s)
if(!tasks.some(t=>t.id===selected))selected=tasks[0].id
function save(){
  try{localStorage.setItem(key,JSON.stringify({state:s,records,history,muted,music,relaxed,best,selected}))}catch{}
}
const current=()=>tasks.find(t=>t.id===selected)
const act=(id,text,style='primary',attr='')=>'<button class="'+style+'" data-do="'+id+'" '+attr+'>'+text+'</button>'
const square=(id,pic,label)=>act(id,icon(pic),'square','aria-label="'+label+'" title="'+label+'"')
const heading=(label,title,close='close')=>'<div class="row"><div class="label">'+label+'</div>'+(close?square(close,'close','Close'):'')+'</div><h2 id="heading">'+title+'</h2>'
const stars=n=>'<div class="stars" aria-label="'+n+' of 3 stars">'+[1,2,3].map(i=>'<span class="'+(n<i?'empty':'')+'">'+icon('star')+'</span>').join('')+'</div>'
function rates(c,already=false){
  const energy=already?c.energy:Math.max(-s.energy,Math.min(100-s.energy,c.energy))
  const debt=already?c.debt:Math.max(-s.debt,c.debt)
  const signed=n=>(n>0?'+':'')+n
  return [c.minutes+' min',energy?signed(energy)+' energy':'',debt?signed(debt)+' debt':'',c.xp?'<em>+'+c.xp+' XP</em>':''].filter(Boolean).map(x=>'<span>'+x+'</span>').join('')
}
function cost(id){
  const plus=extra(s,id)
  return '<div class="cost" title="In-game minutes and energy">'+icon('clock')+(60+plus)+'–'+(80+plus)+'m '+icon('bolt')+'−'+energyCost(id)+'</div>'
}
function notify(text){
  $('#toast').textContent=text
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>$('#toast').textContent='',2300)
}
function audio(){
  setSound(!muted)
  setMusic(music&&!muted)
  radio(music&&!muted)
  $('#radio').setAttribute('aria-pressed',String(music&&!muted))
  $('#sound').innerHTML=icon(muted?'muted':'sound')
  $('#sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound')
}
function render(){
  if(s.done[selected]&&!ended(s))selected=tasks.find(t=>!s.done[t.id]).id
  const t=current()
  $('#day').textContent='Day '+pad(s.day)
  $('#clock').textContent=time(s.elapsed)
  $('#clock').classList.toggle('warn',s.elapsed>450)
  $('#units').textContent=s.energy
  $('#energy').title=s.energy+' energy · Take a break'
  $('#energy').setAttribute('aria-label',s.energy+' energy. Take a break')
  $('#energy').style.setProperty('--juice',s.energy<20?'var(--pink)':s.energy<45?'var(--gold)':'var(--mint)')
  $('#battery').innerHTML=Array.from({length:10},(_,i)=>'<b class="'+(i*10<s.energy?'filled':'')+'"></b>').join('')
  $('#score').textContent=score(s)+' XP'
  $('#progress').innerHTML=tasks.map((t,i)=>'<b class="'+(i<count(s)?'done':'')+'"></b>').join('')+count(s)+'/6'
  $('#debt').hidden=!s.debt
  $('#debt').textContent=s.debt+' debt · +'+s.debt*20+'m'
  $('#quest').innerHTML=act('board',icon(t.id),'stamp','aria-label="Choose mission"')+
    '<div class="brief">'+act('board',icon('list')+' Mission '+pad(t.index+1)+' / 06','label')+
    '<h2>'+t.name+'</h2><p>'+t.hook+'</p></div><div class="launch">'+
    act('play',icon('play')+' Start mission','primary','title="Start mission (Enter)"')+cost(t.id)+'</div>'
  $('#gigs').classList.toggle('spent',!!s.gig)
  light(s.elapsed,s.day,count(s),s.energy,0,'auto',s.day-1+Number(shipped(s)))
  layout()
  save()
}
function show(name,body,center=false){
  const focus=name===view?document.activeElement?.dataset.do:null
  view=name
  modal.classList.toggle('center',center)
  modal.innerHTML=body
  if(!modal.open)modal.showModal()
  if(focus)modal.querySelector('[data-do="'+focus+'"]')?.focus({preventScroll:true})
  modal.scrollTop=0
  if(name==='pause')setMode('pause')
}
function close(){
  view=''
  modal.close()
  // Returning from the pause button should hand Space back to the playfield.
  if(session)focusField()
  setMode(session?((practice||gig||selected)==='deploy'?'boss':'play'):'desk')
}
function advance(){
  close()
  render()
  if(ended(s))return report()
  if(s.pending)return dilemma()
  if(s.energy<20)notify('Low energy! Take a break to avoid a 20 min delay.')
}
function board(){
  show('board',heading('Day '+pad(s.day)+' · '+count(s)+'/6 cleared','Mission log')+
    '<p>Build Sky Courier. Clear five missions in any order, then launch by 6 PM. Earn at least one star in each.</p>'+
    tasks.map(t=>act('choose-'+t.id,icon(t.id)+'<span>'+t.name+'</span>'+
      (s.done[t.id]?stars(s.done[t.id]):ready(s,t.id)?icon('arrow'):icon('lock')),
      'mission',(ready(s,t.id)?'':'disabled ')+(selected===t.id?'aria-current="true"':''))).join('')+
    '<div class="actions">'+act('gigs','Side gigs','secondary')+act('break','Breaks','secondary')+act('arcade','Arcade','secondary')+act('help','Help','secondary')+'</div>')
}
function sideJobs(){
  const spent=s.gig
  show('gigs',heading('Optional · one per day','Side gigs')+
    (spent?'<p>'+gigs[spent.id].text+' · '+(spent.rating?'Cleared':'Missed')+'. Your next gig unlocks tomorrow.</p>':
    '<p>Earn one star to collect the reward. Even a miss costs 10 minutes and uses today’s gig. Your six missions stay the same.</p>'+
    (s.elapsed+10>=deadline?'<strong class="last-call">Taking a gig now will miss the launch deadline.</strong>':'')+
    '<div class="gig-list">'+Object.entries(gigs).map(([id,job])=>{
      const task=catalog.find(t=>t.id===id)
      const cap=id==='traffic'&&!s.debt?'No debt to clear':id==='memory'&&s.energy===100?'Energy full':''
      return act('gig-'+id,'<b>'+icon(id)+job.text+'</b><span>'+task.hook+'</span><span>'+rates(job)+(cap?'<span>'+cap+'</span>':'')+'</span>','choice')
    }).join('')+'</div>')+
    '<div class="actions">'+act('close','Back to desk','secondary')+act('arcade','Free practice','secondary')+'</div>')
}
function breaks(first){
  const order=['coffee','cat','refactor']
  if(order.includes(first))order.unshift(...order.splice(order.indexOf(first),1))
  show('break',heading('Desk · '+s.energy+' energy','Take five')+
    '<p>Starting below 20 energy costs 20 extra minutes. Each point of technical debt adds 20 minutes to deployment.</p>'+
    order.map(id=>{
      const c=rests[id],reason=s.used.includes(id)?'Used today':id==='refactor'?!s.debt?'No debt':'':s.energy===100?'Full energy':''
      return act('use-'+id,'<b>'+icon(id==='refactor'?'merge':id)+c.text+'</b><span>'+(reason||rates(c))+'</span>','choice',reason?'disabled':'')
    }).join('')+'<small>Each option is available once per day.</small>'+
    '<div class="actions">'+act('close','Back to desk','secondary')+'</div>')
}
function pause(){
  const toggle=(key,name,on)=>act(key,name+'<b>'+on+'</b>','toggle')
  show('pause',heading('Day '+pad(s.day)+' · '+time(s.elapsed),session?'Paused':'Game menu')+
    toggle('sound','Sound',muted?'Off':'On')+toggle('music','Music',music?(muted?'Muted':'On'):'Off')+
    toggle('pace','Pace'+(session?' · next mission':''),relaxed?'Relaxed':'Standard')+
    '<small>Relaxed adds time to fast missions and hints to Bug Hunt. Your day saves after each mission, gig or decision.</small>'+
    '<div class="actions">'+act('close',icon('play')+' Resume')+act('help','How to play','secondary')+'</div>'+
    '<div class="actions">'+(session?act('exit',gig?'Leave gig · no cost':playtest?(ended(s)?'Back to report':'Back to desk'):practice?'Back to Arcade':'Leave mission','secondary'):act('reset','Restart day','secondary'))+'</div>')
}
function help(){
  const returnTo=view==='pause'?'menu':'board'
  show('help',heading('Field guide','Ship by 6 PM',returnTo)+
   '<p>You’re launching Sky Courier. Playtest with the drone or fly it after release. Clear six mini-games before the clock hits 6 PM. Click the mission counter to pick your order. Only actions spend work time.</p>'+
   '<small><b>Play.</b> Follow each game’s prompts. Only the in-game clock advances. A three-star clear takes 60 minutes, two takes 70, one takes 80. No stars costs 20 minutes and you retry.</small>'+
   '<small><b>Pace yourself.</b> Click your energy bar, coffee or cat for a break. Starting below 20 energy costs 20 minutes. Each one-star clear before deployment leaves one debt, adding 20 minutes to the release.</small>'+
   '<small><b>Score.</b> Each star adds 100 XP. Chain perfect missions for up to 100 extra per clear. On-time releases add twice the minutes left plus remaining energy.</small>'+
   '<small><b>Controls.</b> Enter starts a mission from your desk. P or Esc pauses. M toggles sound. You can play everything with a mouse or touch.</small>'+
   '<div class="actions">'+act(returnTo,'Got it')+'</div>')
}
function arcade(){
  show('arcade',heading('Free play · no shift cost','Arcade')+
    '<p>Practice any game. Your best stars are saved separately for each difficulty.</p>'+
    act('level','Difficulty <b>'+['Rookie','Pro','Expert'][arcadeLevel-1]+' '+icon('arrow')+'</b>','toggle')+
    '<div class="arcade-list">'+catalog.map(t=>act('practice-'+t.id,icon(t.id)+'<span>'+t.name+'</span>'+stars(records[t.id+arcadeLevel]||0),'mission')).join('')+'</div>')
}
function focusField(){
  arena.querySelector('.sky-field,.br-stage')?.focus({preventScroll:true})
}
function play(id=selected){
  if(session||(!practice&&!gig&&!ready(s,id)))return
  const task=catalog.find(t=>t.id===id),controller=new AbortController()
  session=controller
  setMode(id==='deploy'?'boss':'play')
  $('#toast').textContent=''
  $('#desk').inert=true
  $('#energy').disabled=true
  $('#arcade').disabled=true
  game.hidden=false
  game.scrollTop=0
  $('#bar').innerHTML=icon(id)+'<h2>'+task.name+'</h2>'+(gig?'<span class="label">Gig · 10 min</span>':practice?'<span class="label">'+(playtest?'Free flight':'Arcade')+'</span>':cost(id))+square('menu','close','Pause or leave mission')
  const challengeSeed=practice?seed():(s.seed+(task.index??catalog.indexOf(task))*982451653+s.log.length*65537)>>>0
  games[id]({root:arena,level:practice?arcadeLevel:Math.min(3,s.day),seed:challengeSeed,signal:controller.signal,sound,relaxed,
    paused:()=>modal.open||document.hidden||controller.signal.aborted,
    finish({stars:rating,summary}){
      if(session!==controller)return
      stop()
      if(gig){
        gig=null
        const change=takeGig(s,id,rating)
        render()
        sound(rating?'win':'bad')
        return show('result','<div class="label">Side gig · '+task.name+'</div>'+stars(rating)+
          '<h2 id="heading">'+(rating?'Gig complete!':'Gig missed')+'</h2><p>'+summary+'</p>'+
          '<div class="rates">'+rates(change,true)+'</div><small>Today’s gig is used.</small>'+
          '<div class="actions">'+act('next',ended(s)?'View report':'Back to desk')+'</div>',true)
      }
      if(practice){
        records[id+arcadeLevel]=Math.max(rating,records[id+arcadeLevel]||0)
        save()
        sound(rating?'win':'bad')
        return show('practiceResult','<div class="label">'+(playtest?'Free flight':'Arcade')+' · '+task.name+'</div>'+stars(rating)+
          '<h2 id="heading">'+['Try again','Cleared','Nice work!','Perfect!'][rating]+'</h2><p>'+summary+'</p>'+
          '<div class="actions">'+act('replay','Play again')+(playtest?'':act('arcade','Arcade','secondary'))+act('next',ended(s)?'Release report':'Desk','secondary')+'</div>',true)
      }
      const before=s.energy
      const change=settle(s,id,rating)
      const record=history[id]??=[0,0,0,0]
      record[rating]++
      sound(rating?'win':'bad')
      render()
      show('result','<div class="label">'+tasks.find(t=>t.id===id).name+'</div>'+stars(rating)+
        '<h2 id="heading">'+(!rating&&ended(s)?'Time’s up':['Try again','Mission cleared','Nice work!','Perfect!'][rating])+'</h2>'+
        '<p>'+summary+'</p><div class="rates">'+rates({...change,energy:s.energy-before},true)+'</div>'+
        (change.debt?'<small>One star left technical debt. Allow 20 more minutes for release or pay it down at your desk.</small>':'')+
        (rating?'':'<small>'+tasks.find(t=>t.id===id).lesson+'</small>')+
        '<div class="actions">'+(!rating&&!ended(s)?act('retry','Retry')+act('next','Back to desk','secondary'):act('next',ended(s)?'View report':'Continue '+icon('arrow')))+'</div>',true)
    }
  })
  focusField()
}
function stop(){
  session?.abort()
  session=null
  arena.replaceChildren()
  game.hidden=true
  $('#desk').inert=false
  $('#energy').disabled=false
  $('#arcade').disabled=false
  setMode('desk')
}
function dilemma(coach=false){
  const e=s.pending
  const analysis=coach?forecast(s,history):null
  const pick=coach?Number(analysis[1].chance>analysis[0].chance||analysis[1].chance===analysis[0].chance&&analysis[1].points>analysis[0].points):0
  show('decision',heading(time(s.elapsed)+' · '+s.energy+' energy · '+s.debt+' debt',e.title,null)+
    '<p>'+e.story+'</p>'+e.options.map((o,i)=>act('decide-'+i,'<b>'+o.text+'</b><span>'+rates(o)+'</span>'+
     (coach?'<strong>'+(i===pick?'Byte’s pick · ':'')+analysis[i].chance+'% on time · Median '+time(analysis[i].eta)+'</strong>':''),'choice')).join('')+
    '<small>Each debt adds 20 min at deploy. Starting a mission below 20 energy adds 20 min.</small>'+
    (coach?'<small>Byte simulates 384 shifts per choice from your mission results and starter estimates. It assumes 20 min per future decision, no breaks or gigs and the default order. Ties favor higher on-time XP.</small>':
    '<div class="actions">'+act('coach',icon('review')+' Ask Byte to forecast','secondary')+'</div>'))
}
function celebrate(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  for(let i=0;i<65;i++){
    const bit=document.createElement('i')
    bit.className='fetti'
    bit.style.background=['#68ffcb','#ffa3c2','#ffcd49','#b5aaff','#91eaf9'][i%5]
    bit.style.left=(Math.random()*100)+'vw'
    bit.style.top='-20px'
    modal.append(bit)
    const drift=160*(Math.random()-.5)
    bit.animate([{transform:'translate(0,0)'},{transform:'translate('+drift+'px,105vh) rotate(640deg)',opacity:0.5}],{
      duration:1150+Math.random()*1300,delay:Math.random()*360
    }).finished.then(()=>bit.remove(),()=>bit.remove())
  }
}
function timeline(){
  let minutes=0
  return '<details><summary>Where did the day go?</summary>'+s.log.map(entry=>{
    minutes+=entry.minutes
    const action=entry.id?tasks.find(t=>t.id===entry.id).name+(entry.stars?'':' · retry'):entry.text
    return '<div class="book"><span>'+time(minutes)+' · '+action+'</span><b>'+entry.minutes+' min</b></div>'
  }).join('')+'</details>'
}
function report(){
  const win=shipped(s)
  if(win)best=Math.max(best,score(s))
  save()
  sound(win?'ship':'bad')
  const lost=s.log.filter(x=>x.stars===0).length*20
  const detail=win?'Sky Courier is live! You shipped with '+(deadline-s.elapsed)+' min left. Time and energy earned you '+bonus(s)+' bonus XP.':
    'The release missed 6 PM. '+(lost?'Retries cost '+lost+' minutes. Try relaxed pace for more breathing room.':s.debt?'Your release carried '+s.debt*20+' min of debt. Try clearing debt before you deploy.':'Try a shorter meeting or protect energy for the final push.')
  show('report','<div class="badge">'+icon(win?'deploy':'clock')+'</div><div class="label">Day '+pad(s.day)+' · '+time(s.elapsed)+'</div>'+
    '<h2 id="heading">'+(win?'Release shipped!':'Deadline missed')+'</h2><p>'+detail+'</p>'+
    '<div class="stats"><span><b>'+count(s)+'/6</b>MISSIONS</span><span><b>'+Object.values(s.done).reduce((a,b)=>a+b,0)+'/18</b>STARS</span><span><b>'+score(s)+'</b>XP</span></div>'+
    (win?act('drone',icon('courier')+' Play Sky Courier','primary launch-game'):'')+
    '<p>Best release · '+best+' XP</p>'+timeline()+
    (win?'<small>'+(s.day<3?'Next release day brings harder puzzles and faster alerts.':'Keep playing new shifts at maximum difficulty.')+'</small>':'')+
    '<div class="actions">'+(win?act('new','Next day '+icon('arrow')):'')+act('again','Replay day',win?'secondary':'primary')+'</div>'+
    '<div class="actions">'+(win?'':act('pace','Pace · '+(relaxed?'Relaxed':'Standard'),'secondary'))+
    act('card','Save scorecard','secondary')+'</div>',true)
  if(win)celebrate()
}
function begin(day,freshSeed){
  s=shift(freshSeed,day)
  tasks=roster(s)
  selected=tasks[0].id
  advance()
}
function leaveFreePlay(toArcade){
  practice=null
  playtest=false
  if(toArcade&&!ended(s))return arcade()
  return advance()
}
function action(id){
  if(session&&!['sound','menu','close','help','music','pace','exit'].includes(id))return
  if(id==='sound'){
    muted=!muted
    audio()
    if(!muted)sound('tap')
    save()
    if(view==='pause')pause()
    return
  }
  sound(id==='play'?'open':'tap')
  if(id.startsWith('gig-')){
    const job=id.slice(4)
    if(view!=='gigs'||s.gig||ended(s)||s.pending||!Object.hasOwn(gigs,job))return
    gig=job
    close()
    return play(gig)
  }
  if(id.startsWith('practice-')){
    practice=id.slice(9)
    close()
    return play(practice)
  }
  if(id.startsWith('choose-')){
    selected=id.slice(7)
    return advance()
  }
  if(id.startsWith('decide-')){
    decide(s,Number(id.slice(-1)))
    return advance()
  }
  if(id.startsWith('use-')){
    const key=id.slice(4),before=s.energy
    if(rest(s,key)){
      if(key==='cat')pet()
      if(key==='coffee')drink()
      sound(key==='refactor'?'good':key)
      notify(key==='refactor'?'One debt cleared!':'+'+(s.energy-before)+' energy')
    }
    return advance()
  }
  switch(id){
    case 'menu':return pause()
    case 'close':return close()
    case 'help':return help()
    case 'board':return board()
    case 'play':return play()
    case 'gigs':return sideJobs()
    case 'water':water();sound('good');return notify('Watered! A little greener already.')
    case 'radio':
      music=muted||!music
      muted=false
      audio()
      save()
      return notify(music?'Music on':'Music off')
    case 'drone':
      playtest=true
      practice='courier'
      close()
      return play(practice)
    case 'arcade':return leaveFreePlay(true)
    case 'level':arcadeLevel=arcadeLevel%3+1;return arcade()
    case 'replay':close();return play(practice)
    case 'cat':
      if(s.energy===100||s.used.includes('cat')){
        pet()
        sound('cat')
        return notify('Pixel purrs. No time spent.')
      }
      return breaks(id)
    case 'coffee':case 'break':return breaks(id)
    case 'coach':return dilemma(true)
    case 'retry':close();return play()
    case 'next':return leaveFreePlay(false)
    case 'pace':relaxed=!relaxed;save();return view==='report'?report():pause()
    case 'music':music=!music;audio();save();return pause()
    case 'exit':
      stop()
      close()
      if(gig){gig=null;return sideJobs()}
      return leaveFreePlay(practice&&!playtest)
    case 'card':return saveCard(s).catch(()=>{modal.querySelector('[data-do="card"]').textContent='Download unavailable'})
    case 'new':return begin(s.day+1,seed())
    case 'again':return begin(s.day,s.seed)
    case 'reset':return show('reset',heading('Day '+pad(s.day),'Restart this day?','menu')+
      '<p>You’ll lose today’s progress. Your best score and Byte’s memory stay.</p><div class="actions">'+act('menu','Cancel','secondary')+act('again','Restart')+'</div>')
  }
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-do]')
  if(button&&!button.disabled)action(button.dataset.do)
})
function escape(){
  if(!view)return pause()
  if(['pause','board','break','arcade','gigs'].includes(view))return close()
  if(view==='reset')return pause()
  if(view==='help')return action(modal.querySelector('.square').dataset.do)
  if(view==='practiceResult')return leaveFreePlay(!playtest)
  if(view==='result')return advance()
}
modal.addEventListener('cancel',e=>e.preventDefault())
document.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  const key=e.key.toLowerCase()
  if(key==='m')action('sound')
  if(key==='escape'||key==='p'){e.preventDefault();escape()}
  if(!modal.open&&!session&&key==='enter'&&!e.target.closest('button')){e.preventDefault();action('play')}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&session&&!view)pause()})
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
audio()
advance()
