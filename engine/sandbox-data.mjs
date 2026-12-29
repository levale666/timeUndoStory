// Sandbox mode core data: 9 weapon categories x 9 tiers (81 weapons),
// 5 armor slots x 3 weight classes x 9 tiers, 3 base classes -> 9 Level-10
// advanced subclasses, cross-class armor mechanics, and procedural names.

export const WEAPON_CATS=[
  'swordShield','twoHand','spear',
  'bow','crossbow','thrown',
  'battleMage','healer','buffer'
]
export const ARMOR_SLOTS=['helmet','gloves','boots','greaves','chest']
export const ARMOR_WEIGHTS=['heavy','leather','cloth']
export const PROMOTE_LEVEL=10

// Tier I..IX Roman numerals & multipliers
export const TIER_ROMAN=['','I','II','III','IV','V','VI','VII','VIII','IX']
const TIER_DMG=[0,1.00,1.24,1.52,1.84,2.22,2.66,3.16,3.74,4.42]
const TIER_ARMOR=[0,1,2,3,4,6,8,10,13,16]
const TIER_PRICE=[0,30,65,120,200,320,490,720,1040,1480]

// Base category templates (Tier 1 stats + combat profile)
export const CAT_SPEC={
  swordShield:{
    branch:'melee',mode:'melee',baseDmg:16,range:68,cycle:13,wind:4,cost:7,impact:.95,crit:.10,
    shield:{shot:.52,melee:.24,magic:.12},
    en:['Rusty Shortsword','Iron Arming Sword','Tempered Broadsword','Knightly Longsword','Steel Bastard Sword','Silvered Warblade','Runed Sentinel Blade','Obsidian Duelist Blade','Aegis Sovereign Blade'],
    ru:['Ржавый короткий меч','Железный меч и щит','Закалённый палаш','Рыцарский длинный меч','Стальной полуторник','Посеребрённый клинок','Рунный клинок стража','Обсидиановый меч','Клинок Владыки Эгиды']
  },
  twoHand:{
    branch:'melee',mode:'melee',baseDmg:27,range:78,cycle:18,wind:7,cost:12,impact:1.45,crit:.13,
    cleave:.45,defPenalty:.15,
    en:['Chipped Claymore','Iron Greataxe','Heavy Zweihander','Executioner Blade','Warhammer of Ash','Greatsword of Fury','Bloodsteel Cleaver','Titanbone Breaker','Worldsplitter Greatsword'],
    ru:['Зазубренный клеймор','Железная секира','Тяжёлый цвайхендер','Меч палача','Боевой молот пепла','Двуручник ярости','Кровавый колун','Крушитель титанов','Раскалыватель миров']
  },
  spear:{
    branch:'melee',mode:'melee',baseDmg:19,range:104,cycle:14,wind:4,cost:8,impact:1.35,crit:.11,
    stunBonus:.28,
    en:['Ashwood Spear','Iron Pike','Boar-Hunter Halberd','Guard Partisan','Steel Glaive','Cavalry Lance','Runed Halberd','Stormpiercer Pike','Valkyrie Sovereign Spear'],
    ru:['Ясеневое копьё','Железная пика','Охотничья алебарда','Протазан стражи','Стальная глефа','Кавалерийская пика','Рунная алебарда','Копьё Буревестника','Копьё Валькирии']
  },
  bow:{
    branch:'ranged',mode:'shot',baseDmg:15,range:415,cycle:12,wind:4,cost:6,impact:.78,crit:.15,
    en:['Short Hunting Bow','Ash Longbow','Yew Warbow','Recurve Stalker Bow','Horn Composite Bow','Elven Heartwood Bow','Shadowstring Longbow','Starfall Greatbow','Sovereign Windbow'],
    ru:['Охотничий лук','Ясеневый лук','Тисовый боевой лук','Изогнутый лук следопыта','Роговой составной лук','Лук сердцевины','Тенететивный лук','Звездопадный большой лук','Владычный лук ветра']
  },
  crossbow:{
    branch:'ranged',mode:'shot',baseDmg:24,range:385,cycle:20,wind:6,cost:9,impact:1.28,crit:.18,
    pierce:.40,
    en:['Light Arbalest','Iron Crossbow','Steel Windlass','Siege Crossbow','Repeating Arbalest','Heavy Bolt-Thrower','Runed Piercer','Dragonslayer Arbalest','Cataclysm Siegebow'],
    ru:['Лёгкий арбалет','Железный арбалет','Стальной воротный арбалет','Осадный арбалет','Тяжёлый самострел','Бронебойный арбалет','Рунный пробиватель','Арбалет драконоборца','Осадный арбалет катаклизма']
  },
  thrown:{
    branch:'ranged',mode:'shot',baseDmg:28,range:210,cycle:19,wind:6,cost:9,impact:1.38,crit:.16,
    en:['Sling Stones','Iron Darts','Barbed Javelins','Francisca Axes','Weighted War-Knives','Twin Throwing Axes','Runed Tomahawks','Whirlwind Chakrams','Thunderbolt War-Axes'],
    ru:['Метательные камни','Железные дротики','Зазубренные копья','Метательные топорики','Боевые метательные ножи','Парные боевые топоры','Рунные томагавки','Вихревые чакрамы','Громовые секиры']
  },
  battleMage:{
    branch:'magic',mode:'spell',baseDmg:26,range:225,cycle:24,wind:7,cost:14,impact:1.15,crit:.12,
    en:['Apprentice Wand','Oak Battle Staff','Ember Focus Rod','Stormglass Staff','Runic Arcana Staff','Voidflame Rod','Astral Conduit','Cataclysm Spire','Archmage Dominion Staff'],
    ru:['Жезл ученика','Дубовый боевой посох','Тлеющий жезл','Посох грозового стекла','Рунный посох тайны','Жезл пустотного огня','Астральный проводник','Шпиль катаклизма','Посох верховного архимага']
  },
  healer:{
    branch:'magic',mode:'heal',baseDmg:0,range:295,cycle:28,wind:5,cost:5,impact:0,crit:0,
    healBase:9,
    en:['Woven Effigy','Herbalist Totem','Willow Healing Rod','Sanctuary Censer','Silver Life-Charm','Sunbloom Relic','Grace Chalice Rod','Seraphic Staff','Lifebringer Scepter'],
    ru:['Плетёная кукла','Тотем травника','Ивовый жезл исцеления','Кадило святилища','Серебряный оберег жизни','Реликвия солнечного цвета','Жезл чаши благодати','Серафимский посох','Скипетр Дарителя Жизни']
  },
  buffer:{
    branch:'magic',mode:'spell',baseDmg:17,range:235,cycle:23,wind:6,cost:10,impact:.85,crit:.08,
    auraArmor:1,auraHaste:.08,
    en:['Runed Chime','Bronze Banner-Rod','Warden Bell-Staff','Oathkeeper Standard','Aegis Scepter','Valor Conduit','Crown Ward-Staff','Bastion Reliquary','Imperium Aura Scepter'],
    ru:['Рунный колокольчик','Бронзовый жезл знамени','Посох стража клятв','Штандарт стойкости','Скипетр эгиды','Проводник доблести','Посох венца защиты','Реликварий бастиона','Имперский скипетр аур']
  }
}

// Build all 81 sandbox weapons keyed as `sb_<cat>_<tier>` (tier 1..9)
export const SANDBOX_WEAPONS={}
export function sandboxWeaponKey(cat,tier){return `sb_${cat}_${tier}`}
export function parseSandboxWeapon(key){
  if(typeof key!=='string'||!key.startsWith('sb_'))return null
  const [,cat,tStr]=key.split('_')
  const tier=Number(tStr)
  if(!CAT_SPEC[cat]||!(tier>=1&&tier<=9))return null
  return {cat,tier}
}

for(const cat of WEAPON_CATS){
  const spec=CAT_SPEC[cat]
  for(let tier=1;tier<=9;tier++){
    const key=sandboxWeaponKey(cat,tier)
    const mult=TIER_DMG[tier]
    const damage=spec.baseDmg?Math.round(spec.baseDmg*mult):0
    const cycle=Math.max(8,Math.round(spec.cycle-(tier-1)*(cat==='crossbow'||cat==='thrown'?.35:.25)))
    const range=Math.round(spec.range+(tier-1)*(spec.mode==='melee'?1.8:spec.mode==='shot'?5:4))
    const crit=Math.min(.42,+(spec.crit+(tier-1)*.015).toFixed(3))
    const impact=+(spec.impact*(1+(tier-1)*.05)).toFixed(2)
    const healPower=spec.healBase?Math.round(spec.healBase*(1+(tier-1)*.34)):0
    const auraArmor=spec.auraArmor?Math.round(spec.auraArmor+(tier-1)*.85):0
    const auraHaste=spec.auraHaste?+Math.min(.32,spec.auraHaste+(tier-1)*.025).toFixed(3):0
    const shield=spec.shield?{
      shot:Math.min(.75,+(spec.shield.shot+(tier-1)*.028).toFixed(3)),
      melee:Math.min(.48,+(spec.shield.melee+(tier-1)*.026).toFixed(3)),
      magic:Math.min(.32,+(spec.shield.magic+(tier-1)*.022).toFixed(3))
    }:null
    SANDBOX_WEAPONS[key]={
      key,cat,tier,branch:spec.branch,
      name:spec.ru[tier-1],nameEn:spec.en[tier-1],nameRu:spec.ru[tier-1],
      damage,range,cycle,wind:spec.wind,cost:spec.cost,impact,crit,
      mode:spec.mode,ranged:spec.mode!=='melee',
      magic:['curse','spell','heal'].includes(spec.mode),
      cleave:spec.cleave||0,defPenalty:spec.defPenalty||0,
      stunBonus:spec.stunBonus||0,pierce:spec.pierce||0,
      healPower,auraArmor,auraHaste,shield,
      price:Math.round(TIER_PRICE[tier]*(cat==='twoHand'||cat==='battleMage'?1.12:1))
    }
  }
}

// 5 Armor Slots x 3 Weight Classes x 9 Tiers
const SLOT_WEIGHT={chest:1.0,greaves:.72,helmet:.62,boots:.52,gloves:.48}
const WEIGHT_ARMOR={heavy:1.45,leather:.92,cloth:.46}
const ARMOR_NAMES={
  en:{
    heavy:{
      helmet:['Iron Cap','Kettle Helm','Bascinet','Barbute','Great Helm','Knight Visor','Runed Sallet','Obsidian Helm','Sovereign Crown-Helm'],
      gloves:['Iron Mittens','Riveted Gauntlets','Plate Vambraces','Knight Gauntlets','Tempered Fists','Silvered Gauntlets','Runed Crushers','Obsidian Gauntlets','Titanplate Hands'],
      boots:['Iron Sabatons','Plated Greave-Boots','Steel Sollerets','Knight Sabatons','Heavy Warboots','Silvered Sabatons','Runed Stompers','Obsidian Sabatons','Bastion Warboots'],
      greaves:['Iron Cuisses','Steel Legplates','Plated Chausses','Knight Greaves','Tempered Legguards','Silvered Greaves','Runed Legplates','Obsidian Greaves','Sovereign Legplates'],
      chest:['Dented Hauberk','Half-Plate','Brigandine Plate','Knight Breastplate','Full Steel Cuirass','Silvered Plate','Runed Bastion Plate','Obsidian Armor','Imperium Full Plate']
    },
    leather:{
      helmet:['Hide Hood','Studded Cap','Ranger Cowl','Hardened Coif','Stalker Hood','Shadowleather Mask','Runed Cowl','Wyrmhide Hood','Nightstalker Crown'],
      gloves:['Hide Wraps','Archer Bracers','Studded Gloves','Hunter Grips','Swift Bracers','Shadow Grips','Runed Bracers','Wyrmhide Gloves','Phantom Grips'],
      boots:['Soft Moccasins','Trail Boots','Ranger Striders','Hardened Boots','Swiftstalker Boots','Shadowstep Boots','Runed Striders','Wyrmhide Boots','Windrunner Boots'],
      greaves:['Hide Trousers','Studded Leggings','Ranger Chaps','Reinforced Leggings','Stalker Greaves','Shadow Leggings','Runed Chaps','Wyrmhide Leggings','Phantom Greaves'],
      chest:['Tanned Jerkin','Studded Leather','Ranger Coat','Hardened Brigandine','Stalker Cuirass','Shadowleather Vest','Runed Jerkin','Wyrmhide Armor','Nightstalker Coat']
    },
    cloth:{
      helmet:['Linen Hood','Acolyte Cowl','Scholar Circlet','Runed Hood','Arcane Diadem','Astral Cowl','Mystic Tiara','Voidweave Hood','Archon Circlet'],
      gloves:['Cloth Wraps','Acolyte Sleeves','Scribe Gloves','Runed Cuffs','Arcane Handwraps','Astral Gloves','Mystic Silk Gloves','Voidweave Wraps','Archon Gloves'],
      boots:['Cloth Sandals','Acolyte Slippers','Scholar Shoes','Runed Slippers','Arcane Treads','Astral Boots','Mystic Walkers','Voidweave Shoes','Archon Treads'],
      greaves:['Linen Sash','Acolyte Skirt','Scholar Legwraps','Runed Robe-Tail','Arcane Legwraps','Astral Vestments','Mystic Leggings','Voidweave Tail','Archon Legwraps'],
      chest:['Apprentice Robe','Acolyte Vestment','Scholar Mantle','Runed Robe','Arcane Raiment','Astral Vestments','Mystic Regalia','Voidweave Mantle','Archon Sovereign Robe']
    }
  },
  ru:{
    heavy:{
      helmet:['Железная каска','Шлем-шапель','Бацинет','Барбют','Большой шлем','Рыцарский шлем','Рунный салад','Обсидиановый шлем','Шлем Владыки'],
      gloves:['Железные рукавицы','Клёпаные перчатки','Латные наручи','Рыцарские перчатки','Закалённые латы рук','Посеребрённые перчатки','Рунные рукавицы','Обсидиановые перчатки','Рукавицы титана'],
      boots:['Железные сабатоны','Латные сапоги','Стальные башмаки','Рыцарские сабатоны','Тяжёлые сапоги','Посеребрённые сабатоны','Рунные сапоги','Обсидиановые сабатоны','Сапоги бастиона'],
      greaves:['Железные поножи','Стальные набедренники','Латные поножи','Рыцарские поножи','Закалённые поножи','Посеребрённые поножи','Рунные поножи','Обсидиановые поножи','Поножи Владыки'],
      chest:['Мятая кираса','Полулаты','Бригантина','Рыцарский нагрудник','Полная стальная кираса','Посеребрённые латы','Рунные латы бастиона','Обсидиановый доспех','Имперские полные латы']
    },
    leather:{
      helmet:['Кожаный капюшон','Клёпаная шапка','Капюшон следопыта','Укреплённый койф','Капюшон охотника','Маска тени','Рунный капюшон','Капюшон виверны','Венец ночного охотника'],
      gloves:['Кожаные обмотки','Наручи лучника','Клёпаные перчатки','Перчатки охотника','Лёгкие наручи','Перчатки тени','Рунные наручи','Перчатки из чешуи','Призрачные перчатки'],
      boots:['Мягкие сапоги','Походные сапоги','Сапоги следопыта','Укреплённые сапоги','Быстрые сапоги','Сапоги шага тени','Рунные сапоги','Сапоги виверны','Сапоги бегущего с ветром'],
      greaves:['Кожаные поножи','Клёпаные штаны','Поножи следопыта','Усиленные поножи','Поножи охотника','Поножи тени','Рунные поножи','Поножи виверны','Призрачные поножи'],
      chest:['Дублёный камзол','Клёпаная кожа','Куртка следопыта','Укреплённый колет','Кираса охотника','Жилет тени','Рунный камзол','Доспех виверны','Плащ ночного охотника']
    },
    cloth:{
      helmet:['Льняной капюшон','Капюшон неофита','Обруч учёного','Рунный капюшон','Тайная диадема','Астральный капюшон','Мистическая тиара','Капюшон пустоты','Венец архонта'],
      gloves:['Тканевые обмотки','Рукава неофита','Перчатки писца','Рунные манжеты','Тайные перчатки','Астральные перчатки','Шёлковые перчатки','Обмотки пустоты','Перчатки архонта'],
      boots:['Тканевые туфли','Сандалии неофита','Башмаки учёного','Рунные туфли','Тайные сапоги','Астральные туфли','Мистические сапоги','Туфли пустоты','Сапоги архонта'],
      greaves:['Льняные полы','Одеяние неофита','Поножи учёного','Рунные полы мантии','Тайные поножи','Астральные облачения','Мистические поножи','Полы пустоты','Облачения архонта'],
      chest:['Роба ученика','Облачение неофита','Мантия учёного','Рунная роба','Тайное одеяние','Астральная мантия','Мистические регалии','Мантия пустоты','Верховная роба архонта']
    }
  }
}

export function makeArmorItem(slot,weight,tier){
  tier=Math.max(1,Math.min(9,tier))
  const armor=Math.max(1,Math.round(TIER_ARMOR[tier]*SLOT_WEIGHT[slot]*WEIGHT_ARMOR[weight]))
  const hp=weight==='heavy'?Math.round(tier*4*SLOT_WEIGHT[slot]):weight==='leather'?Math.round(tier*2*SLOT_WEIGHT[slot]):0
  const speed=weight==='leather'?+(0.014+tier*0.004).toFixed(3):weight==='heavy'?-(0.012*SLOT_WEIGHT[slot]):0
  const crit=weight==='leather'?+(0.008+tier*0.003).toFixed(3):0
  const spell=weight==='cloth'?+(0.025+tier*0.009).toFixed(3):0
  const haste=weight==='cloth'?+(0.014+tier*0.005).toFixed(3):weight==='leather'?+(0.010+tier*0.003).toFixed(3):0
  return {
    id:`ar_${slot}_${weight}_${tier}_${Math.floor(Math.random()*1e6)}`,
    kind:'armor',slot,weight,tier,
    nameEn:ARMOR_NAMES.en[weight][slot][tier-1],
    nameRu:ARMOR_NAMES.ru[weight][slot][tier-1],
    armor,hp,speed,crit,spell,haste,
    price:Math.round(TIER_PRICE[tier]*SLOT_WEIGHT[slot]*(weight==='heavy'?1.1:weight==='cloth'?.95:1))
  }
}
export function makeWeaponItem(cat,tier){
  tier=Math.max(1,Math.min(9,tier))
  const w=SANDBOX_WEAPONS[sandboxWeaponKey(cat,tier)]
  return {
    id:`wp_${cat}_${tier}_${Math.floor(Math.random()*1e6)}`,
    kind:'weapon',cat,tier,key:w.key,
    nameEn:w.nameEn,nameRu:w.nameRu,
    price:w.price
  }
}

// 3 Base Classes -> 9 Level-10 Advanced Subclasses
export const BASE_CLASSES={
  soldier:{
    id:'soldier',preferredWeight:'heavy',preferredBranch:'melee',
    unitKind:0,hp:128,speed:226,size:.85,
    startCat:'swordShield',
    portraits:[0,1],
    en:'Soldier',ru:'Солдат',
    subclasses:['sentinel','berserker','duelist'],
    skills:[
      ['power','Heavy Blow','Сила удара'],
      ['armor','Iron Skin','Железная кожа'],
      ['lead','Battle Cry','Боевой клич']
    ]
  },
  ranger:{
    id:'ranger',preferredWeight:'leather',preferredBranch:'ranged',
    unitKind:1,hp:94,speed:238,size:.81,
    startCat:'bow',
    portraits:[2,3,4],
    en:'Ranger',ru:'Стрелок',
    subclasses:['marksman','siege','skirmisher'],
    skills:[
      ['critical','Keen Eye','Меткий глаз'],
      ['reach','Long Shot','Дальнобойность'],
      ['stride','Light Step','Лёгкий шаг']
    ]
  },
  neophyte:{
    id:'neophyte',preferredWeight:'cloth',preferredBranch:'magic',
    unitKind:2,hp:88,speed:228,size:.81,
    startCat:'battleMage',
    portraits:[5,6,7],
    en:'Neophyte',ru:'Неофит',
    subclasses:['archmage','priest','warden'],
    skills:[
      ['sorcery','Destruction','Разрушение'],
      ['shock','Shock','Оглушение'],
      ['ward','Magic Ward','Защита от магии']
    ]
  }
}

// Weapon category -> native/preferred armor weights (weapon profiles available native armor!)
export const WEAPON_ARMOR_WEIGHTS={
  swordShield:['heavy'],
  twoHand:['heavy','leather'],
  spear:['heavy','leather'],
  bow:['leather'],
  crossbow:['leather','heavy'],
  thrown:['leather'],
  battleMage:['cloth'],
  healer:['cloth'],
  buffer:['leather','heavy']
}
export const CLASS_WEAPON_CATS={
  soldier:['swordShield','twoHand','spear'],
  ranger:['bow','crossbow','thrown'],
  neophyte:['battleMage','healer','buffer']
}
export function heroShopTier(hero){
  return Math.max(1,Math.min(9,1+Math.floor((hero?.level||1)/5)))
}
export function preferredWeightsFor(hero){
  const wCat=hero?.weapon?.cat||hero?.weaponItem?.cat||SANDBOX_WEAPONS[hero?.weapon?.key||hero?.key]?.cat||null
  const sub=hero?.subclass?SUBCLASSES[hero.subclass]:null
  const base=BASE_CLASSES[hero?.baseClass||'soldier']||BASE_CLASSES.soldier
  const list=wCat&&WEAPON_ARMOR_WEIGHTS[wCat]?WEAPON_ARMOR_WEIGHTS[wCat].slice():[base.preferredWeight]
  if(sub?.id==='warden'){
    if(!list.includes('heavy'))list.push('heavy')
    if(!list.includes('leather'))list.push('leather')
  }
  return list
}

// Weapon category determines combat/skill profile for magic casters (and cross-equipped magic weapons)
// so a Battle Mage never gets healer skills, a Healer never gets offensive nuke skills,
// and a Buffer gets pure support/aura skills.
export function sandboxHeroProfile(hero){
  const wCat=hero?.weapon?.cat||hero?.weaponItem?.cat||SANDBOX_WEAPONS[hero?.weapon?.key||hero?.key]?.cat||null
  if(wCat==='healer')return 'healer'
  if(wCat==='buffer')return 'buffer'
  if(wCat==='battleMage')return 'mage'
  const base=hero?.baseClass||hero?.profile||'soldier'
  return base==='neophyte'?'mage':base
}

export const SUBCLASSES={
  // Soldier promotions (Lv. 10)
  sentinel:{
    id:'sentinel',base:'soldier',unitKind:10,portrait:0,
    en:'Sentinel',ru:'Страж',
    descEn:'Shield Wall & Spear Mastery — bonus block, stun duration, and team shield aura.',
    descRu:'Строй щитов и мастерство копья — бонус блока, оглушения и аура щитов для отряда.',
    bonus:{hp:35,armor:4,skills:{wall:2,daze:2}},
    extraSkill:['wall','Shield Wall','Строй щитов']
  },
  berserker:{
    id:'berserker',base:'soldier',unitKind:8,portrait:1,
    en:'Berserker',ru:'Берсерк',
    descEn:'Two-Handed Fury — massive melee power, faster swings, and heavier cleave.',
    descRu:'Ярость двуручника — мощный урон в ближнем бою, ускоренные удары и сильный размах.',
    bonus:{hp:25,armor:0,skills:{power:2,speed:2}},
    extraSkill:['speed','Fury Swing','Яростный взмах']
  },
  duelist:{
    id:'duelist',base:'soldier',unitKind:11,portrait:4,
    en:'Duelist',ru:'Дуэлянт',
    descEn:'Fencing, Torment & Feast — parry incoming blows, trigger Torment (Q), heal on kills.',
    descRu:'Фехтование, Истязание (Q) и Жатва — парирование ударов, мощный выпад и отхил за убийства.',
    bonus:{hp:15,armor:1,skills:{fence:2,feast:1,pain:1}},
    extraSkill:['fence','Fencing','Фехтование']
  },
  // Ranger promotions (Lv. 10)
  marksman:{
    id:'marksman',base:'ranger',unitKind:9,portrait:2,
    en:'Marksman',ru:'Снайпер',
    descEn:'Deadly Longbow Mastery — huge crit chance, extended range, rapid fire.',
    descRu:'Мастер лука — высокий крит, огромная дальность и высокая скорострельность.',
    bonus:{hp:18,armor:1,skills:{critical:2,reach:2}},
    extraSkill:['speed','Rapid Volley','Беглый залп']
  },
  siege:{
    id:'siege',base:'ranger',unitKind:9,portrait:3,
    en:'Siege Arbalest',ru:'Осадный арбалетчик',
    descEn:'Armor-Piercing Bolts — heavy impact, stunning shots, ignores enemy armor.',
    descRu:'Бронебойные болты — сокрушительный удар, оглушение и пробитие брони.',
    bonus:{hp:28,armor:3,skills:{daze:2,critical:1}},
    extraSkill:['daze','Piercing Bolt','Пробивной болт']
  },
  skirmisher:{
    id:'skirmisher',base:'ranger',unitKind:1,portrait:4,
    en:'Skirmisher',ru:'Застрельщик',
    descEn:'Master Thrower — blistering movement speed, parry reflex, lethal close throws.',
    descRu:'Мастер метания — стремительный бег, уворот и сокрушительные броски вблизи.',
    bonus:{hp:22,armor:2,skills:{stride:2,fence:2}},
    extraSkill:['feast','Thrill of Hunt','Азарт охоты']
  },
  // Neophyte promotions (Lv. 10)
  archmage:{
    id:'archmage',base:'neophyte',unitKind:2,portrait:5,
    en:'Archmage',ru:'Архимаг',
    descEn:'Destructive Sorcery — amplified spell damage and frequent shock stuns.',
    descRu:'Разрушительная магия — усиленный урон заклинаний и частые оглушения молнией.',
    bonus:{hp:14,armor:1,skills:{sorcery:2,shock:2}},
    extraSkill:['shock','Arcane Shock','Магический шок']
  },
  priest:{
    id:'priest',base:'neophyte',unitKind:7,portrait:6,
    en:'High Priest',ru:'Верховный жрец',
    descEn:'Mass Grove Healing — heals the whole nearby squad and shields them with Prayer.',
    descRu:'Массовое исцеление отряда и защитная Молитва древу для союзников рядом.',
    bonus:{hp:22,armor:2,skills:{remedy:2,grove:2,prayer:1}},
    extraSkill:['grove','Mass Healing','Массовое лечение']
  },
  warden:{
    id:'warden',base:'neophyte',unitKind:10,portrait:7,
    en:'Aura Warden',ru:'Мастер аур',
    descEn:'Living Fortress — heavy armor affinity, boosts team armor, attack speed, and shield wall.',
    descRu:'Живая крепость — сродство с латами, усиливает броню, скорость атак и строй щитов отряда.',
    bonus:{hp:34,armor:4,skills:{prayer:2,lead:2,wall:1}},
    extraSkill:['prayer','Fortress Aura','Аура крепости']
  }
}

// Compute effective cross-class armor stats for a sandbox hero!
// Native weight class grants +25% armor & bonus effectiveness.
// Off-class armor creates meaningful tradeoffs:
// - Two-hander / Soldier in Leather -> faster attacks, higher crit, faster movement, lower flat armor
// - Buffer / Neophyte in Heavy Plate -> huge armor & HP ("fortress holding auras"), slower cast rate
export function computeArmorStats(hero){
  const base=BASE_CLASSES[hero.baseClass||'soldier']
  const sub=hero.subclass?SUBCLASSES[hero.subclass]:null
  const prefWeights=preferredWeightsFor(hero)
  const prefWeight=prefWeights[0]||base.preferredWeight
  const equipped=hero.armor||{}
  let flatArmor=sub?.bonus?.armor||0
  let bonusHp=sub?.bonus?.hp||0
  let speedMod=0,critMod=0,spellMod=0,hasteMod=0,castPenalty=0
  let matchedSlots=0,heavyCount=0,leatherCount=0,clothCount=0

  for(const slot of ARMOR_SLOTS){
    const item=equipped[slot]
    if(!item)continue
    const native=prefWeights.includes(item.weight)
    const mult=native?1.25:1.0
    if(native)matchedSlots++
    if(item.weight==='heavy')heavyCount++
    else if(item.weight==='leather')leatherCount++
    else if(item.weight==='cloth')clothCount++

    flatArmor+=item.armor*mult
    bonusHp+=Math.round(item.hp*mult)
    speedMod+=item.speed*(native?1.2:1.0)
    critMod+=item.crit*(native?1.2:1.0)
    spellMod+=item.spell*(native?1.25:1.0)
    hasteMod+=item.haste*(native?1.2:1.0)

    // Cross-class trade-offs (only when weight is NOT native to the hero's weapon/subclass!)
    if(!native&&item.weight==='heavy'&&base.id==='neophyte'){
      castPenalty+=.055
      speedMod-=.018
    }else if(!native&&item.weight==='heavy'&&base.id==='ranger'){
      speedMod-=.02
      hasteMod-=.015
    }
    // Leather on a melee soldier gives agile DPS synergy!
    if(item.weight==='leather'&&base.id==='soldier'){
      critMod+=.012
      hasteMod+=.015
    }
  }
  return {
    armor:Math.round(flatArmor),
    hp:bonusHp,
    speedMod:+Math.max(-.22,Math.min(.28,speedMod)).toFixed(3),
    critMod:+Math.min(.25,critMod).toFixed(3),
    spellMod:+spellMod.toFixed(3),
    hasteMod:+Math.max(-.28,Math.min(.30,hasteMod-castPenalty)).toFixed(3),
    matchedSlots,heavyCount,leatherCount,clothCount,prefWeight,prefWeights
  }
}

// Compare a candidate item against what `hero` currently wears (for native highlight & upgrade badges!)
export function evaluateItemForHero(hero,item){
  if(!hero||!item)return {isNative:false,isEmptySlot:false,isUpgrade:false,current:null,deltaArmor:0,deltaTier:0}
  const prefWeights=preferredWeightsFor(hero)
  const classCats=CLASS_WEAPON_CATS[hero.baseClass||'soldier']||[]
  if(item.kind==='weapon'){
    const isNative=classCats.includes(item.cat)
    const current=hero.weapon||null
    const curTier=current?.tier||0
    const isEmptySlot=!current
    const isUpgrade=isEmptySlot||(isNative&&item.tier>curTier)
    return {isNative,isEmptySlot,isUpgrade,current,deltaArmor:0,deltaTier:item.tier-curTier}
  }
  const isNative=prefWeights.includes(item.weight)
  const current=hero.armor?.[item.slot]||null
  const isEmptySlot=!current
  const effScore=(it)=>{
    if(!it)return 0
    const m=prefWeights.includes(it.weight)?1.25:1
    return (it.armor||0)*m+(it.hp||0)*.18*m+(it.crit||0)*25+(it.spell||0)*20+(it.haste||0)*15+(it.tier||1)*.45
  }
  const effArmor=(it)=>it?Math.round((it.armor||0)*(prefWeights.includes(it.weight)?1.25:1)):0
  const newScore=effScore(item),curScore=effScore(current)
  const isUpgrade=isEmptySlot||(newScore>curScore+0.05)
  return {
    isNative,isEmptySlot,isUpgrade,current,
    deltaArmor:effArmor(item)-effArmor(current),
    deltaTier:(item.tier||1)-(current?.tier||0)
  }
}

// Procedural fantasy name generator for Sandbox heroes (deterministic by seed, gender-matched to portrait)
const FIRST_EN=['Alaric','Bram','Corin','Darian','Edric','Faelan','Garrick','Haldor','Ivor','Joren','Kael','Leoric','Marek','Nolan','Orin','Perrin','Rowan','Soren','Torin','Vance',
  'Aelira','Bryn','Cora','Dahlia','Elara','Freya','Gwen','Helena','Isolde','Jora','Kira','Lyra','Mira','Nadia','Orla','Petra','Rhea','Sera','Talia','Vesper']
const LAST_EN=['Ashford','Blackwood','Crowley','Dunmore','Elder','Falk','Grimshaw','Hawthorne','Ironwood','Kestrel','Locke','Mercer','North','Oakhart','Pyke','Ravens','Stone','Thorn','Vane','Winter']
const FIRST_RU=['Аларик','Брам','Корин','Дариан','Эдрик','Фаэлан','Гаррик','Хальдор','Ивор','Йорен','Каэль','Леорик','Марек','Нолан','Орин','Перрин','Рован','Сорен','Торин','Вэнс',
  'Аэлира','Брин','Кора','Далия','Элара','Фрейя','Гвен','Хелена','Изольда','Йора','Кира','Лира','Мира','Надя','Орла','Петра','Рея','Сера','Талия','Веспер']
const LAST_RU_M=['Пепельный','Чернолес','Воронов','Дунмор','Старший','Фальк','Мрачный','Терновник','Железнодуб','Сокол','Локк','Мерсер','Северный','Дубосерд','Пайк','Вран','Каменный','Шип','Вэйн','Зимний']
const LAST_RU_F=['Пепельная','Чернолес','Воронова','Дунмор','Старшая','Фальк','Мрачная','Терновник','Железнодуб','Сокол','Локк','Мерсер','Северная','Дубосерд','Пайк','Вран','Каменная','Шип','Вэйн','Зимняя']

export function generateHeroName(seed,lang='en',gender=null){
  const n=(seed>>>0)
  const fIdx=gender==='m'?(n%20):gender==='f'?(20+(n%20)):(n%FIRST_EN.length)
  const female=fIdx>=20
  const lIdx=((Math.imul(n,1664525)+1013904223)>>>0)%LAST_EN.length
  if(lang==='ru')return `${FIRST_RU[fIdx]} ${(female?LAST_RU_F:LAST_RU_M)[lIdx]}`
  return `${FIRST_EN[fIdx]} ${LAST_EN[lIdx]}`
}
export function generateHeroNamePair(seed,gender=null){
  return {en:generateHeroName(seed,'en',gender),ru:generateHeroName(seed,'ru',gender)}
}
