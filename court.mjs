import {cases,drawCase,shuffle,domains,execute,valid} from './cases.mjs'
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const pretty=x=>JSON.stringify(x).replaceAll(', ', ',')
const pad=n=>String(n).padStart(2,'0')
let c,choices,selected,custom,rounds,score,lives,streak,used,clean,profile,helped,resolved,busy=false,best=0,sound=true
const modal=$('dialog'),witness=$('#robot')
const extra=new Image()
extra.src='assets/shock.webp'
try{best=Number(localStorage.getItem('court.best'))||0;sound=localStorage.getItem('court.mute')!=='yes'}catch{}
const sounds=Object.fromEntries(['open','glitch','error','confirmation','click'].map(k=>[k,new Audio('assets/'+k+'.mp3')]))
function play(k){
  if(!sound)return
  const a=sounds[k];a.currentTime=0;a.volume=k==='click'?.28:.54;a.play().catch(()=>{})
}
function volume(){
  $('#volume').innerHTML=icon(sound?'sound':'muted')
  $('#volume').setAttribute('aria-pressed',sound)
}
$('#volume').onclick=()=>{
  sound=!sound;volume();play('click')
  try{localStorage.setItem('court.mute',sound?'no':'yes')}catch{}
}
volume()
function syntax(fn){
  const re=/"[^"]*"|\b(function|let|return|const|for|if|of|while|new|true|false|null|else)\b|\b\w+(?=\()|\b\d+\b/g
  return fn.toString().split('\n').map((line,i)=>{
    let out='',at=0
    for(const m of line.matchAll(re)){
      out+=safe(line.slice(at,m.index))
      const kind=m[1]?'kw':m[0][0]==='"'?'str':/^\d/.test(m[0])?'num':'fn'
      out+='<span class="'+kind+'">'+safe(m[0])+'</span>';at=m.index+m[0].length
    }
    return '<div data-n="'+(i+1)+'">'+out+safe(line.slice(at))+'</div>'
  }).join('')
}
function dialog(title,text,buttons,locked=false){
  $('#close').hidden=locked
  $('#heading').textContent=title;$('#copy').innerHTML=text
  $('#buttons').replaceChildren()
  buttons.forEach(([caption,action],i)=>{
    const btn=document.createElement('button')
    btn.textContent=caption;if(!i)btn.className='primary'
    btn.onclick=()=>{modal.close();play('click');action?.()}
    $('#buttons').append(btn)
  })
  modal.showModal();$('#buttons button').focus({preventScroll:true})
}
modal.oncancel=e=>{if($('#close').hidden)e.preventDefault()}
$('#close').onclick=()=>modal.close()
$('#help').onclick=()=>dialog('How to play',
  '<p>Model 404 is defending its JavaScript. Your job is to catch an incorrect answer before the code ships.</p>'+
  '<p><b>1.</b> Read the rule, then choose an input that makes the code fail. You can enter your own JSON, too.</p>'+
  '<p><b>2.</b> Press <b>Objection!</b> to run the test. If the code is correct for every allowed input, choose <b>No bug</b>.</p>'+
  '<p><b>3.</b> Survive 7 cases with 3 lives. Earn 100 points per win, up to 100 in streak bonuses and 50 for original evidence. A hint costs 40 potential points.</p>'+
  '<p><b>Shortcuts</b> · 1–3 select · Enter objects · N clears the code · H hints</p><p>Personal best · '+best+' points</p>',
  [['Back to court'],['Restart trial',restart]])
$('#hint').onclick=()=>{
  if(resolved)return
  helped=true
  dialog('Cross-examination','<p>'+safe(c.hint)+'</p><p>−40 from this case if you win.</p>',[['Back to evidence']])
}
function hud(){
  $('#caseNo').textContent='CASE '+pad(used.length)+' / 07'
  $('#track').innerHTML=Array.from({length:7},(_,i)=>'<i class="'+(rounds[i]?(rounds[i].win?'won':'lost'):i===rounds.length?'live':'')+'"></i>').join('')
  $('#lives').innerHTML=[1,2,3].map(i=>'<span class="'+(i>lives?'off':'')+'">'+icon('heart')+'</span>').join('')
  $('#lives').setAttribute('aria-label',lives+' lives left')
  $('#score').innerHTML=String(score).padStart(4,'0')+' <small>PTS</small>'
}
function pick(i){
  if(resolved||busy)return
  selected=i;play('click')
  $$('#choices button').forEach((b,j)=>{
    b.classList.toggle('picked',j===i);b.setAttribute('aria-pressed',j===i)
  })
}
function mode(on){
  custom=on
  $('#entry').hidden=!on;$('#choices').hidden=on
  $('#custom').innerHTML=on?'Show exhibits':icon('pen')+'Custom input'
  if(on){
    $('#format').textContent=domains[c.domain]
    $('#format').className=''
    $('#input').placeholder='e.g. '+pretty(choices[0])
    $('#input').focus()
  }
}
$('#custom').onclick=()=>mode(!custom)
function next(){
  helped=resolved=busy=false;selected=-1
  c=drawCase(used,profile,clean);used.push(c.id)
  choices=shuffle(c.exhibits)
  hud();witness.src='assets/witness.webp'
  witness.alt='A smug robot attorney pointing across a courtroom.'
  $('.scene').classList.remove('shock')
  $('#claim').textContent=c.claim
  $('#number').textContent='Case '+pad(used.length)+'  /  '+c.topic
  $('#hint').hidden=false
  $('#title').textContent=c.title;$('#rule').textContent=c.rule
  $('#codebox').innerHTML=syntax(c.fn);$('#codebox').scrollLeft=0
  $('#ruling').hidden=true;$('#play').hidden=false
  $('#input').value='';mode(false)
  $('#choices').replaceChildren()
  choices.forEach((x,i)=>{
    const btn=document.createElement('button')
    btn.innerHTML='<span>'+(i+1)+'</span>'+safe(pretty(x))
    btn.setAttribute('aria-pressed','false')
    btn.onclick=()=>pick(i)
    $('#choices').append(btn)
  })
  if(used.length>1){
    play('open')
    $('#file').classList.remove('flip');void $('#file').offsetWidth;$('#file').classList.add('flip')
    window.scrollTo(0,0)
  }
}
function restart(){
  profile={};used=[];rounds=[];lives=3;score=streak=0
  clean=shuffle([1,2,3,4,5,6]).slice(0,1+Math.floor(Math.random()*2))
  next()
}
function stamp(msg,ok){
  const panel=$('#impact');panel.hidden=false;panel.innerHTML='<strong>'+msg+'</strong>'
  if(ok)for(let i=0;i<32;i++){
    const piece=document.createElement('i'),a=Math.random()*6.283,r=15+Math.random()*46
    piece.style.cssText='--x:'+r*Math.cos(a)+'vw;--y:'+r*Math.sin(a)+'vh;--c:'+['#ffed47','#ff4238','#fff5e2'][i%3]
    panel.append(piece)
  }
  play(ok?'confirmation':'error')
  busy=true
  setTimeout(()=>{panel.hidden=true;busy=false},matchMedia('(prefers-reduced-motion: reduce)').matches?70:760)
}
function decide(accept){
  if(busy||resolved||modal.open)return
  let x
  if(!accept){
    if(custom){
      try{x=JSON.parse($('#input').value)}catch{}
      if(!valid(c,x)){
        $('#format').textContent='Use JSON · '+domains[c.domain];$('#format').className='err';$('#input').focus();play('glitch');return
      }
    }else{
      if(selected<0){
        $('#claim').textContent='Where’s your proof? Pick an input first!'
        $('#choices').animate([{translate:'0'},{translate:'-6px'},{translate:'6px'},{translate:'0'}],{duration:240})
        $('#choices button').focus();play('glitch');return
      }
      x=choices[selected]
    }
  }
  const winning=choices.find(y=>execute(c,y).broken)
  const win=accept?c.sound:execute(c,x).broken
  const original=!accept&&custom&&!choices.some(y=>pretty(x)===pretty(y))
  const points=win?100+Math.min(100,streak*25)+(original?50:0)-(helped?40:0):0
  score+=points;streak=win?streak+1:0;if(!win)lives--
  resolved=true
  const history=profile[c.topic]??={miss:0,hit:0};history[win?'hit':'miss']++
  rounds.push({win,title:c.title,points,topic:c.topic})
  hud()
  $('#hint').hidden=true
  if(win&&!accept){
    $('.scene').classList.add('shock')
    witness.src=extra.src;witness.alt='The robot attorney clutches its head in disbelief.'
  }
  $('#claim').textContent=win?(accept?'Finally, some respect for flawless code!':shuffle(['Impossible! My tests were all green!','That input was NOT in the demo!','I demand a firmware update!','Nobody said you could try THAT.'])[0]):(accept?'You approved it? Better check that again.':'My code passes that test, counselor!')
  $('#play').hidden=true
  const done=!lives||used.length===7
  // Each reviewed implementation has a single line to inspect after the verdict.
  const lines=[2,3,2,2,2,2,0,0,2,2,2,2,2,0,2,0,3,2,3,2,0,4,2,0]
  if(!c.sound)$('#codebox').children[lines[c.id]-1].classList.add('fault')
  const shown=c.sound?(accept?null:x):win?x:winning
  let proof=''
  if(shown!==null){
    const r=execute(c,shown)
    proof='<div class="proof"><span><b>'+(win||c.sound?'Input':'Proof')+'</b> '+safe(pretty(shown))+'</span><span><b>Expected</b> '+safe(r.expected)+'</span><span><b>Actual</b> '+safe(r.actual)+'</span></div>'
  }
  let reason=''
  if(!win&&!accept&&!c.sound)reason='Your input returned '+execute(c,x).actual+' as expected. '
  const verdict=win?(accept?'Cleared!':'Sustained!'):accept?'Bug missed!':'Overruled!'
  $('#ruling').innerHTML='<h3 class="'+(win?'good':'bad')+'">'+verdict+' <small>'+(win?'+'+points+' PTS'+(streak>1?' · '+streak+' IN A ROW':''):'−1 LIFE')+'</small></h3>'+proof+
    '<p>'+safe(reason+c.lesson)+'</p><button class="primary" id="next">'+(done?'See results':'Next case')+' '+icon('right')+'</button>'
  $('#ruling').hidden=false
  $('#next').onclick=()=>{if(!busy)done?finish():next()}
  stamp(win?(accept?'Cleared!':'Objection!'):'Overruled!',win)
  if($('#next').getBoundingClientRect().bottom>innerHeight)$('#next').scrollIntoView({block:'nearest'})
}
function finish(){
  const won=rounds.filter(x=>x.win).length,record=score>best
  best=Math.max(score,best)
  try{localStorage.setItem('court.best',best)}catch{}
  const mistakes=rounds.filter(r=>!r.win).map(r=>r.topic)
  
  function risk(k){
    const {miss,hit}=profile[k]
    return (1+miss)/(2+miss+hit)
  }
  const readout='<details><summary>How Model 404 adapted</summary><p>Each topic starts at 50% estimated risk of a miss. The opponent samples these estimates to favor weak spots while still exploring. Estimates reset each trial.</p>'+
    ['Numbers','Text','Order','Boundaries'].map(t=>'<div class="row"><b>'+t+'</b><span>'+(profile[t]?Math.round(100*risk(t))+'% · '+profile[t].miss+' missed':'Unseen')+'</span></div>').join('')+'</details>'
  const summary=won+' of '+used.length+' cases won · '+score+' pts'
  dialog(lives?(won===7?'Perfect trial!':'Case closed!'):'Out of lives',
  '<p><b>'+summary+'</b></p><p>'+ (record?'New personal best!':'Best · '+best+' points')+'</p>'+
  '<p>'+ (mistakes.length?'Your review list: '+[...new Set(mistakes)].join(', ')+'.':'You caught every bad claim and cleared the sound code.')+'</p>'+
  rounds.map((r,i)=>'<div class="row"><span>'+pad(i+1)+' · '+safe(r.title)+'</span><b class="'+(r.win?'good':'bad')+'">'+(r.win?'+'+r.points:'Miss')+'</b></div>').join('')+readout,
  [['New trial',restart]],true)
}
$('#object').onclick=()=>decide(false)
$('#accept').onclick=()=>decide(true)
window.addEventListener('keydown',e=>{
  if(modal.open||busy||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key==='Enter'){
    if(!resolved&&e.target.matches('#help,#custom,#hint,#volume,#accept'))return
    e.preventDefault()
    if(resolved)$('#next').click()
    else decide(false)
    return
  }
  if(resolved||e.target.matches('input'))return
  if('123'.includes(e.key)){mode(false);pick(Number(e.key)-1)}
  if(e.key.toLowerCase()==='n')decide(true)
  if(e.key.toLowerCase()==='h')$('#hint').click()
})
restart()
