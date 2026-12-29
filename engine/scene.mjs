import {landscape,atlases} from './scenery.mjs'
import {WIDTH,HEIGHT,ISO,clamp,living,closest,pose,TYPES,visible} from './world.mjs'
import {upgrade,gearLine} from './gear.mjs'
import {batch} from './batch.mjs'
import {effects} from './effects.mjs'

const PI=Math.PI,full=PI*2,white=0xffffff,red=0xe52c1a,ice=0x6afafa,gold=0xffc977
const FADE_TICKS=14,RESCUE_FADE_TICKS=22,LISTEN_MS=3200
const folder=new URL('../assets/',import.meta.url)
async function load(name){
  const img=new Image()
  img.src=new URL(name+'.webp',folder)
  await img.decode()
  return img
}
async function index(i){
  const res=await fetch(new URL('unit-'+i+'.json',folder))
  if(!res.ok)throw Error('Atlas '+i)
  return res.json()
}
export async function createScene(canvas,interrupt){
  const {canvas:fx,tiles}=effects()
  const [maps,models,frames]=await Promise.all([
    Promise.all(['moor',...atlases,'earth','biomes','ash'].map(load)),Promise.all(TYPES.map((_,i)=>load('unit-'+i))),Promise.all(TYPES.map((_,i)=>index(i)))
  ])
  const sheets=[maps[0],fx,...models.slice(0,7),...maps.slice(1),...models.slice(7)]
  const sheet=kind=>kind<7?2+kind:16+kind-7
  const restore=ok=>{if(ok){gpu=batch(canvas,sheets,restore)}else interrupt()}
  let gpu=batch(canvas,sheets,restore),zoom=1,zoomGoal=1,marker=null,focus=-1
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  let followX=0,followY=0,kickX=0,kickY=0
  let parts=[],bodies=[],damages=[],trails=[],impacts=[],rescues=[],quality=1
  let listenUntil=0,listenAt=0
  const cam={x:0,y:0,w:1150,h:700}
  const sprite=(name,x,y,w,h,color=white,alpha=1,add=0,rot=0)=>
    gpu.draw(1,x-w/2,y-h/2,w,h,tiles[name],color,alpha,add,rot)
  const glow=(x,y,r,c,a)=>sprite('glow',x,y,r,r,c,a,1)
  const rect=(x,y,w,h,c,a)=>sprite('rect',x,y,w,h,c,a)
  let lastGear=''
  function loadout(c,u){
    const gear=gearLine(u)
    const key=gear.join('/')
    if(lastGear===key)return
    lastGear=key
    const ctx=c.getContext('2d')
    ctx.clearRect(0,0,c.width,c.height)
    gear.forEach((name,i)=>{
      ctx.drawImage(fx,...tiles.slot,76*i,0,76,76)
      ctx.save();ctx.translate(76*i+38,38);ctx.rotate(i?0:.56)
      ctx.drawImage(fx,...tiles[name],-26,-26,52,52)
      ctx.restore()
    })
  }
  function resize(){
    const ratio=Math.min(1.7,devicePixelRatio,Math.sqrt(2390000/(innerWidth*innerHeight)))*quality
    const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    extent()
  }
  function extent(){
    const scale=Math.max(innerWidth/WIDTH,innerHeight/HEIGHT,
      Math.max(innerWidth/1580,innerHeight/1040)*zoom)
    cam.w=innerWidth/scale;cam.h=innerHeight/scale
  }
  function camera(p,snap,dt,f=1){
    const alpha=snap?1:1-Math.exp(-dt*.015)
    zoom+=(zoomGoal-zoom)*(snap||still.matches?1:1-Math.exp(-dt*.018))
    if(Math.abs(zoom-zoomGoal)<.0001)zoom=zoomGoal
    extent()
    // Follow the hero in world coordinates, then apply the current zoom.
    // Never interpolate the screen corner against a different viewport size.
    followX+=(p.px+(p.x-p.px)*f-followX)*alpha
    followY+=(p.py+(p.y-p.py)*f-followY)*alpha
    cam.x=clamp(followX-.46*cam.w+(still.matches?0:kickX),0,WIDTH-cam.w)
    cam.y=clamp(followY-.62*cam.h+(still.matches?0:kickY),0,HEIGHT-cam.h)
    const decay=Math.exp(-dt*.029)
    kickX*=decay;kickY*=decay
  }
  function toMap(x,y){return {x:cam.x+cam.w*x/innerWidth,y:cam.y+cam.h*y/innerHeight}}
  function pick(world,x,y,touch=false){
    const p=toMap(x,y)
    let hit=-1,d0=Infinity
    for(const u of world.enemies)if(living(u)&&visible(world.player,u)){
      const d=Math.hypot((u.x-p.x)*1.29,(u.y-31-p.y)*.87)
      if(d<d0&&d<(touch?56:40)){d0=d;hit=u.id}
    }
    return hit
  }
  function burst(x,y,t,n,c,magic,dir=0,force=1){
    for(let i=0;i<n;i++){
      const a=dir+(Math.random()-.5)*5,vel=(12+Math.random()*51)*force
      parts.push({x,y,t,duration:6+Math.random()*10,dx:Math.cos(a)*vel,dy:Math.sin(a)*vel*.62-(magic?25:12),
        c,magic,r:Math.random()*3+2,a})
    }
  }
  function consume(w){
    const t=w.tick
    for(const e of w.events){
      const u=w.actors[e.who],from=w.actors[e.from]
      if(!u.hero&&!visible(w.player,u))continue
      if(e.kind==='block'){
        burst(e.x,e.y-33,t,7,0xe9eeff,true,e.angle,.74)
        u.blockAt=t;u.parried=e.parry
      }else if(e.kind==='loot'){
        u.found=t;u.find=e.key
        burst(e.x,e.y-28,t,9,gold,true)
      }else if(e.kind==='heal'){
        u.healAt=t
        burst(e.x,e.y-35,t,14,e.feast?0xf53349:0x50f59c,true)
        u.healTint=e.feast?0xf13863:0x60ff83
        if(e.feast)burst(from.x,from.y-20,t,18,0xc32645,true)
      }else if(e.kind==='curse')burst(e.x,e.y-32,t,11,0xcca2ff,true)
      else if(e.kind==='death'){
        burst(e.x,e.y-19,t,15,0x830f08,false,u.angle+PI)
      }else if(e.kind==='saved'){
        if(e.rescued){
          rescues.push({x:e.x,y:e.y,t,dur:26})
          burst(e.x,e.y-36,t,26,0xffe484,true,0,1.25)
          burst(e.x,e.y-42,t,18,0x78ffd0,true,0,1.05)
          burst(e.x,e.y-28,t,14,0xfff7dc,true,0,.85)
        }else{
          burst(e.x,e.y-36,t,24,ice,true,0,.9)
          burst(e.x,e.y-30,t,10,0xdff8ff,true,0,.65)
        }
      }
      else if(e.kind==='swing'&&!e.arm.ranged){
        trails.push({x:u.x,y:u.y-29,t,angle:u.angle,r:e.arm.range,kind:e.arm.key,hero:u.hero})
        if(u.kind===2)burst(u.x+Math.cos(u.angle)*24,u.y-37,t,18,ice,true,u.angle)
      }else if(e.kind==='hit'){
        const magic=e.arm.magic,strong=u.dead||e.crit
        const a=Math.atan2(Math.sin(e.angle)*.67,Math.cos(e.angle)),color=magic?ice:u.hero?0xff8047:gold
        impacts.push({x:u.x-Math.cos(a)*9,y:u.y-31-Math.sin(a)*7,t,a,color,force:strong?1.38:from.hero?1:.8})
        burst(u.x,u.y-25,t,10,magic?ice:0x8f160c,magic,e.angle)
        burst(u.x,u.y-29,t,strong?10:6,color,true,e.angle,strong?1.32:.88)
        const group=damages.find(p=>p.id===u.id&&t-p.t<10)
        if(group){
          group.amount=String(Number(group.amount)+e.dmg)
          group.crit||=e.crit
          if(e.crit)group.c=0xff3314
        }else{
          const x=u.x+(u.hero?-12:12)
          let y=u.y-(u.hero?107:84)
          for(const p of damages)if(Math.abs(p.x-x)<39&&Math.abs(p.y-y)<26)y-=24
          damages.push({id:u.id,x,y,t,amount:String(e.dmg),c:e.crit?0xff3314:u.hero?0xff704c:magic?ice:0xffedbc,crit:e.crit})
        }
        if(u===w.player||from===w.player){
          const f=strong?6.7:u.hero?4.4:from.kind===0?3.1:1.85
          kickX=clamp(kickX*.3+f*Math.cos(a),-8,8)
          kickY=clamp(kickY*.3+f*Math.sin(a),-7,7)
        }
      }
    }
  }
  function fadeOf(u,t){
    if(!u.frozen)return 0
    const dur=u.rescued?RESCUE_FADE_TICKS:FADE_TICKS
    return clamp((t-u.frozen)/dur,0,1)
  }
  function bodyInfo(u,t,fall){
    const f=u.dead||u.frozen?1:clamp(t-Math.floor(t),0,1)
    const vanish=fadeOf(u,t)
    const x=u.px+(u.x-u.px)*f,y=u.py+(u.y-u.py)*f
    const dir=(Math.round(16*u.angle/full)+16)%16
    let frame=frames[u.kind][pose(u,u.dead?t+fall:t)*16+dir]
    const n=u.type.size*(u.hero?1.07:1.08),elapsed=t-u.hitAt
    // Displace the rendered pose only. Foot position and reach stay in the simulation.
    const age=elapsed+fall,hit=clamp(age/5,0,1)
    const recoil=(u.hitCrit?14:9)*Math.sin(Math.PI*Math.sqrt(hit))*(1-hit*.45)
    const swing=u.attack&&!u.dead?(t-u.attack.at)/u.attack.arm.wind:2
    const lean=swing<.72?-3*Math.sin(PI*swing/.72):
      Math.max(0,1-Math.abs(swing-1.02)/(swing<1.02?.30:.76))**2*(u.arm.ranged?4:u.hero?12:8)
    const dx=Math.cos(u.angle)*lean+Math.cos(u.hitAngle)*recoil
    const dy=Math.sin(u.angle)*lean+Math.sin(u.hitAngle)*recoil
    const lift=vanish*vanish*(u.rescued?18:10)
    return {u,x,y,frame,left:x+frame[4]*n+dx,top:y+frame[5]*n+dy*.67-recoil*.2-lift,width:frame[2]*n,height:frame[3]*n,n,vanish}
  }
  function under(b,t,w){
    const {u,x,y,left,frame,width,height,vanish}=b,ghost=u.hero&&u!==w.player,vis=(1-vanish)**1.35
    if(vis<=.01)return
    if(u.dead)sprite('stain',x-Math.cos(u.angle)*21,y-Math.sin(u.angle)*10,92,58,0x510702,.76)
    const a=(u.dead?.57:.83)*vis
    sprite('shadow',x,y+2,u.dead?93:77,34,0x090507,a)
    if(u.dead)return
    gpu.draw(sheet(u.kind),left+12,y-8,width,height*.48,frame,0,.35*vis,0,0,0,24)
    if(u.step>.05){
      const f=(u.walk/43)%1
      sprite('dust',x-14*f*Math.cos(u.angle),y-8*f*Math.sin(u.angle),26+f*42,16+13*f,0xb79d7e,(u.sprinting?.58:.32)*(1-f)*vis)
    }
    if(u.hero){
      const c=u.rescued?0xffe484:ghost?ice:gold
      sprite('glow',x,y,131*(1+vanish*.35),75*(1+vanish*.35),c,.29*vis,1)
      sprite(ghost?'crest':'ring',x,y,73*(1+vanish*.3),44*(1+vanish*.3),c,.91*vis,1)
      if(u.frozen){
        const beam=u.rescued?0xffe78d:ice
        sprite('crest',x,y,86*(1+vanish*.45),54*(1+vanish*.45),beam,.92*vis,1)
        sprite('glow',x,y-42-vanish*18,92*(1+vanish*.3),180*(1+vanish*.4),beam,(u.rescued?.65:.38)*vis,1)
      }
    }else if(u.id===focus||u.id===w.player.target){
      sprite('ring',x,y,66,40,red,1,1)
      sprite('glow',x,y,104,54,red,.46,1)
    }
  }
  function equipped(b,front){
    const {u,left,top,n,frame:f}=b
    if(u.dead)return
    const x=left-f[4]*n,y=top-f[5]*n,a=u.arm
    const rx=x+f[9]*n,ry=y+f[10]*n,lx=x+f[15]*n,ly=y+f[16]*n
    if(f[11]===front&&!a.key.endsWith('bow')){
      if(a.magic){
        const angle=u.attack?.id>=0?.54*Math.cos(u.angle):.13*Math.cos(u.angle)
        const len=n*87,tx=rx+Math.sin(angle)*len*.12,ty=ry-Math.cos(angle)*len*.12
        sprite(a.key,tx,ty,n*60,len,white,1,0,angle)
        glow(tx+Math.sin(angle)*len*.38,ty-Math.cos(angle)*len*.38,36,
          a.key==='staff'?ice:a.key==='charm'?0xe196ff:a.key==='cross'?0x64ffaf:0xff6e3a,u.attack?.91:.52)
      }else if(a.mode==='shot')sprite(a.key,rx,ry-4,a.key==='stone'?12:29,a.key==='stone'?12:32)
      else{
        const dx=(f[12]-f[9])*n,dy=(f[13]-f[10])*n
        const m=Math.max(.49,Math.hypot(dx,dy)/(n*49)),length=n*(a.key==='stick'?44:a.key==='spear'?111:a.key==='rapier'?81:61)*m
        const angle=Math.atan2(dy,dx)+PI*.5
        sprite(a.key,rx+Math.sin(angle)*length*(a.key==='spear'?.18:.32),ry-Math.cos(angle)*length*(a.key==='spear'?.18:.32),n*48,length,white,1,0,angle)
      }
    }
    if(f[17]===front){
      if(u.gear.doll){sprite('doll',lx,ly,32*n,38*n);glow(lx,ly,38,0x99ff84,.47)}
      if(a.key.endsWith('bow'))sprite(a.key,lx,ly,60*n,(a.key==='longbow'?102:80)*n,white,1,0,Math.cos(u.angle)>.01?.12:PI-.12)
      const key=u.gear.shield
      if(key){
        const r=(key==='kite'?61:key==='medium'?53:key==='small'?45:33)*n
        sprite(key,lx,ly,r*(.64+.36*Math.abs(Math.sin(u.angle))),r)
      }
    }
    if(front&&u.gear.helmet&&u.kind!==6)sprite('helmet',x+f[6]*n,y+(f[7]-6)*n,28*n,24*n)
  }
  function body(b,t,w){
    const {u,x,y,left,top,frame,width,height,vanish}=b
    const ghost=u.hero&&u!==w.player,stasis=!!u.frozen,vis=(1-vanish)**1.35
    if(vis<=.01)return
    let dye=stasis?(u.rescued?0xfff1a8:0x80e5ed):ghost?0xa5f7ff:u.dead?0xaea195:white
    let flash=Math.max(0,1-(t-u.hitAt)/3.4)**2*.86
    if(u.id===focus&&!u.dead)flash=Math.max(.12,flash)
    if(!stasis)equipped(b,0)
    gpu.draw(sheet(u.kind),left,top,width,height,frame,dye,(u.dead?.90:ghost?.88:1)*vis,0,0,stasis?Math.min(1,.46+vanish*.54):flash)
    if(u.dead)return
    if(!stasis)equipped(b,1)
    if(t-u.healAt<12)glow(x,y-30,131,u.healTint,(12-t+u.healAt)*.066*vis)
    if(u.primed)glow(x,y-37,115,0xf62144,.59*vis)
    if(u.slowUntil>t)sprite('crest',x,y,81,46,0xcd72fc,.88*vis,1,t*.014)
    if(u.kind===2){
      const p=u.angle,dx=Math.cos(p),dy=Math.sin(p)
      const bright=(u.attack?1:.56)*vis
      for(const s of [-1,1]){
        const a=x+dx*19+s*dy*15,b=y-40+dy*13-s*dx*10
        glow(a,b,29,0x39fafa,bright)
      }
    }
    if(ghost){
      const starCol=u.rescued?0xffe885:ice,cnt=u.rescued?14:7
      for(let j=0;j<cnt;j++){
        const f=(t*(u.rescued?.032:.016)+j*(u.rescued?.17:.315))%1
        const ax=x+Math.sin(j*14+f*(u.rescued?5:2))*(u.rescued?34:24)
        sprite('star',ax,y-(u.rescued?120:85)*f,u.rescued?11:6,u.rescued?14:9,j%3===0&&u.rescued?0x7bffcc:starCol,.95*(1-f)*vis,1)
      }
    }
  }
  function overhead(b,t,w,dense){
    const {u,x,y,vanish}=b,ghost=u.hero&&u!==w.player,head=y-(u.hero?94:84)*u.type.size
    if(vanish>.15)return
    const item=!u.hero&&upgrade(u,w.player)
    if(u.dead){
      if(item){
        glow(x,y-10,78,gold,.68)
        sprite('socket',x,y-22,33,33)
        sprite(item,x,y-22,20,20,white,1,0,.53)
      }
      return
    }
    if(item&&u.state!=='report'){
      const xx=x+32,yy=head-12
      sprite('socket',xx,yy,28,28)
      sprite(item,xx,yy,18,18,white,1,0,.53)
    }
    if(t-u.found<31){
      const yy=head-37-(t-u.found)*.89
      sprite('socket',x,yy,39,39)
      sprite(u.find,x,yy,26,26,white,1,0,.55)
    }
    if(t-u.blockAt<9)sprite(u.parried?'rapier':u.gear.shield||(u.gear.mail?'mail':'leather'),x-23,head-28,25,25)
    if(u.stunUntil>t){
      for(let i=0;i<3;i++){
        const a=t*.42+i*full/3
        sprite('star',x+Math.cos(a)*17,head-20+Math.sin(a)*5,11,12,gold,1,1)
      }
    }
    if(u.state==='report'){
      sprite('glow',x,head-33,51,47,0xff7e12,.58,1)
      sprite('horn',x,head-33,26,26,0xffc261,1)
    }
    if(!u.hero||ghost){
      if(dense&&!ghost&&u.hp===u.type.hp&&u.id!==focus&&u.id!==w.player.target)return
      const len=u.hero?47:40,xx=x-len/2,yy=head-9
      const n=u.hp/u.type.hp
      rect(x,yy,len+3,6,0x1d1110,.94)
      rect(x,yy,len,3.35,0x3d1b1b,1)
      const lost=u.hitLoss/u.type.hp*clamp((10-(t-u.hitAt))/7,0,1)
      if(lost>0)rect(xx+len*(n+lost*.5),yy,len*lost,3.35,0xffdc93,.9)
      rect(xx+len*n/2,yy,len*n,3.35,ghost?0x66cfe0:0xde3924,1)
      rect(xx+len*n/2,yy-1,len*n,.86,ghost?white:0xff9474,.8)
      if(u.ready<100){
        rect(x,yy+4,len,2.5,0x180f0b,.95)
        rect(xx+len*u.ready/200,yy+4,len*u.ready/100,1.8,0xffcf70,1)
      }
    }else{
      sprite('chevron',x,head-18+Math.sin(t*.14),16,14,0x20130b,.9)
      sprite('chevron',x,head-20+Math.sin(t*.14),15,13,0xffe399,1)
    }
  }
  function resolveEffects(w,t){

    for(const s of w.shots){
      const v=w.actors[s.v]
      if(!v.hero&&!visible(w.player,v))continue
      const f=clamp((t-s.at)/(s.end-s.at),0,1),dx=v.x-s.x,dy=v.y-s.y
      const x=s.x+dx*f,y=s.y+dy*f-33-4*Math.sin(PI*f),a=Math.atan2(dy,dx),arrow=s.arm.key.endsWith('bow')
      if(s.arm.magic){
        const tint=s.arm.key==='staff'?ice:s.arm.key==='charm'?0xbd6bff:0xff7939
        for(let j=0;j<6;j++)glow(x-j*8*Math.cos(a),y-j*8*Math.sin(a),47-j*4,tint,.87-j*.126)
        sprite('star',x,y,21,24,white,.89,1,t)
        continue
      }
      for(let i=0;i<7;i++)sprite('dot',x-i*6*Math.cos(a),y-i*6*Math.sin(a),17-i,3.6-i*.42,arrow?0xff6e2b:0xffdb9b,.85-i*.14,1,a)
      if(arrow)sprite('arrow',x,y,36,36,0xffd498,1,0,a)
      else{sprite('dot',x,y,9,9,0x3d2b21);sprite('dot',x,y-1,7,7,0xc6b492)}
    }
    trails=trails.filter(p=>t-p.t<5)
    for(const p of trails){
      const f=(t-p.t)/5,a=Math.atan2(Math.sin(p.angle)*.67,Math.cos(p.angle))
      const x=p.x+Math.cos(p.angle)*11,y=p.y+Math.sin(p.angle)*7
      if(['sword','rapier','spear'].includes(p.kind))sprite('thrust',x+p.r*.54*Math.cos(p.angle),y+p.r*.36*Math.sin(p.angle),p.r*1.4,48,p.kind==='rapier'?0xffecdb:0xffad73,.92*(1-f),1,a)
      else sprite('slash',x,y,p.r*2.2,p.r*1.52,p.hero?0xffdf9f:0xfa8e66,(1-f)*.91,1,a+(f-.4)*1.45)
    }
    impacts=impacts.filter(p=>t-p.t<5)
    for(const p of impacts){
      const f=(t-p.t)/5,r=p.force*(40+64*Math.sqrt(f)),a=(1-f)**2
      glow(p.x,p.y,97*p.force,p.color,.76*a)
      sprite('impact',p.x,p.y,r,r*.78,p.color,a,1,p.a)
      sprite('star',p.x,p.y,r*.88,r*.43,white,a,1,p.a+.4)
    }
    parts=parts.filter(p=>t-p.t<p.duration)
    for(const p of parts){
      const f=(t-p.t)/p.duration,k=1-f,r=p.r*(1-.65*f)
      const x=p.x+p.dx*f,y=p.y+p.dy*f+(p.magic?0:34*f*f)
      sprite('dot',x,y,r*(p.magic?3:1.38),r*.77,p.c,k,Number(p.magic),p.a)
      if(p.magic&&p.r>4)glow(x,y,21,p.c,.53*k)
    }
    damages=damages.filter(p=>t-p.t<21)
    for(const p of damages){
      const f=(t-p.t)/21,y=p.y-34*Math.sqrt(f),h=(p.crit?32:24)*(1+.34*Math.exp(-f*12))
      const a=Math.min(1,(1-f)*2.3)
      for(let i=0;i<p.amount.length;i++){
        const x=p.x+(i-(p.amount.length-1)*.5)*h*.48,name='digit'+p.amount[i]
        sprite(name,x+1,y+1.2,h,h,0x150909,a)
        sprite(name,x,y,h,h,p.c,a)
      }
    }
    rescues=rescues.filter(p=>t-p.t<p.dur)
    for(const p of rescues){
      const f=(t-p.t)/p.dur,k=1-f
      sprite('crest',p.x,p.y,80+f*110,48+f*64,0xffe484,.95*k,1,f*1.4)
      sprite('glow',p.x,p.y-45-f*40,120+f*40,220+f*90,0xfff2b0,.58*k,1)
      for(let i=0;i<8;i++){
        const a=f*5.2+i*full/8,rad=22+f*52
        const sx=p.x+Math.cos(a)*rad,sy=p.y-18-f*96+Math.sin(a)*rad*.45
        sprite('star',sx,sy,15*k+4,18*k+4,i%2?0x7bffcc:0xffe484,k,1,a)
      }
    }
    const nowMs=performance.now()
    if(nowMs<listenUntil&&living(w.player)){
      const foe=closest(w.player,w.enemies)
      const p=w.player,px=p.px+(p.x-p.px)*clamp(t-Math.floor(t),0,1),py=p.py+(p.y-p.py)*clamp(t-Math.floor(t),0,1)
      const age=(nowMs-listenAt)/LISTEN_MS,rem=1-age
      const alpha=Math.min(1,age*7)*Math.min(1,rem*3.5)
      if(age<.38){
        const rf=age/.38
        sprite('ring',px,py,52+rf*175,32+rf*105,0xffdf8c,(1-rf)*.72,1)
      }
      if(foe){
        const dx=foe.x-px,dy=foe.y-py,len=Math.hypot(dx,dy)||1
        const ux=dx/len,uy=dy/len,ang=Math.atan2(dy,dx)
        const pulse=1+.12*Math.sin(nowMs*.016)
        const r=Math.min(len*.55,82)
        const ax=px+ux*r,ay=py-24+uy*r*.78
        const tx=px+ux*(r-22),ty=py-24+uy*(r-22)*.78
        glow(ax,ay,88*pulse,0xffc95c,.68*alpha)
        sprite('chevron',tx,ty,20*pulse,20*pulse,0xffd77a,.62*alpha,1,ang-PI/2)
        sprite('chevron',ax+1.5,ay+1.5,34*pulse,34*pulse,0x1d1007,.85*alpha,0,ang-PI/2)
        sprite('chevron',ax,ay,32*pulse,32*pulse,0xffefad,alpha,1,ang-PI/2)
      }
    }
    for(let i=0;i<55;i++){
      const f=(t*.0023+i*.673)%1,x=cam.x+(1783*i+Math.sin(f*4)*47)%cam.w,y=cam.y+(1247*i+1160-f*164)%cam.h
      sprite('dot',x,y,1.4,2.5,i%3?0xff8e31:0xffe9ba,.66*Math.sin(f*PI),1,f*3)
    }
  }
  function paint(w,fraction,dt,fall=0){
    const t=w.tick+fraction
    camera(w.player,false,dt,fraction)
    gpu.start(cam)
    const terrain=landscape(gpu,cam,t,w.player,sprite)
    if(marker){
      const f=(t-marker.t)/18
      if(f<1)sprite('crest',marker.x,marker.y,62-f*31,36-f*19,gold,1-f,1)
      else marker=null
    }
    bodies.length=0
    for(const u of w.actors)if(u&&!u.consumed&&(u.hero||visible(w.player,u))){
      if(u.hero&&u.frozen&&fadeOf(u,t)>=1)continue
      bodies.push(bodyInfo(u,t,fall))
    }
    bodies.sort((a,b)=>(+!!b.u.dead)-(+!!a.u.dead)||a.y-b.y)
    for(const b of bodies)under(b,t,w)
    let count=0,j=0
    for(const b of bodies){
      if(!b.u.dead)while(j<terrain.local.length&&terrain.local[j].y<=b.y)terrain.object(terrain.local[j++])
      body(b,t,w)
      if(living(b.u))count++
    }
    while(j<terrain.local.length)terrain.object(terrain.local[j++])
    terrain.smoke()
    for(const b of bodies)if(b.u!==w.player)overhead(b,t,w,count>7)
    overhead(bodies.find(b=>b.u===w.player),t,w,false)
    resolveEffects(w,t+fall)
    gpu.finish()
  }
  function reset(w){
    parts=[];damages=[];trails=[];impacts=[];rescues=[];kickX=kickY=0;marker=null;focus=-1
    listenUntil=listenAt=0
    resize();camera(w.player,true,0)
    paint(w,0,0)
  }
  function listen(){
    const now=performance.now()
    listenAt=now;listenUntil=now+LISTEN_MS
  }
  return {cam,loadout,reset,resize,paint,consume,toMap,pick,listen,isListening:()=>performance.now()<listenUntil,hover:id=>focus=id,mark:(p,t)=>marker={...p,t},
    magnify:(delta,mode=0)=>{
      const px=delta*(mode===1?32:mode===2?130:1)
      if(Number.isFinite(px))zoomGoal=clamp(zoomGoal*Math.exp(-clamp(px,-250,250)*.00115),.77,1.82)
    },
    resolution:q=>{quality=q;resize()},get name(){return gpu.name},get scale(){return quality}}
}
