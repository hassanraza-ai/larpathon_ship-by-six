// Shared integer-grid scenery and sprites. Coordinates are logical game pixels.
export function rect(g,x,y,w,h,c){
  g.fillStyle=c
  g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
export function glow(g,x,y,r,c){
  const grad=g.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,c); grad.addColorStop(1,'transparent')
  rect(g,x-r,y-r,r*2,r*2,grad)
}
export function sprite(g,rows,x,y,colors,k=1){
  for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
    const color=colors[rows[j][i]]
    if(color)rect(g,x+i*k,y+j*k,k,k,color)
  }
}
const shell=[
'..........KKKKK..........',
'.....KK..KwwwwwK..KK.....',
'....KyyKKwwwwwwwKKyyK....',
'..KKKooKwwwwwwwwwKooKKK..',
'.KwwwwwwKKKKKKKKKKwwwwwK.',
'KwwwwwsKxxxxxxxxxxKswwwwK',
'KssssssKxxggxxggxxKsssssK',
'.KKKKKsKxxggxxggxxKsKKKK.',
'.....KsKxxxxxxxxxxKsK....',
'......KssKKKKKKKKssK.....',
'.......KKswwwwwwsKK......',
'........KKKKKKKKK........']
const box=[
'KKKKKKKKKKK','KyywwwyyyoK','KyyooyyyyoK','KoooooooooK','KoyyyooyyoK','KoyyoooyyoK','KoooooooooK','KKKKKKKKKKK']
const palette={K:'#241836',x:'#34295e',g:'#63fed8',y:'#ffc94d',o:'#d87431',s:'#9c8edd',w:'#fff6de'}
export function drone(g,x,y,t,k=1,carrying=true,style=0,tilt=0){
  const c={...palette}
  if(style%3===1){c.w='#ffe67f';c.s='#ff8c4d';c.g='#fff584'}
  if(style%3===2){c.w='#92fff0';c.s='#40abc8';c.g='#ff87be'}
  if(t%4.8>4.62)c.g=c.x
  g.save()
  g.translate(Math.round(x),Math.round(y));g.rotate(tilt);g.scale(k,k)
  for(const side of [-1,1]){
    const cx=side*9
    const len=3+Math.abs(Math.sin(t*57+side*4))*5
    rect(g,cx-1,-8,2,4,c.K)
    rect(g,cx-len,-9,len*2,2,c.K)
    rect(g,cx-len,-9,len*2,1,'#ffefd0')
    rect(g,cx-1,-10,2,1,c.K)
    rect(g,cx-2,3,4,2,c.K)
    rect(g,cx-1,5,2,2+Math.sin(t*37+side)*1.5,c.g)
  }
  if(carrying){
    rect(g,-4,4,1,6,c.K);rect(g,4,4,1,6,c.K)
    sprite(g,box,-5,9,c)
  }
  sprite(g,shell,-12,-5,c)
  if(t%4.8>4.62){
    rect(g,-2,3,2,1,palette.g);rect(g,2,3,2,1,palette.g)
  }
  g.restore()
}
export function star(g,x,y,r,c){
  rect(g,x-r,y,r*2+1,1,c)
  rect(g,x,y-r,1,r*2+1,c)
  if(r>2)rect(g,x-1,y-1,3,3,c)
}
function hash(i){
  const a=Math.sin(i*567.123+43.67)*9028.135
  return a-Math.floor(a)
}
export function cloud(g,x,y,k,shade,top){
  const profile=[4,3,3,2,2,0,0,0,1,2,2,1,1,2,3,3,4]
  profile.forEach((v,i)=>{
    rect(g,x+i*k,y+v*k,k,(5-v)*k,shade)
    rect(g,x+i*k,y+v*k,k,Math.max(1,k/2),top)
  })
  rect(g,x-2*k,y+6*k,6*k,1,shade)
}
export function city(g,w,h,t,night=false,quiet=false){
  const sky=g.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,night?'#201754':'#643f9d')
  sky.addColorStop(.42,night?'#47419e':'#f47485')
  sky.addColorStop(.85,night?'#eb75a7':'#ffcb7c')
  rect(g,0,0,w,h,sky)
  const sx=w*.76,sy=h*.33
  glow(g,sx,sy,70,night?'#91edff96':'#ffdf6fbd')
  for(let j=-19;j<20;j++){
    const dx=Math.round(Math.sqrt(400-j*j))
    rect(g,sx-dx,sy+j,dx*2,1,night?'#b8f6ff':'#fff4af')
  }
  for(let i=0;i<42;i++){
    const x=hash(i)*w,y=hash(800+i)*h*.45
    if(Math.sin(i+t*2)>.65)star(g,x,y,i%9?0:1,'#ffeab9')
  }
  for(let i=0;i<8;i++){
    const x=((hash(i+3)*870-t*(quiet?0:4+i%3)+9e6)%600)-74
    cloud(g,x,8+hash(i+91)*h*.5,i%3+1,night?'#755dbe':'#f08b9c',night?'#a98ddc':'#ffcda0')
  }
  const layers=night?['#6a5eb0','#403886','#24234e']:['#c56391','#7c478b','#45306d']
  for(let l=0;l<3;l++){
    const span=15+l*9,scroll=t*(quiet?0:[6,17,34][l])
    for(let i=Math.floor(scroll/span);i<(scroll+w)/span+1;i++){
      const n=i+l*301,x=i*span-scroll,y=Math.round(h*(.79+.125*l-hash(n)*.29))
      rect(g,x,y,span+1,h-y,layers[l])
      rect(g,x+3,y-4,6,4,layers[l])
      if(n%3===0){
        rect(g,x+6,y-15,1,15,layers[l])
        if(Math.sin(t*4+n)>-.5)rect(g,x+5,y-16,3,2,'#ffadb4')
      }
      rect(g,x,y,span,1,'#ffcbd661')
      rect(g,x,y+1,span/4,h-y,'#260f482e')
      for(let v=0;v<12 && y+v*7<h;v++)for(let k=3;k<span-2;k+=6){
        if(hash(n*62+k*123+v)<.48)rect(g,x+k,y+4+v*7,3,3,k%3||v%4?'#ffde96aa':'#aab9ff7a')
      }
    }
  }
}
