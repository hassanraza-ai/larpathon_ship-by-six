// A shift is measured in work minutes. Reading, thinking, and pausing are free.
export const tasks = [
  ['focus', 'Ping Storm', 'Catch Sky Courier launch blockers. Let the noise pass.', 'Protect your focus by batching the chatter.'],
  ['scope', 'Scope Creep', 'Fit the essentials into your calendar. Cut what won’t fit.', 'Reserve the essentials before taking on extras.'],
  ['merge', 'Merge Panic', 'Four agents, four files. Keep their edits from colliding.', 'Give each agent a separate file to own.'],
  ['review', 'Trust Issues', 'Your AI says it works. Find the test that proves it wrong.', 'Try an edge case before trusting a confident answer.'],
  ['debug', 'Bug Hunt', 'Sky Courier broke. Track down the first bad commit.', 'Test halfway between a good and a bad build.'],
  ['deploy', 'Friday Deploy', 'Launch Sky Courier in all three regions. Roll back spikes.', 'Roll out in stages to limit the cost of a bad release.']
].map(([id,name,hook,lesson],index)=>({id,name,hook,lesson,index}))
export const catalog = [...tasks,
  {id:'tabs',index:0,name:'Tab Overload',hook:'Remember your working tabs. Close the distractions.',lesson:'Save your context before switching tasks.'},
  {id:'deps',index:1,name:'Dependency Hell',hook:'Turn the wires to power every package.',lesson:'Trace each dependency back to the source.'},
  {id:'build',name:'Build Runner',hook:'Jump broken tests and collect passing checks.',lesson:'Failing early saves time on every build.'},
  {id:'memory',name:'Memory Leak',hook:'Reclaim memory without closing live apps.',lesson:'Release resources when you’re done with them.'},
  {id:'traffic',name:'Traffic Spike',hook:'Balance player traffic across three servers.',lesson:'Spread the load and let hot servers cool.'},
  {id:'courier',name:'Sky Courier',hook:'Fly your drone through the city and deliver the mail.',lesson:'Hold to rise. Release to descend.'}
]
// Two rotating slots change the shift without changing the six-mission budget.
export function roster(s) {
  const pattern=s.rotation??0
  return [pattern===1||pattern===2?catalog[6]:tasks[0],pattern===1||pattern===3?catalog[7]:tasks[1],...tasks.slice(2)]
}
export const deadline = 540
export const pad = n => String(n).padStart(2,'0')
export function time(mins) {
  const h = 9 + Math.floor(mins / 60)
  return (h % 12 || 12) + ':' + pad(mins % 60) + (h < 12 ? ' AM' : ' PM')
}
export function shift(seed,day=1) {
  return {day,rotation:(day-1)%4,seed:seed>>>0,elapsed:0,energy:100,debt:0,streak:0,score:0,log:[],done:{},used:[],pending:null}
}
export const count = s => Object.keys(s.done).length
export const ended = s => count(s)===6 || s.elapsed >= deadline
export const shipped = s => count(s)===6 && s.elapsed<=deadline
export const ready = (s,id) => roster(s).some(t=>t.id===id) && !ended(s) && !s.pending && !s.done[id] && (id!=='deploy' || count(s)===5)
export const extra = (s,id) => (s.energy < 20 ? 20 : 0) + (id==='deploy' ? s.debt*20 : 0)
export const energyCost = id => id==='deploy'?20:16
export const bonus = s => shipped(s) ? (deadline-s.elapsed)*2 + s.energy : 0
export const score = s => s.score + bonus(s)
export const audit = (s,id,stars) => ({
  minutes:stars ? 60+(3-stars)*10+extra(s,id) : 20,
  energy:stars ? -energyCost(id) : -6,
  debt:stars===1 && id!=='deploy' ? 1 : 0,
  xp:stars*100 + (stars===3?Math.min(s.streak*25,100):0)
})
// Costs are explicit so the same model can drive previews, the planner, and settlement.
const option=(text,minutes,energy=0,debt=0,xp=0)=>({text,minutes,energy,debt,xp})
export const rests = {
  cat:option('Pet Pixel',15,24),
  coffee:option('Coffee break',10,16),
  refactor:option('Pay down debt',15,-6,-1,20)
}
// One optional job per shift. Failed attempts spend the slot as well as the time.
export const gigs={
  build:option('Build Runner',10,0,0,150),
  memory:option('Memory Leak',10,30,0,30),
  traffic:option('Traffic Spike',10,0,-1,60)
}
export function takeGig(s,id,rating) {
  if(ended(s)||s.pending||s.gig||!Object.hasOwn(gigs,id)||!Number.isInteger(rating)||rating<0||rating>3)throw Error('Invalid side gig')
  const reward=gigs[id]
  const result=rating?{...reward,energy:Math.min(100-s.energy,reward.energy),debt:Math.max(-s.debt,reward.debt)||0}:option(reward.text+' · missed',reward.minutes)
  apply(s,result)
  s.gig={id,rating}
  s.log.push(result)
  return result
}
const scene=(title,story,a,b)=>({title,story,options:[a,b]})
const incidents=[
  [
    scene('“Quick sync?”','The team wants a call. Someone needs to write down what you decide.',
      option('Join and take notes',25,-6,0,80),option('Send a quick reply',5,0,1)),
    scene('One vague ticket','“Make it faster.” You could ask which screen is slow, or start guessing.',
      option('Get a real example',20,-4,0,60),option('Guess and move on',5,-5,1)),
    scene('Context limit','Your coding agent forgot the API contract. Do you stop and write a handoff?',
      option('Write the handoff',20,-5,0,75),option('Paste a snippet',5,0,1)),
    scene('Review request','An intern’s first change is waiting. A walkthrough costs focus now and saves cleanup later.',
      option('Pair on the fix',20,-10,-1,65),option('Leave a short note',5,-2))
  ],[
    scene('Lunch is getting cold','A teammate offers a walk. The inbox keeps filling up.',
      option('Take a real break',35,36),option('Eat at the desk',10,8)),
    scene('Too many tabs','You’ve lost the bug report in 43 open tabs. Capture your place or power through?',
      option('Save notes and reset',25,22,-1),option('Keep digging',5,-8,0,55)),
    scene('The afternoon slump','Your last three builds failed. A teammate offers a second pair of eyes.',
      option('Pair and regroup',30,24,-1),option('Fix it solo',10,-10,0,75)),
    scene('On-call swap','A teammate needs coverage during lunch. The next alert could come at any time.',
      option('Cover the pager',15,-15,0,100),option('Protect lunch',30,30))
  ],[
    scene('Flaky tests','The same test failed twice, then passed. You can quarantine it with an owner or investigate now.',
      option('Fix the flaky test',30,-8,-2,80),option('Defer it',5,0,1)),
    scene('A last-minute request','Sales wants a custom theme for the demo. It means a rushed change just before release.',
      option('Save it for Monday',5,4),option('Build it now',25,-12,1,160)),
    scene('The runbook is stale','Support needs rollback instructions. Updating them now could save work during release.',
      option('Refresh the runbook',20,-6,-2,55),option('Send the old link',5,0,1)),
    scene('One more dependency','A new library saves typing, but it has no tests for your setup.',
      option('Use the tested code',25,-6,-1,60),option('Take the shortcut',5,0,1))
  ]
]
export function incident(s) {
  const stage=[1,3,5].indexOf(count(s))
  if(stage<0) return null
  const pool=incidents[stage]
  return pool[((s.seed >>> (stage*6)) + s.day) % pool.length]
}
function apply(s,c) {
  s.elapsed+=c.minutes
  s.energy=Math.max(0,Math.min(100,s.energy+c.energy))
  s.debt=Math.max(0,s.debt+c.debt)
  s.score+=c.xp
}
export function settle(s,id,stars) {
  if(!ready(s,id)||!Number.isInteger(stars)||stars<0||stars>3) throw Error('Invalid mission result')
  const cost=audit(s,id,stars)
  apply(s,cost)
  s.log.push({id,stars,...cost})
  s.streak=stars===3?s.streak+1:0
  if(stars) {
    s.done[id]=stars
    if(!ended(s)) s.pending=incident(s)
  }
  return cost
}
export function decide(s,index) {
  const c=s.pending?.options[index]
  if(!c) throw Error('No decision pending')
  apply(s,c)
  s.log.push(c)
  s.pending=null
}
export function rest(s,key) {
  if(ended(s)||s.pending||!rests[key]||s.used.includes(key)||
    (key==='refactor' ? !s.debt : s.energy===100)) return false
  apply(s,rests[key])
  s.used.push(key)
  s.log.push(rests[key])
  return true
}
// Byte: posterior predictive rollouts. Draw outcomes from per-mission counts
// plus a Dirichlet prior. Pair the random draws so both options face the same luck.
export function forecast(state,history,n=384) {
  let seed=(state.seed+state.elapsed)>>>0
  const draw=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const remaining=roster(state).filter(t=>!state.done[t.id])
  const results=[0,1].map(()=>({wins:0,value:0,arrival:[]}))
  function sample(id) {
    const weights=[1,2,4,3].map((w,i)=>w+(history[id]?.[i]||0))
    let r=draw()*weights.reduce((a,b)=>a+b)
    return weights.findIndex(w=>(r-=w)<0)
  }
  for(let j=0;j<n;j++) {
    const run=remaining.map(({id})=>[id,Array.from({length:5},()=>sample(id))])
    for(const [i,out] of results.entries()){
      const s={...state}
      apply(s,state.pending.options[i])
      let done=count(state)
      for(const [id,tries] of run){
        let won=false
        for(const stars of tries){
          apply(s,audit(s,id,stars))
          s.streak=stars===3?s.streak+1:0
          if(stars){won=true;break}
        }
        if(!won){s.elapsed=Math.max(s.elapsed,deadline+1);break}
        if(++done===3||done===5) apply(s,{energy:0,debt:0,xp:0,minutes:20})
      }
      out.arrival.push(s.elapsed)
      if(s.elapsed<=deadline){out.wins++;out.value+=s.score+s.energy+(deadline-s.elapsed)*2}
    }
  }
  return results.map(r=>({chance:Math.round(100*r.wins/n),points:Math.round(r.value/n),eta:r.arrival.sort((a,b)=>a-b)[Math.floor(n/2)]}))
}
