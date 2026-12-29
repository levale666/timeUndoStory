import {paths,HP_STEP,UNLOCKS,curve,healRadius,cooldown,namesFor,partyOrder,isUnlocked,unlockedList,normalizeStory} from './engine/heroes.mjs'
import {LANGUAGES,getLang,setLang,t,tWeapon,tRole,tHeroClass,tHeroBio,tSkill} from './engine/i18n.mjs'
import {chart} from './engine/chart.mjs'
import {HZ,ROSTER,TYPES,learn,advance,begin,canon,continueAfterDeath,rescuersFor,clock,emptyStory,ground,dist,living,options,visible} from './engine/world.mjs'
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
const version='0.1.3.0'
const stamp=ticks=>clock(ticks)+(getLang()==='ru'?',':'.')+Math.floor(ticks%HZ*10/HZ)
let scene,w,saveDB,story,choice=0,mode='loading',resumeMode='',accept
let pressed=new Set(),input={},mouse=null,stick=null,touchAtk=false,queuedUntil=0
let prev=0,lag=0,endTime=0,uiTick=-1,detail=false
let frames=0,measured=0,fps=0,low=0,high=0,frameMs=0
let pendingBranch=null,rescueHint=null,nameCache={key:'',list:[]}
const interval=1000/HZ
const sceneReady=createScene(field,()=>{if(mode==='play')pause()}).catch(e=>{console.error(e);return null})

function heroNames(){
  const key=(story?.map?.seed??0)+':'+getLang()
  if(nameCache.key!==key){
    nameCache={key,list:namesFor(story.map.seed,getLang())}
  }
  return nameCache.list
}
function heroName(i){return heroNames()[i]||story?.names?.[i]||''}

async function loadStory(){
  return new Promise(resolve=>{
    let open
    try{open=indexedDB.open('timeUndoStory',1)}catch{return resolve(emptyStory())}
    open.onupgradeneeded=()=>open.result.createObjectStore('battles')
    open.onerror=open.onblocked=()=>resolve(emptyStory())
    open.onsuccess=()=>{
      saveDB=open.result
      const chain=['0.1.3.0','0.1.2.4','0.1.2.3','0.1.2.2','0.1.2.1']
      function read(idx){
        const key=chain[idx]
        const req=saveDB.transaction('battles').objectStore('battles').get(key)
        req.onsuccess=()=>{
          const saved=req.result
          if(saved?.map?.jobs){
            if(key===version)return resolve(normalizeStory(saved))
            const created=normalizeStory(
              key==='0.1.2.4'||key==='0.1.2.3'
                ?saved
                :{...saved,legacyTicks:saved.ticks,names:key==='0.1.2.1'?namesFor(saved.map.seed):saved.names}
            )
            persist(created)
            return resolve(created)
          }
          if(idx+1<chain.length)return read(idx+1)
          const fresh=emptyStory()
          persist(fresh)
          resolve(fresh)
        }
        req.onerror=()=>resolve(emptyStory())
      }
      read(0)
    }
  })
}
function persist(value=story){
  if(!saveDB)return
  try{
    const store=saveDB.transaction('battles','readwrite').objectStore('battles')
    store.put(value,version)
  }catch(err){console.warn(err)}
}
function hasActiveStory(){
  return !!story&&story.layer>0&&options(story).length>0
}
function resetStory(goMenu=true){
  rescueHint=null
  pendingBranch=null
  story=emptyStory()
  persist()
  if(goMenu)menu()
  else titleScreen()
}
function portrait(el,i){
  const {art,panel:p}=ROSTER[i]
  el.style.setProperty('--pos',p*50+'%')
  el.style.setProperty('--image','url(assets/'+['heroes','party-0','party-1'][art]+'.webp)')
}
function hideOverlays(){
  for(const item of ['#title','#menu','#hud','#hurt','#meter','#field','#stop','#flash','#modal','#growth','#branch','#roster','#settings'])show(item,false)
}
function applyStaticTranslations(){
  document.documentElement.lang=getLang()
  const desc=document.querySelector('meta[name="description"]')
  if(desc)desc.setAttribute('content',t('metaDescription'))
  text('#tagline',t('tagline'))
  text('#titleContinue span',t('continueBtn'))
  text('#titleStart span',hasActiveStory()?t('newStory'):t('start'))
  text('#titleSettings span',t('settings'))
  text('#toTitle',t('backToMenu'))
  text('#reset',t('newStory'))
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
  else if(mode==='menu')menu()
  else if(mode==='roster')openRoster()
  else if(mode==='settings')openSettings(resumeMode)
  else if(mode==='growth')growth()
  else if(mode==='branch'&&pendingBranch)renderBranch()
  else if(mode==='play'){uiTick=-1;updateHud()}
}

function titleScreen(){
  w=null
  pendingBranch=null
  mode='title'
  hideOverlays()
  show('#backdrop',true)
  show('#title',true)
  applyStaticTranslations()
  const active=hasActiveStory()
  const cont=$('#titleContinue'),start=$('#titleStart')
  cont.disabled=!active
  cont.className=active?'primary':'secondary'
  start.className=active?'secondary':'primary'
}

function mark(i,play=true){
  if(!options(story).includes(i))return
  if(play){audio.activate();audio.click()}
  choice=i
  text('#bio',tHeroBio(i))
  for(const el of panel.children)el.setAttribute('aria-pressed',String(Number(el.dataset.hero)===choice))
  text('#enterLabel',story.status[choice]?.saved?t('resumeBattle'):t('enterBattle'))
}
function menu(){
  w=null
  pendingBranch=null
  mode='menu'
  applyStaticTranslations()
  const picks=options(story)
  hideOverlays()
  show('#backdrop',true)
  show('#menu',true)
  show('#reset',story.layer>0&&picks.length>0)
  const ended=!picks.length
  const openCount=unlockedList(story).length
  const title=ended?(story.won?t('victory'):t('villageFell')):story.layer?t('layerChoose',{n:story.layer+1}):t('chooseHero')
  text('#subtitle',title)
  const rb=$('#rosterBtn')
  rb.innerHTML=t('heroesCount',{open:openCount,total:ROSTER.length})+'<i>?</i>'
  rb.setAttribute('title',t('heroesCountHint'))
  show('#rosterBtn',true)
  $('#menu').dataset.size=openCount>4?'many':openCount===4?'four':'three'
  show('#bio',!ended)
  panel.replaceChildren()
  const order=partyOrder(story)
  const prevUnl=Array.isArray(story.previousUnlocked)?story.previousUnlocked:ROSTER.map((_,k)=>k<(story.previousPool??story.pool??3))
  order.forEach(i=>{
    const {kind}=ROSTER[i]
    const tType=TYPES[kind],s=story.status[i],b=document.createElement('button')
    b.type='button';b.className='card';b.dataset.kind=kind;b.dataset.hero=i
    b.dataset.status=s?.dead?'dead':s?.saved?'saved':'ready'
    portrait(b,i)
    const name=heroName(i),cls=tHeroClass(i)
    b.setAttribute('aria-label',cls+' · '+name)
    const fresh=!ended&&story.layer>0&&!prevUnl[i]
    const isCanRescue=!ended&&rescueHint?.rescuers?.includes(i)
    const isFallenRescue=!ended&&rescueHint?.fallen===i&&s?.dead
    if(isCanRescue)b.dataset.rescue='can'
    else if(isFallenRescue)b.dataset.rescue='fallen'
    b.disabled=!picks.includes(i)
    const weaponLabel=kind===2?t('ordinaryStaff'):tWeapon(tType.key)
    const label=s?.dead?t('statusDead',{time:stamp(s.dead)}):s?.saved?(s.cut?t('statusCut',{time:stamp(s.saved)}):t('statusSaved',{time:stamp(s.saved)})):weaponLabel
    const lvl=s?.level>1?t('levelShort',{n:s.level})+' · ':''
    const ribbon=isCanRescue?'<span class="rescue-tag can">'+t('rescuerBadge')+'</span>'
      :isFallenRescue?'<span class="rescue-tag fallen">'+t('fallenBadge')+'</span>'
      :fresh?'<span class="arrival">'+t('arrivalBadge')+'</span>':''
    b.innerHTML='<span class="art"></span>'+ribbon+
      [0,1,2,3].map(j=>'<svg class="trim t'+j+'" viewBox="0 0 60 60"><use href="#corner"/></svg>').join('')+
      '<span class="info"><span class="insignia">'+symbol(s?.dead?'broken':s?.saved?'time':'weapon'+(kind===8?0:kind))+'</span>'+
      '<span class="class">'+cls+'</span><span class="person">'+name+'</span>'+
      '<span class="detail">'+lvl+label+'</span></span><span class="seal"></span>'
    b.onclick=()=>mark(i)
    b.ondblclick=()=>{if(!b.disabled){mark(i,false);fight()}}
    panel.append(b)
  })
  if(!ended){
    const preferred=rescueHint?.rescuers?.find(id=>picks.includes(id))
    mark(preferred??order.find(id=>picks.includes(id))??order[0],false)
  }else text('#enterLabel',t('newStory'))
  $('#fight').disabled=false
}

function unlockConditionText(rule){
  if(!rule||rule.type==='start')return t('unlockStart')
  if(rule.type==='deathOrTime')return t('unlockDeathOrTime',{time:clock(rule.ticks)})
  if(rule.type==='kills')return t('unlockKills',{kills:rule.kills})
  if(rule.type==='deathOrKillsTime')return t('unlockDeathOrKillsTime',{deaths:rule.deaths,kills:rule.kills,time:clock(rule.ticks)})
  if(rule.type==='killsAndTime')return t('unlockKillsAndTime',{kills:rule.kills,pct:rule.pct,time:clock(rule.ticks)})
  return ''
}
function unlockProgressChips(rule){
  if(!rule||rule.type==='start')return []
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
  ROSTER.forEach((_,i)=>{
    const open=isUnlocked(story,i),rule=UNLOCKS[i]
    const card=document.createElement('div')
    card.className='r-card '+(open?'unlocked':'locked')
    const art=document.createElement('div')
    art.className='r-art'
    if(open)portrait(art,i)
    else art.innerHTML=symbol('question')
    const badge=document.createElement('span')
    badge.className='r-badge'
    badge.textContent=open?t('unlockedBadge'):t('lockedBadge')
    const body=document.createElement('div')
    body.className='r-body'
    const chips=open?[]:unlockProgressChips(rule)
    body.innerHTML='<div class="r-name">'+(open?tHeroClass(i):t('lockedHero'))+'</div>'+
      (open?'<div class="r-person">'+heroName(i)+'</div>':'')+
      '<div class="r-cond">'+unlockConditionText(rule)+'</div>'+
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
  toggleRow(t('diagnosticsLabel'),detail,()=>{audio.click();detail=!detail})
  show('#settings',true)
}
function closeSettings(){
  audio.click()
  show('#settings',false)
  mode=resumeMode||'title'
  if(mode==='title')titleScreen()
  else if(mode==='menu')menu()
}

function openBranch(cutStory,keepStory,world){
  pendingBranch={cutStory,keepStory,fallenId:world.id,at:world.tick,prior:world.prior}
  mode='branch'
  renderBranch()
  show('#branch',true)
}
function renderBranch(){
  if(!pendingBranch)return
  const {cutStory,keepStory,fallenId,at,prior}=pendingBranch
  const fallenName=heroName(fallenId),timeStr=stamp(at)
  text('#branchTitle',t('branchTitle'))
  const fallenBox=$('#branchFallen')
  fallenBox.replaceChildren()
  const av=document.createElement('div');av.className='mini-avatar';portrait(av,fallenId)
  const lead=document.createElement('span')
  lead.textContent=t('branchLead',{hero:fallenName,time:timeStr})
  fallenBox.append(av,lead)

  // Option 1: Rewind
  text('#branchCutTitle',t('branchCutTitle',{time:timeStr}))
  text('#branchCutDesc',t('branchCutDesc',{time:timeStr}))
  text('#branchCutBtn',t('branchCutBtn',{time:timeStr}))
  const cutList=$('#branchCutList')
  cutList.replaceChildren()
  ROSTER.forEach((_,i)=>{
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
  text('#branchKeepDesc',t('branchKeepDesc',{time:timeStr}))
  text('#branchKeepBtn',t('branchKeepBtn'))
  const keepList=$('#branchKeepList')
  keepList.replaceChildren()
  if(keepStory.won){
    const li=document.createElement('li');li.className='win'
    li.textContent=t('branchKeepResultWin')
    keepList.append(li)
  }else{
    ROSTER.forEach((_,i)=>{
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
  const rescuers=rescuersFor(keepStory,fallenId)
  if(keepStory.won){
    rescueBox.className=''
    rescueBox.textContent=t('branchKeepResultWin')
  }else if(rescuers.length){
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
function commitBranch(useKeep){
  if(mode!=='branch'||!pendingBranch)return
  const {cutStory,keepStory,fallenId}=pendingBranch
  audio.click()
  audio.rewind()
  story=useKeep?keepStory:cutStory
  rescueHint=useKeep?{fallen:fallenId,rescuers:rescuersFor(keepStory,fallenId)}:null
  pendingBranch=null
  persist()
  show('#branch',false)
  menu()
}

async function fight(){
  if(mode!=='menu')return
  audio.activate()
  if(!options(story).length){resetStory(true);return}
  rescueHint=null
  mode='loading'
  audio.click()
  $('#fight').disabled=true
  const slow=setTimeout(()=>text('#enterLabel',t('loading')),180)
  scene=await sceneReady
  clearTimeout(slow)
  if(!scene){
    text('#enterLabel',t('reload'))
    $('#fight').disabled=false
    $('#fight').onclick=()=>location.reload()
    return
  }
  clearInput()
  w=begin(story,choice)
  if(story.layer)audio.rewind()
  hideOverlays()
  show('#backdrop',false)
  for(const s of ['#hud','#field','#stop','#meter','#hurt'])show(s,true)
  show('#joystick',matchMedia('(pointer:coarse)').matches)
  portrait($('.avatar'),choice)
  text('.layer span',t('layer',{n:w.layer}))
  prev=measured=performance.now()
  fps=frames=high=low=lag=0
  meter.textContent=''
  scene.reset(w)
  $('#listen').setAttribute('aria-pressed','false')
  $('#map').setAttribute('aria-expanded','false')
  drawMap(w,scene.cam)
  uiTick=-1
  mode='play'
  updateHud()
  if(w.pending)growth()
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
  if(uiTick===w.tick)return
  uiTick=w.tick
  if(w.tick%3===0||!$('#map').dataset.drawn){drawMap(w,scene.cam);$('#map').dataset.drawn=1}
  const p=w.player
  text('.name',heroName(p.id).split(' ')[0]+' · '+t('levelShort',{n:p.level}))
  $('#xp i').style.transform='scaleX('+p.xp/p.level+')'
  show('#pain',!!p.skills.pain)
  if(p.skills.pain){
    const wait=p.coolUntil-w.tick
    $('#pain').disabled=wait>0
    $('#pain').setAttribute('aria-pressed',String(!!p.primed))
    text('#pain span',wait>0?t('cooldownSec',{n:Math.ceil(wait/HZ)}):t('tortureSkill'))
  }
  text('time',clock(w.tick))
  text('.stats span',w.kills+' / '+w.enemies.length)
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
    text('#target span',tRole(enemy.roleKey)+' · '+tWeapon(enemy.arm.key))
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
  if(mode==='menu'||mode==='title'||mode==='loading'||mode==='branch'||mode==='roster'||mode==='settings')return
  const dt=Math.max(0,Math.min(240,now-prev))
  prev=now
  if(mode==='play'){
    const start=performance.now()
    lag+=dt
    while(lag>=interval){
      lag-=interval
      advance(w,controls())
      scene.consume(w);audio.foley(w)
      if(w.player.started>=0)queuedUntil=0
      if(w.pending){growth();break}
      if(w.finished){
        endTime=now
        mode='end'
        clearInput()
        show('#stop',false)
        if(w.player.dead&&w.hadFuture){
          const cutStory=canon(w)
          const keepStory=continueAfterDeath(story,w)
          pendingBranch={cutStory,keepStory,world:w}
        }else{
          // Commit immediately when there is no future branch to choose between.
          story=canon(w)
          w.tracks=story.tracks
          w.prior=[];w.readers=[]
          persist()
          pendingBranch=null
        }
        break
      }
    }
    scene.paint(w,lag/interval,dt)
    updateHud()
    frameMs=frameMs*.93+(performance.now()-start)*.07
    updateMeter(now)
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
        text('#flash',story.won?t('victory'):t('death'))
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
  text('#levelTitle',t('levelTitle',{n:p.build.length+2}))
  text('#levelHero',t('levelSub',{name:heroName(p.id),hp:HP_STEP}))
  const group=$('#skills')
  group.replaceChildren()
  paths[p.profile].forEach(([key],i)=>{
    const b=document.createElement('button'),rank=(p.skills[key]||0)+1
    const [title,effect]=tSkill(key,rank,curve,healRadius,cooldown)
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
  // A completed ground order must not drag a charging fighter back.
  if(input.go&&dist(w.player,input.go)<=2)input={}
  if(mouse?.move){
    let p=scene.toMap(mouse.x,mouse.y)
    input={go:ground(p.x,p.y)}
  }
  return {...extra,...input,sprint,seek:seek||!!mouse?.attack}
}
function popup(title,action,yes,no){
  resumeMode=mode
  mode='dialog';accept=action
  clearInput()
  text('#modal h2',title);text('#confirm',yes);text('#back',no)
  show('#modal',true)
}
function pause(){
  if(mode==='play')popup(t('pause'),unpause,t('continueBtn'),t('toHeroSelect'))
}
function unpause(){
  show('#modal',false)
  mode=resumeMode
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

$('#titleContinue').onclick=()=>{if(hasActiveStory()){audio.activate();audio.click();menu()}}
$('#titleStart').onclick=()=>{
  audio.activate();audio.click()
  if(hasActiveStory())popup(t('confirmNewStory'),()=>resetStory(true),t('confirmNewStoryYes'),t('cancel'))
  else if(story.layer>0)resetStory(true)
  else menu()
}
$('#titleSettings').onclick=()=>{audio.activate();audio.click();openSettings('title')}
$('#toTitle').onclick=()=>{audio.click();titleScreen()}
$('#rosterBtn').onclick=()=>{audio.click();openRoster()}
$('#rosterClose').onclick=closeRoster
$('#settingsClose').onclick=closeSettings
$('#branchCutBtn').onclick=()=>commitBranch(false)
$('#branchKeepBtn').onclick=()=>commitBranch(true)

$('#reset').onclick=()=>popup(t('confirmNewStory'),()=>resetStory(true),t('confirmNewStoryYes'),t('cancel'))
$('#back').onclick=()=>resumeMode==='play'?menu():unpause()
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
  if(mode==='growth'){
    if(!e.repeat&&/^Digit[123]$/.test(e.code))chooseBranch(Number(e.code.slice(-1))-1)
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
    if(mode==='dialog')unpause()
    else if(mode==='play')pause()
    else if(mode==='menu')titleScreen()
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
  }else if(mode==='title'&&!e.repeat){
    if(e.code==='Enter'&&e.target===document.body){
      if(hasActiveStory())menu()
      else $('#titleStart').click()
    }
  }
}
window.onkeyup=e=>pressed.delete(e.code)
window.onblur=()=>{clearInput();if(mode==='play')pause()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.onresize=()=>{
  scene?.resize()
  if(mode==='growth'||mode==='branch'||mode==='dialog'&&resumeMode==='play')scene.paint(w,0,0)
}
for(let i=0;i<60;i++){
  const spark=document.createElement('i')
  spark.style.cssText='left:'+Math.random()*100+'%;width:'+(1+Math.random()*2)+'px;height:'+(1+Math.random()*3)+'px;animation-delay:-'+Math.random()*15+'s;animation-duration:'+(6+Math.random()*8)+'s'
  $('#sparks').append(spark)
}
story=await loadStory()
titleScreen()
