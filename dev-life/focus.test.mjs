import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fits, scopePlan, stormPlan, stormStars, strike} from './focus.mjs'

test('Every Ping Storm opens with an actionable alert, includes distractions, and never stacks cards in a lane', () => {
  for (let level = 1; level <= 3; level++) for (let seed = 0; seed < 150; seed++) {
    const beats = stormPlan(seed,level,false)
    const slow = stormPlan(seed,level,true)
    const ends = [0,0,0]
    assert.equal(beats[0].lane, 1)
    assert.equal(beats[0].start, 0)
    assert.ok(beats[0].blocker)
    assert.ok(!beats[1].blocker)
    assert.ok(beats.at(-1).blocker)
    assert.ok(beats.at(-1).end > 20000 && slow.at(-1).end <= 45000)
    beats.forEach(({start,end,blocker,lane,label}, i) => {
      assert.ok(start >= ends[lane])
      assert.ok(end-start > 1500)
      assert.equal(slow[i].blocker,blocker)
      assert.equal(slow[i].lane,lane)
      assert.equal(slow[i].label,label)
      assert.ok(slow[i].end > end)
      ends[lane] = end
    })
  }
})
test('Streak ranks and schedule boundaries', () => {
  assert.deepEqual([0,1,2,3,4,5].map(stormStars), [3,2,1,1,0,0])
  assert.equal(fits(0,6,3), false)
  assert.equal(fits(0,8,3), true)
  assert.equal(fits(1<<11,8,4), false)
  assert.equal(fits(0,15,2), false)
  assert.equal(fits(0,15,1), true)
})

// Independent oracle: enumerate placements over actual cells instead of
// packing into abstract gap lengths like the production planner does.
function bestOnBoard({mask,tasks}) {
  const seen = new Map()
  function visit(i, occupied) {
    if (i === tasks.length) return 0
    const key = i*65536 + occupied
    if (seen.has(key)) return seen.get(key)
    const {size,gems} = tasks[i]
    let best = gems ? visit(i+1,occupied) : -Infinity
    for (let start = 0; start < 16; start++) {
      if (fits(occupied,start,size)) {
        const fill = ((1 << size)-1) << start
        best = Math.max(best, gems + visit(i+1,occupied|fill))
      }
    }
    seen.set(key,best)
    return best
  }
  return visit(0,mask)
}
test('Scope Creep requires cuts and has a reachable three-star plan for every meeting layout', () => {
  for (let level=1; level<=3; level++) {
    const layouts = new Set()
    for (let seed=0; seed<1000; seed++) {
      const plan = scopePlan(seed,level)
      if (layouts.has(plan.mask)) continue
      layouts.add(plan.mask)
      assert.ok(plan.max > 0)
      assert.ok(plan.max < plan.tasks.reduce((sum,t)=>sum+t.gems,0))
      assert.equal(plan.max,bestOnBoard(plan))
    }
    assert.equal(layouts.size,36)
  }
})

test('Four consecutive fixes grant one shield. It absorbs one mistake and can recharge',()=>{
  let combo = {streak:0,shield:false}
  const act = good => combo = strike(combo.streak,combo.shield,good)
  for (let n=0;n<3;n++) assert.equal(act(true).shield,false)
  assert.equal(act(false).damage,1)
  for(let i=0;i<2;i++) {
    for(let n=1;n<=8;n++) {
      const after=act(true)
      assert.equal(after.shield,n>=4)
      assert.equal(after.damage,0)
    }
    assert.deepEqual(act(false),{streak:0,shield:false,damage:0})
    assert.equal(act(false).damage,1)
  }
})
