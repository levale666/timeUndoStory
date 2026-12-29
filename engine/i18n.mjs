// Extensible localization registry. Add a new language by registering a code
// in LANGUAGES and a matching dictionary entry in LOCALES.
import {curve,healRadius,cooldown,wallBonus,parryBonus,wardBonus,shockChance,leadBonus,prayerBonus,feastRatio} from './heroes.mjs'

export const DEFAULT_LANG='en'
export const LANGUAGES=[
  {code:'en',label:'English'},
  {code:'ru',label:'Русский'}
]

const STORAGE_KEY='timeUndoStory.lang'

export const LOCALES={
  en:{
    tagline:'Death will change everything',
    metaDescription:'Isometric tactical RPG. Eight heroes, four chapters, and battles you can rewrite through time.',
    start:'Start',
    newStory:'New Campaign',
    continueBtn:'Continue',
    settings:'Settings',
    backToMenu:'Main Menu',
    chaptersBtn:'Chapters',
    close:'Close',
    cancel:'Cancel',
    confirmNewStory:'Start a new campaign from Chapter I?',
    confirmNewStoryYes:'Start Over',
    confirmResetChapter:'Restart this chapter from the beginning?',
    confirmResetChapterYes:'Restart Chapter',
    chooseHero:'Choose a Hero',
    layer:'Layer {n}',
    layerChoose:'Layer {n} · Choose a Hero',
    heroesCount:'Heroes · {open} / {total}',
    heroesCountHint:'View all heroes and unlock conditions',
    rosterTitle:'Heroes & Unlocks',
    rosterSubtitle:'Fixed unlock conditions for this chapter. Unlocks stay open across rewinds.',
    lockedHero:'???',
    unlockedBadge:'Unlocked',
    lockedBadge:'Locked',
    lockedChapterBadge:'Later Chapter',
    fallenPrevBadge:'Fell Earlier',
    arrivalBadge:'Reinforcement',
    enterBattle:'To Battle',
    resumeBattle:'Continue',
    nextChapter:'Next Chapter',
    replayChapter:'Replay Chapter',
    restartChapter:'Restart Chapter',
    victory:'Chapter Cleared',
    campaignVictory:'Campaign Complete',
    villageFell:'The Village Fell',
    death:'Fallen',
    loading:'Loading…',
    reload:'Reload',
    pause:'Paused',
    switchHeroCommit:'Switch Hero (Save Point)',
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
    // Campaign Story Chain
    campaignTitle:'Story Chain',
    campaignSub:'Complete chapters to advance. Replay any cleared chapter to rescue fallen heroes or carry over higher levels.',
    chapterLabel:'Chapter {n}',
    chapterStatusDone:'Cleared',
    chapterStatusActive:'In Progress',
    chapterStatusReady:'Available',
    chapterStatusLocked:'Locked',
    chapterMeta:'{enemies} goblins · Lv. {min}–{max}',
    chapterPlay:'Enter Chapter',
    chapterContinue:'Continue Chapter',
    chapterReplay:'Replay Chapter',
    chapterApplyUpdate:'Apply Updated Squad',
    chapterUpdatedHint:'Previous chapter was replayed with a new squad outcome — you can restart this chapter with the updated survivors and levels.',
    chapterSurvivors:'Survivors recorded: {list}',
    chapterFallenNote:'Fallen in prior chapter (replay earlier chapter to rescue): {list}',
    chapterCarryNone:'Starting squad — no prior carry-over yet.',
    chapterTitles:{
      ch1:'The Ashes',
      ch2:'The Messenger',
      ch3:'The Outposts',
      ch4:'The Captain\'s Camp'
    },
    chapterDesc:{
      ch1:'Branor faces the burning village alone at first. Hold out or fall — and a hidden ally steps from the woods to rewrite your fate.',
      ch2:'Patrols and a goblin messenger guard the central road. Intercept the alarm with a tight three-hero squad (Blacksmith, Huntress, Mage).',
      ch3:'Goblin officers hold the forest outposts with spells, bows, and shields. The Healer joins your four-hero squad for a true tactical test.',
      ch4:'All twenty goblins and the Captain\'s heavily guarded camp await. Elder, Archer, Guard, and Noblewoman reinforce the final siege.'
    },
    // Branch choice modal on early death or mid-battle hero switch
    branchTitle:'Choose the Timeline',
    branchLead:'{hero} fell at {time}. Other allies are still acting beyond this moment.',
    branchPauseLead:'{hero} paused at {time}. Other allies are still acting beyond this moment.',
    branchCutTitle:'Rewind Time to {time}',
    branchCutDesc:'Every active ally returns to {time}. Their later path is erased so you can steer them anew.',
    branchCutItem:'{name}: {from} → {to}',
    branchCutBtn:'Rewind to {time}',
    branchKeepTitle:'Preserve the Future',
    branchKeepDesc:'Accept this death at {time} and let allies ahead finish their recorded paths in the changed battle.',
    branchPauseKeepDesc:'Keep {hero} saved at {time} and let allies ahead finish their recorded paths in the changed battle.',
    branchKeepBtn:'Keep the Future',
    branchKeepResultSaved:'{name}: survives to {time}',
    branchKeepResultDead:'{name}: falls at {time}',
    branchKeepResultWin:'Allies finish the remaining goblins — Victory!',
    branchRescuers:'Can still rescue {hero} (earlier than {time}):',
    branchRescueHint:'If saved, {hero} gains a resume point at {time}.',
    branchPermanent:'Permanent death — no hero remains earlier than {time} to save {hero}.',
    branchPausedNote:'{hero} remains alive and ready to continue from {time}.',
    rescuerBadge:'Can Rescue',
    fallenBadge:'Needs Rescue',
    // Unlock conditions
    unlockStart:'Available from the start',
    unlockLockedChapter:'Joins in a later chapter',
    unlockFallenBefore:'Fell in an earlier chapter — replay it to rescue',
    unlockDeathOrTime:'1 hero death  or  {time} in battle',
    unlockKills:'Defeat {kills} goblins',
    unlockDeathOrKillsTime:'{deaths} hero deaths  or  {time} and {kills} kills',
    unlockKillsAndTime:'Defeat {kills} goblins ({pct}%)  and  reach {time}',
    progressKills:'Kills: {cur} / {need}',
    progressTime:'Time: {cur} / {need}',
    progressDeaths:'Deaths: {cur} / {need}',
    // Hero classes & fixed bios
    heroClass:[
      'Blacksmith','Huntress','Mage','Healer','Elder','Archer','Guard','Noblewoman'
    ],
    heroFullClass:[
      'Blacksmith','Huntress','Wandering Mage','Healer','Elder','Archer','Guard','Noblewoman'
    ],
    heroBio:[
      'Branor Kern forged ploughs for his neighbors all his life. From the burning smithy he pulled only a heavy club and an oath to hold the village.',
      'Eira Olden left before dawn to track a stag. Returning from the hills, she saw black smoke over the roofs and readied her sling.',
      'Eldren Velran spotted the glow from the mountain pass and turned off the high road toward the burning village, staff in hand.',
      'Morwen Holt waited out the raid in the thicket. Seeing the villagers stand their ground, she stepped out with her woven effigy.',
      'Aldrik Brant is a veteran of the border wars. He rallied the survivors and was first to step back onto the ashes.',
      'Kiran Reed was exiled from the village last winter. At the sound of the alarm bell, he returned with his yew bow anyway.',
      'Roland Walden is an outrider of the king\'s horse. His company is still on the road, yet he has already ridden down to the village.',
      'Not a speck of dust rests on Isolde de Valmore\'s shoes. No one saw where she came from — or where the dead went afterward.'
    ],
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
      grove:['Mass Healing',v=>`70% heal to every ally within ${v}`],
      prayer:['Tree Prayer',v=>`Nearby allies absorb +${v} damage`],
      speed:['Swift Spear',v=>`Attack rate +${v}`],
      daze:['Crushing Thrust',v=>`Stun duration +${v}`],
      wall:['Shield Wall',v=>`Nearby shield block +${v} (capped)`],
      feast:['Cannibalism',v=>`Restore ${v} max health per kill`],
      pain:['Torment',v=>`×1.85 damage · 20% self-harm · cooldown ${v} s`],
      fence:['Fencing',v=>`Damage +${v.dmg} · parry +${v.parry}`]
    }
  },
  ru:{
    tagline:'Смерть изменит всё',
    metaDescription:'Изометрическая ролевая игра. Восемь героев, четыре главы и бои, которые можно переписать во времени.',
    start:'Начать',
    newStory:'Новая кампания',
    continueBtn:'Продолжить',
    settings:'Настройки',
    backToMenu:'В меню',
    chaptersBtn:'Главы',
    close:'Закрыть',
    cancel:'Отмена',
    confirmNewStory:'Начать новую кампанию с первой главы?',
    confirmNewStoryYes:'Начать заново',
    confirmResetChapter:'Перезапустить эту главу с самого начала?',
    confirmResetChapterYes:'Начать заново',
    chooseHero:'Выберите героя',
    layer:'Слой {n}',
    layerChoose:'Слой {n} · Выберите героя',
    heroesCount:'Герои · {open} / {total}',
    heroesCountHint:'Показать всех героев и условия их появления',
    rosterTitle:'Герои и условия появления',
    rosterSubtitle:'Постоянные условия для этой главы. Открытые герои сохраняются при откатах.',
    lockedHero:'???',
    unlockedBadge:'Открыт',
    lockedBadge:'Закрыт',
    lockedChapterBadge:'Поздняя глава',
    fallenPrevBadge:'Пал ранее',
    arrivalBadge:'Подмога',
    enterBattle:'В бой',
    resumeBattle:'Продолжить',
    nextChapter:'Следующая глава',
    replayChapter:'Переиграть главу',
    restartChapter:'Начать главу заново',
    victory:'Глава пройдена',
    campaignVictory:'Кампания пройдена',
    villageFell:'Деревня пала',
    death:'Гибель',
    loading:'Загрузка…',
    reload:'Перезагрузить',
    pause:'Пауза',
    switchHeroCommit:'Сменить героя (точка паузы)',
    toHeroSelect:'К выбору героя',
    statusDead:'Гибель · {time}',
    statusCut:'Откат · {time}',
    statusSaved:'Пауза · {time}',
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
    // Campaign Story Chain
    campaignTitle:'Цепочка событий',
    campaignSub:'Пройдите главы по порядку. В любую пройденную главу можно вернуться — спасти павших и перенести лучший уровень.',
    chapterLabel:'Глава {n}',
    chapterStatusDone:'Пройдена',
    chapterStatusActive:'В процессе',
    chapterStatusReady:'Доступна',
    chapterStatusLocked:'Закрыта',
    chapterMeta:'{enemies} гоблинов · Ур. {min}–{max}',
    chapterPlay:'Начать главу',
    chapterContinue:'Продолжить главу',
    chapterReplay:'Переиграть главу',
    chapterApplyUpdate:'Применить новый отряд',
    chapterUpdatedHint:'Предыдущая глава была переиграна с новым исходом — можно перезапустить эту главу с обновлёнными выжившими и уровнями.',
    chapterSurvivors:'Выжившие: {list}',
    chapterFallenNote:'Пали в прошлой главе (переиграйте её, чтобы спасти): {list}',
    chapterCarryNone:'Начало пути — переноса уровней ещё нет.',
    chapterTitles:{
      ch1:'Пепелище',
      ch2:'Вестовой',
      ch3:'Лесные посты',
      ch4:'Лагерь капитана'
    },
    chapterDesc:{
      ch1:'Бранор выходит на пепелище в одиночку. Выдержите натиск или падите — и из леса выйдет скрытая подмога, чтобы переписать бой.',
      ch2:'Патрули и гоблин-вестовой держат центральный тракт. Перехватите тревогу компактным отрядом из трёх героев (Кузнец, Охотница, Маг).',
      ch3:'Офицеры гоблинов укрепили лесные посты магией, луками и щитами. К четвёрке присоединяется Знахарка — начинается настоящая тактика.',
      ch4:'Все двадцать гоблинов и укреплённый лагерь Капитана. По ходу штурма подтянутся Староста, Лучник, Стражник и Дворянка.'
    },
    // Branch choice modal on early death or mid-battle hero switch
    branchTitle:'Выбор ветки времени',
    branchLead:'{hero} погибает на {time}. Другие союзники ещё действуют дальше этой точки.',
    branchPauseLead:'{hero} остановлен на {time}. Другие союзники ещё действуют дальше этой точки.',
    branchCutTitle:'Откатить время к {time}',
    branchCutDesc:'Все действующие союзники вернутся к {time}. Их дальнейший путь сотрётся — вы сможете провести их заново.',
    branchCutItem:'{name}: {from} → {to}',
    branchCutBtn:'Откатить к {time}',
    branchKeepTitle:'Сохранить будущее',
    branchKeepDesc:'Принять гибель на {time} и не стирать ветки союзников дальше — бой досчитается с учётом изменений.',
    branchPauseKeepDesc:'Оставить {hero} на точке паузы {time} и досчитать оставшиеся ветки союзников в изменившемся бою.',
    branchKeepBtn:'Сохранить будущее',
    branchKeepResultSaved:'{name}: доживает до {time}',
    branchKeepResultDead:'{name}: погибает на {time}',
    branchKeepResultWin:'Союзники добивают остальных гоблинов — Победа!',
    branchRescuers:'Могут попробовать спасти {hero} (младше {time}):',
    branchRescueHint:'При спасении {hero} получит точку продолжения ровно на {time}.',
    branchPermanent:'Смерть навсегда — не осталось героев раньше {time}, способных спасти {hero}.',
    branchPausedNote:'{hero} остаётся жив и сможет продолжить с точки {time}.',
    rescuerBadge:'Может спасти',
    fallenBadge:'Нужно спасение',
    // Unlock conditions
    unlockStart:'Доступен с начала главы',
    unlockLockedChapter:'Появится в следующих главах',
    unlockFallenBefore:'Пал в прошлой главе — переиграйте её',
    unlockDeathOrTime:'1 гибель героя  или  {time} в бою',
    unlockKills:'Убить {kills} гоблинов',
    unlockDeathOrKillsTime:'{deaths} гибели героев  или  {time} и {kills} убийства',
    unlockKillsAndTime:'Убить {kills} гоблинов ({pct}%)  и  время {time}',
    progressKills:'Убито: {cur} / {need}',
    progressTime:'Время: {cur} / {need}',
    progressDeaths:'Гибели: {cur} / {need}',
    heroClass:[
      'Кузнец','Охотница','Маг','Знахарка','Староста','Лучник','Стражник','Дворянка'
    ],
    heroFullClass:[
      'Кузнец','Охотница','Маг-путешественник','Знахарка','Староста','Лучник','Стражник','Дворянка'
    ],
    heroBio:[
      'Бранор Керн всю жизнь ковал плуги для соседей. Из сгоревшей кузни он вынес только тяжёлую дубину и клятву не отдавать деревню.',
      'Эйра Олден ушла за оленем ещё до рассвета. Вернувшись с холмов, она увидела над крышами чёрный дым и взялась за пращу.',
      'Элдрен Вельран заметил зарево с горного перевала и свернул с тракта к горящей деревне с посохом в руке.',
      'Морвен Хольт пережидала налёт в чаще. Увидев, как односельчане дали отпор гоблинам, она вышла с плетёной куклой.',
      'Альдрик Брант — ветеран пограничных войн. Он собрал уцелевших и первым шагнул обратно на пепелище.',
      'Кирана Рида изгнали из деревни прошлой зимой. Услышав набат, он всё равно вернулся со своим тисовым луком.',
      'Роланд Вальден — дозорный королевских всадников. Его отряд ещё в пути, но сам он уже спустился к деревне.',
      'На туфлях Изольды де Вальмор нет ни пылинки. Никто не видал, откуда она пришла — и куда после боя делись мёртвые.'
    ],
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
      grove:['Массовое лечение',v=>`70% каждому союзнику в радиусе ${v}`],
      prayer:['Молитва древу',v=>`Защита союзников рядом +${v}`],
      speed:['Быстрое копьё',v=>`Частота ударов +${v}`],
      daze:['Тяжёлый удар',v=>`Длительность оглушения +${v}`],
      wall:['Строй щитов',v=>`Шанс блока щитом рядом +${v} (с пределом)`],
      feast:['Каннибализм',v=>`Восстановление ${v} здоровья`],
      pain:['Истязание',v=>`×1,85 урон · 20% себе · откат ${v} с`],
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
export function fmtRatio(ratio,lang=current){
  const v=String(Math.round(ratio*1000)/10)
  return (lang==='ru'?v.replace('.',','):v)+'%'
}
export function tWeapon(key,lang=current){return dict(lang).weapons[key]||LOCALES[DEFAULT_LANG].weapons[key]||key}
export function tRole(role,lang=current){return dict(lang).roles[role]||LOCALES[DEFAULT_LANG].roles[role]||role}
export function tHeroClass(id,lang=current){return dict(lang).heroClass[id]||''}
export function tHeroFullClass(id,lang=current){return dict(lang).heroFullClass[id]||''}
export function tHeroBio(id,lang=current){return dict(lang).heroBio[id]||''}
export function tChapterTitle(id,lang=current){return dict(lang).chapterTitles[id]||id}
export function tChapterDesc(id,lang=current){return dict(lang).chapterDesc[id]||''}
export function tSkill(key,rank,lang=current){
  const entry=dict(lang).skills[key]||LOCALES[DEFAULT_LANG].skills[key]
  if(!entry)return [key,'']
  const [title,fn]=entry
  let arg
  if(key==='power'||key==='sorcery'||key==='speed')arg=fmtRatio(.12*curve(rank),lang)
  else if(key==='armor')arg=Math.round(2*curve(rank))
  else if(key==='prayer')arg=prayerBonus(rank)
  else if(key==='lead')arg=fmtRatio(leadBonus(rank),lang)
  else if(key==='critical'||key==='reach')arg=fmtRatio(.08*curve(rank),lang)
  else if(key==='stride')arg=fmtRatio(.07*curve(rank),lang)
  else if(key==='shock')arg={chance:fmtRatio(shockChance(rank),lang),dur:fmtRatio(.15*curve(rank),lang)}
  else if(key==='ward')arg=fmtRatio(wardBonus(rank),lang)
  else if(key==='remedy')arg=fmtRatio(.22*curve(rank),lang)
  else if(key==='grove')arg=Math.round(healRadius(rank))
  else if(key==='daze')arg=fmtRatio(.20*curve(rank),lang)
  else if(key==='wall')arg=fmtRatio(wallBonus(rank),lang)
  else if(key==='feast')arg=fmtRatio(feastRatio(rank),lang)
  else if(key==='pain')arg=fmtDec(cooldown(rank)/30,1,lang)
  else if(key==='fence')arg={dmg:fmtRatio(.10*curve(rank),lang),parry:fmtRatio(parryBonus(rank),lang)}
  return [title,fn(arg)]
}
