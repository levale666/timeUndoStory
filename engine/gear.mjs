import {bonus} from './heroes.mjs'
import {dist,clearLine} from './land.mjs'

// Damage, reach, normal period, wind-up (both in ticks), stamina, impact, critical chance.
export const weapons=Object.fromEntries([
 ['stick','Палка',10,52,14,5,6,.6,.04],
 ['club','Дубина',21,64,13,5,8,1,.08],
 ['spikes','Шипованная дубина',26,66,14,5,9,1.25,.11],
 ['sword','Короткий гоблинский меч',30,70,12,4,8,1.05,.15],
 ['spear','Копьё стражника',30,96,12,4,8,1.58,.15],
 ['rapier','Шпага',32,74,8,3,6,.28,.14],
 ['longbow','Тисовый лук',24,485,10,4,7,.91,.16,'shot'],
 ['doll','Плетёная кукла',0,285,21,5,5,0,0,'heal'],
 ['stone','Камни',6,192,14,5,6,.46,.04,'shot'],
 ['sling','Праща',11,288,10,4,6,.68,.08,'shot'],
 ['bow','Малый гоблинский лук',17,400,10,4,7,.84,.12,'shot'],
 ['charm','Гоблинский талисман',0,368,38,8,9,0,0,'curse'],
 ['wand','Гоблинский посох',14,184,21,6,9,.91,.07,'spell'],
 ['cross','Гоблинский крест',0,285,21,5,5,0,0,'heal'],
 ['staff','Посох деревенского мага',41,184,29,9,16,1.3,.12,'spell']
].map(([key,name,damage,range,cycle,wind,cost,impact,crit,mode='melee'])=>
 [key,{key,name,damage,range,cycle,wind,cost,impact,crit,mode,ranged:mode!=='melee',magic:['curse','spell','heal'].includes(mode)}]))
export const shields={
 kite:{name:'Щит стражника',shot:.9,melee:.4,magic:.2},
 buckler:{name:'Баклер',shot:.5,magic:.1},
 small:{name:'Малый щит',shot:.9,magic:.2},
 medium:{name:'Средний щит',shot:.9,magic:.3}
}
export const titles=Object.fromEntries([...Object.values(weapons).map(x=>[x.key,x.name]),
 ...Object.entries(shields).map(([k,v])=>[k,v.name]),['mail','Кольчуга стражника'],['helmet','Гоблинский шлем'],['leather','Кожаный доспех']])
const ranks={melee:['stick','club','spikes','sword'],ranged:['stone','sling','bow','longbow'],shield:['buckler','small','medium'],helmet:['helmet']}
const slots=['melee','ranged','shield','helmet']
export const REACH=70,LOOT_RANGE=310,PICKUP=85
export const protection=u=>Math.round(2*bonus(u,'armor'))+(u.gear.mail?10:0)+(u.gear.leather?6:0)+(u.gear.helmet?3:0)
export function outfit(key,extras={}){
  if(key==='doll')return outfit('stick',{doll:key,...extras})
  const item=weapons[key]
  return {melee:item.ranged?'stick':key,ranged:item.ranged?key:null,shield:null,helmet:null,leather:false,...extras}
}
export function selectArm(u,d=Infinity){
  const gun=weapons[u.gear.ranged]
  if(!gun||gun.mode==='shot'&&d<=REACH)return weapons[u.gear.melee]
  if(gun.mode==='shot'&&u.skills?.reach)return {...gun,range:gun.range*(1+.10*bonus(u,'reach'))}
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
  return {melee:melee==='stick'?null:melee,ranged:ranged==='bow'?'bow':null,shield,helmet}
}
function accepts(h,slot,value){
  if(!value||!['archer','warrior'].includes(h.profile)||slot==='shield'&&h.profile!=='warrior'||slot==='ranged'&&h.profile!=='archer')return false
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
