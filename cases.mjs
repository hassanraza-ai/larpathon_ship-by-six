// Source shown in court comes directly from the callable under test.
// Each entry has a separately written oracle and a manually reviewed explanation.
export const cases=[]
function file(level,topic,title,claim,rule,fn,oracle,exhibits,hint,lesson,domain='array',sound=false){
  cases.push({id:cases.length,level,topic,title,claim,rule,fn,oracle,exhibits,hint,lesson,domain,sound})
}
file(1,'Numbers','Peak performance','I can find the biggest number in ANY list. Go on, try me.',
'Return the largest number in a nonempty list.',
function largest(nums) {
  let best = 0;
  for (let n of nums) {
    if (n > best) best = n;
  }
  return best;
},a=>Math.max(...a),[[4,8,2],[-7,-3],[0,5]],'Is the initial best actually in the list?',
'Zero beats every negative number. Start with the first element so the winner is always a real entry.','nonempty')
file(1,'Boundaries','The final item','Every item gets counted. I NEVER skip a beat.',
'Return the sum of all the numbers. An empty list totals zero.',
function sum(a) {
  let total = 0;
  for (let i=0; i<a.length-1; i++) {
    total += a[i];
  }
  return total;
},a=>a.reduce((t,n)=>t+n,0),[[7,0],[2,0],[1,2,3]],'Look at the last index the loop visits.',
'The loop skips the last item. Use i < a.length to include it.')
file(1,'Text','A loud defense','A letter is a letter. I count them ALL.',
'Count the letter A, uppercase or lowercase.',
function countA(text) {
  return text.split("a").length - 1;
},s=>[...s].filter(x=>x.toLowerCase()==='a').length,['banana','Apple','pear'],'Which case does the split recognize?',
'The split only catches lowercase a. Normalize the text to lowercase first.','text')
file(1,'Order','First in line','I return the first item. Empty list? I return null.',
'Return the first number, or null if the list is empty.',
function first(a) {
  return a[0] || null;
},a=>a.length?a[0]:null,[[],[0,9],[-1]],'Which number is falsy in JavaScript?',
'The || operator treats zero as missing. Use a[0] ?? null to preserve it.')
file(1,'Boundaries','Age of reason','Adults only. I checked the cutoff myself.',
'Return true for ages 18 and up, false otherwise.',
function adult(age) {
  return age > 18;
},x=>x>=18,[17,18,19],'Try the exact cutoff.','The condition excludes 18. Use >= for an inclusive minimum.','age')
file(1,'Numbers','Odd one out','I can tell odd from even in my sleep.',
'Return true exactly when the integer is odd.',
function odd(n) {
  return n % 2 === 1;
},x=>Math.abs(x)%2===1,[-3,6,9],'JavaScript keeps the sign of the dividend in a remainder.',
'Negative odd numbers have remainder −1. Test n % 2 !== 0 instead.','integer')
file(1,'Text','Mirror image','My mirror reads every character backwards.',
'Reverse the string exactly, keeping all spaces and punctuation.',
function mirror(s) {
  return s.split("").reverse().join("");
},s=>[...s].reduce((t,x)=>x+t,''),['a b','wow','Hi!'],'All admitted characters occupy one UTF-16 code unit.',
'For the allowed ASCII text, splitting into characters and reversing preserves every symbol.','text',true)
file(1,'Boundaries','Empty promises','I know when a list is completely empty.',
'Return true for an empty list and false for every other list.',
function empty(a) {
  return !a.length;
},a=>a.length===0,[[],[0],[5,8]],'The length of a list is always a nonnegative integer.',
'Only a length of zero is falsy. A list containing zero still has length one.','array',true)
file(2,'Order','Sorted business','Smallest to largest. Plain and simple.',
'Return the numbers in ascending numerical order.',
function sortList(a) {
  return a.sort();
},a=>a.sort((a,b)=>a-b),[[1,4,3],[10,2],[5,5]],'What does JavaScript sort by default?',
'Default sort compares text, placing "10" before "2". Supply a numeric comparator.')
file(2,'Numbers','Below zero','I kept every nonnegative number. Every single one.',
'Keep all numbers greater than or equal to zero in their original order.',
function keep(a) {
  return a.filter(x => x > 0);
},a=>a.filter(x=>x>=0),[[-5,2],[0,7],[-2,-1]],'Nonnegative includes a value that is neither positive nor negative.',
'Zero belongs in the output. Use x >= 0.')
file(2,'Boundaries','The vanishing act','If the list contains seven, I will find it.',
'Return true if the list contains 7, false otherwise.',
function hasSeven(a) {
  return a.indexOf(7) > 0;
},a=>a.includes(7),[[4,7],[7,5],[]],'What index does the first item have?',
'Index zero is a valid match. Compare the index with −1 or use includes.')
file(2,'Text','Mirror testimony','A palindrome is a palindrome, no matter the case.',
'Ignore letter case and check if the text reads the same backwards. Keep spaces.',
function palindrome(s) {
  return s === s.split("").reverse().join("");
},s=>s.toLowerCase()===[...s.toLowerCase()].reverse().join(''),['level','Racecar','desk'],'Try matching letters in different cases.',
'The equality check is case sensitive. Normalize both sides before comparing.','text')
file(2,'Order','Seeing double','I catch repeat numbers, even across a crowded room.',
'Return true if any number occurs more than once.',
function repeats(a) {
  return a.some((n, i) => n === a[i+1]);
},a=>new Set(a).size!==a.length,[[3,3,1],[4,9,4],[1,2,3]],'Can equal values have something between them?',
'Only neighbors are compared. Track every value in a Set to catch distant matches.')
file(2,'Numbers','Debt collector','I total every debt and leave the credits alone.',
'Add the absolute values of all negative numbers.',
function debt(a) {
  return a.reduce((sum, n) =>
    sum - Math.min(n, 0), 0);
},a=>a.filter(x=>x<0).reduce((t,n)=>t+Math.abs(n),0),[[-5,4,-1],[],[0,6]],'Subtracting a negative value increases the total.',
'Math.min discards positive values. Subtracting each remaining debt adds its magnitude.','array',true)
file(2,'Text','Double space','No extra baggage. I remove every ordinary space.',
'Remove all spaces. Leave other characters alone.',
function tidy(s) {
  return s.replace(" ", "");
},s=>s.split(" ").join(""),['a b','a b c','abc'],'How many matches does replace change with a plain string?',
'The first space is removed and the others remain. Use replaceAll or split and join.','text')
file(2,'Order','In good order','Equal neighbors are fine by me.',
'Return true when the numbers never decrease from left to right.',
function sorted(a) {
  return a.every((v, i) =>
    i === 0 || a[i-1] <= v);
},a=>a.join()===a.slice().sort((a,b)=>a-b).join(),[[1,1,3],[2,0],[]],'The first element needs no previous neighbor.',
'Each adjacent pair is checked with <=. Empty and singleton lists have no decreases.','array',true)
file(3,'Numbers','The prime suspect','My prime detector is mathematically flawless.',
'Return true only for prime numbers. Primes are integers above 1 with just two positive divisors.',
function prime(n) {
  if (n < 2) return false;
  for (let i=2; i*i<n; i++) {
    if (n % i === 0) return false;
  }
  return true;
},n=>n>1&&Array.from({length:n-2},(_,i)=>i+2).every(i=>n%i!==0),[17,49,21],'What if a divisor is exactly the square root?',
'Using < skips the square root itself. Use i*i <= n to catch squares of primes.','integer')
file(3,'Boundaries','One pair only','Two different entries can add up to ten. Trust my search.',
'Return true if two distinct positions contain numbers that sum to 10.',
function pair(a) {
  return a.some(n => a.includes(10 - n));
},a=>a.some((n,i)=>a.slice(i+1).includes(10-n)),[[2,8],[5,1],[3,2]],'Can the search reuse the current position?',
'One 5 can match itself. Search only the remaining suffix or use a set of earlier values.')
file(3,'Order','Runner-up','I always find the second highest distinct score.',
'Return the second largest distinct number, or null when there is none.',
function silver(a) {
  a.sort((x, y) => y - x);
  return a[1] ?? null;
},a=>[...new Set(a)].sort((x,y)=>y-x)[1]??null,[[8,5,1],[4],[9,9,6]],'The top score can be shared.',
'Two winners can occupy the first two positions. Remove duplicates before sorting.')
file(3,'Text','The missing vowel','I can count vowels in any alphabet soup.',
'Count every A, E, I, O or U in either case, including repetitions.',
function vowels(s) {
  const set = new Set(s.toLowerCase());
  return [...set].filter(c =>
    "aeiou".includes(c)).length;
},s=>[...s].filter(c=>'aeiouAEIOU'.includes(c)).length,['Ocean','coffee','sky'],'Which information disappears inside a Set?',
'A Set discards repeated letters. Filter the original characters instead.','text')
file(3,'Order','The revolving door','I rotate one step to the right. Even an empty list is safe.',
'Move the final number to the front. Leave an empty list empty.',
function rotate(a) {
  return a.slice(-1).concat(a.slice(0,-1));
},a=>a.length?[a.at(-1),...a.slice(0,a.length-1)]:[],[[3,1,4],[],[7]],'Check what both slices return for an empty list.',
'The two slices are the last element and everything before it. Both slices are empty on an empty list.','array',true)
file(3,'Boundaries','Perfect balance','I know balanced round brackets when I see them.',
'Check that every closing parenthesis has an unmatched opening one before it, with none left over.',
function balanced(s) {
  let depth = 0;
  for (let c of s) {
    depth += c === "(" ? 1 : -1;
  }
  return depth === 0;
},s=>{while(s.includes('()'))s=s.replaceAll('()','');return !s},['(())',')(','(()'],'What happens if the depth goes negative, then recovers?',
'Equal counts are insufficient. Reject the first prefix whose depth becomes negative.','brackets')
file(3,'Numbers','Signed testimony','I square the numbers and return the squares in ascending order.',
'Return the sorted squares of all entries, smallest first.',
function squares(a) {
  return a.sort((a,b) => a-b)
    .map(x => x*x);
},a=>a.map(x=>x*x).sort((a,b)=>a-b),[[-5,2],[4,1,3],[-1,1]],'Does squaring preserve order across negative inputs?',
'Sort after squaring. A large negative value becomes a large positive square.')
file(3,'Boundaries','Search warrant','A sorted list, a target of five. I never miss.',
'Return true if the sorted list includes 5. All admitted lists are sorted.',
function find(a) {
  let l = 0, r = a.length - 1;
  while (l < r) {
    let m = (l + r) >> 1;
    if (a[m] < 5) l = m+1;
    else r = m;
  }
  return a[l] === 5;
},a=>a.includes(5),[[5,5,8],[],[1,2,6]],'Trace the shrinking interval until there is just one candidate.',
'The interval converges on the first possible match. The final comparison also handles an empty list.','sorted',true)
export const domains={
  text:'JSON string · up to 24 printable ASCII characters',
  brackets:'JSON string of up to 24 parentheses, like "()"',
  integer:'Integer from −99 to 99',age:'Age from 0 to 99',
  array:'List of up to 10 integers from −99 to 99',
  sorted:'Sorted list of up to 10 integers from −99 to 99',
  nonempty:'List of 1–10 integers from −99 to 99'
}
export function valid(c,x){
  const int=n=>Number.isInteger(n)&&Math.abs(n)<=99
  switch(c.domain){
    case 'text':return typeof x==='string'&&/^[ -~]{0,24}$/.test(x)
    case 'brackets':return typeof x==='string'&&/^[()]{0,24}$/.test(x)
    case 'age':return int(x)&&x>=0
    case 'integer':return int(x)
    default:return Array.isArray(x)&&x.length<=10&&x.every(int)&&
      (c.domain!=='nonempty'||x.length>0)&&(c.domain!=='sorted'||x.every((n,i)=>!i||x[i-1]<=n))
  }
}
export function execute(c,x){
  if(!valid(c,x))throw Error(domains[c.domain])
  const copy=()=>Array.isArray(x)?x.slice():x
  const actual=JSON.stringify(c.fn(copy())),expected=JSON.stringify(c.oracle(copy()))
  return {actual,expected,broken:actual!==expected}
}
// Each hearing includes one or two valid implementations. The opponent samples
// error probabilities from Beta posteriors, then selects an unseen matching case.
export const shuffle=xs=>{
  const a=xs.slice()
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a
}
export function drawCase(used,profile,cleanRounds){
  if(!used.length)return cases[0]
  const i=used.length,level=i<2?1:i<5?2:3
  const pool=shuffle(cases.filter(c=>!used.includes(c.id)&&c.level===level&&c.sound===cleanRounds.includes(i)))
  const gamma=n=>Array.from({length:n+1},()=>-Math.log(1-Math.random())).reduce((x,y)=>x+y)
  const samples={}
  for(const c of pool){
    const {miss=0,hit=0}=profile[c.topic]||{}
    const a=gamma(miss),b=gamma(hit)
    samples[c.topic]??=a/(a+b)
  }
  return pool.sort((a,b)=>samples[b.topic]-samples[a.topic])[0]
}
