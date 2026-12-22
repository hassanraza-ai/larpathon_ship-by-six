let enabled=true,ac,voice,beat=0,last=0
try{enabled=localStorage.getItem('court.mute')!=='yes'}catch{}
export const talking=()=>voice&&!voice.paused&&!voice.ended
export const audible=()=>enabled
export function unlock(){
 if(!enabled)return
 try{ac??=new AudioContext();ac.resume().catch(()=>{})}catch{}
}
export function mute(){
 enabled=!enabled
 if(enabled)unlock()
 else{voice?.pause();ac?.suspend()}
 try{localStorage.setItem('court.mute',enabled?'no':'yes')}catch{}
}
export function speak(key){
 if(!enabled||!key)return
 voice?.pause()
 voice=new Audio('assets/voice/'+key+'.mp3');voice.volume=.66
 voice.play().catch(()=>{})
}
export function note(f,end,d=.11,v=.08,type='triangle',offset=0){
 if(!enabled||!ac)return
 const a=ac.createOscillator(),b=ac.createGain(),t=ac.currentTime+offset
 a.connect(b);b.connect(ac.destination);a.type=type;a.frequency.setValueAtTime(f,t)
 a.frequency.exponentialRampToValueAtTime(end,t+d);b.gain.setValueAtTime(.0001,t)
 b.gain.exponentialRampToValueAtTime(v,t+.007);b.gain.exponentialRampToValueAtTime(.0001,t+d)
 a.start(t);a.stop(t+d+.01)
}
export function effect(ok,combo){
 note(230,50,.18,.29);note(650,85,.09,.06,'sawtooth')
 if(ok){
  const base=[523,660,784,880,1046,1320][Math.min(5,combo-1)]
  note(base,base,.23,.11,'sine',.04);note(base*1.5,base*1.5,.24,.065,'sine',.1)
 }else note(190,69,.47,.065,'square',.035)
}
export function music(level,cold){
 if(!enabled||!ac||ac.currentTime<last)return
 const tempo=cold?.25:level===3?.125:.16
 last=ac.currentTime+tempo
 const root=[98,116.54,130.8,87.3][Math.floor(beat/16)%4]
 const vol=talking()?.42:1
 if(beat%2===0){
  const n=root*[1,1,1.5,1,2,1.5,1.12,1.5][(beat/2)%8]
  note(n,n,.23,.06*vol)
 }
 if(beat%4===0)note(115,42,.15,.085*vol,'sine')
 if(beat%8===4)note(350,97,.095,.015*vol,'square')
 if(beat%8===3||beat%8===6)note(root*4,root*4,.13,.018*vol,'triangle')
 beat++
}
export function jingle(){[392,523,659,784,1046].forEach((n,i)=>note(n,n,.4,.12,'triangle',.09*i))}
export function hush(){voice?.pause()}
