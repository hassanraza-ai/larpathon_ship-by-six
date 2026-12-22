import {W,H,essentials,clamp} from './sea.mjs'
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d')
const sprite=new Image()
sprite.src='assets/islands.webp'
const PI=Math.PI,TAU=2*PI,cos=Math.cos,sin=Math.sin,ink='#072c48',cream='#fffcf0'
const rand=(n)=>Math.abs(sin(n*765.32)*325.7)%1
let vertical=false,T=0,parts=[],glints=[],lastSplash=0
function xy({x,y}){return vertical?[y,x]:[x,y]}
export function location(e){
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
  return vertical?{x:y*W,y:x*H}:{x:x*W,y:y*H}
}
function fill(color,stroke,width=2){
  if(color){c.fillStyle=color;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function oval(x,y,rx,ry,color,stroke,w){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);fill(color,stroke,w)
}
function box(x,y,w,h,r,col,st,l){
  c.beginPath();c.roundRect(x,y,w,h,r);fill(col,st,l)
}
function line(arr,col,width){
  c.beginPath();for(const p of arr)c.lineTo(...p)
  fill(null,col,width)
}
function label(txt,x,y,size,bg=ink,fg=cream){
  c.font=size+'px Lilita'
  const w=c.measureText(txt).width+18
  x=clamp(x,w/2+4,(vertical?H:W)-w/2-4)
  box(x-w/2,y-size*.7,w,size*1.43,9,bg)
  c.fillStyle=fg;c.fillText(txt,x,y+1)
}
function star(x,y,r,color){
  c.beginPath()
  for(let i=0;i<10;i++){
    const a=i*PI/5-PI/2,d=i%2?r*.49:r
    c.lineTo(x+d*cos(a),y+d*sin(a))
  }
  c.closePath();fill(color,'#a35419',1.2)
}
function water(w,h){
  const g=c.createLinearGradient(0,0,w*.5,h)
  g.addColorStop(0,'#50e2cf');g.addColorStop(.36,'#16c6d5');g.addColorStop(.78,'#039cc7');g.addColorStop(1,'#067ebe')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let i=0;i<210;i++){
    const x=rand(i+2)*w+8*sin(T*.38+i*5),y=rand(i+251)*h+3*cos(T*.7+i),r=rand(i+40)*17+3
    c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x-r*.4,y+4,x,y);c.quadraticCurveTo(x+r*.6,y-3,x+r,y)
    fill(null,i%4?'#d3ffff3d':'#007aa733',rand(i+13)*3+1)
    if(i%6===1){
      const s=sin(T*1.9+i*83)
      if(s>0){line([[x-4*s,y],[x+4*s,y]],'#ffffffb0',1.9);line([[x,y-6*s],[x,y+6*s]],'#ffffffbc',1.5)}
    }
  }
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    const x=((j*350+T*18)%(w+140))-65+i*21,y=h*(.2+.35*j)+12*sin(j+T*.6+i*.9)
    oval(x,y,7,3,'#004e821e')
    line([[x-10,y-2],[x-8,y],[x-10,y+2]],'#004e8222',2)
  }
}
function island(o){
  const [x,y]=xy(o),r=o.r
  const g=c.createRadialGradient(x,y,r*.6,x,y,r+41)
  g.addColorStop(0,'#9bf9bfdd');g.addColorStop(.68,'#58f7d9a8');g.addColorStop(1,'#54f8da00')
  oval(x,y,r+42,r+42,g)
  for(let i=0;i<2;i++){
    const a=(T*.36+i*.5)%1
    c.globalAlpha=.58*(1-a);c.setLineDash([19,8,7,13]);oval(x,y+2,r+a*22,r+a*20,null,cream,2.3);c.setLineDash([])
  }
  c.globalAlpha=1
  oval(x+3,y+8,r*.98,r*.96,'#06597c66')
  if(sprite.naturalWidth){
    const [sx,sy]=[[65,50],[677,44],[49,663],[655,652]][o.type]
    c.drawImage(sprite,sx,sy,523,545,x-r*1.08,y-r*1.19,2.16*r,2.25*r)
  }else oval(x,y,r,r,'#ffdc86',cream,5)
}
function port(s){
  const [x,y]=xy(s.port),open=essentials(s)===3
  island({x:s.port.x+86,y:s.port.y,r:61,type:1})
  c.save();c.translate(x,y);if(vertical)c.rotate(PI/2)
  for(const sign of [-1,1]){
    c.save();c.scale(1,sign)
    box(-21,49,90,16,4,'#9b461e',ink,2.5)
    for(let i=0;i<7;i++)box(-20+i*12,48,11.5,14,2,'#e7994e','#8c4524',1)
    for(const i of [-17,52])oval(i,55,6.8,6.8,'#ffcc7d',ink,2)
    c.restore()
  }
  c.restore()
  const r=44+3*sin(T*3)
  c.setLineDash([7,8]);c.lineDashOffset=-T*9
  oval(x,y,r,r,open?'#dcff6f70':'#007e9b55',open?'#fff96d':'#ffffffcf',3)
  c.setLineDash([]);c.lineDashOffset=0
  label(open?'DOCK!':'PORT',x,y,vertical?21:19,open?'#ffde3f':ink,open?ink:cream)
}
function crate(x,y,extra,scale=1,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale)
  const dark=extra?'#a02f87':'#a85712',face=extra?'#ff79c6':'#ffbe1e',light=extra?'#ffc0e3':'#fff187'
  box(-20,-18,40,40,6,dark,ink,2.8)
  box(-20,-22,40,39,5,face,ink,2.5)
  box(-16,-18,32,31,3,face,dark,1.5)
  for(const i of [-1,1]){
    line([[-14,13*i-2],[14,-13*i-2]],dark,5)
    line([[-14,13*i-3],[14,-13*i-3]],light,2)
  }
  line([[-16,-19],[15,-19]],light,2.2)
  if(extra){
    oval(0,-2,11,11,'#ae2880')
    line([[-6,-2],[6,-2]],cream,4);line([[0,-8],[0,4]],cream,4)
  }else star(0,-2,14,cream)
  c.restore()
}
function cargo(i){
  const [x,y]=xy(i),d=sin(T*2.6+i.id*6.96),e=i.extra,sz=e?.87:1.13
  oval(x,y+13,28*sz,13*sz,'#05427050','#eaffffbb',1.5)
  if(!e){
    const r=32+d*3
    oval(x,y,r,r,'#ffde3b33','#fff399a3',3)
  }
  crate(x,y+3*d,e,sz,d*.1)
  label(i.name,x,y-34-(!e?8:0)+3*d,(vertical?20:17)+(e?0:3),e?'#692554':ink,e?'#ffe4f1':'#ffdf60')
}
function tug(b,boost,ghost=false){
  const [x,y]=xy(b),a=vertical?PI/2-b.angle:b.angle
  c.save();c.translate(x,y);c.rotate(a)
  if(ghost)c.globalAlpha=.37
  // Foam, hull, wooden deck, tire fenders, wheelhouse and funnel.
  oval(-4,4,37,22,'#05567466')
  for(const side of [-1,1]){
    c.beginPath();c.moveTo(23,0);c.quadraticCurveTo(19,side*27,-33,side*(23+sin(T*9)))
    fill(null,'#ffffffbc',boost?8:3)
  }
  if(boost)oval(-25,0,30,12,'#ffe473')
  c.beginPath();c.moveTo(-24,-15);c.bezierCurveTo(0,-24,23,-18,32,0);c.bezierCurveTo(22,18,0,24,-24,15);c.quadraticCurveTo(-32,0,-24,-15)
  fill('#ff4627',ink,3)
  c.beginPath();c.moveTo(-21,-10);c.quadraticCurveTo(16,-18,26,0);c.quadraticCurveTo(15,18,-21,10);c.closePath();fill('#e09149','#ffe995',2)
  for(const side of [-1,1])for(const xx of [-14,10])oval(xx,side*17,5.5,3.5,'#394263','#101f35',2.4)
  box(-7,-13,23,26,6,cream,ink,2)
  box(6,-10,8,20,4,'#1c6995',ink,1.5)
  line([[7,0],[14,0]],'#ffedb1',2)
  box(-11,-11,18,22,4,'#ef432a',ink,1.8)
  line([[-8,-8],[4,-8]],'#ffa962',2.6)
  oval(-15,0,7.5,7.5,'#f13d1d',ink,2)
  oval(-16,0,5,5,'#21233b')
  oval(1,0,3,3,'#ffdb46',ink,1)
  c.restore()
}
export function splash(obj,type){
  const [x,y]=xy(obj)
  if(type==='reset'){parts=[];glints=[];return}
  for(let j=0;j<18;j++){
    const a=Math.random()*TAU,d=40+Math.random()*102
    parts.push({x,y,dx:cos(a)*d,dy:sin(a)*d,life:.63,born:T,color:type==='cut'?'#ff98cd':j%2?cream:'#ffda32',r:2+Math.random()*4})
  }
  if(type!=='bump')glints.push({x,y,msg:type==='cut'?'CUT!   BOOST':obj.extra?'+300   HEAVY':obj.name+' ✓',born:T})
}
function effects(s){
  const b=s.boat
  if(T-lastSplash>.04&&Math.hypot(b.vx,b.vy)>13){
    lastSplash=T
    const [x,y]=xy(b),a=vertical?PI/2-b.angle:b.angle
    for(const d of [-1,1]){
      const r=Math.random()*12+6
      parts.push({x:x-24*cos(a)+d*r*sin(a),y:y-24*sin(a)-d*r*cos(a),dx:d*13*sin(a),dy:-d*13*cos(a),life:.73,born:T,color:s.boost?'#ffe775':'#efffff',r:Math.random()*5+3})
    }
  }
  parts=parts.filter(p=>T-p.born<p.life)
  for(const p of parts){
    const dt=T-p.born;c.globalAlpha=.86*(1-dt/p.life)
    oval(p.x+dt*p.dx,p.y+dt*p.dy,p.r,p.r,p.color)
  }
  c.globalAlpha=1
}
export function draw(s,t,route,trail){
  vertical=matchMedia('(max-aspect-ratio:1/1)').matches
  const w=vertical?H:W,h=vertical?W:H
  if(canvas.width!==w*2){canvas.width=w*2;canvas.height=h*2}
  T=t;c.setTransform(2,0,0,2,0,0);c.lineJoin='round';c.lineCap='round';c.textAlign='center';c.textBaseline='middle'
  water(w,h)
  for(const o of s.islands)island(o)
  port(s)
  if(route?.length){
    c.setLineDash([2,13]);c.lineDashOffset=-T*15
    const path=[s.boat,...route].map(xy)
    line(path,'#00587770',7);line(path,'#edffffe6',4)
    c.setLineDash([]);c.lineDashOffset=0
  }
  for(const i of s.items)if(i.state==='sea')cargo(i)
  effects(s)
  if(trail?.length&&s.phase==='sailing'){
    const index=Math.floor(s.elapsed*10),p=trail[index],q=trail[index+1]
    if(p&&q)tug({x:p[0],y:p[1],angle:Math.atan2(q[1]-p[1],q[0]-p[0])},false,true)
  }
  let prev=s.boat
  for(const i of s.tow){
    const points=[xy(prev),xy(i)]
    line(points,'#532c21',5);line(points,'#ffcf78',2.6);prev=i
  }
  for(const i of s.tow)crate(...xy(i),i.extra,.69,sin(T*3+i.id)*.12)
  tug(s.boat,s.boost>0)
  if(s.phase==='ready'){
    const [x,y]=xy(s.boat);label('YOU',x,y-50+sin(t*4)*3,19,cream,ink)
  }
  glints=glints.filter(g=>T-g.born<1)
  for(const g of glints){
    c.globalAlpha=Math.min(1,(1-T+g.born)*3)
    label(g.msg,g.x,Math.max(21,g.y-(T-g.born)*49-26),20,cream)
  }
  c.globalAlpha=1
}
