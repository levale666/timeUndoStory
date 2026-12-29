import {shape,MAT,TAU,cos,sin,add,mul} from './mesh.mjs'
import {equipment} from './weapons3d.mjs'
import {itemTile,isGoldItem,weapons} from './gear.mjs'
const {cloth,iron,gilt,skin,hide,hair,bone,mail,light}=MAT
const steel=0xa0afbf,silver=0xe8e1cb,gold=0xd8a34b,dark=0x231a1a,boot=0x402923,leather=0x7d472b,ivory=0xd7c9a7
const locks=[0x483124,0x281c1c,0x793d24,0xb28043,0xc6bba2,0x43312c,0x9f552d,0x201c20,0x775443,0x5b4533]
const colors=[0x1b587a,0x23644e,0x503983,0x863b20,0x8e3023,0x6d3926,0x932616,0x167456,0x763324,0x315f42,0x1b4073,0xe9d6a4,0x493840,0x322934,0x694538,0x652146,0x73342b,0x872618,0x561021,0x4c2131]
export function appearance(u,desc){
  const k=u.kind,portrait=desc?.sandboxPortrait?desc.portrait:null
  const female=portrait!=null?portrait%20>=10:[1,7,11].includes(k)
  const goblin=k>=3&&k<=6,orc=k===17,giant=k===14,skull=k===12,knight=k===18
  const broad=giant?1.45:orc?1.25:knight?1.19:k===6?1.15:skull?.8:female?.88:1
  const aq=u.armorPieces||{},helm=u.gear.helmet,focus=weapons[u.gear.doll]?.tier||Number(!!u.gear.doll)
  const weight=aq.chest?.weight||(u.gear.mail||knight||k===6?'heavy':u.gear.leather?'leather':null)
  const weapon=itemTile(u.arm.key)
  const accent=focus?0x147455:portrait!=null?u.baseClass==='neophyte'?(u.arm.cat==='buffer'?0x93501c:0x4b3887):u.baseClass==='ranger'?0x26604b:0x224f78:colors[k]
  const face=skull?ivory:giant?0x7a8174:orc?0x708c47:goblin?0x87994a:k===15?0x442e41:portrait!=null?[0xd39871,0xe4a477,0xaa6d51,0xd8996d][portrait%4]:female?0xeab38e:0xcb9067
  const magic=u.arm.magic?(u.arm.cat==='buffer'?0xffc15e:weapon==='charm'||k===15?0xdb5fff:weapon==='cross'?0x61ffac:u.arm.key==='relicStaff'?0xffdc72:0x65eaff):0
  const mane=portrait!=null?locks[portrait%10]:[7,8,2].includes(k)?0xd6c3ab:k===1?0xbc5126:0x392521
  const hood=!helm&&!goblin&&!orc&&!giant&&!skull&&!knight&&(focus||k===15||k===16||k===9||k===2)
  const scale=giant?1.04:goblin?.82:skull?.94:1
  return {kind:k,portrait,female,goblin,orc,giant,skull,knight,broad,accent,face,mane,hood,
    weight,helm,focus,weapon,magic,scale,shield:u.gear.shield,high:isGoldItem(u.arm.key),
    glove:aq.gloves?.weight,greave:aq.greaves?.weight,shoe:aq.boots?.weight,
    cape:u.hero||k===6||k===15||k===16||knight,robe:!!focus||k===15||k===11||weight==='cloth'||k===2}
}

function head(g,d){
  const {orb,bar,lathe,band,line}=g
  const {face:c,skull,knight,mane,hood,helm,orc,goblin,giant,female}=d
  const beast=goblin||orc||giant,r=beast?11:8.3,w=beast?10.4:7.8
  const metal=knight?0x52637a:steel
  g.joint(2)
  lathe([[-10,3,4,3],[-8,r*.78,w*.75,1.6],[-3,r,w,.4],[4,r,w],[9,r*.84,w*.88,-.4],[11,3,3,-1]],c,skull?bone:skin,14)
  if(!knight){
    orb([r*.87,0,-2],[beast?3.4:2,beast?2.7:1.44,2.8],c,skin)
    for(const s of [-1,1]){
      if(beast){
        bar([0,w*.8*s,1],[-4,w*2.07*s,9],4,0,c,skin)
        bar([r*.95,s*5,-8],[r*1.16,s*6,-2],1.6,.1,ivory,bone)
      }else orb([-.3,s*w,0],[1.3,1.3,2.45],c,skin,6)
      orb([r*.86,w*.4*s,1],[1.1,skull?2.9:1.9,skull?2.5:1.1],0x211413)
      if(skull||beast||d.kind===15)orb([r*.98,w*.42*s,1],[.75,1.1,.75],skull?0x8ff0ff:0xff6b1d,light,6)
      if(!skull){
        orb([r*.73,w*.46*s,-1.9],[1.65,2.12,1.48],c,skin,8)
        bar([r*.85,.2,-4],[r*.79,s*w*.36,-4.3],.33,.29,0x582f29)
      }
      bar([r,w*.16*s,2.35],[r*.8,w*.77*s,3.5],.82,1.14,beast?0x4d4923:mane,hair)
    }
    if(skull)for(let i=-3;i<=3;i++)bar([8,i*1.32,-4],[8,i*1.32,-8],.62,.58,ivory,bone,5)
    else if(!female&&!beast&&!hood){
      for(let i=-4;i<=4;i++)bar([r*.83-Math.abs(i)*.65,i*1.47,-4.7],[r*.76,i*.94,-14+Math.abs(i)*1.2],2.2,1,mane,hair)
    }
  }
  if(helm||knight||d.kind===6){
    const trim=helm==='crown'||knight||d.kind===6?gold:silver
    lathe([[1,r+1,w+1],[5,r+1.3,w+1.3],[10,r*.86,w*.9],[13,3,3],[14,.4,.4]],metal,iron,16)
    band(1,r+1.8,w+1.84,1.35,trim,gilt)
    for(const s of [-1,1]){
      bar([2,(w-1)*s,2],[4,(w-1.3)*s,-9],3.25,1.84,metal,iron)
      if(knight||d.kind===6)bar([-1,s*w,5],[-8,s*(w+6),20],3.7,.1,trim,gilt)
    }
    if(knight){
      lathe([[-10,5,5,2],[-6,r+1,w*.98,1],[0,r+1,w+1]],metal,iron)
      for(let i=-2;i<=2;i++)line([[10-i*i*.34,i*2,-2],[9-i*i*.34,i*2,-7]],.5,dark)
      bar([9,-5,.6],[9,5,.6],.6,.6,0xff461e,light)
    }else bar([r+1,0,3],[r+1.6,0,-4],1.35,1,trim,gilt)
    line([[r+1,0,2],[r*.9,0,9],[1,0,14],[-5,0,12],[-r,0,5]],1.2,trim,gilt)
  }else if(hood){
    const ring=[[-12,14,-5],[-4,11,-4],[4,12,-3],[10,11,-1],[15,7,0],[17,.02,-1]]
    g.sheet(5,24,(i,t)=>{
      const [h,r,shift]=ring[i],a=(t-.5)*(i>2?TAU:4.68)+Math.PI
      return [shift+r*1.36*cos(a),r*sin(a),h+cos(a)*Math.min(1.35,r)]
    },d.accent,cloth,false)
    for(const s of [-1,1]){
      line([[6,9*s,-12],[8,8*s,-3],[10,8*s,5],[14,0,11]],.84,gold,gilt)
      bar([5,6*s,2],[6,9*s,-14],1.8,.4,mane,hair)
    }
    for(const side of [-1,1]){
      const seam=[[11,1*side,14],[6,5*side,15],[-1,6.4*side,15],[-10,6*side,12],[-15,4*side,6]]
      line(seam,.46,0xb8925c,gilt)
    }
    orb([13.8,0,10],[1.65,1.8,2.45],d.focus?0x50fcb4:0xc0b1ff,light)
  }else if(!skull&&(!beast||orc)){
    lathe([[3,r*.98,w+.6,-1],[9,r+.6,w+1,-1],[13,6.7,5,-2],[14,.4,.4,-2]],mane,hair,14)
    for(let i=0;i<14;i++){
      const a=i*TAU/14,f=cos(a),s=sin(a)
      const tip=f>.3?3+f*3:-(female?12:3)+3*sin(a*5)
      const q=[-1+f*(r-.3),s*(w+.15),8+1.5*cos(a*5)]
      bar([-3+cos(a-.32)*4,s*4,12],q,2,2.85,mane,hair,8)
      bar(q,[-1+cos(a+.16)*(r+1.5),sin(a+.16)*(w+1.3),tip],2.94,.13,mane,hair,8)
    }
    if(female){
      orb([-8,0,8],[5,6,5],mane,hair)
      bar([-10,0,6],[-18,1,-19],5.3,1.1,mane,hair)
      orb([-12,0,4],[4.5,4.8,2],gold,gilt)
    }
  }
}

function clothwork(g,d){
  const {sheet,bar,line}=g
  const {broad:b,accent}=d
  if(d.cape){
    g.joint(4)
    // Fluted wool mantle with a woven edge. Back faces share the same normals.
    const cape=(h,t)=>{
      const v=t*2-1,wave=cos(t*30+.4*h)
      return [-7-h*12+wave*(1.2+h*1.75)+v*v*6,(16+h*5)*v*b,-h*(d.robe?59:50)+h*h*(v*v*8+wave*2.5)]
    }
    sheet(8,30,(i,t)=>cape(i/8,t),accent,cloth,false,(i,t)=>.84+.1*cos(t*30))
    for(const f of [.88,.98])sheet(1,30,(i,t)=>add(cape(f+i*.017,t),[-.32,0,0]),gold,gilt,false)
    for(const s of [0,1])line(Array.from({length:9},(_,i)=>cape(i/8,s)),.67,gold,gilt)
    const emblem=(h,t)=>add(cape(h,t),[-.72,0,0])
    for(const s of [-1,1]){
      line([emblem(.24,.5),emblem(.4,.5+.15*s),emblem(.64,.5)],.8,silver,gilt)
      bar(emblem(.42,.5),emblem(.39,.5+.145*s),1.2,.4,gold,gilt)
    }
    bar(emblem(.31,.5),emblem(.56,.5),1.36,.15,gold,gilt)
  }
  g.joint(3)
  if(d.robe){
    g.joint(21)
    function skirt(h,t){
      const a=(t-.5)*(TAU-h*1.08)+Math.PI
      const r=1+h*(.66+.077*cos(9*a))
      return [cos(a)*r*(12+4*h)+4*h,sin(a)*r*16*b,7-46*h+2*h*sin(7*a)+6*h*Math.max(0,cos(a))]
    }
    sheet(8,44,(i,t)=>skirt(i/8,t),d.kind===11?0xf7ebcd:accent,cloth,false,(i,t)=>.84+.14*sin(t*52))
    for(const row of [.88,.95])sheet(1,44,(i,t)=>mul(skirt(row+i*.025,t),1.015),gold,gilt,false)
    for(const side of [0,1])line(Array.from({length:9},(_,i)=>skirt(i/8,side)),.52,gold,gilt)
  }else{
    for(let j=0;j<12;j++){
      const a=j*TAU/12
      const flap=(z,t)=>[(11+z*3)*cos(a+t*.55),(14+z*3)*b*sin(a+t*.55),7-z*(16+3*cos(a*4))]
      sheet(2,4,(i,t)=>flap(i*.5,t),j%2?leather:boot,hide,false)
      line([flap(.97,0),flap(.97,.5),flap(.97,1)],.52,gold,gilt)
    }
  }
  g.joint(3)
  sheet(6,6,(i,t)=>[12+i*.58+sin(t*9),b*(t-.5)*(11+i*.43),5-i*4.6+Math.abs(t-.5)*i],accent,cloth,false)
  line([[16,-4,-17],[16,0,-22],[16,4,-17]],.8,gold,gilt)
}
function torso(g,d){
  const {lathe,band,orb,bar,line}=g
  const {broad:b,weight,accent,face,skull,knight}=d
  const plate=weight==='heavy',clothSuit=weight==='cloth'||d.robe
  const mat=plate?iron:clothSuit?cloth:hide
  const base=plate?knight?0x425165:0x8d9eae:clothSuit?d.kind===11?0xffefd0:accent:weight?0x72402b:0x6b5945
  g.joint(1)
  if(skull){
    bar([0,0,0],[0,0,36],3,3.7,ivory,bone)
    for(let j=0;j<6;j++)for(const s of [-1,1]){
      const z=11+j*3
      line([[-4,0,z],[-2,s*10,z+1],[7,12*s,z],[10,5*s,z-2],[10,0,z]],1.25,ivory,bone)
    }
  }else{
    lathe([[-1,10,12*b],[6,10,12*b],[12,9.6,11.8*b],[21,12,15*b,1],[25,12,16*b,1],[30,10,16*b],[34,7,9*b],[35,1,1]],base,mat,20)
    if(plate){
      for(let i=0;i<3;i++){
        const z=7+i*4.3
        lathe([[z,11+i*.6,(13+i)*b],[z+4,10+i*.63,(12.6+i)*b]],base,iron)
        band(z,11.2+i*.6,(13.25+i)*b,.76,i?steel:gold,gilt)
      }
      for(const s of [-1,1]){
        line([[12,0,18],[12,8*s,23],[7,14*b*s,30]],1.2,gold,gilt)
        line([[12,0,18],[12,10*s,20],[9,13*b*s,23]],.78,silver,iron)
      }
      bar([13,0,17],[13.6,0,30],.6,1.3,silver,iron)
    }else{
      line([[6,-13*b,32],[12,-7*b,26],[13.5,0,22],[10.5,7*b,15],[7,10*b,9]],2.36,boot,hide)
      for(let j=0;j<4;j++)orb([12+(j%2),1-j*2,22+j*1.5],[.87,.94,.89],gold,gilt,5)
    }
  }
  bar([0,0,27],[1,0,39],6.3,5,face,skin)
  for(let j=0;j<3;j++)band(29+j*1.87,12.2-j*.72,(15-j*1.45)*b,2.6,accent,cloth)
  orb([11,0,31],[2.45,3.2,3.2],gold,gilt)
  orb([13,0,31],[1.25,1.75,1.65],d.focus?0x4fefac:0xdb3b25,d.focus?light:gilt)
  if(d.weapon==='bow'||d.weapon==='longbow'){
    const a=[-11,-11,5],b=[-12,15,36]
    bar(a,b,4,5,leather,hide)
    bar([-12,12,32],b,5.2,5.3,gold,gilt)
    for(let i=-2;i<=2;i++){
      bar([-12+i,14,34],[-14+i*2,25+i*1.3,47],.66,.66,ivory)
      bar([-14+i*2,21+i,42],[-14+i*2,25+i*1.3,47],.45,1.47,0xda6850)
    }
  }
  g.joint(3)
  band(3,12.2,14.35*b,5.2,boot,hide)
  for(const z of [2.8,7.8])band(z,12.6,14.62*b,.68,gold,gilt)
  for(let i=0;i<14;i++){
    const a=i*TAU/14
    orb([12.45*cos(a),14.65*b*sin(a),5.5],[.8,.8,.78],gold,gilt,5)
  }
  orb([12.6,0,5],[1.75,3.7,3.7],gold,gilt)
  orb([13.34,0,5],[1.45,2,2],boot,hide)
  orb([3,-14*b,1],[4.9,4,5.3],leather,hide)
  band(1,5,4.25,1.6,boot,hide,3,-14*b)
}

function limbs(g,d){
  const {lathe,band,orb,bar}=g
  const {skull,face,broad:b,weight,accent}=d
  const metal=d.knight?0x546277:steel
  const plate=weight==='heavy',skinArm=d.giant||d.orc||d.goblin
  const shade=skull?ivory:skinArm?face:plate?metal:accent
  const fabric=skull?bone:skinArm?skin:plate?mail:cloth
  for(let i=0;i<2;i++){
    const l=13+i*3,a=5+i*4,s=i?-1:1
    g.joint(l)
    if(skull)bar([0,0,-1],[0,0,24],2.6,2,ivory,bone)
    else{
      lathe([[-2,6,6.6],[5,7.7,7.2],[13,6.7,6.4],[22,5.35,5],[25,4,4]],d.greave==='heavy'?metal:0x47383a,d.greave==='heavy'?iron:cloth)
      band(15,6.56,6.3,2.3,leather,hide)
    }
    g.joint(l+1)
    const greave=plate||d.greave==='heavy'
    orb([2,0,.4],[skull?3:5.2,skull?3:5.2,5],skull?ivory:greave?metal:leather,skull?bone:greave?iron:hide)
    lathe([[0,4,4],[4,5.3,5.3],[9,5.15,5],[17,3.65,3.5],[24,3.85,4]],greave?metal:boot,greave?iron:hide)
    for(const z of [3,7,17,20])band(z,z<10?5.54:4.04,z<10?5.54:4.04,1.15,greave?gold:0x98613e,greave?gilt:hide)
    g.joint(l+2)
    orb([2.6,0,-.3],[8.6,4.3,4.7],d.shoe==='heavy'||plate?metal:boot,plate?iron:hide)
    orb([2.7,0,-3],[8.7,4.55,1.9],dark,hide)
    g.joint(a)
    const f=skull?.52:b
    lathe([[-3,4*f],[2,6.7*f],[10,5.7*f],[16,4.3*f],[19,4*f]],shade,fabric,10)
    if(plate||d.cape||d.orc||d.giant||i&&d.goblin){
      const r=b*(plate?8.5:7.2)
      lathe([[-6,1],[-4,r*.76],[-1,r],[3,r*1.04],[6,r*.91]],plate?metal:d.giant?0x574133:leather,plate?iron:hide)
      band(3,r*1.075,r*1.075,1.46,plate?gold:steel,gilt)
      if(d.knight||d.giant||d.orc||d.kind===6){
        for(let j=-1;j<=1;j++)bar([j*4,s*(r-2),0],[j*5,s*(r+5),-6],2.6,.1,ivory,bone)
      }else if(plate){
        band(6,r*.96,r*.96,2.6,metal,iron)
        band(8.6,r*.97,r*.97,.9,silver,iron)
      }
    }
    g.joint(a+1)
    orb([0,0,0],[4.25*f,4.25*f,4.58*f],skull?ivory:skinArm?face:boot,fabric)
    const gauntlet=d.glove==='heavy'||plate
    lathe([[0,4*f],[4,5.3*f],[10,4.38*f],[18,3.1*f]],skull?ivory:gauntlet?metal:skinArm?face:leather,skull?bone:gauntlet?iron:skinArm?skin:hide,10)
    for(const z of [4,11,15])band(z,(5.84-z*.145)*f,(5.84-z*.145)*f,1.58,gauntlet?gold:boot,gauntlet?gilt:hide)
    g.joint(a+2)
    const glove=skull?ivory:gauntlet?metal:d.glove?boot:face
    orb([0,0,0],[3.6*b,3.64*b,4.04*b],glove,gauntlet?iron:skin)
    orb([2.3,s*1.9,.6],[1.9,1.7,2.9],glove,skin,6)
  }
}
function animal(g,d){
  const {joint,orb,bar,band}=g
  const spider=d.kind===19,fur=0x514b4c,carapace=0x4d263c
  joint(1)
  if(spider){
    orb([-13,0,4],[23,17,16],carapace,hide,16)
    orb([10,0,0],[16,14,12],0x31202c,iron,14)
    for(const s of [-1,1]){
      for(let j=0;j<5;j++){
        bar([-28+j*6,s*2,16+sin(j*.8)*3],[-22+j*6,s*13,11],1.8,.8,0xc13923,hide)
      }
    }
  }else{
    orb([0,0,0],[36,12,14],fur,hair,14)
    orb([17,0,4],[18,15,19],fur,hair,12)
    for(let i=0;i<28;i++){
      const a=i*2.4
      bar([21,10*cos(a),7+12*sin(a)],[3-(i%5),17*cos(a),8+18*sin(a)],4.5,.14,i%2?0x80756a:0x514840,hair)
    }
    joint(3)
    bar([0,0,0],[0,0,16],3.5,6,fur,hair)
    bar([0,0,16],[0,0,34],6,.3,0xb49c7c,hair)
  }
  joint(2)
  orb([0,0,0],[12,10,11],spider?carapace:fur,hide,10)
  if(!spider){
    orb([11,0,-2],[11,6,5],0xb09e8d,hair)
    orb([20,0,-1],[3.4,4,3],dark,hide)
    orb([9,0,-6],[10,6,3],0x651511)
  }
  for(const s of [-1,1]){
    bar([11,s*5,-3],[15,s*5,-11],2,.1,ivory,bone)
    if(!spider)bar([-4,s*6,7],[-9,s*9,21],5,.03,fur,hair)
    for(let j=0;j<(spider?3:1);j++)orb([8-j*2,s*(6+j*1.2),4+j*1.6],[2.5,1.85,1.5],0xff5017,light)
  }
  for(let i=0;i<(spider?8:4);i++){
    const l=5+i*3
    joint(l)
    bar([0,0,0],[0,0,24],spider?3.7:7.8,spider?2.7:4,spider?dark:fur,hide)
    band(18,3.7,3.7,2,spider?carapace:0x968675,hide)
    joint(l+1)
    orb([0,0,0],[4,4,4],spider?carapace:fur,hide)
    bar([0,0,0],[0,0,24],spider?2.8:3.3,spider?.34:2.5,spider?dark:fur,hide)
    joint(l+2)
    if(!spider)orb([2,0,0],[5.4,3.6,3],0x9e9288,hair)
  }
}

export function buildModel(d){
  const g=shape()
  if(d.kind===13||d.kind===19)animal(g,d)
  else {
    clothwork(g,d)
    torso(g,d)
    limbs(g,d)
    head(g,d)
    equipment(g,d)
  }
  return g.finish()
}
