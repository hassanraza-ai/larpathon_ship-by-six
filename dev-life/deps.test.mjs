import test from 'node:test'
import assert from 'node:assert/strict'
import {board,powered,turn,reward} from './deps.mjs'

test('Clockwise rotations and reciprocal power connections respect grid edges',()=>{
  assert.deepEqual([1,2,4,8,3,10,15].map(turn),[2,4,8,1,6,5,15])
  const s={w:2,h:2,source:0,chips:[2,10,8,1]}
  assert.deepEqual([...powered(s)],[0,1])
  s.chips[1]=12
  assert.deepEqual([...powered(s)],[0,1,3])
})
test('Every sampled board starts unsolved with a reachable three-star path',()=>{
  for(const level of [1,2,3])for(let i=0;i<500;i++){
    const s=board(i*97781,level)
    assert.deepEqual(s,board(i*97781,level))
    assert.ok(powered(s).size<s.chips.length)
    assert.equal(s.target[s.source],s.chips[s.source])
    assert.equal(s.target.flatMap(m=>[1,2,4,8].filter(bit=>bit&m)).length,2*(s.chips.length-1))
    for(const [j,mask] of s.target.entries()){
      for(let k=0;s.chips[j]!==mask;k++){
        assert.ok(k<3 && j!==s.source)
        s.chips[j]=turn(s.chips[j])
        s.moves++
      }
    }
    assert.equal(powered(s).size,s.chips.length)
    assert.equal(s.moves,s.par)
    assert.equal(reward(s),3)
  }
})
test('Relaxed mode adds room, and exceeding the move limit never blocks completion',()=>{
  const {budget}=board(1)
  assert.equal(board(1,1,true).budget,budget+7)
  assert.deepEqual([0,1,8,9,50].map(n=>reward({moves:budget+n,budget})),[3,2,2,1,1])
})

import {rotate,undo} from './deps.mjs'

test('Undo restores every rotation in reverse order and preserves hint charges',()=>{
  const s=board(419,3)
  const start=s.chips.slice()
  assert.equal(rotate(s,s.source),false)
  s.moves+=2
  const indexes=[]
  for(let i=0;i<s.chips.length;i++)if(rotate(s,i))indexes.push(i)
  assert.equal(s.moves,indexes.length+2)
  for(const i of indexes.reverse())assert.equal(undo(s),i)
  assert.deepEqual(s.chips,start)
  assert.equal(s.moves,2)
  assert.equal(undo(s),undefined)
})
test('A power pulse follows reciprocal wires and ignores broken paths',()=>{
  const depths=[]
  const s={w:3,h:2,source:0,chips:[2,12,4,2,9,1]}
  assert.deepEqual([...powered(s,depths)],[0,1,4,3])
  assert.deepEqual([0,1,4,3,2,5].map(i=>depths[i]),[0,1,2,3,undefined,undefined])
})
