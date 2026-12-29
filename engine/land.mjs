// 6,144 × 6,144 ground units. Projection compresses only the second axis.
export const WIDTH=6144, HEIGHT=4096, ISO=HEIGHT/WIDTH
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const dist=(a,b)=>Math.hypot(b.x-a.x,(b.y-a.y)/ISO)
export const start=[1290,3200],camp=[4670,1090]
export const trails=[
 [164,[[110,3900],[680,3600],[1240,3240],[1570,3070],[1870,2990],[2260,2760],[2450,2580],[2790,2410],[3190,2310],[3480,2030],[3800,1810],[4130,1720],[4350,1520],[4640,1120],[4990,940],[5380,570],[6190,240]]],
 [88,[[160,2990],[530,3020],[880,3170],[1290,3200],[1710,3400],[1950,3610],[2580,3770],[2990,3680],[3590,3260],[4060,2990],[4270,2600],[4630,2420],[4870,2040],[5080,1650],[4930,1380],[4690,1100]]],
 [75,[[680,3600],[620,3270],[530,3020],[650,2690],[1030,2470],[1580,2420],[1980,2160],[2090,1780],[2280,1470],[2850,1280],[3220,900],[3690,820],[4010,970],[4320,1000],[4670,1090]]],
 [61,[[1530,3070],[1430,2770],[1580,2420],[1480,2060],[1190,1730],[1040,1330],[1230,1020],[1770,760],[2340,610],[2990,160]]],
 [72,[[740,260],[910,670],[1230,1020],[1750,1350],[2280,1470],[2760,1610],[3200,1950],[3480,2030],[3710,2410],[3610,2690],[4050,2990],[4590,3270],[4890,3680],[5310,3910]]],
 [52,[[2450,2580],[2880,2790],[3130,3120],[3590,3260]]],
 [63,[[4010,970],[4020,1220],[3790,1460],[3800,1810]]],
 [76,[[5020,930],[5470,1030],[5840,1420],[5770,1990],[5480,2360],[5320,2820],[4780,3070],[4590,3270]]],
 [46,[[1980,2160],[2440,2210],[2630,2120],[2760,1610]]],
 [43,[[1950,3610],[2180,3350],[2180,2980],[2260,2760]]]
]
export function trailDistance(x,y){
  let best=1e6
  for(const [width,road] of trails)for(let i=1;i<road.length;i++){
    const [a,b]=road[i-1],dx=road[i][0]-a,dy=(road[i][1]-b)/ISO
    const f=clamp(((x-a)*dx+(y-b)/ISO*dy)/(dx*dx+dy*dy),0,1)
    best=Math.min(best,Math.hypot(x-a-f*dx,(y-b)/ISO-f*dy)-width/2)
  }
  return best
}
let seed=173514
function dice(){return (seed=seed*16807%2147483647)/2147483647}
export const props=[]
function add(atlas,kind,x,y,width,rx,ry,occludes=true){
  props.push({atlas,kind,x,y,width,rx,ry:ry*ISO,occludes,flip:dice()<.47})
}
// Props share their physical footprints between navigation, occlusion and rendering.
for(const [i,x,y,s] of [
 [0,763,3435,375],[1,1090,3565,324],[2,447,3405,237],[1,318,3132,287],
 [1,818,3008,316],[0,1146,2935,355],[5,1345,3030,137],[3,1044,3144,132],
 [2,501,2803,286],[1,892,2671,299],[0,1280,2665,292],[5,1530,2803,161],
 [4,1718,3200,122],[1,1996,3246,298],[5,1780,3046,144],[0,2230,3505,305],
 [2,1645,3657,348],[1,795,3800,263],[5,494,3640,185],[3,1457,3389,168],
 [0,1698,2740,288],[1,2111,2488,269],[3,1865,2888,144],[5,1922,2655,225],
 [4,790,3260,107],[5,1345,3680,202],[3,2472,3112,160],[5,2698,3280,175],
 [0,400,775,281],[5,554,928,184],[1,3217,513,286],[3,4992,3033,154],
 [4,3356,2937,122],[5,3568,2828,139],[3,3796,1715,115],[5,5553,1421,195]
]){
  const a=[.39,.37,.4,.33,.36,.4][i]
  add('ruins',i,x,y,s,s*a,s*(i<3?.29:i===5?.145:.215),i<3||i===4)
}
for(const [i,x,y,s] of [
 [0,4695,757,341],[1,4355,875,223],[2,5090,1117,249],[3,4663,1092,121],
 [4,4910,858,144],[5,4482,807,143],[2,4126,1161,246],[1,4396,1333,224],
 [4,4334,1194,127],[5,4817,1297,181],[5,5071,754,157],[1,5385,875,215],
 [1,2926,1877,186],[3,3059,2018,82],[5,2810,1960,141],[4,3180,1803,114],
 [1,1820,1150,207],[5,1730,1012,141],[3,1996,1109,80],
 [1,4590,2743,208],[3,4765,2681,81],[4,4498,2540,109],[5,4960,2590,161]
])add('outpost',i,x,y,s,i<3?s*.39:s*.27,i<3?s*.31:s*.19,i<3)
for(const [i,x,y,s] of [
 [2,360,2035,605],[0,865,2040,419],[1,1103,2251,394],[0,425,1395,534],
 [1,1440,450,576],[0,1970,415,424],[2,2704,823,540],[0,2400,1055,318],
 [1,3130,1415,486],[0,3440,1385,429],[2,3435,1092,373],[1,2555,1740,351],
 [0,1900,1853,344],[2,1435,1583,456],[0,2030,2372,284],[1,2377,2261,338],
 [2,2573,2980,450],[0,2938,3194,329],[1,3540,2537,429],[0,3190,2574,344],
 [1,3369,2779,312],[2,3529,3657,543],[0,4114,3632,508],[2,5495,3477,565],
 [1,5580,3055,478],[0,5714,2783,437],[0,4014,2191,508],[1,4327,2117,472],
 [2,4761,1772,380],[0,5419,1961,522],[1,5697,1733,362],[2,5702,610,406],
 [1,5217,324,459],[0,4250,454,547],[1,3783,290,524],[0,893,1539,279],
 [4,2309,3533,147],[3,2506,3371,197],[4,3016,1424,97],[3,5120,2271,226]
])add('crags',i,x,y,s,s*.423,s*.303)
function fits(x,y,r){
  return !props.some(p=>Math.abs(p.x-x)<p.rx+r&&Math.abs(p.y-y)<p.ry+r*ISO&&
   ((x-p.x)/(p.rx+r))**2+((y-p.y)/(p.ry+r*ISO))**2<1)
}
function clearOfPosts(x,y){
  return ((x-4650)/726)**2+((y-1060)/418)**2>1&&((x-1290)/344)**2+((y-3200)/185)**2>1
}
for(let i=0;i<226;i++){
  const x=dice()*WIDTH,y=dice()*HEIGHT
  if(!clearOfPosts(x,y)||trailDistance(x,y)<110)continue
  const s=74+dice()*165,k=3+Math.floor(dice()*3)
  if(fits(x,y,s*.5))add('crags',k,x,y,s,s*.385,s*.25,k!==5)
}
// Group tree stands by slope and biome, keeping paths readable.
for(let cluster=0;cluster<126;cluster++){
  const cx=dice()*WIDTH,cy=dice()*HEIGHT,n=cy>2570?7:15
  for(let j=0;j<n;j++){
    const x=Math.round(cx+(dice()-.5)*624),y=Math.round(cy+(dice()-.5)*381)
    if(!clearOfPosts(x,y)||trailDistance(x,y)<26)continue
    const burned=x<2270&&y>2500,deciduous=cluster%4===0||y>2600
    const k=burned?4:(dice()<.16?4:deciduous?(dice()<.6?1:2):(dice()<.54?0:3))
    const s=Math.round((k===1?265:k===2?162:k===4?174:206)*(.68+dice()*.66))
    if(fits(x,y,s*.275))add('wood',k,x,y,s,k===3?41:23,k===3?26:21)
  }
}
for(let i=0;i<1700;i++){
  const x=Math.round(dice()*WIDTH),y=Math.round(dice()*HEIGHT)
  if(trailDistance(x,y)<4||!fits(x,y,23))continue
  if(y>2590&&x<2310&&dice()<.73)continue
  add(dice()<.84?'wood':'crags',5,x,y,29+Math.floor(dice()**2*102),0,0,false)
}
props.sort((a,b)=>a.y-b.y)
const cell=256,cols=WIDTH/cell,rows=HEIGHT/(cell*ISO)
const bins=Array.from({length:cols*rows},()=>[])
const ix=x=>clamp(Math.floor(x/cell),0,cols-1)
const iy=y=>clamp(Math.floor(y/(cell*ISO)),0,rows-1)
function indexProps(){
 for(const bin of bins)bin.length=0
 for(const p of props)if(p.rx){
  for(let j=iy(p.y-p.ry-38);j<=iy(p.y+p.ry+38);j++)
    for(let i=ix(p.x-p.rx-48);i<=ix(p.x+p.rx+48);i++)bins[j*cols+i].push(p)
 }
}
indexProps()
const permanent=props.slice()
let current=null
export let revision=0
export function useCover(cover){
  if(cover===current)return
  current=cover
  props.length=0
  props.push(...permanent,...(cover||[]))
  props.sort((a,b)=>a.y-b.y)
  indexProps()
  if(points.length){points.length=0;edges.length=0}
  revision++
}
export function growCover(random,seed){
  useCover(null)
  const trees=[]
  for(let i=0;i<145;i++){
    const x=Math.round(440+random()*5310),y=Math.round(360+random()*3220)
    if(x<2350&&y>2450||!clearOfPosts(x,y)||trailDistance(x,y)<115||!fits(x,y,84))continue
    if(trees.some(p=>Math.hypot(p.x-x,p.y-y)<117))continue
    const kind=Math.floor(random()*4)
    trees.push({atlas:'wood',kind,x,y,width:165+Math.round(random()*92),rx:25,ry:18,occludes:true,flip:random()<.5})
  }
  // A separate stream keeps changes in undergrowth from changing patrol rolls.
  const variation=()=>((seed=Math.imul(seed,22695477)+1>>>0)/4294967296)
  for(let i=0;i<460&&trees.length<34;i++){
    const x=Math.round(290+variation()*5510),y=Math.round(365+variation()*3320)
    if(x<2250&&y>2400||!clearOfPosts(x,y)||trailDistance(x,y)<118||!fits(x,y,58))continue
    if(trees.some(p=>Math.hypot(p.x-x,p.y-y)<98))continue
    const rock=variation()<.26,kind=rock?3+Math.floor(variation()*2):Math.floor(variation()*4)
    trees.push({atlas:rock?'crags':'wood',kind,x,y,width:rock?132:165+Math.round(variation()*77),
      rx:rock?49:23,ry:rock?25:18,occludes:true,flip:variation()<.5})
  }
  useCover(trees)
  return trees
}
export function ground(x,y){
  x=clamp(x,48,WIDTH-48);y=clamp(y,65,HEIGHT-43)
  for(let k=0;k<6;k++){
    let changed=false
    for(const p of bins[iy(y)*cols+ix(x)]){
      const ax=p.rx+14,ay=p.ry+14*ISO
      let dx=(x-p.x)/ax,dy=(y-p.y)/ay
      if(dx*dx+dy*dy>=1)continue
      if(!dx&&!dy)dy=1
      const f=1.0001/Math.hypot(dx,dy)
      x=clamp(p.x+dx*ax*f,48,WIDTH-48);y=clamp(p.y+dy*ay*f,65,HEIGHT-43)
      changed=true
    }
    if(!changed)break
  }
  return {x,y}
}
// Segment vs. elliptical footprints. Vision excludes low bushes and small rubble.
export function clearLine(a,b,margin=0,sight=true){
  const x0=ix(Math.min(a.x,b.x)),x1=ix(Math.max(a.x,b.x)),y0=iy(Math.min(a.y,b.y)),y1=iy(Math.max(a.y,b.y))
  const hiX=Math.max(a.x,b.x),loX=Math.min(a.x,b.x),hiY=Math.max(a.y,b.y),loY=Math.min(a.y,b.y)
  for(let row=y0;row<=y1;row++)for(let col=x0;col<=x1;col++){
    for(const p of bins[row*cols+col]){
      if(sight&&!p.occludes)continue
      const rx=p.rx+margin,ry=p.ry+margin*ISO
      if(p.x+rx<loX||p.x-rx>hiX||p.y+ry<loY||p.y-ry>hiY)continue
      const x=(a.x-p.x)/rx,y=(a.y-p.y)/ry,u=(b.x-a.x)/rx,v=(b.y-a.y)/ry
      const f=clamp(-(x*u+y*v)/(u*u+v*v||1),0,1)
      if((x+f*u)**2+(y+f*v)**2<1)return false
    }
  }
  return true
}

// Visibility-tested A* over 48-unit cells. The walk grid is independent of actors.
// We route only on a blocked segment, never on every simulation tick.
const N=128,points=[],edges=[]
function build(){
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const p={x:x*48+24,y:y*32+16}
    const q=ground(p.x,p.y)
    points.push(q.x===p.x&&q.y===p.y?p:null)
    edges.push([])
  }
  for(let i=0;i<points.length;i++)if(points[i]){
    for(const off of [1,N-1,N,N+1]){
      const j=i+off
      if(!points[j]||Math.abs(points[j].x-points[i].x)>49)continue
      if(clearLine(points[i],points[j],13,false)){
        edges[i].push(j);edges[j].push(i)
      }
    }
  }
}
function nearest(p){
  const x=Math.floor(p.x/48),y=Math.floor(p.y/32)
  let best=-1,d=Infinity
  for(let r=1;r<=6&&best<0;r++){
    for(let i=Math.max(0,x-r);i<=Math.min(N-1,x+r);i++)for(let j=Math.max(0,y-r);j<=Math.min(N-1,y+r);j++){
      const k=j*N+i,b=points[k]
      if(!b||!edges[k].length)continue
      const l=dist(b,p)
      if(l<d&&clearLine(b,p,10,false)){best=k;d=l}
    }
  }
  return best
}
export function route(a,b){
  if(clearLine(a,b,13,false))return [b]
  if(!points.length)build()
  const s=nearest(a),e=nearest(b)
  if(s<0||e<0)return []
  const heap=[],cost=new Float32Array(N*N).fill(Infinity),prev=new Int32Array(N*N).fill(-1)
  const done=new Uint8Array(N*N)
  function add(i,g,parent){
    if(cost[i]<=g)return
    prev[i]=parent
    cost[i]=g
    const f=g+dist(points[i],points[e])
    let j=heap.length
    while(j&&heap[(j-1)>>1].f>f){heap[j]=heap[(j-1)>>1];j=(j-1)>>1}
    heap[j]={i,f}
  }
  add(s,0,-1)
  while(heap.length){
    const {i}=heap[0],last=heap.pop()
    if(i===e){
      const rev=[b]
      for(let j=i;j!==-1;j=prev[j])rev.push(points[j])
      const path=[]
      let p=a
      while(rev.length){
        let j=0
        while(j+1<rev.length&&!clearLine(p,rev[j],12,false))j++
        p=rev[j];path.push(p);rev.length=j
      }
      return path
    }
    if(heap.length){
      let j=0
      while(j*2+1<heap.length){
        let k=j*2+1
        if(k+1<heap.length&&heap[k+1].f<heap[k].f)k++
        if(heap[k].f>=last.f)break
        heap[j]=heap[k];j=k
      }
      heap[j]=last
    }
    if(done[i])continue
    done[i]=1
    for(const j of edges[i])if(!done[j])add(j,cost[i]+dist(points[i],points[j]),i)
  }
  return []
}
