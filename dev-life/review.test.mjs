import test from 'node:test'
import assert from 'node:assert/strict'
import {challenges,hunts,probe} from './review.mjs'
import {cases,execute} from '../cases.mjs'

test('All AI rounds have one executable counterexample, no repeated patch, seeded order',()=>{
  const all=new Set()
  for(const level of [1,2,3]) for(let seed=0;seed<150;seed++){
    const deck=challenges(level,seed*7919)
    assert.deepEqual(deck,challenges(level,seed*7919))
    assert.equal(new Set(deck.map(c=>c.id)).size,3)
    for(const {id,inputs} of deck){
      all.add(id)
      assert.equal(cases[id].level,level)
      assert.equal(inputs.filter(x=>execute(cases[id],x).broken).length,1)
    }
  }
  assert.equal(all.size,16)
})
test('Bisect always isolates first failure in budget, including both endpoints',()=>{
  for(const level of [1,2,3]) for(const relaxed of [true,false]) {
    for(const round of hunts(level,123,relaxed)) {
      assert.ok(round.secret>=1&&round.secret<=round.high)
      for(let secret=1;secret<=round.count;secret++){
        const s={...round,secret}
        while(s.low+1<s.high){
          assert.equal(probe(s,s.high),undefined)
          assert.equal(probe(s,s.low),undefined)
          const n=Math.floor((s.low+s.high)/2)
          assert.equal(probe(s,n),n>=secret)
          assert.ok(s.used<=s.limit)
        }
        assert.equal(s.high,secret)
      }
    }
  }
})
test('Going over budget still allows a solve',()=>{
  const s={...hunts(3,111)[0],secret:16}
  for(let i=1;i<16;i++) probe(s,i)
  assert.equal(s.high,s.low+1)
  assert.ok(s.used>s.limit)
})
