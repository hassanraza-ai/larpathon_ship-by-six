import assert from 'node:assert/strict'
import {probe,halfway,openCase} from './files.mjs'
let total=0
for(let i=0;i<4;i++){
  for(let j=1;j<=openCase(i).size;j++){
    const s=openCase(i,j)
    assert.equal(probe(s,0),null)
    assert.equal(probe(s,s.high),null)
    while(s.high-s.low>1){
      assert.notEqual(probe(s,halfway(s)),null)
      assert.ok(s.low<j&&s.high>=j)
    }
    assert.equal(s.high,j)
    total++
  }
}
console.log(total+' secrets found in budget')
import {carefulProbe} from './files.mjs'
for(let r=0;r<4;r++){
 for(let n=1;n<=2**(r+4);n++){
  const s=openCase(r,n)
  while(s.high-s.low>1){
   const res=carefulProbe(s,halfway(s),false)
   assert.ok(res.precise)
   assert.ok(res.eliminated>0)
  }
  assert.equal(s.high,n)
  assert.equal(s.earned,true)
  assert.equal(s.left,r<2?2:1)
 }
}
const testHint=openCase(0,9)
assert.equal(carefulProbe(testHint,8,true).precise,false)
assert.equal(carefulProbe(testHint,8,false),null)
