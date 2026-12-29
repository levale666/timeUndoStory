// Local space: +X forward, +Y right, +Z up. Each section belongs to a joint.
// Geometry is built once per appearance, independent of the combat clock.
export const add=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]]
export const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
export const mul=(p,f)=>[p[0]*f,p[1]*f,p[2]*f]
export const mix=(a,b,f)=>add(a,mul(sub(b,a),f))
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit=p=>mul(p,1/(Math.hypot(...p)||1))
export const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
export const TAU=Math.PI*2
export const {sin,cos}=Math
export const MAT={cloth:0,iron:1,gilt:2,skin:3,wood:4,light:5,hide:6,hair:7,bone:8,mail:9}
export function shape(){
  let joint=0
  const v=[],indices=[]
  function point(p,n,c,m,light=1){
    const i=v.length/11
    v.push(...p,...n,(c>>16)*light/255,(c>>8&255)*light/255,(c&255)*light/255,m,joint)
    return i
  }
  function quad(a,b,c,d){
    indices.push(a,b,c,a,c,d)
  }
  // Grid normals follow the curved surface rather than the tessellation.
  function sheet(rows,cols,evaluate,c,m=0,closed=true,shade=()=>1){
    const count=closed?cols:cols+1,start=v.length/11
    const pts=[]
    for(let i=0;i<=rows;i++){
      const row=[]
      for(let j=0;j<count;j++)row.push(evaluate(i,j/cols))
      pts.push(row)
    }
    for(let i=0;i<=rows;i++)for(let j=0;j<count;j++){
      const p=pts[i][j],prev=j?j-1:closed?count-1:0,next=j+1<count?j+1:closed?0:j
      const a=sub(pts[i][next],pts[i][prev])
      const b=sub(pts[Math.min(i+1,rows)][j],pts[Math.max(0,i-1)][j])
      const k=point(p,unit(cross(a,b)),c,m,shade(i,j/cols))
      if(i&&j<cols)quad(k-count,start+(i-1)*count+next,start+i*count+next,k)
    }
  }
  // Each row describes height, fore/aft and lateral radii, centre offset and pleating.
  function lathe(rings,c,m=0,n=12,cap=true){
    sheet(rings.length-1,n,(i,t)=>{
      const [z,x,y=x,dx=0,dy=0,pleat=0]=rings[i]
      const a=t*TAU,r=1+pleat*cos(a*8)
      return [dx+r*x*cos(a),dy+r*y*sin(a),z]
    },c,m)
    // End faces with flat normals. Belts/trim must stay hollow around their joint.
    if(cap)for(const i of [0,rings.length-1]){
      const [z,x,y=x,dx=0,dy=0]=rings[i]
      if(x<=.1||y<=.1)continue
      const normal=i?Z:[0,0,-1],center=point([dx,dy,z],normal,c,m)
      for(let j=0;j<n;j++){
        const a=j*TAU/n
        point([dx+x*cos(a),dy+y*sin(a),z],normal,c,m)
        indices.push(center,center+1+j,center+1+(j+1)%n)
      }
    }
  }
  function orb([x,y,z],[rx,ry,rz],c,m=0,n=8){
    const rows=Math.max(4,Math.floor(n*.55))
    sheet(rows,n,(i,t)=>{
      const b=(i/rows-.5)*3.12,a=t*TAU
      return [x+rx*cos(b)*cos(a),y+ry*cos(b)*sin(a),z+rz*sin(b)]
    },c,m)
  }
  function bar(a,b,r,s,c,m=0,n=7){
    const z=unit(sub(b,a)),x=unit(cross(Math.abs(z[2])>.85?Y:Z,z)),y=cross(z,x)
    const slope=(r-s)/(Math.hypot(...sub(b,a))||1)
    for(let i=0;i<n;i++){
      const f=i*TAU/n,q=add(mul(x,cos(f)),mul(y,sin(f))),norm=unit(add(q,mul(z,slope)))
      const j=point(add(a,mul(q,r)),norm,c,m)
      point(add(b,mul(q,s)),norm,c,m)
      const k=i===n-1?j-2*i:j+2
      quad(j,k,k+1,j+1)
      if(i>0&&i<n-1){
        if(r>.25)indices.push(j-2*i,k,j)
        if(s>.25)indices.push(j-2*i+1,j+1,k+1)
      }
    }
  }
  function line(pts,r,c,m=0,n=6){
    for(let i=1;i<pts.length;i++)bar(pts[i-1],pts[i],r,r,c,m,n)
  }
  function face(a,b,d,c,m=0){
    const n=unit(cross(sub(b,a),sub(d,a)))
    indices.push(point(a,n,c,m),point(b,n,c,m),point(d,n,c,m))
  }
  function band(z,x,y,h,c,m=0,dx=0,dy=0){
    lathe([[z,x*.96,y*.96,dx,dy],[z+.3,x,y,dx,dy],[z+h,x,y,dx,dy],[z+h+.25,x*.96,y*.96,dx,dy]],c,m,12,false)
  }
  return {joint:i=>{joint=i},lathe,orb,bar,line,face,sheet,band,finish(){
    if(v.length/11>65535)throw Error('Too many vertices in actor mesh')
    return {vertices:new Float32Array(v),indices:new Uint16Array(indices)}
  }}
}
