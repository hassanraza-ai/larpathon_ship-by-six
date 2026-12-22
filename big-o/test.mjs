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
