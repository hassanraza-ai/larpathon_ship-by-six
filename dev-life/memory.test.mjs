import test from 'node:test'
import assert from 'node:assert/strict'
import {heap,cluster,release,memoryStars,complete} from './memory.mjs'

test('Orthogonal neighbors count once, ignoring diagonals, row wraps and live cells',()=>{
  const cells=Array.from({length:30},(_,i)=>({type:[4,5,6,10,11,18].includes(i)?2:0}))
  assert.deepEqual(cluster(cells,5).sort((a,b)=>a-b),[4,5,10,11])
  assert.deepEqual(cluster(cells,6),[6])
  assert.deepEqual(cluster(cells,0),[])
})
test('First tap begins the timer, live processes cost five seconds and singletons stay put',()=>{
  const s=heap(12,2,true)
  assert.equal(s.seconds,45)
  assert.equal(s.running,false)
  s.cells[0].type=0
  s.cells[1].type=4
  assert.equal(release(s,1).kind,'single')
  assert.ok(s.running)
  assert.equal(s.freed,0)
  for(let i=0;i<9;i++)assert.equal(release(s,0).kind,'live')
  assert.ok(complete(s))
  assert.equal(s.hits,9)
  assert.equal(release(s,0),undefined)
})
test('Gravity preserves order, replaces cleared cells, and gives 2 MB for a chain of four',()=>{
  const s=heap(7)
  for(const c of s.cells)c.type=1
  for(const j of [24,25,26,27])s.cells[j].type=2
  const old=s.cells.slice()
  const r=release(s,27)
  assert.equal(r.gained,6)
  assert.equal(s.cells[25].id,old[19].id)
  assert.equal(s.cells[29].id,old[29].id)
  assert.equal(r.drop.get(0),1)
})
test('Seeded runs never deadlock and admit a three-star route within 30 taps',()=>{
  for(const level of [1,2,3])for(let seed=0;seed<100;seed++){
    const s=heap(seed*9737,level)
    assert.deepEqual(s,heap(seed*9737,level))
    for(let tap=0;tap<30&&!complete(s);tap++){
      assert.equal(new Set(s.cells.map(c=>c.id)).size,30)
      const groups=s.cells.map((c,i)=>cluster(s.cells,i))
      const best=groups.sort((a,b)=>b.length-a.length)[0]
      assert.ok(best.length>=2)
      release(s,best[0])
    }
    assert.equal(memoryStars(s),3)
  }
})
