import {alley} from './alley.mjs'
import {crimes,openCase,carefulProbe,halfway,format} from './files.mjs'
const $=s=>document.querySelector(s)
const chase=alley($('#alley')),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const prelude=[
 'I was asleep on the radiator at midnight. Start with build #008. It cuts the list in half.',
 'My badge again. Twice is a pattern. Let’s follow the trail.',
 'The chief wants my badge by dawn. I’d rather keep it. And my radiator.',
 'Last case. If we find the first bad build, we can open the scheduler log.'
]
const evidence=[
 'The release receipt has my badge number. The timestamp reads exactly midnight.',
 'Different service. Same badge. Same second. Nobody types that fast. Not even a cat.',
 'A scrap of paper in my own paw-writing. “Temporary shortcut. Remove after demo.”',
 'One midnight job, four releases, zero tests. The job is using my old account.'
]
let audio,rainGen
function rain(){
 if(!sound||rainGen)return
 try{
  audio??=new AudioContext()
  audio.resume().catch(()=>{})
  const noise=audio.createBuffer(1,2*audio.sampleRate,audio.sampleRate)
  const data=noise.getChannelData(0);let prev=0
  for(let i=0;i<data.length;i++){prev=.89*prev+.08*(Math.random()-.5);data[i]=prev}
  const gain=audio.createGain();gain.gain.value=.097
  rainGen=audio.createBufferSource();rainGen.buffer=noise;rainGen.loop=true
  rainGen.connect(gain);gain.connect(audio.destination);rainGen.start()
 }catch{}
}
function quiet(){rainGen?.stop();rainGen=null}
document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet();else if(round>=0)rain()})
function say(text){
 $('#line').textContent=text
 if(!reduced)$('#line').animate([{opacity:0,transform:'translateX(5px)'},{opacity:1,transform:'none'}],{duration:260})
}
function updateChase(msg=''){
 chase(s,msg)
 const el=$('#chain');el.classList.toggle('won',!!s.earned)
 el.innerHTML=s.earned?'✓ Extra test earned':'Split streak '+[1,2,3].map(n=>'<i class="'+(s.chain>=n?'lit':'')+'"></i>').join('')
}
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
$('#sound').onclick=()=>{sound=!sound;if(!sound)quiet();else if(round>=0)rain();$('#sound').textContent=sound?'Sound on':'Sound off';fx('click')}
function score(){$('#pts').textContent=points+' pts  /  Best '+record}
function newGame(){
 $('.title').hidden=true;$('#desk').hidden=false
 round=0;points=0;history=[];rain()
 deck=[crimes[0],...shuffle(crimes.slice(1)).slice(0,3)]
 open()
}
$('#begin').onclick=newGame
$('#restart').onclick=()=>{if(confirm('Start over and reset this investigation?'))newGame()}
function open(){
 s=openCase(round);crime=deck[round];attempts=0;consulted=0
 $('#file').hidden=true;$('#search').hidden=false
 $('#clue').className=''
 say(prelude[round]);updateChase()
 $('#num').textContent='Case 0'+(round+1)+' / 04 • '+s.size+' commits'
 $('h2').textContent=crime.title;$('#story').textContent=crime.story
 $('#clue').textContent=crime.test+'  →  Expected '+crime.good+'  /  Saw '+crime.bad
 $('#tip').textContent='Test the middle three times in a row without hints to earn an extra test.'
 fx('open');render();score();window.scrollTo(0,0)
}
const input=$('#buildInput')
function dial(n){
 input.value=n
 $('#prev').disabled=Number(input.value)===Number(input.min)
 $('#next').disabled=Number(input.value)===Number(input.max)
 $('#checkBuild').textContent='Run test on '+format(input.value)
 $('#checkBuild').classList.toggle('suggest',input.value===input.dataset.suggested)
}
input.oninput=()=>dial(input.value)
$('#prev').onclick=()=>dial(+input.value-1)
$('#next').onclick=()=>dial(+input.value+1)
$('#checkBuild').onclick=()=>check(+input.value)
function render(){
 $('#budget').textContent=s.left+(s.left===1?' test left':' tests left')
 $('#budget').classList.toggle('danger',s.left<=1)
 $('#low').textContent='✓ '+format(s.low)+' good'
 $('#high').textContent=format(s.high)+' bad ×'
 $('#suspects').textContent=(s.high-s.low)+' suspects'
 $('#ruler').innerHTML=Array.from({length:s.size},(_,i)=>'<span class="'+(i<s.low?'passed':i>=s.high-1?'failed':'')+'"></span>').join('')
 const grid=$('#grid')
 const trim=s.size>16&&s.tests.length>0
 const first=trim?s.low+1:1,end=trim?s.high:s.size
 const count=end-first+1
 grid.hidden=count>32
 $('#subtitle').textContent=grid.hidden?'Choose a build, then run the test. Every later version of a bad build also fails.':'Tap a build to test it. All builds after the first failure also fail.'
 $('#dial').hidden=!grid.hidden
 delete input.dataset.suggested
 $('#checkBuild').classList.remove('suggest')
 if(grid.hidden){
   input.min=s.low+1;input.max=s.high-1
   $('#leftBuild').textContent=format(input.min);$('#rightBuild').textContent=format(input.max)
   dial(input.min)
 }
 grid.className=count>16?'dense':''
 grid.replaceChildren()
 if(grid.hidden)return
 for(let i=first;i<=end;i++){
  const b=document.createElement('button');b.textContent=format(i)
  b.dataset.number=i
  b.disabled=i<=s.low||i>=s.high
  if(i===s.low)b.className='passed'
  if(i===s.high)b.className='failed'
  b.setAttribute('aria-label','Build '+i+(i===s.low?' known good':i===s.high?' known bad':''))
  b.onclick=()=>check(i)
  if(!reduced&&s.tests.length)b.classList.add('joined')
  grid.append(b)
 }
}
$('#hint').onclick=()=>{
 if($('#grid .suggest')||input.dataset.suggested)return;consulted++
 const n=halfway(s)
 let button=$('#grid [data-number="'+n+'"]')
 if($('#grid').hidden){
  button=$('#checkBuild');input.dataset.suggested=n;dial(n)
 }else button.classList.add('suggest')
 button.scrollIntoView({block:'nearest'})
 say('My whiskers say '+format(n)+'. The middle leaves the smallest worst-case search.')
 $('#tip').textContent='Try '+format(n)+'. Either answer leaves at most '+Math.ceil((s.high-s.low)/2)+' suspects. Each hint costs 15 points.'
 fx('click')
}
function show(html){
 $('#search').hidden=true
 const el=$('#file');el.innerHTML=html;el.hidden=false
 window.scrollTo(0,0)
}
function check(n){
 const result=carefulProbe(s,n,!!$('#grid .suggest')||!!input.dataset.suggested)
 if(!result)return
 const {bad,extra,precise,eliminated}=result
 updateChase(extra?'+1 TEST':s.high-s.low===1?'CAUGHT!':'−'+eliminated+' suspects')
 say(extra?'Three clean splits! I found us another test.':precise?'Nice split. Just '+(s.high-s.low)+' left. Follow the trail.':bad?'The bug showed up. Keep this build and look back.':'Clean. Every earlier build has an alibi.')
 $('#clue').className=bad?'fail':'pass'
 fx(bad?'glitch':'click')
 $('#clue').textContent=format(n)+' → '+crime.test+' = '+(bad?crime.bad+'  /  FAIL':crime.good+'  /  PASS')
 if(s.high-s.low===1)return identify()
 if(!s.left){
  say('I lost the scent. New trail, same case. Cut the list in half this time.')
  show('<h3 class="red">Trail gone cold</h3><p>'+ (s.high-s.low)+' suspects remain. Each test can cut the search in half. Start at '+format(s.size/2)+' and keep choosing the middle of the remaining range.</p><button class="primary">Retry the case →</button>')
  $('#file button').onclick=open
  return
 }
 $('#tip').textContent=bad?'The bug is here or earlier. Check a build between the two markers.':'This build passes. Every older version is off the hook.'
 render()
 if(!reduced)$('#clue').animate([{opacity:.22},{opacity:1}],{duration:240})
 if($('#clue').getBoundingClientRect().bottom>innerHeight)$('#clue').scrollIntoView({block:'nearest'})
 else if($('.chase').getBoundingClientRect().top<0)$('.chase').scrollIntoView({block:'nearest'})
}
function identify(){
 say('Gotcha! Read the failed test. Which edit could make it happen?')
 show('<h3 class="green">Cornered '+format(s.high)+'</h3><p>'+format(s.low)+' passed. The very next build failed. Which change explains the evidence?</p><div id="trace"><code></code></div><div id="edits"></div><p id="response" role="status"></p>')
 $('#file code').textContent=crime.test+' = '+crime.bad+'  /  expected '+crime.good
 for(const text of shuffle(crime.edits)){
  const b=document.createElement('button');b.className='diff'
  const code=document.createElement('code');code.textContent='+ '+text;b.append(code)
  b.onclick=()=>{
   if(text!==crime.edits[0]){
    b.disabled=true;b.style.opacity=.48;attempts++;fx('error');say('Red herring. Delicious, but unrelated.')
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
 say(['A receipt in the glove box. That’s my badge!','Two releases in one second? I smell automation.','I know that handwriting. Oh, whiskers.','I remember the demo. I left something running.'][round])
 show('<h3 class="closed">Case closed · +'+gain+' pts</h3><p class="evidence"><b>Clue 0'+(round+1)+'</b>'+evidence[round]+'</p><p><strong>'+format(s.secret)+' broke production.</strong> '+crime.why+'</p><p>You narrowed '+s.size+' builds to one in '+s.tests.length+' tests. That’s the search behind <code>git bisect</code>.</p><p id="path"></p><button class="primary">'+(round<3?'Next investigation →':'Read final report →')+'</button>')
 $('#path').textContent=s.tests.map(t=>format(t.n)+(t.bad?' ×':' ✓')).join(' → ')
 $('#file button').onclick=()=>{
  if(++round<4)return open()
  reveal()
 }
}
function reveal(){
 say('One name on the paperwork. Four releases at exactly midnight. Who pushed the code?')
 show('<h3>Who used my badge?</h3><p class="conclusion"><b>00:00:00 · nightly_release</b><span>4 jobs / run_tests = false</span></p><p>The chief is waiting. Use the scheduler log to explain the four outages.</p><button class="choice">A thief typing four commands at once</button><button class="primary choice">Marlow’s forgotten release job</button><p id="response" role="status"></p>')
 $('#file .choice').onclick=e=>{
  e.currentTarget.disabled=true;fx('error')
  say('Even a cat with nine lives only has two front paws.')
  $('#response').textContent='Look at the job name in the log. It runs automatically every night.'
 }
 $('#file .primary').onclick=()=>{
  say('I wrote that shortcut. Time to put the tests back. Then I’m taking a nap.')
  fx('confirmation')
  show('<h3 class="closed">Four cases solved · '+points+' pts</h3><p class="evidence"><b>05:59 · Dawn</b>Marlow disables the forgotten midnight job and restores the test gate. His badge stays. The shortcut goes.</p><p>240 possible commits. Just '+history.reduce((a,b)=>a+b,0)+' tests in the four solved searches.</p><p>To track a regression in your own repo, start <code>git bisect</code> with a known good and a known bad revision. Test each suggested build and mark it good or bad until Git finds the first failure.</p><button class="primary">Play again →</button>')
  $('#file button').onclick=newGame
 }
}
