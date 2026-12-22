import {circuits,build,winner} from './engine.mjs'
import assert from 'node:assert/strict'
for(const [name,ns,specs] of circuits){
 const drivers=specs.map(build)
 for(const n of ns){
  const costs=drivers.map(c=>c.cost(n))
  console.log(name,n,costs)
  assert.equal(costs.filter(c=>c===Math.min(...costs)).length,1)
  assert.equal(Math.min(...costs),drivers[winner(drivers,n)].cost(n))
 }
}
import {gearAt} from './engine.mjs'
for(const stage of [0,1,2]){
 const t=(stage+.5)/3
 const zone=gearAt(t)
 assert.equal(zone.stage,stage)
 assert.equal(gearAt((stage+(zone.left+zone.right)/2)/3).green,true)
 assert.equal(gearAt(stage/3).green,false)
 assert.equal(gearAt((stage+.95)/3).green,false)
}
