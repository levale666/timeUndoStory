import {landscape,atlases,CHEST_BOX,CRYPT_SHEET,clearScenery,lighting,architecture} from './scenery.mjs'
import {WIDTH,HEIGHT,ISO,clamp,living,closest,pose,TYPES,visible,currentBiome,unloadLand} from './world.mjs'
import {bakeBiomeMask} from './land.mjs'
import {upgrade,gearLine,itemTile,isGoldItem} from './gear.mjs'
import {batch,context} from './batch.mjs'
import {actorPass,ACTORS,SHADOW} from './actors.mjs'
import {effects} from './effects.mjs'

const PI=Math.PI,full=PI*2,white=0xffffff,red=0xe52c1a,ice=0x6afafa,gold=0xffc977,relicGold=0xffe07d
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
function blankPixel(){
  const c=document.createElement('canvas');c.width=c.height=2;return c
}
export async function createScene(canvas,interrupt,map=null,renderer='3d'){
  const {canvas:fx,tiles}=effects()
  const isCrypt=map?.layout?.biome==='crypt'
  const gl=context(canvas)
  let actors=null
  if(gl&&renderer!=='sprite'){
    try{actors=actorPass(gl)}
    catch(err){console.warn('3D unavailable, using sprite sheets',err)}
  }
  // Load only the unit models actually needed for this chapter (all 8 heroes + chapter monster kinds).
  const needed=new Set([0,1,2,7,8,9,10,11])
  if(map?.jobs?.length)for(const j of map.jobs)needed.add(j.kind)
  else for(let i=0;i<TYPES.length;i++)needed.add(i)

  const groundName=isCrypt?'crypt-floor':'moor'
  const biomeTask=map?.layout?Promise.resolve(bakeBiomeMask(map.layout)):load('biomes')
  const [groundImg,atlasImgs,earthImg,biomeImg,ashImg,cryptPropsImg,models,frames]=await Promise.all([
    load(groundName),
    Promise.all(atlases.map(load)),
    load(isCrypt?'crypt-floor':'earth'),
    biomeTask,
    load('ash'),
    load('crypt-props'),
    Promise.all(TYPES.map((_,i)=>!actors&&needed.has(i)?load('unit-'+i):Promise.resolve(blankPixel()))),
    Promise.all(TYPES.map((_,i)=>!actors&&needed.has(i)?index(i):Promise.resolve(null)))
  ])
  // Slot map: 0=ground, 1=fx, 2..8=unit-0..6, 9..12=wood/ruins/outpost/crags,
  // 13=earth, 14=biomeMask, 15=ash, 16..28=unit-7..19, 29=crypt props. Slots 30–31 are generated per frame.
  const sheets=[groundImg,fx,...models.slice(0,7),...atlasImgs,earthImg,biomeImg,ashImg,...models.slice(7),cryptPropsImg]
  const sheet=kind=>actors?ACTORS:kind<7?2+kind:16+kind-7
  const lost=e=>{e.preventDefault();interrupt()}
  const restore=()=>{
    if(disposed)return
    if(actors)actors=actorPass(gl)
    gpu=batch(canvas,sheets,actors?.atlas)
    gpu.configure(WIDTH/1536,currentBiome==='crypt')
    if(lastWorld)paint(lastWorld,0,0)
  }
  let gpu=batch(canvas,sheets,actors?.atlas),zoom=1,zoomGoal=1,marker=null,focus=-1,disposed=false,lastWorld
  canvas.addEventListener('webglcontextlost',lost)
  canvas.addEventListener('webglcontextrestored',restore)
  gpu.configure(WIDTH/1536,isCrypt)
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  let followX=0,followY=0,kickX=0,kickY=0
  let parts=[],bodies=[],damages=[],trails=[],impacts=[],rescues=[],mends=[],quality=1
  let listenUntil=0,listenAt=0
  const cam={x:0,y:0,w:1150,h:700}
  const sprite=(name,x,y,w,h,color=white,alpha=1,add=0,rot=0)=>
    gpu.draw(1,x-w/2,y-h/2,w,h,tiles[name],color,alpha,add,rot)
  const glow=(x,y,r,c,a)=>sprite('glow',x,y,r,r,c,a,1)
  const rect=(x,y,w,h,c,a)=>sprite('rect',x,y,w,h,c,a)
  let lastGear=''
  function loadout(c,u){
    const gear=gearLine(u).filter(k=>itemTile(k)&&tiles[itemTile(k)])
    const key=gear.join('/')
    if(lastGear===key)return
    lastGear=key
    const ctx=c.getContext('2d')
    ctx.clearRect(0,0,c.width,c.height)
    const size=Math.min(76,c.width/gear.length)
    ctx.save()
    ctx.translate(0,(76-size)/2)
    ctx.scale(size/76,size/76)
    gear.forEach((name,i)=>{
      const tile=itemTile(name),isRelic=isGoldItem(name)
      ctx.drawImage(fx,...tiles.slot,76*i,0,76,76)
      if(isRelic){
        ctx.save()
        ctx.strokeStyle='#ffd975';ctx.lineWidth=3
        ctx.strokeRect(76*i+6,6,64,64)
        ctx.restore()
      }
      ctx.save();ctx.translate(76*i+38,38);ctx.rotate(i||tile==='doll'?0:.56)
      ctx.drawImage(fx,...tiles[tile],-26,-26,52,52)
      ctx.restore()
    })
    ctx.restore()
  }
  function resize(){
    if(disposed)return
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
      let d=Math.hypot((u.x-p.x)*1.29,(u.y-31-p.y)*.87)
      const b=actors&&bodies.find(b=>b.u===u)
      if(b){
        // Cover the actual head and chest of tall, leaning creatures.
        const f=clamp((p.y-b.y)/Math.min(-1,b.crownY-b.y),0,1)
        const dx=p.x-b.x-f*(b.crownX-b.x),dy=p.y-b.y-f*(b.crownY-b.y)
        d=Math.min(d,Math.hypot(dx,dy)*1.66/Math.max(.85,b.n))
      }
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
      if(e.kind==='chest'){
        rescues.push({x:e.x,y:e.y,t,dur:28})
        burst(e.x,e.y-34,t,28,0xffe07d,true,0,1.25)
        burst(e.x,e.y-24,t,16,0xfff7dc,true,0,.9)
        continue
      }
      if(!u||(!u.hero&&!visible(w.player,u)))continue
      if(e.kind==='block'){
        burst(e.x,e.y-33,t,7,0xe9eeff,true,e.angle,.74)
        u.blockAt=t;u.parried=e.parry
      }else if(e.kind==='loot'){
        u.found=t;u.find=e.key
        burst(e.x,e.y-28,t,isGoldItem(e.key)?18:9,isGoldItem(e.key)?relicGold:gold,true)
      }else if(e.kind==='heal'){
        u.healAt=t
        if(from?.gear.doll&&!e.feast){
          from.castAt=t
          if(u!==from)mends.push({from,u,t})
        }
        burst(e.x,e.y-35,t,14,e.feast?0xf53349:0x50f59c,true)
        u.healTint=e.feast?0xf13863:0x60ff83
        if(e.feast)burst(from.x,from.y-20,t,18,0xc32645,true)
      }else if(e.kind==='curse')burst(e.x,e.y-32,t,11,0xcca2ff,true)
      else if(e.kind==='death'){
        burst(e.x,e.y-19,t,15,u.kind===12?0xd6d2c2:0x830f08,false,u.angle+PI)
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
        trails.push({x:u.x,y:u.y-29,t,angle:u.angle,r:e.arm.range,kind:itemTile(e.arm.key),hero:u.hero})
        if(u.kind===2&&!u.gear.doll)burst(u.x+Math.cos(u.angle)*24,u.y-37,t,18,ice,true,u.angle)
      }else if(e.kind==='hit'){
        const magic=e.arm.magic,strong=u.dead||e.crit
        const a=Math.atan2(Math.sin(e.angle)*.67,Math.cos(e.angle)),color=magic?(e.arm.key==='hex'?0xd070ff:ice):u.hero?0xff8047:gold
        impacts.push({x:u.x-Math.cos(a)*9,y:u.y-31-Math.sin(a)*7,t,a,color,force:strong?1.38:from.hero?1:.8})
        burst(u.x,u.y-25,t,10,magic?color:u.kind===12?0xd6d2c2:0x8f160c,magic,e.angle)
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
          damages.push({id:u.id,x,y,t,amount:String(e.dmg),c:e.crit?0xff3314:u.hero?0xff704c:magic?color:0xffedbc,crit:e.crit})
        }
        if(u===w.player||from===w.player){
          const f=strong?6.7:u.hero?4.4:from.kind===0||from.kind===14?3.4:1.85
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
    const frame=actors?[0,0,256,256,-128,-154]:frames[u.kind][pose(u,u.dead?t+fall:t)*16+dir]
    const n=u.type.size*(actors?1.27:u.hero?1.07:1.08),elapsed=t-u.hitAt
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
    if(u.dead)sprite('stain',x-Math.cos(u.angle)*21,y-Math.sin(u.angle)*10,92,58,u.kind===12?0x3a3730:0x510702,.76)
    const a=(u.dead?.57:.83)*vis
    sprite('shadow',x,y+2,(u.dead?93:77)*u.type.size/.82,34*u.type.size/.82,0x090507,a)
    if(u.dead)return
    if(actors){
      gpu.draw(SHADOW,left+32*b.n,b.top+(154-104/1.5)*b.n,width,height/1.5,frame,0,.45*vis)
      sprite('shadow',x,y,44*b.n,18*b.n,0x090508,.85*vis)
    }else gpu.draw(sheet(u.kind),left+12,y-8,width,height*.48,frame,0,.35*vis,0,0,0,24)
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
    }else if(u.boss){
      sprite('crest',x,y,88,52,0xff4d3b,.78,1,t*.02)
      sprite('glow',x,y,126,68,0xff3b2b,.34,1)
    }else if(u.id===focus||u.id===w.player.target){
      sprite('ring',x,y,66,40,u.optional?0xffb83d:red,1,1)
      sprite('glow',x,y,104,54,u.optional?0xffb83d:red,.46,1)
    }
  }
  function equipped(b,front){
    const {u,left,top,n,frame:f}=b
    if(u.dead)return
    const x=left-f[4]*n,y=top-f[5]*n,a=u.arm
    const wTile=itemTile(a.key),wTint=isGoldItem(a.key)?relicGold:white
    const rx=x+f[9]*n,ry=y+f[10]*n,lx=x+f[15]*n,ly=y+f[16]*n
    if(wTile&&f[11]===front&&!wTile.endsWith('bow')){
      if(a.magic){
        const angle=u.attack?.id>=0?.54*Math.cos(u.angle):.13*Math.cos(u.angle)
        const len=n*87,tx=rx+Math.sin(angle)*len*.12,ty=ry-Math.cos(angle)*len*.12
        sprite(wTile,tx,ty,n*60,len,wTint,1,0,angle)
        const gCol=a.cat==='buffer'?0xffdf7a:a.key==='relicStaff'?0xffe37a:a.key==='staff'||a.cat==='battleMage'?ice:a.key==='hex'?0xc855ff:a.key==='charm'?0xe196ff:a.key==='cross'||a.cat==='healer'?0x64ffaf:0xff6e3a
        glow(tx+Math.sin(angle)*len*.38,ty-Math.cos(angle)*len*.38,a.key==='relicStaff'||a.cat==='buffer'?44:36,gCol,u.attack?.91:.55)
      }else if(a.mode==='shot')sprite(wTile,rx,ry-4,a.key==='stone'?12:34,a.key==='stone'?12:36,wTint)
      else{
        const dx=(f[12]-f[9])*n,dy=(f[13]-f[10])*n
        const m=Math.max(.49,Math.hypot(dx,dy)/(n*49)),length=n*(a.key==='stick'?44:wTile==='spear'?111:wTile==='greatsword'?94:a.key==='rapier'?81:a.key==='maul'?88:61)*m
        const angle=Math.atan2(dy,dx)+PI*.5
        sprite(wTile,rx+Math.sin(angle)*length*(wTile==='spear'?.18:.32),ry-Math.cos(angle)*length*(wTile==='spear'?.18:.32),n*(a.key==='maul'||wTile==='greatsword'?58:48),length,wTint,1,0,angle)
      }
    }
    if(f[17]===front){
      if(u.gear.doll){sprite('doll',lx,ly,32*n,38*n);glow(lx,ly,38,0x99ff84,.47)}
      if(wTile&&wTile.endsWith('bow'))sprite(wTile,lx,ly,60*n,(wTile==='longbow'?102:wTile==='crossbow'?74:80)*n,wTint,1,0,Math.cos(u.angle)>.01?.12:PI-.12)
      const key=u.gear.shield
      if(key){
        const sTile=itemTile(key),sTint=isGoldItem(key)?relicGold:white
        const r=(key==='tower'?66:key==='kite'?61:key==='medium'?53:key==='small'?45:33)*n
        sprite(sTile,lx,ly,r*(.64+.36*Math.abs(Math.sin(u.angle))),r,sTint)
      }
    }
    if(front&&u.gear.helmet&&u.kind!==6&&u.kind!==18){
      const hTile=itemTile(u.gear.helmet),hTint=isGoldItem(u.gear.helmet)?relicGold:white
      sprite(hTile,x+f[6]*n,y+(f[7]-6)*n,28*n,24*n,hTint)
    }
  }
  function body(b,t,w){
    const {u,x,y,left,top,frame,width,height,vanish}=b
    const ghost=u.hero&&u!==w.player,stasis=!!u.frozen,vis=(1-vanish)**1.35
    if(vis<=.01)return
    let dye=stasis?(u.rescued?0xfff1a8:0x80e5ed):ghost?(actors?0xd8f8ff:0xa5f7ff):u.dead?0xaea195:white
    let flash=Math.max(0,1-(t-u.hitAt)/3.4)**2*(actors?.39:.86)
    if(u.id===focus&&!u.dead)flash=Math.max(.12,flash)
    if(!actors&&!stasis)equipped(b,0)
    gpu.draw(sheet(u.kind),left,top,width,height,frame,dye,(u.dead?.90:ghost?(actors?.97:.88):1)*vis,0,0,stasis?Math.min(1,.46+vanish*.54):flash)
    if(u.dead)return
    if(!actors&&!stasis)equipped(b,1)
    if(b.spark){
      const {x,y,tint,pulse}=b.spark
      const effigy=!!u.gear.doll
      glow(x,y,effigy?22+36*pulse:34+31*pulse,tint,((effigy?.13:.46)+.35*pulse)*vis)
      sprite('star',x,y,8+8*pulse,12+12*pulse,tint,(effigy?pulse:.86)*vis,1,t*.079)
    }
    if(t-u.healAt<12)glow(x,y-30,131,u.healTint,(12-t+u.healAt)*.066*vis)
    if(u.primed)glow(x,y-37,115,0xf62144,.59*vis)
    if(u.slowUntil>t)sprite('crest',x,y,81,46,0xcd72fc,.88*vis,1,t*.014)
    if(!actors&&u.arm.magic&&(u.kind===2||u.kind===15)){
      const p=u.angle,dx=Math.cos(p),dy=Math.sin(p)
      const bright=(u.attack?1:.56)*vis
      const orbCol=u.kind===15?0xc855ff:0x39fafa
      for(const s of [-1,1]){
        const a=x+dx*19+s*dy*15,b=y-40+dy*13-s*dx*10
        glow(a,b,29,orbCol,bright)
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
  function drawChest(c,t){
    const w=88,h=w*CHEST_BOX[3]/CHEST_BOX[2]
    const x=c.x,y=c.y,open=Boolean(c.opened)
    sprite('shadow',x,y+2,92,36,0x090507,.65)
    if(!open){
      const pulse=.46+.16*Math.sin(t*.12)
      glow(x,y-28,140,0xffcf5c,pulse)
      sprite('ring',x,y,80,46,0xffdc7a,.78,1)
    }
    gpu.draw(CRYPT_SHEET,x-w*.5,y-h*CHEST_BOX[4],w,h,CHEST_BOX,open?0x7c7468:0xfff6dc,open?.68:1)
    if(!open){
      for(let j=0;j<4;j++){
        const f=(t*.024+j*.25)%1
        sprite('star',x+Math.sin(j*11+f*4)*26,y-26-f*56,10,12,0xffe891,(1-f)*.9,1)
      }
    }
  }
  function overhead(b,t,w,dense){
    const {u,x,y,vanish}=b,ghost=u.hero&&u!==w.player,head=b.headY??y-(u.hero?94:84)*u.type.size
    if(vanish>.15)return
    const item=!u.hero&&upgrade(u,w.player)
    const itemIcon=item?itemTile(item):null
    if(u.dead){
      if(itemIcon){
        glow(x,y-10,78,gold,.68)
        sprite('socket',x,y-22,33,33)
        sprite(itemIcon,x,y-22,20,20,isGoldItem(item)?relicGold:white,1,0,.53)
      }
      return
    }
    if(itemIcon&&u.state!=='report'){
      const xx=x+32,yy=head-12
      sprite('socket',xx,yy,28,28)
      sprite(itemIcon,xx,yy,18,18,isGoldItem(item)?relicGold:white,1,0,.53)
    }
    if(t-u.found<31){
      const fIcon=itemTile(u.find)
      if(fIcon){
        const yy=head-37-(t-u.found)*.89
        sprite('socket',x,yy,39,39)
        sprite(fIcon,x,yy,26,26,isGoldItem(u.find)?relicGold:white,1,0,.55)
      }
    }
    if(t-u.blockAt<9){
      const bKey=u.parried?'rapier':itemTile(u.gear.shield)||(u.gear.mail?'mail':'leather')
      sprite(bKey,x-23,head-28,25,25)
    }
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
    if(!u.hero&&u.optional){
      sprite('star',x,head-23+Math.sin(t*.12)*2,13,15,0xffd066,.92,1)
    }
    if(!u.hero||ghost){
      if(dense&&!ghost&&u.hp===u.type.hp&&u.id!==focus&&u.id!==w.player.target)return
      const len=u.hero?47:u.kind===14?54:40,xx=x-len/2,yy=head-9
      const n=u.hp/u.type.hp
      rect(x,yy,len+3,6,0x1d1110,.94)
      rect(x,yy,len,3.35,0x3d1b1b,1)
      const lost=u.hitLoss/u.type.hp*clamp((10-(t-u.hitAt))/7,0,1)
      if(lost>0)rect(xx+len*(n+lost*.5),yy,len*lost,3.35,0xffdc93,.9)
      rect(xx+len*n/2,yy,len*n,3.35,ghost?0x66cfe0:u.optional?0xe39d34:0xde3924,1)
      rect(xx+len*n/2,yy-1,len*n,.86,ghost?white:u.optional?0xffe49c:0xff9474,.8)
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
    const density=clamp(1.15-.033*impacts.length,.44,1)
    mends=mends.filter(e=>t-e.t<13)
    for(const e of mends){
      const age=(t-e.t)/13,source=bodies.find(b=>b.u===e.from),dest=bodies.find(b=>b.u===e.u)
      if(!source||!dest)continue
      const sx=source.spark?.x??source.x,sy=source.spark?.y??source.y-44
      for(let j=0;j<10;j++){
        const f=Math.min(1,Math.max(0,age*1.55-j*.052))
        const x=sx+(dest.x-sx)*f,y=sy+(dest.y-38-sy)*f-26*Math.sin(f*PI)
        glow(x,y,32-j*1.8,0x40ffb3,(1-age)*.59)
        sprite('dot',x,y,5-j*.38,4-j*.3,0xc4ffb3,1-age,1)
      }
    }
    for(const s of w.shots){
      const v=w.actors[s.v]
      if(!v.hero&&!visible(w.player,v))continue
      const f=clamp((t-s.at)/(s.end-s.at),0,1),dx=v.x-s.x,dy=v.y-s.y
      const x=s.x+dx*f,y=s.y+dy*f-33-4*Math.sin(PI*f),a=Math.atan2(dy,dx),arrow=s.arm.key.endsWith('bow')||s.arm.cat==='bow'||s.arm.cat==='crossbow'
      if(s.arm.magic){
        const tint=s.arm.cat==='buffer'?0xffe278:s.arm.key==='relicStaff'?0xffe278:s.arm.key==='staff'||s.arm.cat==='battleMage'?ice:s.arm.key==='hex'?0xc855ff:s.arm.key==='charm'?0xbd6bff:0xff7939
        for(let j=0;j<6;j++)glow(x-j*8*Math.cos(a),y-j*8*Math.sin(a),47-j*4,tint,.87-j*.126)
        sprite('star',x,y,21,24,white,.89,1,t)
        continue
      }
      if(s.arm.cat==='thrown'){
        sprite('axe',x,y,26,26,isGoldItem(s.arm.key)?relicGold:0xe8dcc2,1,0,t*1.1)
        continue
      }
      const trailCol=s.arm.key==='warbow'||s.arm.cat==='crossbow'?0xffe588:arrow?0xff6e2b:0xffdb9b
      for(let i=0;i<7;i++)sprite('dot',x-i*6*Math.cos(a),y-i*6*Math.sin(a),17-i,3.6-i*.42,trailCol,.85-i*.14,1,a)
      if(arrow)sprite('arrow',x,y,36,36,s.arm.key==='warbow'?0xfff1a8:0xffd498,1,0,a)
      else{sprite('dot',x,y,9,9,0x3d2b21);sprite('dot',x,y-1,7,7,0xc6b492)}
    }
    trails=trails.filter(p=>t-p.t<5)
    for(const p of trails){
      const f=(t-p.t)/5,a=Math.atan2(Math.sin(p.angle)*.67,Math.cos(p.angle))
      const x=p.x+Math.cos(p.angle)*11,y=p.y+Math.sin(p.angle)*7
      if(['sword','runeblade','rapier','spear'].includes(p.kind))sprite('thrust',x+p.r*.54*Math.cos(p.angle),y+p.r*.36*Math.sin(p.angle),p.r*1.4,48,p.kind==='runeblade'?0xffe680:p.kind==='rapier'?0xffecdb:0xffad73,.8*(1-f)*density,1,a)
      else sprite('slash',x,y,p.r*2.2,p.r*1.52,p.hero?0xffdf9f:0xfa8e66,(1-f)*.72*density,1,a+(f-.4)*1.45)
    }
    impacts=impacts.filter(p=>t-p.t<5)
    for(const p of impacts){
      const f=(t-p.t)/5,r=p.force*(29+51*Math.sqrt(f)),a=(1-f)**2*density*.78
      glow(p.x,p.y,82*p.force,p.color,.47*a)
      sprite('impact',p.x,p.y,r,r*.78,p.color,a,1,p.a)
      sprite('star',p.x,p.y,r*.75,r*.37,white,.66*a,1,p.a+.4)
    }
    parts=parts.filter(p=>t-p.t<p.duration)
    for(const p of parts){
      const f=(t-p.t)/p.duration,k=(1-f)*density,r=p.r*(1-.65*f)
      const x=p.x+p.dx*f,y=p.y+p.dy*f+(p.magic?0:34*f*f)
      sprite('dot',x,y,r*(p.magic?3:1.38),r*.77,p.c,k,Number(p.magic),p.a)
      if(p.magic&&p.r>4)glow(x,y,18,p.c,.37*k)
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
      // Prioritize required enemies when listening, falling back to any enemy if needed.
      const required=w.enemies.filter(e=>!e.optional)
      const foe=closest(w.player,required)||closest(w.player,w.enemies)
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
    const crypt=currentBiome==='crypt'
    for(let i=0;i<(crypt?34:55);i++){
      const f=(t*.0023+i*.673)%1,x=cam.x+(1783*i+Math.sin(f*4)*47)%cam.w,y=cam.y+(1247*i+1160-f*164)%cam.h
      const col=crypt?(i%3?0x7b92c4:0xffb85c):(i%3?0xff8e31:0xffe9ba)
      sprite('dot',x,y,1.4,2.5,col,(crypt?.42:.66)*Math.sin(f*PI),1,f*3)
    }
  }
  function paint(w,fraction,dt,fall=0){
    if(disposed||gl?.isContextLost())return
    lastWorld=w
    const t=w.tick+fraction
    camera(w.player,false,dt,fraction)
    const volumes=actors?architecture(cam):[]
    const light=lighting(w,cam,t)
    bodies.length=0
    for(const u of w.actors)if(u&&!u.consumed&&(u.hero||visible(w.player,u))){
      if(u.hero&&u.frozen&&(u.frozen<0||fadeOf(u,t)>=1))continue
      if(u.x<cam.x-180||u.x>cam.x+cam.w+180||u.y<cam.y-160||u.y>cam.y+cam.h+220)continue
      bodies.push(bodyInfo(u,t,fall))
    }
    bodies.sort((a,b)=>(+!!b.u.dead)-(+!!a.u.dead)||a.y-b.y)
    actors?.render(volumes.length?bodies.concat(volumes):bodies,w,t,dt,fall,light,canvas.width/cam.w)
    gpu.start(cam,light,t)
    const terrain=landscape(gpu,cam,t,w.player,sprite)
    if(marker){
      const f=(t-marker.t)/18
      if(f<1)sprite('crest',marker.x,marker.y,62-f*31,36-f*19,gold,1-f,1)
      else marker=null
    }
    for(const b of bodies)under(b,t,w)
    const chests=(w.chests||[]).slice().sort((a,b)=>a.y-b.y)
    let count=0,j=0,ci=0
    for(const b of bodies){
      if(!b.u.dead){
        while(j<terrain.local.length&&terrain.local[j].y<=b.y)terrain.object(terrain.local[j++])
        while(ci<chests.length&&chests[ci].y<=b.y)drawChest(chests[ci++],t)
      }
      body(b,t,w)
      if(living(b.u))count++
    }
    while(j<terrain.local.length)terrain.object(terrain.local[j++])
    while(ci<chests.length)drawChest(chests[ci++],t)
    terrain.smoke()
    for(const b of bodies)if(b.u!==w.player)overhead(b,t,w,count>7)
    const pb=bodies.find(b=>b.u===w.player)
    if(pb)overhead(pb,t,w,false)
    resolveEffects(w,t+fall)
    gpu.finish()
  }
  function reset(w){
    if(disposed)return
    parts=[];damages=[];trails=[];impacts=[];rescues=[];mends=[];kickX=kickY=0;marker=null;focus=-1
    listenUntil=listenAt=0;lastGear=''
    gpu.configure(WIDTH/1536,currentBiome==='crypt')
    resize();camera(w.player,true,0)
    paint(w,0,0)
  }
  function listen(){
    const now=performance.now()
    listenAt=now;listenUntil=now+LISTEN_MS
  }
  // Free GPU textures, buffers, scenery cache, and terrain data when leaving a chapter.
  function dispose(){
    if(disposed)return
    disposed=true
    canvas.removeEventListener('webglcontextlost',lost)
    canvas.removeEventListener('webglcontextrestored',restore)
    actors?.dispose()
    lastWorld=null;mends=[]
    gpu.dispose()
    parts=[];bodies=[];damages=[];trails=[];impacts=[];rescues=[]
    sheets.length=0
    clearScenery()
    unloadLand()
  }
  return {cam,loadout,reset,resize,paint,consume,toMap,pick,listen,dispose,isListening:()=>performance.now()<listenUntil,hover:id=>focus=id,mark:(p,t)=>marker={...p,t},
    magnify:(delta,mode=0)=>{
      const px=delta*(mode===1?32:mode===2?130:1)
      if(Number.isFinite(px))zoomGoal=clamp(zoomGoal*Math.exp(-clamp(px,-250,250)*.00115),.77,actors?2.5:1.82)
    },
    resolution:q=>{quality=q;resize()},get name(){return gpu.name},get scale(){return quality}}
}
