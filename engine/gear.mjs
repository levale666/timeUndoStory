import {bonus} from './heroes.mjs'
import {dist,clearLine} from './land.mjs'
import {SANDBOX_WEAPONS,ARMOR_SLOTS,ARMOR_WEIGHTS,WEAPON_CATS,parseSandboxWeapon,makeWeaponItem,makeArmorItem} from './sandbox-data.mjs'

// Damage, reach, normal period, wind-up (both in ticks), stamina, impact, critical chance.
const BASE_WEAPONS=Object.fromEntries([
 ['stick','Палка',10,52,14,5,6,.6,.04],
 ['club','Дубина',18,64,14,5,8,.95,.08],
 ['spikes','Шипованная дубина',22,66,15,5,9,1.15,.10],
 ['sword','Короткий гоблинский меч',26,70,13,4,8,1.00,.14],
 ['runeblade','Рунный клинок',31,74,11,4,8,1.18,.18],
 ['spear','Копьё стражника',24,96,14,4,8,1.32,.12],
 ['rapier','Шпага',23,74,10,3,6,.28,.14],
 ['longbow','Тисовый лук',20,420,13,4,7,.84,.14,'shot'],
 ['warbow','Боевой лук склепа',24,455,11,4,7,.92,.17,'shot'],
 ['doll','Плетёная кукла',0,285,34,5,5,0,0,'heal'],
 ['stone','Камни',6,192,14,5,6,.46,.04,'shot'],
 ['sling','Праща',11,288,12,4,6,.64,.08,'shot'],
 ['bow','Малый гоблинский лук',16,385,12,4,7,.80,.11,'shot'],
 ['charm','Гоблинский талисман',0,368,38,8,9,0,0,'curse'],
 ['wand','Гоблинский посох',15,196,21,6,9,.90,.08,'spell'],
 ['hex','Жезл склепа',23,245,22,6,10,1.05,.12,'spell'],
 ['cross','Гоблинский крест',0,285,24,5,5,0,0,'heal'],
 ['staff','Посох деревенского мага',31,184,30,9,16,1.12,.10,'spell'],
 ['relicStaff','Рунный посох',37,212,27,8,15,1.24,.14,'spell'],
 ['fangs','Клыки',16,54,10,3,5,.72,.12],
 ['maul','Дубина тролля',36,84,24,9,14,1.65,.10]
].map(([key,name,damage,range,cycle,wind,cost,impact,crit,mode='melee'])=>
 [key,{key,name,damage,range,cycle,wind,cost,impact,crit,mode,ranged:mode!=='melee',magic:['curse','spell','heal'].includes(mode)}]))

export const weapons={...BASE_WEAPONS,...SANDBOX_WEAPONS}

export const shields={
 kite:{name:'Щит стражника',shot:.65,melee:.30,magic:.15},
 buckler:{name:'Баклер',shot:.35,melee:.10,magic:.05},
 small:{name:'Малый щит',shot:.55,melee:.18,magic:.10},
 medium:{name:'Средний щит',shot:.65,melee:.25,magic:.15},
 tower:{name:'Башенный щит',shot:.72,melee:.34,magic:.20}
}
export const titles=Object.fromEntries([
  ...Object.values(weapons).map(x=>[x.key,x.name]),
  ...Object.entries(shields).map(([k,v])=>[k,v.name]),
  ['mail','Кольчуга стражника'],['helmet','Гоблинский шлем'],['crown','Рунный венец'],['leather','Кожаный доспех']
])

// Visual tile alias for relic/monster/sandbox items (high-tier sandbox items get gold tint).
export const RELICS=new Set(['runeblade','warbow','relicStaff','tower','crown'])
export function isGoldItem(key){
  if(RELICS.has(key))return true
  const p=parseSandboxWeapon(key)
  return Boolean(p&&p.tier>=6)
}
export function itemTile(key){
  if(!key)return null
  const sb=parseSandboxWeapon(key)
  if(sb){
    return {
      swordShield:'sword',twoHand:'greatsword',spear:'spear',
      bow:'longbow',crossbow:'crossbow',thrown:'axe',
      battleMage:'staff',healer:'doll',buffer:'charm'
    }[sb.cat]||'sword'
  }
  if(key==='runeblade')return 'sword'
  if(key==='warbow')return 'longbow'
  if(key==='relicStaff')return 'staff'
  if(key==='tower')return 'kite'
  if(key==='crown')return 'helmet'
  if(key==='maul')return 'club'
  if(key==='hex')return 'wand'
  if(key==='fangs')return null
  if(key==='chest')return 'mail'
  return key
}

const ranks={
  melee:['stick','club','spikes','sword','runeblade'],
  ranged:['stone','sling','bow','longbow','warbow'],
  shield:['buckler','small','medium','tower'],
  helmet:['helmet','crown']
}
const slots=['melee','ranged','shield','helmet']
export const REACH=70,LOOT_RANGE=310,PICKUP=85

export function protection(u){
  if(u.armorStats)return Math.round(2*bonus(u,'armor'))+u.armorStats.armor
  if(u.armorPieces){
    let sum=0
    for(const slot of ARMOR_SLOTS)if(u.armorPieces[slot])sum+=u.armorPieces[slot].armor||0
    return Math.round(2*bonus(u,'armor'))+Math.round(sum*.75)
  }
  return Math.round(2*bonus(u,'armor'))+(u.gear.mail?7:0)+(u.gear.leather?4:0)+(u.gear.helmet==='crown'?4:u.gear.helmet?2:0)
}
export function outfit(key,extras={}){
  if(key==='doll'||key.startsWith('sb_healer_'))return outfit('stick',{doll:key,...extras})
  const item=weapons[key]||weapons.stick
  return {melee:item.ranged?'stick':key,ranged:item.ranged?key:null,shield:null,helmet:null,leather:false,...extras}
}
export function selectArm(u,d=Infinity){
  const gun=weapons[u.gear.ranged]
  // Thrown weapons & crossbows can still fire at medium-short distance; bows switch to melee only when crowded.
  const closeThreshold=gun?.cat==='thrown'?46:REACH
  if(!gun||gun.mode==='shot'&&d<=closeThreshold)return weapons[u.gear.melee]||weapons.stick
  if(gun.mode==='shot'&&u.skills?.reach)return {...gun,range:gun.range*(1+.08*bonus(u,'reach'))}
  return gun
}
export function gearLine(u){
  const g=u.gear
  const reserve=u.profile==='archer'||u.profile==='ranger'?(u.arm.ranged?g.melee:g.ranged):null
  const weight=u.armorPieces?.chest?.weight
  const chest=weight==='cloth'?'robe':g.mail||weight==='heavy'?'mail':g.leather?'leather':null
  return [...new Set([g.doll,u.arm.key,reserve,g.shield,g.helmet,chest].filter(Boolean))]
}
const higher=(slot,key,base)=>ranks[slot].indexOf(key)>ranks[slot].indexOf(base)

function dropRoll(seed,a,b,salt){
  let h=(seed^Math.imul(a+1,374761393)^Math.imul(b+1,668265263)^salt)>>>0
  h=Math.imul(h^(h>>>13),1274126177)>>>0
  return ((h^(h>>>16))>>>0)/4294967296
}

export function drops(u,seed=0,tick=0){
  // Sandbox mode humanoid drop: 25% per humanoid (35% on loot maps, 100% on boss) to drop 1 intact
  // worn armor piece (+15% weapon drop, 100% on boss).
  if(u.duty?.armorPieces||u.duty?.humanoid||parseSandboxWeapon(u.gear.melee)||parseSandboxWeapon(u.gear.ranged)){
    const bagDrops=[]
    const chance=u.duty?.armorDropChance??.25
    if(u.duty?.humanoid&&u.duty?.armorPieces){
      const worn=ARMOR_SLOTS.filter(s=>u.duty.armorPieces[s])
      if(worn.length&&(u.boss||dropRoll(seed,u.id,tick,0x4a1f)<chance)){
        const pick=worn[Math.floor(dropRoll(seed,u.id,tick,0x91e3)*worn.length)]
        bagDrops.push({...u.duty.armorPieces[pick],id:`drop_${u.id}_${pick}_${tick}`})
      }
    }
    const wKey=u.gear.ranged||u.gear.melee
    const parsed=parseSandboxWeapon(wKey)
    if(parsed&&dropRoll(seed,u.id,tick,0x7c29)<(u.boss?1:.15)){
      const w=makeWeaponItem(parsed.cat,parsed.tier)
      w.id=`drop_w_${u.id}_${tick}`
      bagDrops.push(w)
    }
    if(bagDrops.length)return {melee:null,ranged:null,shield:null,helmet:null,bagDrops}
    return null
  }
  const {melee,ranged,shield,helmet}=u.gear
  return {
    melee:['stick','fangs','maul'].includes(melee)?null:melee,
    ranged:ranged==='bow'?'bow':null,
    shield,helmet
  }
}
function accepts(h,slot,value){
  if(!value)return false
  if(value==='crown')return h.gear.helmet!=='crown'
  if(!['archer','warrior'].includes(h.profile)||slot==='shield'&&h.profile!=='warrior'||slot==='ranged'&&h.profile!=='archer')return false
  return higher(slot,value,h.gear[slot])
}
export function upgrade(u,h){
  if(!h||!h.hero)return null
  if(u.dead&&u.loot?.bagDrops?.length){
    const first=u.loot.bagDrops[0]
    return first.kind==='weapon'?first.key:first.slot
  }
  const source=u.dead?u.loot:u.gear
  if(!source)return null
  for(const slot of slots)if(accepts(h,slot,source[slot]))return source[slot]
  return null
}
function put(w,h,slot,key){
  h.gear[slot]=key
  if(!h.attack)h.arm=selectArm(h,h.close?0:Infinity)
  w.events.push({kind:'loot',who:h.id,x:h.x,y:h.y,key})
}
// Upgrade one hero's gear from a Story Campaign relic chest.
export function grantRelic(w,h){
  if(!h||h.dead||h.frozen)return false
  if(h.profile==='warrior'){
    if(h.gear.melee!=='runeblade'){put(w,h,'melee','runeblade');return true}
    if(h.gear.shield!=='tower'){put(w,h,'shield','tower');return true}
  }else if(h.profile==='archer'){
    if(h.gear.ranged!=='warbow'){put(w,h,'ranged','warbow');return true}
  }else if(h.profile==='mage'){
    if(h.gear.ranged!=='relicStaff'){put(w,h,'ranged','relicStaff');return true}
  }else if(h.profile==='guard'){
    if(h.gear.shield!=='tower'){put(w,h,'shield','tower');return true}
  }
  if(h.gear.helmet!=='crown'){put(w,h,'helmet','crown');return true}
  if(!h.gear.leather&&!h.gear.mail){h.gear.leather=true;w.events.push({kind:'loot',who:h.id,x:h.x,y:h.y,key:'leather'});return true}
  return false
}
function chestItems(w,chest,opener){
  const seed=(w.map.seed^w.tick^opener*97)>>>0
  const tier=Math.max(1,Math.min(9,chest.tier||2))
  const cat=WEAPON_CATS[seed%WEAPON_CATS.length]
  const slot=ARMOR_SLOTS[(seed>>>4)%ARMOR_SLOTS.length]
  const weight=ARMOR_WEIGHTS[(seed>>>8)%ARMOR_WEIGHTS.length]
  const wp=makeWeaponItem(cat,tier)
  wp.id=`chest_w_${chest.id}_${w.tick}`
  const ar=makeArmorItem(slot,weight,tier)
  ar.id=`chest_a_${chest.id}_${w.tick}`
  return [wp,ar]
}
export function grantSandboxChest(w,h,chest){
  if(!h||h.dead||h.frozen)return []
  const items=chestItems(w,chest,h.id)
  h.bag=h.bag||[]
  h.bag.push(...items)
  w.events.push({kind:'loot',who:h.id,x:h.x,y:h.y,key:items[0].key})
  return items
}
// Keep victory spoils separate from bags, even if the final shot outlived its owner.
export function sweepSandbox(w){
  const items=[]
  for(const u of w.enemies)if(u.dead&&u.loot?.bagDrops?.length){
    items.push(...u.loot.bagDrops)
    u.loot.bagDrops=null
  }
  const dropped=items.length
  for(const [i,c] of w.chests.entries())if(!c.opened&&c.label==='sandbox_special'){
    c.opened=w.tick
    items.push(...chestItems(w,c,i+1))
  }
  return {items,dropped,chests:(items.length-dropped)/2}
}
export function collect(w){
  // Resolve in roster order, independent of the controlled character.
  // During combat, only a nearby hero can pick up dropped equipment.
  for(const u of w.enemies)if(u.loot){
    for(const h of w.heroes){
      if(!h||h.dead||h.frozen)continue
      if(u.loot.bagDrops?.length){
        // Strict physical pickup on the map: hero must be within PICKUP (85) of the corpse!
        if(dist(u,h)<=PICKUP&&clearLine(h,u)){
          h.bag=h.bag||[]
          for(const item of u.loot.bagDrops){
            h.bag.push(item)
            w.events.push({kind:'loot',who:h.id,x:h.x,y:h.y,key:item.kind==='weapon'?item.key:item.slot})
          }
          u.loot.bagDrops=null
          break
        }
        continue
      }
      if(h.kind===2)continue
      const shared=u.dead===w.tick
      if(!(shared&&u.killer===h.id)&&(dist(u,h)>(shared?LOOT_RANGE:PICKUP)||!clearLine(h,u)))continue
      for(const slot of slots)if(accepts(h,slot,u.loot[slot])){
        put(w,h,slot,u.loot[slot])
        u.loot[slot]=null
      }
    }
    if(u.consumed||(!u.loot.bagDrops?.length&&!slots.some(k=>u.loot[k])))u.loot=null
  }
  for(const warrior of w.heroes)if(warrior?.profile==='warrior'&&!warrior.dead&&!warrior.frozen)
  for(const h of w.heroes)if(h?.profile==='archer'&&!h.dead&&!h.frozen&&dist(warrior,h)<=115&&
    accepts(warrior,'melee',h.gear.melee)&&clearLine(h,warrior)){
    put(w,warrior,'melee',h.gear.melee)
    put(w,h,'melee','stick')
  }
}
