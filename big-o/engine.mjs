// Each heat models exact primitive-operation counts, not measured CPU time.
const models={
  scan:['O(n)','n',n=>n],
  square:['O(n²)','n²',n=>n*n],
  halve:['O(log n)','log₂ n',n=>Math.log2(n)],
  sort:['O(n log n)','n × log₂ n',n=>n*Math.log2(n)],
  fixed:['O(1)','1',()=>1],
  cube:['O(n³)','n³',n=>n**3]
}
export function build([kind,k=1,setup=0]){
  const [name,symbol,f]=models[kind]
  const formula=(setup?setup+' + ':'')+(kind==='fixed'?k:(k>1?k+' × ':'')+symbol)
  return {kind,name,setup,formula,cost:n=>setup+k*f(n)}
}
export const circuits=[
  ['Green light',[16,32],[['square'],['scan'],['halve']], 'Halving the problem takes just one more step each time n doubles.'],
  ['Cold start',[4,8],[['scan',2],['halve',2,24],['square',2]], 'A small list can make a plain scan cheaper than starting a search with a setup cost.'],
  ['Payback',[128,256],[['scan',2],['halve',2,24],['square',2]], 'The same three engines return. At scale, the one-time setup cost barely matters.'],
  ['Heavy metal',[8,16],[['fixed',120],['scan',4],['sort',3]], 'Constant means independent of input size. A constant cost can still be expensive.'],
  ['Switchback',[16,32],[['sort'],['square'],['scan',8]], 'With 4 or 5 levels of splitting, n log₂ n still costs less than eight full scans.'],
  ['Red line',[128,256],[['sort',2],['scan',12],['square']], 'Once log₂ n exceeds six, two passes per level cost more than twelve linear passes.'],
  ['Nitro',[8,16],[['cube'],['square',3],['scan',4,800]], 'The cubic car has a cheap inner loop, but repeats it n times more than the quadratic car.'],
  ['Photo finish',[64,128],[['fixed',90],['halve',8,20],['scan',2]], 'Add setup and loop work. Logarithmic cost rises by just eight operations when the input doubles.']
]
export const pick=(a)=>a[Math.floor(Math.random()*a.length)]
export function generate(i){
  const [title,ns,specs,tip]=circuits[i]
  const cars=specs.map(build)
  for(let j=2;j>0;j--){
    const k=Math.floor(Math.random()*(j+1))
    ;[cars[j],cars[k]]=[cars[k],cars[j]]
  }
  return {title,n:pick(ns),cars,tip}
}
export function winner(cars,n){
  const costs=cars.map(car=>car.cost(n))
  return costs.indexOf(Math.min(...costs))
}


// Shifts earn style points only. Exact cost always determines the winner.
export function gearAt(fraction){
 const stage=Math.max(0,Math.min(2,Math.floor(fraction*3)))
 const phase=fraction*3-stage
 const left=[.47,.34,.56][stage]
 const right=left+[.36,.34,.29][stage]
 return {stage,phase,left,right,green:phase>=left&&phase<=right}
}
