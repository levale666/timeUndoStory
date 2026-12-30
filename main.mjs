import {skillBranchesFor,HP_STEP,UNLOCKS,xpNeeded,namesFor,partyOrder,isUnlocked,unlockedList,chapterRules,normalizeStory} from './engine/heroes.mjs'
import {CHAPTERS,chapterById,emptyCampaign,isChapterOpen,parentSnapshot,hasUpdatedParent,createChapterStory,recordChapterOutcome,migrateToCampaign,unloadStoryMap} from './engine/campaign.mjs'
import {SANDBOX_WEAPONS} from './engine/sandbox-data.mjs'
import {buildSandboxMap} from './engine/sandbox-map.mjs'
import {emptySandbox,ensureSandboxLevel,rollTavern,createSandboxStory,applySandboxVictory,migrateSandboxPortraits,migrateHealingFocus,changedSquad} from './engine/sandbox.mjs'
import {createSandboxUI,heroClassLabel,sandboxPortraitPosition} from './engine/sandbox-ui.mjs'
import {LANGUAGES,getLang,setLang,t,tSb,tWeapon,tRole,tHeroClass,tHeroBio,tSkill,tChapterTitle,tChapterDesc,tChapterReward} from './engine/i18n.mjs'
import {chart} from './engine/chart.mjs'
import {campOptions,rescueCamp} from './engine/camps.mjs'
import {HZ,ROSTER,TYPES,learn,advance,begin,indexCamps,canon,suspend,continueBranch,rescuersFor,clock,ground,dist,living,options,visible,unloadLand} from './engine/world.mjs'
import {createScene} from './engine/scene.mjs'
import * as audio from './engine/sound.mjs'

const $=sel=>document.querySelector(sel)
const show=(sel,on)=>$(sel).hidden=!on
const symbol=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const text=(sel,val)=>{const el=$(sel);if(el&&el.textContent!==val)el.textContent=val}
const panel=$('#party'),field=$('#field'),meter=$('#meter')
const drawMap=chart($('#map canvas'))
function toggleMap(){
  $('#map').setAttribute('aria-expanded',$('#map').getAttribute('aria-expanded')!=='true')
  $('#map').blur()
}
$('#map').onclick=toggleMap
const version='0.1.4.2'
const sandboxKey='sandbox_'+version
const UI_ZOOM_KEY='timeUndoStory.uiZoom'
const MODEL_KEY='timeUndoStory.models3d'
let useModels=true
try{useModels=localStorage.getItem(MODEL_KEY)!=='off'}catch{}
let uiZoom=1
try{const z=Number(localStorage.getItem(UI_ZOOM_KEY));if([.85,1,1.15,1.3].includes(z))uiZoom=z}catch{}
document.documentElement.style.setProperty('--ui-zoom',String(uiZoom))
function setUiZoom(z){
  uiZoom=z
  document.documentElement.style.setProperty('--ui-zoom',String(z))
  try{localStorage.setItem(UI_ZOOM_KEY,String(z))}catch{}
}
const stamp=ticks=>clock(ticks)+(getLang()==='ru'?',':'.')+Math.floor(ticks%HZ*10/HZ)
let scene=null,w,saveDB,campaign,sandbox=null,story,selectedChapter='ch1',choice=0,mode='loading',resumeMode='',accept
let pressed=new Set(),input={},mouse=null,stick=null,touchAtk=false,queuedUntil=0
let prev=0,lag=0,endTime=0,uiTick=-1,detail=false,toastUntil=0
let frames=0,measured=0,fps=0,low=0,high=0,frameMs=0
let pendingBranch=null,rescueHint=null
const interval=1000/HZ

function releaseScene(){
  if(scene){scene.dispose();scene=null}
  if(story)unloadStoryMap(story)
  unloadLand()
}

function heroName(i){
  if(story?.mode==='sandbox'&&story.roster?.[i]){
    return getLang()==='ru'?story.roster[i].names.ru:story.roster[i].names.en
  }
  return namesFor(0,getLang())[i]||''
}

async function loadCampaign(){
  return new Promise(resolve=>{
    let open
    try{open=indexedDB.open('timeUndoStory',1)}catch{return resolve(emptyCampaign())}
    open.onupgradeneeded=()=>open.result.createObjectStore('battles')
    open.onerror=open.onblocked=()=>resolve(emptyCampaign())
    open.onsuccess=()=>{
      saveDB=open.result
      const chain=[version,'0.1.4.1','0.1.4.0','0.1.3.14','0.1.3.13','0.1.3.12','0.1.3.11','0.1.3.10','0.1.3.9','0.1.3.8','0.1.3.7','0.1.3.6','0.1.3.5','0.1.3.4','0.1.3.3','0.1.3.2','0.1.3.1','0.1.3.0','0.1.2.4','0.1.2.3','0.1.2.2','0.1.2.1']
      function read(idx){
        const key=chain[idx]
        const req=saveDB.transaction('battles').objectStore('battles').get(key)
        req.onsuccess=()=>{
          const saved=req.result
          if(saved?.nodes?.ch1){
            for(const ch of CHAPTERS){
              if(!saved.nodes[ch.id])saved.nodes[ch.id]={id:ch.id,completed:false,snapshot:null,snapshotRev:0,parentRev:0,story:null}
              if(saved.nodes[ch.id].story){
                saved.nodes[ch.id].story=normalizeStory(saved.nodes[ch.id].story)
                if(idx>1)saved.nodes[ch.id].story.legacyArmorTicks=saved.nodes[ch.id].story.ticks||0
                unloadStoryMap(saved.nodes[ch.id].story)
              }
            }
            if(key!==version)persist(saved)
            return resolve(saved)
          }
          if(key!==version&&saved?.map?.jobs){
            const migrated=migrateToCampaign(saved)
            if(migrated.nodes.ch4.story)migrated.nodes.ch4.story.legacyArmorTicks=saved.ticks||0
            persist(migrated)
            return resolve(migrated)
          }
          if(idx+1<chain.length)return read(idx+1)
          const fresh=emptyCampaign()
          persist(fresh)
          resolve(fresh)
        }
        req.onerror=()=>resolve(emptyCampaign())
      }
      read(0)
    }
  })
}
async function loadSandbox(){
  if(!saveDB)return emptySandbox()
  const keys=[sandboxKey,'sandbox_0.1.4.1','sandbox_0.1.4.0','sandbox_0.1.3.14','sandbox_0.1.3.13','sandbox_0.1.3.12','sandbox_0.1.3.11','sandbox_0.1.3.10','sandbox_0.1.3.9','sandbox_0.1.3.8','sandbox_0.1.3.7','sandbox_0.1.3.6']
  return new Promise(resolve=>{
    function read(idx){
      try{
        const req=saveDB.transaction('battles').objectStore('battles').get(keys[idx])
        req.onsuccess=()=>{
          const sb=req.result
          if(sb?.roster?.length){
            let upgraded=migrateSandboxPortraits(sb)||idx>0
            for(const lv of Object.values(sb.levels||{})){
              if(!lv?.map||lv.map.spawnVersion!==3){
                lv.map=buildSandboxMap(lv.level||1,lv.seed||Math.floor(Math.random()*4294967296))
                lv.story=null
                upgraded=true
              }
              if(migrateHealingFocus(lv.story))upgraded=true
              if(idx>1&&lv.story)lv.story.legacyArmorTicks=lv.story.ticks||0
              if(lv.cleared&&lv.revealed===undefined){lv.revealed=true;upgraded=true}
            }
            if(Array.isArray(sb.tavern)&&sb.tavern.some(o=>o.cost===97)){
              rollTavern(sb)
              upgraded=true
            }
            if(upgraded)persistSandbox(sb)
            return resolve(sb)
          }
          if(idx+1<keys.length)return read(idx+1)
          const fresh=emptySandbox();persistSandbox(fresh);resolve(fresh)
        }
        req.onerror=()=>resolve(emptySandbox())
      }catch{resolve(emptySandbox())}
    }
    read(0)
  })
}
function stripSandboxForSave(sb){
  const levels={}
  for(const [k,lv] of Object.entries(sb.levels||{})){
    levels[k]={
      ...lv,
      map:lv.map?{...lv.map,layout:null}:null,
      story:lv.story&&lv.story.map?{...lv.story,map:{...lv.story.map,layout:null}}:lv.story
    }
  }
  return {...sb,levels}
}
function persistSandbox(value=sandbox){
  if(!saveDB||!value)return
  try{
    const store=saveDB.transaction('battles','readwrite').objectStore('battles')
    store.put(stripSandboxForSave(value),sandboxKey)
  }catch(err){console.warn(err)}
}
function stripForSave(camp){
  const nodes={}
  for(const [k,n] of Object.entries(camp.nodes||{})){
    const st=n?.story
    nodes[k]=st&&st.map?.layout
      ?{...n,story:{...st,map:{...st.map,layout:null}}}
      :n
  }
  return {...camp,nodes}
}
function persist(value=campaign){
  if(!saveDB||!value)return
  try{
    const store=saveDB.transaction('battles','readwrite').objectStore('battles')
    store.put(stripForSave(value),version)
  }catch(err){console.warn(err)}
}
function hasCampaignProgress(){
  if(!campaign)return false
  return CHAPTERS.some(ch=>{
    const n=campaign.nodes[ch.id]
    return n?.completed||(n?.story&&n.story.layer>0)
  })
}
function commitStory(nextStory){
  story=nextStory
  if(story.mode==='sandbox'){
    const lv=sandbox.levels[story.sandboxLevel]
    if(lv)lv.story=story
    if(story.won)applySandboxVictory(sandbox,story)
    persistSandbox()
    return
  }
  const cid=story.chapter||campaign.current||'ch1'
  campaign.current=cid
  recordChapterOutcome(campaign,cid,story)
  persist()
}
function openSandboxLevel(level,forceFresh=false){
  rescueHint=null
  pendingBranch=null
  const lv=sandbox.levels[level]
  if(forceFresh||!lv?.story?.layer||lv.story.won||!options(lv.story).length){
    story=createSandboxStory(sandbox,level,forceFresh)
    persistSandbox()
  }else{
    story=lv.story
  }
  menu()
}
function sandboxScreen(){
  releaseScene()
  w=null
  pendingBranch=null
  mode='sandbox'
  applyStaticTranslations()
  hideOverlays('#sandbox')
  show('#backdrop',false)
  show('#sandbox',true)
  sandboxUI.render()
}
function resetCampaign(openChain=true){
  rescueHint=null
  pendingBranch=null
  campaign=emptyCampaign()
  selectedChapter='ch1'
  story=null
  persist()
  if(openChain)campaignScreen()
  else titleScreen()
}
function openChapter(id,forceFresh=false){
  if(!isChapterOpen(campaign,id))return
  rescueHint=null
  pendingBranch=null
  campaign.current=id
  selectedChapter=id
  const node=campaign.nodes[id]
  if(forceFresh||!node.story){
    story=createChapterStory(campaign,id,forceFresh)
    persist()
  }else{
    story=node.story
  }
  menu()
}

function portrait(el,i){
  if(story?.mode==='sandbox'&&story.roster?.[i]){
    el.classList.add('sb-art')
    el.style.setProperty('--face',sandboxPortraitPosition(story.roster[i].portrait))
    return
  }
  el.classList.remove('sb-art')
  const {art,panel:p}=ROSTER[i]
  el.style.setProperty('--pos',p*50+'%')
  el.style.setProperty('--image','url(assets/'+['heroes','party-0','party-1'][art]+'.webp)')
}
function hideOverlays(keep=null){
  for(const item of ['#title','#campaign','#sandbox','#promoteModal','#menu','#hud','#tools','#hurt','#meter','#field','#stop','#flash','#toast','#modal','#growth','#branch','#roster','#settings']){
    if(item!==keep)show(item,false)
  }
}
function applyStaticTranslations(){
  document.documentElement.lang=getLang()
  const desc=document.querySelector('meta[name="description"]')
  if(desc)desc.setAttribute('content',t('metaDescription'))
  text('#tagline',t('tagline'))
  text('#titleContinue span',t('continueBtn'))
  text('#titleStart span',hasCampaignProgress()?t('newStory'):t('start'))
  text('#titleSandbox span',t('sandboxBtn'))
  text('#titleSettings span',t('settings'))
  text('#toTitle',t('backToMenu'))
  text('#toCampaign',story?.mode==='sandbox'?tSb('backToHub'):t('chaptersBtn'))
  text('#campBack',t('backToMenu'))
  text('#campReset',t('newStory'))
  text('#reset',story?.mode==='sandbox'?tSb('retryLevel'):t('restartChapter'))
  $('#campaign').setAttribute('aria-label',t('campaignTitle'))
  $('#menu').setAttribute('aria-label',t('chooseHero'))
  $('#map').setAttribute('aria-label',t('mapLabel'))
  $('#hit').setAttribute('aria-label',t('attackLabel'))
  $('#listen').setAttribute('aria-label',t('listenLabel'))
  $('#listen').setAttribute('title',t('listenLabel')+' (E)')
  $('#sound').setAttribute('aria-label',t('soundLabel'))
  $('#full').setAttribute('aria-label',t('fullscreenLabel'))
  $('#stop').setAttribute('aria-label',t('pauseLabel'))
  $('#titleLang').setAttribute('aria-label',t('languageLabel'))
  renderTitleLang()
}
function renderTitleLang(){
  const box=$('#titleLang')
  box.replaceChildren()
  for(const lang of LANGUAGES){
    const b=document.createElement('button')
    b.type='button';b.className='lang-btn'
    b.textContent=lang.label
    b.setAttribute('aria-pressed',String(getLang()===lang.code))
    b.onclick=()=>switchLanguage(lang.code)
    box.append(b)
  }
}
function switchLanguage(code){
  if(getLang()===code)return
  audio.activate();audio.click()
  setLang(code)
  applyStaticTranslations()
  if(mode==='title')titleScreen()
  else if(mode==='campaign')campaignScreen()
  else if(mode==='sandbox')sandboxScreen()
  else if(mode==='menu')menu()
  else if(mode==='roster')openRoster()
  else if(mode==='settings')openSettings(resumeMode)
  else if(mode==='growth')growth()
  else if(mode==='branch'&&pendingBranch)renderBranch()
  else if(mode==='play'){uiTick=-1;updateHud()}
}

function titleScreen(){
  releaseScene()
  w=null
  pendingBranch=null
  mode='title'
  hideOverlays('#title')
  show('#backdrop',true)
  show('#title',true)
  applyStaticTranslations()
  const active=hasCampaignProgress()
  const cont=$('#titleContinue'),start=$('#titleStart')
  cont.disabled=!active
  cont.className=active?'primary':'secondary'
  start.className=active?'secondary':'primary'
}

// Story Chain Screen (branching DAG event map)
function campaignScreen(){
  releaseScene()
  w=null
  pendingBranch=null
  mode='campaign'
  applyStaticTranslations()
  hideOverlays('#campaign')
  show('#backdrop',true)
  show('#campaign',true)
  text('#campTitle',t('campaignTitle'))
  text('#campSub',t('campaignSub'))
  show('#campReset',hasCampaignProgress())

  if(!isChapterOpen(campaign,selectedChapter)){
    selectedChapter=CHAPTERS.find(c=>isChapterOpen(campaign,c.id)&&!campaign.nodes[c.id].completed)?.id||campaign.current||'ch1'
  }

  // Render SVG edges from node.next
  const svg=$('#chainEdges')
  const pathsMarkup=[]
  for(const ch of CHAPTERS){
    const fromDone=campaign.nodes[ch.id]?.completed
    const x1=ch.pos.x*10,y1=ch.pos.y*3.2
    for(const nextId of ch.next){
      const to=chapterById(nextId)
      const x2=to.pos.x*10,y2=to.pos.y*3.2
      const mx=(x1+x2)/2
      const stroke=fromDone?'#ecc67c':'#6d5a3e'
      const dash=fromDone?'':' stroke-dasharray="9 7"'
      pathsMarkup.push(`<path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="${fromDone?3.2:2}" stroke-opacity="${fromDone?.88:.45}"${dash}/>`)
    }
  }
  svg.innerHTML=pathsMarkup.join('')

  // Render interactive nodes
  const wrap=$('#chainNodes')
  wrap.replaceChildren()
  for(const ch of CHAPTERS){
    const node=campaign.nodes[ch.id]
    const open=isChapterOpen(campaign,ch.id)
    const active=open&&!node.completed&&node.story&&node.story.layer>0
    const statusKey=node.completed?'chapterStatusDone':active?'chapterStatusActive':open?'chapterStatusReady':'chapterStatusLocked'
    const btn=document.createElement('button')
    btn.type='button'
    btn.className='c-node '+(node.completed?'done':active?'active':open?'open':'locked')+(ch.biome==='crypt'?' crypt':'')
    btn.style.left=ch.pos.x+'%'
    btn.style.top=ch.pos.y+'%'
    btn.disabled=!open
    btn.setAttribute('aria-pressed',String(selectedChapter===ch.id))
    let chipsHtml=''
    if(node.completed&&node.snapshot?.survivors?.length){
      chipsHtml='<div class="c-chips">'+node.snapshot.survivors.map(hid=>{
        const lv=node.snapshot.roster?.[hid]?.level||1
        const {art,panel:p}=ROSTER[hid]
        const img='assets/'+['heroes','party-0','party-1'][art]+'.webp'
        return `<span class="c-chip"><i style="--pos:${p*50}%;--image:url(${img})"></i>${t('levelShort',{n:lv})}</span>`
      }).join('')+'</div>'
    }
    const metaText=ch.optional
      ?t('chapterMetaOpt',{enemies:ch.enemies,opt:ch.optional,min:ch.levels[0],max:ch.levels[1]})
      :t('chapterMeta',{enemies:ch.enemies,min:ch.levels[0],max:ch.levels[1]})
    const tags=[]
    if(ch.biome==='crypt')tags.push(`<span class="c-tag crypt">${t('biomeCrypt')}</span>`)
    if(ch.reward)tags.push(`<span class="c-tag ${ch.reward}">${tChapterReward(ch.reward)}</span>`)
    btn.innerHTML=`<div class="c-top"><span>${ch.code}</span><span class="c-status">${t(statusKey)}</span></div>`+
      `<div class="c-title">${tChapterTitle(ch.id)}</div>`+
      `<div class="c-meta">${metaText}</div>`+
      (tags.length?`<div class="c-tags">${tags.join('')}</div>`:'')+
      chipsHtml
    btn.onclick=()=>{audio.click();selectedChapter=ch.id;campaignScreen()}
    btn.ondblclick=()=>{if(open){audio.click();openChapter(ch.id,false)}}
    wrap.append(btn)
  }
  renderCampaignDetail()
}
function renderCampaignDetail(){
  const ch=chapterById(selectedChapter)
  const node=campaign.nodes[ch.id]
  const snap=node.completed?node.snapshot:parentSnapshot(campaign,ch.id)
  const hasProgress=Boolean(node.story&&node.story.layer>0&&!node.story.won)
  const updated=hasUpdatedParent(campaign,ch.id)

  text('#campNodeHead',t('chapterLabel',{n:ch.code})+' · '+tChapterTitle(ch.id))
  text('#campNodeDesc',tChapterDesc(ch.id))

  const rEl=$('#campNodeRoster')
  if(snap){
    const survText=snap.survivors.map(id=>heroName(id)+' ('+t('levelShort',{n:snap.roster?.[id]?.level||1})+')').join(', ')
    const parts=[t('chapterSurvivors',{list:survText||'—'})]
    if(snap.hasRelics)parts.push(t('chapterRelicNote'))
    if(snap.freed?.length)parts.push(t('chapterFreedNote',{list:snap.freed.map(heroName).join(', ')}))
    if(snap.fallen?.length)parts.push(t('chapterFallenNote',{list:snap.fallen.map(heroName).join(', ')}))
    rEl.textContent=parts.join(' · ')
  }else{
    rEl.textContent=t('chapterCarryNone')
  }

  const warn=$('#campNodeWarn')
  const showBranchNote=!updated&&(ch.id==='ch4'||ch.id==='ch5a'||ch.id==='ch5b'||ch.id==='ch6')
  show('#campNodeWarn',updated||showBranchNote)
  if(updated)warn.textContent=t('chapterUpdatedHint')
  else if(showBranchNote)warn.textContent=t('chapterBranchHint')

  const playBtn=$('#campPlay'),altBtn=$('#campAlt')
  if(node.completed){
    text('#campPlay span',hasProgress?t('chapterContinue'):t('chapterReplay'))
    playBtn.onclick=()=>{audio.click();openChapter(ch.id,!hasProgress)}
    show('#campAlt',hasProgress)
    if(hasProgress){
      altBtn.textContent=t('chapterReplay')
      altBtn.onclick=()=>{audio.click();openChapter(ch.id,true)}
    }
  }else if(hasProgress){
    text('#campPlay span',t('chapterContinue'))
    playBtn.onclick=()=>{audio.click();openChapter(ch.id,false)}
    show('#campAlt',true)
    altBtn.textContent=updated?t('chapterApplyUpdate'):t('restartChapter')
    altBtn.onclick=()=>{audio.click();openChapter(ch.id,true)}
  }else{
    text('#campPlay span',t('chapterPlay'))
    playBtn.onclick=()=>{audio.click();openChapter(ch.id,updated||!node.story)}
    show('#campAlt',false)
  }
}

function renderCampEntry(i,rejected=false){
  const select=$('#campEntry'),camps=campOptions(story,i)
  const rescue=rescueCamp(story,i,camps)
  select.replaceChildren()
  show('#campRow',rejected||!!camps.length)
  if(!rejected&&!camps.length)return
  text('#campRow span',t('campChoice'))
  select.title=t('campHint')
  if(rejected){
    const placeholder=new Option(t('chooseEntry'),'')
    placeholder.disabled=true
    select.add(placeholder)
  }
  const add=(label,tick)=>select.add(new Option(label+(rescue===tick?' · '+t('rescuerBadge'):''),tick))
  for(const c of camps.reverse())add(t('camp',{time:stamp(c.tick)}),c.tick)
  const saved=story.status[i]?.saved
  add(saved?t('campResume',{time:stamp(saved)}):t('campStart'),0)
  select.selectedIndex=0
}
function syncEntryButton(){
  const select=$('#campEntry'),saved=story.status[choice]?.saved
  const missing=!$('#campRow').hidden&&!select.value
  $('#fight').disabled=missing
  const tick=Number(select.value)
  text('#enterLabel',missing?t('chooseEntry'):tick?t('camp',{time:stamp(tick)}):
    saved?t('resumeBattle')+' · '+stamp(saved):t('enterBattle'))
}
$('#campEntry').onchange=()=>mark(choice,false)
function mark(i,play=true){
  if(!options(story).includes(i))return
  if(play){audio.activate();audio.click()}
  if(i!==choice||$('#campEntry').dataset.hero!==String(i)){
    renderCampEntry(i)
    $('#campEntry').dataset.hero=String(i)
  }
  choice=i
  if(story.mode==='sandbox'&&story.roster?.[i]){
    const d=story.roster[i],st=d.armorStats||{},wDef=SANDBOX_WEAPONS[d.key]
    const lv=story.status[i]?.level||story.carryOver?.[i]?.level||1
    const hp=d.hp+(lv-1)*HP_STEP
    const crit=Math.round(((wDef?.crit||.1)+(st.critMod||0))*100)
    const haste=Math.round((st.hasteMod||0)*100)
    text('#bio',`${heroClassLabel(d)} · ${tWeapon(d.key)} · ${tSb('statsLine',{hp,armor:st.armor||0,dmg:wDef?.damage||wDef?.healPower||0,crit,haste:(haste>=0?'+':'')+haste,match:st.matchedSlots||0})}`)
  }else text('#bio',tHeroBio(i))
  for(const el of panel.children)el.setAttribute('aria-pressed',String(Number(el.dataset.hero)===choice))
  syncEntryButton()
}
function menu(){
  releaseScene()
  w=null
  pendingBranch=null
  if(story?.mode==='sandbox'&&story.won){
    sandboxScreen()
    return
  }
  mode='menu'
  if(!story){campaignScreen();return}
  applyStaticTranslations()
  const isSb=story.mode==='sandbox'
  const rosterList=story.roster||ROSTER
  const picks=options(story)
  if(picks.length)indexCamps(story)
  show('#campRow',false)
  delete $('#campEntry').dataset.hero
  hideOverlays('#menu')
  show('#backdrop',true)
  show('#menu',true)
  show('#reset',story.layer>0&&picks.length>0)
  const ch=isSb?null:chapterById(story.chapter||'ch1')
  const ended=!picks.length
  const openCount=unlockedList(story).length
  const maxInChapter=isSb?rosterList.length:ch.heroes.length
  const nextId=!isSb&&ch.next.length===1?ch.next[0]:null
  const hasFork=!isSb&&ch.next.length>1
  const endHeading=story.won?(isSb?tSb('levelCleared',{n:story.sandboxLevel}):ch.next.length?t('victory'):t('campaignVictory')):(isSb?tSb('squadFell'):t('villageFell'))
  const chTag=isSb?tSb('levelTag',{n:story.sandboxLevel}):(t('chapterLabel',{n:ch.code})+' · '+tChapterTitle(ch.id))
  const title=ended?endHeading:(story.layer?chTag+' · '+t('layer',{n:story.layer+1}):chTag)
  text('#subtitle',title)
  const rb=$('#rosterBtn')
  rb.innerHTML=t('heroesCount',{open:openCount,total:maxInChapter})+'<i>?</i>'
  rb.setAttribute('title',t('heroesCountHint'))
  show('#rosterBtn',!isSb)
  $('#menu').dataset.size=openCount>8?'huge':openCount>4?'many':openCount===4?'four':'three'
  show('#bio',!ended||isSb&&!story.won)
  if(ended&&isSb&&!story.won)text('#bio',tSb('defeatRewindHint'))
  panel.replaceChildren()
  const order=partyOrder(story)
  const prevUnl=Array.isArray(story.previousUnlocked)?story.previousUnlocked:rosterList.map((_,k)=>k<(story.previousPool??story.pool??3))
  order.forEach(i=>{
    const desc=rosterList[i],kind=desc.kind
    const tType=TYPES[kind],s=story.status[i],carry=story.carryOver?.[i],b=document.createElement('button')
    b.type='button';b.className='card';b.dataset.kind=kind;b.dataset.hero=i
    b.dataset.status=s?.dead?'dead':s?.saved?'saved':'ready'
    portrait(b,i)
    const name=heroName(i),cls=isSb?heroClassLabel(desc):tHeroClass(i)
    b.setAttribute('aria-label',cls+' · '+name)
    const fresh=!isSb&&!ended&&story.layer>0&&!prevUnl[i]
    const isCanRescue=!ended&&rescueHint?.rescuers?.includes(i)
    const isFallenRescue=!ended&&rescueHint?.fallen===i&&s?.dead
    if(isCanRescue)b.dataset.rescue='can'
    else if(isFallenRescue)b.dataset.rescue='fallen'
    b.disabled=!picks.includes(i)
    const carriedKey=isSb?desc.key:(tType.key==='doll'?'doll':(s?.gear?.ranged||carry?.gear?.ranged||s?.gear?.melee||carry?.gear?.melee||tType.key))
    const weaponLabel=!isSb&&kind===2&&carriedKey==='staff'?t('ordinaryStaff'):tWeapon(carriedKey)
    const label=s?.dead?t('statusDead',{time:stamp(s.dead)}):s?.saved?(s.cut?t('statusCut',{time:stamp(s.saved)}):t('statusSaved',{time:stamp(s.saved)})):weaponLabel
    const shownLevel=s?.level||carry?.level||1
    const lvl=shownLevel>1?t('levelShort',{n:shownLevel})+' · ':''
    const ribbon=isCanRescue?'<span class="rescue-tag can">'+t('rescuerBadge')+'</span>'
      :isFallenRescue?'<span class="rescue-tag fallen">'+t('fallenBadge')+'</span>'
      :fresh?'<span class="arrival">'+t('arrivalBadge')+'</span>':''
    b.innerHTML='<span class="art"></span>'+ribbon+
      [0,1,2,3].map(j=>'<svg class="trim t'+j+'" viewBox="0 0 60 60"><use href="#corner"/></svg>').join('')+
      '<span class="info"><span class="insignia">'+symbol(s?.dead?'broken':s?.saved?'time':'weapon'+(kind===8?0:kind>11?0:kind))+'</span>'+
      '<span class="class">'+cls+'</span><span class="person">'+name+'</span>'+
      '<span class="detail">'+lvl+label+'</span></span><span class="seal"></span>'
    b.onclick=()=>mark(i)
    b.ondblclick=()=>{if(!b.disabled){mark(i,false);fight()}}
    panel.append(b)
  })
  show('#replayBtn',ended&&story.won&&!isSb)
  if(ended&&story.won){
    text('#enterLabel',isSb?tSb('backToHub'):hasFork?t('choosePath'):nextId?t('nextChapter'):t('chaptersBtn'))
    text('#replayBtn',t('replayChapter'))
  }else if(ended){
    text('#enterLabel',isSb?tSb('retryLevel'):t('restartChapter'))
  }else{
    const preferred=rescueHint?.rescuers?.find(id=>picks.includes(id))
    mark(preferred??order.find(id=>picks.includes(id))??order[0],false)
  }
  $('#fight').disabled=false
}

function unlockConditionText(rule,fallenPrev=false){
  if(fallenPrev)return t('unlockFallenBefore')
  if(!rule||rule.type==='locked')return t('unlockLockedChapter')
  if(rule.type==='branch')return t('unlockBranch')
  if(rule.type==='start')return t('unlockStart')
  if(rule.type==='deathOrTime')return t('unlockDeathOrTime',{time:clock(rule.ticks)})
  if(rule.type==='kills')return t('unlockKills',{kills:rule.kills})
  if(rule.type==='deathOrKillsTime')return t('unlockDeathOrKillsTime',{deaths:rule.deaths,kills:rule.kills,time:clock(rule.ticks)})
  if(rule.type==='killsAndTime')return t('unlockKillsAndTime',{kills:rule.kills,pct:rule.pct,time:clock(rule.ticks)})
  return ''
}
function unlockProgressChips(rule){
  if(!rule||rule.type==='start'||rule.type==='locked')return []
  const deaths=story.deaths||0,kills=story.peakKills||0,ticks=story.peakTicks||0
  const chips=[]
  if(rule.deaths)chips.push(t('progressDeaths',{cur:Math.min(deaths,rule.deaths),need:rule.deaths}))
  if(rule.kills)chips.push(t('progressKills',{cur:Math.min(kills,rule.kills),need:rule.kills}))
  if(rule.ticks)chips.push(t('progressTime',{cur:clock(Math.min(ticks,rule.ticks)),need:clock(rule.ticks)}))
  return chips
}
function openRoster(){
  if(mode==='menu')resumeMode='menu'
  mode='roster'
  text('#rosterTitle',t('rosterTitle'))
  text('#rosterSub',t('rosterSubtitle'))
  text('#rosterClose',t('close'))
  const grid=$('#rosterGrid')
  grid.replaceChildren()
  const rules=chapterRules(story)
  ROSTER.forEach((_,i)=>{
    const open=isUnlocked(story,i),rule=rules[i]
    const fallenPrev=Boolean(story.fallenBefore?.[i])
    const laterChapter=rule?.type==='locked'
    const card=document.createElement('div')
    card.className='r-card '+(open?'unlocked':'locked')
    const art=document.createElement('div')
    art.className='r-art'
    if(open||fallenPrev)portrait(art,i)
    else art.innerHTML=symbol('question')
    const badge=document.createElement('span')
    badge.className='r-badge'
    badge.textContent=open?t('unlockedBadge'):fallenPrev?t('fallenPrevBadge'):laterChapter?t('lockedChapterBadge'):t('lockedBadge')
    const body=document.createElement('div')
    body.className='r-body'
    const chips=open||fallenPrev||laterChapter?[]:unlockProgressChips(rule)
    const lv=story.status[i]?.level||story.carryOver?.[i]?.level||1
    body.innerHTML='<div class="r-name">'+(open||fallenPrev?tHeroClass(i):t('lockedHero'))+'</div>'+
      (open||fallenPrev?'<div class="r-person">'+heroName(i)+(lv>1?' · '+t('levelShort',{n:lv}):'')+'</div>':'')+
      '<div class="r-cond">'+unlockConditionText(rule,fallenPrev)+'</div>'+
      (chips.length?'<div class="r-prog">'+chips.map(c=>'<span>'+c+'</span>').join('')+'</div>':'')
    card.append(art,badge,body)
    grid.append(card)
  })
  show('#roster',true)
}
function closeRoster(){
  audio.click()
  show('#roster',false)
  mode='menu'
}

function openSettings(fromMode=mode){
  resumeMode=fromMode
  mode='settings'
  text('#settingsTitle',t('settingsTitle'))
  text('#settingsClose',t('close'))
  const body=$('#settingsBody')
  body.replaceChildren()

  const langRow=document.createElement('div')
  langRow.className='set-row'
  const langLbl=document.createElement('span');langLbl.textContent=t('languageLabel')
  const langCtrls=document.createElement('div');langCtrls.className='set-controls'
  for(const l of LANGUAGES){
    const b=document.createElement('button');b.type='button';b.className='set-btn'
    b.textContent=l.label
    b.setAttribute('aria-pressed',String(getLang()===l.code))
    b.onclick=()=>switchLanguage(l.code)
    langCtrls.append(b)
  }
  langRow.append(langLbl,langCtrls)
  body.append(langRow)

  function toggleRow(label,value,onClick){
    const row=document.createElement('div');row.className='set-row'
    const lbl=document.createElement('span');lbl.textContent=label
    const ctrls=document.createElement('div');ctrls.className='set-controls'
    for(const on of [true,false]){
      const b=document.createElement('button');b.type='button';b.className='set-btn'
      b.textContent=on?t('on'):t('off')
      b.setAttribute('aria-pressed',String(Boolean(value)===on))
      b.onclick=()=>{if(Boolean(value)!==on){onClick();openSettings(resumeMode)}}
      ctrls.append(b)
    }
    row.append(lbl,ctrls)
    body.append(row)
  }
  toggleRow(t('soundLabel'),audio.enabled,()=>toggleSound())
  if(document.fullscreenEnabled){
    toggleRow(t('fullscreenLabel'),!!document.fullscreenElement,()=>toggleFullscreen())
  }
  toggleRow(t('modelsLabel'),useModels,()=>{
    audio.click();useModels=!useModels
    try{localStorage.setItem(MODEL_KEY,useModels?'on':'off')}catch{}
  })
  toggleRow(t('diagnosticsLabel'),detail,()=>{audio.click();detail=!detail})
  const zoomRow=document.createElement('div');zoomRow.className='set-row'
  const zLbl=document.createElement('span');zLbl.textContent=t('uiScaleLabel')
  const zCtrls=document.createElement('div');zCtrls.className='set-controls'
  for(const [val,lbl] of [[.85,'85%'],[1,'100%'],[1.15,'115%'],[1.3,'130%']]){
    const b=document.createElement('button');b.type='button';b.className='set-btn'
    b.textContent=lbl;b.setAttribute('aria-pressed',String(uiZoom===val))
    b.onclick=()=>{audio.click();setUiZoom(val);openSettings(resumeMode)}
    zCtrls.append(b)
  }
  zoomRow.append(zLbl,zCtrls)
  body.append(zoomRow)

  if(fromMode==='sandbox'&&sandbox){
    const div=document.createElement('div');div.className='set-divider'
    div.textContent=tSb('sandboxSection')
    body.append(div)

    const menuRow=document.createElement('div');menuRow.className='set-row'
    const menuLbl=document.createElement('span');menuLbl.textContent=t('backToMenu')
    const menuCtrls=document.createElement('div');menuCtrls.className='set-controls'
    const menuBtn=document.createElement('button');menuBtn.type='button';menuBtn.className='set-btn'
    menuBtn.textContent=t('backToMenu')
    menuBtn.onclick=()=>{audio.click();show('#settings',false);titleScreen()}
    menuCtrls.append(menuBtn)
    menuRow.append(menuLbl,menuCtrls)
    body.append(menuRow)

    const rstRow=document.createElement('div');rstRow.className='set-row'
    const rstLbl=document.createElement('span');rstLbl.textContent=tSb('resetProgressFull')
    const rstCtrls=document.createElement('div');rstCtrls.className='set-controls'
    const rstBtn=document.createElement('button');rstBtn.type='button';rstBtn.className='set-btn danger'
    rstBtn.textContent=tSb('resetSandbox')
    rstBtn.onclick=()=>{
      audio.click()
      // Open confirmation modal ON TOP of Settings (zero flash, Cancel returns straight to Settings!)
      popup(tSb('confirmReset'),()=>{
        show('#modal',false)
        show('#settings',false)
        sandbox=emptySandbox();persistSandbox();sandboxScreen()
      },t('confirmNewStoryYes'),t('cancel'))
    }
    rstCtrls.append(rstBtn)
    rstRow.append(rstLbl,rstCtrls)
    body.append(rstRow)
  }

  show('#settings',true)
}
function closeSettings(){
  audio.click()
  show('#settings',false)
  mode=resumeMode||'title'
  if(mode==='sandbox'){sandboxUI.render();return}
  if(mode==='title')titleScreen()
  else if(mode==='campaign')campaignScreen()
  else if(mode==='menu')menu()
}

function openBranch(cutStory,keepStory,world){
  pendingBranch={cutStory,keepStory,fallenId:world.id,at:world.tick,prior:world.prior,suspended:Boolean(world.suspended)}
  mode='branch'
  renderBranch()
  show('#branch',true)
}
function renderBranch(){
  if(!pendingBranch)return
  const {cutStory,keepStory,fallenId,at,prior,suspended}=pendingBranch
  const fallenName=heroName(fallenId),timeStr=stamp(at)
  text('#branchTitle',t('branchTitle'))
  const fallenBox=$('#branchFallen')
  fallenBox.replaceChildren()
  const av=document.createElement('div');av.className='mini-avatar';portrait(av,fallenId)
  const lead=document.createElement('span')
  lead.textContent=t(suspended?'branchPauseLead':'branchLead',{hero:fallenName,time:timeStr})
  fallenBox.append(av,lead)

  // Option 1: Rewind
  text('#branchCutTitle',t('branchCutTitle',{time:timeStr}))
  text('#branchCutDesc',t('branchCutDesc',{time:timeStr}))
  text('#branchCutBtn',t('branchCutBtn',{time:timeStr}))
  const cutList=$('#branchCutList')
  cutList.replaceChildren()
  const rosterList=story?.roster||ROSTER
  rosterList.forEach((_,i)=>{
    if(i===fallenId)return
    const oldLen=prior[i]?.length||0
    if(oldLen>at&&cutStory.status[i]?.saved===at){
      const li=document.createElement('li')
      li.textContent=t('branchCutItem',{name:heroName(i),from:stamp(oldLen),to:timeStr})
      cutList.append(li)
    }
  })

  // Option 2: Keep future
  text('#branchKeepTitle',t('branchKeepTitle'))
  text('#branchKeepDesc',t(suspended?'branchPauseKeepDesc':'branchKeepDesc',{hero:fallenName,time:timeStr}))
  text('#branchKeepBtn',t('branchKeepBtn'))
  const keepList=$('#branchKeepList')
  keepList.replaceChildren()
  if(keepStory.won){
    const li=document.createElement('li');li.className='win'
    li.textContent=t('branchKeepResultWin')
    keepList.append(li)
  }else{
    rosterList.forEach((_,i)=>{
      if(i===fallenId)return
      const oldLen=prior[i]?.length||0,st=keepStory.status[i]
      if(oldLen>at&&st){
        const li=document.createElement('li')
        if(st.dead){
          li.className='dead'
          li.textContent=t('branchKeepResultDead',{name:heroName(i),time:stamp(st.dead)})
        }else if(st.saved){
          li.className='saved'
          li.textContent=t('branchKeepResultSaved',{name:heroName(i),time:stamp(st.saved)})
        }
        keepList.append(li)
      }
    })
  }

  const rescueBox=$('#branchRescueBox')
  rescueBox.replaceChildren()
  if(keepStory.won){
    rescueBox.className=''
    rescueBox.textContent=t('branchKeepResultWin')
  }else if(suspended){
    rescueBox.className=''
    rescueBox.textContent=t('branchPausedNote',{hero:fallenName,time:timeStr})
  }else{
    const rescuers=rescuersFor(keepStory,fallenId)
    if(rescuers.length){
      rescueBox.className=''
      const head=document.createElement('div')
      head.textContent=t('branchRescuers',{hero:fallenName,time:timeStr})
      const chips=document.createElement('div');chips.className='rescuer-chips'
      for(const rid of rescuers){
        const chip=document.createElement('span');chip.className='rescuer-chip'
        const rt=keepStory.status[rid]?.saved||0
        chip.textContent=heroName(rid)+' · '+(rt?stamp(rt):'00:00')
        chips.append(chip)
      }
      const hint=document.createElement('div');hint.className='rescue-note'
      hint.textContent=t('branchRescueHint',{hero:fallenName,time:timeStr})
      rescueBox.append(head,chips,hint)
    }else{
      rescueBox.className='permanent'
      rescueBox.textContent=t('branchPermanent',{hero:fallenName,time:timeStr})
    }
  }
}
function commitBranch(useKeep){
  if(mode!=='branch'||!pendingBranch)return
  const {cutStory,keepStory,fallenId,suspended}=pendingBranch
  audio.click()
  audio.rewind()
  const chosen=useKeep?keepStory:cutStory
  rescueHint=useKeep&&!suspended?{fallen:fallenId,rescuers:rescuersFor(keepStory,fallenId)}:null
  pendingBranch=null
  commitStory(chosen)
  show('#branch',false)
  menu()
}

// Switch hero from pause: commit current hero alive at current tick and keep
// other allies' timelines intact (no scary timeline-choice modal on a normal switch).
function switchHeroCommit(){
  show('#modal',false)
  if(!w||w.tick<=w.resume){
    menu()
    return
  }
  suspend(w)
  show('#stop',false)
  const next=w.hadFuture?continueBranch(story,w):canon(w)
  commitStory(next)
  audio.rewind()
  menu()
}

async function fight(){
  if(mode!=='menu'||$('#fight').disabled)return
  audio.activate()
  const picks=options(story)
  if(!picks.length){
    if(story.mode==='sandbox'){
      if(story.won)sandboxScreen()
      else openSandboxLevel(story.sandboxLevel,false)
      return
    }
    const ch=chapterById(story.chapter||'ch1')
    if(story.won){
      if(ch.next.length===1)openChapter(ch.next[0],false)
      else campaignScreen()
    }else{
      openChapter(ch.id,true)
    }
    return
  }
  rescueHint=null
  mode='loading'
  audio.click()
  $('#fight').disabled=true
  const slow=setTimeout(()=>text('#enterLabel',t('loading')),120)
  clearInput()
  releaseScene()
  const campTick=Number($('#campEntry').value)
  w=begin(story,choice,campTick)
  if(campTick&&(!w||w.resume!==campTick||w.tick!==campTick)){
    clearTimeout(slow)
    w=null
    mode='menu'
    story.camps=story.camps.filter(c=>c.tick!==campTick)
    renderCampEntry(choice,true)
    syncEntryButton()
    text('#bio',t('unsafeCamp'))
    return
  }
  try{
    scene=await createScene(field,()=>{if(mode==='play')pause()},story.map,useModels?'3d':'sprite')
  }catch(e){
    console.error(e)
    scene=null
  }
  clearTimeout(slow)
  if(!scene){
    w=null
    text('#enterLabel',t('reload'))
    $('#fight').disabled=false
    $('#fight').onclick=()=>location.reload()
    return
  }
  if(story.layer)audio.rewind()
  hideOverlays()
  show('#backdrop',false)
  for(const s of ['#hud','#tools','#field','#stop','#meter','#hurt'])show(s,true)
  show('#joystick',matchMedia('(pointer:coarse)').matches)
  portrait($('.avatar'),choice)
  text('.layer span',story.mode==='sandbox'?(tSb('levelBtn',{n:story.sandboxLevel})+' · '+t('layer',{n:w.layer})):t('layer',{n:w.layer}))
  prev=measured=performance.now()
  fps=frames=high=low=lag=toastUntil=0
  meter.textContent=''
  scene.reset(w)
  $('#listen').setAttribute('aria-pressed','false')
  $('#map').setAttribute('aria-expanded','false')
  $('#map').dataset.drawn=''
  drawMap(w,scene.cam)
  uiTick=-1
  mode='play'
  updateHud()
  if(w.pending)growth()
  else if(campTick&&w.resume===campTick){
    popup(t('camp',{time:stamp(w.tick)}),unpause,t('continueBtn'),t('toHeroSelect'))
    $('#modal').classList.add('at-camp')
  }
  requestAnimationFrame(frame)
}
function doListen(){
  if(mode!=='play'||!scene)return
  audio.activate()
  audio.listen()
  scene.listen()
  $('#listen').setAttribute('aria-pressed','true')
}
function updateHud(){
  if(scene)$('#listen').setAttribute('aria-pressed',String(scene.isListening()))
  if(toastUntil&&performance.now()>toastUntil){toastUntil=0;show('#toast',false)}
  if(uiTick===w.tick)return
  uiTick=w.tick
  if(w.tick%3===0||!$('#map').dataset.drawn){drawMap(w,scene.cam);$('#map').dataset.drawn=1}
  const p=w.player
  text('.name',heroName(p.id).split(' ')[0]+' · '+t('levelShort',{n:p.level}))
  $('#xp i').style.transform='scaleX('+Math.min(1,p.xp/xpNeeded(p.level))+')'
  show('#pain',!!p.skills.pain)
  if(p.skills.pain){
    const wait=p.coolUntil-w.tick
    $('#pain').disabled=wait>0
    $('#pain').setAttribute('aria-pressed',String(!!p.primed))
    text('#pain span',wait>0?t('cooldownSec',{n:Math.ceil(wait/HZ)}):t('tortureSkill'))
  }
  text('time',clock(w.tick))
  text('.stats span',w.requiredKills+' / '+w.requiredTotal)
  for(const [s,n,max] of [['life',p.hp,p.type.hp],['energy',Math.ceil(p.stamina),100]]){
    const sel='.gauges .'+s
    $(sel+' i').style.transform='scaleX('+n/max+')'
    text(sel+' b',n+' / '+max)
  }
  $('#hurt').style.opacity=Math.min(.85,Math.max(0,1-(w.tick-p.hitAt)/7)*(p.hitCrit?.76:.43)+(p.hp/p.type.hp<.25?.21:0))
  const stunned=w.tick<p.stunUntil
  const rb=$('.readiness i')
  rb.style.transform='scaleX('+(stunned?0:p.ready/100)+')'
  rb.style.background=stunned?'#e76c42':w.tick<p.slowUntil?'#bb98f7':p.ready===100?'#ffdf8c':'#ce9047'
  scene.loadout($('#gear'),p)
  const enemy=w.actors[p.target]
  show('#target',living(enemy)&&visible(p,enemy))
  if(living(enemy)){
    const eLvl=enemy.level>1?' · '+t('levelShort',{n:enemy.level}):''
    const opt=enemy.optional?' ['+t('optionalTag')+']':''
    text('#target span',tRole(enemy.roleKey)+eLvl+opt+' · '+tWeapon(enemy.arm.key))
    $('#target i').style.transform='scaleX('+enemy.hp/enemy.type.hp+')'
  }
}
function updateMeter(now){
  frames++
  if(now-measured<750)return
  fps=Math.round(frames*1000/(now-measured))
  measured=now;frames=0
  if(fps<44){low++;high=0}else if(fps>57){high++;low=0}else low=high=0
  if(low>=2&&scene.scale>.69){scene.resolution(Math.max(.68,scene.scale-.16));low=0}
  if(high>=8&&scene.scale<1){scene.resolution(Math.min(1,scene.scale+.16));high=0}
  meter.textContent=(detail?scene.name+' · '+field.width+'×'+field.height+' · '+w.actors.filter(living).length+' · t'+w.tick+' · '+frameMs.toFixed(1)+' ms · ':'')+fps+' FPS'
}
function frame(now){
  if(mode==='menu'||mode==='title'||mode==='campaign'||mode==='sandbox'||mode==='loading'||mode==='branch'||mode==='roster'||mode==='settings')return
  const dt=Math.max(0,Math.min(240,now-prev))
  prev=now
  if(mode==='play'){
    const start=performance.now()
    lag+=dt
    while(lag>=interval){
      lag-=interval
      advance(w,controls())
      scene.consume(w);audio.foley(w)
      const chestEv=w.events.find(e=>e.kind==='chest')
      if(chestEv&&chestEv.upgraded?.length){
        text('#toast',t('chestOpened',{list:chestEv.upgraded.map(id=>heroName(id).split(' ')[0]).join(', ')}))
        show('#toast',true)
        toastUntil=performance.now()+2800
      }
      if(w.player.started>=0)queuedUntil=0
      if(w.pending){growth();break}
      if(w.finished){
        endTime=now
        mode='end'
        clearInput()
        show('#stop',false)
        if(w.player.dead&&w.hadFuture){
          const cutStory=canon(w)
          const keepStory=continueBranch(story,w)
          pendingBranch={cutStory,keepStory,world:w}
        }else{
          commitStory(canon(w))
          w.tracks=story.tracks
          w.prior=[];w.readers=[]
          pendingBranch=null
        }
        break
      }
    }
    updateMeter(now)
    scene.paint(w,lag/interval,dt)
    updateHud()
    frameMs=frameMs*.93+(performance.now()-start)*.07
  }else if(mode==='end'){
    const elapsed=now-endTime
    if(elapsed<560)scene.paint(w,.99,dt,elapsed/interval)
    if(pendingBranch){
      if(elapsed>=560){
        const {cutStory,keepStory,world}=pendingBranch
        openBranch(cutStory,keepStory,world)
        return
      }
    }else{
      if(elapsed>=460&&$('#flash').hidden){
        text('#flash',story.won?(story.mode==='sandbox'?tSb('levelCleared',{n:story.sandboxLevel}):t('victory')):t('death'))
        show('#flash',true)
        audio.rewind()
      }
      if(elapsed>=1690){
        menu()
        return
      }
    }
  }
  requestAnimationFrame(frame)
}
function growth(){
  mode='growth'
  lag=0
  clearInput()
  const p=w.player
  const nextLv=(p.baseLevel||1)+p.build.length+1
  text('#levelTitle',t('levelTitle',{n:nextLv}))
  text('#levelHero',t('levelSub',{name:heroName(p.id),hp:HP_STEP}))
  const group=$('#skills')
  group.replaceChildren()
  skillBranchesFor(p).forEach(([key],i)=>{
    const b=document.createElement('button'),rank=(p.skills[key]||0)+1
    const [title,effect]=tSkill(key,rank)
    b.innerHTML='<kbd>'+(i+1)+'</kbd><span><strong>'+title+'</strong><em>'+effect+'</em></span><b>'+rank+'</b>'
    b.onclick=()=>chooseBranch(i)
    group.append(b)
  })
  show('#growth',true)
}
function chooseBranch(i){
  if(mode!=='growth'||!learn(w,i))return
  audio.click()
  if(w.pending){growth();return}
  show('#growth',false)
  uiTick=-1
  updateHud()
  mode='play'
  measured=prev=performance.now()
  lag=frames=0
}
let torture=false
$('#pain').onclick=e=>{if(mode==='play')torture=true;e.currentTarget.blur()}
$('#listen').onclick=e=>{doListen();e.currentTarget.blur()}
function clearInput(){
  torture=false
  pressed.clear();input={};mouse=stick=null;touchAtk=false;queuedUntil=0
  $('#joystick i').style.transform=''
  field.style.cursor=''
}
function controls(){
  const extra=torture?{torture:true}:{}
  torture=false
  const dx=+(pressed.has('KeyD')||pressed.has('ArrowRight'))-+(pressed.has('KeyA')||pressed.has('ArrowLeft'))
  const dy=+(pressed.has('KeyS')||pressed.has('ArrowDown'))-+(pressed.has('KeyW')||pressed.has('ArrowUp'))
  const sprint=pressed.has('ShiftLeft')||pressed.has('ShiftRight')||!!stick?.sprint
  const seek=pressed.has('Space')||touchAtk||queuedUntil>w.tick
  if(dx||dy||stick){
    input={}
    return {...extra,dx:dx||stick?.x||0,dy:dy||stick?.y||0,sprint,seek}
  }
  if(input.target>=0&&(!living(w.actors[input.target])||
     !visible(w.player,w.actors[input.target])&&w.player.pursuit?.id!==input.target))input={}
  if(input.go&&dist(w.player,input.go)<=2)input={}
  if(mouse?.move){
    let p=scene.toMap(mouse.x,mouse.y)
    input={go:ground(p.x,p.y)}
  }
  return {...extra,...input,sprint,seek:seek||!!mouse?.attack}
}
let modalParentMode='',decline=null
function popup(title,action,yes,no,onBack=null){
  $('#modal').classList.remove('at-camp')
  decline=onBack
  modalParentMode=mode
  mode='dialog';accept=action
  clearInput()
  text('#modal h2',title);text('#confirm',yes);text('#back',no)
  show('#modal',true)
}
function pause(){
  if(mode==='play')popup(t('pause'),unpause,t('continueBtn'),w.tick>w.resume?t('switchHeroCommit'):t('toHeroSelect'))
}
function unpause(){
  show('#modal',false)
  mode=modalParentMode||'title'
  if(mode==='play'){
    measured=prev=performance.now()
    frames=lag=0
  }
}
function toggleSound(){
  audio.toggle()
  $('#sound').setAttribute('aria-pressed',String(audio.enabled))
  $('#sound').innerHTML=symbol(audio.enabled?'audio':'muted')
}
async function toggleFullscreen(){
  try{if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()}catch{show('#full',false)}
}

const sandboxUI=createSandboxUI({
  getSandbox:()=>sandbox,
  persistSandbox:()=>persistSandbox(),
  onEnterBattle:level=>{
    const saved=sandbox.levels[level]?.story
    if(saved?.layer&&options(saved).length&&changedSquad(sandbox,saved)){
      popup(tSb('savedSquad'),()=>{
        story=createSandboxStory(sandbox,level,false)
        rescueHint=pendingBranch=null
        persistSandbox()
        menu()
      },tSb('newSquad'),tSb('oldSquad'),()=>openSandboxLevel(level,false))
    }else openSandboxLevel(level,false)
  },
  onOpenSettings:()=>openSettings('sandbox'),
  onConfirmAction:(msg,confirmText,onYes)=>popup(msg,()=>{show('#modal',false);mode='sandbox';onYes()},confirmText,t('cancel')),
  click:()=>{audio.activate();audio.click()}
})

$('#titleContinue').onclick=()=>{if(hasCampaignProgress()){audio.activate();audio.click();campaignScreen()}}
$('#titleStart').onclick=()=>{
  audio.activate();audio.click()
  if(hasCampaignProgress())popup(t('confirmNewStory'),()=>resetCampaign(true),t('confirmNewStoryYes'),t('cancel'))
  else campaignScreen()
}
$('#titleSandbox').onclick=()=>{audio.activate();audio.click();sandboxScreen()}
$('#titleSettings').onclick=()=>{audio.activate();audio.click();openSettings('title')}
$('#campBack').onclick=()=>{audio.click();titleScreen()}
$('#campReset').onclick=()=>popup(t('confirmNewStory'),()=>resetCampaign(true),t('confirmNewStoryYes'),t('cancel'))
$('#toCampaign').onclick=()=>{
  audio.click()
  if(story?.mode==='sandbox'){sandboxScreen();return}
  selectedChapter=story?.chapter||campaign.current||'ch1'
  campaignScreen()
}
$('#toTitle').onclick=()=>{audio.click();titleScreen()}
$('#replayBtn').onclick=()=>{audio.click();openChapter(story.chapter||'ch1',true)}
$('#rosterBtn').onclick=()=>{audio.click();openRoster()}
$('#rosterClose').onclick=closeRoster
$('#settingsClose').onclick=closeSettings
$('#branchCutBtn').onclick=()=>commitBranch(false)
$('#branchKeepBtn').onclick=()=>commitBranch(true)

$('#reset').onclick=()=>{
  const isSb=story?.mode==='sandbox'
  popup(isSb?tSb('confirmResetLevel'):t('confirmResetChapter'),()=>{
    if(isSb)openSandboxLevel(story.sandboxLevel,true)
    else openChapter(story.chapter||'ch1',true)
  },isSb?tSb('confirmResetLevelYes'):t('confirmResetChapterYes'),t('cancel'))
}
$('#back').onclick=()=>decline?decline():modalParentMode==='play'?switchHeroCommit():unpause()
$('#confirm').onclick=()=>accept()
$('#fight').onclick=fight
$('#stop').onclick=pause
$('#sound').onclick=toggleSound
if(!document.fullscreenEnabled)show('#full',false)
$('#full').onclick=toggleFullscreen
document.addEventListener('fullscreenchange',()=>{
  $('#full').innerHTML=symbol(document.fullscreenElement?'minimize':'maximize')
  if(mode==='settings')openSettings(resumeMode)
})
meter.onclick=()=>detail=!detail
window.addEventListener('wheel',e=>{
  if(mode!=='play')return
  e.preventDefault()
  scene.magnify(e.deltaY,e.deltaMode)
},{passive:false,capture:true})
field.oncontextmenu=e=>e.preventDefault()
field.onpointerdown=e=>{
  if(mode!=='play'||mouse)return
  queuedUntil=0
  field.setPointerCapture(e.pointerId)
  const x=e.clientX,y=e.clientY,id=scene.pick(w,x,y,e.pointerType==='touch')
  if(id>=0&&e.button!==2){
    input={target:id}
    mouse={attack:true,id:e.pointerId,x,y}
  }else{
    const p=scene.toMap(x,y)
    input={go:ground(p.x,p.y)}
    scene.mark(input.go,w.tick)
    mouse={move:true,id:e.pointerId,x,y}
  }
}
field.onpointermove=e=>{
  if(mode!=='play')return
  const id=scene.pick(w,e.clientX,e.clientY)
  field.style.cursor=id>=0?'pointer':'crosshair'
  scene.hover(id)
  if(mouse&&e.pointerId===mouse.id){
    mouse.x=e.clientX;mouse.y=e.clientY
    if(mouse.attack&&id>=0)input.target=id
  }
}
field.onpointerup=field.onpointercancel=e=>{if(mouse?.id===e.pointerId)mouse=null}
field.onpointerleave=()=>scene?.hover(-1)
$('#hit').onpointerdown=e=>{
  e.currentTarget.setPointerCapture(e.pointerId)
  input={};touchAtk=true;queuedUntil=w.tick+5
}
$('#hit').onpointerup=$('#hit').onpointercancel=()=>touchAtk=false
function dragStick(e){
  const b=$('#joystick').getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2
  const n=Math.hypot(x,y)||1,q=Math.min(1,30/n)
  stick={x:n<6?0:x/n,y:n<6?0:y/n,sprint:n>48,id:e.pointerId}
  $('#joystick i').style.transform='translate('+x*q+'px,'+y*q+'px)'
}
$('#joystick').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);dragStick(e)}
$('#joystick').onpointermove=e=>{if(stick?.id===e.pointerId)dragStick(e)}
$('#joystick').onpointerup=$('#joystick').onpointercancel=()=>{stick=null;$('#joystick i').style.transform=''}
window.onkeydown=e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return
  if(mode==='menu'&&e.target===$('#campEntry'))return
  if(mode==='growth'){
    if(!e.repeat&&/^Digit[1234]$/.test(e.code))chooseBranch(Number(e.code.slice(-1))-1)
    return
  }
  if(mode==='roster'){
    if(e.code==='Escape'&&!e.repeat)closeRoster()
    return
  }
  if(mode==='settings'){
    if(e.code==='Escape'&&!e.repeat)closeSettings()
    return
  }
  if(mode==='branch'){
    if(!e.repeat&&e.code==='Digit1')commitBranch(false)
    if(!e.repeat&&e.code==='Digit2')commitBranch(true)
    return
  }
  if(e.code==='Escape'&&!e.repeat){
    if(!$('#promoteModal').hidden)sandboxUI.closePromote()
    else if(mode==='dialog')unpause()
    else if(mode==='play')pause()
    else if(mode==='menu')(story?.mode==='sandbox'?sandboxScreen:campaignScreen)()
    else if(mode==='campaign'||mode==='sandbox')titleScreen()
  }else if(mode==='play'){
    if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
    if(e.code==='Space'&&!e.repeat)queuedUntil=w.tick+5
    if(e.code==='KeyQ'&&!e.repeat&&w.player.skills.pain)torture=true
    if(e.code==='KeyE'&&!e.repeat)doListen()
    if(e.code==='KeyM'&&!e.repeat)toggleMap()
    if(e.code==='F3'){e.preventDefault();detail=!detail}
    pressed.add(e.code)
  }else if(mode==='menu'&&!e.repeat){
    if(/^Digit[1-8]$/.test(e.code))mark(Number(panel.children[Number(e.code.slice(5))-1]?.dataset.hero))
    if(e.code==='Enter'&&e.target===document.body)fight()
  }else if(mode==='campaign'&&!e.repeat){
    if(e.code==='Enter'&&e.target===document.body)$('#campPlay').click()
  }else if(mode==='title'&&!e.repeat){
    if(e.code==='Enter'&&e.target===document.body){
      if(hasCampaignProgress())campaignScreen()
      else $('#titleStart').click()
    }
  }
}
window.onkeyup=e=>pressed.delete(e.code)
window.onblur=()=>{clearInput();if(mode==='play')pause()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.onresize=()=>{
  scene?.resize()
  if(scene&&(mode==='growth'||mode==='branch'||mode==='dialog'&&modalParentMode==='play'))scene.paint(w,0,0)
}
for(let i=0;i<60;i++){
  const spark=document.createElement('i')
  spark.style.cssText='left:'+Math.random()*100+'%;width:'+(1+Math.random()*2)+'px;height:'+(1+Math.random()*3)+'px;animation-delay:-'+Math.random()*15+'s;animation-duration:'+(6+Math.random()*8)+'s'
  $('#sparks').append(spark)
}
applyStaticTranslations()
campaign=await loadCampaign()
sandbox=await loadSandbox()
const preview=(location.hostname==='127.0.0.1'||location.hostname==='localhost')&&new URLSearchParams(location.search).get('preview')
if(preview==='sandbox'){
  sandbox.roster[0].level=10
  sandbox.gold=500
  sandboxScreen()
}else if(preview==='branch'){
  const snap={survivors:[0,1,2,3,4],fallen:[],freed:[],hasRelics:false,kills:15,ticks:1800,roster:{
    0:{level:3,xp:0,skills:{power:1},gear:{melee:'sword',helmet:'helmet',leather:true}},
    1:{level:3,xp:0,skills:{critical:1},gear:{ranged:'bow'}},
    2:{level:2,xp:0,skills:{sorcery:1}},
    3:{level:2,xp:0,skills:{remedy:1}},
    4:{level:2,xp:0,skills:{armor:1}}
  }}
  for(const id of ['ch1','ch2','ch3','ch4']){
    campaign.nodes[id].completed=true
    campaign.nodes[id].snapshot=snap
    campaign.nodes[id].snapshotRev=1
  }
  selectedChapter='ch5a'
  campaignScreen()
}else{
  selectedChapter=campaign.current||'ch1'
  titleScreen()
}
