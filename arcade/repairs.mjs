// These small patches are executable candidates. Never evaluate player input.
export const jobs=[
 {
  contact:'Rei · Grid operator',line:'Both sensors read below zero. Why does the heater still think it’s warm?',
  title:'Restore the power',example:'max([-8, -3])',result:-3,
  goal:'Start the maximum with a number from the list.',
  patches:[
   {label:'let best = 0',fn(a){let best=0;for(const n of a)if(n>best)best=n;return best}},
   {label:'let best = a[0]',fn(a){let best=a[0];for(const n of a)if(n>best)best=n;return best}}
  ],
  tests:[[-8,-3],[4,9],[-1],[3,3,3]],
  expected:a=>Math.max(...a)
 },
 {
  contact:'Pip · Ticket clerk',line:'We keep missing the last fare. My till is six credits short!',
  title:'Balance the till',example:'sum([4, 2])',result:6,
  goal:'Choose the loop condition that includes the last item.',
  patches:[
   {label:'i < a.length',fn(a){let total=0;for(let i=0;i<a.length;i++)total+=a[i];return total}},
   {label:'i < a.length - 1',fn(a){let total=0;for(let i=0;i<a.length-1;i++)total+=a[i];return total}}
  ],
  tests:[[4,2],[],[8],[1,2,3]],
  expected:a=>a.reduce((s,x)=>s+x,0)
 },
 {
  contact:'Juno · Train driver',line:'Our sign says POT. We’re going to TOP. I’d like to go home.',
  title:'Fix the signs',example:'reverse("POT")',result:'TOP',
  goal:'The display reads from the other side. Flip the letters.',
  patches:[
   {label:"s.split('').join('')",fn:s=>s.split('').join('')},
   {label:"[...s].reverse().join('')",fn:s=>[...s].reverse().join('')}
  ],
  tests:['POT','BUG','WOW','CAT'],
  expected:s=>[...s].reduce((out,x)=>x+out,'')
 }
]
export function verify(job,index){
 const candidate=job.patches[index]
 return job.tests.map(input=>{
   const actual=candidate.fn(input)
   const correct=job.expected(input)
   return {actual,correct,pass:actual===correct}
 })
}
