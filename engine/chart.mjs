import {WIDTH,HEIGHT,props,trails,camp,revision} from './land.mjs'
import {visible,living} from './world.mjs'

// A square relief chart. Static landmarks are known, patrols require current sight.
export function chart(canvas){
  const S=384,fx=S/WIDTH,fy=S/HEIGHT
  canvas.width=canvas.height=S
  const base=document.createElement('canvas')
  base.width=base.height=S
  const c=base.getContext('2d'),ctx=canvas.getContext('2d')
  let seen=-1
  function rebuild(){
  seen=revision
  c.fillStyle='#161a19';c.fillRect(0,0,S,S)
  for(const [w,points] of trails){
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x*fx,y*fy)
    c.strokeStyle='#a48a5e96';c.lineWidth=w*.031;c.stroke()
  }
  for(const p of props)if(p.rx){
    c.fillStyle={wood:'#4160449e',ruins:'#bd643d',outpost:'#995739',crags:'#807865af'}[p.atlas]
    c.beginPath();c.ellipse(p.x*fx,p.y*fy,Math.max(3,p.width*fx*.35),Math.max(3,p.width*fx*.28),0,0,7);c.fill()
  }
  c.save();c.translate(camp[0]*fx,camp[1]*fy)
  c.strokeStyle='#ffdb91';c.lineWidth=3;c.beginPath();c.moveTo(0,-21);c.lineTo(0,9);c.stroke()
  c.fillStyle='#ec6b4b';c.beginPath();c.moveTo(2,-21);c.lineTo(24,-14);c.lineTo(2,-6);c.fill()
  c.restore()
  const shadow=c.createRadialGradient(S/2,S/2,S*.27,S/2,S/2,S*.69)
  shadow.addColorStop(0,'#0000');shadow.addColorStop(1,'#020305cb')
  c.fillStyle=shadow;c.fillRect(0,0,S,S)
  }
  function marker(p,r,color){
    ctx.fillStyle=color;ctx.strokeStyle='#100f0e';ctx.lineWidth=2
    ctx.beginPath();ctx.arc(p.x*fx,p.y*fy,r,0,Math.PI*2);ctx.fill();ctx.stroke()
  }
  return (w,cam)=>{
    if(seen!==revision)rebuild()
    ctx.drawImage(base,0,0)
    ctx.strokeStyle='#edd39796';ctx.lineWidth=1.8
    ctx.strokeRect(cam.x*fx,cam.y*fy,cam.w*fx,cam.h*fy)
    for(const u of w.enemies)if(living(u)&&visible(w.player,u))marker(u,5.6,u.state==='report'?'#ffb236':'#ff5544')
    for(const u of w.heroes)if(u&&u!==w.player&&!u.dead&&!u.frozen)marker(u,6,'#6bf2ff')
    marker(w.player,8,'#ffe6a0')
    ctx.save();ctx.translate(w.player.x*fx,w.player.y*fy);ctx.rotate(w.player.angle)
    ctx.beginPath();ctx.moveTo(10,-5);ctx.lineTo(20,0);ctx.lineTo(10,5);ctx.fill()
    ctx.restore()
  }
}
