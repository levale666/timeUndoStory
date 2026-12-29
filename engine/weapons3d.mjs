import {MAT,TAU,cos,sin} from './mesh.mjs'
const {iron,gilt,wood,light,hide}=MAT
const steel=0xc4cdd1,edge=0xf7f6de,bronze=0xde9e49,leather=0x562c1a,timber=0x845231
const moss=0x55ffae,cord=0xe2c698

// Blade axis is local Z. The bevels on the two faces catch the light separately.
function blade(g,base,tip,width,metal){
  const {face,line}=g
  for(const s of [-1,1])for(const k of [-1,1]){
    const a=[0,s*width,base],b=[k*width*.38,0,base],c=[k*width*.22,0,tip-10],d=[0,s*width*.74,tip-10]
    face(a,b,c,metal,iron);face(c,d,a,metal,iron);face(c,d,[0,0,tip],edge,iron)
    if(k>0)line([a,d,[0,0,tip]],.32,edge,iron,4)
  }
}

function shield(g,key,color){
  const {bar,orb,face,line}=g
  const round=key==='buckler',r=round?11:key==='small'?13:key==='medium'?15:18
  const pts=[]
  for(let j=0;j<16;j++){
    const a=j*TAU/16,x=cos(a),y=sin(a)
    pts.push([3,r*x*(round?1:y<0?1+y*.44:1),r*y*(round?1:y<0?1.58:.92)])
  }
  pts.push(pts[0])
  for(let j=1;j<pts.length;j++){
    face([8,0,0],pts[j-1],pts[j],color,hide)
    face([1,0,0],pts[j],pts[j-1],leather,hide)
    if(j%2)orb(pts[j],[1,1,1],bronze,gilt,5)
  }
  line(pts,1.25,steel,iron)
  for(const s of [-1,1]){
    bar([8,0,0],[4,s*r*.89,0],2,.75,bronze,gilt)
    bar([8,0,0],[3,0,s*r*(s<0&&!round?1.45:.87)],2.6,.45,bronze,gilt)
  }
  orb([8,0,0],[3,4.6,4.6],bronze,gilt)
  orb([10,0,0],[2.1,3,3],steel,iron)
}

function effigy(g,tier){
  const {bar,line,orb}=g
  if(tier>2){
    bar([0,0,-11],[0,0,15],1.6,1.35,bronze,gilt)
    for(let i=0;i<5;i++){
      const a=i*TAU/5
      line([[0,0,10],[5*cos(a),5*sin(a),17],[3*cos(a),3*sin(a),25]],.8,bronze,gilt)
    }
    orb([0,0,19],[4,4,5],moss,light)
    return
  }
  // Bound straw bundles, red thread and a jade heart.
  for(const s of [-1,1]){
    bar([0,s*1.5,1],[0,s*4,-8],2,1.6,0xffcc70,wood)
    bar([0,0,7],[0,s*9,8],2.15,1.45,0xffd787,wood)
    bar([0,s*6,7.65],[0,s*7.3,7.8],1.85,1.9,0xbd2413)
  }
  bar([0,0,-1],[0,0,9],3,3.6,0xf4bf68,wood)
  orb([0,0,13],[4.1,4.1,4.7],0xffdd91,wood)
  for(const z of [1,3,9])bar([0,0,z],[0,0,z+1],3.7,3.7,0xad251a)
  for(const s of [-1,1]){
    orb([s*3.5,0,6],[1.85,2,2],moss,light)
    for(const j of [-1,1])orb([s*3.65,j*1.5,14],[.58,.62,.8],0x1b1716)
  }
}

export function equipment(g,d){
  const {joint,bar,orb,line}=g
  const {weapon:k,magic,high}=d
  const metal=high?0xf8d487:steel,trim=high?0xffdd75:bronze
  joint(12)
  if(d.focus)effigy(g,d.focus)
  else if(d.shield)shield(g,d.shield,d.accent)
  if(k==='longbow'||k==='bow'){
    const h=k==='longbow'?46:36
    for(const s of [-1,1]){
      const a=[0,0,s*7],b=[-4,0,s*h*.50],c=[-13,0,s*h*.89],e=[-10,0,s*h]
      bar([0,0,0],a,1.85,1.85,leather,hide)
      bar(a,b,2.3,1.9,timber,wood)
      bar(b,c,1.9,1.2,0xc57934,wood)
      bar(c,e,1.5,.55,trim,gilt)
      bar(a,[0,0,s*9],2.5,2.4,trim,gilt)
      joint(s===1?19:20)
      bar([0,0,0],[0,0,1],.35,.35,cord,0,4)
      joint(12)
    }
    return
  }
  joint(8)
  if(!k)return
  if(k==='crossbow'){
    bar([0,0,-20],[0,0,37],2.1,2.3,timber,wood)
    for(const s of [-1,1]){
      line([[0,0,25],[0,s*14,24],[0,s*25,17]],1.65,metal,iron)
      line([[0,s*25,17],[0,0,3]],.45,cord)
    }
    bar([0,0,12],[0,0,17],3.1,3.1,trim,gilt)
    bar([-2,0,4],[-2,0,41],.73,.73,edge,iron)
  }else if(magic){
    bar([0,0,-36],[0,0,39],1.6,2.1,timber,wood)
    for(const z of [-36,-4,21,25,30])bar([0,0,z],[0,0,z+2],2.45,2.65,trim,gilt)
    for(let i=0;i<4;i++){
      const a=i*TAU/4
      line([[0,0,34],[6*cos(a),6*sin(a),42],[4*cos(a),4*sin(a),51]],1.2,trim,gilt)
    }
    orb([0,0,44],[3.6,3.6,6.5],magic,light)
    if(k==='cross')bar([0,-10,43],[0,10,43],1.9,1.9,magic,light)
  }else if(k==='spear'){
    bar([0,0,-39],[0,0,75],1.45,1.42,timber,wood)
    for(const z of [-39,26,64,69])bar([0,0,z],[0,0,z+3],1.95,2,trim,gilt)
    blade(g,71,94,4,metal)
    g.face([0,0,67],[-3,0,47],[-10,4,49],d.accent)
  }else if(['sword','rapier','greatsword'].includes(k)){
    const big=k==='greatsword',base=big?15:7,w=k==='rapier'?1.6:big?5:3.6
    const tip=big?79:k==='rapier'?61:54
    bar([0,0,-10],[0,0,base],1.9,1.8,leather,hide)
    orb([0,0,-10],[2.4,2.4,3.3],trim,gilt)
    for(const s of [-1,1])bar([0,0,base],[0,s*(big?14:10),base+3],2.2,1.15,trim,gilt)
    blade(g,base,tip,w,metal)
    if(big)bar([0,0,base],[0,0,tip-14],1.7,.4,0x788ca0,iron)
    if(k==='rapier')line([[0,7,base],[4,8,-3],[0,0,-10]],1.15,trim,gilt)
  }else if(k==='axe'){
    bar([0,0,-5],[0,0,23],1.5,1.8,timber,wood)
    for(const s of [-1,1]){
      g.face([0,0,23],[0,s*10,28],[0,s*10,13],metal,iron)
      g.face([0,0,23],[0,0,18],[0,s*10,13],metal,iron)
      bar([0,s*10,13],[0,s*10,28],.98,.98,edge,iron)
    }
  }else if(k==='stone'||k==='sling'){
    if(k==='sling')line([[0,0,0],[0,-4,16],[0,0,20],[0,3,11],[0,0,0]],.72,cord)
    orb([0,0,k==='stone'?4:18],[3.5,3.5,3.1],0xa48f81,MAT.bone)
  }else{
    const heavy=d.kind===14,end=heavy?56:k==='stick'?29:40,r=heavy?9:k==='stick'?2.2:5
    bar([0,0,-7],[0,0,end],1.95,r,timber,wood,9)
    orb([0,0,end],[r,r,2.5],timber,wood,9)
    if(k!=='stick')for(let j=0;j<3;j++){
      const z=end-3-j*(heavy?11:8),w=r*(1-j*.095)+.9
      bar([0,0,z-2.7],[0,0,z],w,w,steel,iron)
      if(heavy||k==='spikes')for(let i=0;i<5;i++){
        const a=i*TAU/5+j
        bar([cos(a)*w,sin(a)*w,z-1],[cos(a)*(w+5),sin(a)*(w+5),z+1],1.8,0,metal,iron,5)
      }
    }
  }
}
