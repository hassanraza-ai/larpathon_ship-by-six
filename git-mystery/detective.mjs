import {crimes,openCase,probe,halfway,format} from './files.mjs'
const $=s=>document.querySelector(s)
function shuffle(items){
 const a=items.slice()
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const sounds=Object.fromEntries(['click','confirmation','error','open','glitch'].map(k=>[k,new Audio('../assets/'+k+'.mp3')]))
let sound=true,round,deck,crime,s,points,consulted,attempts,record=0,history
try{record=Number(localStorage.getItem('noir.best'))||0}catch{}
function fx(name){
 if(!sound)return
 const a=sounds[name];a.volume=.43;a.currentTime=0;a.play().catch(()=>{})
}
$('#sound').onclick=()=>{sound=!sound;$('#sound').textContent=sound?'Sound on':'Sound off';fx('click')}
function score(){$('#pts').textContent=points+' pts  /  Best '+record}
function newGame(){
 $('.title').hidden=true;$('#desk').hidden=false
 round=0;points=0;history=[]
 deck=[crimes[0],...shuffle(crimes.slice(1)).slice(0,3)]
 open()
}
$('#begin').onclick=newGame
$('#restart').onclick=()=>{if(confirm('Start over and reset this investigation?'))newGame()}
function open(){
 s=openCase(round);crime=deck[round];attempts=0;consulted=0
 $('#file').hidden=true;$('#search').hidden=false
 $('#num').textContent='Case 0'+(round+1)+' / 04 • '+s.size+' commits'
 $('h2').textContent=crime.title;$('#story').textContent=crime.story
 $('#clue').textContent=crime.test+'  →  Expected '+crime.good+'  /  Saw '+crime.bad
 $('#tip').textContent=round===0?'Start around halfway. A good build clears its entire past. A bad build rules out everything later.':'Keep splitting the suspect list. The last known bad build can still be the culprit.'
 fx('open');render();score();window.scrollTo(0,0)
}
function render(){
 $('#budget').textContent=s.left+' tests left'
 $('#low').textContent='✓ '+format(s.low)+' good'
 $('#high').textContent=format(s.high)+' bad ×'
 $('#suspects').textContent=(s.high-s.low)+' suspects'
 $('#ruler').innerHTML=Array.from({length:s.size},(_,i)=>'<span class="'+(i<s.low?'passed':i>=s.high-1?'failed':'')+'"></span>').join('')
 const grid=$('#grid')
 grid.className=s.size>32?(s.size>64?'dense tight':'dense'):''
 grid.replaceChildren()
 for(let i=1;i<=s.size;i++){
  const b=document.createElement('button');b.textContent=format(i)
  b.disabled=i<=s.low||i>=s.high
  if(i===s.low)b.className='passed'
  if(i===s.high)b.className='failed'
  b.setAttribute('aria-label','Build '+i+(i===s.low?' known good':i===s.high?' known bad':''))
  b.onclick=()=>check(i)
  grid.append(b)
 }
}
$('#hint').onclick=()=>{
 if($('#grid .suggest'))return;consulted++
 const n=halfway(s)
 $('#grid').children[n-1].classList.add('suggest')
 $('#grid').children[n-1].scrollIntoView({block:'nearest'})
 $('#tip').textContent='Try '+format(n)+'. Either answer leaves at most '+Math.ceil((s.high-s.low)/2)+' suspects. Each hint costs 15 points.'
 fx('click')
}
function show(html){
 $('#search').hidden=true
 const el=$('#file');el.innerHTML=html;el.hidden=false
 window.scrollTo(0,0)
}
function check(n){
 const bad=probe(s,n)
 if(bad===null)return
 fx(bad?'glitch':'click')
 $('#clue').textContent=format(n)+' → '+crime.test+' = '+(bad?crime.bad+'  /  FAIL':crime.good+'  /  PASS')
 if(s.high-s.low===1)return identify()
 if(!s.left){
  show('<h3 class="red">Trail gone cold</h3><p>'+ (s.high-s.low)+' suspects remain. Each test can cut the search in half. Start at '+format(s.size/2)+' and keep choosing the middle of the remaining range.</p><button class="primary">Retry the case →</button>')
  $('#file button').onclick=open
  return
 }
 $('#tip').textContent=bad?'The bug is here or earlier. Check a build between the two markers.':'This build passes. Every older version is off the hook.'
 render()
 $('#clue').animate([{opacity:.22},{opacity:1}],{duration:240})
 if($('#clue').getBoundingClientRect().bottom>innerHeight)$('#clue').scrollIntoView({block:'nearest'})
}
function identify(){
 show('<h3 class="green">Cornered '+format(s.high)+'</h3><p>'+format(s.low)+' passed. The very next build failed. Which change explains the evidence?</p><div id="trace"><code></code></div><div id="edits"></div><p id="response" role="status"></p>')
 $('#file code').textContent=crime.test+' = '+crime.bad+'  /  expected '+crime.good
 for(const text of shuffle(crime.edits)){
  const b=document.createElement('button');b.className='diff'
  const code=document.createElement('code');code.textContent='+ '+text;b.append(code)
  b.onclick=()=>{
   if(text!==crime.edits[0]){
    b.disabled=true;b.style.opacity=.48;attempts++;fx('error')
    $('#response').textContent='A red herring. Look for the change that alters the test output. −40 points.'
   }else solved()
  }
  $('#edits').append(b)
 }
 fx('confirmation')
}
function solved(){
 const gain=200+20*s.left-consulted*15-attempts*40
 points+=gain;record=Math.max(record,points)
 try{localStorage.setItem('noir.best',record)}catch{}
 history.push(s.tests.length)
 score();fx('confirmation')
 show('<h3>Case closed · +'+gain+' pts</h3><p><strong>'+format(s.secret)+' broke production.</strong> '+crime.why+'</p><p>You narrowed '+s.size+' builds to one in '+s.tests.length+' tests. That’s the search behind <code>git bisect</code>.</p><p id="path"></p><button class="primary">'+(round<3?'Next investigation →':'Read final report →')+'</button>')
 $('#path').textContent=s.tests.map(t=>format(t.n)+(t.bad?' ×':' ✓')).join(' → ')
 $('#file button').onclick=()=>{
  if(++round<4)return open()
  show('<h3>Four cases solved · '+points+' pts</h3><p>240 possible commits. Just '+history.reduce((a,b)=>a+b,0)+' tests across the four solved runs. Another quiet night in production.</p><p>In your own repo, mark a known good and bad commit with <code>git bisect</code>. Git selects a revision to test. Keep marking good or bad until it isolates the regression.</p><button class="primary">Play again →</button>')
  $('#file button').onclick=newGame
 }
}

