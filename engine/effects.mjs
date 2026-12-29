import {armory} from './armory.mjs'
// Effect tiles are drawn once, outside the frame loop.
export function effects(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const tiles={},c=canvas.getContext('2d')
  let next=0,seed=18347
  const r=()=>{seed=seed*16807%2147483647;return seed/2147483647}
  function tile(name,fn){
    const x=(next%8)*128,y=Math.floor(next/8)*128
    tiles[name]=[x+1,y+1,126,126];next++
    c.save();c.translate(x+64,y+64)
    c.beginPath();c.rect(-63,-63,126,126);c.clip()
    c.fillStyle=c.strokeStyle='white'
    fn();c.restore()
  }
  function circle(x,y,R,stroke=0){
    c.beginPath();c.arc(x,y,R,0,Math.PI*2)
    if(stroke){c.lineWidth=stroke;c.stroke()}else c.fill()
  }
  tile('dot',()=>circle(0,0,55))
  tile('rect',()=>c.fillRect(-63,-63,126,126))
  tile('glow',()=>{
    let g=c.createRadialGradient(0,0,0,0,0,63)
    ;[1,.59,.25,.098,.035,0].forEach((a,i)=>g.addColorStop(i*.2,'rgba(255,255,255,'+a+')'))
    c.fillStyle=g;circle(0,0,63)
  })
  tile('shadow',()=>{
    const g=c.createRadialGradient(0,0,2,0,0,63)
    g.addColorStop(0,'white');g.addColorStop(.46,'#ffffffb9');g.addColorStop(1,'#fff0')
    c.fillStyle=g;circle(0,0,63)
  })
  tile('ring',()=>circle(0,0,56,3))
  tile('crest',()=>{
    circle(0,0,51,1.75)
    c.setLineDash([28,7,4,7]);circle(0,0,56,2)
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);c.beginPath();c.moveTo(0,44);c.lineTo(5,54);c.lineTo(0,63);c.lineTo(-5,54);c.fill()
    }
  })
  tile('chevron',()=>{c.beginPath();c.moveTo(-55,-33);c.lineTo(0,-9);c.lineTo(55,-33);c.lineTo(0,36);c.fill()})
  tile('dust',()=>{
    for(let i=0;i<210;i++){
      const x=r()*80-40,y=r()*80-40
      c.globalAlpha=.03+.06*r()
      circle(x,y,r()*16*(1-Math.hypot(x,y)/65)+4)
    }
  })
  tile('haze',()=>{
    const patch=c.createImageData(126,126)
    const noise=Float32Array.from({length:128*128},r)
    const mix=(a,b,f)=>a+(b-a)*f
    for(let y=0;y<126;y++)for(let x=0;x<126;x++){
      const edge=Math.max(0,1-((x-63)**2+(y-63)**2)/3870)
      let f=0
      for(let s=2;s<=32;s*=2){
        const i=Math.floor(x/s)+128*Math.floor(y/s),u=x/s%1,v=y/s%1
        f+=Math.sqrt(s)*mix(mix(noise[i],noise[i+1],u),mix(noise[i+128],noise[i+129],u),v)
      }
      const n=4*(y*126+x)
      patch.data[n]=patch.data[n+1]=patch.data[n+2]=255
      patch.data[n+3]=Math.max(0,f-4.6)*edge*edge*60
    }
    const pos=tiles.haze
    c.putImageData(patch,pos[0],pos[1])
  })
  tile('stain',()=>{
    for(let i=0;i<120;i++){
      let t=r()*Math.PI*2,d=r()**2*58
      c.globalAlpha=r()*.7+.24
      circle(Math.cos(t)*d,Math.sin(t)*d,Math.min(13,1+r()**2*150/(d+2)))
    }
  })
  tile('slash',()=>{
    for(let j=0;j<6;j++){
      const b=53-r()*12
      c.beginPath();c.arc(0,0,b,-1.53,1.32)
      c.quadraticCurveTo(69-j*4,0,3,-b)
      c.globalAlpha=j?.23:.93;c.fill()
    }
  })
  tile('impact',()=>{
    // Fine shards point along the blow, leaving the centre readable.
    for(let i=0;i<14;i++){
      const a=(r()-.5)*Math.PI*1.66
      c.save();c.rotate(a)
      const l=21+39*r(),w=.8+2.6*r()
      c.globalAlpha=.45+r()*.5
      c.beginPath();c.moveTo(3,0);c.lineTo(15,-w);c.lineTo(l,0);c.lineTo(12,w*.65);c.fill()
      c.restore()
    }
  })
  tile('thrust',()=>{
    const g=c.createLinearGradient(-57,0,57,0)
    g.addColorStop(0,'#fff0');g.addColorStop(.85,'#fff');g.addColorStop(1,'#fff0')
    c.fillStyle=g
    for(let i=-1;i<=1;i++){
      c.beginPath();c.moveTo(-60,i*18);c.lineTo(62,i*5);c.lineTo(-60,i*18+8);c.fill()
    }
  })
  tile('star',()=>{
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2)
      c.beginPath();c.moveTo(-6,0);c.lineTo(0,62);c.lineTo(6,0);c.fill()
    }
  })
  tile('horn',()=>{
    c.fill(new Path2D('M-55 13 Q-20 10 18 -27 L35 -44 L54 19 Q-8 9 -49 32 Z'))
    c.lineWidth=8
    c.beginPath();c.moveTo(39,-49);c.lineTo(59,25);c.moveTo(-60,11);c.lineTo(-52,37);c.stroke()
    c.beginPath();c.arc(-4,16,23,0,Math.PI);c.stroke()
  })
  tile('arrow',()=>{
    c.fillRect(-50,-2,100,4)
    for(let i=0;i<2;i++){
      c.scale(1,-1);c.beginPath();c.moveTo(61,0);c.lineTo(37,10);c.lineTo(42,0);c.fill()
      c.beginPath();c.moveTo(-33,0);c.lineTo(-53,9);c.lineTo(-61,8);c.lineTo(-49,0);c.fill()
    }
  })
  for(let i=0;i<10;i++)tile('digit'+i,()=>{
    c.font='bold 101px Georgia,serif';c.textBaseline='middle';c.textAlign='center'
    c.fillText(String(i),0,4)
  })
  armory(tile,c)
  return {canvas,tiles}
}
