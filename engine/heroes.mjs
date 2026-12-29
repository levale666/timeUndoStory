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

// Static, non-random unlock conditions for every hero slot (30 ticks = 1 second).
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
export function isUnlocked(story,id){
  if(Array.isArray(story.unlocked)){
    if(story.unlocked[id])return true
    const count=story.unlocked.filter(Boolean).length
    if((story.pool||0)>count&&id<story.pool)return true
    return false
  }
  return id<(story.pool??3)
}
export function unlockedList(story){
  return ROSTER.map((_,i)=>i).filter(i=>isUnlocked(story,i))
}
export function meetsUnlock(rule,{deaths=0,kills=0,ticks=0}){
  if(!rule||rule.type==='start')return true
  if(rule.type==='deathOrTime')return deaths>=rule.deaths||ticks>=rule.ticks
  if(rule.type==='kills')return kills>=rule.kills
  if(rule.type==='deathOrKillsTime')return deaths>=rule.deaths||(ticks>=rule.ticks&&kills>=rule.kills)
  if(rule.type==='killsAndTime')return kills>=rule.kills&&ticks>=rule.ticks
  return false
}
export function evaluateUnlocks(prevUnlocked,stats){
  return ROSTER.map((_,i)=>Boolean(prevUnlocked?.[i])||meetsUnlock(UNLOCKS[i],stats))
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

// Villagers share a pool of family names. Travellers and the royal retinue
// have their own naming traditions. The keys are model kinds, not roster slots.
const givenNames={
  ru:{
    0:'Бренн Торвен Олрик Гаррик Келдар Гуннар Хальвар Годрик Рунар Бранор',
    1:'Эйра Ильва Рианна Лиора Нерис Элинн Айла Руна Фрея Энья',
    2:'Элдрен Маэлор Каэрис Элир Ансельм Сайрен Алерон Лориан Эразен Эстир',
    7:'Морвен Ровена Эдит Ренна Эльсбет Бригит Мейра Хильда Мойра Орла',
    8:'Альдрик Освин Хадрен Вульфред Эдмар Тормунд Ульф Эдрик Рагнальд Вальтер',
    9:'Киран Даррен Рейнар Финн Лоркан Каэл Гленн Эйдан Корвин Тирен',
    10:'Годфрид Аларик Роланд Эйрик Райнер Балдуин Арно Герхард Рейнольд Леофрик',
    11:'Изольда Селеста Летиция Элеонора Элиза Виола Лианор Одетта Эвелина Сибилла'
  },
  en:{
    0:'Brenn Torven Olrik Garrik Keldar Gunnar Halvar Godrik Runar Branor',
    1:'Eira Ylva Rianna Liora Neris Elinn Ayla Runa Freya Enya',
    2:'Eldren Maelor Kaeris Elir Anselm Sairen Aleron Lorian Erazen Estir',
    7:'Morwen Rowena Edith Renna Elsbet Brigit Meira Hilda Moira Orla',
    8:'Aldrik Oswin Hadren Wulfred Edmar Tormund Ulf Edrik Ragnald Walter',
    9:'Kiran Darren Reynar Finn Lorcan Kael Glenn Aidan Corvin Tiren',
    10:'Godfrid Alarik Roland Eirik Rainer Baldwin Arno Gerhard Reynold Leofric',
    11:'Isolde Celeste Leticia Eleanor Eliza Viola Lianor Odette Evelina Sybilla'
  }
}
const houses={
  ru:{
    2:'Вельран Меридор Сильвар Ортис Эльмарис Арвель Илларен Вейлар Тальвер Эннерис',
    10:'Вальден Хартвик Фалькен Бернхольт Греймарк Ротвальд Шталь Вестен Эберн Хольм',
    11:'Вальмор Ровель Монтрей Варенн Беллар Лаваль Рошен Аркур Корвейн Саврель'
  },
  en:{
    2:'Velran Meridor Silvar Ortis Elmaris Arvel Illaren Veilar Talver Enneris',
    10:'Walden Hartwik Falken Bernholt Greymark Rotwald Stahl Westen Ebern Holm',
    11:'Valmore Rovel Montrey Varenne Bellar Laval Roshen Arcour Corvain Savrel'
  }
}
const localNames={
  ru:'Харрок Керн Торн Вейр Фенн Рид Брант Эшфорд Хольт Кроу Фаррен Дейл Морн Линн Роуэн Гарт Олден Вейл Элм Ривен Рунвик Грейн',
  en:'Harrok Kern Thorn Weir Fenn Reed Brant Ashford Holt Crow Farren Dale Morn Lynn Rowan Garth Olden Vale Elm Riven Runvik Grain'
}
export function namesFor(seed,lang='ru'){
  // Always select indices from the canonical Russian lists so switching
  // language keeps the exact same deterministic hero identity and rolls.
  let n=(seed^0x7bb11f5e)>>>0
  function pickIndex(len){
    n=(n+0x6d2b79f5)>>>0
    let t=Math.imul(n^(n>>>15),n|1)
    t^=t+Math.imul(t^(t>>>7),t|61)
    return Math.floor(((t^(t>>>14))>>>0)/4294967296*len)
  }
  const locale=lang==='en'?'en':'ru'
  const localRu=localNames.ru.split(' ')
  const localOut=localNames[locale].split(' ')
  const avail=localRu.map((_,i)=>i)
  return ROSTER.map(({kind})=>{
    const ruG=givenNames.ru[kind].split(' ')
    const outG=givenNames[locale][kind].split(' ')
    const gi=pickIndex(ruG.length)
    const givenRu=ruG[gi],givenOut=outG[gi]
    let familyOut
    if(houses.ru[kind]){
      const ruH=houses.ru[kind].split(' ')
      const outH=houses[locale][kind].split(' ')
      const pool=ruH.map((_,i)=>i).filter(i=>ruH[i][0]!==givenRu[0])
      familyOut=outH[pool[pickIndex(pool.length)]]
    }else{
      const pool=avail.filter(i=>localRu[i][0]!==givenRu[0])
      const chosen=pool[pickIndex(pool.length)]
      avail.splice(avail.indexOf(chosen),1)
      familyOut=localOut[chosen]
    }
    const particle=kind===11?(locale==='en'?' de ':' де '):' '
    return givenOut+particle+familyOut
  })
}

export const HP_STEP=10, AURA=285
// Scale once from base values. Marginal return per rank is 1, 1.5, 2, ...
export const curve=n=>n*(n+3)/4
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
  w.pending=!w.finished&&!w.keepAfterDeath&&w.tick>=w.resume&&w.player.build.length<w.player.level-1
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
