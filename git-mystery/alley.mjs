// One block per halving of the search interval.
export function alley(canvas){
 const c=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 let position=0,target=0,last=0,jump=0,action=0,status='',running=false,rank=0
 const {sin,cos}=Math
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const disk=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()}
 const path=(points,color,width=0)=>{
   c.beginPath()
   for(const [x,y] of points)c.lineTo(x,y)
   if(width){c.lineWidth=width;c.lineJoin=c.lineCap='round';c.strokeStyle=color;c.stroke()}
   else{c.fillStyle=color;c.fill()}
 }
 const ink='#0b191e',gold='#ffb23c',brown='#b5612d',light='#fdd69a'
 function marlow(time,run,cry){
  const t=reduced?0:time
  const swing=sin(t*17)*(run?9:0)
  c.save()
  c.translate(0,cry?-5:run?-Math.abs(swing*.33):sin(t*2.6)*1.4)
  c.strokeStyle=ink;c.lineWidth=6;c.lineCap='round'
  c.beginPath();c.moveTo(-4,-15);c.bezierCurveTo(-34,-4,-35,-22+sin(t*4)*6,-31,-23+sin(t*4)*6);c.stroke()
  for(const d of [-1,1]){
   const x=5*d+swing*d
   path([[d*5,-15],[x,-5],[x+5,-5]],ink,7)
   path([[d*5,-14],[x,-6]],'#345056',3)
  }
  path([[-10,-31],[9,-29],[14,-11],[-16,-11]],brown)
  path([[3,-32],[10,-28],[14,-12],[3,-12]],gold)
  path([[-9,-29],[-4,-25],[-9,-18],[-14,-21]],'#da803d')
  path([[6,-25],[11,-19],[cry?23:17,cry?-39:-21+swing*.5]],ink,6)
  path([[4,-25],[11,-19]],gold,5)
  c.save()
  c.rotate(cry?-.14:.04*sin(t*3))
  path([[-13,-47],[-10,-63],[0,-50],[14,-63],[17,-40]],ink)
  disk(2,-40,17,ink)
  path([[-13,-47],[-11,-57],[-5,-48]],'#db8436')
  path([[7,-49],[13,-57],[15,-46]],'#db8436')
  path([[-15,-49],[-12,-61],[-2,-58],[10,-60],[15,-48]],'#da8435')
  rect(-15,-53,30,5,'#6f3827')
  path([[-23,-47],[15,-49],[23,-44],[-21,-44]],gold)
  for(let x of [-1,12]){
    if(t%4.8<.2)rect(x-3,-40,6,1,gold)
    else{disk(x,-40,3.5,gold);rect(x,-43,2,6,ink)}
  }
  path([[5,-36],[11,-36],[8,-33]],'#ff967c')
  for(const d of [-1,1])for(let i=0;i<2;i++)path([[7+d*5,-34],[7+d*16,-37+8*i]],light,.9)
  c.restore()
  // Magnifying glass
  const gy=cry?-42:-24+swing*.5
  disk(22,gy,8,light);disk(22,gy,6,'#214752');disk(24,gy-2,2,'#a2e3d3')
  c.restore()
 }
 function draw(ms){
   if(canvas.offsetWidth===0||document.hidden){running=false;return}
   const t=reduced?2:ms*.001,dt=Math.max(0,Math.min(50,ms-last));last=ms
   const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2)
   if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
   }
   c.setTransform(dpr,0,0,dpr,0,0)
   const sky=c.createLinearGradient(0,0,0,h)
   sky.addColorStop(0,'#091d27');sky.addColorStop(.88,['#396473','#584055','#855336','#b06e43'][rank])
   rect(0,0,w,h,sky)
   disk(w*.72,h*.36,17,'#ffdc8c')
   for(let i=0;i<=w/36+1;i++){
    const x=i*36-(position*26)%36,y=10+(i*31+17*rank)%41
    rect(x,y,33,h-y,'#12303a')
    for(let k=0;k<3;k++)for(let j=0;j<4;j++)if((k+i*7+j*2)%4===1)rect(x+4+k*10,y+5+j*10,5,5,j%2?'#ffc166':'#5b8785')
   }
   rect(0,h-12,w,12,'#0e2229');rect(0,h-13,w,2,'#98734a')
   const moving=Math.abs(target-position)>.005
   position+=reduced?target-position:(target-position)*(1-Math.exp(-dt/133))
   const x=42+(w-110)*position
   const horizon=h-12
   const step=(w-110)/7
   for(let i=0;i<8;i++)rect(41+step*i,h-8,6,3,i/7<=target?gold:'#557178')
   const elapsed=(ms-action)/1000
   const hop=reduced?0:Math.max(0,sin(Math.min(1,(ms-jump)/430)*Math.PI))*8
   c.save();c.translate(x,horizon-hop);c.scale(.98,.98);marlow(t,moving,elapsed<.85&&!moving);c.restore()
   const bx=w-39,by=horizon-31+sin(t*4)*4
   c.save();c.translate(bx,by)
   if(target===1)c.rotate(.33*sin(t*12))
   for(let d of [-1,1]){
    path([[0,-7],[9*d,-16],[13*d,-16]],'#ff9570',2)
    for(let i=-1;i<=1;i++)path([[8*d,5*i],[14*d,(6*i+sin(t*16)*2)]],'#ee8359',2)
   }
   disk(0,1,11,'#ff623e');rect(-8,-5,16,8,ink)
   for(let d of [-1,1])rect(4*d-1,-3,2,4,'#ffd97b')
   c.restore()
   if(target===1){
     rect(bx-18,horizon-54,36,3,light)
     for(let k=-2;k<=2;k++)rect(bx+k*8,horizon-54,2,54,light)
   }
   for(let i=0;i<w/7;i++){
    const y=(i*71+t*124)%h,x=(i*97-y*.33)%w
    path([[x,y],[x-2,y+6]],'#cfeafd36',.9)
   }
   if(status&&elapsed<1.3){
     c.save()
     c.globalAlpha=Math.max(0,Math.min(1,(1.3-elapsed)*4))
     c.font='800 12px M,monospace'
     const width=c.measureText(status).width+20
     const ox=x+width<w-70?x+32:Math.max(5,x-width-34),oy=16-Math.min(1,elapsed)*7
     rect(ox,oy,width,22,light)
     c.fillStyle=ink;c.fillText(status,ox+10,oy+15)
     c.restore()
   }
   if(!reduced)requestAnimationFrame(draw);else running=false
 }
 function wake(){if(!running&&canvas.offsetWidth){running=true;requestAnimationFrame(draw)}}
 document.addEventListener('visibilitychange',wake)
 window.addEventListener('resize',wake)
 return (s,line='')=>{
   if(!s.tests.length)position=0
   target=Math.log2(s.size/(s.high-s.low))/Math.log2(s.size)
   rank=Math.log2(s.size)-4
   status=line;action=jump=performance.now()
   wake()
 }
}
