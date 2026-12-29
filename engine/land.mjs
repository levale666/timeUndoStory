// Multi-size orthographic ground engine. Supports dynamic chapter maps (from
// compact 2560x1792 skirmishes to 7680x5120 sieges and underground crypts)
// plus explicit memory unloading when leaving a battle.
export let WIDTH=6144, HEIGHT=4096
export const ISO=2/3
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const dist=(a,b)=>Math.hypot(b.x-a.x,(b.y-a.y)/ISO)
export const start=[1290,3200]
export let camp=[4670,1090]
export let currentBiome='surface'

export const CLASSIC_TRAILS=[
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
export let trails=CLASSIC_TRAILS

export function trailDistanceOn(x,y,roadList=trails){
  let best=1e6
  for(const [width,road] of roadList)for(let i=1;i<road.length;i++){
    const [a,b]=road[i-1],dx=road[i][0]-a,dy=(road[i][1]-b)/ISO
    const f=clamp(((x-a)*dx+(y-b)/ISO*dy)/(dx*dx+dy*dy||1),0,1)
    best=Math.min(best,Math.hypot(x-a-f*dx,(y-b)/ISO-f*dy)-width/2)
  }
  return best
}
export function trailDistance(x,y){return trailDistanceOn(x,y,trails)}

function buildClassicProps(){
  let seed=173514
  const dice=()=>(seed=seed*16807%2147483647)/2147483647
  const list=[]
  const add=(atlas,kind,x,y,width,rx,ry,occludes=true)=>{
    list.push({atlas,kind,x,y,width,rx,ry:ry*ISO,occludes,flip:dice()<.47})
  }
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
  const fits=(x,y,r)=>!list.some(p=>Math.abs(p.x-x)<p.rx+r&&Math.abs(p.y-y)<p.ry+r*ISO&&
    ((x-p.x)/(p.rx+r))**2+((y-p.y)/(p.ry+r*ISO))**2<1)
  const clearOfPosts=(x,y)=>((x-4650)/726)**2+((y-1060)/418)**2>1&&((x-1290)/344)**2+((y-3200)/185)**2>1
  for(let i=0;i<226;i++){
    const x=dice()*6144,y=dice()*4096
    if(!clearOfPosts(x,y)||trailDistanceOn(x,y,CLASSIC_TRAILS)<110)continue
    const s=74+dice()*165,k=3+Math.floor(dice()*3)
    if(fits(x,y,s*.5))add('crags',k,x,y,s,s*.385,s*.25,k!==5)
  }
  for(let cluster=0;cluster<126;cluster++){
    const cx=dice()*6144,cy=dice()*4096,n=cy>2570?7:15
    for(let j=0;j<n;j++){
      const x=Math.round(cx+(dice()-.5)*624),y=Math.round(cy+(dice()-.5)*381)
      if(!clearOfPosts(x,y)||trailDistanceOn(x,y,CLASSIC_TRAILS)<26)continue
      const burned=x<2270&&y>2500,deciduous=cluster%4===0||y>2600
      const k=burned?4:(dice()<.16?4:deciduous?(dice()<.6?1:2):(dice()<.54?0:3))
      const s=Math.round((k===1?265:k===2?162:k===4?174:206)*(.68+dice()*.66))
      if(fits(x,y,s*.275))add('wood',k,x,y,s,k===3?41:23,k===3?26:21)
    }
  }
  for(let i=0;i<1700;i++){
    const x=Math.round(dice()*6144),y=Math.round(dice()*4096)
    if(trailDistanceOn(x,y,CLASSIC_TRAILS)<4||!fits(x,y,23))continue
    if(y>2590&&x<2310&&dice()<.73)continue
    add(dice()<.84?'wood':'crags',5,x,y,29+Math.floor(dice()**2*102),0,0,false)
  }
  list.sort((a,b)=>a.y-b.y)
  return list
}

const permanentClassic=buildClassicProps()
export const props=permanentClassic.slice()
const cell=256
let cols=WIDTH/cell,rows=Math.ceil(HEIGHT/(cell*ISO))
let bins=Array.from({length:cols*rows},()=>[])
const ix=x=>clamp(Math.floor(x/cell),0,cols-1)
const iy=y=>clamp(Math.floor(y/(cell*ISO)),0,rows-1)

function indexProps(){
  cols=Math.max(1,Math.ceil(WIDTH/cell))
  rows=Math.max(1,Math.ceil(HEIGHT/(cell*ISO)))
  bins=Array.from({length:cols*rows},()=>[])
  for(const p of props)if(p.rx){
    for(let j=iy(p.y-p.ry-38);j<=iy(p.y+p.ry+38);j++)
      for(let i=ix(p.x-p.rx-48);i<=ix(p.x+p.rx+48);i++)bins[j*cols+i].push(p)
  }
}
indexProps()

let currentKey=null
export let revision=0
let NX=128,NY=128,points=[],edges=[]

function clearNav(){points=[];edges=[]}

export function unloadLand(){
  props.length=0
  bins=[]
  clearNav()
  currentKey=null
  revision++
}

export function useCover(cover){
  const key=cover===null?'classic-null':cover
  if(key===currentKey&&WIDTH===6144&&HEIGHT===4096&&currentBiome==='surface'&&trails===CLASSIC_TRAILS)return
  currentKey=key
  WIDTH=6144;HEIGHT=4096;currentBiome='surface';trails=CLASSIC_TRAILS;camp=[4670,1090]
  props.length=0
  props.push(...permanentClassic,...(cover||[]))
  props.sort((a,b)=>a.y-b.y)
  indexProps()
  clearNav()
  revision++
}

// Switch active simulation terrain to any chapter's generated layout (or classic fallback).
export function useMap(map){
  if(!map?.layout){useCover(map?.cover||null);return}
  if(currentKey===map.layout)return
  currentKey=map.layout
  const L=map.layout
  WIDTH=L.width;HEIGHT=L.height
  currentBiome=L.biome||'surface'
  trails=L.trails||[]
  camp=L.camp||[WIDTH*.78,HEIGHT*.24]
  props.length=0
  props.push(...L.props,...(map.cover||[]))
  props.sort((a,b)=>a.y-b.y)
  indexProps()
  clearNav()
  revision++
}

// Deterministic distinct chapter terrain generator (different sizes, orientations,
// roads, biomes, props and clearings per chapter).
export function buildChapterLand(chapterId,seed){
  let n=(seed^0x51a7f3)>>>0
  const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  const list=[]
  const fits=(x,y,r)=>!list.some(p=>Math.abs(p.x-x)<p.rx+r&&Math.abs(p.y-y)<p.ry+r*ISO&&
    ((x-p.x)/(p.rx+r))**2+((y-p.y)/(p.ry+r*ISO))**2<1)
  const add=(atlas,kind,x,y,w,rx,ry,occludes=true,flip=rnd()<.48)=>{
    list.push({atlas,kind,x:Math.round(x),y:Math.round(y),width:Math.round(w),rx,ry:ry*ISO,occludes,flip})
  }
  const clearOf=(x,y,zones)=>zones.every(([zx,zy,r])=>dist({x,y},{x:zx,y:zy})>r)

  const configs={
    ch1:{
      width:2560,height:1792,biome:'surface',
      heroSpawn:[460,1360],camp:[2050,480],
      burned:[[460,1360,920],[1350,960,650]],
      trails:[
        [145,[[120,1520],[480,1350],[960,1150],[1460,880],[1940,560],[2460,310]]],
        [82,[[340,940],[760,1140],[1260,1260],[1780,1120],[2150,760]]],
        [68,[[920,1140],[980,740],[1140,380],[1480,220]]]
      ],
      clearZones:[[460,1360,260],[2050,480,240],[1260,920,190],[1780,1120,180]],
      ruins:[[0,280,1100,320],[1,660,1520,290],[2,820,860,240],[1,1260,1420,280],[0,1560,640,310],[3,1080,1040,140],[4,620,1210,110],[5,1680,1260,175],[5,1340,520,165],[3,1920,860,145]],
      outposts:[[1,2060,420,190],[3,1960,520,85],[5,2190,540,145]],
      crags:[[1,2180,1380,380],[0,320,380,420],[2,1880,1560,350],[4,1450,360,145]],
      forestClusters:26,rocks:24
    },
    ch2:{
      width:3840,height:2560,biome:'surface',
      heroSpawn:[520,2040],camp:[3220,660],
      burned:[[520,2040,580]],
      trails:[
        [135,[[140,2180],[560,2020],[1120,1840],[1680,1560],[2280,1240],[2860,880],[3420,560],[3760,380]]],
        [82,[[920,1900],[1080,1380],[1360,860],[1940,540],[2620,480],[3220,660]]],
        [70,[[1680,1560],[2160,1880],[2780,1980],[3340,1620],[3280,1020]]]
      ],
      clearZones:[[520,2040,280],[3220,660,340],[1960,1360,240],[1360,860,220],[2780,1980,220]],
      ruins:[[1,420,1740,280],[2,820,2240,240],[3,640,2180,140],[5,1020,1990,155],[0,2360,1960,260]],
      outposts:[[1,3220,540,220],[2,3440,740,210],[3,3160,720,90],[4,3350,620,125],[5,3010,590,155],[1,1960,1240,185],[3,2040,1370,82],[5,1860,1390,135]],
      crags:[[2,260,1180,460],[0,1560,2160,420],[1,2520,940,390],[0,3520,2140,460],[2,760,440,440],[1,2320,240,390],[4,1620,1080,160]],
      forestClusters:64,rocks:56
    },
    ch3:{
      width:4864,height:3200,biome:'surface',
      heroSpawn:[720,2640],camp:[4080,680],
      burned:[[720,2640,540]],
      trails:[
        [140,[[200,2840],[740,2620],[1380,2380],[2040,2020],[2740,1680],[3420,1180],[4080,680],[4680,380]]],
        [86,[[1180,2460],[1120,1840],[1460,1180],[2120,760],[2980,680],[4080,680]]],
        [78,[[2040,2020],[2720,2420],[3540,2480],[4180,2040],[4260,1340],[4080,680]]],
        [58,[[1460,1180],[2180,1380],[2740,1680]]]
      ],
      clearZones:[[720,2640,290],[4080,680,360],[1460,1180,280],[3540,2480,290],[2560,1680,240]],
      ruins:[[0,520,2360,310],[2,960,2840,245],[3,840,2480,145],[5,1120,2640,160],[1,2260,2560,280]],
      outposts:[
        [1,1420,1040,210],[3,1540,1160,85],[5,1310,1220,145],[4,1620,1090,115],
        [1,3560,2340,215],[2,3740,2520,210],[3,3480,2520,88],[5,3680,2620,150],
        [0,4120,560,290],[2,4360,780,225],[3,4020,740,95],[4,4240,620,130],[5,3880,640,160]
      ],
      crags:[
        [2,380,1580,540],[0,980,760,460],[1,1940,1740,420],[2,2560,1160,470],[0,3220,1780,450],
        [1,3160,340,480],[2,4560,1640,520],[0,2940,2880,490],[1,1640,2940,460],[0,4460,2840,480],
        [3,2180,1020,190],[4,3760,1420,165]
      ],
      forestClusters:84,rocks:120
    },
    ch4:{
      width:5632,height:3712,biome:'surface',
      heroSpawn:[740,860],camp:[4680,2880],
      burned:[[740,860,620],[2680,1820,520]],
      trails:[
        [152,[[240,640],[760,860],[1460,1180],[2180,1520],[2860,1920],[3620,2340],[4340,2740],[4940,3040],[5460,3240]]],
        [88,[[760,860],[1520,720],[2460,680],[3380,940],[4260,1480],[4740,2140],[4680,2880]]],
        [82,[[760,860],[780,1680],[1240,2480],[2080,2980],[3140,3120],[4080,3020],[4680,2880]]],
        [62,[[2180,1520],[2380,2240],[2980,2640],[3620,2340]]]
      ],
      clearZones:[[740,860,310],[4680,2880,480],[3380,940,300],[2080,2980,300],[2680,1820,270],[4520,1120,260]],
      ruins:[[0,520,1120,330],[1,960,620,290],[2,1180,1040,240],[3,680,1040,140],[5,1120,820,160],[1,2540,1740,275],[4,2740,1880,120]],
      outposts:[
        [1,3340,840,215],[3,3460,960,88],[5,3220,990,150],[4,3520,860,120],
        [1,2020,2840,210],[2,2220,3020,205],[3,1960,3020,86],[5,2140,3110,148],
        [0,4780,2720,330],[1,4420,2780,230],[2,5060,2940,245],[3,4680,2880,115],[4,4920,2740,145],[5,4520,3060,175],[2,4340,3080,225]
      ],
      crags:[
        [2,380,2180,560],[0,1640,1760,440],[1,2980,1360,470],[2,4020,1920,460],[0,5180,1540,540],
        [1,3840,420,490],[2,1340,3360,540],[0,3280,3480,480],[1,5260,3460,480],[0,2080,360,450],
        [4,4420,1220,170],[3,4720,1040,210]
      ],
      forestClusters:96,rocks:120
    },
    ch5a:{
      // UNDERGROUND CRYPT DUNGEON!
      width:4096,height:2816,biome:'crypt',
      heroSpawn:[520,2260],camp:[3440,580],
      burned:[],
      trails:[
        [165,[[340,2360],[560,2240],[1120,2040],[1680,1740],[2280,1360],[2880,980],[3440,620]]],
        [120,[[560,2240],[720,1520],[1080,920],[1780,680],[2640,640],[3440,620]]],
        [115,[[1680,1740],[2320,2140],[3140,2080],[3460,1440],[3440,620]]]
      ],
      clearZones:[[520,2260,300],[3440,580,380],[1080,920,280],[2060,1480,320],[3140,2080,320],[1780,680,240]],
      cryptPillars:[
        [860,2020,140],[860,2420,140],[1360,1780,145],[1360,2180,145],
        [1820,1280,150],[2280,1020,150],[1820,1860,150],[2340,1620,150],
        [2820,1180,145],[3060,820,150],[3160,440,150],[3720,760,150],
        [880,1180,145],[1320,740,145],[2220,500,145],[2840,1860,145],[3420,1820,145]
      ],
      cryptSarcophagi:[
        [1080,820,210],[2060,1480,220],[2720,2160,210],[3540,1240,205],[1520,440,205]
      ],
      cryptBraziers:[
        [680,2140,118],[1160,1920,118],[1720,1560,120],[2340,1220,120],
        [3140,660,125],[3660,540,125],[1040,1060,118],[2980,1960,122],[2040,640,118]
      ],
      cryptArches:[
        [460,1760,290],[1460,1320,300],[2560,1680,300],[2720,740,300],[1820,2360,290]
      ],
      cryptBones:[
        [720,1880,155],[1560,1980,165],[2480,1120,165],[3320,1680,175],[1240,620,160],[3180,2280,175]
      ],
      perimeterWalls:true
    },
    ch5b:{
      width:5120,height:3456,biome:'surface',
      heroSpawn:[780,2960],camp:[4320,620],
      burned:[[4320,620,480]],
      trails:[
        [142,[[420,3220],[800,2940],[1360,2640],[1940,2240],[2560,1820],[3180,1420],[3780,1020],[4320,620],[4780,340]]],
        [82,[[1360,2640],[1380,1880],[1860,1220],[2740,860],[3640,760],[4320,620]]],
        [76,[[1940,2240],[2840,2480],[3680,2220],[4280,1540],[4320,620]]]
      ],
      clearZones:[[780,2960,300],[4320,620,420],[1860,1220,290],[3680,2220,300],[2560,1820,280]],
      ruins:[[2,620,2760,240],[5,1020,2880,160],[3,2420,1940,145],[5,3620,2360,170]],
      outposts:[
        [1,1820,1100,210],[3,1940,1220,86],[5,1720,1260,145],
        [1,3640,2080,215],[3,3760,2200,88],[4,3540,2180,120],
        [0,4340,480,310],[2,4580,680,235],[3,4240,660,100],[4,4460,540,140],[5,4120,600,165]
      ],
      crags:[
        [2,380,2180,580],[1,440,1320,560],[0,880,640,560],[2,1580,540,540],
        [1,2460,1280,460],[0,1940,2880,540],[2,2980,3040,560],[1,4680,2840,580],
        [0,4740,1960,540],[2,3260,1960,420],[1,3340,340,480],[3,2760,1620,200],[4,1320,2240,175]
      ],
      forestClusters:66,rocks:150
    },
    ch6:{
      // HUGE FINAL CITADEL SIEGE MAP!
      width:7680,height:5120,biome:'surface',
      heroSpawn:[740,4260],camp:[6480,1020],
      burned:[[740,4260,820],[3280,2780,760],[6480,1020,760]],
      trails:[
        [168,[[220,4580],[760,4240],[1520,3820],[2340,3360],[3180,2860],[4040,2380],[4920,1880],[5760,1420],[6480,1020],[7280,640]]],
        [94,[[760,4240],[980,3180],[1460,2180],[2280,1420],[3420,980],[4780,880],[5840,940],[6480,1020]]],
        [92,[[1520,3820],[2640,4180],[3880,4120],[5040,3680],[5980,2860],[6560,1920],[6480,1020]]],
        [72,[[2280,1420],[2980,2120],[3180,2860],[3880,3380],[5040,3680]]],
        [68,[[4040,2380],[4860,2680],[5980,2860]]]
      ],
      clearZones:[[740,4260,340],[6480,1020,620],[2280,1420,340],[3180,2860,320],[5040,3680,360],[5980,2860,320],[4780,880,320]],
      ruins:[
        [0,540,3940,360],[1,1060,4460,320],[2,1240,3680,260],[3,780,4040,150],[5,1140,4180,175],
        [0,2140,1280,320],[1,2460,1520,295],[4,2260,1480,130],[5,2020,1540,175],
        [1,3040,2760,310],[2,3420,2980,270],[3,3220,2660,150],[5,3320,3080,170],
        [0,4920,3560,330],[1,5280,3780,290],[5,4840,3820,170]
      ],
      outposts:[
        [1,4720,760,230],[2,4940,940,220],[3,4660,920,92],[5,4880,780,160],
        [1,5920,2720,225],[2,6140,2920,225],[3,5860,2920,92],[4,6060,2760,135],
        [0,6560,820,370],[1,6140,940,255],[2,6940,1120,270],[3,6460,1080,125],
        [4,6720,880,160],[5,6260,1240,195],[2,6080,1280,250],[1,6840,780,240],[4,6340,780,155]
      ],
      crags:[
        [2,420,2580,620],[0,960,1180,580],[1,1760,640,560],[2,3120,420,580],
        [0,2040,2760,520],[1,3720,1760,540],[2,4480,3160,540],[0,2780,4680,600],
        [1,4260,4680,580],[2,6760,3980,620],[0,7180,2640,600],[1,7240,1520,560],
        [2,5680,380,560],[0,3980,420,520],[4,1620,2980,190],[3,5460,1960,220]
      ],
      // Crypt relics placed in the ruined graveyard courtyard around (2280,1420)!
      cryptSarcophagi:[[2220,1380,195],[2380,1340,190]],
      cryptBones:[[2140,1520,165],[2420,1560,165],[6360,1180,170]],
      forestClusters:150,rocks:190
    }
  }

  const cfg=configs[chapterId]
  if(!cfg)return null
  const W=cfg.width,H=cfg.height,roadList=cfg.trails

  if(cfg.ruins)for(const [i,x,y,s] of cfg.ruins){
    const a=[.39,.37,.4,.33,.36,.4][i]
    add('ruins',i,x,y,s,s*a,s*(i<3?.29:i===5?.145:.215),i<3||i===4)
  }
  if(cfg.outposts)for(const [i,x,y,s] of cfg.outposts){
    add('outpost',i,x,y,s,i<3?s*.39:s*.27,i<3?s*.31:s*.19,i<3)
  }
  if(cfg.crags)for(const [i,x,y,s] of cfg.crags){
    add('crags',i,x,y,s,s*.423,s*.303)
  }
  if(cfg.cryptPillars)for(const [x,y,s] of cfg.cryptPillars){
    add('crypt',0,x,y,s,s*.34,s*.26,true,false)
  }
  if(cfg.cryptSarcophagi)for(const [x,y,s] of cfg.cryptSarcophagi){
    add('crypt',1,x,y,s,s*.38,s*.26,true)
  }
  if(cfg.cryptBraziers)for(const [x,y,s] of cfg.cryptBraziers){
    add('crypt',2,x,y,s,s*.28,s*.22,false,false)
  }
  if(cfg.cryptArches)for(const [x,y,s] of cfg.cryptArches){
    add('crypt',3,x,y,s,s*.38,s*.20,true)
  }
  if(cfg.cryptBones)for(const [x,y,s] of cfg.cryptBones){
    add('crypt',5,x,y,s,0,0,false)
  }
  if(cfg.perimeterWalls){
    // Crypt boundary pillars & stone walls framing the dungeon edges
    for(let x=140;x<W-100;x+=360){
      add('crypt',3,x,120,270,95,48,true,x%720===140)
      add('crypt',3,x,H-90,270,95,48,true,x%720!==140)
    }
    for(let y=340;y<H-260;y+=340){
      add('crypt',0,115,y,155,54,40,true,false)
      add('crypt',0,W-115,y,155,54,40,true,false)
    }
  }
  if(cfg.rocks){
    for(let i=0;i<cfg.rocks;i++){
      const x=rnd()*W,y=rnd()*H
      if(!clearOf(x,y,cfg.clearZones)||trailDistanceOn(x,y,roadList)<105)continue
      const s=74+rnd()*155,k=3+Math.floor(rnd()*3)
      if(fits(x,y,s*.5))add('crags',k,x,y,s,s*.385,s*.25,k!==5)
    }
  }
  if(cfg.forestClusters){
    for(let c=0;c<cfg.forestClusters;c++){
      const cx=rnd()*W,cy=rnd()*H,count=9
      for(let j=0;j<count;j++){
        const x=Math.round(cx+(rnd()-.5)*560),y=Math.round(cy+(rnd()-.5)*350)
        if(x<70||x>W-70||y<90||y>H-70||!clearOf(x,y,cfg.clearZones)||trailDistanceOn(x,y,roadList)<28)continue
        const inBurn=(cfg.burned||[]).some(([bx,by,br])=>dist({x,y},{x:bx,y:by})<br)
        const k=inBurn?4:(rnd()<.14?4:(c%3===0?(rnd()<.6?1:2):(rnd()<.55?0:3)))
        const s=Math.round((k===1?255:k===2?158:k===4?170:202)*(.7+rnd()*.62))
        if(fits(x,y,s*.275))add('wood',k,x,y,s,k===3?40:22,k===3?25:20)
      }
    }
    const shrubs=Math.round(W*H/18000)
    for(let i=0;i<shrubs;i++){
      const x=Math.round(rnd()*W),y=Math.round(rnd()*H)
      if(trailDistanceOn(x,y,roadList)<6||!fits(x,y,22))continue
      add(rnd()<.82?'wood':'crags',5,x,y,28+Math.floor(rnd()**2*96),0,0,false)
    }
  }
  list.sort((a,b)=>a.y-b.y)
  return {
    id:chapterId,width:W,height:H,biome:cfg.biome,
    heroSpawn:cfg.heroSpawn,camp:cfg.camp,
    trails:roadList,burned:cfg.burned||[],props:list
  }
}

// Bake a lightweight procedural biome/lighting canvas (512x342) for dynamic chapters.
export function bakeBiomeMask(layout){
  const W=512,H=342
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const ctx=canvas.getContext('2d')
  const img=ctx.createImageData(W,H),d=img.data
  const sx=layout.width/W,sy=layout.height/H
  const isCrypt=layout.biome==='crypt'
  const braziers=isCrypt?layout.props.filter(p=>p.atlas==='crypt'&&p.kind===2):[]
  for(let y=0;y<H;y++){
    const wy=y*sy
    for(let x=0;x<W;x++){
      const wx=x*sx
      const k=(y*W+x)*4
      const td=trailDistanceOn(wx,wy,layout.trails)
      const noise=Math.sin(x*.17+y*.13)*.12+Math.cos(x*.07-y*.19)*.1
      if(isCrypt){
        // Crypt: dark stone floor with warm bright corridors and torchlit pools around braziers
        let light=td<24?.72:.44+noise*.08
        for(const b of braziers){
          const dd=dist({x:wx,y:wy},b)
          if(dd<460)light=Math.max(light,.52+(1-dd/460)*.62)
        }
        // Subtle vignette near crypt perimeter walls
        const edge=Math.min(x/34,(W-1-x)/34,y/26,(H-1-y)/26,1)
        light*=.45+.55*edge
        d[k]=clamp(Math.round((td<20?195:105)*1),0,255)
        d[k+1]=clamp(Math.round(light*165),28,245)
        d[k+2]=clamp(Math.round(td<20?40:120),0,255)
        d[k+3]=255
      }else{
        const path=clamp(.78-td/52+noise*.35,0,1)
        let burn=0
        for(const [bx,by,br] of (layout.burned||[])){
          const f=1-dist({x:wx,y:wy},{x:bx,y:by})/br
          if(f>0)burn=Math.max(burn,clamp(f*1.45+noise*.35,0,1))
        }
        const earth=clamp(Math.max(path,burn*.72,.18+noise*.45),0,1)
        const light=clamp((.94+noise*.18-.12*burn+.12*path)*162,36,245)
        d[k]=Math.round(earth*255)
        d[k+1]=Math.round(light)
        d[k+2]=Math.round(burn*255)
        d[k+3]=255
      }
    }
  }
  ctx.putImageData(img,0,0)
  return canvas
}

export function growCover(random,seed,layout=null){
  if(layout){
    const trees=[]
    if(layout.biome==='crypt')return trees
    const W=layout.width,H=layout.height
    const fits=(x,y,r)=>!layout.props.some(p=>Math.abs(p.x-x)<p.rx+r&&Math.abs(p.y-y)<p.ry+r*ISO&&
      ((x-p.x)/(p.rx+r))**2+((y-p.y)/(p.ry+r*ISO))**2<1)
    const count=Math.min(34,Math.round(W*H/700000))
    const variation=()=>((seed=Math.imul(seed,22695477)+1>>>0)/4294967296)
    for(let i=0;i<count*12&&trees.length<count;i++){
      const x=Math.round(240+variation()*(W-480)),y=Math.round(220+variation()*(H-440))
      if(dist({x,y},{x:layout.heroSpawn[0],y:layout.heroSpawn[1]})<300)continue
      if(dist({x,y},{x:layout.camp[0],y:layout.camp[1]})<360)continue
      if(trailDistanceOn(x,y,layout.trails)<110||!fits(x,y,64))continue
      if(trees.some(p=>Math.hypot(p.x-x,p.y-y)<105))continue
      const rock=variation()<.26,kind=rock?3+Math.floor(variation()*2):Math.floor(variation()*4)
      trees.push({atlas:rock?'crags':'wood',kind,x,y,width:rock?132:165+Math.round(variation()*72),
        rx:rock?49:23,ry:rock?25:18,occludes:true,flip:variation()<.5})
    }
    return trees
  }
  useCover(null)
  const trees=[]
  const fits=(x,y,r)=>!props.some(p=>Math.abs(p.x-x)<p.rx+r&&Math.abs(p.y-y)<p.ry+r*ISO&&
    ((x-p.x)/(p.rx+r))**2+((y-p.y)/(p.ry+r*ISO))**2<1)
  const clearOfPosts=(x,y)=>((x-4650)/726)**2+((y-1060)/418)**2>1&&((x-1290)/344)**2+((y-3200)/185)**2>1
  for(let i=0;i<145;i++){
    const x=Math.round(440+random()*5310),y=Math.round(360+random()*3220)
    if(x<2350&&y>2450||!clearOfPosts(x,y)||trailDistance(x,y)<115||!fits(x,y,84))continue
    if(trees.some(p=>Math.hypot(p.x-x,p.y-y)<117))continue
    const kind=Math.floor(random()*4)
    trees.push({atlas:'wood',kind,x,y,width:165+Math.round(random()*92),rx:25,ry:18,occludes:true,flip:random()<.5})
  }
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
  if(!bins.length)return {x,y}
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

export function clearLine(a,b,margin=0,sight=true){
  if(!bins.length)return true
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

// Dynamic A* over 48x32 cells sized to current WIDTH x HEIGHT.
function build(){
  NX=Math.ceil(WIDTH/48);NY=Math.ceil(HEIGHT/32)
  points=new Array(NX*NY);edges=new Array(NX*NY)
  for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){
    const idx=y*NX+x
    const p={x:x*48+24,y:y*32+16}
    const q=ground(p.x,p.y)
    points[idx]=q.x===p.x&&q.y===p.y?p:null
    edges[idx]=[]
  }
  for(let i=0;i<points.length;i++)if(points[i]){
    for(const off of [1,NX-1,NX,NX+1]){
      const j=i+off
      if(j<0||j>=points.length||!points[j]||Math.abs(points[j].x-points[i].x)>49)continue
      if(clearLine(points[i],points[j],13,false)){
        edges[i].push(j);edges[j].push(i)
      }
    }
  }
}
function nearest(p){
  const x=clamp(Math.floor(p.x/48),0,NX-1),y=clamp(Math.floor(p.y/32),0,NY-1)
  let best=-1,d=Infinity
  for(let r=1;r<=6&&best<0;r++){
    for(let i=Math.max(0,x-r);i<=Math.min(NX-1,x+r);i++)for(let j=Math.max(0,y-r);j<=Math.min(NY-1,y+r);j++){
      const k=j*NX+i,b=points[k]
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
  const size=NX*NY
  const heap=[],cost=new Float32Array(size).fill(Infinity),prev=new Int32Array(size).fill(-1)
  const done=new Uint8Array(size)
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
