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
