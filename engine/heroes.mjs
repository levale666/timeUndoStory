import {dist,clearLine} from './land.mjs'

// The roster index is also the stable slot on every recording, including locked slots.
export const ROSTER=[
 [0,1290,3200,'Кузнец','warrior',0,0,'Всю жизнь ковал плуги для соседей. Из сгоревшей кузни вынес одну дубину.',{leather:true}],
 [1,1220,3170,'Охотница','archer',0,1,'Ушла за оленем до рассвета. На обратном пути увидела над крышами чёрный дым.'],
 [2,1240,3250,'Маг-путешественник','mage',2,2,'Заметил дым с перевала и свернул с тракта к горящей деревне.'],
 [7,1164,3215,'Знахарка','healer',1,0,'Пряталась в чаще. Увидев, как трое вышли против гоблинов, вернулась с плетёной куклой.'],
 [8,1300,3290,'Староста','warrior',1,1,'Ветеран пограничных войн. Привёл подмогу и первым шагнул на пепелище.',{leather:true}],
 [9,1200,3110,'Лучник','archer',1,2,'Его изгнали из деревни прошлой зимой. Услышав набат, он взял тисовый лук.'],
 [10,1140,3270,'Стражник','guard',2,0,'Всадники короля ещё в пути. Их дозорный уже спустился к деревне.',{mail:true,shield:'kite'}],
 [11,1224,3325,'Дворянка','lady',2,1,'На туфлях ни пылинки. Никто не видал, откуда она пришла и куда делись мёртвые.']
].map(([kind,x,y,name,profile,art,panel,bio,gear={}])=>({kind,x,y,name,profile,art,panel,bio,gear}))
// Sort only the menu. Track, combat and gear ownership always use the original slot.
export function partyOrder(story){
  const time=i=>story.status[i]?.saved||story.status[i]?.dead||story.tracks[i]?.length||0
  const fallen=i=>Number(!!story.status[i]?.dead)
  return Array.from({length:story.pool},(_,i)=>i).sort((a,b)=>
    fallen(a)-fallen(b)||time(a)-time(b)||a-b)
}

// Villagers share a pool of family names. Travellers and the royal retinue
// have their own naming traditions. The keys are model kinds, not roster slots.
const givenNames={
  0:'Бренн Торвен Олрик Гаррик Келдар Гуннар Хальвар Годрик Рунар Бранор',
  1:'Эйра Ильва Рианна Лиора Нерис Элинн Айла Руна Фрея Энья',
  2:'Элдрен Маэлор Каэрис Элир Ансельм Сайрен Алерон Лориан Эразен Эстир',
  7:'Морвен Ровена Эдит Ренна Эльсбет Бригит Мейра Хильда Мойра Орла',
  8:'Альдрик Освин Хадрен Вульфред Эдмар Тормунд Ульф Эдрик Рагнальд Вальтер',
  9:'Киран Даррен Рейнар Финн Лоркан Каэл Гленн Эйдан Корвин Тирен',
  10:'Годфрид Аларик Роланд Эйрик Райнер Балдуин Арно Герхард Рейнольд Леофрик',
  11:'Изольда Селеста Летиция Элеонора Элиза Виола Лианор Одетта Эвелина Сибилла'
}
const houses={
  2:'Вельран Меридор Сильвар Ортис Эльмарис Арвель Илларен Вейлар Тальвер Эннерис',
  10:'Вальден Хартвик Фалькен Бернхольт Греймарк Ротвальд Шталь Вестен Эберн Хольм',
  11:'Вальмор Ровель Монтрей Варенн Беллар Лаваль Рошен Аркур Корвейн Саврель'
}
export function namesFor(seed){
  // Use a private stream so a name change cannot shift patrols or combat rolls.
  let n=(seed^0x7bb11f5e)>>>0
  function pick(list){
    n=(n+0x6d2b79f5)>>>0
    let t=Math.imul(n^(n>>>15),n|1)
    t^=t+Math.imul(t^(t>>>7),t|61)
    return list[Math.floor(((t^(t>>>14))>>>0)/4294967296*list.length)]
  }
  const local='Харрок Керн Торн Вейр Фенн Рид Брант Эшфорд Хольт Кроу Фаррен Дейл Морн Линн Роуэн Гарт Олден Вейл Элм Ривен Рунвик Грейн'.split(' ')
  return ROSTER.map(({kind})=>{
    const given=pick(givenNames[kind].split(' '))
    const candidates=houses[kind]?.split(' ')??local
    const family=pick(candidates.filter(name=>name[0]!==given[0]))
    if(candidates===local)local.splice(local.indexOf(family),1)
    return given+(kind===11?' де ':' ')+family
  })
}

export const HP_STEP=10, AURA=285
// Scale once from base values. Marginal return per rank is 1, 1.5, 2, ...
const curve=n=>n*(n+3)/4
export const bonus=(u,key)=>curve(u.skills?.[key]||0)
export const healRadius=n=>n?190+30*curve(n):285
export const cooldown=n=>Math.max(30,Math.round(30*(8-.6*curve(n-1))))
const pct=(n,k)=>String(Math.round(curve(n)*k*10)/10).replace('.',',')+'%'
export const paths={
 warrior:[
  ['power','Сила удара',n=>'Урон в ближнем бою +'+pct(n,15)],
  ['armor','Защита',n=>'Поглощение ещё '+Math.round(2*curve(n))+' ед. за удар'],
  ['lead','Лидерство',n=>'Частота атак союзников рядом +'+pct(n,16)]],
 archer:[
  ['critical','Меткий выстрел',n=>'Шанс критического выстрела +'+pct(n,10)],
  ['reach','Дальнобойность',n=>'Дальность выстрела +'+pct(n,10)+' от базы'],
  ['stride','Лёгкий шаг',n=>'Скорость движения +'+pct(n,8)]],
 mage:[
  ['sorcery','Разрушение',n=>'Урон заклинаний +'+pct(n,15)],
  ['shock','Оглушение',n=>'Доп. шанс +'+(curve(n)*12>=100?'100%':pct(n,12))+' · длительность +'+pct(n,18)],
  ['ward','Защита от магии',n=>'Поглощение '+pct(n,10)+' магического урона']],
 healer:[
  ['remedy','Сила лечения',n=>'Сила лечения +'+pct(n,25)],
  ['grove','Массовое лечение',n=>'80% каждому союзнику в радиусе '+Math.round(healRadius(n))],
  ['prayer','Молитва древу',n=>'Защита союзников рядом +'+Math.round(2*curve(n))]],
 guard:[
  ['speed','Быстрое копьё',n=>'Частота ударов +'+pct(n,14)],
  ['daze','Тяжёлый удар',n=>'Длительность оглушения +'+pct(n,25)],
  ['wall','Строй щитов',n=>'Шанс блока щитом рядом +'+pct(n,4)]],
 lady:[
  ['feast','Каннибализм',n=>'Восстановление '+(8+4*curve(n))+'% здоровья'],
  ['pain','Истязание',n=>'×2 урон · 20% себе · откат '+(cooldown(n)/30).toFixed(1).replace('.',',')+' с'],
  ['fence','Фехтование',n=>'Урон +'+pct(n,12)+' · парирование +'+pct(n,8)]]
}
export function aura(w,u,key){
  if(!u.hero)return 0
  let total=0
  for(const h of w.heroes)if(h?.skills[key]&&!h.dead&&!h.frozen&&(h!==u||key!=='lead')&&dist(h,u)<=AURA)
    total+=bonus(h,key)
  return total
}
export function award(w,g){
  for(const h of w.heroes)if(h&&!h.dead&&!h.frozen&&
    (h.id===g.killer||dist(h,g)<=310&&clearLine(h,g))){
    if(++h.xp>=h.level){
      h.xp=0;h.level++
      h.type.hp+=HP_STEP
    }
  }
}
function pick(w,h,branch){
  const key=paths[h.profile][branch][0]
  h.skills[key]=(h.skills[key]||0)+1
  h.build.push({tick:w.tick,branch})
}
// Reapply a choice only after both its original tick and its XP threshold.
// A newly earned point on an echo waits for that character to be selected.
export function progress(w){
  for(const h of w.heroes)if(h&&!h.frozen&&!h.dead){
    const old=w.previous[h.id]?.build
    while(h.build.length<h.level-1&&old?.[h.build.length]?.tick<=w.tick){
      pick(w,h,old[h.build.length].branch)
    }
  }
  w.pending=!w.finished&&w.tick>=w.resume&&w.player.build.length<w.player.level-1
}
export function learn(w,branch){
  if(!w.pending||!Number.isInteger(branch)||branch<0||branch>2)return false
  pick(w,w.player,branch)
  w.pending=w.player.build.length<w.player.level-1
  return true
}
export function prime(w,u,request){
  if(request&&u.skills.pain&&w.tick>=u.coolUntil)u.primed=true
}
