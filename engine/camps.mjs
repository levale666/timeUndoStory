import {ISO,dist,ground,clearLine} from './land.mjs'
import {living,HZ} from './combat.mjs'
import {selectArm} from './gear.mjs'

const RECOVERY=HZ,MIN_PREVIEW=3*HZ,PREVIEW=8*HZ,SAMPLE=HZ/2
const CAMP_RADIUS=96
const alarm=new Set(['fight','investigate','search','report'])

export function campOptions(story,id){
  if(story.won||story.status[id]?.dead)return []
  const after=story.tracks[id]?.length||0
  return (story.camps||[]).filter(c=>c.tick>after)
}

// A casualty after the latest camp can still be saved from that camp.
// Mark earlier rescue opportunities without overriding the selected time.
export function rescueCamp(story,id,camps){
  const from=story.tracks[id]?.length||0,to=camps.at(-1)?.tick||0
  const deaths=story.status.map(h=>h?.dead).filter(t=>t>from&&t<=to)
  if(!deaths.length)return null
  const first=Math.min(...deaths)
  return camps.findLast(c=>c.tick<first)?.tick||0
}

// A gap belongs to one tape. Its owner is absent until the END of the
// arrival tick. No synthetic standing frames, auras, XP or offscreen fights.
export function initCamps(w,entry=null){
  w.camps=[]
  w.trail={kills:0,quiet:0,pending:[],leader:-1}
  w.arrivals=[]
  for(const h of w.heroes)if(h){
    const joins=[...(w.prior[h.id]?.joins||[])]
    if(entry&&h===w.player)joins.push({...entry,after:w.prior[h.id]?.length||0})
    if(joins.length){
      if(!joins[0].after)h.frozen=-1
      for(const join of joins)w.arrivals.push({h,join})
    }
  }
  w.arrivals.sort((a,b)=>a.join.tick-b.join.tick||Number(a.h===w.player)-Number(b.h===w.player))
}

function quiet(w){
  return !w.shots.length&&!w.enemies.some(e=>living(e)&&(alarm.has(e.state)||e.attack))&&
    !w.heroes.some(h=>living(h)&&(h.attack||h.hitAt===w.tick))
}

// Reserve space for a longbow with range talents, even if the scout is melee.
// For an endpoint without recorded future, bound patrol travel as well.
function safe(w,p,reach=620,end=false){
  for(const e of w.enemies)if(living(e)){
    const d=dist(p,e)
    const travel=end?(e.duty.speed||(dist(e,e.duty.points[0])>=8?75:0))*PREVIEW/HZ:0
    if(d>Math.max(500,reach,e.arm.range)+35+travel)continue
    if(travel||clearLine(p,e))return false
  }
  return true
}

function site(w,leader,end=false){
  if(!leader||!safe(w,leader,620,end))return null
  // Try the inner circle first, then a wider ring for crowded camps.
  for(const radius of [54,CAMP_RADIUS])for(let i=0;i<16;i++){
    const angle=leader.angle+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/8
    const x=leader.x-radius*Math.cos(angle),y=leader.y-radius*ISO*Math.sin(angle)
    const p=ground(x,y)
    if(dist(p,{x,y})>1||!clearLine(p,leader,12,false)||
       w.heroes.some(h=>(living(h)||h?.frozen===w.tick)&&dist(h,p)<38)||!safe(w,p,620,end))continue
    return {...p,angle:leader.angle,tick:w.tick,kills:w.kills,leader:leader.id}
  }
  return null
}

function remember(w,c){
  if(w.camps.at(-1)?.kills===c.kills)w.camps.pop()
  w.camps.push(c)
}

// Keep only the latest confirmed point per cleared encounter. Rebuild it
// from actual combat on every branch, never reuse a discarded future.
export function observeCamps(w){
  if(!w.kills||w.won)return
  const t=w.trail
  if(t.kills!==w.kills){
    t.kills=w.kills
    t.leader=w.enemies.find(e=>e.dead===w.tick)?.killer
    t.quiet=0
    t.pending=[]
  }
  if(!quiet(w)){
    t.quiet=0
    t.pending=[]
    return
  }
  if(++t.quiet<RECOVERY||w.tick%SAMPLE)return
  t.pending=t.pending.filter(c=>safe(w,c))
  // Most rooms on a continuous run are less than eight seconds apart.
  // Prefer the full lead time, but keep a shorter verified window if needed.
  const first=t.pending[0]
  if(first&&first.tick+MIN_PREVIEW<=w.tick){
    if(w.camps.at(-1)!==first)remember(w,first)
    if(first.tick+PREVIEW<=w.tick)t.pending.shift()
  }
  const leader=living(w.heroes[t.leader])?w.heroes[t.leader]:w.heroes.find(living)
  const c=site(w,leader)
  if(c)t.pending.push(c)
}

export function endCamp(w){
  if(!w.suspended||w.won||w.trail.quiet<3*HZ||!quiet(w))return
  const leader=w.heroes[w.trail.leader]
  const c=site(w,leader?.frozen===w.tick?leader:w.heroes.find(h=>h?.frozen===w.tick),true)
  if(c)remember(w,c)
}

export function updateArrivals(w){
  for(const {h,join} of w.arrivals){
    if(h.dead)continue
    if(join.after===w.tick){
      h.frozen=w.tick
      h.attack=null
    }
    if(join.tick!==w.tick||h.frozen!==(join.after||-1))continue
    // An earlier intervention can invalidate a previously recorded arrival.
    // Leave that hero at the old endpoint instead of spawning into combat.
    const leader=w.heroes[join.leader]
    if(!living(leader)||dist(leader,join)>CAMP_RADIUS+1||w.trail.quiet+1<RECOVERY||
       w.kills<join.kills||!quiet(w)||!safe(w,join,selectArm(h).range))continue
    if(w.heroes.some(other=>living(other)&&dist(other,join)<34))continue
    const {x,y,angle}=join
    Object.assign(h,{x,y,px:x,py:y,angle,frozen:0,step:0,cut:false,attack:null,
      target:-1,behind:false,diverted:false,assisting:false,nav:null,pursuit:null})
    const tape=w.tracks[h.id]
    tape.joins??=[]
    tape.joins.push(join)
    tape.length=w.readers[h.id].length=w.tick
  }
}
