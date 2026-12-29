import {add,sub,mul,mix,unit,cross,X,Y,Z,TAU,sin,cos} from './mesh.mjs'
const clamp=x=>Math.max(0,Math.min(1,x))
function ease(x){x=clamp(x);return x*x*(3-2*x)}
const yaw=(p,a)=>[p[0]*cos(a)-p[1]*sin(a),p[0]*sin(a)+p[1]*cos(a),p[2]]
function bend(start,end,pole,length){
  const v=sub(end,start),q=unit(v),dir=unit(cross(q,cross(pole,q)))
  return add(mix(start,end,.5),mul(dir,Math.sqrt(Math.max(1,length*length-v.reduce((s,x)=>s+x*x,0)*.25))))
}
export const JOINTS=29
export function skeleton(){
  const bones=new Float32Array(16*JOINTS)
  function frame(i,p,x=X,y=Y,z=Z){
    const j=i*16
    for(let k=0;k<3;k++){bones[j+k]=x[k];bones[j+4+k]=y[k];bones[j+8+k]=z[k];bones[j+12+k]=p[k]}
    bones[j+15]=1
  }
  function axis(i,p,z,guide=X,len=1){
    const k=unit(z),j=unit(cross(k,Math.abs(k[0])>.98&&guide===X?Z:guide))
    frame(i,p,cross(j,k),j,mul(k,len))
  }
  function segment(i,p,q,baseLen=24){
    const v=sub(q,p)
    axis(i,p,v,X,Math.hypot(...v)/baseLen)
  }
  function animal(d,u,t,phase,run,lunge,breathe){
    const spider=d.kind===19
    const z=(spider?19:32)+2.4*run*Math.abs(sin(phase))+breathe
    frame(1,[lunge*7,0,z])
    const nose=[(spider?20:34)+lunge*12,0,z+(spider?1:11)-6*lunge]
    axis(2,nose,[lunge*.55,0,1])
    if(!spider)axis(3,[-28,0,z],[-1,.25*sin(phase),-.4+run*.6])
    for(let i=0;i<(spider?8:4);i++){
      const side=i%2?-1:1,n=i>>1
      const a=phase+Math.PI*(n+(i%2)),k=run*cos(a),up=Math.max(0,-sin(a))*run
      const root=[spider?12-n*7:n?-20:19,side*(spider?9:7),z]
      const foot=spider?[46-n*32+9*k,side*(42+14*sin(n*1.04)),1+up*12]:[root[0]+k*16,side*10,3+up*10]
      const knee=spider?[31-n*21+k*6,side*(27+9*sin(n*1.04)),z+15+up*6]:mix(root,foot,.52)
      if(!spider)knee[0]+=n?9:-6
      segment(5+i*3,root,knee);segment(6+i*3,knee,foot)
      frame(7+i*3,foot)
    }
  }
  function pose(d,u,t,healPulse=0,block=0){
    const {weapon:k,broad:b}=d
    const alive=!u.dead&&!u.frozen,run=alive?Math.min(1,u.step/4):0
    const sprint=run&&u.sprinting?1:0
    const phase=(u.walk-u.step*(1-t%1))*TAU/(sprint?119:97)
    const stride=run*cos(phase),breathe=sin(t*.103+u.id*2.35)*.82
    const swing=alive&&u.attack?(t-u.attack.at)/u.attack.arm.wind:2
    const wind=ease(swing/.58)*(1-ease((swing-.61)/.39))
    const hit=ease((swing-.54)/.46)*(1-ease((swing-1)/.96))
    const aim=ease(swing/.42)*(1-ease((swing-1.03)/.94))
    const stun=alive&&t<u.stunUntil?1:0
    if(d.kind===13||d.kind===19){
      animal(d,u,t,phase,run,hit,breathe)
      return
    }
    const bow=k==='bow'||k==='longbow'
    const thrust=k==='spear'||k==='rapier'
    const twoHands=k==='greatsword'||k==='spear'
    const recoil=alive?sin(clamp((t-u.hitAt)/7)*Math.PI):0
    const crouch=d.goblin?6:d.giant||d.orc?4:0
    const rummage=u.state==='wander'&&!run&&t<u.until?ease(.5+.5*sin(t*.16)):0
    const sink=wind*3.4+hit*3+stun*6+rummage*11
    const h=47-crouch-sink+run*3*(Math.abs(sin(phase))-.5)+breathe*.33
    const pelvis=[hit*6-wind*3,1.3*stride,h]
    const turn=(thrust?-.23*hit:bow?.44*aim:wind*.68-hit*.64)+stride*.15
    const lean=(d.goblin||d.giant?.33:.075)+run*.19+.29*hit-.12*wind-recoil*.26+.42*rummage+.28*stun
    const chestZ=yaw([sin(lean),0,cos(lean)],turn),chestY=yaw(Y,turn),chestX=cross(chestY,chestZ)
    const spine=(x,y,z)=>add(pelvis,add(mul(chestX,x),add(mul(chestY,y),mul(chestZ,z))))
    frame(1,pelvis,chestX,chestY,chestZ)
    frame(3,pelvis)
    if(d.robe)frame(21,pelvis)
    const head=spine((d.goblin||d.giant?9:4)+hit*2,0,42+breathe)
    axis(2,head,[.12+.28*stun+.3*rummage-recoil*.24,stun?.23*sin(t*.47):0,1],yaw(X,.14*turn))
    const flutter=.12+run*.46+.08*sin(t*.22+u.id)+.09*stride
    axis(4,spine(-4,0,31),[sin(flutter),.12*sin(t*.17+u.id),cos(flutter)],yaw(X,.32*turn))
    for(let i=0;i<2;i++){
      const sign=i?-1:1,s=i?phase+Math.PI:phase
      const hip=add(pelvis,[0,sign*6.25*b,0])
      const lift=Math.max(0,-sin(s))*run
      const foot=[sign*(-8-6*hit+2*wind)*(1-run)+stride*sign*(22+sprint*5),sign*b*(11-run*4),5+lift*(11+5*sprint)]
      const knee=bend(hip,foot,[1,.24*sign,0],24)
      segment(13+i*3,hip,knee)
      segment(14+i*3,knee,foot)
      axis(15+i*3,foot,[.5*lift,0,1],yaw(X,sign*.18))
    }

    const shoulders=[spine(0,16.5*b,26),spine(0,-16.5*b,26)]
    const baseHand=(i,s)=>add(shoulders[i],[10-stride*13*s,s*2,-29+run*7])
    let right=baseHand(0,1),left=baseHand(1,-1)
    let dir=[.46,.16,.89]
    if(bow){
      left=mix([17,-24*b,h+8],[43,-6,h+27],aim)
      right=mix(right,[8,3,h+32],aim)
      const bowZ=unit([-.12*(1-aim),-.42+.49*aim,1])
      axis(12,left,bowZ)
      for(const s of [1,-1]){
        const end=add(left,add(mul(bowZ,s*(k==='longbow'?46:36)),mul(unit(cross(Y,bowZ)),-10)))
        segment(s===1?19:20,end,mix(add(left,[-10,0,0]),right,aim),1)
      }
    }else if(k==='crossbow'){
      right=mix([12,10,h+11],[20,7,h+27],aim)
      dir=unit([1,-.49+.4*aim,.09])
      left=add(right,mul(dir,17))
    }else if(d.magic){
      right=[14+hit*21,(24-hit*12)*b,43+h*.33+wind*11-run*3]
      dir=[.05+.98*hit-.4*wind,.21-.2*hit,1]
      left=mix(left,[33,-14,h+26],aim)
    }else if(thrust){
      right=[9-10*wind+27*hit,(twoHands?9:15)*b-stride*3,h+11+9*hit]
      dir=unit([1,twoHands?-.48+.22*hit:-.16,.67-.65*hit+.16*wind])
      if(twoHands)left=add(right,mul(dir,20-13*hit))
    }else{
      right=mix(right,[14,twoHands?6:19*b,h+9],.78)
      right=mix(right,[-6,twoHands?6:23*b,h+44],wind)
      right=mix(right,[42,-4,h+19],hit)
      const ready=twoHands?[.45,-.84,.5]:[.14,.84,.65]
      dir=unit(mix(mix(ready,[-.54,.28,.92],wind),[1,-.25,-.18],hit))
      if(twoHands)left=add(right,mul(dir,8))
    }
    if(d.shield)left=mix([16,-21*b,h+15-run*3],[31,-7,h+27],block)
    if(d.focus)left=[9+healPulse*6,-32*b,h+17+healPulse*16+breathe]
    for(let i=0;i<2;i++){
      const sign=i?-1:1,sh=shoulders[i],fist=i?left:right
      const elbow=bend(sh,fist,[-.72,sign*.96,-.85],19.7)
      segment(5+4*i,sh,elbow,19)
      segment(6+4*i,elbow,fist,18)
      frame(7+4*i,fist)
    }
    axis(8,right,dir,k==='crossbow'?Z:Y)
    if(!bow)axis(12,left,[d.focus?-.31:.08,0,1],yaw(X,d.shield?-.38+block*.27:d.focus?.13:0))
  }
  function at(j,z=0){
    const a=j*16
    return [bones[a+12]+z*bones[a+8],bones[a+13]+z*bones[a+9],bones[a+14]+z*bones[a+10]]
  }
  return {bones,pose,at}
}
