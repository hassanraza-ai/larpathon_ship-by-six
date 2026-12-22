import {test} from 'node:test'
import assert from 'node:assert/strict'
import {flight,height,course,crossing,buildStars} from './build.mjs'

test('Jump forms a symmetric arc and never drops beneath the rail',()=>{
  assert.equal(height(-1),0)
  assert.equal(height(0),0)
  assert.equal(height(flight/2),56)
  assert.equal(height(flight),0)
  assert.equal(height(4),0)
  assert.ok(Math.abs(height(.2)-height(flight-.2))<1e-9)
})
test('Every generated obstacle leaves sufficient time to land and jump on cue',()=>{
  for(let level=1;level<=3;level++)for(let seed=0;seed<200;seed++){
    const gates=course(seed,level)
    assert.deepEqual(course(seed,level),gates)
    assert.equal(gates.length,10+2*level)
    assert.ok(gates[0].time>2 && gates.at(-1).time<24)
    let landed=0
    for(const gate of gates) {
      assert.ok(gate.time-.65>landed)
      for(const delay of [0,.06,.12,.21,.34,.41]) {
        assert.equal(crossing(gate,gate.time-.65+delay),'check')
      }
      assert.equal(crossing(gate,-10),'crash')
      assert.equal(crossing(gate,gate.time-.05),'crash')
      landed=gate.time-.24+flight
    }
  }
})
test('Four hits or no checks end the run. More checks raise the rating',()=>{
  assert.equal(buildStars(8,12,4),0)
  assert.equal(buildStars(0,12,0),0)
  assert.equal(buildStars(7,12,3),1)
  assert.equal(buildStars(8,12,2),2)
  assert.equal(buildStars(11,12,1),3)
  assert.equal(buildStars(12,12,0),3)
})
