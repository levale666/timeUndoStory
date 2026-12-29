import {WIDTH,HEIGHT,props,trails,camp,revision,currentBiome} from './land.mjs'
import {visible,living} from './world.mjs'

// A square relief chart sized dynamically to the active chapter's dimensions.
export function chart(canvas){
  const S=384
  canvas.width=canvas.height=S
  const base=document.createElement('canvas')
  base.width=base.height=S
  const c=base.getContext('2d'),ctx=canvas.getContext('2d')
  let seen=-1,fx=S/WIDTH,fy=S/HEIGHT
  function rebuild(){
    seen=revision
    fx=S/WIDTH;fy=S/HEIGHT
    const crypt=currentBiome==='crypt'
    c.fillStyle=crypt?'#14151c':'#161a19';c.fillRect(0,0,S,S)
    for(const [w,points] of trails){
      c.beginPath()
      for(const [x,y] of points)c.lineTo(x*fx,y*fy)
      c.strokeStyle=crypt?'#6a749080':'#a48a5e96';c.lineWidth=Math.max(2,w*fx*.55);c.stroke()
    }
    for(const p of props)if(p.rx){
      c.fillStyle={wood:'#4160449e',ruins:'#bd643d',outpost:'#995739',crags:'#807865af',crypt:'#5a6278c4'}[p.atlas]||'#777'
      c.beginPath();c.ellipse(p.x*fx,p.y*fy,Math.max(2.5,p.width*fx*.35),Math.max(2.5,p.width*fx*.28),0,0,7);c.fill()
    }
    c.save();c.translate(camp[0]*fx,camp[1]*fy)
    c.strokeStyle='#ffdb91';c.lineWidth=3;c.beginPath();c.moveTo(0,-21);c.lineTo(0,9);c.stroke()
    c.fillStyle=crypt?'#a86bff':'#ec6b4b';c.beginPath();c.moveTo(2,-21);c.lineTo(24,-14);c.lineTo(2,-6);c.fill()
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
    for(const ch of (w.chests||[]))if(!ch.opened){
      ctx.fillStyle='#ffe074';ctx.strokeStyle='#181108';ctx.lineWidth=2
      ctx.fillRect(ch.x*fx-5,ch.y*fy-5,10,10);ctx.strokeRect(ch.x*fx-5,ch.y*fy-5,10,10)
    }
    for(const u of w.enemies)if(living(u)&&visible(w.player,u)){
      marker(u,u.kind===14?7.2:5.6,u.state==='report'?'#ffb236':u.optional?'#e8a848':'#ff5544')
    }
    for(const u of w.heroes)if(u&&u!==w.player&&!u.dead&&!u.frozen)marker(u,6,'#6bf2ff')
    marker(w.player,8,'#ffe6a0')
    ctx.save();ctx.translate(w.player.x*fx,w.player.y*fy);ctx.rotate(w.player.angle)
    ctx.beginPath();ctx.moveTo(10,-5);ctx.lineTo(20,0);ctx.lineTo(10,5);ctx.fill()
    ctx.restore()
  }
}
