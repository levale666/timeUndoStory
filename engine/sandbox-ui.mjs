// Sandbox Camp UI renderer (v0.1.3.7):
// 5 dedicated camp screens — Expedition (mission select), Squad & Gear (3:4 portraits,
// visual item icons, 6 stat tiles, 5-slot armor paperdoll), Stash, Tavern, Shop —
// plus Level-10 Subclass Promotion modal. 100% localized EN & RU.
import {BASE_CLASSES,SUBCLASSES,ARMOR_SLOTS,TIER_ROMAN,PROMOTE_LEVEL,SANDBOX_WEAPONS,computeArmorStats} from './sandbox-data.mjs'
import {heroPortraitIndex,ensureSandboxLevel,hireFromTavern,buyFromShop,sellStashItem,equipStashItem,unequipHeroSlot,toggleHeroDeploy,promoteSandboxHero,rollTavern,rollShop} from './sandbox.mjs'
import {itemTile} from './gear.mjs'
import {effects} from './effects.mjs'
import {getLang,t,tSb,tSkill} from './i18n.mjs'
import {xpNeeded} from './heroes.mjs'

const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]))

// Lazily extract crisp 64x64 item icon data URLs from effects/armory once.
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
function iconImgHtml(item,fallbackSlot=null){
  const url=iconUrl(itemIconName(item,fallbackSlot))
  const cls='sb-ico'+(item?(item.tier>=5?' high':''):' empty')
  return url?`<img class="${cls}" src="${url}" alt="">`:`<div class="${cls}"></div>`
}

export function sandboxPortraitStyle(idx){
  const col=(idx||0)%4,row=Math.floor(((idx||0)%8)/4)
  return `--pos:${col*(100/3)}%;--posy:${row*100}%`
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

export function createSandboxUI({getSandbox,persistSandbox,onEnterBattle,onBackToTitle,onRequestReset,click}){
  let tab='mission',selectedUid=null,stashFilter='all',promoteUid=null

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
      return parts.join(' · ')
    }
    const parts=[`${tSb('slots.'+item.slot)} (${tSb('weights.'+item.weight)})`,`+${item.armor} ${tSb('statArmor').toLowerCase()}`]
    if(item.hp)parts.push(`+${item.hp} ${tSb('statHp').toLowerCase()}`)
    if(item.crit)parts.push(`+${Math.round(item.crit*100)}% ${tSb('statCrit').toLowerCase()}`)
    if(item.spell)parts.push(tSb('statSpell',{n:Math.round(item.spell*100)}))
    if(item.haste)parts.push(`+${Math.round(item.haste*100)}% ${tSb('statHaste').toLowerCase()}`)
    return parts.join(' · ')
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
    $('#sbBack').textContent=t('backToMenu')
    $('#sbReset').textContent=tSb('resetSandbox')

    const tabLabels={
      mission:tSb('tabMission'),
      squad:tSb('tabSquad',{n:sb.roster.length}),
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

    // Post-battle hidden-profile reveal card
    if(sb.lastResult){
      const r=sb.lastResult
      const resEl=document.createElement('div');resEl.className='sb-result'
      const head=tSb('resultHead',{level:r.level,type:tSb('archetypes.'+r.archetype)})
      let text=tSb('resultBody',{gold:r.goldEarned,loot:r.lootCount})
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

    // Difficulty Level Selection Board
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

    // Selected level brief & launch actions
    const curLv=sb.currentLevel
    const expTier=Math.max(1,Math.min(9,Math.ceil(curLv/2)))
    const scaleKey=curLv<=2?'small':curLv<=5?'medium':curLv<=9?'large':'huge'
    const brief=document.createElement('div');brief.className='sb-mission-brief'
    brief.innerHTML=`<div class="sb-brief-info">`+
      `<div class="sb-brief-head">${esc(tSb('levelTag',{n:curLv}))}</div>`+
      `<div class="sb-brief-meta">${esc(tSb('missionScale.'+scaleKey))} · ${esc(tSb('missionTier',{tier:TIER_ROMAN[expTier]}))}</div>`+
      `<div class="sb-hidden-hint">${esc(tSb('hiddenHint'))}</div>`+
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

    // Active deployed squad summary strip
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
      card.innerHTML=`<div class="sb-port sm" style="${sandboxPortraitStyle(heroPortraitIndex(h))}"></div>`+
        `<div><div class="sb-h-name">${esc(name)}</div>`+
        `<div class="sb-h-cls">${esc(heroClassLabel(h))} · ${esc(t('levelShort',{n:h.level}))}</div>`+
        `<div class="sb-h-cls">${esc(itemName(h.weapon))} (${esc(tSb('tierLabel',{t:TIER_ROMAN[h.weapon.tier]}))})</div></div>`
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
      card.innerHTML=`<div class="sb-h-top"><div class="sb-port md" style="${sandboxPortraitStyle(heroPortraitIndex(h))}"></div><div><div class="sb-h-name">${esc(name)}</div><div class="sb-h-cls">${esc(heroClassLabel(h))}</div><div class="sb-h-cls">${esc(t('levelShort',{n:h.level}))}</div></div></div>`
      const foot=document.createElement('div');foot.className='sb-h-foot'
      const depBtn=document.createElement('button')
      depBtn.type='button';depBtn.className='sb-dep-btn'+(h.deployed?'':' off')
      depBtn.textContent=h.deployed?tSb('deployed'):tSb('reserve')
      depBtn.onclick=e=>{e.stopPropagation();click();toggleHeroDeploy(sb,h.uid);persistSandbox();render()}
      foot.append(depBtn)
      if(canProm){
        const pb=document.createElement('button')
        pb.type='button';pb.className='sb-prom-pill';pb.textContent='★ '+tSb('promoteBtn')
        pb.onclick=e=>{e.stopPropagation();click();openPromote(sb,h.uid)}
        foot.append(pb)
      }
      card.append(foot)
      card.onclick=()=>{click();selectedUid=h.uid;render()}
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

      const needXp=xpNeeded(cur.level),curXp=Math.floor(cur.xp||0)
      const head=document.createElement('div');head.className='sb-ins-head'
      head.innerHTML=`<div class="sb-port lg" style="${sandboxPortraitStyle(heroPortraitIndex(cur))}"></div>`+
        `<div class="sb-ins-meta"><h3>${esc(hName)}</h3><div class="sb-ins-sub">${esc(heroClassLabel(cur))} · ${esc(t('levelShort',{n:cur.level}))}</div>`+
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

      // Learned skills display
      const skillEntries=Object.entries(cur.skills||{}).filter(([,r])=>r>0)
      const skBox=document.createElement('div');skBox.className='sb-skills-box'
      if(skillEntries.length){
        skBox.innerHTML=`<span class="sb-slot-lbl">${esc(tSb('skillsLabel'))}:</span>`+
          skillEntries.map(([k,rank])=>{
            const [sTitle,sEff]=tSkill(k,rank)
            return `<span class="sb-skill-chip" title="${esc(sEff)}">${esc(sTitle)} · ${rank}</span>`
          }).join('')
      }else{
        skBox.innerHTML=`<span class="sb-hidden-hint">${esc(tSb('noSkills'))}</span>`
      }
      ins.append(skBox)

      // 6 Clear Stat Tiles (100% localized!)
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

      // 6 Visual Equipment Slots (Weapon + 5 Armor Slots with crisp armory icons!)
      const slotsGrid=document.createElement('div');slotsGrid.className='sb-slots-grid'
      const wCard=document.createElement('div');wCard.className='sb-slot weapon'
      wCard.innerHTML=iconImgHtml(cur.weapon)+
        `<div class="sb-slot-body">`+
        `<span class="sb-slot-lbl">${esc(cur.weapon?`${tSb('cats.'+cur.weapon.cat)} · ${tSb('tierLabel',{t:TIER_ROMAN[cur.weapon.tier]})}`:tSb('filterWeapons'))}</span>`+
        `<span class="sb-slot-name">${esc(cur.weapon?itemName(cur.weapon):tSb('emptySlot'))}</span>`+
        `<span class="sb-slot-stat">${esc(cur.weapon?itemStatsText(cur.weapon):'')}</span>`+
        `</div>`
      slotsGrid.append(wCard)

      for(const slot of ARMOR_SLOTS){
        const item=cur.armor?.[slot]
        const isNative=item&&item.weight===st.prefWeight
        const cell=document.createElement('div')
        cell.className='sb-slot'+(isNative?' native':'')
        const lbl=tSb('slots.'+slot)+(item?` · ${tSb('tierLabel',{t:TIER_ROMAN[item.tier]})}`:'')+(isNative?' ★':'')
        cell.innerHTML=iconImgHtml(item,slot)+
          `<div class="sb-slot-body">`+
          `<span class="sb-slot-lbl">${esc(lbl)}</span>`+
          `<span class="sb-slot-name">${esc(item?itemName(item):tSb('emptySlot'))}</span>`+
          `<span class="sb-slot-stat">${esc(item?itemStatsText(item):'')}</span>`+
          `</div>`
        if(item){
          const ub=document.createElement('button');ub.type='button';ub.className='sb-slot-act'
          ub.textContent=tSb('unequip')
          ub.onclick=()=>{click();unequipHeroSlot(sb,cur.uid,slot);persistSandbox();render()}
          cell.querySelector('.sb-slot-body').append(ub)
        }
        slotsGrid.append(cell)
      }
      ins.append(slotsGrid)

      // Quick-equip Stash items right below paperdoll
      if(sb.stash.length){
        const qHead=document.createElement('div');qHead.className='sb-slot-lbl';qHead.textContent=tSb('quickEquipTitle')
        ins.append(qHead)
        const quick=document.createElement('div');quick.className='sb-items-grid'
        const sorted=sb.stash.slice().sort((a,b)=>(b.tier||1)-(a.tier||1)).slice(0,6)
        for(const item of sorted){
          const ic=document.createElement('div');ic.className='sb-item-card'+(item.tier>=5?' high':'')
          ic.innerHTML=`<div class="sb-item-row">${iconImgHtml(item)}<div class="sb-item-info"><div class="sb-item-top"><span class="sb-item-name">${esc(itemName(item))}</span><span class="sb-tier">${esc(tSb('tierLabel',{t:TIER_ROMAN[item.tier||1]}))}</span></div><div class="sb-item-meta">${esc(itemStatsText(item))}</div></div></div>`
          const acts=document.createElement('div');acts.className='sb-item-acts'
          const eb=document.createElement('button');eb.type='button';eb.className='sb-btn'
          eb.textContent=tSb('equip')
          eb.onclick=()=>{click();equipStashItem(sb,cur.uid,item.id);persistSandbox();render()}
          acts.append(eb);ic.append(acts);quick.append(ic)
        }
        ins.append(quick)
      }
    }
    wrap.append(grid,ins)
    body.append(wrap)
  }

  function renderStash(sb,body){
    const cur=selectedHero(sb),lang=getLang()
    const bar=document.createElement('div');bar.className='sb-filters'
    const fg=document.createElement('div');fg.className='sb-filter-group'
    for(const [k,lbl] of [['all',tSb('filterAll')],['weapon',tSb('filterWeapons')],['armor',tSb('filterArmor')]]){
      const b=document.createElement('button');b.type='button';b.className='sb-lv'
      b.textContent=lbl;b.setAttribute('aria-pressed',String(stashFilter===k))
      b.onclick=()=>{click();stashFilter=k;render()}
      fg.append(b)
    }
    bar.append(fg)
    // Hero target switcher right in Stash so you can equip any hero without switching tabs!
    const hg=document.createElement('div');hg.className='sb-filter-group'
    for(const h of sb.roster){
      const b=document.createElement('button');b.type='button';b.className='sb-lv'
      b.textContent=(lang==='ru'?h.names.ru:h.names.en).split(' ')[0]
      b.setAttribute('aria-pressed',String(cur?.uid===h.uid))
      b.onclick=()=>{click();selectedUid=h.uid;render()}
      hg.append(b)
    }
    bar.append(hg)
    body.append(bar)

    const items=sb.stash.filter(x=>stashFilter==='all'||x.kind===stashFilter).sort((a,b)=>(b.tier||1)-(a.tier||1))
    if(!items.length){
      const empty=document.createElement('div');empty.className='sb-panel'
      empty.innerHTML=`<p class="sb-hidden-hint" style="margin:0">${esc(tSb('emptyStash'))}</p>`
      body.append(empty);return
    }
    const grid=document.createElement('div');grid.className='sb-items-grid'
    for(const item of items){
      const card=document.createElement('div');card.className='sb-item-card'+(item.tier>=5?' high':'')
      const sellVal=Math.max(8,Math.round((item.price||20)*.48))
      card.innerHTML=`<div class="sb-item-row">${iconImgHtml(item)}<div class="sb-item-info"><div class="sb-item-top"><span class="sb-item-name">${esc(itemName(item))}</span><span class="sb-tier">${esc(tSb('tierLabel',{t:TIER_ROMAN[item.tier||1]}))}</span></div><div class="sb-item-meta">${esc(itemStatsText(item))}</div></div></div>`
      const acts=document.createElement('div');acts.className='sb-item-acts'
      if(cur){
        const hFirst=(lang==='ru'?cur.names.ru:cur.names.en).split(' ')[0]
        const eb=document.createElement('button');eb.type='button';eb.className='sb-btn'
        eb.textContent=tSb('equipOn',{name:hFirst})
        eb.onclick=()=>{click();equipStashItem(sb,cur.uid,item.id);persistSandbox();render()}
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
      card.innerHTML=`<div class="sb-h-top"><div class="sb-port md" style="${sandboxPortraitStyle(heroPortraitIndex(h))}"></div><div><div class="sb-h-name">${esc(name)}</div><div class="sb-h-cls">${esc(heroClassLabel(h))} · ${esc(t('levelShort',{n:h.level}))}</div><div class="sb-item-meta" style="margin-top:6px">${esc(itemName(h.weapon))} (${esc(tSb('tierLabel',{t:TIER_ROMAN[h.weapon.tier]}))})<br>${esc(itemName(h.armor.chest))}</div></div></div>`
      const acts=document.createElement('div');acts.className='sb-item-acts'
      const hb=document.createElement('button');hb.type='button';hb.className='sb-btn'
      hb.textContent=tSb('hire',{n:offer.cost});hb.disabled=sb.gold<offer.cost
      hb.onclick=()=>{click();const hired=hireFromTavern(sb,offer.id);if(hired){selectedUid=hired.uid;persistSandbox();render()}}
      acts.append(hb);card.append(acts);grid.append(card)
    }
    body.append(grid)
  }

  function renderShop(sb,body){
    const top=document.createElement('div');top.className='sb-filters'
    const ref=document.createElement('button');ref.type='button';ref.className='sb-btn'
    ref.textContent=tSb('refresh',{n:25});ref.disabled=sb.gold<25
    ref.onclick=()=>{if(sb.gold>=25){click();sb.gold-=25;rollShop(sb);persistSandbox();render()}}
    top.append(ref);body.append(top)

    const grid=document.createElement('div');grid.className='sb-items-grid'
    for(const offer of (sb.shop||[])){
      const item=offer.item
      const card=document.createElement('div');card.className='sb-item-card'+(item.tier>=5?' high':'')
      card.innerHTML=`<div class="sb-item-row">${iconImgHtml(item)}<div class="sb-item-info"><div class="sb-item-top"><span class="sb-item-name">${esc(itemName(item))}</span><span class="sb-tier">${esc(tSb('tierLabel',{t:TIER_ROMAN[item.tier||1]}))}</span></div><div class="sb-item-meta">${esc(itemStatsText(item))}</div></div></div>`
      const acts=document.createElement('div');acts.className='sb-item-acts'
      const bb=document.createElement('button');bb.type='button';bb.className='sb-btn'
      bb.textContent=tSb('buy',{n:offer.cost});bb.disabled=sb.gold<offer.cost
      bb.onclick=()=>{click();if(buyFromShop(sb,offer.id)){persistSandbox();render()}}
      acts.append(bb);card.append(acts);grid.append(card)
    }
    body.append(grid)
  }

  function openPromote(sb,uid){
    const h=sb.roster.find(x=>x.uid===uid)
    if(!h||h.level<PROMOTE_LEVEL||h.subclass)return
    promoteUid=uid
    const lang=getLang()
    const base=BASE_CLASSES[h.baseClass]
    $('#promoteTitle').textContent=tSb('promoteTitle')
    $('#promoteSub').textContent=tSb('promoteSub')
    $('#promoteClose').textContent=t('close')
    const grid=$('#promoteGrid')
    grid.replaceChildren()
    for(const subId of base.subclasses){
      const sub=SUBCLASSES[subId]
      const card=document.createElement('div');card.className='prom-card'
      card.innerHTML=`<div class="sb-port lg" style="${sandboxPortraitStyle(sub.portrait)}"></div>`+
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

  // Wire persistent header buttons
  $('#sbBack').onclick=()=>{click();onBackToTitle()}
  $('#sbReset').onclick=()=>{click();onRequestReset()}
  $('#promoteClose').onclick=()=>{click();$('#promoteModal').hidden=true;promoteUid=null}

  return {render,setTab,closePromote:()=>{$('#promoteModal').hidden=true;promoteUid=null}}
}
