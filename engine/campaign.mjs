// Directed event-chain campaign graph. Every node defines outgoing edges (`next`)
// and normalized coordinates (`pos`) so future branching paths or random event
// chains plug in without changing the save schema or renderer.
import {ROSTER,UNLOCKS,namesFor,isUnlocked,normalizeStory} from './heroes.mjs'
import {buildMap} from './company.mjs'

export const CHAPTERS=[
  {
    id:'ch1',index:1,next:['ch2'],parent:null,pos:{x:13,y:54},
    enemies:6,levels:[1,2],
    heroes:[0,1],start:[0],
    customUnlocks:{1:{id:1,type:'deathOrTime',deaths:1,ticks:25*30}},
    seedSalt:0x101
  },
  {
    id:'ch2',index:2,next:['ch3'],parent:'ch1',pos:{x:38,y:34},
    enemies:10,levels:[1,3],
    heroes:[0,1,2],start:[0,1,2],
    seedSalt:0x202
  },
  {
    id:'ch3',index:3,next:['ch4'],parent:'ch2',pos:{x:63,y:62},
    enemies:15,levels:[2,4],
    heroes:[0,1,2,3],start:[0,1,2],
    seedSalt:0x303
  },
  {
    id:'ch4',index:4,next:[],parent:'ch3',pos:{x:87,y:44},
    enemies:20,levels:[2,5],
    heroes:[0,1,2,3,4,5,6,7],start:[0,1,2,3],
    seedSalt:0x404
  }
]
export const CHAPTER_MAP=Object.fromEntries(CHAPTERS.map(c=>[c.id,c]))

export function chapterById(id){return CHAPTER_MAP[id]||CHAPTERS[0]}

export function chapterUnlockRules(chapter){
  return ROSTER.map((_,i)=>{
    if(!chapter.heroes.includes(i))return {id:i,type:'locked'}
    if(chapter.customUnlocks?.[i])return chapter.customUnlocks[i]
    if(chapter.start.includes(i))return {id:i,type:'start'}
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

export function isChapterOpen(campaign,id){
  const ch=chapterById(id)
  if(!ch.parent)return true
  return Boolean(campaign?.nodes?.[ch.parent]?.completed)
}

export function parentSnapshot(campaign,id){
  const ch=chapterById(id)
  if(!ch.parent)return null
  const p=campaign?.nodes?.[ch.parent]
  return p?.completed?p.snapshot:null
}

export function hasUpdatedParent(campaign,id){
  const ch=chapterById(id)
  if(!ch.parent)return false
  const node=campaign?.nodes?.[id],parent=campaign?.nodes?.[ch.parent]
  return Boolean(node?.story&&parent?.completed&&parent.snapshotRev>(node.parentRev||0))
}

export function createChapterStory(campaign,id,freshSeed=false){
  const ch=chapterById(id)
  const snap=parentSnapshot(campaign,id)
  const parentNode=ch.parent?campaign.nodes[ch.parent]:null
  const baseSeed=freshSeed?Math.floor(Math.random()*4294967296):((campaign.seed^ch.seedSalt)>>>0)
  const allowed=ROSTER.map((_,i)=>ch.heroes.includes(i))
  const fallenBefore=ROSTER.map((_,i)=>Boolean(snap&&snap.fallen?.includes(i)))
  const carryOver={}
  if(snap?.roster){
    for(const [k,v] of Object.entries(snap.roster)){
      const hid=Number(k)
      if(!fallenBefore[hid])carryOver[hid]={level:v.level||1,xp:v.xp||0,skills:{...(v.skills||{})}}
    }
  }
  const rules=chapterUnlockRules(ch)
  const unlocked=ROSTER.map((_,i)=>allowed[i]&&!fallenBefore[i]&&ch.start.includes(i))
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
    ticks:0,
    won:false
  }
  if(campaign?.nodes?.[ch.id]){
    campaign.nodes[ch.id].story=story
    campaign.nodes[ch.id].parentRev=parentNode?.snapshotRev||0
  }
  return story
}

export function extractSnapshot(wonStory){
  const ch=chapterById(wonStory.chapter||'ch4')
  const survivors=[],fallen=[],roster={}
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
      roster[i]={
        level:st?.level||carry?.level||1,
        xp:st?.xp??carry?.xp??0,
        skills:st?.skills?{...st.skills}:(carry?.skills?{...carry.skills}:{})
      }
    }
  }
  return {survivors,fallen,roster,kills:wonStory.kills||0,ticks:wonStory.ticks||0}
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
    // Preserve an imported legacy 20-goblin sandbox save inside Chapter 4 while keeping Chapter 1 ready.
    const norm=normalizeStory(legacyStory)
    if(norm.layer>0){
      camp.nodes.ch4.story={...norm,chapter:'ch4',allowed:ROSTER.map(()=>true),fallenBefore:ROSTER.map(()=>false),unlockRules:UNLOCKS,carryOver:{}}
    }
  }
  return camp
}
