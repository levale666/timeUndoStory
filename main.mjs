import {paths,HP_STEP,namesFor,partyOrder} from './engine/heroes.mjs'
import {chart} from './engine/chart.mjs'
import {HZ,ROSTER,TYPES,learn,advance,begin,canon,clock,emptyStory,ground,dist,living,options,visible} from './engine/world.mjs'
import {createScene} from './engine/scene.mjs'
import * as audio from './engine/sound.mjs'

const $=sel=>document.querySelector(sel)
const show=(sel,on)=>$(sel).hidden=!on
const symbol=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const text=(sel,val)=>{const el=$(sel);if(el.textContent!==val)el.textContent=val}
const panel=$('#party'),field=$('#field'),meter=$('#meter')
const drawMap=chart($('#map canvas'))
function toggleMap(){
  $('#map').setAttribute('aria-expanded',$('#map').getAttribute('aria-expanded')!=='true')
}
$('#map').onclick=toggleMap
const version='0.1.2.4'
const stamp=t=>clock(t)+','+Math.floor(t%HZ*10/HZ)
let scene,w,saveDB,story,choice=0,mode='loading',resumeMode='',accept
let pressed=new Set(),input={},mouse=null,stick=null,touchAtk=false,queuedUntil=0
let prev=0,lag=0,endTime=0,uiTick=-1,detail=false
let frames=0,measured=0,fps=0,low=0,high=0,frameMs=0
const interval=1000/HZ
const sceneReady=createScene(field,()=>{if(mode==='play')pause()}).catch(e=>{console.error(e);return null})

async function loadStory(){
  return new Promise(resolve=>{
    let open
    try{open=indexedDB.open('timeUndoStory',1)}catch{return resolve(emptyStory())}
    open.onupgradeneeded=()=>open.result.createObjectStore('battles')
    open.onerror=open.onblocked=()=>resolve(emptyStory())
    open.onsuccess=()=>{
      saveDB=open.result
      function read(key){
        const req=saveDB.transaction('battles').objectStore('battles').get(key)
        req.onsuccess=()=>{
          const saved=req.result
          if(key===version){
            if(saved?.map?.jobs)return resolve(saved)
            return read('0.1.2.3')
          }
          if(!saved?.map?.jobs&&key==='0.1.2.3')return read('0.1.2.2')
          if(!saved?.map?.jobs&&key==='0.1.2.2')return read('0.1.2.1')
          // 123 already stores the correct healing boundary for older imports.
          // Copy the latest save without replaying or changing its timeline.
          const created=saved?.map?.jobs?(key==='0.1.2.3'?saved:{...saved,legacyTicks:saved.ticks,
            names:key==='0.1.2.1'?namesFor(saved.map.seed):saved.names}):emptyStory()
          persist(created)
          resolve(created)
        }
        req.onerror=()=>resolve(emptyStory())
      }
      read(version)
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
function resetStory(){
  story=emptyStory()
  persist()
  menu()
}
function portrait(el,i){
  const {art,panel}=ROSTER[i]
  el.style.setProperty('--pos',panel*50+'%')
  el.style.setProperty('--image','url(assets/'+['heroes','party-0','party-1'][art]+'.webp)')
}
function mark(i,play=true){
  if(!options(story).includes(i))return
  if(play){audio.activate();audio.click()}
  choice=i
  text('#bio',ROSTER[i].bio)
  for(const el of panel.children)el.setAttribute('aria-pressed',Number(el.dataset.hero)===choice)
  text('#enterLabel',story.status[choice]?.saved?'Продолжить':'В бой')
}
function menu(){
  w=null
  mode='menu'
  const picks=options(story)
  show('#menu',true)
  for(const item of ['#hud','#hurt','#meter','#field','#stop','#flash','#modal','#growth'])show(item,false)
  show('#reset',story.layer>0&&picks.length>0)
  const ended=!picks.length
  const title=ended?(story.won?'Победа':'Деревня пала'):story.layer?'Слой '+(story.layer+1)+' · Выберите героя':'Выберите героя'
  text('#subtitle',ended?title:title+'  ·  '+story.pool+' / '+ROSTER.length)
  $('#menu').dataset.size=story.pool>4?'many':story.pool===4?'four':'three'
  show('#bio',!ended)
  panel.replaceChildren()
  const order=partyOrder(story)
  order.forEach(i=>{
    const {kind}=ROSTER[i]
    const t=TYPES[kind],s=story.status[i],b=document.createElement('button')
    b.type='button';b.className='card';b.dataset.kind=kind;b.dataset.hero=i
    b.dataset.status=s?.dead?'dead':s?.saved?'saved':'ready'
    portrait(b,i)
    b.setAttribute('aria-label',t.name+' · '+story.names[i])
    const fresh=!ended&&i>=story.previousPool
    b.disabled=!picks.includes(i)
    const label=s?.dead?'Гибель · '+stamp(s.dead):s?.saved?(s.cut?'Откат':'Спасение')+' · '+stamp(s.saved):kind===2?'Обычный посох':t.weapon
    b.innerHTML='<span class="art"></span>'+(fresh?'<span class="arrival">Подмога</span>':'')+
      [0,1,2,3].map(j=>'<svg class="trim t'+j+'" viewBox="0 0 60 60"><use href="#corner"/></svg>').join('')+
      '<span class="info"><span class="insignia">'+symbol(s?.dead?'broken':s?.saved?'time':'weapon'+(kind===8?0:kind))+'</span>'+
      '<span class="class">'+(kind===2?'Маг':t.name)+'</span><span class="person">'+story.names[i]+'</span>'+
      '<span class="detail">'+(s?.level>1?'Ур. '+s.level+' · ':'')+label+'</span></span><span class="seal"></span>'
    b.onclick=()=>mark(i)
    b.ondblclick=()=>{if(!b.disabled){mark(i,false);fight()}}
    panel.append(b)
  })
  if(!ended)mark(order[0],false)
  else text('#enterLabel','Новая история')
  $('#fight').disabled=false
}
async function fight(){
  if(mode!=='menu')return
  audio.activate()
  if(!options(story).length){resetStory();return}
  mode='loading'
  audio.click()
  $('#fight').disabled=true
  const slow=setTimeout(()=>text('#enterLabel','Загрузка…'),180)
  scene=await sceneReady
  clearTimeout(slow)
  if(!scene){
    text('#enterLabel','Перезагрузить')
    $('#fight').disabled=false
    $('#fight').onclick=()=>location.reload()
    return
  }
  clearInput()
  w=begin(story,choice)
  if(story.layer)audio.rewind()
  show('#menu',false)
  for(const s of ['#hud','#field','#stop','#meter','#hurt'])show(s,true)
  show('#joystick',matchMedia('(pointer:coarse)').matches)
  portrait($('.avatar'),choice)
  text('.layer span','Слой '+w.layer)
  prev=measured=performance.now()
  fps=frames=high=low=lag=0
  meter.textContent=''
  scene.reset(w)
  $('#map').setAttribute('aria-expanded',false)
  drawMap(w,scene.cam)
  uiTick=-1
  mode='play'
  updateHud()
  if(w.pending)growth()
  requestAnimationFrame(frame)
}
function updateHud(){
  if(uiTick===w.tick)return
  uiTick=w.tick
  if(w.tick%3===0||!$('#map').dataset.drawn){drawMap(w,scene.cam);$('#map').dataset.drawn=1}
  const p=w.player
  text('.name',story.names[p.id].split(' ')[0]+' · Ур. '+p.level)
  $('#xp i').style.transform='scaleX('+p.xp/p.level+')'
  show('#pain',!!p.skills.pain)
  if(p.skills.pain){
    const wait=p.coolUntil-w.tick
    $('#pain').disabled=wait>0
    $('#pain').setAttribute('aria-pressed',!!p.primed)
    text('#pain span',wait>0?Math.ceil(wait/HZ)+' с':'Истязание')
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
    text('#target span',enemy.type.name+' · '+enemy.arm.name)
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
  if(mode==='menu'||mode==='loading')return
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
        // Commit on the death tick. Ending animation and tab visibility do not own the save.
        story=canon(w)
        w.tracks=story.tracks
        w.prior=[];w.readers=[]
        persist()
        endTime=now
        mode='end'
        clearInput()
        show('#stop',false)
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
    if(elapsed>=460&&$('#flash').hidden){
      text('#flash',story.won?'Победа':'Гибель')
      show('#flash',true)
      audio.rewind()
    }
    if(elapsed>=1690){
      menu()
      return
    }
  }
  requestAnimationFrame(frame)
}
function growth(){
  mode='growth'
  lag=0
  clearInput()
  const p=w.player
  text('#levelTitle','Уровень '+(p.build.length+2))
  text('#levelHero',story.names[p.id]+'  ·  +'+HP_STEP+' к максимуму здоровья')
  const group=$('#skills')
  group.replaceChildren()
  paths[p.profile].forEach(([key,title,effect],i)=>{
    const b=document.createElement('button'),rank=(p.skills[key]||0)+1
    b.innerHTML='<kbd>'+(i+1)+'</kbd><span><strong>'+title+'</strong><em>'+effect(rank)+'</em></span><b>'+rank+'</b>'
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
$('#pain').onclick=()=>{if(mode==='play')torture=true}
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
  if(mode==='play')popup('Пауза',unpause,'Продолжить','К выбору героя')
}
function unpause(){
  show('#modal',false)
  mode=resumeMode
  measured=prev=performance.now()
  frames=lag=0
}
$('#reset').onclick=()=>popup('Начать новую историю?',resetStory,'Начать заново','Отмена')
$('#back').onclick=()=>resumeMode==='play'?menu():unpause()
$('#confirm').onclick=()=>accept()
$('#fight').onclick=fight
$('#stop').onclick=pause
$('#sound').onclick=()=>{
  audio.toggle()
  $('#sound').setAttribute('aria-pressed',audio.enabled)
  $('#sound').innerHTML=symbol(audio.enabled?'audio':'muted')
}
if(!document.fullscreenEnabled)show('#full',false)
$('#full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()}catch{show('#full',false)}
}
document.addEventListener('fullscreenchange',()=>$('#full').innerHTML=symbol(document.fullscreenElement?'minimize':'maximize'))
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
  if(e.code==='Escape'&&!e.repeat){
    if(mode==='dialog')unpause()
    else pause()
  }else if(mode==='play'){
    if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
    if(e.code==='Space'&&!e.repeat)queuedUntil=w.tick+5
    if(e.code==='KeyQ'&&!e.repeat&&w.player.skills.pain)torture=true
    if(e.code==='KeyM'&&!e.repeat)toggleMap()
    if(e.code==='F3'){e.preventDefault();detail=!detail}
    pressed.add(e.code)
  }else if(mode==='menu'&&!e.repeat){
    if(/^Digit[1-8]$/.test(e.code))mark(Number(panel.children[Number(e.code.slice(5))-1]?.dataset.hero))
    if(e.code==='Enter'&&e.target===document.body)fight()
  }
}
window.onkeyup=e=>pressed.delete(e.code)
window.onblur=()=>{clearInput();if(mode==='play')pause()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.onresize=()=>{
  scene?.resize()
  if(mode==='growth'||mode==='dialog'&&resumeMode==='play')scene.paint(w,0,0)
}
for(let i=0;i<60;i++){
  const spark=document.createElement('i')
  spark.style.cssText='left:'+Math.random()*100+'%;width:'+(1+Math.random()*2)+'px;height:'+(1+Math.random()*3)+'px;animation-delay:-'+Math.random()*15+'s;animation-duration:'+(6+Math.random()*8)+'s'
  $('#sparks').append(spark)
}
story=await loadStory()
menu()
