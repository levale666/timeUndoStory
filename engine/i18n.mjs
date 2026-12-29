// Extensible localization registry. Add a new language by registering a code
// in LANGUAGES and a matching dictionary entry in LOCALES.
export const DEFAULT_LANG='en'
export const LANGUAGES=[
  {code:'en',label:'English'},
  {code:'ru',label:'Русский'}
]

const STORAGE_KEY='timeUndoStory.lang'

export const LOCALES={
  en:{
    tagline:'Death will change everything',
    metaDescription:'Isometric tactical RPG. Eight heroes, twenty goblins, and one battle you can rewrite.',
    start:'Start',
    newStory:'New Story',
    continueBtn:'Continue',
    settings:'Settings',
    backToMenu:'Main Menu',
    close:'Close',
    cancel:'Cancel',
    confirmNewStory:'Start a new story?',
    confirmNewStoryYes:'Start Over',
    chooseHero:'Choose a Hero',
    layer:'Layer {n}',
    layerChoose:'Layer {n} · Choose a Hero',
    heroesCount:'Heroes · {open} / {total}',
    heroesCountHint:'View all heroes and unlock conditions',
    rosterTitle:'Heroes & Unlocks',
    rosterSubtitle:'Every hero joins the village under fixed conditions. Unlocks stay open across rewinds.',
    lockedHero:'???',
    unlockedBadge:'Unlocked',
    lockedBadge:'Locked',
    arrivalBadge:'Reinforcement',
    enterBattle:'To Battle',
    resumeBattle:'Continue',
    victory:'Victory',
    villageFell:'The Village Fell',
    death:'Fallen',
    loading:'Loading…',
    reload:'Reload',
    pause:'Paused',
    toHeroSelect:'Hero Select',
    statusDead:'Fallen · {time}',
    statusCut:'Rewind · {time}',
    statusSaved:'Saved · {time}',
    levelShort:'Lv. {n}',
    levelTitle:'Level {n}',
    levelSub:'{name}  ·  +{hp} max health',
    ordinaryStaff:'Plain Staff',
    tortureSkill:'Torment',
    cooldownSec:'{n} s',
    listenLabel:'Listen for nearest goblin',
    mapLabel:'Map',
    attackLabel:'Attack',
    soundLabel:'Sound',
    fullscreenLabel:'Fullscreen',
    pauseLabel:'Pause',
    diagnosticsLabel:'Diagnostics (F3)',
    languageLabel:'Language',
    on:'On',
    off:'Off',
    settingsTitle:'Settings',
    // Branch choice modal on early death
    branchTitle:'Choose the Timeline',
    branchLead:'{hero} fell at {time}. Other allies are still acting beyond this moment.',
    branchCutTitle:'Rewind Time to {time}',
    branchCutDesc:'Every active ally returns to {time}. Their later path is erased so you can steer them anew.',
    branchCutItem:'{name}: {from} → {to}',
    branchCutBtn:'Rewind to {time}',
    branchKeepTitle:'Preserve the Future',
    branchKeepDesc:'Accept this death at {time} and let allies ahead finish their recorded paths in the changed battle.',
    branchKeepBtn:'Keep the Future',
    branchKeepResultSaved:'{name}: survives to {time}',
    branchKeepResultDead:'{name}: falls at {time}',
    branchKeepResultWin:'Allies finish the remaining goblins — Victory!',
    branchRescuers:'Can still rescue {hero} (earlier than {time}):',
    branchRescueHint:'If saved, {hero} gains a resume point at {time}.',
    branchPermanent:'Permanent death — no hero remains earlier than {time} to save {hero}.',
    rescuerBadge:'Can Rescue',
    fallenBadge:'Needs Rescue',
    // Unlock conditions
    unlockStart:'Available from the start',
    unlockDeathOrTime:'1 hero death  or  {time} in battle',
    unlockKills:'Defeat {kills} goblins',
    unlockDeathOrKillsTime:'{deaths} hero deaths  or  {time} and {kills} kills',
    unlockKillsAndTime:'Defeat {kills} goblins ({pct}%)  and  reach {time}',
    progressKills:'Kills: {cur} / {need}',
    progressTime:'Time: {cur} / {need}',
    progressDeaths:'Deaths: {cur} / {need}',
    // Hero classes & bios
    heroClass:[
      'Blacksmith','Huntress','Mage','Healer','Elder','Archer','Guard','Noblewoman'
    ],
    heroFullClass:[
      'Blacksmith','Huntress','Wandering Mage','Healer','Elder','Archer','Guard','Noblewoman'
    ],
    heroBio:[
      'Forged ploughs for his neighbors all his life. Pulled a single club from the burning smithy.',
      'Left before dawn to track a stag. Returned to black smoke rising over the roofs.',
      'Spotted the smoke from the mountain pass and turned off the high road toward the burning village.',
      'Hid in the thicket. Seeing three villagers face the goblins, she returned with her woven effigy.',
      'Veteran of the border wars. Led the militia back and stepped onto the ashes first.',
      'Exiled from the village last winter. At the sound of the alarm bell, he took up his yew bow.',
      'The king\'s riders are still on the road. Their outrider has already descended to the village.',
      'Not a speck of dust on her shoes. No one saw where she came from — or where the dead went.'
    ],
    // Enemy roles
    roles:{
      wander:'Wanderer',
      ambush:'Scout',
      patrol:'Patrol',
      hunter:'Hunter',
      officer:'Officer',
      captain:'Captain',
      healer:'Healer',
      shaman:'Shaman',
      archer:'Archer',
      fighter:'Fighter',
      goblin:'Goblin'
    },
    // Weapons, shields, armor
    weapons:{
      stick:'Stick',
      club:'Club',
      spikes:'Spiked Club',
      sword:'Goblin Shortsword',
      spear:'Guard Spear',
      rapier:'Rapier',
      longbow:'Yew Bow',
      doll:'Woven Effigy',
      stone:'Stones',
      sling:'Sling',
      bow:'Goblin Shortbow',
      charm:'Goblin Talisman',
      wand:'Goblin Staff',
      cross:'Goblin Cross',
      staff:'Village Mage Staff'
    },
    shields:{
      kite:'Guard Kite Shield',
      buckler:'Buckler',
      small:'Small Shield',
      medium:'Medium Shield'
    },
    armor:{
      mail:'Guard Mail',
      helmet:'Goblin Helmet',
      leather:'Leather Armor'
    },
    // Skills
    skills:{
      power:['Heavy Blow',v=>`Melee damage +${v}`],
      armor:['Iron Skin',v=>`Absorb ${v} extra damage per hit`],
      lead:['Leadership',v=>`Nearby allies attack ${v} faster`],
      critical:['Keen Shot',v=>`Ranged critical chance +${v}`],
      reach:['Long Shot',v=>`Base ranged reach +${v}`],
      stride:['Light Step',v=>`Movement speed +${v}`],
      sorcery:['Destruction',v=>`Spell damage +${v}`],
      shock:['Shock',v=>`Extra stun chance +${v.chance} · duration +${v.dur}`],
      ward:['Arcane Ward',v=>`Absorb ${v} spell damage`],
      remedy:['Mending',v=>`Healing power +${v}`],
      grove:['Mass Healing',v=>`80% heal to every ally within ${v}`],
      prayer:['Tree Prayer',v=>`Nearby allies absorb +${v} damage`],
      speed:['Swift Spear',v=>`Attack rate +${v}`],
      daze:['Crushing Thrust',v=>`Stun duration +${v}`],
      wall:['Shield Wall',v=>`Nearby shield block chance +${v}`],
      feast:['Cannibalism',v=>`Restore ${v} max health per kill`],
      pain:['Torment',v=>`×2 damage · 20% self-harm · cooldown ${v} s`],
      fence:['Fencing',v=>`Damage +${v.dmg} · parry +${v.parry}`]
    }
  },
  ru:{
    tagline:'Смерть изменит всё',
    metaDescription:'Изометрическая ролевая игра. Восемь героев, двадцать гоблинов и один бой, который можно изменить.',
    start:'Начать',
    newStory:'Новая история',
    continueBtn:'Продолжить',
    settings:'Настройки',
    backToMenu:'В меню',
    close:'Закрыть',
    cancel:'Отмена',
    confirmNewStory:'Начать новую историю?',
    confirmNewStoryYes:'Начать заново',
    chooseHero:'Выберите героя',
    layer:'Слой {n}',
    layerChoose:'Слой {n} · Выберите героя',
    heroesCount:'Герои · {open} / {total}',
    heroesCountHint:'Показать всех героев и условия их появления',
    rosterTitle:'Герои и условия появления',
    rosterSubtitle:'Условия постоянны и не случайны. Открытые герои сохраняются при откатах.',
    lockedHero:'???',
    unlockedBadge:'Открыт',
    lockedBadge:'Закрыт',
    arrivalBadge:'Подмога',
    enterBattle:'В бой',
    resumeBattle:'Продолжить',
    victory:'Победа',
    villageFell:'Деревня пала',
    death:'Гибель',
    loading:'Загрузка…',
    reload:'Перезагрузить',
    pause:'Пауза',
    toHeroSelect:'К выбору героя',
    statusDead:'Гибель · {time}',
    statusCut:'Откат · {time}',
    statusSaved:'Спасение · {time}',
    levelShort:'Ур. {n}',
    levelTitle:'Уровень {n}',
    levelSub:'{name}  ·  +{hp} к максимуму здоровья',
    ordinaryStaff:'Обычный посох',
    tortureSkill:'Истязание',
    cooldownSec:'{n} с',
    listenLabel:'Прислушаться к ближайшему гоблину',
    mapLabel:'Карта местности',
    attackLabel:'Атаковать',
    soundLabel:'Звук',
    fullscreenLabel:'Полный экран',
    pauseLabel:'Пауза',
    diagnosticsLabel:'Диагностика (F3)',
    languageLabel:'Язык',
    on:'Вкл',
    off:'Выкл',
    settingsTitle:'Настройки',
    // Branch choice modal on early death
    branchTitle:'Выбор ветки времени',
    branchLead:'{hero} погибает на {time}. Другие союзники ещё действуют дальше этой точки.',
    branchCutTitle:'Откатить время к {time}',
    branchCutDesc:'Все действующие союзники вернутся к {time}. Их дальнейший путь сотрётся — вы сможете провести их заново.',
    branchCutItem:'{name}: {from} → {to}',
    branchCutBtn:'Откатить к {time}',
    branchKeepTitle:'Сохранить будущее',
    branchKeepDesc:'Принять гибель на {time} и не стирать ветки союзников дальше — бой досчитается с учётом изменений.',
    branchKeepBtn:'Сохранить будущее',
    branchKeepResultSaved:'{name}: доживает до {time}',
    branchKeepResultDead:'{name}: погибает на {time}',
    branchKeepResultWin:'Союзники добивают остальных гоблинов — Победа!',
    branchRescuers:'Могут попробовать спасти {hero} (младше {time}):',
    branchRescueHint:'При спасении {hero} получит точку продолжения ровно на {time}.',
    branchPermanent:'Смерть навсегда — не осталось героев раньше {time}, способных спасти {hero}.',
    rescuerBadge:'Может спасти',
    fallenBadge:'Нужно спасение',
    // Unlock conditions
    unlockStart:'Доступен с начала истории',
    unlockDeathOrTime:'1 гибель героя  или  {time} в бою',
    unlockKills:'Убить {kills} гоблинов',
    unlockDeathOrKillsTime:'{deaths} гибели героев  или  {time} и {kills} убийства',
    unlockKillsAndTime:'Убить {kills} гоблинов ({pct}%)  и  время {time}',
    progressKills:'Убито: {cur} / {need}',
    progressTime:'Время: {cur} / {need}',
    progressDeaths:'Гибели: {cur} / {need}',
    // Hero classes & bios
    heroClass:[
      'Кузнец','Охотница','Маг','Знахарка','Староста','Лучник','Стражник','Дворянка'
    ],
    heroFullClass:[
      'Кузнец','Охотница','Маг-путешественник','Знахарка','Староста','Лучник','Стражник','Дворянка'
    ],
    heroBio:[
      'Всю жизнь ковал плуги для соседей. Из сгоревшей кузни вынес одну дубину.',
      'Ушла за оленем до рассвета. На обратном пути увидела над крышами чёрный дым.',
      'Заметил дым с перевала и свернул с тракта к горящей деревне.',
      'Пряталась в чаще. Увидев, как трое вышли против гоблинов, вернулась с плетёной куклой.',
      'Ветеран пограничных войн. Привёл подмогу и первым шагнул на пепелище.',
      'Его изгнали из деревни прошлой зимой. Услышав набат, он взял тисовый лук.',
      'Всадники короля ещё в пути. Их дозорный уже спустился к деревне.',
      'На туфлях ни пылинки. Никто не видал, откуда она пришла и куда делись мёртвые.'
    ],
    // Enemy roles
    roles:{
      wander:'Бродяга',
      ambush:'Разведчик',
      patrol:'Патрульный',
      hunter:'Охотник',
      officer:'Офицер',
      captain:'Капитан',
      healer:'Целитель',
      shaman:'Шаман',
      archer:'Стрелок',
      fighter:'Боец',
      goblin:'Гоблин'
    },
    // Weapons, shields, armor
    weapons:{
      stick:'Палка',
      club:'Дубина',
      spikes:'Шипованная дубина',
      sword:'Короткий гоблинский меч',
      spear:'Копьё стражника',
      rapier:'Шпага',
      longbow:'Тисовый лук',
      doll:'Плетёная кукла',
      stone:'Камни',
      sling:'Праща',
      bow:'Малый гоблинский лук',
      charm:'Гоблинский талисман',
      wand:'Гоблинский посох',
      cross:'Гоблинский крест',
      staff:'Посох деревенского мага'
    },
    shields:{
      kite:'Щит стражника',
      buckler:'Баклер',
      small:'Малый щит',
      medium:'Средний щит'
    },
    armor:{
      mail:'Кольчуга стражника',
      helmet:'Гоблинский шлем',
      leather:'Кожаный доспех'
    },
    // Skills
    skills:{
      power:['Сила удара',v=>`Урон в ближнем бою +${v}`],
      armor:['Защита',v=>`Поглощение ещё ${v} ед. за удар`],
      lead:['Лидерство',v=>`Частота атак союзников рядом +${v}`],
      critical:['Меткий выстрел',v=>`Шанс критического выстрела +${v}`],
      reach:['Дальнобойность',v=>`Дальность выстрела +${v} от базы`],
      stride:['Лёгкий шаг',v=>`Скорость движения +${v}`],
      sorcery:['Разрушение',v=>`Урон заклинаний +${v}`],
      shock:['Оглушение',v=>`Доп. шанс +${v.chance} · длительность +${v.dur}`],
      ward:['Защита от магии',v=>`Поглощение ${v} магического урона`],
      remedy:['Сила лечения',v=>`Сила лечения +${v}`],
      grove:['Массовое лечение',v=>`80% каждому союзнику в радиусе ${v}`],
      prayer:['Молитва древу',v=>`Защита союзников рядом +${v}`],
      speed:['Быстрое копьё',v=>`Частота ударов +${v}`],
      daze:['Тяжёлый удар',v=>`Длительность оглушения +${v}`],
      wall:['Строй щитов',v=>`Шанс блока щитом рядом +${v}`],
      feast:['Каннибализм',v=>`Восстановление ${v} здоровья`],
      pain:['Истязание',v=>`×2 урон · 20% себе · откат ${v} с`],
      fence:['Фехтование',v=>`Урон +${v.dmg} · парирование +${v.parry}`]
    }
  }
}

let current=DEFAULT_LANG
try{
  const saved=typeof localStorage!=='undefined'&&localStorage.getItem(STORAGE_KEY)
  if(saved&&LOCALES[saved])current=saved
}catch{}

export function getLang(){return current}
export function setLang(code){
  if(!LOCALES[code])return current
  current=code
  try{if(typeof localStorage!=='undefined')localStorage.setItem(STORAGE_KEY,code)}catch{}
  return current
}
export function dict(lang=current){return LOCALES[lang]||LOCALES[DEFAULT_LANG]}
export function t(key,vars,lang=current){
  const table=dict(lang)
  let s=table[key]??LOCALES[DEFAULT_LANG][key]??key
  if(vars&&typeof s==='string'){
    for(const [k,v] of Object.entries(vars))s=s.replaceAll('{'+k+'}',String(v))
  }
  return s
}
export function fmtDec(value,digits=1,lang=current){
  const s=Number(value).toFixed(digits)
  return lang==='ru'?s.replace('.',','):s
}
export function fmtPct(n,k,curveFn,lang=current){
  const v=String(Math.round(curveFn(n)*k*10)/10)
  return (lang==='ru'?v.replace('.',','):v)+'%'
}
export function tWeapon(key,lang=current){return dict(lang).weapons[key]||LOCALES[DEFAULT_LANG].weapons[key]||key}
export function tRole(role,lang=current){return dict(lang).roles[role]||LOCALES[DEFAULT_LANG].roles[role]||role}
export function tHeroClass(id,lang=current){return dict(lang).heroClass[id]||''}
export function tHeroFullClass(id,lang=current){return dict(lang).heroFullClass[id]||''}
export function tHeroBio(id,lang=current){return dict(lang).heroBio[id]||''}
export function tSkill(key,rank,curveFn,healRadiusFn,cooldownFn,lang=current){
  const entry=dict(lang).skills[key]||LOCALES[DEFAULT_LANG].skills[key]
  if(!entry)return [key,'']
  const [title,fn]=entry
  const pct=k=>fmtPct(rank,k,curveFn,lang)
  let arg
  if(key==='power'||key==='sorcery')arg=pct(15)
  else if(key==='armor'||key==='prayer')arg=Math.round(2*curveFn(rank))
  else if(key==='lead')arg=pct(16)
  else if(key==='critical'||key==='reach'||key==='ward')arg=pct(10)
  else if(key==='stride')arg=pct(8)
  else if(key==='shock')arg={chance:curveFn(rank)*12>=100?'100%':pct(12),dur:pct(18)}
  else if(key==='remedy')arg=pct(25)
  else if(key==='grove')arg=Math.round(healRadiusFn(rank))
  else if(key==='speed')arg=pct(14)
  else if(key==='daze')arg=pct(25)
  else if(key==='wall')arg=pct(4)
  else if(key==='feast')arg=(8+4*curveFn(rank))+'%'
  else if(key==='pain')arg=fmtDec(cooldownFn(rank)/30,1,lang)
  else if(key==='fence')arg={dmg:pct(12),parry:pct(8)}
  return [title,fn(arg)]
}
