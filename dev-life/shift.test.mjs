import test from 'node:test'
import assert from 'node:assert/strict'
import {
  roster, catalog, gigs, takeGig, shift, time, tasks, count, ready, ended, shipped, bonus, score,
  audit, settle, incident, decide, rest, forecast
} from './shift.mjs'

const ids = ['focus', 'scope', 'merge', 'review', 'debug', 'deploy']

// Seed 3 gives Quick sync, Too many tabs and A last-minute request.
function beforeRelease() {
  const s = shift(3)
  for (const id of ids.slice(0,5)) {
    if (s.pending) decide(s,0)
    settle(s,id,3)
  }
  return s
}

test('The workday starts at 9, crosses noon, and ends at 6 PM', () => {
  assert.deepEqual([0,179,180,240,540].map(time), ['9:00 AM','11:59 AM','12:00 PM','1:00 PM','6:00 PM'])
  const s = shift(-1,2)
  assert.equal(s.seed, 4294967295)
  assert.equal(s.day, 2)
  assert.deepEqual(tasks.map(t=>t.id), ids)
  assert.deepEqual(roster(s).filter(t=>ready(s,t.id)).map(t=>t.id),['tabs','deps','merge','review','debug'])
  assert.equal(incident(s),null)
  assert.equal(score(s),0)
  assert.equal(ended(s),false)
})

test('Mission previews match settlement. A failed retry consumes time and resets the streak', () => {
  const s = shift(3)
  settle(s,'merge',3)
  decide(s,0)
  const outcomes = [
    [0,20,-6,0,0], [1,80,-16,1,100], [2,70,-16,0,200], [3,60,-16,0,325]
  ]
  const original = structuredClone(s)
  for (const [stars,minutes,energy,debt,xp] of outcomes) {
    const cost = {minutes,energy,debt,xp}
    assert.deepEqual(audit(s,'focus',stars),cost)
    assert.deepEqual(s,original)
    const branch = structuredClone(s)
    assert.deepEqual(settle(branch,'focus',stars),cost)
    assert.deepEqual(branch.log.at(-1),{id:'focus',stars,...cost})
    assert.equal(branch.elapsed,85+minutes)
    assert.equal(branch.energy,78+energy)
    assert.equal(branch.debt,debt)
    assert.equal(branch.score,380+xp)
    assert.equal(branch.streak,stars===3 ? 2 : 0)
    assert.equal(ready(branch,'focus'),stars===0)
    assert.equal(branch.pending,null)
    if (!stars) assert.equal(settle(branch,'focus',3).xp,300)
  }
})

test('Illegal outcomes, duplicates, and attempts to bypass decisions have no effect', () => {
  const s = shift(3)
  function reject(fn) {
    const before = structuredClone(s)
    assert.throws(fn)
    assert.deepEqual(s,before)
  }
  reject(()=>decide(s,0))
  for (const n of [-1,4,1.5,'3',NaN]) reject(()=>settle(s,'review',n))
  reject(()=>settle(s,'not-a-mission',3))
  reject(()=>settle(s,'deploy',3))
  settle(s,'debug',2)
  assert.ok(s.pending)
  assert.ok(ids.every(id=>!ready(s,id)))
  reject(()=>settle(s,'review',3))
  reject(()=>decide(s,2))
  const before = structuredClone(s)
  assert.equal(rest(s,'cat'),false)
  assert.deepEqual(s,before)
  decide(s,0)
  reject(()=>decide(s,1))
  reject(()=>settle(s,'debug',3))
  assert.equal(ready(s,'review'),true)
})

test('All 12 incidents trigger at the right milestones and all 24 choices honor their previews', () => {
  const titles = new Set()
  for (let day=1; day<=4; day++) {
    const s = shift(0,day)
    for (const id of ['debug','merge',roster(s)[0].id,'review',roster(s)[1].id,'deploy']) {
      assert.ok(ready(s,id))
      settle(s,id,3)
      const n = count(s)
      assert.equal(Boolean(s.pending),[1,3,5].includes(n))
      if (!s.pending) continue
      assert.deepEqual(s.pending,incident(s))
      titles.add(s.pending.title)
      assert.equal(s.pending.options.length,2)
      for (const [i,option] of s.pending.options.entries()) {
        const x = structuredClone(s)
        decide(x,i)
        assert.equal(x.pending,null)
        assert.equal(x.elapsed,s.elapsed+option.minutes)
        assert.equal(x.energy,Math.max(0,Math.min(100,s.energy+option.energy)))
        assert.equal(x.score,s.score+option.xp)
        assert.equal(x.debt,Math.max(0,s.debt+option.debt))
        assert.equal(x.log.length,s.log.length+1)
        assert.deepEqual(x.log.at(-1),option)
        assert.equal(ready(x,'deploy'),n===5)
      }
      decide(s,0)
    }
    assert.ok(shipped(s))
  }
  assert.equal(titles.size,12)
})

test('Breaks are single use, capped at full energy. Refactoring requires debt', () => {
  const s = shift(3)
  for (const action of ['cat','coffee','refactor','unknown']) assert.equal(rest(s,action),false)
  settle(s,'focus',1)
  decide(s,1)
  assert.equal(s.debt,2)
  assert.ok(rest(s,'refactor'))
  assert.deepEqual([s.elapsed,s.energy,s.debt,s.score],[100,78,1,120])
  assert.ok(rest(s,'coffee'))
  assert.deepEqual([s.elapsed,s.energy],[110,94])
  assert.ok(rest(s,'cat'))
  assert.deepEqual([s.elapsed,s.energy],[125,100])
  settle(s,'scope',2)
  const before = structuredClone(s)
  for (const action of ['refactor','coffee','cat']) assert.equal(rest(s,action),false)
  assert.deepEqual(s,before)
})

test('Fatigue starts strictly below 20. Debt only slows a successful deployment', () => {
  const s = beforeRelease()
  decide(s,0)
  s.energy = 20
  s.debt = 2
  assert.equal(audit(s,'deploy',3).minutes,100)
  s.energy = 19
  assert.equal(audit(s,'focus',3).minutes,80)
  assert.equal(audit(s,'deploy',3).minutes,120)
  assert.deepEqual(settle(s,'deploy',0),{minutes:20,energy:-6,debt:0,xp:0})
  assert.ok(ready(s,'deploy'))
  assert.deepEqual(settle(s,'deploy',1),{minutes:140,energy:-20,debt:0,xp:100})
  assert.equal(s.energy,0)
  assert.equal(s.debt,2)
  assert.equal(shipped(s),true)
  assert.equal(bonus(s),50)
})

test('A perfect run caps streak XP and adds the remaining energy and time once', () => {
  const s = beforeRelease()
  decide(s,0)
  settle(s,'deploy',3)
  assert.deepEqual(s.log.filter(x=>x.id).map(x=>x.xp),[300,325,350,375,400,400])
  assert.deepEqual([s.elapsed,s.energy,s.score,bonus(s),score(s)],[415,20,2230,270,2500])
  assert.ok(shipped(s) && ended(s))
  assert.ok(ids.every(id=>!ready(s,id)))
  assert.equal(rest(s,'coffee'),false)
})

test('Exactly 6 PM ships. One minute later misses. Timeouts cannot leave a pending choice', () => {
  for (const delay of [0,1]) {
    const s = beforeRelease()
    decide(s,0)
    s.elapsed = 480 + delay
    settle(s,'deploy',3)
    assert.equal(ended(s),true)
    assert.equal(shipped(s),!delay)
    assert.equal(bonus(s),delay ? 0 : 20)
  }
  const s = {...shift(1),elapsed:480}
  settle(s,'focus',3)
  assert.ok(ended(s) && !shipped(s))
  assert.equal(s.pending,null)
  assert.throws(()=>settle(s,'scope',3))
  assert.equal(rest(s,'coffee'),false)
})

test('Forecast is reproducible, does not edit inputs, and identical options share the same draws', () => {
  const s = shift(3)
  settle(s,'focus',3)
  const history = {scope:[5,4,3,2],merge:[1,2,2,3]}
  const before = structuredClone({s,history})
  const result = forecast(s,history)
  assert.deepEqual(forecast(s,history),result)
  assert.deepEqual({s,history},before)
  const twin = structuredClone(s)
  twin.pending.options[1] = twin.pending.options[0]
  const paired = forecast(twin,history,91)
  assert.deepEqual(paired[0],paired[1])
  assert.ok(paired[0].chance>0 && paired[0].chance<100)
})

test('A confident deployment forecast matches actual settlement, including shortcut debt and streak bonus', () => {
  const s = beforeRelease()
  // Concentrate the posterior on a known result so direct settlement is an oracle.
  const perfect = {deploy:[0,0,0,1e9]}
  const result = forecast(s,perfect,64)
  for (const i of [0,1]) {
    const branch = structuredClone(s)
    decide(branch,i)
    settle(branch,'deploy',3)
    assert.deepEqual(result[i],{chance:100,points:score(branch),eta:branch.elapsed})
  }
  s.elapsed = 475
  const [onTime,late] = forecast(s,perfect,64)
  assert.deepEqual(onTime,{chance:100,points:2250,eta:540})
  assert.equal(late.chance,0)
  assert.equal(late.eta,580)
  const likelyRetries = forecast(s,{deploy:[1e9,0,0,0]},64)
  assert.ok(likelyRetries.every(r=>r.chance===0 && r.eta>540))
})

test('A break or decision can use the last minute without unlocking another mission', () => {
  const decision = beforeRelease()
  decision.elapsed = 535
  decide(decision,0)
  const pause = beforeRelease()
  decide(pause,0)
  pause.elapsed = 530
  assert.equal(rest(pause,'coffee'),true)
  for (const s of [decision,pause]) {
    assert.equal(s.elapsed,540)
    assert.equal(s.pending,null)
    assert.ok(ended(s) && !shipped(s))
    assert.equal(ready(s,'deploy'),false)
    assert.throws(()=>settle(s,'deploy',3))
    assert.equal(rest(s,'cat'),false)
  }
})

test('Early forecasts reserve two future decisions and include fatigue and release debt', () => {
  const s = shift(3)
  settle(s,'focus',3)
  const perfect = Object.fromEntries(ids.map(id=>[id,[0,0,0,1e9]]))
  const [notes,shortcut] = forecast(s,perfect,64)
  // Six perfect missions take 360 minutes. The model reserves 20 minutes for
  // each future event. Notes leave only 14 energy before deploy. The shortcut
  // avoids fatigue but adds one debt, also costing 20 minutes at release.
  assert.equal(notes.eta,360+25+2*20+20)
  assert.equal(shortcut.eta,360+5+2*20+20)
  assert.equal(notes.points-shortcut.points,40)
})

test('Every rotation unlocks exactly six missions with deploy last',()=>{
  for(let day=1;day<=12;day++){
    const s=shift(day*103,day)
    const set=roster(s)
    assert.equal(set.length,6)
    assert.equal(new Set(set.map(t=>t.id)).size,6)
    assert.equal(ready(s,'unknown'),false)
    for(const t of set){
      assert.equal(ready(s,'deploy'),t.id==='deploy')
      assert.equal(ready(s,t.id),true)
      settle(s,t.id,3)
      if(s.pending)decide(s,0)
    }
    assert.ok(shipped(s))
  }
})

test('An in-progress day from the original six-game version keeps its lineup',()=>{
  const s=shift(3,2)
  delete s.rotation
  settle(s,'focus',3)
  decide(s,0)
  assert.deepEqual(roster(s).map(t=>t.id),ids)
  assert.equal(ready(s,'tabs'),false)
})

test('Side gigs award only the resources that fit and never unlock deployment',()=>{
  assert.equal(new Set(catalog.map(t=>t.id)).size,12)
  for(const [id,g] of Object.entries(gigs)){
    const s=shift(7)
    settle(s,'scope',1)
    assert.throws(()=>takeGig(s,id,1))
    decide(s,0)
    const before=structuredClone(s)
    const result=takeGig(s,id,2)
    assert.equal(s.elapsed,before.elapsed+10)
    assert.equal(s.energy,Math.min(100,before.energy+g.energy))
    assert.equal(s.debt,before.debt+g.debt)
    assert.equal(s.score,before.score+g.xp)
    assert.deepEqual(s.log.at(-1),result)
    assert.equal(count(s),1)
    assert.throws(()=>takeGig(s,'memory',3))
    assert.equal(ready(s,'deploy'),false)
  }
})
test('A side gig can run out the clock. Losing spends time but gives no reward',()=>{
  const s={...shift(5),elapsed:530,energy:55}
  assert.throws(()=>takeGig(s,'courier',2))
  assert.throws(()=>takeGig(s,'build',4))
  takeGig(s,'memory',0)
  assert.ok(ended(s)&&!shipped(s))
  assert.deepEqual([s.score,s.elapsed,s.energy],[0,540,55])
  assert.throws(()=>takeGig({...s,gig:null},'build',3))
})

test('Reloading a completed or missed gig preserves its cost and blocks a second reward',()=>{
  for(const id of Object.keys(gigs))for(const rating of [0,1,2,3]){
    const s=shift(7)
    settle(s,'scope',3)
    decide(s,0)
    const before=structuredClone(s)
    const result=takeGig(s,id,rating)
    const saved=JSON.parse(JSON.stringify(s))
    assert.equal(saved.elapsed,before.elapsed+10)
    assert.equal(saved.streak,before.streak)
    assert.deepEqual(saved.done,before.done)
    assert.deepEqual(saved.gig,{id,rating})
    assert.equal(saved.score,before.score+(rating?gigs[id].xp:0))
    assert.equal(saved.debt-before.debt,result.debt)
    assert.equal(saved.energy-before.energy,result.energy)
    for(const other of Object.keys(gigs))assert.throws(()=>takeGig(saved,other,3))
    assert.deepEqual(saved,s)
  }
})

test('Side gigs respect full energy and zero debt, and never displace the final rollout',()=>{
  for(const id of ['memory','traffic']){
    const s=shift(12)
    const reward=takeGig(s,id,3)
    assert.equal(reward.energy,0)
    assert.equal(reward.debt,0)
    assert.equal(s.score,gigs[id].xp)
    assert.equal(s.energy,100)
    assert.equal(s.debt,0)
  }
  const s=beforeRelease()
  decide(s,0)
  takeGig(s,'build',1)
  assert.equal(count(s),5)
  assert.ok(ready(s,'deploy'))
  settle(s,'deploy',3)
  assert.ok(shipped(s))
  assert.equal(s.log.reduce((total,entry)=>total+entry.minutes,0),s.elapsed)
})
