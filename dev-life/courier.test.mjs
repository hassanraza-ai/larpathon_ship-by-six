import test from 'node:test'
import assert from 'node:assert/strict'
import {route,advance,courierStars} from './courier.mjs'

test('A player can navigate every route with hold and release at multiple frame rates',()=>{
  for(const level of [1,2,3])for(const relaxed of [false,true])for(let seed=0;seed<64;seed++){
    const game=route(seed,level,relaxed)
    const dt=1/[30,60,120][seed%3]
    while(game.next<game.marks.length){
      const up=game.y+.17*game.vy>game.marks[game.next].y
      advance(game,dt,up)
      assert.ok(game.y>=17&&game.y<=166)
    }
    assert.deepEqual([game.score,game.combo,game.hits],[12,12,0])
  }
})
test('Storms reset the chain. Missed rings do not count towards stars',()=>{
  const f=route(123,1,false)
  f.combo=1
  f.time=f.marks[0].time
  f.y=f.marks[0].hazard
  assert.equal(advance(f,.001,false),'zap')
  assert.deepEqual([f.combo,f.hits,f.next,f.score],[0,1,1,0])
  assert.deepEqual([0,3,4,7,8,10,11,12].map(courierStars),[0,0,1,1,2,2,3,3])
})
