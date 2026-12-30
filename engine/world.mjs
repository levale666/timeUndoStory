// Coordinates are pixels on the orthographic ground plate. Distances and speed
// use the unprojected plane. Rendering and wall clock never affect combat.
import {ISO,clamp,dist,ground,clearLine,route,useMap,unloadLand,buildChapterLand} from './land.mjs'
import {track,nextFrame,append,seal,command,journal,logEnemy} from './history.mjs'
import {buildMap,onDuty,visible,scan,patrol} from './company.mjs'
import {buildSandboxMap} from './sandbox-map.mjs'
export {WIDTH,HEIGHT,ISO,clamp,dist,ground,currentBiome,unloadLand} from './land.mjs'
import {outfit,selectArm,weapons,collect,grantRelic,grantSandboxChest,sweepSandbox} from './gear.mjs'
import {campOptions,initCamps,observeCamps,endCamp,updateArrivals} from './camps.mjs'
import {ROSTER,UNLOCKS,HP_STEP,isUnlocked,unlockedList,evaluateUnlocks,chapterRules,normalizeStory,bonus,namesFor,progress,prime,aura} from './heroes.mjs'
export {ROSTER,UNLOCKS,HP_STEP,isUnlocked,unlockedList,chapterRules,normalizeStory,learn} from './heroes.mjs'
import {mend,HZ,heading,living,emit,rest,prepare,disabled,slowed,locked,attack,resolve,updateShots,patient} from './combat.mjs'
export {visible} from './company.mjs'
export {HZ,living}
export const TYPES=[
 [ROSTER[0].name,'club',120,230,.84],[ROSTER[1].name,'sling',84,230,.80],[ROSTER[2].name,'staff',84,230,.81],
 ['Гоблин','stick',66,230,.74],['Гоблин','club',84,220,.80],
 ['Гоблин','stone',58,230,.75],['Капитан','sword',146,225,.99],
 [ROSTER[3].name,'doll',82,230,.81],[ROSTER[4].name,'spikes',124,230,.85],
 [ROSTER[5].name,'longbow',84,230,.82],[ROSTER[6].name,'spear',130,230,.87],
 [ROSTER[7].name,'rapier',92,230,.82],
 ['Скелет','sword',94,218,.83],['Лютый волк','fangs',80,278,.79],
 ['Пещерный тролль','maul',235,176,1.15],['Тёмный культист','hex',92,216,.83],
 ['Разбойник','sword',96,232,.83],['Орк-громила','club',152,208,.96],
 ['Тёмный рыцарь','sword',220,206,1.06],['Пещерный паук','fangs',74,268,.84]
].map(([name,key,hp,speed,size])=>({name,key,weapon:weapons[key].name,hp,speed,size}))
export function isDynamicMap(map){
  return Boolean(map&&map.chapter&&map.chapter!=='classic'&&(map.layoutVersion>=2||Array.isArray(map.chests)))
}
export function ensureLayout(map){
  if(isDynamicMap(map)&&!map.layout){
    if(map.chapter==='sandbox')map.layout=buildSandboxMap(map.sandboxLevel||1,map.seed).layout
    else map.layout=buildChapterLand(map.chapter,map.seed)
  }
  return map
}
function spawnPoint(story,i){
  const list=story.roster||ROSTER
  const r=list[i]
  if(!story.map?.layout?.heroSpawn)return {x:r.x,y:r.y}
  const [hx,hy]=story.map.layout.heroSpawn
  return ground(hx+(r.x-1220),hy+(r.y-3210))
}
function unit(id,kind,x,y,loadout,carry=null,heroDesc=null) {
  const hero=Boolean(heroDesc)||id<ROSTER.length&&!loadout
  const desc=heroDesc||(hero?ROSTER[id]:null)
  const baseLevel=Math.max(1,carry?.level||1)
  const baseSkills=carry?.skills?{...carry.skills}:{}
  const baseHp=(desc?.hp??TYPES[kind].hp)+(baseLevel-1)*HP_STEP
  const baseSpeed=desc?.speed??TYPES[kind].speed
  const baseSize=desc?.size??TYPES[kind].size
  const type={...TYPES[kind],hp:baseHp,speed:baseSpeed,size:baseSize}
  const baseGear=loadout?{...loadout}:outfit(desc?.key||type.key,desc?.gear||{})
  const gear=carry?.gear?{...baseGear,...carry.gear}:baseGear
  const u={id,kind,type,x,y,px:x,py:y,angle:hero?-.74:2.43,hero,
    level:baseLevel,baseLevel,xp:carry?.xp||0,skills:baseSkills,
    ...(hero?{profile:desc.profile,baseClass:desc.baseClass||null,subclass:desc.subclass||null,
      armorStats:desc.armorStats||null,armorPieces:desc.armorPieces||null,
      bag:[],build:[],mendAt:0,coolUntil:0,primed:false}:{}),
    hp:type.hp,stamina:100,arm:null,gear,close:false,swings:0,period:12,lost:0,stunUntil:0,snareUntil:0,slowUntil:0,pauseUntil:0,exhausted:false,walk:0,step:0,
    hitAt:-90,hitAngle:0,hitCrit:false,hitLoss:0,dead:0,frozen:0,cut:false,rescued:false,spawn:0,arrived:true,foe:-1,
    attack:null,ready:100,started:-1,sprinting:false,
    target:-1,waypoint:0,lane:0}
  u.arm=selectArm(u)
  u.period=u.arm.cycle
  return u
}
function raider(job,n,rosterLen=ROSTER.length) {
  const u=onDuty(unit(rosterLen+n,job.kind,0,0,job.gear,{level:job.level||1,skills:job.skills||{}},null),job,n)
  if(job.armorPieces)u.armorPieces=job.armorPieces
  if(job.dmgScale)u.dmgScale=job.dmgScale
  if(job.hpScale){
    u.type={...u.type,hp:Math.max(28,Math.round(u.type.hp*job.hpScale))}
    u.hp=u.type.hp
  }
  if(job.boss){
    u.boss=true
    u.type={...u.type,hp:job.hpScale?u.type.hp:Math.round(u.type.hp*1.9),size:+(u.type.size*1.16).toFixed(2)}
    u.hp=u.type.hp
  }
  const title={wander:'Бродяга',ambush:'Разведчик',patrol:'Патрульный',hunter:'Охотник',
    officer:'Офицер',captain:'Капитан',healer:'Целитель',boss:'Босс',
    skeleton:'Скелет',wolf:'Лютый волк',troll:'Тролль',cultist:'Культист',
    bandit:'Разбойник',orc:'Орк',dknight:'Тёмный рыцарь',spider:'Паук'}
  const roleKey=title[job.role]?job.role:(u.arm.magic?'shaman':u.arm.ranged?'archer':'fighter')
  const name=title[job.role]||(u.arm.magic?'Шаман':u.arm.ranged?'Стрелок':'Боец')
  u.roleKey=roleKey
  u.type={...u.type,name}
  return u
}
export function emptyStory(seed=Math.floor(Math.random()*4294967296),chapter='classic'){
  const unlocked=ROSTER.map((_,i)=>i<3)
  return {chapter,map:buildMap(seed,chapter),names:namesFor(seed),pool:3,unlocked,previousUnlocked:unlocked.slice(),
    deaths:0,peakKills:0,peakTicks:0,layer:0,tracks:[],status:[],kills:0,requiredKills:0,ticks:0,won:false}
}
export function options(story) {
  if(story.won)return []
  return unlockedList(story).filter(i=>!story.status[i]?.dead)
}
export function rescuersFor(story,heroId){
  const at=story.status[heroId]?.dead||0
  if(!at||story.won)return []
  return options(story).filter(i=>i!==heroId&&(story.status[i]?.saved||0)<at)
}
function createWorld(story,id,prior,resume,entry=null){
  ensureLayout(story.map)
  useMap(story.map)
  const roster=story.roster||ROSTER
  const heroes=roster.map((desc,i)=>{
    if(!prior[i]?.length&&i!==id)return null
    const p=spawnPoint(story,i)
    return unit(i,desc.kind,p.x,p.y,null,story.carryOver?.[i],desc)
  })
  const enemies=story.map.jobs.map((job,n)=>raider(job,n,roster.length))
  const chests=(story.map.chests||[]).map(c=>({...c,opened:0}))
  const requiredTotal=enemies.filter(e=>!e.optional).length
  for(const h of heroes)if(h&&h.id!==id)h.cut=story.status[h.id]?.cut||false
  const unlocked=roster.map((_,i)=>isUnlocked(story,i))
  const w={mode:story.mode||'campaign',sandboxLevel:story.sandboxLevel||0,roster:story.roster||null,namesEn:story.namesEn||null,
    chapter:story.chapter||'classic',map:story.map,names:story.names,
    allowed:story.allowed||null,fallenBefore:story.fallenBefore||null,
    unlockRules:chapterRules(story),carryOver:story.carryOver||null,
    pool:unlocked.filter(Boolean).length,unlocked,
    deaths:story.deaths??Math.max(0,(story.pool||3)-3),peakKills:story.peakKills||0,peakTicks:story.peakTicks||0,
    previous:story.status,pending:false,tick:0,layer:story.layer+1,prior,id,heroes,enemies,chests,actors:[...heroes,...enemies],
    player:heroes[id],kills:0,requiredKills:0,requiredTotal,events:[],shots:[],readers:roster.map((_,i)=>track(prior[i])),tracks:roster.map(()=>track()),ledger:enemies.map(journal),
    resume,finished:false,won:false,suspended:false,hadFuture:false,keepAfterDeath:false}
  // Imported fights keep their original healing and armor rules through the exact
  // resume point. Playing from zero immediately adopts the new rules.
  w.legacyTicks=Math.min(story.legacyTicks||0,w.resume)
  w.legacyDollTicks=Math.min(story.legacyDollTicks||0,w.resume)
  w.legacyArmorTicks=Math.min(story.legacyArmorTicks||0,w.resume)
  initCamps(w,entry)
  return w
}
// Rebuild old lists once per saved timeline, including 141 camps whose
// position may already be occupied by someone arriving on that same tick.
const indexed=new WeakSet()
export function indexCamps(story){
  if(indexed.has(story)||!story.kills||story.won)return
  const id=story.tracks.findIndex(t=>t?.length)
  if(id<0)return
  const sim=createWorld(story,id,story.tracks,story.ticks)
  sim.keepAfterDeath=true
  while(!sim.finished&&sim.tick<story.ticks)advance(sim)
  if(story.camps?.at(-1)?.tick===story.ticks&&sim.tick===story.ticks){
    sim.suspended=true
    endCamp(sim)
  }
  story.camps=sim.camps
  indexed.add(story)
}
export function begin(story,id,campTick=0){
  if(!options(story).includes(id))throw Error('Герой недоступен')
  if(campTick)indexCamps(story)
  const entry=campTick&&campOptions(story,id).find(c=>c.tick===campTick)
  if(campTick&&!entry)return null
  const w=createWorld(story,id,story.tracks,entry?.tick||story.tracks[id]?.length||0,entry)
  // Reconstruct the canonical prefix through the frame on which this hero was saved.
  while(w.tick<w.resume&&!w.finished) advance(w)
  if(entry&&(!living(w.player)||w.finished||w.tick!==campTick||
     w.tracks[id].joins?.at(-1)?.tick!==campTick))return null
  w.events=[]
  return w
}
// Pause & commit the controlled hero alive at the current tick (like death without dying).
export function suspend(w){
  if(w.finished||w.tick<=w.resume)return false
  w.suspended=true
  w.finished=true
  w.pending=false
  w.player.frozen=w.tick
  w.player.cut=false
  w.player.attack=null
  w.hadFuture=w.heroes.some(u=>u&&u!==w.player&&living(u)&&(w.prior[u.id]?.length||0)>w.tick)
  for(const u of w.heroes)if(u!==w.player&&living(u)){
    const ended=w.tick===w.prior[u.id].length
    const rescued=ended&&!u.cut&&!!w.previous[u.id]?.dead
    freeze(w,u,!ended||u.cut,rescued)
  }
  return true
}
// Re-simulate the layer from tick 0 without truncating allies when the controlled
// hero dies or pauses at w.tick, letting longer prior branches play out in the changed battle.
export function continueBranch(story,w){
  if(!w.player.dead&&!w.suspended)throw Error('Герой продолжает бой')
  const roster=story.roster||ROSTER
  const prior=roster.map((_,i)=>i===w.id?seal(w.tracks[w.id]):story.tracks[i])
  const previous=roster.map((_,i)=>i===w.id?{...(story.status[i]||{}),build:w.player.build.slice()}:story.status[i])
  const sim=createWorld(story,w.id,prior,w.resume)
  Object.assign(sim,{previous,originalPrevious:story.status,suspended:w.suspended,keepAfterDeath:true})
  const limit=Math.max(w.tick,...prior.map(t=>t?.length||0))+2
  while(!sim.finished&&sim.tick<limit)advance(sim)
  sim.finished=true
  return canon(sim)
}
export const continueAfterDeath=continueBranch
export function closest(u,group,r=Infinity){
  let best=null
  for(const e of group)if(living(e)){
    const d=dist(u,e)
    if(d<r){best=e;r=d}
  }
  return best
}
function move(w,u,dx,dy,rush,limit=Infinity,rate=1) {
  const len=Math.hypot(dx,dy)
  if(len<.001)return
  const hurtSlow=.8+.2*u.hp/u.type.hp, recent=w.tick<u.snareUntil
  const burst=rush&&u.ready>=20&&!u.exhausted&&u.stamina>1&&!recent
  const speed=u.type.speed*(1+.07*bonus(u,'stride'))*rate*hurtSlow*(slowed(w,u)?.62:1)*(.76+.24*u.ready/100)*(burst?1.57:u.exhausted?.82:1)*(recent?.55:1)
  const pace=Math.min(limit,speed/HZ)
  const p=ground(u.x+dx/len*pace,u.y+dy/len*pace*ISO)
  u.x=p.x;u.y=p.y;u.angle=Math.atan2(dy,dx)
  u.sprinting=burst
}
function navigate(w,u,b,rush=false,rate=1,stop=0){
  let dest=b,d=dist(u,b)
  if(d<.01)return
  if(!clearLine(u,b,12,false)){
    const nav=u.nav
    if(!nav||dist(nav,b)>42||w.tick>=nav.retry){
      const path=route(u,{x:b.x,y:b.y})
      u.nav={x:b.x,y:b.y,path,retry:w.tick+(path.length?84:45)}
    }
    const path=u.nav.path
    while(path.length>1&&(dist(u,path[0])<9||clearLine(u,path[1],12,false)))path.shift()
    dest=path[0]||b
    d=dist(u,dest)
  }else u.nav=null
  const keep=dest===b?stop:0
  move(w,u,dest.x-u.x,(dest.y-u.y)/ISO,rush,Math.max(0,d-keep),rate)
}
function finishMove(u){
  u.step=dist(u,{x:u.px,y:u.py})
  u.walk+=u.step
  if(u.step>.01)rest(u,(u.sprinting?30:6)/HZ)
}
function engaged(w,e){
  if(e.state==='fight'&&living(w.heroes[e.foe]))return true
  if(living(w.heroes[e.attack?.id]))return true
  if(w.heroes.some(h=>living(h)&&h.attack?.id===e.id))return true
  // A bow or staff can open the fight before the victim spots the shooter.
  return w.shots.some(s=>s.v===e.id&&living(w.heroes[s.source])||
    s.source===e.id&&living(w.heroes[s.v]))
}
function attacking(w,e,u){
  return e.state==='fight'&&e.foe===u.id||e.attack?.id===u.id||
    w.shots.some(s=>s.source===e.id&&s.v===u.id)
}
function passiveTarget(w,u){
  // Healers stay out of melee unless an enemy is in stick reach or actively attacking them.
  // All other heroes attack in reach or approach an ongoing fight.
  let target=null,best=Infinity
  for(const e of w.enemies)if(living(e)){
    const d=dist(u,e)
    const isHealer=u.profile==='healer'||Boolean(u.gear?.doll)
    const join=isHealer
      ?(d<=u.arm.range||attacking(w,e,u))
      :(d<=u.arm.range||engaged(w,e))
    if(d<best&&visible(u,e)&&join){
      target=e;best=d
    }
  }
  return target
}
function approach(w,u,v,rush,reach){
  // A recording cannot be shoved out of the way. Step past a hero standing
  // between us and the target instead of pushing straight into their back.
  if(clearLine(u,v,12,false)){
    const d=dist(u,v),dx=(v.x-u.x)/d,dy=(v.y-u.y)/ISO/d
    for(const h of w.heroes)if(h!==u&&living(h)){
      const x=h.x-u.x,y=(h.y-u.y)/ISO
      const forward=x*dx+y*dy,side=dx*y-dy*x
      if(forward>0&&forward<Math.min(d,52)&&Math.abs(side)<32){
        const offset=(side>0?-1:1)*1.55
        return move(w,u,dx-offset*dy,dy+offset*dx,rush)
      }
    }
  }
  navigate(w,u,v,rush,1,reach)
}
function control(w,u,c) {
  prime(w,u,c.torture)
  if(locked(w,u)){
    // Keep stepping through a melee wind-up against a retreating target.
    const prey=w.actors[u.attack?.id]
    if(!disabled(w,u)&&u.attack?.arm.mode==='melee'&&living(prey)&&prey.state==='report'&&
       (u.assisting||c.target===prey.id||c.seek||(c.dx||0)*(prey.x-u.x)+(c.dy||0)*(prey.y-u.y)/ISO>0)&&visible(u,prey)&&dist(u,prey)>40){
      navigate(w,u,prey,false,1,40)
    }
    return
  }
  let v=w.actors[c.target]
  if(!living(v)||v.hero||!visible(u,v))v=null
  if(c.seek&&!v)v=closest(u,w.enemies.filter(e=>visible(u,e)))
  if(v&&c.seek&&(c.dx||c.dy)&&dist(u,v)>u.arm.range)v=null
  u.target=v?.id??-1
  // If a corner hides a chased target, finish the approach to its last
  // visible position. Never follow an unseen actor's new coordinates.
  if(v)u.pursuit={x:v.x,y:v.y,id:v.id}
  else if(u.pursuit&&(!living(w.actors[u.pursuit.id])||!c.seek&&c.target!==u.pursuit.id||
    c.dx||c.dy||c.go||dist(u,u.pursuit)<3))u.pursuit=null
  u.assisting=false
  if(!v&&!u.pursuit&&!c.dx&&!c.dy&&(!c.go||dist(u,c.go)<=2)){
    v=passiveTarget(w,u)
    if(!v)return
    u.target=v.id
    u.assisting=true
  }
  if(v){
    const d=dist(u,v)
    if(d<=u.arm.range){
      u.angle=heading(u,v)
      attack(w,u,v)
      return
    }
    // Aim inside melee reach. Stopping at the rim lets a walking target
    // cross it on its own step, before the next attack check.
    const reach=u.arm.ranged?u.arm.range-1:Math.max(37,u.arm.range-21)
    approach(w,u,v,c.sprint||u.assisting||(!u.arm.ranged&&v.arm.ranged),reach)
  }else if(c.dx||c.dy)move(w,u,c.dx||0,c.dy||0,c.sprint)
  else if(c.go&&dist(u,c.go)>2)navigate(w,u,c.go,c.sprint)
  else if(u.pursuit)navigate(w,u,u.pursuit,c.sprint)
  if(u.x!==u.px||u.y!==u.py){
    for(const v of w.actors)if(living(v)&&u!==v)separate(u,v,34,.77)
    Object.assign(u,ground(u.x,u.y))
  }
}
// Prior tapes are immutable. A live body steers around them, never displaces them.
function separate(u,v,space,strength){
  if(Math.abs(v.x-u.x)>=space||Math.abs(v.y-u.y)>=space*ISO)return
  const d=dist(u,v)
  if(d>=space)return
  if(d<.01){u.x+=u.id>v.id?1:-1;return}
  const push=(space-d)*strength/d
  u.x+=(u.x-v.x)*push;u.y+=(u.y-v.y)*push
}
// Only a changed branch may interrupt an idle interval. A selected enemy
// still has priority if it moved out of reach during a recorded attack.
function supportOrder(w,u,s,c){
  // Check a click at the start of the tick, just as live control does.
  // The recorded end position may already be the destination.
  if(w.tick<=w.resume||(w.keepAfterDeath&&u===w.player)||c.dx||c.dy||c.go&&dist(u,c.go)>2)return null
  const v=w.actors[c.target>=0?c.target:c.seek?s.target:-1]
  if(living(v)&&visible(u,v)){
    if(!u.diverted&&dist(u,s)>.01)return null
    const inRange=dist(u,v)<=u.arm.range
    const aggro=u.gear.doll?attacking(w,v,u):engaged(w,v)
    if(!u.diverted&&!inRange&&!aggro)return null
    // When an earlier hit, interruption or death changed, a formerly idle
    // frame can now be a legal attack. Keep explicit orders over auto-targets.
    return c.target>=0?{target:v.id,sprint:c.sprint}:{seek:true,sprint:c.sprint}
  }
  return u.assisting||u.diverted||passiveTarget(w,u)?{}:null
}
function replay(w,u){
  const r=w.readers[u.id],s=nextFrame(r),input=command(r,r.count-1)
  prime(w,u,input.torture)
  // A changed impact may stop an echo or break its wind-up. It cannot jump
  // to catch up or reintroduce a discarded action into the next layer.
  const order=supportOrder(w,u,s,input)
  if(disabled(w,u))u.behind=dist(u,s)>.001
  else if(order){
    control(w,u,order)
    u.behind=dist(u,s)>.001
    u.diverted=u.behind
  }else if(u.diverted&&dist(u,s)>.01){
    // Rejoin a recorded route on foot. Never snap back after a new engagement.
    u.assisting=false;u.target=-1
    if(!locked(w,u))navigate(w,u,s,s.sprint)
    u.behind=u.diverted=dist(u,s)>.01
  }else{
    u.assisting=false;u.diverted=false
    const d=dist(u,s),limit=u.type.speed*(1+.07*bonus(u,'stride'))*1.57/HZ
    if(u.behind&&d>limit+.01){
      const p=ground(u.x+(s.x-u.x)*limit/d,u.y+(s.y-u.y)*limit/d)
      u.x=p.x;u.y=p.y
    }else {u.x=s.x;u.y=s.y;u.behind=false}
    u.target=s.target;u.sprinting=s.sprint
    if(s.start>=0)attack(w,u,w.actors[s.start])
    else if(!d&&s.target>=0&&u.ready===100&&aura(w,u,'lead')){
      // Leadership may fit an extra swing into an existing stationary engagement.
      const v=w.actors[s.target]
      if(living(v)&&dist(u,v)<=u.arm.range&&visible(u,v))attack(w,u,v)
    }
    u.angle=s.angle
  }
  append(w.tracks[u.id],u,input)
}
function enemy(w,u){
  if(locked(w,u))return
  if(u.arm.mode==='heal'){
    const ally=patient(w,u)
    if(ally){u.target=ally.id;attack(w,u,ally)}
    else patrol(w,u,navigate)
    return
  }
  const v=u.state==='report'?null:scan(w,u)
  if(!v||u.state==='report'){
    patrol(w,u,navigate)
    return
  }
  u.target=v.id
  const d=dist(u,v)
  if(d<=u.arm.range){
    u.angle=heading(u,v)
    attack(w,u,v)
    return
  }
  const chase=!u.arm.ranged&&d>u.arm.range+20&&(v.arm.ranged||v.step>1||d<175)
  const dx=v.x-u.x,dy=(v.y-u.y)/ISO
  let side=0
  // Step around a friendly blocker instead of remaining stacked behind it.
  if(d<205&&!u.arm.ranged)for(const other of w.enemies){
    if(other===u||!living(other))continue
    const x=other.x-u.x,y=(other.y-u.y)/ISO
    const forward=(x*dx+y*dy)/d,offset=(dx*y-dy*x)/d
    if(forward>4&&forward<51&&Math.abs(offset)<33){
      side=(offset>0?-1:1)*(1.35-Math.abs(offset)/32)
      break
    }
  }
  if(!clearLine(u,v,12,false)&&d>u.arm.range+8)navigate(w,u,v,chase,1,u.arm.range-2)
  else move(w,u,dx-side*dy,dy+side*dx,chase,d-u.arm.range+2)
  for(const other of w.enemies){
    if(other!==u&&living(other))separate(u,other,44,.47)
  }
  for(const h of w.heroes)if(living(h))separate(u,h,39,.85)
  const p=ground(u.x,u.y)
  u.x=p.x;u.y=p.y
}


function freeze(w,u,cut,rescued=false){
  u.frozen=w.tick
  u.cut=cut
  u.rescued=rescued
  u.attack=null
  emit(w,'saved',u,{cut,rescued})
}
function openChests(w,forceCrypt=false){
  if(!w.chests?.length)return
  for(const c of w.chests){
    if(c.opened)continue
    let opener=null
    if(forceCrypt&&c.id==='crypt_relic'){
      opener=w.heroes.find(h=>h&&!h.dead&&h.frozen!==-1)
    }else{
      for(const h of w.heroes){
        if(!living(h)||dist(h,c)>96)continue
        if(w.enemies.some(e=>living(e)&&dist(e,c)<=210))continue
        opener=h;break
      }
    }
    if(!opener)continue
    c.opened=w.tick
    c.opener=opener.id
    const upgraded=[]
    if(c.label==='sandbox_special'){
      const items=grantSandboxChest(w,opener,c)
      if(items.length)upgraded.push(opener.id)
    }else{
      const candidates=w.heroes
        .filter(h=>h&&!h.dead&&h.frozen!==-1&&(forceCrypt||!h.frozen))
        .sort((a,b)=>(a===opener?-1:b===opener?1:dist(a,c)-dist(b,c)))
      for(const h of candidates){
        if(upgraded.length>=2)break
        const wasFrozen=h.frozen
        if(forceCrypt)h.frozen=0
        const ok=grantRelic(w,h)
        h.frozen=wasFrozen
        if(ok)upgraded.push(h.id)
      }
    }
    w.events.push({kind:'chest',who:opener.id,x:c.x,y:c.y,id:c.id,upgraded})
  }
}
export function advance(w,input={}){
  if(w.finished||w.pending)return
  ensureLayout(w.map)
  useMap(w.map)
  w.tick++
  w.events.length=0
  // Reproduce old no-damage swings only while rebuilding an imported saved prefix.
  if(w.legacyDollTicks&&w.tick===1){
    for(const h of w.heroes)if(h?.gear.doll)h.gear.ranged=h.gear.doll
  }
  for(const u of w.actors)if(u&&!u.dead&&!u.frozen){
    prepare(w,u)
  }
  for(const u of w.heroes)if(living(u)){
    if(w.tick<=w.prior[u.id]?.length)replay(w,u)
    else if(u===w.player&&!w.keepAfterDeath){
      control(w,u,input)
      append(w.tracks[u.id],u,input)
    }
    finishMove(u)
    if(living(u))resolve(w,u)
    if(u.gear.doll&&living(u))mend(w,u)
  }
  updateShots(w)
  for(const u of w.enemies)if(living(u)){
    enemy(w,u)
    finishMove(u)
    resolve(w,u)
  }
  collect(w)
  openChests(w,false)
  w.won=w.enemies.every(e=>e.optional||e.dead)
  if(w.won){
    if(w.mode==='sandbox')w.sweep=sweepSandbox(w)
    else openChests(w,true)
  }
  // Reserve the positions of recorded arrivals before scouting the next
  // hero's spot. The same patrol preview now covers every party member.
  if(w.arrivals.length&&!w.won)updateArrivals(w)
  observeCamps(w)
  if(w.keepAfterDeath){
    for(const u of w.heroes)if(living(u)){
      const ended=w.tick===w.prior[u.id]?.length
      if(ended){
        const rescued=!u.cut&&!!(w.originalPrevious||w.previous)[u.id]?.dead
        freeze(w,u,u.cut,rescued)
      }
    }
    w.finished=w.won||!w.heroes.some(h=>living(h))
    progress(w)
    w.pending=false
  }else{
    w.finished=w.won||!!w.player.dead
    progress(w)
    // Finish the whole tick (including projectiles and simultaneous deaths).
    // Death of the controlled hero cuts EVERY still-running tape at this instant.
    // Earlier deaths and already frozen allies keep their own endpoints.
    if(w.player.dead){
      w.hadFuture=w.heroes.some(u=>u&&u!==w.player&&living(u)&&(w.prior[u.id]?.length||0)>w.tick)
    }
    for(const u of w.heroes)if(u!==w.player&&living(u)){
      const ended=w.tick===w.prior[u.id].length
      if(ended||w.player.dead){
        const rescued=ended&&!u.cut&&!!w.previous[u.id]?.dead
        freeze(w,u,!ended||u.cut,rescued)
      }
    }
  }
  for(const u of w.enemies)if(u.arrived&&(!u.dead||u.dead===w.tick)){
    logEnemy(w.ledger[u.index],u)
  }
  if(w.legacyDollTicks&&(w.tick===w.legacyDollTicks||w.finished)){
    for(const h of w.heroes)if(h?.gear.doll){
      h.gear.ranged=null
      if(h.attack?.arm.mode==='heal')h.attack=null
      h.arm=selectArm(h)
    }
  }
}
export function canon(w) {
  if(!w.finished)throw Error('Бой продолжается')
  endCamp(w)
  const prevStatus=w.originalPrevious||w.previous
  // Replaying a recorded casualty never counts the same death twice.
  const losses=w.heroes.filter(h=>h?.dead&&!prevStatus[h.id]?.dead).length
  const deaths=(w.deaths||0)+losses
  const peakKills=Math.max(w.peakKills||0,w.kills)
  const peakTicks=Math.max(w.peakTicks||0,w.tick)
  const count=w.heroes.length
  const prevUnlocked=Array.isArray(w.unlocked)?w.unlocked.slice():Array.from({length:count},(_,i)=>i<(w.pool||3))
  const unlocked=evaluateUnlocks(prevUnlocked,{deaths,kills:peakKills,ticks:peakTicks},w.unlockRules||UNLOCKS,w.allowed,w.fallenBefore,count)
  const pool=unlocked.filter(Boolean).length
  const previousPool=prevUnlocked.filter(Boolean).length
  return {
    ...(w.mode==='sandbox'?{mode:'sandbox',sandboxLevel:w.sandboxLevel,roster:w.roster,namesEn:w.namesEn}:{}),
    chapter:w.chapter||'classic',map:w.map,names:w.names,
    ...(w.allowed?{allowed:w.allowed}:{}),
    ...(w.fallenBefore?{fallenBefore:w.fallenBefore}:{}),
    ...(w.unlockRules?{unlockRules:w.unlockRules}:{}),
    ...(w.carryOver?{carryOver:w.carryOver}:{}),
    ...(w.legacyTicks?{legacyTicks:w.legacyTicks}:{}),
    ...(w.legacyDollTicks?{legacyDollTicks:w.legacyDollTicks}:{}),
    ...(w.legacyArmorTicks?{legacyArmorTicks:Math.min(w.tick,w.legacyArmorTicks)}:{}),
    camps:w.camps,...(w.sweep?{sweep:w.sweep}:{}),
    previousPool,pool,previousUnlocked:prevUnlocked,unlocked,deaths,peakKills,peakTicks,
    layer:w.layer,tracks:w.tracks.map(seal),ticks:w.tick,won:w.won,kills:w.kills,
    requiredKills:w.requiredKills,requiredTotal:w.requiredTotal,
    chestsOpened:(w.chests||[]).filter(c=>c.opened).map(c=>c.id),
    status:w.heroes.map(u=>u&&u.frozen!==-1?{build:u.build,skills:{...u.skills},gear:{...u.gear},bag:(u.bag||[]).slice(),level:u.level,xp:u.xp,dead:u.dead,saved:u.frozen,cut:!!u.frozen&&u.cut,hp:u.hp}:null)}
}
export function pose(u,t){
  if(u.dead)return 22+Math.min(3,Math.floor((t-u.dead)/3))
  if(u.frozen)return 0
  if(t<u.stunUntil)return 28
  if(u.attack){
    const f=Math.floor((t-u.attack.at)*5/u.attack.arm.wind)
    if(f<=6||!u.step)return 12+clamp(f,0,9)
  }
  if(u.state==='wander'&&!u.step&&t<u.until){
    const d=Math.floor(t/5)%8
    return 26+(d<4?d:7-d)
  }
  if(u.step>.01)return 2+Math.floor((u.walk-u.step*(1-t%1))/8.6)%10
  return Math.floor(t/19+u.id)%2
}
export function clock(t) {
  const sec=Math.floor(t/HZ)
  return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')
}

