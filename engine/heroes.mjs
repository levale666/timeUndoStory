import {dist,clearLine} from './land.mjs'
import {SUBCLASSES} from './sandbox-data.mjs'

// The roster index is also the stable slot on every recording, including locked slots.
export const ROSTER=[
 [0,1290,3200,'Кузнец','warrior',0,0,'Бранор Керн всю жизнь ковал плуги для соседей. Из сгоревшей кузни он вынес только тяжёлую дубину и клятву не отдавать деревню.',{leather:true}],
 [1,1220,3170,'Охотница','archer',0,1,'Эйра Олден ушла за оленем ещё до рассвета. Вернувшись с холмов, она увидела над крышами чёрный дым и взялась за пращу.'],
 [2,1240,3250,'Маг-путешественник','mage',2,2,'Элдрен Вельран заметил зарево с горного перевала и свернул с тракта к горящей деревне с посохом в руке.'],
 [7,1164,3215,'Знахарка','healer',1,0,'Морвен Хольт пережидала налёт в чаще. Увидев, как односельчане дали отпор гоблинам, она вышла с плетёной куклой.'],
 [8,1300,3290,'Староста','warrior',1,1,'Альдрик Брант — ветеран пограничных войн. Он собрал уцелевших и первым шагнул обратно на пепелище.',{leather:true}],
 [9,1200,3110,'Лучник','archer',1,2,'Кирана Рида изгнали из деревни прошлой зимой. Услышав набат, он всё равно вернулся со своим тисовым луком.'],
 [10,1140,3270,'Стражник','guard',2,0,'Роланд Вальден — дозорный королевских всадников. Его отряд ещё в пути, но сам он уже спустился к деревне.',{mail:true,shield:'kite'}],
 [11,1224,3325,'Дворянка','lady',2,1,'На туфлях Изольды де Вальмор нет ни пылинки. Никто не видал, откуда она пришла — и куда после боя делись мёртвые.']
].map(([kind,x,y,name,profile,art,panel,bio,gear={}])=>({kind,x,y,name,profile,art,panel,bio,gear}))

// Fixed canonical names for every hero in Russian and English.
export const HERO_NAMES={
  ru:['Бранор Керн','Эйра Олден','Элдрен Вельран','Морвен Хольт','Альдрик Брант','Киран Рид','Роланд Вальден','Изольда де Вальмор'],
  en:['Branor Kern','Eira Olden','Eldren Velran','Morwen Holt','Aldrik Brant','Kiran Reed','Roland Walden','Isolde de Valmore']
}
export function namesFor(_seed=0,lang='ru'){
  return (HERO_NAMES[lang==='en'?'en':'ru']||HERO_NAMES.ru).slice()
}

// Static default unlock conditions (also overridden per chapter in campaign.mjs).
export const UNLOCKS=[
  {id:0,type:'start'},
  {id:1,type:'start'},
  {id:2,type:'start'},
  {id:3,type:'deathOrTime',deaths:1,ticks:35*30},
  {id:4,type:'kills',kills:3},
  {id:5,type:'deathOrKillsTime',deaths:2,kills:2,ticks:70*30},
  {id:6,type:'killsAndTime',kills:7,ticks:60*30,pct:35},
  {id:7,type:'killsAndTime',kills:12,ticks:120*30,pct:60}
]
export function chapterRules(story){
  return story?.unlockRules||UNLOCKS
}
export function isAllowed(story,id){
  if(story?.fallenBefore?.[id])return false
  if(Array.isArray(story?.allowed))return Boolean(story.allowed[id])
  return true
}
export function isUnlocked(story,id){
  if(!isAllowed(story,id))return false
  if(Array.isArray(story?.unlocked)){
    if(story.unlocked[id])return true
    const count=story.unlocked.filter(Boolean).length
    if((story.pool||0)>count&&id<story.pool)return true
    return false
  }
  return id<(story?.pool??3)
}
export function unlockedList(story){
  const list=story?.roster||ROSTER
  return list.map((_,i)=>i).filter(i=>isUnlocked(story,i))
}
export function meetsUnlock(rule,{deaths=0,kills=0,ticks=0}){
  if(!rule)return false
  if(rule.type==='locked')return false
  if(rule.type==='start')return true
  if(rule.type==='deathOrTime')return deaths>=rule.deaths||ticks>=rule.ticks
  if(rule.type==='kills')return kills>=rule.kills
  if(rule.type==='deathOrKillsTime')return deaths>=rule.deaths||(ticks>=rule.ticks&&kills>=rule.kills)
  if(rule.type==='killsAndTime')return kills>=rule.kills&&ticks>=rule.ticks
  return false
}
export function evaluateUnlocks(prevUnlocked,stats,rules=UNLOCKS,allowed=null,fallenBefore=null,count=ROSTER.length){
  return Array.from({length:count},(_,i)=>{
    if(fallenBefore?.[i])return false
    if(allowed&&!allowed[i])return false
    return Boolean(prevUnlocked?.[i])||meetsUnlock(rules[i],stats)
  })
}
export function normalizeStory(saved){
  if(!saved)return saved
  const base=Array.isArray(saved.unlocked)
    ?ROSTER.map((_,i)=>Boolean(saved.unlocked[i]))
    :ROSTER.map((_,i)=>i<(saved.pool??3))
  const prevBase=Array.isArray(saved.previousUnlocked)
    ?ROSTER.map((_,i)=>Boolean(saved.previousUnlocked[i]))
    :ROSTER.map((_,i)=>i<(saved.previousPool??saved.pool??3))
  const count=base.filter(Boolean).length
  const prevCount=prevBase.filter(Boolean).length
  return {
    ...saved,
    names:namesFor(saved.map?.seed||0,'ru'),
    unlocked:base,
    previousUnlocked:prevBase,
    pool:Math.max(count,saved.pool||0),
    previousPool:saved.previousPool??prevCount,
    deaths:saved.deaths??Math.max(0,(saved.pool||3)-3),
    peakKills:Math.max(saved.peakKills||0,saved.kills||0),
    peakTicks:Math.max(saved.peakTicks||0,saved.ticks||0)
  }
}

// Sort only the menu. Track, combat and gear ownership always use the original slot.
export function partyOrder(story){
  const time=i=>story.status[i]?.saved||story.status[i]?.dead||story.tracks[i]?.length||0
  const fallen=i=>Number(!!story.status[i]?.dead)
  return unlockedList(story).sort((a,b)=>
    fallen(a)-fallen(b)||time(a)-time(b)||a-b)
}

export const HP_STEP=10, AURA=285, XP_RADIUS=460
export const xpNeeded=level=>Math.max(2,level*2)

// Diminishing returns: rank 1 = 1.00, rank 2 = 1.60, rank 3 = 2.00, rank 4 = 2.29, rank 5 = 2.50, asymptote < 4.
export const curve=n=>n>0?4*n/(n+3):0
export const bonus=(u,key)=>curve(u?.skills?.[key]||0)
export const BLOCK_CAP={shot:.78,melee:.55,magic:.38}
export const PARRY_CAP=.35, WARD_CAP=.45, SHOCK_CAP=.40, CRIT_CAP=.55
export const wallBonus=n=>Math.min(.15,.05*curve(n))
export const parryBonus=n=>Math.min(PARRY_CAP,.07*curve(n))
export const wardBonus=n=>Math.min(WARD_CAP,.10*curve(n))
export const shockChance=n=>Math.min(SHOCK_CAP,.10*curve(n))
export const leadBonus=n=>Math.min(.32,.12*curve(n))
export const prayerBonus=n=>Math.min(4,Math.round(1.5*curve(n)))
export const feastRatio=n=>.06+.03*curve(n)
export const healRadius=n=>n?165+25*curve(n):285
export const cooldown=n=>Math.max(90,Math.round(30*(9-.9*curve(n-1))))

const pct=(v)=>String(Math.round(v*1000)/10).replace('.',',')+'%'
export const paths={
 warrior:[
  ['power','Сила удара',n=>'Урон в ближнем бою +'+pct(.12*curve(n))],
  ['armor','Защита',n=>'Поглощение ещё '+Math.round(2*curve(n))+' ед. за удар'],
  ['lead','Лидерство',n=>'Частота атак союзников рядом +'+pct(leadBonus(n))]],
 archer:[
  ['critical','Меткий выстрел',n=>'Шанс критического выстрела +'+pct(.08*curve(n))],
  ['reach','Дальнобойность',n=>'Дальность выстрела +'+pct(.08*curve(n))+' от базы'],
  ['stride','Лёгкий шаг',n=>'Скорость движения +'+pct(.07*curve(n))]],
 mage:[
  ['sorcery','Разрушение',n=>'Урон заклинаний +'+pct(.12*curve(n))],
  ['shock','Оглушение',n=>'Доп. шанс +'+pct(shockChance(n))+' · длительность +'+pct(.15*curve(n))],
  ['ward','Защита от магии',n=>'Поглощение '+pct(wardBonus(n))+' магического урона']],
 healer:[
  ['remedy','Сила лечения',n=>'Сила лечения +'+pct(.22*curve(n))],
  ['grove','Массовое лечение',n=>'70% каждому союзнику в радиусе '+Math.round(healRadius(n))],
  ['prayer','Молитва древу',n=>'Защита союзников рядом +'+prayerBonus(n)]],
 guard:[
  ['speed','Быстрое копьё',n=>'Частота ударов +'+pct(.12*curve(n))],
  ['daze','Тяжёлый удар',n=>'Длительность оглушения +'+pct(.20*curve(n))],
  ['wall','Строй щитов',n=>'Шанс блока щитом рядом +'+pct(wallBonus(n))]],
 lady:[
  ['feast','Каннибализм',n=>'Восстановление '+pct(feastRatio(n))+' здоровья'],
  ['pain','Истязание',n=>'×1,85 урон · 20% себе · откат '+(cooldown(n)/30).toFixed(1).replace('.',',')+' с'],
  ['fence','Фехтование',n=>'Урон +'+pct(.10*curve(n))+' · парирование +'+pct(parryBonus(n))]]
}
export const SANDBOX_PATHS={
 soldier:[
  ['power','Сила удара',n=>'Урон в ближнем бою +'+pct(.12*curve(n))],
  ['armor','Железная кожа',n=>'Поглощение ещё '+Math.round(2*curve(n))+' ед. за удар'],
  ['lead','Боевой клич',n=>'Частота атак союзников рядом +'+pct(leadBonus(n))]],
 ranger:[
  ['critical','Меткий глаз',n=>'Шанс критического выстрела +'+pct(.08*curve(n))],
  ['reach','Дальнобойность',n=>'Дальность выстрела +'+pct(.08*curve(n))+' от базы'],
  ['stride','Лёгкий шаг',n=>'Скорость движения +'+pct(.07*curve(n))]],
 neophyte:[
  ['sorcery','Разрушение',n=>'Урон заклинаний +'+pct(.12*curve(n))],
  ['shock','Оглушение',n=>'Доп. шанс +'+pct(shockChance(n))+' · длительность +'+pct(.15*curve(n))],
  ['ward','Защита от магии',n=>'Поглощение '+pct(wardBonus(n))+' магического урона']],
 buffer:[
  ['prayer','Молитва древу',n=>'Защита союзников рядом +'+prayerBonus(n)],
  ['lead','Боевой клич',n=>'Частота атак союзников рядом +'+pct(leadBonus(n))],
  ['ward','Защита от магии',n=>'Поглощение '+pct(wardBonus(n))+' магического урона']]
}
export function skillBranchesFor(u){
  const base=(paths[u.profile]||SANDBOX_PATHS[u.profile]||paths.warrior).slice()
  const sub=u.subclass?SUBCLASSES[u.subclass]:null
  if(sub?.extraSkill){
    const key=sub.extraSkill[0]
    if(!base.some(b=>b[0]===key))base.push([key,sub.extraSkill[2],()=>''])
  }
  return base
}

// Strongest single aura per faction (no infinite stacking).
export function aura(w,u,key){
  const list=u.hero?w.heroes:w.enemies
  let best=0
  for(const h of list)if(h?.skills?.[key]&&!h.dead&&!h.frozen&&(h!==u||key!=='lead')&&dist(h,u)<=AURA){
    best=Math.max(best,h.skills[key])
  }
  return best
}
export function award(w,g){
  const xpGain=(w.map?.meta?.xpMult||1)*(g.boss?2:1)
  for(const h of w.heroes)if(h&&!h.dead&&!h.frozen&&
    (h.id===g.killer||dist(h,g)<=XP_RADIUS)){
    h.xp+=xpGain
    while(h.xp>=xpNeeded(h.level)){
      h.xp=+(h.xp-xpNeeded(h.level)).toFixed(3)
      h.level++
      h.type.hp+=HP_STEP
    }
  }
}
function pick(w,h,branch){
  const list=skillBranchesFor(h)
  const entry=list[branch]||list[0]
  const key=entry[0]
  h.skills[key]=(h.skills[key]||0)+1
  h.build.push({tick:w.tick,branch})
}
// Reapply a choice only after both its original tick and its XP threshold.
// Carried-over levels are already baked into baseLevel/baseSkills.
export function progress(w){
  for(const h of w.heroes)if(h&&!h.frozen&&!h.dead){
    const old=w.previous[h.id]?.build
    const earned=h.level-(h.baseLevel||1)
    while(h.build.length<earned&&old?.[h.build.length]?.tick<=w.tick){
      pick(w,h,old[h.build.length].branch)
    }
  }
  const p=w.player
  const earned=p.level-(p.baseLevel||1)
  w.pending=!w.finished&&!w.keepAfterDeath&&w.tick>=w.resume&&p.build.length<earned
}
export function learn(w,branch){
  const maxBranch=skillBranchesFor(w.player).length-1
  if(!w.pending||!Number.isInteger(branch)||branch<0||branch>maxBranch)return false
  pick(w,w.player,branch)
  const earned=w.player.level-(w.player.baseLevel||1)
  w.pending=w.player.build.length<earned
  return true
}
export function prime(w,u,request){
  if(request&&u.skills.pain&&w.tick>=u.coolUntil)u.primed=true
}
