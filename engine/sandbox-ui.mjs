// Sandbox Camp UI renderer:
// Modern dark-fantasy tactical RPG interface:
// - Clean color language: Gold border = Native class item, Emerald badge/border = Upgrade
// - Free interactive Talent allocation & respec right in the Hero Sheet
// - Auto-respec confirmation warning when equipping a weapon that changes combat profile
// - Scalable <select> hero pickers (works for 3, 15, or 50+ heroes) & buyer-first Shop
import {BASE_CLASSES,SUBCLASSES,ARMOR_SLOTS,TIER_ROMAN,PROMOTE_LEVEL,SANDBOX_WEAPONS,WEAPON_ARMOR_WEIGHTS,
  computeArmorStats,evaluateItemForHero} from './sandbox-data.mjs'
import {heroPortraitIndex,ensureSandboxLevel,hireFromTavern,shopCatalogForHero,buyCatalogItem,
  heroTalentBudget,heroAvailableBranches,allocateHeroTalent,resetHeroTalents,wouldChangeWeaponProfile,
  sellStashItem,equipStashItem,unequipHeroSlot,toggleHeroDeploy,promoteSandboxHero,rollTavern} from './sandbox.mjs'
import {itemTile} from './gear.mjs'
import {effects} from './effects.mjs'
import {getLang,t,tSb,tSkill} from './i18n.mjs'
import {xpNeeded} from './heroes.mjs'

const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]))

let iconAtlas=null
const iconCache=new Map()
function iconUrl(tileName){
  if(!tileName)return ''
  if(iconCache.has(tileName))return iconCache.get(tileName)
  if(!iconAtlas)iconAtlas=effects()
  const box=iconAtlas.tiles[tileName]
  if(!box)return ''
  const c=document.createElement('canvas')
  c.width=c.height=64
  const ctx=c.getContext('2d')
  ctx.drawImage(iconAtlas.canvas,box[0],box[1],box[2],box[3],4,4,56,56)
  const url=c.toDataURL('image/png')
  iconCache.set(tileName,url)
  return url
}
function itemIconName(item,fallbackSlot=null){
  if(!item){
    if(fallbackSlot==='helmet')return 'helmet'
    if(fallbackSlot==='gloves')return 'gloves'
    if(fallbackSlot==='boots')return 'boots'
    if(fallbackSlot==='greaves')return 'greaves'
    if(fallbackSlot==='chest')return 'mail'
    return 'sword'
  }
  if(item.kind==='weapon')return itemTile(item.key)||'sword'
  if(item.slot==='chest')return item.weight==='cloth'?'robe':item.weight==='leather'?'leather':'mail'
  return item.slot
}
function iconImgHtml(item,fallbackSlot=null,isNative=false){
  const url=iconUrl(itemIconName(item,fallbackSlot))
  const cls='sb-ico'+(item?(item.tier>=5?' high':''):' empty')
  const img=url?`<img class="${cls}" src="${url}" alt="">`:`<div class="${cls}"></div>`
  const star=isNative?`<span class="sb-ico-star" title="${esc(tSb('nativeBadge'))}">★</span>`:''
  return `<div class="sb-ico-wrap">${img}${star}</div>`
}

export function sandboxPortraitPosition(idx){
  const id=Number.isInteger(idx)&&idx>=0&&idx<60?idx:0
  return `${id%10*100/9}% ${Math.floor(id/10)*20}%`
}
function sandboxPortraitStyle(idx){
  return '--face:'+sandboxPortraitPosition(idx)
}
export function itemName(item){
  return getLang()==='ru'?(item.nameRu||item.nameEn||''):(item.nameEn||item.nameRu||'')
}
export function heroClassLabel(hero){
  const lang=getLang()
  const base=BASE_CLASSES[hero.baseClass]||BASE_CLASSES.soldier
  const sub=hero.subclass?SUBCLASSES[hero.subclass]:null
  const bName=lang==='ru'?base.ru:base.en
  if(sub)return (lang==='ru'?sub.ru:sub.en)+' · '+bName
  const cat=hero.weapon?.cat||hero.weaponItem?.cat||SANDBOX_WEAPONS[hero.key]?.cat
  if(cat)return bName+' · '+tSb('cats.'+cat)
  return bName
}

export function createSandboxUI({getSandbox,persistSandbox,onEnterBattle,onOpenSettings,onConfirmAction,click}){
  let tab='mission',selectedUid=null,stashFilter='all',squadFilter='all',slotFilter=null,promoteUid=null

  function selectedHero(sb){
    let h=sb.roster.find(x=>x.uid===selectedUid)
    if(!h&&sb.roster.length){h=sb.roster[0];selectedUid=h.uid}
    return h
  }

  function itemStatsText(item){
    if(item.kind==='weapon'){
      const w=SANDBOX_WEAPONS[item.key]
      if(!w)return ''
      const parts=[tSb('cats.'+w.cat)]
      if(w.damage)parts.push(`${tSb('statDmg')} ${w.damage}`)
      if(w.healPower)parts.push(`${tSb('statHeal')} ${w.healPower}`)
      if(w.auraArmor)parts.push(tSb('statAura',{arm:w.auraArmor,haste:Math.round(w.auraHaste*100)}))
      if(w.cleave)parts.push(tSb('statCleave'))
      if(w.pierce)parts.push(tSb('statPierce',{n:Math.round(w.pierce*100)}))
      if(w.shield)parts.push(tSb('statBlock',{n:Math.round(w.shield.shot*100)}))
      const weights=(WEAPON_ARMOR_WEIGHTS[w.cat]||[]).map(wt=>tSb('weights.'+wt)).join(', ')
      if(weights)parts.push(tSb('weaponArmorHint',{list:weights}))
      return parts.join(' · ')
    }
    const parts=[`${tSb('slots.'+item.slot)} (${tSb('weights.'+item.weight)})`,`+${item.armor} ${tSb('statArmor').toLowerCase()}`]
    if(item.hp)parts.push(`+${item.hp} ${tSb('statHp').toLowerCase()}`)
    if(item.crit)parts.push(`+${Math.round(item.crit*100)}% ${tSb('statCrit').toLowerCase()}`)
    if(item.spell)parts.push(tSb('statSpell',{n:Math.round(item.spell*100)}))
    if(item.haste)parts.push(`+${Math.round(item.haste*100)}% ${tSb('statHaste').toLowerCase()}`)
    return parts.join(' · ')
  }

  // Upgrade pill only when strictly better or empty slot (Gold border handles Native cleanly!)
  function upgradePillHtml(item,ev){
    if(!ev.isUpgrade)return ''
    if(ev.isEmptySlot)return `<span class="sb-up-pill">${esc(tSb('emptySlotBadge'))}</span>`
    if(item.kind==='armor'&&ev.deltaArmor>0)return `<span class="sb-up-pill">${esc(tSb('deltaArmor',{n:ev.deltaArmor}))}</span>`
    if(ev.deltaTier>0)return `<span class="sb-up-pill">${esc(tSb('deltaTier',{n:ev.deltaTier}))}</span>`
    return `<span class="sb-up-pill">${esc(tSb('deltaUpgrade'))}</span>`
  }

  function comparisonHtml(hero,item,ev){
    if(!hero||!item)return ''
    if(ev.isEmptySlot)return `<div class="sb-compare">${esc(tSb('equippedEmpty'))}</div>`
    const cur=ev.current
    const curShort=`${itemName(cur)} (${tSb('tierLabel',{t:TIER_ROMAN[cur.tier||1]})}`+
      (cur.kind==='armor'?` · +${cur.armor} ${tSb('statArmor').toLowerCase()}`:'')+')'
    return `<div class="sb-compare">${esc(tSb('equippedNow',{item:curShort}))}</div>`
  }

  function cardStateClass(item,ev){
    const c=['sb-item-card']
    if(ev.isNative)c.push('native')
    if(ev.isUpgrade)c.push('upgrade')
    if(item.tier>=5)c.push('high')
    return c.join(' ')
  }

  // Confirm with auto-respec warning if equipping `item` switches the hero's combat skill profile!
  function confirmEquipFlow(sb,hero,item,doEquip){
    const sw=wouldChangeWeaponProfile(hero,item)
    if(sw&&sw.spent>0&&onConfirmAction){
      const fromLbl=sw.oldCat?tSb('cats.'+sw.oldCat):sw.oldProfile
      const toLbl=sw.newCat?tSb('cats.'+sw.newCat):sw.newProfile
      onConfirmAction(
        tSb('profileSwitchMsg',{from:fromLbl,to:toLbl,spent:sw.spent}),
        tSb('profileSwitchConfirm'),
        ()=>{doEquip(true);persistSandbox();render()}
      )
      return
    }
    doEquip(Boolean(sw))
    persistSandbox()
    render()
  }

  function buildHeroSelect(sb,labelText){
    const lang=getLang(),cur=selectedHero(sb)
    const wrap=document.createElement('div');wrap.className='sb-select-wrap'
    const lbl=document.createElement('label');lbl.textContent=labelText
    const sel=document.createElement('select');sel.className='sb-select'
    for(const h of sb.roster){
      const opt=document.createElement('option')
      opt.value=h.uid
      const name=lang==='ru'?h.names.ru:h.names.en
      const {free}=heroTalentBudget(h)
      opt.textContent=`${name} · ${heroClassLabel(h)} · ${t('levelShort',{n:h.level})}`+(free?` (${tSb('talentsBadge',{n:free})})`:'')
      if(cur?.uid===h.uid)opt.selected=true
      sel.append(opt)
    }
    sel.onchange=()=>{click();selectedUid=sel.value;render()}
    wrap.append(lbl,sel)
    return wrap
  }

  function sortItemsForHero(items,hero){
    return items.slice().sort((a,b)=>{
      const ea=evaluateItemForHero(hero,a),eb=evaluateItemForHero(hero,b)
      const sa=(ea.isUpgrade?4:0)+(ea.isNative?2:0)+(ea.isEmptySlot?1:0)
      const sbScore=(eb.isUpgrade?4:0)+(eb.isNative?2:0)+(eb.isEmptySlot?1:0)
      if(sbScore!==sa)return sbScore-sa
      return (b.tier||1)-(a.tier||1)
    })
  }

  function setTab(nextTab){
    tab=nextTab
    render()
  }

  function render(){
    const sb=getSandbox()
    if(!sb)return
    $('#sbTitle').textContent=tSb('title')
    $('#sbGold').textContent=tSb('gold',{n:sb.gold})
    $('#sbCleared').textContent=tSb('cleared',{n:sb.highestCleared})
    const sbSetLbl=$('#sbSettings span')
    if(sbSetLbl)sbSetLbl.textContent=t('settings')

    const totalFreeTalents=sb.roster.reduce((sum,h)=>sum+heroTalentBudget(h).free,0)
    const tabLabels={
      mission:tSb('tabMission'),
      squad:tSb('tabSquad',{n:sb.roster.length})+(totalFreeTalents?` · +${totalFreeTalents}`:''),
      stash:tSb('tabStash',{n:sb.stash.length}),
      tavern:tSb('tabTavern'),
      shop:tSb('tabShop')
    }
    for(const el of $('#sbTabs').children){
      const k=el.dataset.tab
      el.textContent=tabLabels[k]
      el.setAttribute('aria-selected',String(tab===k))
      el.onclick=()=>{click();tab=k;render()}
    }

    const body=$('#sbBody')
    body.replaceChildren()
    if(tab==='mission')renderMission(sb,body)
    else if(tab==='squad')renderSquad(sb,body)
    else if(tab==='stash')renderStash(sb,body)
    else if(tab==='tavern')renderTavern(sb,body)
    else if(tab==='shop')renderShop(sb,body)
  }

  function renderMission(sb,body){
    const lang=getLang()
    const wrap=document.createElement('div');wrap.className='sb-mission-screen'

    if(sb.lastResult){
      const r=sb.lastResult
      const resEl=document.createElement('div');resEl.className='sb-result'
      const head=tSb('resultHead',{level:r.level,type:tSb('archetypes.'+r.archetype)})
      let text=tSb('resultBody',{gold:r.goldEarned,loot:r.lootCount})
      if(r.afterBattle||r.chests)text+=tSb('resultSweep',{items:r.afterBattle,chests:r.chests})
      if(r.recruited){
        const rName=lang==='ru'?r.recruited.names.ru:r.recruited.names.en
        const rCls=lang==='ru'?BASE_CLASSES[r.recruited.baseClass].ru:BASE_CLASSES[r.recruited.baseClass].en
        text+=tSb('resultRecruit',{name:rName,cls:rCls,level:r.recruited.level})
      }
      resEl.innerHTML=`<strong>${esc(head)}</strong><span>${esc(text)}</span>`
      if(r.loot?.length){
        const listStr=r.loot.map(it=>`${itemName(it)} (${tSb('tierLabel',{t:TIER_ROMAN[it.tier||1]})})`).join(', ')
        const lootRow=document.createElement('div');lootRow.className='sb-res-loot'
        const sp=document.createElement('span');sp.textContent=tSb('extractedList',{list:listStr})
        const btn=document.createElement('button');btn.type='button';btn.className='sb-btn'
        btn.textContent=tSb('openStash')
        btn.onclick=()=>{click();tab='stash';render()}
        lootRow.append(sp,btn)
        resEl.append(lootRow)
      }
      wrap.append(resEl)
    }

    const board=document.createElement('div');board.className='sb-panel'
    const maxLv=sb.highestCleared+1
    const startLv=Math.max(1,Math.min(maxLv-11,sb.currentLevel-6))
    const endLv=Math.min(maxLv,startLv+11)

    const head=document.createElement('h3');head.className='sb-panel-title'
    head.textContent=tSb('tabMission')
    board.append(head)

    const lvGrid=document.createElement('div');lvGrid.className='sb-levels-grid'
    if(startLv>1){
      const b=document.createElement('button');b.type='button';b.className='sb-lv-card'
      b.innerHTML=`<span class="sb-lv-num">« 1</span><span class="sb-lv-sub">${esc(tSb('tierLabel',{t:TIER_ROMAN[1]}))}</span>`
      b.onclick=()=>{click();ensureSandboxLevel(sb,1,false);persistSandbox();render()}
      lvGrid.append(b)
    }
    for(let lv=startLv;lv<=endLv;lv++){
      const cleared=lv<=sb.highestCleared
      const tier=Math.max(1,Math.min(9,Math.ceil(lv/2)))
      const b=document.createElement('button');b.type='button'
      b.className='sb-lv-card'+(cleared?' cleared':'')
      b.setAttribute('aria-pressed',String(lv===sb.currentLevel))
      b.innerHTML=`<span class="sb-lv-num">${esc(tSb('levelBtn',{n:lv}))}${cleared?' ✓':''}</span>`+
        `<span class="sb-lv-sub">${esc(tSb('tierLabel',{t:TIER_ROMAN[tier]}))}</span>`
      b.onclick=()=>{click();ensureSandboxLevel(sb,lv,false);persistSandbox();render()}
      lvGrid.append(b)
    }
    if(endLv<maxLv){
      const b=document.createElement('button');b.type='button';b.className='sb-lv-card'
      b.innerHTML=`<span class="sb-lv-num">${maxLv} »</span><span class="sb-lv-sub">${esc(tSb('tierLabel',{t:TIER_ROMAN[Math.min(9,Math.ceil(maxLv/2))]}))}</span>`
      b.onclick=()=>{click();ensureSandboxLevel(sb,maxLv,false);persistSandbox();render()}
      lvGrid.append(b)
    }
    board.append(lvGrid)

    const curLv=sb.currentLevel
    const lvData=sb.levels[curLv]
    const expTier=Math.max(1,Math.min(9,Math.ceil(curLv/2)))
    const scaleKey=curLv<=2?'small':curLv<=5?'medium':curLv<=9?'large':'huge'
    const isRevealed=Boolean(lvData?.revealed||lvData?.cleared)&&Boolean(lvData?.map?.meta?.archetype)
    let profileLine=`<div class="sb-hidden-hint">${esc(tSb('hiddenHint'))}</div>`
    if(isRevealed){
      const m=lvData.map,meta=m.meta
      const lvls=(m.jobs||[]).map(j=>j.level||1)
      const minL=lvls.length?Math.min(...lvls):curLv,maxL=lvls.length?Math.max(...lvls):curLv
      const lvlSpan=minL===maxL?String(minL):`${minL}–${maxL}`
      profileLine=`<div class="sb-revealed-meta">${esc(tSb('revealedMap',{
        type:tSb('archetypes.'+meta.archetype),
        theme:tSb('themes.'+(meta.theme||'moor')),
        enemies:(m.jobs||[]).length,
        levels:lvlSpan
      }))}</div>`
    }
    const brief=document.createElement('div');brief.className='sb-mission-brief'
    brief.innerHTML=`<div class="sb-brief-info">`+
      `<div class="sb-brief-head">${esc(tSb('levelTag',{n:curLv}))}</div>`+
      `<div class="sb-brief-meta">${esc(tSb('missionScale.'+scaleKey))} · ${esc(tSb('missionTier',{tier:TIER_ROMAN[expTier]}))}</div>`+
      profileLine+
      `</div>`
    const btns=document.createElement('div');btns.className='sb-mission-btns'
    const rerollBtn=document.createElement('button');rerollBtn.type='button';rerollBtn.id='sbReroll';rerollBtn.className='secondary sb-sm-btn'
    rerollBtn.textContent=tSb('rerollMap')
    rerollBtn.onclick=()=>{click();sb.lastResult=null;ensureSandboxLevel(sb,sb.currentLevel,true);persistSandbox();render()}
    const fightBtn=document.createElement('button');fightBtn.type='button';fightBtn.id='sbFight';fightBtn.className='primary sb-go-btn'
    fightBtn.innerHTML=`<svg aria-hidden="true"><use href="#swords"/></svg><span id="sbFightLabel">${esc(tSb('enterLevel',{n:curLv}))}</span>`
    fightBtn.onclick=()=>{click();onEnterBattle(sb.currentLevel)}
    btns.append(rerollBtn,fightBtn)
    brief.append(btns)
    board.append(brief)
    wrap.append(board)

    const deployed=sb.roster.filter(h=>h.deployed)
    const sqPanel=document.createElement('div');sqPanel.className='sb-panel'
    const sqHead=document.createElement('div');sqHead.className='sb-panel-title'
    const sqTitle=document.createElement('span');sqTitle.textContent=tSb('deployedSummary',{n:deployed.length})
    const sqBtn=document.createElement('button');sqBtn.type='button';sqBtn.className='sb-btn'
    sqBtn.textContent=tSb('manageSquad')
    sqBtn.onclick=()=>{click();tab='squad';render()}
    sqHead.append(sqTitle,sqBtn)
    sqPanel.append(sqHead)

    const strip=document.createElement('div');strip.className='sb-active-strip'
    for(const h of deployed){
      const card=document.createElement('div');card.className='sb-mini-hero'
      const name=lang==='ru'?h.names.ru:h.names.en
      const {free}=heroTalentBudget(h)
      card.innerHTML=`<div class="sb-port-wrap"><div class="sb-port sm" style="${sandboxPortraitStyle(heroPortraitIndex(h))}"></div><span class="sb-port-lv">${h.level}</span></div>`+
        `<div><div class="sb-h-name">${esc(name)}${free?` <span class="sb-tal-pill">${esc(tSb('talentsBadge',{n:free}))}</span>`:''}</div>`+
        `<div class="sb-h-cls">${esc(heroClassLabel(h))}</div>`+
        `<div class="sb-h-cls">${esc(itemName(h.weapon))} (${esc(tSb('tierLabel',{t:TIER_ROMAN[h.weapon.tier]}))})</div></div>`
      card.onclick=()=>{click();selectedUid=h.uid;tab='squad';render()}
      strip.append(card)
    }
    sqPanel.append(strip)
    wrap.append(sqPanel)

    body.append(wrap)
  }

  function renderSquad(sb,body){
    const lang=getLang()
    const wrap=document.createElement('div');wrap.className='sb-squad-layout'
    const grid=document.createElement('div');grid.className='sb-roster-grid'
    const cur=selectedHero(sb)

    for(const h of sb.roster){
      const card=document.createElement('div')
      card.className='sb-hero-card'+(cur?.uid===h.uid?' selected':'')+(h.deployed?'':' reserve')
      const name=lang==='ru'?h.names.ru:h.names.en
      const canProm=h.level>=PROMOTE_LEVEL&&!h.subclass
      const {free}=heroTalentBudget(h)
      card.innerHTML=`<div class="sb-h-top"><div class="sb-port-wrap"><div class="sb-port md" style="${sandboxPortraitStyle(heroPortraitIndex(h))}"></div><span class="sb-port-lv">${h.level}</span></div>`+
        `<div class="sb-h-meta"><div class="sb-h-name">${esc(name)}</div><div class="sb-h-cls">${esc(heroClassLabel(h))}</div></div></div>`
      const foot=document.createElement('div');foot.className='sb-h-foot'
      const depBtn=document.createElement('button')
      depBtn.type='button';depBtn.className='sb-dep-btn'+(h.deployed?'':' off')
      depBtn.textContent=(h.deployed?'✓ ':'')+tSb(h.deployed?'deployed':'reserve')
      depBtn.onclick=e=>{e.stopPropagation();click();toggleHeroDeploy(sb,h.uid);persistSandbox();render()}
      foot.append(depBtn)
      if(free>0){
        const tb=document.createElement('span');tb.className='sb-tal-pill'
        tb.textContent=tSb('talentsBadge',{n:free})
        foot.append(tb)
      }
      if(canProm){
        const pb=document.createElement('button')
        pb.type='button';pb.className='sb-prom-pill';pb.textContent='★ '+tSb('promoteBtn')
        pb.onclick=e=>{e.stopPropagation();click();openPromote(sb,h.uid)}
        foot.append(pb)
      }
      card.append(foot)
      card.onclick=()=>{click();selectedUid=h.uid;slotFilter=null;render()}
      grid.append(card)
    }

    const ins=document.createElement('div');ins.className='sb-inspector'
    if(cur){
      const base=BASE_CLASSES[cur.baseClass]||BASE_CLASSES.soldier
      const st=computeArmorStats(cur)
      const wDef=SANDBOX_WEAPONS[cur.weapon?.key]||null
      const totalHp=base.hp+(cur.level-1)*10+st.hp
      const critPct=Math.round(((wDef?.crit||.1)+st.critMod)*100)
      const hastePct=Math.round(st.hasteMod*100)
      const hName=lang==='ru'?cur.names.ru:cur.names.en
      const prefStr=st.prefWeights.map(w=>tSb('weights.'+w)).join(', ')

      const needXp=xpNeeded(cur.level),curXp=Math.floor(cur.xp||0)
      const head=document.createElement('div');head.className='sb-ins-head'
      head.innerHTML=`<div class="sb-port-wrap"><div class="sb-port lg" style="${sandboxPortraitStyle(heroPortraitIndex(cur))}"></div><span class="sb-port-lv lg">${cur.level}</span></div>`+
        `<div class="sb-ins-meta"><h3>${esc(hName)}</h3>`+
        `<div class="sb-ins-sub">${esc(heroClassLabel(cur))} · <span class="sb-pref-chip">${esc(tSb('prefArmorLabel',{list:prefStr}))}</span></div>`+
        `<div class="sb-xp-row"><span>${esc(tSb('xpLabel',{cur:curXp,need:needXp}))}</span><div class="sb-xp-bar"><i style="width:${Math.min(100,Math.round(curXp*100/needXp))}%"></i></div></div>`+
        `</div>`
      if(cur.level>=PROMOTE_LEVEL&&!cur.subclass){
        const promBtn=document.createElement('button')
        promBtn.type='button';promBtn.className='primary sb-go-btn'
        promBtn.textContent='★ '+tSb('promoteBtn')
        promBtn.onclick=()=>{click();openPromote(sb,cur.uid)}
        head.append(promBtn)
      }
      ins.append(head)

      const tiles=document.createElement('div');tiles.className='sb-stat-tiles'
      const statEntries=[
        [tSb('statHp'),String(totalHp)],
        [tSb('statArmor'),String(st.armor)],
        [wDef?.healPower?tSb('statHeal'):tSb('statDmg'),String(wDef?.damage||wDef?.healPower||0)],
        [tSb('statCrit'),critPct+'%'],
        [tSb('statHaste'),(hastePct>=0?'+':'')+hastePct+'%'],
        [tSb('statNative'),`${st.matchedSlots}/5`]
      ]
      tiles.innerHTML=statEntries.map(([lbl,val])=>`<div class="sb-stat-box"><span>${esc(lbl)}</span><strong>${esc(val)}</strong></div>`).join('')
      ins.append(tiles)

      // Interactive Talent Allocation & Free Respec Panel!
      const budget=heroTalentBudget(cur)
      const branches=heroAvailableBranches(cur)
      const talBox=document.createElement('div');talBox.className='sb-talents-box'+(budget.free>0?' has-free':'')
      const talHead=document.createElement('div');talHead.className='sb-tal-head'
      const talLeft=document.createElement('div');talLeft.className='sb-tal-title'
      talLeft.innerHTML=`<span>${esc(tSb('talentsTitle'))}</span>`+
        (budget.free>0
          ?`<span class="sb-tal-pill">${esc(tSb('talentsFree',{n:budget.free}))}</span>`
          :`<span class="sb-tal-sub">${esc(tSb('talentsSpent',{spent:budget.spent,earned:budget.earned}))}</span>`)
      talHead.append(talLeft)
      if(budget.spent>0){
        const rst=document.createElement('button');rst.type='button';rst.className='sb-btn ghost'
        rst.textContent='↺ '+tSb('talentsReset')
        rst.onclick=()=>{click();resetHeroTalents(sb,cur.uid);persistSandbox();render()}
        talHead.append(rst)
      }
      talBox.append(talHead)

      const talGrid=document.createElement('div');talGrid.className='sb-tal-grid'
      for(const [key] of branches){
        const rank=cur.skills?.[key]||0
        const [title,curEff]=tSkill(key,Math.max(1,rank))
        const [,nextEff]=tSkill(key,rank+1)
        const card=document.createElement('div')
        card.className='sb-tal-card'+(rank>0?' learned':'')
        card.innerHTML=`<div class="sb-tal-top"><strong>${esc(title)}</strong><span class="sb-tal-rank">${esc(tSb('talentsRank',{n:rank}))}</span></div>`+
          `<div class="sb-tal-eff">${esc(rank>0?curEff:tSb('talentsNext',{eff:nextEff}))}</div>`
        if(budget.free>0){
          const plus=document.createElement('button');plus.type='button';plus.className='sb-tal-plus'
          plus.textContent='+1'
          plus.title=nextEff
          plus.onclick=()=>{click();allocateHeroTalent(sb,cur.uid,key);persistSandbox();render()}
          card.append(plus)
        }
        talGrid.append(card)
      }
      talBox.append(talGrid)
      ins.append(talBox)

      // 6 Clickable Equipment Slots (Gold = Native equipped armor!)
      const slotsGrid=document.createElement('div');slotsGrid.className='sb-slots-grid'
      const wCard=document.createElement('div')
      wCard.className='sb-slot weapon'+(slotFilter==='weapon'?' active-filter':'')
      wCard.title=tSb('clickSlotHint')
      wCard.innerHTML=iconImgHtml(cur.weapon,null,true)+
        `<div class="sb-slot-body">`+
        `<span class="sb-slot-lbl">${esc(cur.weapon?`${tSb('cats.'+cur.weapon.cat)} · ${tSb('tierLabel',{t:TIER_ROMAN[cur.weapon.tier]})}`:tSb('filterWeapons'))}</span>`+
        `<span class="sb-slot-name">${esc(cur.weapon?itemName(cur.weapon):tSb('emptySlot'))}</span>`+
        `<span class="sb-slot-stat">${esc(cur.weapon?itemStatsText(cur.weapon):'')}</span>`+
        `</div>`
      wCard.onclick=()=>{click();slotFilter=slotFilter==='weapon'?null:'weapon';render()}
      slotsGrid.append(wCard)

      for(const slot of ARMOR_SLOTS){
        const item=cur.armor?.[slot]
        const isNative=Boolean(item&&st.prefWeights.includes(item.weight))
        const cell=document.createElement('div')
        cell.className='sb-slot'+(isNative?' native':'')+(slotFilter===slot?' active-filter':'')
        cell.title=tSb('clickSlotHint')
        const lbl=tSb('slots.'+slot)+(item?` · ${tSb('tierLabel',{t:TIER_ROMAN[item.tier]})}`:'')
        cell.innerHTML=iconImgHtml(item,slot,isNative)+
          `<div class="sb-slot-body">`+
          `<span class="sb-slot-lbl">${esc(lbl)}</span>`+
          `<span class="sb-slot-name">${esc(item?itemName(item):tSb('emptySlot'))}</span>`+
          `<span class="sb-slot-stat">${esc(item?itemStatsText(item):'')}</span>`+
          `</div>`
        if(item){
          const ub=document.createElement('button');ub.type='button';ub.className='sb-slot-act'
          ub.textContent=tSb('unequip')
          ub.onclick=e=>{e.stopPropagation();click();unequipHeroSlot(sb,cur.uid,slot);persistSandbox();render()}
          cell.querySelector('.sb-slot-body').append(ub)
        }
        cell.onclick=()=>{click();slotFilter=slotFilter===slot?null:slot;render()}
        slotsGrid.append(cell)
      }
      ins.append(slotsGrid)

      // Matching Stash Drawer
      if(sb.stash.length){
        const qHead=document.createElement('div');qHead.className='sb-quick-head'
        const qLeft=document.createElement('div');qLeft.className='sb-quick-title-wrap'
        const qTitle=document.createElement('span');qTitle.className='sb-slot-lbl'
        qTitle.textContent=tSb('quickEquipTitle')+(slotFilter?' · '+(slotFilter==='weapon'?tSb('filterWeapons'):tSb('slots.'+slotFilter)):'')
        const qLeg=document.createElement('span');qLeg.className='sb-legend'
        qLeg.textContent=tSb('colorLegend')
        qLeft.append(qTitle,qLeg)

        const qFilters=document.createElement('div');qFilters.className='sb-filter-group'
        for(const [k,lbl] of [['all',tSb('filterAll')],['native',tSb('filterNative')],['upgrade',tSb('filterUpgrades')]]){
          const b=document.createElement('button');b.type='button';b.className='sb-lv'
          b.textContent=lbl;b.setAttribute('aria-pressed',String(squadFilter===k))
          b.onclick=()=>{click();squadFilter=k;render()}
          qFilters.append(b)
        }
        if(slotFilter){
          const clr=document.createElement('button');clr.type='button';clr.className='sb-lv'
          clr.textContent=tSb('slotFilterClear')
          clr.onclick=()=>{click();slotFilter=null;render()}
          qFilters.append(clr)
        }
        qHead.append(qLeft,qFilters)
        ins.append(qHead)

        let list=sb.stash.filter(it=>{
          if(slotFilter==='weapon'&&it.kind!=='weapon')return false
          if(slotFilter&&slotFilter!=='weapon'&&it.slot!==slotFilter)return false
          const ev=evaluateItemForHero(cur,it)
          if(squadFilter==='native'&&!ev.isNative)return false
          if(squadFilter==='upgrade'&&!ev.isUpgrade)return false
          return true
        })
        list=sortItemsForHero(list,cur)

        const quick=document.createElement('div');quick.className='sb-items-grid'
        for(const item of list){
          const ev=evaluateItemForHero(cur,item)
          const sellVal=Math.max(8,Math.round((item.price||20)*.48))
          const ic=document.createElement('div')
          ic.className=cardStateClass(item,ev)
          ic.innerHTML=`<div class="sb-item-row">${iconImgHtml(item,null,ev.isNative)}<div class="sb-item-info">`+
            `<div class="sb-item-top"><span class="sb-item-name">${esc(itemName(item))}</span><div class="sb-item-pills">${upgradePillHtml(item,ev)}<span class="sb-tier">${esc(tSb('tierLabel',{t:TIER_ROMAN[item.tier||1]}))}</span></div></div>`+
            `<div class="sb-item-meta">${esc(itemStatsText(item))}</div>`+
            `${comparisonHtml(cur,item,ev)}`+
            `</div></div>`
          const acts=document.createElement('div');acts.className='sb-item-acts'
          const eb=document.createElement('button');eb.type='button';eb.className='sb-btn'
          eb.textContent=tSb('equip')
          eb.onclick=()=>{click();confirmEquipFlow(sb,cur,item,reset=>equipStashItem(sb,cur.uid,item.id,reset))}
          const sbBtn=document.createElement('button');sbBtn.type='button';sbBtn.className='sb-btn sell'
          sbBtn.textContent=tSb('sell',{n:sellVal})
          sbBtn.onclick=()=>{click();sellStashItem(sb,item.id);persistSandbox();render()}
          acts.append(eb,sbBtn);ic.append(acts);quick.append(ic)
        }
        ins.append(quick)
      }
    }
    wrap.append(grid,ins)
    body.append(wrap)
  }

  function renderStash(sb,body){
    const cur=selectedHero(sb)
    const bar=document.createElement('div');bar.className='sb-filters'
    const fg=document.createElement('div');fg.className='sb-filter-group'
    for(const [k,lbl] of [['all',tSb('filterAll')],['weapon',tSb('filterWeapons')],['armor',tSb('filterArmor')],['native',tSb('filterNative')],['upgrade',tSb('filterUpgrades')]]){
      const b=document.createElement('button');b.type='button';b.className='sb-lv'
      b.textContent=lbl;b.setAttribute('aria-pressed',String(stashFilter===k))
      b.onclick=()=>{click();stashFilter=k;render()}
      fg.append(b)
    }
    bar.append(fg,buildHeroSelect(sb,tSb('stashHeroLabel')))
    body.append(bar)

    const leg=document.createElement('div');leg.className='sb-legend'
    leg.textContent=tSb('colorLegend')
    body.append(leg)

    let items=sb.stash.filter(x=>{
      if(stashFilter==='weapon')return x.kind==='weapon'
      if(stashFilter==='armor')return x.kind==='armor'
      if(stashFilter==='native')return evaluateItemForHero(cur,x).isNative
      if(stashFilter==='upgrade')return evaluateItemForHero(cur,x).isUpgrade
      return true
    })
    items=sortItemsForHero(items,cur)
    if(!items.length){
      const empty=document.createElement('div');empty.className='sb-panel'
      empty.innerHTML=`<p class="sb-hidden-hint" style="margin:0">${esc(tSb('emptyStash'))}</p>`
      body.append(empty);return
    }
    const grid=document.createElement('div');grid.className='sb-items-grid'
    for(const item of items){
      const ev=evaluateItemForHero(cur,item)
      const card=document.createElement('div')
      card.className=cardStateClass(item,ev)
      const sellVal=Math.max(8,Math.round((item.price||20)*.48))
      card.innerHTML=`<div class="sb-item-row">${iconImgHtml(item,null,ev.isNative)}<div class="sb-item-info">`+
        `<div class="sb-item-top"><span class="sb-item-name">${esc(itemName(item))}</span><div class="sb-item-pills">${upgradePillHtml(item,ev)}<span class="sb-tier">${esc(tSb('tierLabel',{t:TIER_ROMAN[item.tier||1]}))}</span></div></div>`+
        `<div class="sb-item-meta">${esc(itemStatsText(item))}</div>`+
        `${comparisonHtml(cur,item,ev)}`+
        `</div></div>`
      const acts=document.createElement('div');acts.className='sb-item-acts'
      if(cur){
        const eb=document.createElement('button');eb.type='button';eb.className='sb-btn'
        eb.textContent=tSb('equip')
        eb.onclick=()=>{click();confirmEquipFlow(sb,cur,item,reset=>equipStashItem(sb,cur.uid,item.id,reset))}
        acts.append(eb)
      }
      const sbBtn=document.createElement('button');sbBtn.type='button';sbBtn.className='sb-btn sell'
      sbBtn.textContent=tSb('sell',{n:sellVal})
      sbBtn.onclick=()=>{click();sellStashItem(sb,item.id);persistSandbox();render()}
      acts.append(sbBtn)
      card.append(acts);grid.append(card)
    }
    body.append(grid)
  }

  function renderTavern(sb,body){
    const lang=getLang()
    const top=document.createElement('div');top.className='sb-filters'
    const ref=document.createElement('button');ref.type='button';ref.className='sb-btn'
    ref.textContent=tSb('refresh',{n:25});ref.disabled=sb.gold<25
    ref.onclick=()=>{if(sb.gold>=25){click();sb.gold-=25;rollTavern(sb);persistSandbox();render()}}
    top.append(ref);body.append(top)

    const grid=document.createElement('div');grid.className='sb-items-grid'
    for(const offer of (sb.tavern||[])){
      const h=offer.hero
      const card=document.createElement('div');card.className='sb-item-card'
      const name=lang==='ru'?h.names.ru:h.names.en
      card.innerHTML=`<div class="sb-h-top"><div class="sb-port-wrap"><div class="sb-port md" style="${sandboxPortraitStyle(heroPortraitIndex(h))}"></div><span class="sb-port-lv">${h.level}</span></div>`+
        `<div><div class="sb-h-name">${esc(name)}</div><div class="sb-h-cls">${esc(heroClassLabel(h))}</div><div class="sb-item-meta" style="margin-top:6px">${esc(itemName(h.weapon))} (${esc(tSb('tierLabel',{t:TIER_ROMAN[h.weapon.tier]}))})<br>${esc(itemName(h.armor.chest))}</div></div></div>`
      const acts=document.createElement('div');acts.className='sb-item-acts'
      const hb=document.createElement('button');hb.type='button';hb.className='sb-btn'
      hb.textContent=tSb('hire',{n:offer.cost});hb.disabled=sb.gold<offer.cost
      hb.onclick=()=>{click();const hired=hireFromTavern(sb,offer.id);if(hired){selectedUid=hired.uid;persistSandbox();render()}}
      acts.append(hb);card.append(acts);grid.append(card)
    }
    body.append(grid)
  }

  function renderShop(sb,body){
    const cur=selectedHero(sb)
    if(!cur)return
    const catalog=shopCatalogForHero(cur)
    const prefList=catalog.prefWeights.map(w=>tSb('weights.'+w)).join(', ')

    const head=document.createElement('div');head.className='sb-shop-head'
    const buyer=document.createElement('div');buyer.className='sb-shop-buyer'
    const pWrap=document.createElement('div');pWrap.className='sb-port-wrap'
    pWrap.innerHTML=`<div class="sb-port sm" style="${sandboxPortraitStyle(heroPortraitIndex(cur))}"></div><span class="sb-port-lv">${cur.level}</span>`
    buyer.append(pWrap,buildHeroSelect(sb,tSb('shopBuyerLabel')))
    const rule=document.createElement('div');rule.className='sb-hidden-hint'
    rule.textContent=tSb('shopTierRule',{tier:TIER_ROMAN[catalog.tier]})
    head.append(buyer,rule)
    body.append(head)

    function renderSection(title,offers){
      const sec=document.createElement('div');sec.className='sb-shop-sec'
      const h3=document.createElement('h3');h3.textContent=title
      sec.append(h3)
      const grid=document.createElement('div');grid.className='sb-items-grid'
      for(const {item,cost} of offers){
        const ev=evaluateItemForHero(cur,item)
        const card=document.createElement('div')
        card.className=cardStateClass(item,ev)
        card.innerHTML=`<div class="sb-item-row">${iconImgHtml(item,null,ev.isNative)}<div class="sb-item-info">`+
          `<div class="sb-item-top"><span class="sb-item-name">${esc(itemName(item))}</span><div class="sb-item-pills">${upgradePillHtml(item,ev)}<span class="sb-tier">${esc(tSb('tierLabel',{t:TIER_ROMAN[item.tier]}))}</span></div></div>`+
          `<div class="sb-item-meta">${esc(itemStatsText(item))}</div>`+
          `${comparisonHtml(cur,item,ev)}`+
          `</div></div>`
        const acts=document.createElement('div');acts.className='sb-item-acts'
        const bEq=document.createElement('button');bEq.type='button';bEq.className='sb-btn'
        bEq.textContent=tSb('buyEquip',{n:cost});bEq.disabled=sb.gold<cost
        bEq.onclick=()=>{click();confirmEquipFlow(sb,cur,item,reset=>buyCatalogItem(sb,cur.uid,item,cost,true,reset))}
        const bSt=document.createElement('button');bSt.type='button';bSt.className='sb-btn sell'
        bSt.textContent=tSb('buyToStash');bSt.disabled=sb.gold<cost
        bSt.onclick=()=>{click();if(buyCatalogItem(sb,cur.uid,item,cost,false,false)){persistSandbox();render()}}
        acts.append(bEq,bSt);card.append(acts);grid.append(card)
      }
      sec.append(grid)
      body.append(sec)
    }

    renderSection(tSb('shopWeaponsTitle'),catalog.weapons)
    renderSection(tSb('shopArmorsTitle',{list:prefList}),catalog.armors)
  }

  function openPromote(sb,uid){
    const h=sb.roster.find(x=>x.uid===uid)
    if(!h||h.level<PROMOTE_LEVEL||h.subclass)return
    promoteUid=uid
    const lang=getLang()
    const base=BASE_CLASSES[h.baseClass]
    $('#promoteHero').style.setProperty('--face',sandboxPortraitPosition(heroPortraitIndex(h)))
    $('#promoteTitle').textContent=tSb('promoteTitle')+' · '+h.names[lang]
    $('#promoteSub').textContent=tSb('promoteSub')
    $('#promoteClose').textContent=t('close')
    const grid=$('#promoteGrid')
    grid.replaceChildren()
    for(const subId of base.subclasses){
      const sub=SUBCLASSES[subId]
      const card=document.createElement('div');card.className='prom-card'
      card.innerHTML=`<img class="sb-ico high" src="${iconUrl(sub.icon)}" alt="">`+
        `<h3>${esc(lang==='ru'?sub.ru:sub.en)}</h3>`+
        `<p>${esc(lang==='ru'?sub.descRu:sub.descEn)}</p>`
      const btn=document.createElement('button');btn.type='button';btn.className='primary'
      btn.textContent=lang==='ru'?sub.ru:sub.en
      btn.onclick=()=>{
        click()
        promoteSandboxHero(sb,promoteUid,subId)
        $('#promoteModal').hidden=true
        promoteUid=null
        persistSandbox()
        render()
      }
      card.append(btn);grid.append(card)
    }
    $('#promoteModal').hidden=false
  }

  $('#sbSettings').onclick=()=>{click();onOpenSettings()}
  $('#promoteClose').onclick=()=>{click();$('#promoteModal').hidden=true;promoteUid=null}

  return {render,setTab,closePromote:()=>{$('#promoteModal').hidden=true;promoteUid=null}}
}
