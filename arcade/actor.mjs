// A small articulated character rig. The eyes, mouth, head and wrists all
// move in their own local coordinate systems, driven by play and audio cues.
export function actor(canvas){
 const c=canvas.getContext('2d'),PI=Math.PI,ink='#181525',cream='#ffefbd',gold='#ffcd33',red='#eb3a26'
 const {cos,sin}=Math
 const push=(x,y,a=0)=>{c.save();c.translate(x,y);c.rotate(a)}
 const pop=()=>c.restore()
 const draw=(f,w=5,s=ink)=>{if(f){c.fillStyle=f;c.fill()}if(w){c.lineWidth=w;c.strokeStyle=s;c.stroke()}}
 const rect=(x,y,w,h,r,f,l,s)=>{c.beginPath();c.roundRect(x,y,w,h,r);draw(f,l,s)}
 const dot=(x,y,r,f,l,s)=>{c.beginPath();c.arc(x,y,r,0,2*PI);draw(f,l,s)}
 const path=(ps,f,l,s)=>{c.beginPath();for(const p of ps)c.lineTo(...p);if(f)c.closePath();draw(f,l,s)}
 const line=(pts,color,width)=>path(pts,null,width,color)
 c.lineJoin='round';c.lineCap='round'
 const sparks=[]
 let pain=-10,grin=-10,focus=0,voice=0,last=0,hitSide=1
 const pulse=(good,t,side)=>{
  if(good){
    pain=t;hitSide=side>0?-1:1
    for(let i=0;i<26;i++){
      const a=Math.random()*PI*2,v=140+Math.random()*260
      sparks.push({x:300+cos(a)*130,y:233+sin(a)*105,vx:v*cos(a),vy:v*sin(a)-40,t})
    }
  }else grin=t
 }
 function hand(x,y,a,d,angry){
  push(x,y,a);c.scale(d,1)
  rect(-38,-12,78,78,12,'#3a354a',8)
  rect(-35,-34,72,67,16,'#f0b667',7)
  for(let i=0;i<4;i++){
   const y0=(i===0&&angry)?-81:-40+Math.abs(1.7-i)*4
   rect(-43+i*21,y0,22,-y0+3,8,cream,4)
   rect(-40+i*21,-20,16,11,4,'#f1af58',1)
  }
  push(28,11,-.68);rect(-12,-25,29,50,12,cream,5);pop()
  pop()
 }
 function paint(t,mood,level,look,speaking){
  const hurt=t-pain,smug=t-grin,stun=hurt<.68||mood==='ko'
  const frame=Math.min(.1,t-last);last=t
  focus+=(look-focus)*Math.min(1,frame*7)
  voice+=((speaking?.4+.6*Math.abs(sin(t*17)):0)-voice)*Math.min(frame*28,1)
  const shake=stun?Math.max(0,1-hurt/.6):0
  const upset=mood==='low',happy=mood==='happy',cold=mood==='cold'
  const bob=sin(t*2.7)*5,tilt=.05*sin(t*1.9)+focus*.065+shake*.26*hitSide
  c.clearRect(0,0,600,660)
  // Silhouette, lapels, shirt, tie and brass pin.
  push(300+shake*38*hitSide,334+bob*.35)
  path([[-203,250],[-190,107],[-151,54],[-43,19],[41,19],[164,60],[194,115],[206,260]],'#262539',9)
  path([[-176,218],[-162,100],[-141,75],[-100,60],[-133,128],[-151,207]],'#484761',0)
  path([[-89,35],[0,234],[87,35]],cream,7)
  path([[-22,72],[23,72],[39,218],[3,249],[-36,220]],'#b72327',6)
  path([[-27,73],[-46,26],[49,26],[25,73]],red,6)
  path([[-13,82],[-2,82],[0,202],[-23,211]],red,0)
  for(const dir of [-1,1]){
   push(0,0);c.scale(dir,1)
   path([[72,25],[134,52],[96,100],[125,110],[0,256]],'#393b52',6)
   line([[78,38],[115,56],[97,74]],'#6b6a80',5)
   pop()
  }
  dot(103,129,14,gold,4);line([[98,129],[108,129]],ink,4)
  pop()
  // CRT and sprung antenna.
  push(300+shake*43*hitSide+focus*16,238+bob-shake*34+(mood==='ko'?32:0),tilt+(stun?.12:smug<1.1?-.14:0))
  line([[0,-103],[4+sin(t*5)*8,-151],[24+sin(t*5)*13,-179]],ink,12)
  dot(24+sin(t*5)*13,-179,17,red,6);dot(20+sin(t*5)*13,-185,5,'#ffde79',0)
  for(const side of [-1,1]){
   rect(side*181-20,-47,42,99,18,'#e99a37',7)
   line([[side*195,-28],[side*195,23]],'#844326',6)
  }
  rect(-183,-120,366,261,54,'#c87940',10)
  rect(-183,-126,365,250,51,cold?'#9beaff':cream,8)
  rect(-165,-103,330,203,48,'#482335',6)
  rect(-154,-95,308,181,40,cold?'#16314a':'#181320',4)
  c.save();c.clip()
  for(let y=-90;y<96;y+=7)line([[-158,y],[158,y]],'#ffb38210',3)
  path([[-154,-87],[33,-96],[-141,-39]],'#ffffff12',0)
  const neon=cold?'#86fff5':stun?'#ff7252':gold
  c.shadowColor=neon;c.shadowBlur=13
  for(const d of [-1,1]){
   push(d*70+focus*16,-31);c.scale(d,1)
   if(stun){
    line([[-24,-18],[23,18]],neon,13);line([[-24,18],[23,-18]],neon,13)
   }else if(happy||smug<1){
    line([[-27,6],[0,-15],[27,6]],neon,12)
   }else if((t%3.7)<.13){
    line([[-24,0],[24,0]],neon,7)
   }else if(upset||cold){
    dot(0,0,20,neon,0);dot(-1,2,10,ink,0)
    line([[-30,-33],[21,-18]],neon,7)
   }else{
    path([[-37,-3],[36,-31],[18,13],[-24,13]],neon,0)
    rect(-10,-2,13,14,1,ink,0)
    line([[-31,-17],[34,-42]],neon,7)
   }
   pop()
  }
  if(stun||upset||cold){
    if(stun)rect(-22,17,44,32+voice*14,14,neon,0)
    else line([[-48,43],[-29,29],[29,29],[48,43]],neon,11)
  }else{
    const yy=48+voice*21
    path([[-73,12],[-30,25],[42,22],[76,8],[50,yy-7],[8,yy+3],[-40,yy-5]],neon,0)
    c.shadowBlur=0
    for(let j=-2;j<=2;j++)line([[j*20,23],[j*18,yy]],ink,3)
    if(voice>.2)rect(-43,32,89,voice*23,8,ink,0)
  }
  c.restore()
  for(let i=0;i<4;i++)dot(82+i*15,112,4.3,ink,0)
  pop()
  // Judge's bench, animated clenched fists and impact sparks.
  rect(-9,528,618,160,2,'#8a351d',7)
  for(let i=0;i<7;i++)rect(10+i*87,556,70,96,4,'#542331',4)
  rect(-10,519,620,30,4,'#ce6330',6)
  line([[0,526],[600,526]],'#ffb945',5)
  for(const d of [-1,1]){
    hand(300+d*(stun?203:164),stun?246+sin(t*16)*14:smug<1?353+bob:478+sin(4*t+d)*6,d*(stun?.32:-.12),d,smug<1)
  }
  if(upset&&!stun){
    for(let i=0;i<2;i++){
      const y=193+(t*95+i*60)%130
      path([[485,y],[476,y+16],[480,y+23],[490,y+23],[494,y+16]],'#75e4ff',3)
    }
  }
  for(let i=sparks.length-1;i>=0;i--){
    const p=sparks[i],dt=t-p.t
    if(dt>.54){sparks.splice(i,1);continue}
    push(p.x+p.vx*dt,p.y+p.vy*dt+290*dt*dt,dt*15)
    const r=16*(1-dt/.54)
    path([[0,-r],[r*.25,-r*.3],[r,0],[r*.25,r*.25],[0,r],[-r*.28,r*.27],[-r,0],[-r*.26,-r*.22]],i%2?gold:'#fffddd',1)
    pop()
  }
 }
 return {paint,pulse}
}
