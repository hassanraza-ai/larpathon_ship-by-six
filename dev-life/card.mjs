import {drone,star} from './skyline.mjs'
import {icon} from './icons.mjs'
import {count,pad,score,shipped,time} from './shift.mjs'

// The launch card and personal shift receipts use the same 3:2 canvas.
export async function card(shift){
  const canvas=document.createElement('canvas')
  canvas.width=1200
  canvas.height=800
  const g=canvas.getContext('2d')
  g.imageSmoothingEnabled=false
  const ink='#17132e',paper='#fff6df',mint='#66f3c2',gold='#ffcf53'
  async function sprite(id){
    const img=new Image()
    const svg=icon(id).replace('<svg ','<svg width="128" height="128" xmlns="http://www.w3.org/2000/svg" ')
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    await img.decode()
    return img
  }
  const room=document.querySelector('#art img')
  const [pc,starIcon,clock]=await Promise.all([sprite('pc'),sprite('star'),sprite('clock'),room.decode(),document.fonts.load('700 100px Pixel')])
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function print(text,x,y,size,color,align='left'){
    g.font='700 '+size+'px Pixel, monospace'
    g.fillStyle=color
    g.textAlign=align
    g.fillText(text,x,y)
  }
  box(0,0,1200,800,ink)
  g.drawImage(room,0,136,1200,600)
  // Put the same little pilot on the launch poster and the player’s receipt.
  drone(g,704,260,0,4,true)
  star(g,616,266,5,mint)
  star(g,783,220,4,paper)
  star(g,756,310,3,gold)
  box(0,130,1200,6,'#57457d')
  box(0,726,1200,6,'#57457d')
  g.drawImage(pc,42,13,106,106)
  print('Dev',165,95,96,paper)
  print('Life',165+g.measureText('Dev').width+10,95,96,mint)
  g.drawImage(clock,shift?735:729,41,52,52)
  print(shift?'Day '+pad(shift.day)+' · '+time(shift.elapsed):'Ship by 6 PM',1158,84,shift?43:54,gold,'right')
  if(shift){
    box(0,625,1200,175,ink)
    box(0,625,1200,6,'#57457d')
    print(shipped(shift)?'Release shipped!':'Deadline missed',44,703,66,shipped(shift)?mint:'#fc7097')
    print(count(shift)+'/6 missions    '+Object.values(shift.done).reduce((a,b)=>a+b,0)+'/18 stars',46,764,41,paper)
    g.drawImage(starIcon,820,670,68,68)
    print(score(shift)+' XP',1155,722,57,gold,'right')
  }else{
    print('12 mini-games   •   1 developer   •   1 deadline',600,778,40,paper,'center')
  }
  return canvas
}
export async function saveCard(s){
  const canvas=await card(s)
  const link=document.createElement('a')
  link.href=canvas.toDataURL('image/png')
  link.download='Dev-Life-Day-'+pad(s.day)+'.png'
  link.click()
}
