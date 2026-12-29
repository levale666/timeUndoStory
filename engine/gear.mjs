import {bonus} from './heroes.mjs'
import {dist,clearLine} from './land.mjs'

// Damage, reach, normal period, wind-up (both in ticks), stamina, impact, critical chance.
export const weapons=Object.fromEntries([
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

// Visual tile alias for relic/monster items that reuse armory sprites (tinted gold when relic).
export const RELICS=new Set(['runeblade','warbow','relicStaff','tower','crown'])
export function itemTile(key){
  if(key==='runeblade')return 'sword'
  if(key==='warbow')return 'longbow'
  if(key==='relicStaff')return 'staff'
  if(key==='tower')return 'kite'
  if(key==='crown')return 'helmet'
  if(key==='maul')return 'club'
  if(key==='hex')return 'wand'
  if(key==='fangs')return null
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
export const protection=u=>Math.round(2*bonus(u,'armor'))+(u.gear.mail?7:0)+(u.gear.leather?4:0)+(u.gear.helmet==='crown'?4:u.gear.helmet?2:0)
export function outfit(key,extras={}){
  if(key==='doll')return outfit('stick',{doll:key,...extras})
  const item=weapons[key]
  return {melee:item.ranged?'stick':key,ranged:item.ranged?key:null,shield:null,helmet:null,leather:false,...extras}
}
export function selectArm(u,d=Infinity){
  const gun=weapons[u.gear.ranged]
  if(!gun||gun.mode==='shot'&&d<=REACH)return weapons[u.gear.melee]
  if(gun.mode==='shot'&&u.skills?.reach)return {...gun,range:gun.range*(1+.08*bonus(u,'reach'))}
  return gun
}
export function gearLine(u){
  const g=u.gear
  const reserve=u.profile==='archer'?(u.arm.ranged?g.melee:g.ranged):null
  return [g.doll,u.arm.key,reserve,g.shield,g.helmet,g.mail?'mail':null,g.leather?'leather':null].filter(Boolean)
}
const higher=(slot,key,base)=>ranks[slot].indexOf(key)>ranks[slot].indexOf(base)
export function drops(u){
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
// Upgrade one hero's gear from a relic treasure chest. Returns true if an upgrade was granted.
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
export function collect(w){
  // Resolve in roster order, independent of the controlled character.
  // A corpse spends each eligible item once. Neither leather nor magic is transferable.
  for(const u of w.enemies)if(u.loot){
    for(const h of w.heroes){
      if(!h||h.dead||h.frozen||h.kind===2)continue
      const shared=u.dead===w.tick
      if(!(shared&&u.killer===h.id)&&(dist(u,h)>(shared?LOOT_RANGE:PICKUP)||!clearLine(h,u)))continue
      for(const slot of slots)if(accepts(h,slot,u.loot[slot])){
        put(w,h,slot,u.loot[slot])
        u.loot[slot]=null
      }
    }
    if(u.consumed||!slots.some(k=>u.loot[k]))u.loot=null
  }
  for(const warrior of w.heroes)if(warrior?.profile==='warrior'&&!warrior.dead&&!warrior.frozen)
  for(const h of w.heroes)if(h?.profile==='archer'&&!h.dead&&!h.frozen&&dist(warrior,h)<=115&&
    accepts(warrior,'melee',h.gear.melee)&&clearLine(h,warrior)){
    put(w,warrior,'melee',h.gear.melee)
    put(w,h,'melee','stick')
  }
}
