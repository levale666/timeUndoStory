// Extensible localization registry. Add a new language by registering a code
// in LANGUAGES and a matching dictionary entry in LOCALES.
import {curve,healRadius,cooldown,wallBonus,parryBonus,wardBonus,shockChance,leadBonus,prayerBonus,feastRatio} from './heroes.mjs'
import {SANDBOX_WEAPONS} from './sandbox-data.mjs'

export const DEFAULT_LANG='en'
export const LANGUAGES=[
  {code:'en',label:'English'},
  {code:'ru',label:'Русский'}
]

const STORAGE_KEY='timeUndoStory.lang'

export const LOCALES={
  en:{
    tagline:'Death will change everything',
    metaDescription:'Isometric tactical RPG. Eight heroes, six chapters, dungeons, branching paths, and battles you can rewrite through time.',
    start:'Start',
    newStory:'New Campaign',
    continueBtn:'Continue',
    sandboxBtn:'Sandbox Mode',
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
    choosePath:'Choose Next Path',
    replayChapter:'Replay Chapter',
    restartChapter:'Restart Chapter',
    victory:'Chapter Cleared',
    campaignVictory:'Campaign Complete',
    villageFell:'The Village Fell',
    death:'Fallen',
    chestOpened:'Relic Chest · Upgraded: {list}',
    optionalTag:'Optional',
    biomeCrypt:'Dungeon',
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
    listenLabel:'Listen for nearest enemy',
    mapLabel:'Map',
    attackLabel:'Attack',
    soundLabel:'Sound',
    fullscreenLabel:'Fullscreen',
    pauseLabel:'Pause',
    diagnosticsLabel:'Diagnostics (F3)',
    uiScaleLabel:'UI Scale',
    languageLabel:'Language',
    on:'On',
    off:'Off',
    settingsTitle:'Settings',
    // Campaign Story Chain
    campaignTitle:'Story Chain',
    campaignSub:'Advance through distinct regions and a branching choice after Chapter IV. Replay any cleared chapter to rescue fallen heroes, improve levels, or claim the other branch.',
    chapterLabel:'Chapter {n}',
    chapterStatusDone:'Cleared',
    chapterStatusActive:'In Progress',
    chapterStatusReady:'Available',
    chapterStatusLocked:'Locked',
    chapterMeta:'{enemies} foes · Lv. {min}–{max}',
    chapterMetaOpt:'{enemies} (+{opt}) · Lv. {min}–{max}',
    chapterPlay:'Enter Chapter',
    chapterContinue:'Continue Chapter',
    chapterReplay:'Replay Chapter',
    chapterApplyUpdate:'Apply Updated Squad',
    chapterUpdatedHint:'An earlier chapter was updated — restart this chapter to apply the new survivors, levels, relics, or freed allies.',
    chapterSurvivors:'Survivors & gear carried: {list}',
    chapterFallenNote:'Fallen earlier (replay to rescue): {list}',
    chapterFreedNote:'Freed allies joining: {list}',
    chapterRelicNote:'Crypt Relics carried over',
    chapterCarryNone:'Starting squad — no prior carry-over yet.',
    chapterBranchHint:'Pass either 5A or 5B to unlock Chapter VI — or clear both branches to combine relics and freed allies.',
    chapterRewards:{
      relic:'Relic Chest (+2 Gear)',
      allies:'Frees Guard & Archer'
    },
    chapterTitles:{
      ch1:'The Ashes',
      ch2:'Forest Road',
      ch3:'Stone Heights',
      ch4:'Forward Camp',
      ch5a:'Forgotten Crypt',
      ch5b:'Mountain Pass',
      ch6:'The Black Citadel'
    },
    chapterDesc:{
      ch1:'Compact burning street. Branor faces the raiders alone at first — hold out or fall, and a hidden ally steps from the smoke.',
      ch2:'Woodland fork with patrols and a messenger. Three heroes hold the road; optional Dire Wolves prowl the northern pines.',
      ch3:'Rocky heights with officers and shamans guarding three approaches. The Healer joins your four-hero squad.',
      ch4:'March from the northwest ridge onto the goblin forward camp. Five heroes (with the Elder) assault 15 foes; an optional Cave Troll lurks in the ravine.',
      ch5a:'Underground stone crypt lit by ember braziers. Skeletons and Dark Cultists guard a Relic Chest that upgrades up to two heroes\' gear for Chapter VI.',
      ch5b:'High mountain defile held by goblins, Dire Wolves, and Cave Trolls. Victory frees the Guard (Roland) and Archer (Kiran) to join Chapter VI.',
      ch6:'A massive fortress siege converging both paths. A mixed army and the Lv. 6 Captain await — with two Relic Chests and optional guardians.'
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
    unlockBranch:'Clear Chapter 5B (Mountain Pass) to rescue',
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
      goblin:'Goblin',
      skeleton:'Skeleton',
      wolf:'Dire Wolf',
      troll:'Cave Troll',
      cultist:'Dark Cultist',
      bandit:'Bandit',
      orc:'Orc Brute',
      dknight:'Dark Knight',
      spider:'Cave Spider',
      boss:'Boss'
    },
    weapons:{
      stick:'Stick',
      club:'Club',
      spikes:'Spiked Club',
      sword:'Goblin Shortsword',
      runeblade:'Runeblade',
      spear:'Guard Spear',
      rapier:'Rapier',
      longbow:'Yew Bow',
      warbow:'Crypt Warbow',
      doll:'Woven Effigy',
      stone:'Stones',
      sling:'Sling',
      bow:'Goblin Shortbow',
      charm:'Goblin Talisman',
      wand:'Goblin Staff',
      hex:'Crypt Hex Rod',
      cross:'Goblin Cross',
      staff:'Village Mage Staff',
      relicStaff:'Runic Staff',
      fangs:'Fangs',
      maul:'Troll Maul'
    },
    shields:{
      kite:'Guard Kite Shield',
      buckler:'Buckler',
      small:'Small Shield',
      medium:'Medium Shield',
      tower:'Tower Shield'
    },
    armor:{
      mail:'Guard Mail',
      helmet:'Goblin Helmet',
      crown:'Runic Crown',
      leather:'Leather Armor'
    },
    sb:{
      title:'Sandbox Mode',
      gold:'{n} g',
      cleared:'Cleared: Lv. {n}',
      levelBtn:'Lv. {n}',
      enterLevel:'Enter Level {n}',
      rerollMap:'Reroll Map',
      resetSandbox:'Reset',
      confirmReset:'Reset Sandbox progress, roster, stash, and gold?',
      hiddenHint:'Hidden map profile · ? (revealed after victory)',
      tabMission:'Expedition',
      tabSquad:'Squad & Gear ({n})',
      tabStash:'Stash ({n})',
      tabTavern:'Tavern',
      tabShop:'Shop',
      deployed:'In Squad',
      reserve:'Reserve',
      deployedSummary:'Active Squad ({n})',
      manageSquad:'Manage Squad →',
      missionTier:'Expected Gear: Tier {tier}',
      missionScale:{small:'Compact Map',medium:'Medium Map',large:'Large Map',huge:'Huge Map'},
      promoteBtn:'Promote (Lv. 10)',
      promoteTitle:'Choose Advanced Subclass',
      promoteSub:'Permanent promotion at Level 10 — unlocks subclass bonuses and a 4th skill.',
      equip:'Equip',
      equipOn:'Equip on {name}',
      unequip:'Unequip',
      sell:'Sell +{n}g',
      buy:'Buy {n}g',
      hire:'Hire {n}g',
      refresh:'Refresh ({n}g)',
      emptySlot:'Empty',
      emptyStash:'Stash is empty. Defeat humanoid enemies and walk over dropped armor during battle!',
      quickEquipTitle:'Available in Stash',
      filterAll:'All',
      filterWeapons:'Weapons',
      filterArmor:'Armor',
      tierLabel:'Tier {t}',
      statHp:'Health',
      statArmor:'Armor',
      statDmg:'Damage',
      statHeal:'Heal',
      statCrit:'Crit',
      statHaste:'Tempo',
      statNative:'Class Fit',
      statBlock:'Block {n}%',
      statCleave:'Cleave',
      statPierce:'Armor Pierce {n}%',
      statAura:'Aura +{arm} Arm / +{haste}%',
      statSpell:'+{n}% Spell',
      statsLine:'Health {hp} · Armor {armor} · Damage {dmg} · Crit {crit}% · Tempo {haste}% · Fit {match}/5',
      slots:{helmet:'Helmet',gloves:'Gloves',boots:'Boots',greaves:'Greaves',chest:'Chestplate'},
      weights:{heavy:'Plate',leather:'Leather',cloth:'Cloth'},
      cats:{
        swordShield:'Sword & Shield',twoHand:'Two-Handed',spear:'Spear',
        bow:'Bow',crossbow:'Crossbow',thrown:'Thrown',
        battleMage:'Battle Mage',healer:'Healer',buffer:'Buffer / Battle Monk'
      },
      archetypes:{
        balanced:'Balanced Skirmish',
        swarm:'Swarm Horde',
        boss:'Elite Boss Hunt',
        xp:'XP-Rich Grounds',
        loot:'Treasure & Gear Vault',
        recruit:'Hero Rescue Map',
        hardcore:'Hardcore Labyrinth'
      },
      resultHead:'Level {level} Cleared · {type}',
      resultBody:'Earned +{gold}g · Extracted {loot} items',
      resultRecruit:' · Rescued free hero: {name} ({cls}, Lv. {level})!',
      levelTag:'Sandbox · Lv. {n}',
      levelCleared:'Level {n} Cleared',
      confirmResetLevel:'Restart this level from the beginning?',
      confirmResetLevelYes:'Restart Level',
      backToHub:'Sandbox Camp',
      deployWarn:'Select at least one hero',
      squadFell:'Squad Fell',
      retryLevel:'Retry Level',
      defeatRewindHint:'Mission failed — time rewinds on retry. XP, skills, gold, and picked-up drops lock in upon victory.',
      xpLabel:'XP: {cur} / {need}',
      skillsLabel:'Learned Skills',
      noSkills:'No skills learned yet (gained on level-up during battle)',
      openStash:'Open Stash →',
      extractedList:'Extracted to Stash: {list}',
      nativeBadge:'★ Native',
      upgradeBadge:'▲ Better',
      emptySlotBadge:'▲ Empty Slot',
      equippedNow:'Now: {item}',
      equippedEmpty:'Now: Empty',
      prefArmorLabel:'Native Armor: {list}',
      weaponArmorHint:'Armor: {list}',
      filterNative:'★ Native',
      filterUpgrades:'▲ Better',
      stashHeroLabel:'Compare & Equip for:',
      shopBuyerLabel:'Buyer:',
      shopTierRule:'Shop Tier {tier} (increases every 5 hero levels)',
      shopWeaponsTitle:'Class Weapons & Profiles',
      shopArmorsTitle:'Native Armor ({list})',
      buyEquip:'Buy & Equip ({n} g)',
      buyToStash:'To Stash',
      clickSlotHint:'Click a slot to filter stash',
      slotFilterClear:'All Slots',
      sandboxSection:'Sandbox',
      rerollCurrentMap:'Reroll Lv. {n} Map',
      resetProgressFull:'Reset Sandbox Progress',
      revealedMap:'Map Profile: {type} · {theme} · {enemies} foes (Lv. {levels})',
      themes:{forest:'Forest',highlands:'Highlands',moor:'Ashlands',crypt:'Dungeon Crypt',labyrinth:'Stone Labyrinth'}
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
    metaDescription:'Изометрическая тактическая RPG. Восемь героев, шесть глав, подземелье, развилка сюжета и бои, которые можно переписать во времени.',
    start:'Начать',
    newStory:'Новая кампания',
    continueBtn:'Продолжить',
    sandboxBtn:'Песочница',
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
    choosePath:'Выбрать ветку',
    replayChapter:'Переиграть главу',
    restartChapter:'Начать главу заново',
    victory:'Глава пройдена',
    campaignVictory:'Кампания пройдена',
    villageFell:'Деревня пала',
    death:'Гибель',
    chestOpened:'Сундук реликвий · Усилены: {list}',
    optionalTag:'Необяз.',
    biomeCrypt:'Подземелье',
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
    listenLabel:'Прислушаться к ближайшему врагу',
    mapLabel:'Карта местности',
    attackLabel:'Атаковать',
    soundLabel:'Звук',
    fullscreenLabel:'Полный экран',
    pauseLabel:'Пауза',
    diagnosticsLabel:'Диагностика (F3)',
    uiScaleLabel:'Масштаб UI',
    languageLabel:'Язык',
    on:'Вкл',
    off:'Выкл',
    settingsTitle:'Настройки',
    // Campaign Story Chain
    campaignTitle:'Цепочка событий',
    campaignSub:'Проходите разные локации и выберите путь после IV главы. Любую пройденную главу можно переиграть, чтобы спасти павших, улучшить шмот или забрать вторую ветку.',
    chapterLabel:'Глава {n}',
    chapterStatusDone:'Пройдена',
    chapterStatusActive:'В процессе',
    chapterStatusReady:'Доступна',
    chapterStatusLocked:'Закрыта',
    chapterMeta:'{enemies} врагов · Ур. {min}–{max}',
    chapterMetaOpt:'{enemies} (+{opt}) · Ур. {min}–{max}',
    chapterPlay:'Начать главу',
    chapterContinue:'Продолжить главу',
    chapterReplay:'Переиграть главу',
    chapterApplyUpdate:'Применить новый отряд',
    chapterUpdatedHint:'Одна из прошлых глав обновлена — перезапустите эту главу, чтобы перенести новых выживших, шмот, реликвии и союзников.',
    chapterSurvivors:'Выжившие и шмот: {list}',
    chapterFallenNote:'Пали ранее (переиграйте, чтобы спасти): {list}',
    chapterFreedNote:'Освобождённые союзники: {list}',
    chapterRelicNote:'Реликвии склепа перенесены',
    chapterCarryNone:'Начало пути — переноса уровней и шмота ещё нет.',
    chapterBranchHint:'Пройдите 5A или 5B, чтобы открыть главу VI — или обе ветки, чтобы объединить реликвии и союзников.',
    chapterRewards:{
      relic:'Сундук реликвий (+2 шмота)',
      allies:'Освободит Стражника и Лучника'
    },
    chapterTitles:{
      ch1:'Пепелище',
      ch2:'Лесной тракт',
      ch3:'Каменные высоты',
      ch4:'Передовой лагерь',
      ch5a:'Забытый склеп',
      ch5b:'Горный перевал',
      ch6:'Чёрная цитадель'
    },
    chapterDesc:{
      ch1:'Компактная горящая улица. Бранор выходит один — выдержите натиск или падите, и из дыма появится скрытая подмога.',
      ch2:'Лесная развилка с патрулями и вестовым. Отряд из трёх героев держит тракт; в северном бору рыщут необязательные лютые волки.',
      ch3:'Скальные высоты с офицерами и шаманами на трёх подходах. К четвёрке героев присоединяется Знахарка.',
      ch4:'Штурм передового лагеря гоблинов с северо-западного хребта. Пятеро героев (со Старостой) против 15 врагов; в ущелье прячется необязательный тролль.',
      ch5a:'Каменное подземелье при свете жаровен. Скелеты и тёмные культисты охраняют Сундук реликвий, усиливающий шмот 2 героям к VI главе.',
      ch5b:'Горное ущелье под контролем гоблинов, лютых волков и пещерных троллей. Победа освободит Стражника (Роланда) и Лучника (Кирана) для VI главы.',
      ch6:'Огромная осада цитадели, где сходятся обе ветки. Смешанное войско, Капитан 6-го уровня, два Сундука реликвий и необязательные стражи.'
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
    unlockBranch:'Пройдите главу 5B («Горный перевал»), чтобы освободить',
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
      goblin:'Гоблин',
      skeleton:'Скелет',
      wolf:'Лютый волк',
      troll:'Пещерный тролль',
      cultist:'Тёмный культист',
      bandit:'Разбойник',
      orc:'Орк-громила',
      dknight:'Тёмный рыцарь',
      spider:'Пещерный паук',
      boss:'Босс'
    },
    weapons:{
      stick:'Палка',
      club:'Дубина',
      spikes:'Шипованная дубина',
      sword:'Короткий гоблинский меч',
      runeblade:'Рунный клинок',
      spear:'Копьё стражника',
      rapier:'Шпага',
      longbow:'Тисовый лук',
      warbow:'Боевой лук склепа',
      doll:'Плетёная кукла',
      stone:'Камни',
      sling:'Праща',
      bow:'Малый гоблинский лук',
      charm:'Гоблинский талисман',
      wand:'Гоблинский посох',
      hex:'Жезл склепа',
      cross:'Гоблинский крест',
      staff:'Посох деревенского мага',
      relicStaff:'Рунный посох',
      fangs:'Клыки',
      maul:'Дубина тролля'
    },
    shields:{
      kite:'Щит стражника',
      buckler:'Баклер',
      small:'Малый щит',
      medium:'Средний щит',
      tower:'Башенный щит'
    },
    armor:{
      mail:'Кольчуга стражника',
      helmet:'Гоблинский шлем',
      crown:'Рунный венец',
      leather:'Кожаный доспех'
    },
    sb:{
      title:'Режим песочницы',
      gold:'{n} з.',
      cleared:'Пройдено: Ур. {n}',
      levelBtn:'Ур. {n}',
      enterLevel:'В бой · Уровень {n}',
      rerollMap:'Пересоздать карту',
      resetSandbox:'Сбросить',
      confirmReset:'Сбросить прогресс песочницы, отряд, склад и золото?',
      hiddenHint:'Скрытый профиль карты · ? (раскрывается после победы)',
      tabMission:'Поход',
      tabSquad:'Отряд и снаряжение ({n})',
      tabStash:'Склад ({n})',
      tabTavern:'Таверна',
      tabShop:'Лавка',
      deployed:'В бою',
      reserve:'В резерве',
      deployedSummary:'Боевой отряд ({n})',
      manageSquad:'Настроить отряд →',
      missionTier:'Ожидаемый шмот: Тир {tier}',
      missionScale:{small:'Компактная карта',medium:'Средняя карта',large:'Большая карта',huge:'Огромная карта'},
      promoteBtn:'Саб-класс (Ур. 10)',
      promoteTitle:'Выбор продвинутого класса',
      promoteSub:'Повышение на 10-м уровне — открывает бонусы подкласса и 4-й навык.',
      equip:'Надеть',
      equipOn:'Надеть ({name})',
      unequip:'Снять',
      sell:'Продать +{n} з.',
      buy:'Купить {n} з.',
      hire:'Нанять {n} з.',
      refresh:'Обновить ({n} з.)',
      emptySlot:'Пусто',
      emptyStash:'Склад пуст. Выбивайте доспехи с гуманоидов и подбирайте их прямо на карте!',
      quickEquipTitle:'Доступно на складе',
      filterAll:'Всё',
      filterWeapons:'Оружие',
      filterArmor:'Доспехи',
      tierLabel:'Тир {t}',
      statHp:'Здоровье',
      statArmor:'Броня',
      statDmg:'Урон',
      statHeal:'Лечение',
      statCrit:'Крит',
      statHaste:'Темп',
      statNative:'Свой класс',
      statBlock:'Блок {n}%',
      statCleave:'Размах',
      statPierce:'Пробитие {n}%',
      statAura:'Аура +{arm} броня / +{haste}%',
      statSpell:'+{n}% магия',
      statsLine:'Здоровье {hp} · Броня {armor} · Урон {dmg} · Крит {crit}% · Темп {haste}% · Свой класс {match}/5',
      slots:{helmet:'Шлем',gloves:'Перчатки',boots:'Сапоги',greaves:'Поножи',chest:'Нагрудник'},
      weights:{heavy:'Латы',leather:'Кожа',cloth:'Ткань'},
      cats:{
        swordShield:'Меч и щит',twoHand:'Двуручник',spear:'Копейщик',
        bow:'Лучник',crossbow:'Арбалетчик',thrown:'Метатель',
        battleMage:'Боевой маг',healer:'Целитель',buffer:'Бафер (боевой монах)'
      },
      archetypes:{
        balanced:'Смешанная карта',
        swarm:'Орда мелких врагов',
        boss:'Охота на боссов',
        xp:'Обильный опыт',
        loot:'Трофейная карта и сундук',
        recruit:'Спасение героя',
        hardcore:'Хардкор-лабиринт'
      },
      resultHead:'Уровень {level} пройден · {type}',
      resultBody:'Награда: +{gold} з. · Вынесено предметов: {loot}',
      resultRecruit:' · Присоединился герой: {name} ({cls}, Ур. {level})!',
      levelTag:'Песочница · Ур. {n}',
      levelCleared:'Уровень {n} пройден',
      confirmResetLevel:'Начать этот уровень заново?',
      confirmResetLevelYes:'Повторить уровень',
      backToHub:'В лагерь песочницы',
      deployWarn:'Выберите хотя бы одного героя',
      squadFell:'Отряд пал',
      retryLevel:'Повторить уровень',
      defeatRewindHint:'Миссия не пройдена — при повторе время откатывается. Опыт, навыки, золото и подобранный лут закрепляются после победы.',
      xpLabel:'Опыт: {cur} / {need}',
      skillsLabel:'Изученные навыки',
      noSkills:'Навыки ещё не изучены (выбираются при повышении уровня в бою)',
      openStash:'Открыть склад →',
      extractedList:'Вынесено на Склад: {list}',
      nativeBadge:'★ Профильный',
      upgradeBadge:'▲ Лучше',
      emptySlotBadge:'▲ Пустой слот',
      equippedNow:'Сейчас: {item}',
      equippedEmpty:'Сейчас: Пусто',
      prefArmorLabel:'Профильная броня: {list}',
      weaponArmorHint:'Доспехи: {list}',
      filterNative:'★ Профильные',
      filterUpgrades:'▲ Лучше',
      stashHeroLabel:'Примерка для:',
      shopBuyerLabel:'Покупатель:',
      shopTierRule:'Тир лавки: {tier} (растёт каждые 5 ур. героя)',
      shopWeaponsTitle:'Оружие и профили класса',
      shopArmorsTitle:'Профильные доспехи ({list})',
      buyEquip:'Купить и надеть ({n} з.)',
      buyToStash:'На склад',
      clickSlotHint:'Нажмите на слот для фильтра склада',
      slotFilterClear:'Все слоты',
      sandboxSection:'Песочница',
      rerollCurrentMap:'Пересоздать карту Ур. {n}',
      resetProgressFull:'Сбросить прогресс песочницы',
      revealedMap:'Профиль карты: {type} · {theme} · Врагов: {enemies} (Ур. {levels})',
      themes:{forest:'Лес',highlands:'Предгорье',moor:'Пустошь',crypt:'Склеп',labyrinth:'Каменный лабиринт'}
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
export function tWeapon(key,lang=current){
  if(SANDBOX_WEAPONS[key])return lang==='ru'?SANDBOX_WEAPONS[key].nameRu:SANDBOX_WEAPONS[key].nameEn
  return dict(lang).weapons[key]||LOCALES[DEFAULT_LANG].weapons[key]||key
}
export function tSb(key,vars,lang=current){
  const parts=key.split('.')
  let v=dict(lang).sb,fb=LOCALES[DEFAULT_LANG].sb
  for(const p of parts){v=v?.[p];fb=fb?.[p]}
  let s=v??fb??key
  if(vars&&typeof s==='string'){
    for(const [k,val] of Object.entries(vars))s=s.replaceAll('{'+k+'}',String(val))
  }
  return s
}
export function tRole(role,lang=current){return dict(lang).roles[role]||LOCALES[DEFAULT_LANG].roles[role]||role}
export function tHeroClass(id,lang=current){return dict(lang).heroClass[id]||''}
export function tHeroFullClass(id,lang=current){return dict(lang).heroFullClass[id]||''}
export function tHeroBio(id,lang=current){return dict(lang).heroBio[id]||''}
export function tChapterTitle(id,lang=current){return dict(lang).chapterTitles[id]||id}
export function tChapterDesc(id,lang=current){return dict(lang).chapterDesc[id]||''}
export function tChapterReward(key,lang=current){return dict(lang).chapterRewards?.[key]||LOCALES[DEFAULT_LANG].chapterRewards?.[key]||''}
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
