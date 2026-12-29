import {ground,dist,clearLine,growCover,buildChapterLand,useMap} from './land.mjs'
import {outfit,weapons} from './gear.mjs'

function enemySkillPool(job){
  if(job.role==='captain')return ['power','armor','lead','wall','speed']
  if(job.role==='troll'||job.kind===14)return ['power','armor','daze']
  if(job.role==='wolf'||job.kind===13)return ['speed','stride','critical']
  if(job.role==='cultist'||job.kind===15)return ['sorcery','shock','ward']
  if(job.role==='healer'||job.key==='cross')return ['remedy','prayer']
  if(job.key==='wand'||job.key==='hex')return ['sorcery','shock','ward']
  if(job.key==='charm')return ['ward','stride','prayer']
  if(weapons[job.key].ranged)return ['critical','reach','stride']
  if(job.role==='officer'||job.role==='skeleton')return ['power','armor','speed','daze']
  return ['power','armor','speed']
}
function rollSkills(job,level,random){
  const skills={}
  const pool=enemySkillPool(job)
  for(let r=1;r<level;r++){
    const key=pool[Math.floor(random()*pool.length)]
    skills[key]=(skills[key]||0)+1
  }
  return skills
}

// Build either the classic 6144x4096 sandbox (for legacy/unit tests) or a
// chapter-specific map with its own dimensions, biome, monsters, optional foes and chests.
export function buildMap(seed,chapter='classic'){
  let n=seed>>>0
  const random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  const choose=a=>a[Math.floor(random()*a.length)]
  const jitter=s=>(random()*2-1)*s
  const jobs=[],chests=[]

  const layout=chapter==='classic'?null:buildChapterLand(chapter,seed)
  const cover=growCover(random,seed,layout)
  if(layout)useMap({layout,cover})

  const slots=(key,group=0,role='watch',armor={},level=1,kindOverride=null)=>({
    key,role,gear:outfit(key,armor),group,level,
    kind:kindOverride??(role==='captain'?6:armor.shield||role==='officer'?4:weapons[key].ranged?5:3)
  })
  function add(unit,points,speed,delay,spread=18,extra={}){
    const path=points.map(([x,y])=>ground(x+jitter(spread),y+jitter(spread)))
    const lvl=extra.level??unit.level??1
    const job={...unit,level:lvl,points:path,speed,delay,angle:random()*Math.PI*2,until:Math.round(random()*delay),optional:false,...extra}
    job.skills=rollSkills(job,lvl,random)
    jobs.push(job)
  }
  function wander(points,weapon,level=1,extra={}){
    const rest=points.slice(1),p=[points[0]]
    while(rest.length)p.push(rest.splice(Math.floor(random()*rest.length),1)[0])
    add(slots(weapon,0,'wander',{},level),p,38,95,28,extra)
  }
  function ordinary(key,group,level=1){
    const armor={}
    if(!weapons[key].magic){
      if(!weapons[key].ranged&&random()<.4)armor.shield='buckler'
      if(random()<.24)armor.helmet='helmet'
    }
    return slots(key,group,'watch',armor,level)
  }
  function officer(key,group,level=3){
    const armor=key==='wand'?{leather:true}:choose([{leather:true},{helmet:'helmet'},{shield:'small'}])
    return slots(key,group,'officer',armor,level)
  }
  function skel(ranged,group,level=3){
    const key=ranged?'bow':choose(['sword','spikes','club'])
    const armor=ranged?{}:{shield:random()<.45?'small':'buckler'}
    return slots(key,group,'skeleton',armor,level,12)
  }
  function wolf(group,level=2){
    return slots('fangs',group,'wolf',{},level,13)
  }
  function troll(group,level=4){
    return slots('maul',group,'troll',{leather:true},level,14)
  }
  function cultist(group,level=3){
    return slots('hex',group,'cultist',{leather:true},level,15)
  }
  const normal=()=>choose(['stick','club','club','spikes','sling','stone','charm'])
  const officers=['sword','wand','bow']
  const nextOfficer=()=>officers.splice(Math.floor(random()*officers.length),1)[0]
  function post(id,[x,y],members,roam,extra={}){
    const facing=random()*6.28
    for(const [j,m] of members.entries()){
      const a=facing+j*Math.PI*2/members.length
      const dx=Math.cos(a),dy=Math.sin(a)*.66
      const path=[[x+dx*72,y+dy*72]]
      if(j<roam)path.push([x+dx*175,y+dy*175],[x-dy*145,y+dx*86])
      const messenger=id===2&&members.every(v=>weapons[v.key].ranged)&&j===1
      add(m,path,j<roam?42:0,82,16,{messenger,...extra})
    }
  }
  function addChest(x,y,id,label='relic'){
    const p=ground(x,y)
    chests.push({id,x:p.x,y:p.y,label,opened:0})
  }

  // Chapter 1: Compact burning village street (2560x1792, 6 goblins Lv 1-2)
  if(chapter==='ch1'){
    const first=choose(['stick','stone'])
    wander([[960,1140],[1140,1040],[1080,1260],[840,1200]],first,1)
    wander([[1260,860],[1440,760],[1360,980],[1160,900]],first==='stick'?'stone':'stick',1)
    add(slots('spikes',0,'ambush',{},2),[choose([[1020,760],[1180,680],[940,860]])],0,0,10)
    add(slots('sling',0,'patrol',{},1),[[1540,1140],[1780,1100],[1940,900],[1680,980]],50,34,18)
    post(2,[2040,520],[ordinary('club',2,2),ordinary(choose(['sling','stone']),2,1)],1)
    return {seed,chapter,layoutVersion:2,layout,cover,jobs,chests}
  }

  // Chapter 2: Woodland Road & Fork (3840x2560, 9 goblins Lv 1-3 + 2 optional Dire Wolves)
  if(chapter==='ch2'){
    wander([[1180,1780],[1420,1680],[1320,1920],[1040,1860]],choose(['stick','club']),1)
    add(slots('spikes',0,'ambush',{},2),[choose([[1560,1480],[1680,1620],[1460,1560]])],0,0,12)
    add(slots('sling',0,'patrol',{},2),[[1860,1420],[2220,1260],[2560,1060],[2040,1360]],54,28,22,{messenger:true})
    add(slots('bow',0,'hunter',{},2),[[2080,1880],[2460,1980],[2860,1920],[2520,1760]],38,110,45)
    post(2,[1980,1320],[ordinary('club',2,2),ordinary('charm',2,2)],1)
    post(3,[3220,660],[ordinary('club',3,2),ordinary(choose(['sling','stone']),3,2),officer(nextOfficer(),3,3)],1)
    // Optional Dire Wolves prowling the northern pine woods
    post(0,[1340,780],[wolf(0,2),wolf(0,2)],2,{optional:true})
    return {seed,chapter,layoutVersion:2,layout,cover,jobs,chests}
  }

  // Chapter 3: Stone Heights (4864x3200, 12 goblins Lv 2-4 + 2 optional Dire Wolves)
  if(chapter==='ch3'){
    wander([[1420,2340],[1680,2220],[1560,2480],[1260,2420]],'club',2)
    add(slots('spikes',0,'ambush',{},2),[choose([[1940,2040],[2120,1960],[1840,2140]])],0,0,12)
    add(slots('sling',0,'patrol',{},2),[[2240,1840],[2680,1640],[3080,1420],[2480,1720]],55,28,24,{messenger:true})
    post(2,[1460,1160],[ordinary('club',2,2),ordinary('charm',2,2),officer(nextOfficer(),2,3)],1)
    post(3,[3540,2460],[ordinary('spikes',3,3),ordinary(normal(),3,2),officer(nextOfficer(),3,3)],1)
    post(4,[4080,680],[ordinary('club',4,3),ordinary(normal(),4,3),officer(nextOfficer(),4,4)],0)
    // Optional Wolf pack guarding the rocky side canyon
    post(0,[2620,2360],[wolf(0,3),wolf(0,3)],2,{optional:true})
    return {seed,chapter,layoutVersion:2,layout,cover,jobs,chests}
  }

  // Chapter 4: Forward Camp (5632x3712, NW->SE, 15 goblins Lv 2-4 + 1 optional Cave Troll!)
  if(chapter==='ch4'){
    wander([[1520,1160],[1780,1320],[1460,1380],[1320,1080]],'club',2)
    wander([[1180,2140],[1440,2380],[1080,2420],[960,2020]],'stone',2)
    add(slots('spikes',0,'ambush',{},3),[choose([[2120,1520],[2320,1620],[1980,1460]])],0,0,14)
    add(slots('sling',0,'patrol',{},2),[[2460,1720],[2860,1920],[3340,2180],[2680,1860]],56,28,24,{messenger:true})
    add(slots('bow',0,'hunter',{leather:true},3),[[2380,920],[2780,820],[3120,980],[2640,1080]],36,120,55)
    post(2,[3380,940],[ordinary('club',2,3),ordinary('charm',2,3),officer(nextOfficer(),2,3)],1)
    post(3,[2080,2980],[ordinary('spikes',3,3),ordinary(normal(),3,3),officer(nextOfficer(),3,4)],1)
    post(4,[4680,2880],[ordinary('club',4,3),ordinary(normal(),4,3),slots('cross',4,'healer',{},3),officer(nextOfficer(),4,4)],0)
    // Optional Cave Troll lurking in the northeastern rocky ravine!
    add(troll(0,4),[[4540,1120],[4740,1240],[4460,1260]],34,110,18,{optional:true})
    return {seed,chapter,layoutVersion:2,layout,cover,jobs,chests}
  }

  // Chapter 5A: FORGOTTEN CRYPT (DUNGEON, 4096x2816, Skeletons + Cultists + Relic Chest + optional Troll!)
  if(chapter==='ch5a'){
    add(skel(false,0,3),[[1120,2040],[1360,1920],[1040,2160]],42,75,18)
    add(skel(true,0,3),[[1520,1820],[1720,1680],[1460,1740]],38,85,18)
    post(2,[1080,920],[skel(false,2,3),skel(true,2,3),cultist(2,4)],1)
    post(3,[2060,1480],[skel(false,3,3),skel(false,3,4),cultist(3,4)],1)
    post(4,[3440,580],[skel(false,4,4),skel(true,4,4),cultist(4,4),cultist(4,5)],0)
    // Optional Cave Troll guarding the southeastern bone chamber!
    add(troll(0,5),[[3140,2080],[3340,1980],[2980,2160]],34,95,16,{optional:true})
    // Relic Chest in the deep crypt vault (reward carries over to Ch 6!)
    addChest(3520,520,'crypt_relic','relic')
    return {seed,chapter,layoutVersion:2,layout,cover,jobs,chests}
  }

  // Chapter 5B: MOUNTAIN PASS (5120x3456, Goblins + Wolves + 2 Trolls — frees Roland & Kiran!)
  if(chapter==='ch5b'){
    add(slots('sling',0,'patrol',{},3),[[1580,2480],[2040,2200],[2460,1900],[1820,2360]],56,28,22,{messenger:true})
    post(2,[1860,1220],[ordinary('club',2,3),wolf(2,3),officer(nextOfficer(),2,4)],1)
    post(3,[2560,1820],[ordinary('spikes',3,3),ordinary('charm',3,3),troll(3,4)],1)
    post(4,[3680,2220],[ordinary('club',4,3),ordinary(normal(),4,3),officer(nextOfficer(),4,4)],1)
    post(5,[4320,620],[ordinary('club',5,4),slots('cross',5,'healer',{},4),officer(nextOfficer(),5,4),troll(5,5)],0)
    // Optional Wolf ambush pair on the western ridge
    post(0,[1160,1740],[wolf(0,4),wolf(0,4)],2,{optional:true})
    return {seed,chapter,layoutVersion:2,layout,cover,jobs,chests}
  }

  // Chapter 6: THE BLACK CITADEL (HUGE 7680x5120, mixed army + Captain Lv 6 + optional chests!)
  if(chapter==='ch6'){
    wander([[1640,3780],[1980,3560],[1540,3940],[1380,3640]],'spikes',3)
    add(slots('sling',0,'patrol',{},3),[[2380,3320],[2980,2960],[3640,2620],[2720,3160]],58,26,26,{messenger:true})
    add(slots('bow',0,'hunter',{leather:true},4),[[1640,2180],[2040,1820],[2480,2040],[1920,2340]],40,110,60)
    // Central ruins garrison (3)
    post(2,[3180,2860],[ordinary('club',2,3),ordinary('charm',2,3),officer(nextOfficer(),2,4)],1)
    // Northern flank post (4)
    post(3,[4780,880],[ordinary('spikes',3,4),ordinary(normal(),3,3),wolf(3,4),officer(nextOfficer(),3,4)],1)
    // Southern wall post (4)
    post(4,[5040,3680],[ordinary('club',4,4),ordinary('charm',4,4),skel(true,4,4),troll(4,5)],1)
    // Citadel main gate & Captain Lv 6 (8)
    post(5,[6480,1020],[
      ordinary('club',5,4),ordinary(normal(),5,4),skel(false,5,4),
      slots('cross',5,'healer',{},5),cultist(5,5),officer(nextOfficer(),5,5),troll(5,5),
      slots('sword',5,'captain',{helmet:'helmet',leather:true,shield:'medium'},6)
    ],0)
    // Optional Graveyard Courtyard (undead + relic chest!)
    post(0,[2280,1420],[skel(false,0,4),cultist(0,4)],1,{optional:true})
    addChest(2280,1360,'citadel_yard_chest','relic')
    // Optional Eastern Ravine Troll + Wolf guarding a second chest
    post(0,[5980,2860],[troll(0,5),wolf(0,4)],1,{optional:true})
    addChest(6080,2820,'citadel_flank_chest','relic')
    return {seed,chapter,layoutVersion:2,layout,cover,jobs,chests}
  }

  // Classic 6144x4096 sandbox (default for existing tests)
  const first=choose(['stick','stone'])
  wander([[1690,3014],[1870,2930],[1900,3128],[1566,3099]],first,2)
  wander([[690,3140],[823,3330],[542,3471],[490,3277],[591,3050]],first==='stick'?'stone':'stick',2)
  add(slots('spikes',0,'ambush',{},2),[choose([[1468,2791],[1251,2777],[1086,2787],[1362,2760]])],0,0,7)
  add(slots('bow',0,'hunter',random()<.28?{leather:true}:{},2),
    [[1540,2115],[1399,1893],[982,1737],[1312,1430],[1692,1413],[1924,2062]],32,156,110)
  add(slots('stick',0,'patrol',{shield:'buckler'},2),
    [[1903,3438],[1979,3591],[2391,3718],[2880,3670],[2578,3770],[2021,3584]],54,34,25)
  add(slots('sling',0,'patrol',{},2),[[2220,2760],[1984,2923],[2309,2718],[2775,2428],[2593,2781],[2230,3042]],
    55,29,28,{messenger:true})
  const two=choose([['charm','sling'],['charm','stone'],['club','charm']])
  const three=nextOfficer(),four=nextOfficer(),five=nextOfficer()
  post(2,choose([[2784,2320],[2975,2194],[2933,2280]]),two.map((k,i)=>ordinary(k,2,i?3:2)),2)
  post(3,choose([[1853,1260],[2032,1270],[1790,1375]]),
    [ordinary('club',3,2),ordinary(normal(),3,3),officer(three,3,3)],choose([1,2]))
  post(4,choose([[4668,2538],[4903,2700],[4795,2574]]),
    [ordinary('spikes',4,3),ordinary('club',4,3),ordinary(normal(),4,3),officer(four,4,4)],random()<.16?1:0)
  post(5,[4680,1225],[ordinary('club',5,3),ordinary(normal(),5,3),slots('cross',5,'healer',{},4),
    officer(five,5,4),slots('sword',5,'captain',{helmet:'helmet',leather:true,shield:'medium'},5)],0)
  return {seed,chapter,layout:null,cover,jobs,chests}
}

export function onDuty(u,job,index){
  const p=ground(job.points[0].x,job.points[0].y)
  return Object.assign(u,p,{px:p.x,py:p.y,angle:job.angle,duty:job,index,state:job.role,optional:Boolean(job.optional),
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
  let reach=r==='wander'?201:r==='ambush'?185:r==='hunter'?410:r==='wolf'?340:r==='troll'?275:r==='patrol'?318:u.arm.ranged?335:260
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
    if(g.dead||g.optional||g.duty.group===u.duty.group||![2,3].includes(g.duty.group))continue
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
