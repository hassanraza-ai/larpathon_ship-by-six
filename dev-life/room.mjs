// Keep hotspots registered to a 2:1 scene at every size, including portrait.
const desk=document.querySelector('#desk'), art=document.querySelector('#art')
const ctx=art.querySelector('canvas').getContext('2d')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
export function layout(){
  const w=desk.clientWidth,h=desk.clientHeight
  const card=document.querySelector('#quest')
  const open=card.offsetTop
  // Place the desk just above the mission card. On phones, crop the side walls.
  const compact=w<=(h-55)*.72 && w<=540
  desk.classList.toggle('portrait',compact)
  const height=compact? Math.min(w*.92,open-72) : Math.min(Math.max(w/2,open/.74),Math.max(w/2,w*1.04))
  const shortcut=document.querySelector('#shortcuts')
  shortcut.style.top=Math.min(open-60,(height+open-50)/2)+'px'
  const width=height*2
  const left=Math.max(w-width,Math.min(0,w*.5-width*(w/height<1.3?.578:.5)))
  const top=compact?0:Math.min(0,Math.max(h-height, open-height*.74))
  Object.assign(art.style,{width:width+'px',height:height+'px',left:left+'px',top:top+'px'})
}
new ResizeObserver(layout).observe(desk)
new ResizeObserver(layout).observe(document.querySelector('#quest'))
export function light(time){
  const evening=Math.max(0,(time-320)/220)
  art.querySelector('img').style.filter='brightness('+(1-.21*evening)+') hue-rotate('+(-19*evening)+'deg) saturate('+(1+evening*.1)+')'
}
const dots=Array.from({length:42},()=>[240+Math.random()*522,35+Math.random()*185,Math.random()*10])
let last=0,hearts=0
export function pet(){hearts=performance.now()+2200}
function ambient(t){
  requestAnimationFrame(ambient)
  if(t-last<80||document.hidden||reduce.matches||!document.querySelector('#game').hidden||document.querySelector('dialog').open)return
  last=t
  const q=t/1000
  ctx.clearRect(0,0,888,444)
  function rect(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(Math.floor(x),Math.floor(y),w,h)}
  // Cursor, PC lights, drifting motes and rising steam.
  if(t%1100<590)rect(466,263,4,6,'#75faff')
  for(let i=0;i<4;i++)rect(574+i*5,235,3,3,(Math.floor(q*2)+i)%3?'#7775ff66':'#68f9ed')
  for(const [x,y,phase] of dots){
    const a=Math.sin(phase+q*1.8)
    if(a>.42)rect(x+9*Math.cos(phase+q*.38),y+10*Math.sin(phase+q*.7),2,2,'rgba(255,241,179,'+(a-.42)+')')
  }
  for(let i=0;i<18;i++){
    const phase=(q*.55+i/18)%1
    rect(605+Math.sin(phase*8+q*3)*4,283-phase*31,3,3,'rgba(255,239,219,'+(.36-phase*.36)+')')
  }
  for(let i=0;i<3;i++){
    const x=241+(q*20%558)-i*14, y=71+Math.sin(q*.7)*5+i*6
    if(x<247||x>766)continue
    const wing=Math.sin(q*6+i)>.25?-1:1
    rect(x,y,4,2,'#663458')
    rect(x-2,y+wing*2,3,2,'#663458')
    rect(x+3,y+wing*2,3,2,'#663458')
  }
  if(t<hearts){
    const progress=1-(hearts-t)/2200
    ;['0110110','1111111','1111111','0111110','0011100','0001000'].forEach((row,y)=>{
      for(let x=0;x<7;x++)if(+row[x])rect(705+3*x+Math.sin(progress*10)*4,183+3*y-progress*38,3,3,'#ff6b94')
    })
  }
}
requestAnimationFrame(ambient)
