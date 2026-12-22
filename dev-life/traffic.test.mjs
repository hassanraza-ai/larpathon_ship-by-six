import { test } from 'node:test'
import assert from 'node:assert/strict'
import { trafficPlan, routePacket, available, trafficStars } from './traffic.mjs'

test('Three levels fit 30 seconds and are reproducible, relaxed adds 40% time',()=>{
  for(const level of [1,2,3]){
    const g=trafficPlan(42,level), relaxed=trafficPlan(42,level,true)
    assert.deepEqual(g,trafficPlan(42,level))
    const seconds=g.waves.reduce((total,w)=>total+w.seconds,.85)
    assert.ok(seconds>=29&&seconds<=31)
    g.waves.forEach((w,i)=>assert.equal(w.seconds*1.4,relaxed.waves[i].seconds))
  }
})
test('Every packet has a safe destination. Coolest always wins. Staying still loses.',()=>{
  for(let seed=0;seed<200;seed++){
    for(let level=1;level<=3;level++){
      for(const strategy of ['cold','idle','worst']){
        const g=trafficPlan(seed,level)
        for(const wave of g.waves){
          assert.ok(g.heat.some((_,i)=>available(g,i)))
          if(strategy==='cold')g.lane=g.heat.indexOf(Math.min(...g.heat))
          if(strategy==='worst')g.lane=g.heat.indexOf(Math.max(...g.heat))
          const ok=routePacket(g)
          if(strategy==='cold')assert.equal(ok,true)
          if(!ok)assert.equal(g.combo,0)
          assert.ok(g.heat.every(h=>h>=0&&h<=5))
        }
        if(strategy==='cold')assert.equal(g.best,g.waves.length)
        if(strategy==='idle')assert.equal(trafficStars(g.sent,g.waves.length),0)
        assert.equal(routePacket(g),undefined)
      }
    }
  }
})
test('Arcade score counts deliveries, not buttons pressed',()=>{
  assert.deepEqual([0,59,60,79,80,94,95,100].map(n=>trafficStars(n,100)),[0,0,1,1,2,2,3,3])
})
