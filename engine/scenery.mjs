import {ACTORS,SHADOW} from './actors.mjs'
import {span} from './crypt.mjs'
import {props,revision,WIDTH,HEIGHT,currentBiome} from './land.mjs'

export const atlases=['wood','ruins','outpost','crags']
// Source boundaries and foot lines in the 1536 x 1024 art atlases:
// 0=wood, 1=ruins, 2=outpost, 3=crags, 4=ash, 5=crypt-props
const boxes=[
  [[6,3,470,504,.93],[500,4,529,497,.93],[1050,1,475,505,.93],
   [0,515,467,509,.93],[487,518,539,506,.93],[1030,518,503,501,.87]],
  [[6,10,506,480,.72],[518,48,502,443,.70],[1038,8,494,488,.73],
   [6,539,504,475,.68],[524,518,482,480,.77],[1028,534,505,452,.63]],
  [[0,0,519,453,.76],[530,54,488,400,.76],[1031,7,500,450,.78],
   [11,487,484,491,.77],[526,461,448,534,.81],[1032,505,502,480,.74]],
  [[5,32,504,468,.67],[519,44,498,456,.68],[1026,39,506,462,.72],
   [2,524,506,486,.68],[515,511,504,506,.72],[1026,521,507,488,.65]],
  [[2,3,455,499,.82],[467,3,539,501,.73],[1026,69,507,427,.71],
   [2,575,477,415,.71],[491,567,510,394,.68],[1011,543,520,436,.72]],
  // 5: crypt-props.webp (pillar, sarcophagus, brazier, archway, treasure chest, bones)
  [[170,57,173,413,.88],[572,115,392,326,.72],[1168,94,223,358,.85],
   [62,587,389,379,.78],[604,607,328,340,.76],[1093,670,374,235,.65]]
]
export const CHEST_BOX=boxes[5][4]
export const CRYPT_SHEET=29
let scenery=[],loaded=-1

export function clearScenery(){scenery=[];loaded=-1}

// Map space light positions are shared by the ground and the articulated models.
function prepareScenery(){
  if(loaded!==revision){loaded=revision;scenery=props.map(propInfo)}
}
const lightData=new Float32Array(8*8)
export function lighting(w,cam,t){
  prepareScenery()
  const local=[]
  function push(x,y,z,r,red,green,blue){
    if(x<cam.x-r||x>cam.x+cam.w+r||y<cam.y-r||y>cam.y+cam.h+r)return
    const d=(w.player.x-x)**2+(w.player.y-y)**2
    local.push({d,data:[x,y*1.5,z,r,red,green,blue,0]})
  }
  for(const p of scenery)if(p.flame){
    const f=p.flame,a=1+.084*Math.sin(t*.27+p.i)+.09*Math.sin(t*.73)
    push(f.x,p.y,p.volume?80*p.volume.n:54,Math.min(395,155+161*f.s),3.8*a,1.09*a,.24*a)
  }
  for(const h of w.heroes)if(h&&!h.frozen&&!h.dead){
    if(t-h.castAt<15||t-h.healAt<10&&h.healTint===0x60ff83)
      push(h.x,h.y,46,148,.16,2.1,.85)
    else if(h.arm.magic&&h.attack)push(h.x,h.y,63,185,.3,1.1,2.16)
  }
  for(const shot of w.shots)if(shot.arm.magic){
    const target=w.actors[shot.v],frac=Math.min(1,(t-shot.at)/(shot.end-shot.at))
    if(target&&w.actors[shot.source]?.hero)
      push(shot.x+(target.x-shot.x)*frac,shot.y+(target.y-shot.y)*frac,36,155,.28,1.6,3.15)
  }
  local.sort((a,b)=>a.d-b.d)
  const count=Math.min(8,local.length)
  for(let i=0;i<count;i++)lightData.set(local[i].data,i*8)
  return {data:lightData,count,crypt:currentBiome==='crypt'}
}

function propInfo(p,i){
  const hash=Math.floor(p.x*.63+p.y*1.37)%13
  let sheet=p.atlas==='crypt'?5:atlases.indexOf(p.atlas),kind=p.kind
  if(sheet===0&&kind===4&&currentBiome==='surface'&&hash!==2&&p.y>2460&&p.x<2360){
    sheet=4;kind=hash<6?0:hash<9?3:hash<11?5:4
  }
  if(sheet===1&&kind<2&&hash%2===0&&p.x!==1146){sheet=4;kind=1+hash%3%2}
  if(sheet===1&&kind===3&&hash<7){sheet=4;kind=hash<3?3:5}
  const [sx,sy,sw,sh,base]=boxes[sheet][kind]
  const w=p.width*(sheet===4&&p.atlas==='wood'?.64:1),h=w*sh/sw
  const box=[sx+(p.flip?sw:0),sy,p.flip?-sw:sw,sh]
  const tree=sheet===0&&p.kind!==5
  const fire=(sheet===5&&kind===2)||(sheet===4&&kind===1&&hash%3===0)||(sheet===1&&p.kind<2)||(sheet===2&&p.kind===3)
  const dy=sheet===5?.44:sheet===2?.55:sheet===4?.71:p.kind===1?.43:.495
  const flame=fire?{x:p.x+(p.kind===1&&sheet===1?.22:.016)*w*(p.flip?-1:1),y:p.y-h*(base-dy),s:sheet===5?w/140:sheet===2?w/92:sheet===4?w/438:w/322}:null
  // Crypt props & treasure chests live at CRYPT_SHEET (LRU slot), so they work in both crypts and surface maps.
  const texSheet=sheet===5?CRYPT_SHEET:sheet===4?15:9+sheet
  return {kind,x:p.x,y:p.y,left:p.x-w*.5,top:p.y-h*base,w,h,tree,sheet:texSheet,box,flame,i,base,
    shadow:[box[0],sy+sh,box[2],-sh],
    standing:p.occludes,c:sheet===5?0xdbe0e8:p.atlas==='crags'?0xcbd6da:sheet===0&&kind===4?0x837c72:p.atlas==='wood'?0xcdd6dc:0xffffff}
}
function nearby(p,cam){
  return p.left<=cam.x+cam.w+110&&p.top<=cam.y+cam.h+110&&p.left+p.w>=cam.x-110&&p.top+p.h>=cam.y-115
}
export function architecture(cam){
  prepareScenery()
  const volumes=[]
  for(const p of scenery)if(p.sheet===CRYPT_SHEET&&p.kind<4&&nearby(p,cam)){
    const angle=p.kind===0?.34:p.kind===1?(p.box[2]<0?-.63:.63):p.kind===2?0:-.12
    const n=p.w/span[p.kind]
    p.volume={x:p.x,y:p.y,prop:p.kind,angle,n}
    if(p.flame)p.flame.y=p.y-n*63
    volumes.push(p.volume)
  }
  return volumes
}
export function landscape(gpu,cam,t,player,sprite){
  prepareScenery()
  const local=[],fires=[]
  gpu.draw(0,0,0,WIDTH,HEIGHT,[0,0,1536,1024])
  for(const p of scenery){
    if(!nearby(p,cam))continue
    const {x,y,w,h,tree,box,sheet,standing,flame}=p
    if(p.volume){
      const {left,top,n,width,height,frame}=p.volume
      gpu.draw(SHADOW,left+32*n,top+(154-104/1.5)*n,width,height/1.5,frame,0,.41)
    }else if(tree||standing)gpu.draw(sheet,x-w*.34,y-h*.39*(1-p.base),w,h*.39,p.shadow,0,.095,0,0,0,w*.39)
    sprite('shadow',x,y-h*.022,w*(tree?.59:1.12),w*(tree?.16:.46),0x0c0a09,standing?.57:.34)
    if(flame){
      fires.push(flame)
      sprite('glow',x,y+23,2.1*w,w*1.36,0xff6e15,.6+.048*Math.sin(t*.36+p.i),1)
    }
    local.push(p)
  }
  function object(p){
    const {w,h,x,y,left,top,box,tree,sheet,c,standing,flame}=p
    const covers=standing&&player.y<=y&&player.y>top-13&&Math.abs(player.x-x)<w*.43
    const wind=tree?Math.sin(t*.065+x)*w*.009:0
    if(p.volume){
      const b=p.volume
      const behind=flame&&player.y<=y&&player.y>top-18&&Math.abs(player.x-x)<w*.5
      gpu.draw(ACTORS,b.left,b.top,b.width,b.height,b.frame,0xffffff,covers||behind?.29:1)
      if(behind)return
    }else gpu.draw(sheet,left,top,w,h,box,c,covers?.33:1,0,0,0,wind)
    if(!flame||covers)return
    const a=flame.x,b=flame.y,s=flame.s
    sprite('glow',a,b,s*210,s*226,0xff620c,.73+.13*Math.sin(t*.42+p.i),1)
    for(let j=0;j<15;j++){
      const f=(t*.033+j*.313+p.i*.351)%1
      const drift=Math.sin(j*9+p.i*3+f*4),r=(1-f)*24*s
      sprite('glow',a+drift*12*s,b+3-39*s*f,r,2*r,0xff7510,(1-f)*.78,1,drift*.42)
      sprite('dot',a+s*(j-7)*3+Math.sin(f*4+j)*5,b-90*f*s,1.4,3,0xff971d,(1-f)*.9,1,drift*.6)
    }
  }
  function smoke(){
    for(const {x,y,s} of fires)for(let j=0;j<5;j++){
      const f=(j*.21+t*.00265+x*.0007)%1
      sprite('haze',x-162*f*s+j*8,y-231*f*s,(146+265*f)*s,(170+243*f)*s,0x221d21,.34*Math.sin(f*Math.PI))
    }
    for(const {x,y,s} of fires)sprite('glow',x,y+52*s,436*s,267*s,0xff710e,.192,1)
    for(let j=0;j<8;j++){
      const f=(t*.00054+j*.373)%1
      const x=cam.x+(j*.73%1)*cam.w+270*(.5-f),y=cam.y+(j*.461%1)*cam.h-120*f
      sprite('haze',x,y,910,308,currentBiome==='crypt'?0x646a88:0x8da9ba,(currentBiome==='crypt'?.08:.126)*Math.sin(f*Math.PI),1,-.23)
    }
  }
  return {local,object,smoke}
}
