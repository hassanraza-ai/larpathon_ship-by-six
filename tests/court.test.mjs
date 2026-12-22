import test from 'node:test'
import assert from 'node:assert/strict'
import {cases,execute,drawCase,shuffle,valid} from '../cases.mjs'
test('all exhibits are admissible and only one breaks each faulty claim',()=>{
  assert.equal(cases.length,24)
  for(const c of cases){
    assert.equal(new Set(c.exhibits.map(x=>JSON.stringify(x))).size,3)
    assert.equal(c.exhibits.filter(x=>execute(c,x).broken).length,Number(!c.sound),c.title)
  }
})
test('clean cases agree with independent oracles on bounded input grids',()=>{
  const lists=[[]],words=['']
  for(let i=0;i<4;i++){
    for(const a of lists.filter(a=>a.length===i))for(const n of [-20,-1,0,1,5,9])lists.push([...a,n])
    for(const s of words.filter(x=>x.length===i))for(const l of 'a A!?')words.push(s+l)
  }
  for(const c of cases.filter(c=>c.sound)){
    const inputs=c.domain==='text'?words:c.domain==='sorted'?lists.map(a=>a.slice().sort((x,y)=>x-y)):lists
    for(const x of inputs)assert.equal(execute(c,x).broken,false,c.title)
  }
})
test('custom inputs run as data, preserving arrays and respecting the case domain',()=>{
  const a=[10,3,2];assert.equal(execute(cases[8],a).actual,'[10,2,3]');assert.deepEqual(a,[10,3,2])
  for(const x of [[],[1.4],null,[1234],'alert(1)',Array(11).fill(2)])assert.equal(valid(cases[0],x),false)
  assert.throws(()=>execute(cases[0],[]))
  assert.ok(execute(cases[0],[-6,-2,-7]).broken)
})
test('every legal clean-round combination draws seven distinct cases with increasing difficulty',()=>{
  for(let i=1;i<7;i++)for(let j=i;j<7;j++)for(let k=0;k<20;k++){
    const clean=shuffle([...new Set([i,j])]),used=[]
    for(let r=0;r<7;r++){
      const c=drawCase(used,{Order:{miss:4,hit:0}},clean)
      assert.equal(c.sound,clean.includes(r))
      assert.equal(c.level,[1,1,2,2,2,3,3][r])
      used.push(c.id)
    }
    assert.equal(new Set(used).size,7)
  }
})
