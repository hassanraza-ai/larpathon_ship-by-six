import test from 'node:test'
import assert from 'node:assert/strict'
import {charts,create,tick,cut,essentials,extras,dist,score,speed} from '../sea.mjs'
import {plan} from '../mate.mjs'
for(const [level,chart] of charts.entries()){
  test(chart.name+' can be completed by steering along the suggested course',()=>{
    const s=create(level)
    let path=plan(s).path
    for(let i=0;i<60*chart.time;i++){
      if(s.events.length){path=plan(s).path;s.events=[]}
      while(path.length>1&&dist(path[0],s.boat)<5)path.shift()
      const p=path[0]
      assert.ok(p)
      tick(s,1/60,(p.x-s.boat.x)/11,(p.y-s.boat.y)/11)
      if(s.phase==='won')break
    }
    assert.equal(s.phase,'won');assert.ok(score(s)>=1000)
    assert.equal(essentials(s),3)
  })
}
test('the deadline only starts when you steer, and a premature dock cannot win',()=>{
  const s=create()
  tick(s,1,0,0);assert.equal(s.elapsed,0)
  Object.assign(s.boat,s.port)
  tick(s,.01,1,0);assert.equal(s.phase,'sailing')
  tick(s,s.limit,0,0);assert.equal(s.phase,'lost');assert.equal(score(s),0)
})
test('cutting frees weight in reverse order and never loses a required crate',()=>{
  const s=create()
  for(const id of [3,4,5,6,0]){
    const {x,y}=s.items[id];Object.assign(s.boat,{x,y});tick(s,.01,1,0)
  }
  assert.equal(essentials(s),1);assert.equal(extras(s),4)
  s.elapsed=12 // Time already spent collecting optional features.
  const p=plan(s)
  assert.ok(p.eta>s.limit-s.elapsed);assert.ok(p.suggested.drop>0&&p.suggested.eta<s.limit-s.elapsed)
  const v=speed(1,4)
  cut(s);assert.equal(s.items[6].state,'cut')
  assert.ok(speed(1,extras(s))>v)
  for(let i=0;i<9;i++)cut(s)
  assert.equal(s.cut,4);assert.equal(essentials(s),1);assert.equal(extras(s),0)
})
test('extra drag measures distance, excluding time spent stationary',()=>{
  const s=create()
  const i=s.items[3]
  i.state='tow';s.tow.push(i);s.phase='sailing'
  tick(s,1,0,0)
  assert.equal(s.dragTime,0)
  for(let k=0;k<60;k++)tick(s,1/60,1,0)
  assert.ok(s.dragTime>.36&&s.dragTime<.46)
  const prev=s.dragTime
  cut(s);tick(s,.02,1,0)
  assert.equal(s.dragTime,prev)
})
