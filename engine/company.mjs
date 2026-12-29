import {ground,dist,clearLine,growCover} from './land.mjs'
import {outfit,weapons} from './gear.mjs'

// Only this function creates a map. Even the initial pause and facing belong to it.
export function buildMap(seed){
  let n=seed>>>0
  const random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  const choose=a=>a[Math.floor(random()*a.length)]
  const jitter=s=>(random()*2-1)*s
  const cover=growCover(random,seed),jobs=[]
  const slots=(key,group=0,role='watch',armor={})=>({
    key,role,gear:outfit(key,armor),group,
    kind:role==='captain'?6:armor.shield||role==='officer'?4:weapons[key].ranged?5:3
  })
  function add(unit,points,speed,delay,spread=18,extra={}){
    const path=points.map(([x,y])=>ground(x+jitter(spread),y+jitter(spread)))
    jobs.push({...unit,points:path,speed,delay,angle:random()*Math.PI*2,until:Math.round(random()*delay),...extra})
  }
  function wander(points,weapon){
    // Keep the first point in its district. Shuffle the rest once.
    const rest=points.slice(1),p=[points[0]]
    while(rest.length)p.push(rest.splice(Math.floor(random()*rest.length),1)[0])
    add(slots(weapon,0,'wander'),p,38,95,34)
  }
  const first=choose(['stick','stone'])
  wander([[1690,3014],[1870,2930],[1900,3128],[1566,3099]],first)
  wander([[690,3140],[823,3330],[542,3471],[490,3277],[591,3050]],first==='stick'?'stone':'stick')
  add(slots('spikes',0,'ambush'),[choose([[1468,2791],[1251,2777],[1086,2787],[1362,2760]])],0,0,7)
  add(slots('bow',0,'hunter',random()<.28?{leather:true}:{}),
    [[1540,2115],[1399,1893],[982,1737],[1312,1430],[1692,1413],[1924,2062]],32,156,110)
  add(slots('stick',0,'patrol',{shield:'buckler'}),
    [[1903,3438],[1979,3591],[2391,3718],[2880,3670],[2578,3770],[2021,3584]],54,34,25)
  add(slots('sling',0,'patrol'),[[2220,2760],[1984,2923],[2309,2718],[2775,2428],[2593,2781],[2230,3042]],
    55,29,28,{messenger:true})
  function ordinary(key,group){
    const armor={}
    if(!weapons[key].magic){
      if(!weapons[key].ranged&&random()<.4)armor.shield='buckler'
      if(random()<.24)armor.helmet='helmet'
    }
    return slots(key,group,'watch',armor)
  }
  function officer(key,group){
    // Casters carry no shields or helmets.
    const armor=key==='wand'?{leather:true}:choose([{leather:true},{helmet:'helmet'},{shield:'small'}])
    return slots(key,group,'officer',armor)
  }
  const normal=()=>choose(['stick','club','club','spikes','sling','stone','charm'])
  const officers=['sword','wand','bow']
  const nextOfficer=()=>officers.splice(Math.floor(random()*officers.length),1)[0]
  const two=choose([['charm','sling'],['charm','stone'],['club','charm']])
  const three=nextOfficer(),four=nextOfficer(),five=nextOfficer()
  function post(id,[x,y],members,roam){
    const facing=random()*6.28
    for(const [j,m] of members.entries()){
      const a=facing+j*Math.PI*2/members.length
      const dx=Math.cos(a),dy=Math.sin(a)*.66
      const path=[[x+dx*70,y+dy*70]]
      if(j<roam)path.push([x+dx*186,y+dy*186],[x-dy*157,y+dx*88])
      const messenger=id===2&&members.every(v=>weapons[v.key].ranged)&&j===1
      add(m,path,j<roam?42:0,82,18,{messenger})
    }
  }
  post(2,choose([[2784,2320],[2975,2194],[2933,2280]]),two.map(k=>ordinary(k,2)),2)
  post(3,choose([[1853,1260],[2032,1270],[1790,1375]]),
    [ordinary('club',3),ordinary(normal(),3),officer(three,3)],choose([1,2]))
  post(4,choose([[4668,2538],[4903,2700],[4795,2574]]),
    [ordinary('spikes',4),ordinary('club',4),ordinary(normal(),4),officer(four,4)],random()<.16?1:0)
  post(5,[4680,1225],[ordinary('club',5),ordinary(normal(),5),slots('cross',5,'healer'),
    officer(five,5),slots('sword',5,'captain',{helmet:'helmet',leather:true,shield:'medium'})],0)
  return {seed,cover,jobs}
}
export function onDuty(u,job,index){
  const p=job.points[0]
  return Object.assign(u,p,{px:p.x,py:p.y,angle:job.angle,duty:job,index,state:job.role,
    waypoint:job.points.length>1?1:0,until:job.until,memory:null,foe:-1,target:-1,
    nextReport:0,relief:-1,flightHits:0,searchAt:0})
}
export function visible(observer,target){
  return !!target&&dist(observer,target)<842&&clearLine(observer,target)
}
export function sees(u,h){
  const d=dist(u,h)
  if(d>500)return false
  const r=u.duty.role
  let reach=r==='wander'?201:r==='ambush'?185:r==='hunter'?410:r==='patrol'?318:u.arm.ranged?335:260
  if(h.sprinting)reach+=38
  const following=u.state==='fight'&&u.foe===h.id
  const ahead=Math.cos(u.angle)*(h.x-u.x)+Math.sin(u.angle)*(h.y-u.y)*1.5
  if(following)reach=Math.min(500,reach+95)
  else if(ahead<d*.18)reach*=ahead<-.25*d?.42:.72
  return d<=reach&&clearLine(u,h)
}
function nearestPost(w,u){
  let best=null,d=Infinity
  for(const g of w.enemies){
    if(g.dead||g.duty.group===u.duty.group||![2,3].includes(g.duty.group))continue
    const a=dist(u,g)
    if(a<d){d=a;best=g}
  }
  return best
}
function alert(w,u,person){
  if(!u.duty.group)return
  for(const g of w.enemies)if(!g.dead&&g!==u&&g.duty.group===u.duty.group&&
    g.state===g.duty.role&&dist(g,u)<360&&clearLine(u,g)){
    g.memory={x:person.x,y:person.y};g.foe=person.id;g.state='investigate';g.nav=null
  }
}
export function witness(w,u,person,hit=false){
  u.memory={x:person.x,y:person.y};u.foe=person.id
  if(hit&&u.duty.messenger){
    u.flightHits++
    if(u.duty.role==='patrol'||u.flightHits>=3){
      u.nextReport=Infinity;u.nav=null;u.state='fight'
    }else if(u.state==='report')return
  }
  if(u.state!=='fight')alert(w,u,person)
  if(u.duty.messenger&&w.tick>=u.nextReport){
    const g=nearestPost(w,u)
    if(g){
      u.relief=g.index;u.state='report';u.target=-1
      u.attack=null;u.nav=null
      w.events.push({kind:'alarm',who:u.id,x:u.x,y:u.y})
      return
    }
  }
  u.state='fight'
}
export function scan(w,u){
  let best=null,range=Infinity
  for(const h of w.heroes){
    if(!h||h.dead||h.frozen)continue
    const d=dist(u,h)-(h.id===u.foe?30:0)
    if(d<range&&sees(u,h)){best=h;range=d}
  }
  if(best){witness(w,u,best);return best}
  if(u.state==='investigate'&&u.duty.messenger&&u.memory&&w.tick>=u.nextReport){
    witness(w,u,{...u.memory,id:u.foe})
  }
  if(u.state==='fight'){
    u.state='investigate';u.target=-1;u.foe=-1;u.nav=null
  }
  return null
}
function report(w,u,navigate){
  let unit=w.enemies[u.relief]
  if(!unit||unit.dead){
    unit=nearestPost(w,u)
    if(!unit){u.state='investigate';u.nextReport=Infinity;return}
    u.relief=unit.index
  }
  if(dist(u,unit)>108||!clearLine(u,unit)){
    const walk=u.duty.role==='patrol'
    navigate(w,u,unit,!walk,walk?.56:.68)
    return
  }
  const heard=[]
  for(const g of w.enemies){
    if(g.duty.group!==unit.duty.group||g.dead||g.state==='fight'||g.state==='report'||dist(g,u)>362||!clearLine(u,g))continue
    g.state='investigate';g.memory={...u.memory};g.nav=null;g.foe=u.foe;g.target=-1;g.until=0
    g.nextReport=Math.max(g.nextReport,w.tick+1050)
    heard.push(g.index)
  }
  w.events.push({kind:'report',who:u.id,x:u.x,y:u.y,heard})
  u.state='investigate';u.foe=-1;u.nextReport=w.tick+1050;u.nav=null
}
export function patrol(w,u,navigate){
  const job=u.duty
  if(u.state==='report'){report(w,u,navigate);return}
  if(u.state==='investigate'){
    if(!u.memory||dist(u,u.memory)<34){
      u.state='search';u.searchAt=w.tick;u.until=w.tick+112;u.angle+=.7
    }else navigate(w,u,u.memory,false,.91)
    return
  }
  if(u.state==='search'){
    if(w.tick<u.until){u.angle+=.045;return}
    u.memory=null;u.state=job.role;u.nav=null
  }
  if(w.tick<u.until||!job.speed&&dist(u,job.points[0])<8){
    if(w.tick%118<42)u.angle+=.024
    return
  }
  const next=job.points[u.waypoint]
  if(dist(u,next)<(job.speed?15:8)){
    u.waypoint=(u.waypoint+1)%job.points.length
    u.until=w.tick+job.delay;u.nav=null
    return
  }
  navigate(w,u,next,false,(job.speed||75)/u.type.speed)
}
