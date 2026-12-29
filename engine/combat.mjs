import {clamp,dist,clearLine,ISO} from './land.mjs'
import {weapons,selectArm,protection,drops,shields,REACH} from './gear.mjs'
import {bonus,aura,award,healRadius,cooldown,BLOCK_CAP,CRIT_CAP,AURA,wallBonus,parryBonus,wardBonus,shockChance,leadBonus,prayerBonus,feastRatio} from './heroes.mjs'
import {witness} from './company.mjs'
export const HZ=30
export const heading=(a,b)=>Math.atan2((b.y-a.y)/ISO,b.x-a.x)
export const living=u=>!!u&&u.arrived&&!u.dead&&!u.frozen
export function emit(w,kind,u,data={}){w.events.push({kind,who:u.id,x:u.x,y:u.y,...data})}
export function rest(u,cost=0){
  u.stamina=clamp(u.stamina-cost,0,47+53*u.hp/u.type.hp)
  if(u.stamina<1)u.exhausted=true
  if(u.stamina>25)u.exhausted=false
}
// Independent per-actor rolls: another hero's unrelated fight cannot reroll a shield.
export function roll(seed,id,ordinal,salt){
  let a=seed^Math.imul(id+9,0x9e3779b1)^Math.imul(ordinal+1,0x85ebca77)^salt
  a=Math.imul(a^a>>>16,0x7feb352d)
  a=Math.imul(a^a>>>15,0x846ca68b)
  return ((a^a>>>16)>>>0)/4294967296
}
function bufferAura(w,u){
  if(!w)return {armor:0,haste:0}
  const list=u.hero?w.heroes:w.enemies
  let armor=0,haste=0
  for(const h of list)if(h&&!h.dead&&!h.frozen&&(h.arm?.auraArmor||h.arm?.auraHaste)&&dist(h,u)<=AURA){
    if(h.arm.auraArmor>armor)armor=h.arm.auraArmor
    if(h!==u&&h.arm.auraHaste>haste)haste=h.arm.auraHaste
  }
  return {armor,haste}
}
export function blockChance(u,origin,arm,w){
  const shield=u.arm?.shield||shields[u.gear.shield]
  if(!shield||Math.cos(heading(u,origin)-u.angle)<=0)return 0
  const slot=arm.magic?'magic':arm.ranged?'shot':'melee'
  const base=shield[slot]
  if(!base)return 0
  const wallRank=w?aura(w,u,'wall'):(u.skills?.wall||0)
  const pen=u.arm?.defPenalty||0
  return Math.max(0,Math.min(BLOCK_CAP[slot],base+wallBonus(wallRank)-pen))
}
export const disabled=(w,u)=>w.tick<u.stunUntil||w.tick<u.pauseUntil
export const locked=(w,u)=>disabled(w,u)||u.attack&&w.tick-u.attack.at<=u.attack.arm.wind
export const slowed=(w,u)=>u.slowUntil>w.tick
export function prepare(w,u){
  u.px=u.x;u.py=u.y;u.step=0;u.started=-1;u.sprinting=false
  const gun=weapons[u.gear.ranged]
  const closeDist=gun?.cat==='thrown'?46:REACH
  u.close=gun?.mode==='shot'&&(u.hero?w.enemies:w.heroes).some(v=>
    living(v)&&dist(u,v)<=closeDist&&clearLine(u,v))
  if(u.attack&&(w.tick-u.attack.at>=u.attack.arm.wind*2||
     u.close&&u.attack.arm.mode==='shot'))u.attack=null
  u.arm=u.attack?.arm||selectArm(u,u.close?0:Infinity)
  if(disabled(w,u))return
  const buf=bufferAura(w,u)
  const tempo=Math.max(.52,1+.12*bonus(u,'speed')+leadBonus(aura(w,u,'lead'))+buf.haste+(u.armorStats?.hasteMod||0))
  u.ready=Math.min(100,u.ready+100*tempo*(slowed(w,u)?.56:1)/u.period)
  if(u.ready>99.999999)u.ready=100
  u.lost=Math.min(u.lost,100-u.ready)
  rest(u,u.attack||w.tick-u.hitAt<9?0:-(u.hero?16:14)/HZ)
}
export function attack(w,u,v){
  if(!living(v)||locked(w,u)||u.ready<100)return
  const arm=selectArm(u,u.close?0:dist(u,v))
  if(arm.mode==='heal'&&v.hero)return
  const tired=u.exhausted||u.stamina<arm.cost
  u.arm=arm;u.angle=heading(u,v);u.started=v.id
  u.attack={id:v.id,at:w.tick,weak:tired,arm,ordinal:++u.swings}
  u.period=arm.cycle+(tired?6:0)
  u.ready=0;u.lost=0
  rest(u,arm.cost)
  emit(w,'wind',u,{to:v.id,arm})
}
export function heal(w,u,v,amount=7){
  if(!living(v)||v.hero!==u.hero||(v===u&&!u.gear.doll))return
  const before=v.hp
  v.hp=Math.min(v.type.hp,v.hp+amount)
  v.stunUntil=v.pauseUntil=v.snareUntil=v.slowUntil=0
  v.ready=Math.min(100,v.ready+v.lost);v.lost=0
  emit(w,'heal',v,{from:u.id,amount:v.hp-before})
}
// The effigy works independently of the stick and movement. A stun takes priority.
export function mend(w,u){
  if(!living(u)||w.tick<u.mendAt||disabled(w,u))return
  const area=u.skills.grove||0
  const targets=w.heroes.filter(v=>living(v)&&(v.hp<v.type.hp||disabled(w,v)||slowed(w,v))&&
    (v===u?!w.legacyTicks||w.tick>w.legacyTicks:dist(u,v)<=healRadius(area)&&clearLine(u,v)))
  if(!targets.length)return
  if(!area)targets.sort((a,b)=>Number(disabled(w,b))-Number(disabled(w,a))||a.hp/a.type.hp-b.hp/b.type.hp)
  const dollArm=weapons[u.gear.doll]||weapons.doll
  const baseHeal=dollArm.healPower||6
  const spellBonus=1+(u.armorStats?.spellMod||0)
  const amount=Math.round(baseHeal*(1+.22*bonus(u,'remedy'))*spellBonus*(area?.7:1))
  for(const v of targets){
    heal(w,u,v,amount)
    if(!area)break
  }
  const castSlow=u.armorStats?.hasteMod<0?1-u.armorStats.hasteMod:1
  u.mendAt=w.tick+Math.round((dollArm.cycle||weapons.doll.cycle)*castSlow)
}
export function patient(w,u){
  let best=null,score=0
  for(const v of w.enemies){
    if(!living(v)||v===u||dist(u,v)>u.arm.range||!clearLine(u,v))continue
    const value=(disabled(w,v)?2:0)+(1-v.hp/v.type.hp)+v.lost/200
    if(value>score){best=v;score=value}
  }
  return best
}
export function impact(w,source,v,arm,raw,ordinal,origin=source,cleavePass=false){
  if(!living(v))return
  const angle=heading(origin,v)
  const parry=!arm.ranged&&roll(w.map.seed,source.id,ordinal,8073)<Math.max(0,parryBonus(v.skills?.fence||0)-(v.arm?.defPenalty||0))
  if(parry||roll(w.map.seed,source.id,ordinal,7381)<blockChance(v,origin,arm,w)){
    emit(w,'block',v,{from:source.id,angle,shield:!parry,parry})
    if(!v.hero)witness(w,v,source)
    return
  }
  if(arm.mode==='curse'){
    v.slowUntil=w.tick+71
    emit(w,'curse',v,{from:source.id,angle})
    return
  }
  const critRate=Math.min(CRIT_CAP,arm.crit+(arm.mode==='shot'?.08*bonus(source,'critical'):0)+(source.armorStats?.critMod||0))
  const crit=roll(w.map.seed,source.id,ordinal,28519)<critRate
  const power=arm.magic?.12*bonus(source,'sorcery')+(source.armorStats?.spellMod||0):arm.ranged?0:.12*bonus(source,'power')+.10*bonus(source,'fence')
  const resist=arm.magic?1-wardBonus(v.skills?.ward||0):1
  const pain=source.primed&&(arm.key==='rapier'||source.subclass==='duelist')
  const amount=raw*(crit?1.55:1)*(1+power)*resist*(pain?1.85:1)
  const buf=bufferAura(w,v)
  const rawArmor=protection(v)+prayerBonus(aura(w,v,'prayer'))+buf.armor
  const flatArmor=arm.pierce?Math.round(rawArmor*(1-arm.pierce)):rawArmor
  // Armor can stop weak glancing hits (<= flatArmor) completely only when raw <= flatArmor and < 7,
  // otherwise heavy blows always bleed at least 20% chip damage so flat armor never creates invincibility.
  const dmg=Math.min(v.hp,amount-flatArmor>0?Math.round(amount)-flatArmor:(amount<=flatArmor&&raw<=6?0:Math.max(1,Math.round(amount*.2))))
  if(!dmg){
    emit(w,'block',v,{from:source.id,angle,shield:false})
    if(!v.hero)witness(w,v,source)
    return
  }
  const fraction=dmg/v.hp
  const pressure=fraction*arm.impact
  const shockRank=arm.magic?(source.skills?.shock||0):0
  const stun=pressure>=.58||roll(w.map.seed,source.id,ordinal,13271)<shockChance(shockRank)
  const interrupt=stun||pressure>=.28
  const before=v.ready
  v.ready=Math.max(0,before-pressure*110)
  v.lost+=before-v.ready
  if(pressure>=.025)v.snareUntil=w.tick+Math.min(11,2+Math.round(pressure*20))
  if(interrupt){
    v.attack=null
    v.pauseUntil=w.tick+3
    if(stun){
      const duration=Math.min(18,7+Math.round(pressure*8))*(1+.15*bonus(source,'shock')+.20*bonus(source,'daze')+(arm.stunBonus||0))
      v.stunUntil=Math.max(v.stunUntil,w.tick+Math.round(duration))
    }
  }
  v.hitAngle=angle;v.hitCrit=crit
  v.hitLoss=(v.hitAt===w.tick?v.hitLoss:0)+dmg
  v.hp-=dmg;v.hitAt=w.tick
  rest(v,dmg*.5)
  emit(w,'hit',v,{from:source.id,dmg,crit,angle,arm,stun,interrupt})
  if(pain){
    source.primed=false
    source.coolUntil=w.tick+cooldown(source.skills.pain)
    const cost=Math.min(source.hp,Math.max(1,Math.round(dmg*.2)))
    source.hp-=cost;source.hitAt=w.tick;source.hitLoss=cost;source.hitCrit=false
    emit(w,'hit',source,{from:source.id,dmg:cost,crit:false,angle:angle+Math.PI,arm})
    if(!source.hp){source.dead=w.tick;emit(w,'death',source)}
  }
  if(!v.hp){
    v.dead=w.tick;v.nav=v.pursuit=null;v.killer=source.id
    if(!v.hero){
      w.kills++
      if(!v.optional)w.requiredKills++
      v.loot=drops(v,w.map.seed,w.tick)
      for(const h of w.heroes)if(living(h)&&(h.profile==='lady'||h.skills?.feast)&&(h===source||dist(h,v)<=185)){
        const before=h.hp
        h.hp=Math.min(h.type.hp,h.hp+Math.round(h.type.hp*feastRatio(h.skills.feast||0)))
        if(!v.loot?.bagDrops?.length)v.consumed=true
        emit(w,'heal',h,{from:v.id,amount:h.hp-before,feast:true})
      }
      award(w,v)
    }
    emit(w,'death',v)
  }else if(!v.hero)witness(w,v,source,true)
  // Two-handed melee cleave: splashes onto 1 nearest adjacent opponent within 74px!
  if(arm.cleave&&!cleavePass&&!arm.ranged){
    const foes=source.hero?w.enemies:w.heroes
    let extra=null,bestD=74
    for(const other of foes)if(other!==v&&living(other)){
      const d=dist(v,other)
      if(d<bestD){bestD=d;extra=other}
    }
    if(extra)impact(w,source,extra,arm,raw*arm.cleave,ordinal+31,origin,true)
  }
}
export function resolve(w,u){
  const a=u.attack
  if(!a||w.tick-a.at!==a.arm.wind||disabled(w,u))return
  const v=w.actors[a.id],arm=a.arm
  emit(w,'swing',u,{angle:u.angle,to:a.id,arm})
  if(!living(v)||!clearLine(u,v)||dist(u,v)>arm.range+(arm.ranged?43:16))return
  if(arm.mode==='heal'){heal(w,u,v,Math.round(7*(1+.22*bonus(u,'remedy'))));return}
  if(arm.mode==='shot'&&dist(u,v)<=(arm.cat==='thrown'?46:REACH))return
  const secondary=arm.mode==='melee'&&u.gear.ranged
  const damage=arm.damage*(u.dmgScale||1)*(a.weak?.72:1)*(secondary?.68:1)
  if(arm.ranged){
    const duration=Math.max(3,Math.round(dist(u,v)*HZ/(arm.magic?650:880)))
    w.shots.push({source:u.id,v:v.id,x:u.x,y:u.y,damage,arm,ordinal:a.ordinal,at:w.tick,end:w.tick+duration})
  }else impact(w,u,v,arm,damage,a.ordinal)
}
export function updateShots(w){
  for(let i=w.shots.length-1;i>=0;i--){
    const s=w.shots[i]
    if(w.tick<s.end)continue
    w.shots.splice(i,1)
    impact(w,w.actors[s.source],w.actors[s.v],s.arm,s.damage,s.ordinal,s)
  }
}
