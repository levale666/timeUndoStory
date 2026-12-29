// Directed branching event-chain campaign graph (6 chapters, 7 nodes with
// a fork after Chapter 4 into 5A Crypt [Relic Chest] and 5B Mountain Pass
// [Frees Guard & Archer], both converging into Chapter 6 Black Citadel).
import {ROSTER,UNLOCKS,namesFor,isUnlocked,normalizeStory} from './heroes.mjs'
import {buildMap} from './company.mjs'
import {RELICS} from './gear.mjs'

export const CHAPTERS=[
  {
    id:'ch1',index:1,code:'I',next:['ch2'],parents:[],pos:{x:8,y:52},
    enemies:6,optional:0,levels:[1,2],biome:'surface',
    heroes:[0,1],start:[0],
    customUnlocks:{1:{id:1,type:'deathOrTime',deaths:1,ticks:25*30}},
    seedSalt:0x101
  },
  {
    id:'ch2',index:2,code:'II',next:['ch3'],parents:['ch1'],pos:{x:24,y:34},
    enemies:9,optional:2,levels:[1,3],biome:'surface',
    heroes:[0,1,2],start:[0,1,2],
    seedSalt:0x202
  },
  {
    id:'ch3',index:3,code:'III',next:['ch4'],parents:['ch2'],pos:{x:40,y:62},
    enemies:12,optional:2,levels:[2,4],biome:'surface',
    heroes:[0,1,2,3],start:[0,1,2],
    seedSalt:0x303
  },
  {
    id:'ch4',index:4,code:'IV',next:['ch5a','ch5b'],parents:['ch3'],pos:{x:56,y:48},
    enemies:15,optional:1,levels:[2,4],biome:'surface',
    heroes:[0,1,2,3,4],start:[0,1,2,3],
    seedSalt:0x404
  },
  {
    id:'ch5a',index:5,code:'VA',next:['ch6'],parents:['ch4'],pos:{x:74,y:24},
    enemies:12,optional:1,levels:[3,5],biome:'crypt',reward:'relic',
    heroes:[0,1,2,3,4],start:[0,1,2,3,4],
    seedSalt:0x5a5
  },
  {
    id:'ch5b',index:5,code:'VB',next:['ch6'],parents:['ch4'],pos:{x:74,y:74},
    enemies:14,optional:2,levels:[3,5],biome:'surface',reward:'allies',frees:[5,6],
    heroes:[0,1,2,3,4],start:[0,1,2,3,4],
    seedSalt:0x5b5
  },
  {
    id:'ch6',index:6,code:'VI',next:[],parents:['ch5a','ch5b'],pos:{x:92,y:48},
    enemies:22,optional:4,levels:[3,6],biome:'surface',
    heroes:[0,1,2,3,4,5,6,7],start:[0,1,2,3,4],
    customUnlocks:{
      5:{id:5,type:'branch',branch:'ch5b'},
      6:{id:6,type:'branch',branch:'ch5b'},
      7:{id:7,type:'killsAndTime',kills:12,ticks:110*30,pct:55}
    },
    seedSalt:0x606
  }
]
export const CHAPTER_MAP=Object.fromEntries(CHAPTERS.map(c=>[c.id,c]))

export function chapterById(id){return CHAPTER_MAP[id]||CHAPTERS[0]}

const MELEE_RANK=['stick','club','spikes','sword','spear','rapier','runeblade']
const RANGED_RANK=['stone','sling','bow','longbow','warbow','staff','relicStaff']
const SHIELD_RANK=['buckler','small','medium','kite','tower']
const HELMET_RANK=['helmet','crown']

function betterItem(a,b,ranks){
  if(!a)return b||null
  if(!b)return a
  const ra=ranks.indexOf(a),rb=ranks.indexOf(b)
  return rb>ra?b:a
}
function mergeGear(a,b){
  if(!a)return b?{...b}:null
  if(!b)return {...a}
  return {
    ...a,...b,
    melee:betterItem(a.melee,b.melee,MELEE_RANK),
    ranged:betterItem(a.ranged,b.ranged,RANGED_RANK),
    shield:betterItem(a.shield,b.shield,SHIELD_RANK),
    helmet:betterItem(a.helmet,b.helmet,HELMET_RANK),
    leather:Boolean(a.leather||b.leather),
    mail:Boolean(a.mail||b.mail),
    doll:a.doll||b.doll||undefined
  }
}

export function chapterUnlockRules(chapter,freed=[]){
  return ROSTER.map((_,i)=>{
    if(!chapter.heroes.includes(i))return {id:i,type:'locked'}
    if(freed.includes(i)||chapter.start.includes(i))return {id:i,type:'start'}
    if(chapter.customUnlocks?.[i])return chapter.customUnlocks[i]
    return UNLOCKS[i]
  })
}

export function emptyCampaign(seed=Math.floor(Math.random()*4294967296)){
  const nodes={}
  for(const ch of CHAPTERS){
    nodes[ch.id]={id:ch.id,completed:false,snapshot:null,snapshotRev:0,parentRev:0,story:null}
  }
  return {seed,current:'ch1',nodes}
}

// A chapter opens once ANY of its parent branches is completed (e.g., 5A OR 5B unlocks Ch 6).
export function isChapterOpen(campaign,id){
  const ch=chapterById(id)
  if(!ch.parents.length)return true
  return ch.parents.some(pid=>Boolean(campaign?.nodes?.[pid]?.completed))
}

function parentRevSum(campaign,id){
  const ch=chapterById(id)
  return ch.parents.reduce((sum,pid)=>sum+(campaign?.nodes?.[pid]?.snapshotRev||0),0)
}

// Merge snapshots from all completed parent chapters (so completing BOTH 5A and 5B
// carries over BOTH the Crypt Relic gear AND the rescued Guard & Archer into Chapter 6).
export function parentSnapshot(campaign,id){
  const ch=chapterById(id)
  if(!ch.parents.length)return null
  const completed=ch.parents.map(pid=>campaign?.nodes?.[pid]).filter(n=>n?.completed&&n.snapshot)
  if(!completed.length)return null
  if(completed.length===1)return completed[0].snapshot
  const roster={}
  const freedSet=new Set()
  const survivorSet=new Set()
  const allSeen=new Set()
  for(const n of completed){
    const s=n.snapshot
    for(const fid of (s.freed||[]))freedSet.add(fid)
    for(const sid of (s.survivors||[])){survivorSet.add(sid);allSeen.add(sid)}
    for(const fid of (s.fallen||[]))allSeen.add(fid)
    for(const [k,v] of Object.entries(s.roster||{})){
      const hid=Number(k)
      const prev=roster[hid]
      if(!prev){
        roster[hid]={level:v.level||1,xp:v.xp||0,skills:{...(v.skills||{})},gear:v.gear?{...v.gear}:null}
      }else{
        const higher=(v.level||1)>prev.level||((v.level||1)===prev.level&&(v.xp||0)>prev.xp)
        const skills={...prev.skills}
        for(const [sk,rk] of Object.entries(v.skills||{}))skills[sk]=Math.max(skills[sk]||0,rk)
        roster[hid]={
          level:higher?v.level:prev.level,
          xp:higher?v.xp:prev.xp,
          skills,
          gear:mergeGear(prev.gear,v.gear)
        }
      }
    }
  }
  const survivors=[...survivorSet].sort((a,b)=>a-b)
  const fallen=[...allSeen].filter(i=>!survivorSet.has(i)).sort((a,b)=>a-b)
  const relics=completed.some(n=>n.snapshot.hasRelics)
  return {
    survivors,fallen,roster,
    freed:[...freedSet].sort((a,b)=>a-b),
    hasRelics:relics,
    kills:Math.max(...completed.map(n=>n.snapshot.kills||0)),
    ticks:Math.min(...completed.map(n=>n.snapshot.ticks||0))
  }
}

export function hasUpdatedParent(campaign,id){
  const ch=chapterById(id)
  if(!ch.parents.length)return false
  const node=campaign?.nodes?.[id]
  return Boolean(node?.story&&isChapterOpen(campaign,id)&&parentRevSum(campaign,id)>(node.parentRev||0))
}

export function unloadStoryMap(story){
  if(story?.map&&story.map.chapter&&story.map.chapter!=='classic'){
    story.map.layout=null
  }
}

export function createChapterStory(campaign,id,freshSeed=false){
  const ch=chapterById(id)
  const snap=parentSnapshot(campaign,id)
  const freed=snap?.freed||[]
  const baseSeed=freshSeed?Math.floor(Math.random()*4294967296):((campaign.seed^ch.seedSalt)>>>0)
  const allowed=ROSTER.map((_,i)=>ch.heroes.includes(i))
  const fallenBefore=ROSTER.map((_,i)=>Boolean(snap&&snap.fallen?.includes(i)))
  const carryOver={}
  if(snap?.roster){
    for(const [k,v] of Object.entries(snap.roster)){
      const hid=Number(k)
      if(!fallenBefore[hid]){
        carryOver[hid]={
          level:v.level||1,xp:v.xp||0,
          skills:{...(v.skills||{})},
          ...(v.gear?{gear:{...v.gear}}:{})
        }
      }
    }
  }
  // Freed allies from 5B (Archer Kiran & Guard Roland) arrive battle-hardened at Lv. 3 if not already leveled.
  for(const fid of freed){
    if(!carryOver[fid]&&!fallenBefore[fid])carryOver[fid]={level:3,xp:0,skills:{}}
  }
  const rules=chapterUnlockRules(ch,freed)
  const startSet=new Set([...ch.start,...freed.filter(i=>ch.heroes.includes(i))])
  const unlocked=ROSTER.map((_,i)=>allowed[i]&&!fallenBefore[i]&&startSet.has(i))
  // Safety: never leave a chapter with zero selectable start heroes.
  if(!unlocked.some(Boolean)){
    for(const i of ch.heroes){
      if(!fallenBefore[i]){unlocked[i]=true;break}
    }
  }
  const pool=unlocked.filter(Boolean).length
  const story={
    chapter:ch.id,
    map:buildMap(baseSeed,ch.id),
    names:namesFor(baseSeed,'ru'),
    allowed,
    fallenBefore,
    unlockRules:rules,
    carryOver,
    pool,
    previousPool:pool,
    unlocked,
    previousUnlocked:unlocked.slice(),
    deaths:0,
    peakKills:0,
    peakTicks:0,
    layer:0,
    tracks:[],
    status:[],
    kills:0,
    requiredKills:0,
    ticks:0,
    won:false
  }
  if(campaign?.nodes?.[ch.id]){
    campaign.nodes[ch.id].story=story
    campaign.nodes[ch.id].parentRev=parentRevSum(campaign,id)
  }
  return story
}

export function extractSnapshot(wonStory){
  const ch=chapterById(wonStory.chapter||'ch4')
  const survivors=[],fallen=[],roster={}
  let hasRelics=Boolean(wonStory.chestsOpened?.length)
  for(const i of ch.heroes){
    const prevFallen=Boolean(wonStory.fallenBefore?.[i])
    const st=wonStory.status?.[i]
    if(prevFallen||st?.dead){
      fallen.push(i)
      continue
    }
    if(isUnlocked(wonStory,i)||wonStory.carryOver?.[i]){
      survivors.push(i)
      const carry=wonStory.carryOver?.[i]
      const gear=st?.gear?{...st.gear}:(carry?.gear?{...carry.gear}:null)
      if(gear&&Object.values(gear).some(v=>RELICS.has(v)))hasRelics=true
      roster[i]={
        level:st?.level||carry?.level||1,
        xp:st?.xp??carry?.xp??0,
        skills:st?.skills?{...st.skills}:(carry?.skills?{...carry.skills}:{}),
        ...(gear?{gear}:{})
      }
    }
  }
  const freed=ch.frees?ch.frees.slice():[]
  return {survivors,fallen,roster,freed,hasRelics,kills:wonStory.kills||0,ticks:wonStory.ticks||0}
}

export function recordChapterOutcome(campaign,id,story){
  const node=campaign.nodes[id]
  if(!node)return
  node.story=story
  if(story.won){
    node.completed=true
    node.snapshot=extractSnapshot(story)
    node.snapshotRev=(node.snapshotRev||0)+1
  }
}

export function migrateToCampaign(legacyStory){
  const seed=legacyStory?.map?.seed??Math.floor(Math.random()*4294967296)
  const camp=emptyCampaign(seed)
  if(legacyStory?.map?.jobs){
    const norm=normalizeStory(legacyStory)
    if(norm.layer>0){
      camp.nodes.ch4.story={...norm,chapter:'ch4',allowed:ROSTER.map(()=>true),fallenBefore:ROSTER.map(()=>false),unlockRules:UNLOCKS,carryOver:{}}
    }
  }
  return camp
}
