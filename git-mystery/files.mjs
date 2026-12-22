export const crimes=[
 {title:'The midnight fare',story:'A taxi receipt reads $12 for a $21 ride. The meter worked yesterday. One change broke every later build.',test:'fare(21)',good:'$21',bad:'$12',
 edits:['return "$" + reverse(digits)','cab.paint = "midnight"','const city = "Old Town"'],why:'Reversing the digits made 21 turn into 12. The taxi’s paint and city label have no effect on the fare.'},
 {title:'The locked lobby',story:'The Grand Hotel refuses guests aged exactly 18. The sign still says “18 and over.”',test:'canEnter(18)',good:'true',bad:'false',
 edits:['return age > 18','hotel.name = "Grand"','floor = Math.ceil(room / 100)'],why:'The new comparison excludes the boundary. Restoring age >= 18 opens the door to every eligible guest.'},
 {title:'The empty vault',story:'A ledger with three deposits shows only the first two in its total. Someone changed the accounting code.',test:'total([3, 4, 8])',good:'15',bad:'7',
 edits:['amounts = amounts.slice(0, -1)','currency = "USD"','ledger.sortBy = "date"'],why:'The slice stops one element before the end. The final deposit of eight vanished from the total.'},
 {title:'A ghost in the wires',story:'The telephone exchange lost its first subscriber. Everyone else can still receive a call.',test:'listed("Ada", ["Ada", "Lin"])',good:'true',bad:'false',
 edits:['return names.indexOf(name) > 0','ring.volume = 4','calls.sort(byTime)'],why:'The first name lives at position zero. Check indexOf(name) >= 0 so only a missing entry is rejected.'},
 {title:'Double exposure',story:'The darkroom prints one photo for every unique name. The latest batch should contain three prints, including duplicates.',test:'prints(["A","A","B"])',good:'3',bad:'2',
 edits:['queue = [...new Set(queue)]','frame.color = "sepia"','batch.label = "night"'],why:'A Set removes duplicate entries. The second copy of A disappeared before the print job could run.'},
 {title:'The case of the missing zero',story:'A train leaves from platform zero, but the departures board tells passengers the platform is unknown.',test:'platform(0)',good:'0',bad:'unknown',
 edits:['return number || "unknown"','arrival = time + delay','board.font = "bold"'],why:'Zero is falsy. Use number ?? "unknown" to preserve a valid platform number.'}
]
export function openCase(round,secret){
 const size=2**(round+4)
 return {size,secret:secret??1+Math.floor(Math.random()*size),low:0,high:size,tests:[],left:round+4+(round<2?1:0)}
}
export function probe(s,n){
 if(!Number.isInteger(n)||n<=s.low||n>=s.high||!s.left)return null
 const bad=n>=s.secret
 if(bad)s.high=n
 else s.low=n
 s.tests.push({n,bad})
 s.left--
 return bad
}
export const halfway=s=>Math.floor((s.low+s.high)/2)
export const format=n=>'#'+String(n).padStart(3,'0')

// Either of the two central builds minimizes the worst case for an odd range.
export function carefulProbe(s,n,usedHint){
 const left=n-s.low,right=s.high-n
 const bad=probe(s,n)
 if(bad===null)return null
 const precise=Math.abs(left-right)<=1&&!usedHint
 s.chain=precise?(s.chain||0)+1:0
 const extra=s.chain===3&&!s.earned
 if(extra){s.earned=true;s.left++}
 return {bad,precise,extra,eliminated:left+right-(s.high-s.low)}
}
