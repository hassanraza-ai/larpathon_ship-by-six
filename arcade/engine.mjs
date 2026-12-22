export const missions=[
 {name:'The big bluff',label:'Biggest',goal:5,time:6,delay:2.65,rule:'Find the bigger number.',code:'Math.max(a, b)',brief:'My max function always picks the biggest number. Always!',lesson:'Starting a maximum at zero fails on all-negative lists. Start with a real entry instead.'},
 {name:'Cooked books',label:'Add',goal:6,time:5.6,delay:2.18,rule:'Check the sum.',code:'a + b',brief:'Those missing numbers? Probably rounding errors.',lesson:'Check one-item sums and the last item. An off-by-one loop can leave it out entirely.'},
 {name:'Mirror glitch',label:'Reverse',goal:7,time:5.4,delay:2,rule:'Read the word backwards.',code:"[...word].reverse().join('')",brief:'Backwards is my first language. Trust me.',lesson:'A palindrome looks the same in both directions. Include a word like CAT to test a reverse function.'},
 {name:'The last appeal',label:'Remix',goal:8,time:5.5,delay:1.88,rule:'Read the rule on each bot.',code:'max • add • reverse',brief:'I studied every mistake you made. This time, I win!',lesson:'Try the code trials to prove bugs with your own inputs. One failing test can overturn a confident claim.'}
]
const words='CAT BAT SUN MAP KEY BUG FOX CUP RED DOG ICE JAM LOG HIT INK RUN WEB BOT TOP SEA RAM OWL SKY NET ZAP'.split(' ')
export const sample=a=>a[Math.floor(Math.random()*a.length)]
export function task(type,lie,hard=false){
 let a,b,question,answer,falseAnswer
 if(type===0){
   a=1+Math.floor(Math.random()*9)
   b=(a+Math.floor(Math.random()*8))%9+1
   if(hard){a=-a;b=-b}
   question=a+', '+b;answer=Math.max(a,b);falseAnswer=hard&&Math.random()<.5?0:Math.min(a,b)
 }else if(type===1){
   a=Math.floor(Math.random()*(hard?10:6))+1;b=Math.floor(Math.random()*7)+1
   question=a+' + '+b;answer=a+b;falseAnswer=answer-sample([1,b,-1])
 }else{
   let word=sample(words)
   if(hard)word=sample(['CODE','PUSH','SAVE','TEST','FILE','LOOP','BYTE','MINT','READ','SHIP'])
   question=word
   answer=[...word].reverse().join('')
   falseAnswer=sample([word,answer[1]+answer[0]+answer.slice(2)])
 }
 return {type,question,answer,lie,output:lie?falseAnswer:answer}
}
// Thompson sampling. Favor operations the player missed, but keep all types in play.
export function attack(history){
 const gamma=(n)=>Array.from({length:n+1},()=>-Math.log(1-Math.random())).reduce((a,b)=>a+b,0)
 const values=history.map(({miss,hit})=>{const a=gamma(miss);return a/(a+gamma(hit))})
 return values.indexOf(Math.max(...values))
}
export function newRun(level=0){
 return {level,lives:4,combo:0,score:0,charge:0,history:missions.slice(0,3).map(()=>({hit:0,miss:0})),hits:0,loss:0,streak:0}
}
export function judge(s,bot,hammer){
 const ok=bot.lie===hammer
 s.history[bot.type][ok?'hit':'miss']++
 if(!ok){
   s.loss++;s.lives--;s.combo=0
   return -1
 }
 if(!hammer){s.score+=15;return 15}
 s.combo++;s.streak=Math.max(s.streak,s.combo)
 const points=100+Math.min(s.combo-1,5)*25+(bot.p>=.78?75:0)
 s.score+=points;s.charge=Math.min(3,s.charge+1);s.hits++
 return points
}
