import test from 'node:test'
import assert from 'node:assert/strict'
import {tabRounds,closeTab} from './tabs.mjs'

test('A seeded shift gives three increasingly crowded rounds with distinct targets', () => {
  for (let level=1; level<=3; level++) for (let seed=0; seed<100; seed++) {
    const rounds = tabRounds(seed,level)
    assert.deepEqual(rounds,tabRounds(seed,level))
    assert.deepEqual(rounds.map(r=>r.keep.length),[2,3,4])
    assert.equal(new Set(rounds.flatMap(r=>r.keep)).size,9)
    for (const {keep,cards,study} of rounds) {
      assert.equal(cards.length, Math.min(8,keep.length*2+level-1))
      assert.equal(new Set(cards).size,cards.length)
      assert.ok(keep.every(name=>cards.includes(name)))
      assert.ok(cards.slice(0,keep.length).some(name=>!keep.includes(name)))
      assert.ok(study>=3200 && study<=5000)
    }
  }
  assert.notDeepEqual(tabRounds(1),tabRounds(2))
})

test('The last new tab earns the star, independent of closing order', () => {
  for (let level=1;level<=3;level++) for (const round of tabRounds(128,level)) {
    const extras = round.cards.filter(name=>!round.keep.includes(name))
    for (const order of [extras,extras.slice().reverse()]) {
      let closed=[]
      for (const [i,name] of order.entries()) {
        const result=closeTab(round,closed,name)
        assert.equal(result.state,i===order.length-1?'clear':'play')
        assert.equal(closed.length,i)
        closed=result.closed
        assert.equal(closeTab(round,closed,name),null)
      }
      assert.deepEqual(closed,order)
    }
  }
})

test('A needed tab ends the round even after partial progress. Out-of-range keys do nothing', () => {
  for (const round of tabRounds(0xffffffff,3)) {
    const extras = round.cards.filter(name=>!round.keep.includes(name))
    for (let i=0; i<extras.length; i++) {
      const closed = extras.slice(0,i)
      assert.equal(closeTab(round,closed,undefined),null)
      for (const name of round.keep) assert.deepEqual(closeTab(round,closed,name),{state:'miss',closed})
    }
  }
})
