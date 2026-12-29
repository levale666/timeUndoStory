// Geometry follows the existing floor anchors and obstacle footprints. Local
// units are scaled once per prop. A whole prop uses one static transform.
import {shape,MAT,TAU,sin,cos} from './mesh.mjs'

export const span=[86,160,88,178]
const stone=10,flame=11
const ash=0x747278,pale=0x969397,dusk=0x53515a,coal=0x37353b
const bronze=0xb07b40,iron=0x595362,brass=0xe2b464
const {gilt,light}=MAT
export function buildCrypt(kind){
  const g=shape()
  const {bar,orb,line,face,sheet}=g
  function quad(a,b,c,d,col,mat=stone){
    face(a,b,c,col,mat);face(a,c,d,col,mat)
  }
  function bevel(a,b,z,w,l,h,r,col,m=stone){
    const edge=(d,t)=>[
      [a-w+r,b-l+d,t],[a+w-r,b-l+d,t],[a+w-d,b-l+r,t],[a+w-d,b+l-r,t],
      [a+w-r,b+l-d,t],[a-w+r,b+l-d,t],[a-w+d,b+l-r,t],[a-w+d,b-l+r,t]
    ]
    const k=Math.min(h*.28,1.1,r*.67)
    const rings=[edge(k,z),edge(0,z+k),edge(0,z+h-k),edge(k,z+h)]
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      for(let t=0;t<3;t++)quad(rings[t][i],rings[t][j],rings[t+1][j],rings[t+1][i],col,m)
      face([a,b,z+h],rings[3][i],rings[3][j],col,m)
    }
  }
  function medallion(x,y,z,r){
    orb([x,y,z],[r,r*.62,r],coal,stone)
    const loop=[]
    for(let i=0;i<=16;i++){
      const a=i*TAU/16
      loop.push([x+r*cos(a),y+1.5,z+r*sin(a)])
    }
    line(loop,.88,bronze,gilt)
    for(const s of [-1,1]){
      line([[x,y+4,z+r*.86],[x+s*r*.57,y+4,z],[x,y+4,z-r*.86]],.64,brass,gilt)
      bar([x+s*r*.33,y+4,z],[x+s*r*1.33,y,z],.85,.14,bronze,gilt)
    }
    orb([x,y+5,z],[1.65,1.2,2.8],0x5cb5bc,light)
  }
  function column(x,y,r,h){
    const f=(z,d,ht,col,m)=>bevel(x,y,z,r*d,r*d,ht,r*.27,col,m)
    f(0,1.4,4,dusk);f(4.2,1.29,3,pale);f(7.4,1.18,6,ash);f(13.6,1.12,2,coal)
    f(15.8,1.19,1.6,bronze,gilt)
    const length=h-32
    for(let i=0;i<5;i++)f(17.6+i*length/5,.90,length/5-.32,i%2?ash:dusk)
    for(let i=0;i<8;i++){
      const a=TAU*i/8
      const ax=x+r*.96*cos(a),ay=y+r*.96*sin(a)
      bar([ax,ay,17],[ax,ay,h-13],r*.175,r*.16,ash,stone,8)
      for(const z of [18,h-15])bar([ax,ay,z],[ax,ay,z+1.4],r*.225,r*.225,iron,MAT.iron)
    }
    f(h-14,1.04,2,coal);f(h-12,1.12,2.5,bronze,gilt)
    f(h-9.2,1.23,4.5,ash);f(h-4.5,1.36,4.5,pale)
  }
  if(kind===0){
    column(0,0,21,121)
    for(const z of [39,87]){
      bevel(0,0,z,21,21,5,5,iron,MAT.iron)
      for(const s of [-1,1])for(let i=-1;i<=1;i++)orb([i*12,21*s,z+2.5],[1.3,1.3,1.3],bronze,gilt)
    }
    for(const s of [-1,1])line([[s*14,21,86],[s*9,23,68],[0,24,50]],1.05,bronze,gilt)
    medallion(0,22,64,8)
    bevel(0,0,121,23,23,4,6,ash)
    for(let i=0;i<4;i++){
      const d=13-i*3
      bevel(0,0,125+i*1.5,d,d,1.8,1.5,i===0?coal:iron,MAT.iron)
    }
  }else if(kind===1){
    for(const [z,w,h,d,c] of [[0,69,34,6,dusk],[6,65,31,5,pale],[11,61,28,22,ash],
      [33,64,30,3,coal],[36,67,32,4,pale],[40,62,27,4,ash],[44,59,24,2,bronze]])
      bevel(0,0,z,w,h,d,8,c,z===44?gilt:stone)
    bevel(0,0,46,57,22,2,7,dusk)
    for(let j=-2;j<=2;j++)bevel(j*22,28,13,8,1.5,18,1,coal)
    // Carved recumbent figure, with a sword on the lid.
    orb([-36,0,50],[9,9,8],pale,stone,12)
    bar([-28,0,51],[26,0,50],11,7,ash,stone,12)
    for(const s of [-1,1]){
      bar([24,4*s,51],[41,5*s,51],4.5,3.5,pale,stone)
      line([[-15,s*10,54],[-6,s*11,54],[1,s*3,61]],3.7,pale,stone)
    }
    bar([-19,0,62],[33,0,58],1.9,.26,brass,gilt)
    bar([-6,8,62],[-6,-8,62],1.4,1.4,bronze,gilt)
  }else if(kind===2){
    for(let i=0;i<4;i++){
      const a=i*TAU/4+.55,P=(r,z)=>[r*cos(a),r*sin(a),z]
      const pts=[P(25,2),P(23,7),P(16,37),P(19,53),P(27,65)]
      line(pts,2.15,iron,MAT.iron,8)
      bar(P(25,0),P(25,3),4.4,3.8,bronze,gilt)
      bar(P(27,62),P(30,82),2.3,.1,bronze,gilt)
      orb(P(27,65),[3,3,3],brass,gilt)
    }
    for(const [z,r] of [[9,23],[37,16],[57,23],[64,27],[69,28]]){
      const pts=Array.from({length:25},(_,i)=>[r*cos(i*TAU/24),r*sin(i*TAU/24),z])
      line(pts,1.45,bronze,gilt)
    }
    g.lathe([[44,4],[48,15],[55,22],[65,27],[69,27]],iron,MAT.iron,24)
    for(let i=0;i<16;i++){
      const a=TAU*i/16
      bar([20*cos(a),20*sin(a),52],[27*cos(a),27*sin(a),67],1.4,.8,bronze,gilt)
      orb([18*cos(a),18*sin(a),69.4],[6.4,6.4,2.8],i%3===0?0xf95211:coal,i%3===0?light:stone)
    }
    for(let j=0;j<13;j++){
      const a=j*2.4,r=5+j,ht=44-j*2.4+6*sin(j*5)
      sheet(6,7,(i,t)=>{
        const f=i/6,b=t*TAU,d=(1-f)*7.8+.02
        return [r*cos(a)*(1-.52*f)+cos(b)*d,r*sin(a)+sin(b)*d,69+ht*f]
      },0xff550e,flame)
    }
  }else if(kind===3){
    for(const s of [-1,1]){
      column(s*52,0,18,62)
      bevel(s*52,0,62,22,21,5,5,dusk)
      medallion(s*52,20,37,6)
    }
    // Individually chamfered voussoirs and an inset brass archivolt.
    const n=15
    for(let j=0;j<n;j++){
      const key=j===7
      const point=(v,r,y)=>{
        const a=Math.PI*(j+.016+v*.968)/n
        return [r*cos(a),y,67+r*sin(a)]
      }
      const r=key?27:32,R=key?80:72,w=key?23:18
      const profile=[[r+1,-w],[r,-w+1],[r,w-1],[r+1,w],[R-1,w],[R,w-1],[R,-w+1],[R-1,-w]]
      const block=j%3===0?pale:ash
      for(let i=0;i<8;i++){
        const a=profile[i],b=profile[(i+1)%8]
        quad(point(0,...a),point(1,...a),point(1,...b),point(0,...b),block)
        for(const t of [0,1])face(point(t,...a),point(t,...b),point(t,50,0),dusk,stone)
      }
      for(const radius of [37,67])bar(point(0,radius,w),point(1,radius,w),1.58,1.58,bronze,gilt)
      if(!key)bar(point(.5,43,w),point(.5,59,w),1.4,1.4,dusk,stone)
    }
    medallion(0,24,119,10)
    for(const s of [-1,1])bar([s*65,5,69],[s*67,5,102],4,.2,iron,MAT.iron)
  }
  return g.finish()
}
