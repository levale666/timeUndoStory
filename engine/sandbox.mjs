// Sandbox progression state: unlimited hero roster, tavern recruitment,
// merchant shop, stash/inventory, cross-class equipment, Level-10 subclass
// promotion, endless difficulty levels, rerolling, and post-battle extraction.
import {BASE_CLASSES,SUBCLASSES,WEAPON_CATS,ARMOR_SLOTS,ARMOR_WEIGHTS,PROMOTE_LEVEL,
  SANDBOX_WEAPONS,CLASS_WEAPON_CATS,sandboxWeaponKey,sandboxHeroProfile,preferredWeightsFor,heroShopTier,
  makeWeaponItem,makeArmorItem,computeArmorStats,generateHeroNamePair} from './sandbox-data.mjs'
import {buildSandboxMap} from './sandbox-map.mjs'
import {outfit} from './gear.mjs'
import {HP_STEP,skillBranchesFor} from './heroes.mjs'

function nextSeed(s){return (Math.imul((s>>>0)||1,1664525)+1013904223)>>>0}

// Atlas rows run in pairs (men, women), ten columns each.
const PORTRAIT_VERSION=1
const PORTRAIT_START={soldier:0,ranger:20,neophyte:40}

function pickPortrait(cls,seed,counts,gender=null){
  const start=PORTRAIT_START[cls]+(gender==='f'?10:0)
  const size=gender?10:20
  const offset=((seed^(seed>>>16))>>>0)%size
  let best=start+offset
  if(!counts)return best
  for(let i=1;i<size;i++){
    const id=start+(offset+i)%size
    if(counts[id]<counts[best])best=id
  }
  counts[best]++
  return best
}

function portraitCounts(roster){
  const counts=Array(60).fill(0)
  for(const hero of roster)counts[hero.portrait]++
  return counts
}

export function migrateSandboxPortraits(sb){
  if(sb.portraitVersion===PORTRAIT_VERSION)return false
  const counts=portraitCounts([])
  const byUid=new Map()
  function update(hero){
    if(hero.uid&&byUid.has(hero.uid)){
      hero.portrait=byUid.get(hero.uid)
      return
    }
    // In legacy saves the name was generated from the original portrait,
    // even when a promotion showed a different face in the UI.
    const gender=hero.portrait===4||hero.portrait===6?'f':'m'
    const seed=Number(hero.uid?.split('_')[1])||nextSeed(byUid.size+1)
    hero.portrait=pickPortrait(hero.baseClass,seed,counts,gender)
    if(hero.uid)byUid.set(hero.uid,hero.portrait)
  }
  for(const hero of sb.roster)update(hero)
  for(const offer of sb.tavern||[])update(offer.hero)
  for(const level of Object.values(sb.levels||{})){
    for(const hero of level.story?.roster||[])update(hero)
  }
  sb.portraitVersion=PORTRAIT_VERSION
  return true
}

export function createSandboxHero(baseClass,level=1,seed=Math.floor(Math.random()*4294967296),tier=1,weaponCat=null,counts=null){
  const spec=BASE_CLASSES[baseClass]||BASE_CLASSES.soldier
  const cat=weaponCat||spec.startCat
  const portrait=pickPortrait(spec.id,seed,counts)
  const gender=portrait%20>=10?'f':'m'
  const names=generateHeroNamePair(seed,gender,spec.id)
  const weapon=makeWeaponItem(cat,Math.max(1,Math.min(9,tier)))
  const startWeight=preferredWeightsFor({baseClass:spec.id,weapon})[0]||spec.preferredWeight
  const chest=makeArmorItem('chest',startWeight,Math.max(1,Math.min(9,tier)))
  const hero={
    uid:`h_${seed}_${Math.floor(Math.random()*1e5)}`,
    baseClass:spec.id,
    subclass:null,
    names,
    portrait,
    level:Math.max(1,level),
    xp:0,
    skills:{},
    weapon,
    armor:{helmet:null,gloves:null,boots:null,greaves:null,chest},
    deployed:true
  }
  return hero
}

export function heroUnitKind(hero){
  if(hero.subclass&&SUBCLASSES[hero.subclass])return SUBCLASSES[hero.subclass].unitKind
  if(hero.weapon?.cat==='healer')return 7
  return BASE_CLASSES[hero.baseClass]?.unitKind??0
}
export function heroPortraitIndex(hero){
  return hero.portrait??0
}

export function rollTavern(sb){
  const list=[]
  const counts=portraitCounts(sb.roster)
  let s=nextSeed(sb.seed^(sb.highestCleared*7919+sb.roster.length*131))
  const classes=['soldier','ranger','neophyte']
  for(let i=0;i<6;i++){
    s=nextSeed(s+i*97)
    const cls=classes[i%3]
    const cats=CLASS_WEAPON_CATS[cls]
    const wCat=cats[(s>>>5)%cats.length]
    const hLvl=Math.max(1,Math.min(Math.max(1,sb.highestCleared),1+Math.floor(s%Math.max(1,Math.ceil((sb.highestCleared+1)/2)))))
    const tier=Math.max(1,Math.min(9,Math.ceil(hLvl/2)))
    const candidate=createSandboxHero(cls,hLvl,s,tier,wCat,counts)
    const cost=Math.round((50+hLvl*30+(tier-1)*20)/10)*10
    list.push({id:`tav_${i}_${s}`,hero:candidate,cost})
  }
  sb.seed=s
  sb.tavern=list
  return list
}

// Deterministic class-tailored Shop catalog for a selected hero (no random junk!).
// Tier = 1 + floor(hero.level / 5), offering all 3 weapon profiles of their class
// plus all 5 armor slots matching their current weapon's preferred armor weight(s).
export function shopCatalogForHero(hero){
  if(!hero)return {tier:1,weapons:[],armors:[],prefWeights:['heavy']}
  const tier=heroShopTier(hero)
  const cats=CLASS_WEAPON_CATS[hero.baseClass||'soldier']||CLASS_WEAPON_CATS.soldier
  const markup=1.35
  const weapons=cats.map(cat=>{
    const item=makeWeaponItem(cat,tier)
    item.id=`cat_w_${cat}_${tier}`
    return {item,cost:Math.round(item.price*markup/5)*5}
  })
  const prefWeights=preferredWeightsFor(hero)
  const armors=[]
  for(const weight of prefWeights){
    for(const slot of ARMOR_SLOTS){
      const item=makeArmorItem(slot,weight,tier)
      item.id=`cat_a_${slot}_${weight}_${tier}`
      armors.push({item,cost:Math.round(item.price*markup/5)*5})
    }
  }
  return {tier,weapons,armors,prefWeights}
}

export function heroTalentBudget(hero){
  if(!hero)return {earned:0,spent:0,free:0,innate:{}}
  const earned=Math.max(0,(hero.level||1)-1)
  const innate=hero.subclass&&SUBCLASSES[hero.subclass]?.bonus?.skills
    ?{...SUBCLASSES[hero.subclass].bonus.skills}:{}
  const skills=hero.skills||{}
  let spent=0
  for(const [k,v] of Object.entries(skills)){
    const base=innate[k]||0
    if(v>base)spent+=v-base
  }
  return {earned,spent,free:Math.max(0,earned-spent),innate}
}

export function heroAvailableBranches(hero){
  if(!hero)return []
  return skillBranchesFor({profile:sandboxHeroProfile(hero),subclass:hero.subclass})
}

export function allocateHeroTalent(sb,heroUid,skillKey){
  const hero=sb.roster.find(h=>h.uid===heroUid)
  if(!hero)return false
  const {free}=heroTalentBudget(hero)
  if(free<=0)return false
  const branches=heroAvailableBranches(hero)
  if(!branches.some(b=>b[0]===skillKey))return false
  hero.skills=hero.skills||{}
  hero.skills[skillKey]=(hero.skills[skillKey]||0)+1
  return true
}

export function resetHeroTalents(sb,heroUid){
  const hero=sb.roster.find(h=>h.uid===heroUid)
  if(!hero)return false
  const {innate}=heroTalentBudget(hero)
  hero.skills={...innate}
  return true
}

export function wouldChangeWeaponProfile(hero,weaponItem){
  if(!hero||!weaponItem||weaponItem.kind!=='weapon')return null
  const oldProfile=sandboxHeroProfile(hero)
  const newProfile=sandboxHeroProfile({...hero,weapon:weaponItem})
  if(oldProfile===newProfile)return null
  const {spent}=heroTalentBudget(hero)
  return {oldProfile,newProfile,oldCat:hero.weapon?.cat||null,newCat:weaponItem.cat,spent}
}

export function buyCatalogItem(sb,heroUid,templateItem,cost,equipNow=true,autoResetTalents=false){
  if(!sb||!templateItem||sb.gold<cost)return null
  sb.gold-=cost
  const fresh=templateItem.kind==='weapon'
    ?makeWeaponItem(templateItem.cat,templateItem.tier)
    :makeArmorItem(templateItem.slot,templateItem.weight,templateItem.tier)
  sb.stash.push(fresh)
  if(equipNow&&heroUid)equipStashItem(sb,heroUid,fresh.id,autoResetTalents)
  return fresh
}

export function rollShop(sb){
  const list=[]
  let s=nextSeed(sb.seed^(sb.highestCleared*3571+17))
  const maxTier=Math.max(1,Math.min(9,Math.ceil((sb.highestCleared+1)/2)))
  // Shop sells weapons & armor up to current tier at a 1.35x markup (looting maps is much more profitable!)
  for(let i=0;i<6;i++){
    s=nextSeed(s+i*53)
    const cat=WEAPON_CATS[s%WEAPON_CATS.length]
    const tier=Math.max(1,maxTier-(i<2?0:s%2))
    const item=makeWeaponItem(cat,tier)
    list.push({id:`sh_w_${i}_${s}`,item,cost:Math.round(item.price*1.38)})
  }
  for(let i=0;i<6;i++){
    s=nextSeed(s+i*71)
    const slot=ARMOR_SLOTS[i%ARMOR_SLOTS.length]
    const weight=ARMOR_WEIGHTS[(s>>>3)%ARMOR_WEIGHTS.length]
    const tier=Math.max(1,maxTier-(i<2?0:s%2))
    const item=makeArmorItem(slot,weight,tier)
    list.push({id:`sh_a_${i}_${s}`,item,cost:Math.round(item.price*1.38)})
  }
  sb.seed=s
  sb.shop=list
  return list
}

export function emptySandbox(seed=Math.floor(Math.random()*4294967296)){
  let s=seed>>>0||12345
  const h0=createSandboxHero('soldier',1,s=nextSeed(s))
  const h1=createSandboxHero('ranger',1,s=nextSeed(s))
  const h2=createSandboxHero('neophyte',1,s=nextSeed(s))
  const sb={
    portraitVersion:PORTRAIT_VERSION,
    seed:s,
    gold:120,
    highestCleared:0,
    currentLevel:1,
    roster:[h0,h1,h2],
    stash:[],
    tavern:[],
    shop:[],
    levels:{},
    lastResult:null
  }
  rollTavern(sb)
  rollShop(sb)
  ensureSandboxLevel(sb,1,false)
  return sb
}

export function ensureSandboxLevel(sb,level,reroll=false){
  level=Math.max(1,Math.min(sb.highestCleared+1,level))
  sb.currentLevel=level
  const cur=sb.levels[level]
  if(!cur||reroll){
    sb.seed=nextSeed(sb.seed^(level*2654435761))
    const map=buildSandboxMap(level,sb.seed)
    sb.levels[level]={level,seed:sb.seed,cleared:Boolean(cur?.cleared),revealed:false,story:null,map}
  }
  return sb.levels[level]
}

export function hireFromTavern(sb,offerId){
  const idx=sb.tavern.findIndex(o=>o.id===offerId)
  if(idx<0)return false
  const offer=sb.tavern[idx]
  if(sb.gold<offer.cost)return false
  sb.gold-=offer.cost
  sb.roster.push(offer.hero)
  sb.tavern.splice(idx,1)
  return offer.hero
}

export function buyFromShop(sb,offerId){
  const idx=sb.shop.findIndex(o=>o.id===offerId)
  if(idx<0)return false
  const offer=sb.shop[idx]
  if(sb.gold<offer.cost)return false
  sb.gold-=offer.cost
  sb.stash.push(offer.item)
  sb.shop.splice(idx,1)
  return offer.item
}

export function sellStashItem(sb,itemId){
  const idx=sb.stash.findIndex(x=>x.id===itemId)
  if(idx<0)return 0
  const item=sb.stash[idx]
  const value=Math.max(8,Math.round((item.price||20)*.48))
  sb.stash.splice(idx,1)
  sb.gold+=value
  return value
}

export function equipStashItem(sb,heroUid,itemId,autoResetTalents=false){
  const hero=sb.roster.find(h=>h.uid===heroUid)
  const idx=sb.stash.findIndex(x=>x.id===itemId)
  if(!hero||idx<0)return false
  const item=sb.stash[idx]
  sb.stash.splice(idx,1)
  if(item.kind==='weapon'){
    const switched=wouldChangeWeaponProfile(hero,item)
    if(hero.weapon)sb.stash.push(hero.weapon)
    hero.weapon=item
    if(autoResetTalents&&switched)resetHeroTalents(sb,hero.uid)
  }else if(item.kind==='armor'&&ARMOR_SLOTS.includes(item.slot)){
    const prev=hero.armor[item.slot]
    if(prev)sb.stash.push(prev)
    hero.armor[item.slot]=item
  }else{
    sb.stash.push(item)
    return false
  }
  return true
}

export function unequipHeroSlot(sb,heroUid,slot){
  const hero=sb.roster.find(h=>h.uid===heroUid)
  if(!hero||!ARMOR_SLOTS.includes(slot))return false
  const prev=hero.armor[slot]
  if(!prev)return false
  hero.armor[slot]=null
  sb.stash.push(prev)
  return true
}

export function toggleHeroDeploy(sb,heroUid){
  const hero=sb.roster.find(h=>h.uid===heroUid)
  if(!hero)return false
  const deployedCount=sb.roster.filter(h=>h.deployed).length
  if(hero.deployed&&deployedCount<=1)return false // Keep at least 1 hero deployed
  hero.deployed=!hero.deployed
  return true
}

export function promoteSandboxHero(sb,heroUid,subclassId){
  const hero=sb.roster.find(h=>h.uid===heroUid)
  const sub=SUBCLASSES[subclassId]
  if(!hero||!sub||hero.subclass||hero.level<PROMOTE_LEVEL||sub.base!==hero.baseClass)return false
  hero.subclass=sub.id
  hero.skills=hero.skills||{}
  for(const [k,v] of Object.entries(sub.bonus?.skills||{})){
    hero.skills[k]=(hero.skills[k]||0)+v
  }
  return true
}

// Convert deployed Sandbox heroes + current level map into a battle `story` object
// compatible with world.mjs (arbitrary squad size, no hero count limit!).
export function createSandboxStory(sb,level=sb.currentLevel,freshMap=false){
  const lv=ensureSandboxLevel(sb,level,freshMap)
  const active=sb.roster.filter(h=>h.deployed)
  const squad=active.length?active:[sb.roster[0]]
  const map=lv.map
  const sandboxRoster=squad.map((h,i)=>{
    const base=BASE_CLASSES[h.baseClass]||BASE_CLASSES.soldier
    const stats=computeArmorStats(h)
    const wKey=h.weapon?.key||sandboxWeaponKey(base.startCat,1)
    const wDef=SANDBOX_WEAPONS[wKey]
    const angle=(i/Math.max(1,squad.length))*Math.PI*2
    const rad=squad.length>1?45+Math.floor(i/6)*38:0
    const ox=Math.round(Math.cos(angle)*rad),oy=Math.round(Math.sin(angle)*rad*.68)
    // The equipped focus is used by mend(). Only the other hand can attack.
    const gear=outfit(wKey,{
      shield:wDef?.shield?(wDef.tier>=7?'tower':wDef.tier>=5?'kite':wDef.tier>=3?'medium':'small'):null,
      helmet:h.armor?.helmet?'helmet':null,
      leather:Boolean(h.armor?.chest&&h.armor.chest.weight!=='cloth')
    })
    return {
      uid:h.uid,
      kind:heroUnitKind(h),
      x:1220+ox,y:3210+oy,
      name:h.names.ru,
      names:h.names,
      profile:sandboxHeroProfile(h),
      baseClass:h.baseClass,
      subclass:h.subclass,
      portrait:heroPortraitIndex(h),
      sandboxPortrait:true,
      hp:base.hp+stats.hp,
      speed:Math.round(base.speed*(1+stats.speedMod)),
      size:base.size,
      key:wKey,
      gear,
      armorPieces:structuredClone(h.armor||{}),
      armorStats:stats,
      weaponItem:h.weapon?{...h.weapon}:null
    }
  })
  const carryOver={}
  squad.forEach((h,i)=>{
    carryOver[i]={level:h.level,xp:h.xp,skills:{...(h.skills||{})},gear:sandboxRoster[i].gear}
  })
  const unlocked=sandboxRoster.map(()=>true)
  const story={
    mode:'sandbox',
    chapter:'sandbox',
    sandboxLevel:level,
    map,
    roster:sandboxRoster,
    names:sandboxRoster.map(r=>r.names.ru),
    namesEn:sandboxRoster.map(r=>r.names.en),
    allowed:unlocked.slice(),
    fallenBefore:sandboxRoster.map(()=>false),
    unlockRules:sandboxRoster.map((_,i)=>({id:i,type:'start'})),
    carryOver,
    pool:sandboxRoster.length,
    previousPool:sandboxRoster.length,
    unlocked,
    previousUnlocked:unlocked.slice(),
    deaths:0,peakKills:0,peakTicks:0,layer:0,
    tracks:[],status:[],kills:0,requiredKills:0,ticks:0,won:false
  }
  lv.story=story
  return story
}

function sameTraining(hero,desc,carry){
  const current=hero.skills||{},prior=carry?.skills||{}
  return hero.subclass===desc.subclass&&sandboxHeroProfile(hero)===desc.profile&&
    Object.keys(current).length===Object.keys(prior).length&&
    Object.keys(current).every(k=>current[k]===prior[k])
}

// Do not replace the loadout under a recording when the party changes in town.
export function changedSquad(sb,story){
  const party=sb.roster.filter(h=>h.deployed)
  if(!party.length)party.push(sb.roster[0])
  if(!story?.roster||!story.carryOver)return true
  return party.length!==story.roster.length||party.some((h,i)=>{
    const r=story.roster[i],base=story.carryOver[i]
    return !base||h.uid!==r.uid||h.weapon?.key!==r.key||!sameTraining(h,r,base)||
      h.level!==base.level||h.xp!==base.xp||
      ARMOR_SLOTS.some(slot=>h.armor?.[slot]?.id!==r.armorPieces?.[slot]?.id)
  })
}

// 1314 and earlier copied healers into two slots, including saved battle snapshots.
export function migrateHealingFocus(story){
  if(!story?.roster)return false
  let changed=false
  for(const [id,r] of story.roster.entries()){
    if(SANDBOX_WEAPONS[r.key]?.mode!=='heal')continue
    for(const g of [r.gear,story.carryOver?.[id]?.gear,story.status?.[id]?.gear]){
      if(!g||g.doll===r.key&&g.ranged==null&&g.melee==='stick')continue
      Object.assign(g,{doll:r.key,ranged:null,melee:'stick'})
      changed=true
    }
  }
  if(changed&&story.ticks>0)story.legacyDollTicks=story.ticks
  return changed
}

// Apply battle results back to Sandbox progression when a Sandbox battle is WON!
export function applySandboxVictory(sb,wonStory){
  if(!wonStory?.won)return null
  const level=wonStory.sandboxLevel||sb.currentLevel
  const lv=sb.levels[level]
  const meta=wonStory.map?.meta||{level,archetype:'balanced',goldReward:60+level*35,tier:1}
  const lootExtracted=[]
  let leveledUp=[]
  const rosterRef=wonStory.roster||[]

  rosterRef.forEach((desc,i)=>{
    const st=wonStory.status?.[i]
    const hero=sb.roster.find(h=>h.uid===desc.uid)
    if(!hero||!st)return
    // Heroes never get permanently stuck dead in Sandbox — if the map is won, everyone returns!
    // Survivors & participants keep all earned levels, XP, skills, and physically picked-up loot!
    if(st.level>hero.level)leveledUp.push({uid:hero.uid,names:hero.names,level:st.level})
    hero.level=Math.max(hero.level,st.level||hero.level)
    hero.xp=st.xp??hero.xp
    // An old recording may belong to another weapon profile. Keep town
    // choices and leave newly earned points free when the player retrained.
    if(sameTraining(hero,desc,wonStory.carryOver?.[i]))hero.skills={...hero.skills,...(st.skills||{})}
    if(Array.isArray(st.bag))lootExtracted.push(...st.bag)
  })
  const sweep=wonStory.sweep
  if(sweep)lootExtracted.push(...sweep.items)
  // Identical kills on repeated clears can yield the same replay-local id.
  const ids=new Set(sb.stash.map(item=>item.id))
  for(const h of sb.roster){
    ids.add(h.weapon?.id)
    for(const item of Object.values(h.armor||{}))ids.add(item?.id)
  }
  for(const item of lootExtracted){
    let id=item.id,n=1
    while(ids.has(id))id=item.id+'_'+n++
    ids.add(id)
    sb.stash.push({...item,id})
  }

  // Reward gold
  const goldEarned=meta.goldReward||Math.round(55+level*38)
  sb.gold+=goldEarned

  // Recruit archetype grants a free hero of the map's level!
  let recruited=null
  if(meta.archetype==='recruit'){
    sb.seed=nextSeed(sb.seed^level*919)
    const cls=['soldier','ranger','neophyte'][sb.seed%3]
    recruited=createSandboxHero(cls,level,sb.seed,Math.max(1,Math.min(9,meta.tier||1)),null,portraitCounts(sb.roster))
    recruited.deployed=false
    sb.roster.push(recruited)
  }

  if(lv){lv.cleared=true;lv.revealed=true;lv.story=null}
  const firstClear=level>sb.highestCleared
  if(firstClear)sb.highestCleared=level
  // Refresh tavern & shop stock after every cleared map!
  rollTavern(sb)
  rollShop(sb)
  // Prepare next level automatically if unlocked
  if(firstClear)ensureSandboxLevel(sb,level+1,false)

  sb.lastResult={
    level,archetype:meta.archetype,theme:meta.theme,
    goldEarned,lootCount:lootExtracted.length,loot:lootExtracted.slice(0,12),
    recruited:recruited?{names:recruited.names,baseClass:recruited.baseClass,level:recruited.level}:null,
    leveledUp,firstClear,afterBattle:sweep?.items.length||0,chests:wonStory.chestsOpened?.length||0
  }
  return sb.lastResult
}
