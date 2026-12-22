import test from 'node:test'
import assert from 'node:assert/strict'
import {task,newRun,judge,attack} from '../arcade/engine.mjs'
import {verify,jobs} from '../arcade/repairs.mjs'
test('the display and the ground truth agree for all operations and both difficulties',()=>{
 for(const type of [0,1,2])for(const hard of [true,false])for(const lie of [true,false]){
  for(let i=0;i<500;i++){
   const {question,answer,output}=task(type,lie,hard)
   const value=type===0?Math.max(...question.split(',').map(Number)):type===1?question.split('+').map(Number).reduce((a,b)=>a+b,0):[...question].reduce((out,ch)=>ch+out,'')
   assert.equal(answer,value)
   assert.equal(output!==value,lie)
  }
 }
})
test('reward accuracy, safe passes, last-second hits and a capped streak',()=>{
 const s=newRun()
 const bug={lie:true,type:1,p:.37},good={lie:false,type:0,p:1}
 assert.equal(judge(s,bug,true),100)
 assert.equal(judge(s,good,false),15)
 assert.equal(judge(s,{...bug,p:.78},true),125+75)
 for(let i=0;i<10;i++)judge(s,bug,true)
 assert.equal(judge(s,bug,true),225)
 assert.equal(s.charge,3)
 assert.equal(s.hits,13)
 assert.equal(judge(s,good,true),-1)
 assert.equal(judge(s,bug,false),-1)
 assert.equal(s.lives,2)
 assert.equal(s.combo,0)
 assert.deepEqual(s.history,[{hit:1,miss:1},{hit:13,miss:1},{hit:0,miss:0}])
 assert.equal(judge(s,bug,true),100)
 assert.deepEqual(newRun().history[1],{hit:0,miss:0})
 for(let i=0;i<100;i++)assert.ok([0,1,2].includes(attack(s.history)))
})
test('each outage has one working patch, with an opening regression that catches the other',()=>{
 for(const job of jobs){
  const reports=job.patches.map((_,i)=>verify(job,i))
  const winners=reports.filter(rows=>rows.every(r=>r.pass))
  assert.equal(winners.length,1)
  assert.equal(winners[0].length,4)
  assert.equal(winners[0][0].actual,job.result)
  assert.equal(reports.filter(rows=>!rows[0].pass).length,1)
 }
})
