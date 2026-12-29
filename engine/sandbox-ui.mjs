// Sandbox Hub UI renderer: Level progression bar, Squad & 5-slot Armor Paperdoll,
// Stash inventory, Tavern recruitment, Merchant Shop, and Level-10 Subclass Promotion.
import {BASE_CLASSES,SUBCLASSES,ARMOR_SLOTS,TIER_ROMAN,PROMOTE_LEVEL,SANDBOX_WEAPONS,computeArmorStats} from './sandbox-data.mjs'
import {heroPortraitIndex,ensureSandboxLevel,hireFromTavern,buyFromShop,sellStashItem,equipStashItem,unequipHeroSlot,toggleHeroDeploy,promoteSandboxHero,rollTavern,rollShop} from './sandbox.mjs'
import {getLang,t,tSb} from './i18n.mjs'

const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]))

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
  if(!sub)return bName
  return (lang==='ru'?sub.ru:sub.en)+' · '+bName
}

export function createSandboxUI({getSandbox,persistSandbox,onEnterBattle,onBackToTitle,onRequestReset,click}){
  let tab='squad',selectedUid=null,stashFilter='all',promoteUid=null

  function selectedHero(sb){
    let h=sb.roster.find(x=>x.uid===selectedUid)
    if(!h&&sb.roster.length){h=sb.roster[0];selectedUid=h.uid}
    return h
  }

  function itemStatsText(item){
    if(item.kind==='weapon'){
      const w=SANDBOX_WEAPONS[item.key]
      if(!w)return ''
      const cat=tSb('cats.'+w.cat)
      const parts=[cat]
      if(w.damage)parts.push(`DMG ${w.damage}`)
      if(w.healPower)parts.push(`HEAL ${w.healPower}`)
      if(w.auraArmor)parts.push(`+${w.auraArmor} ARM / +${Math.round(w.auraHaste*100)}%`)
      if(w.cleave)parts.push('Cleave')
      if(w.pierce)parts.push(`Pierce ${Math.round(w.pierce*100)}%`)
      if(w.shield)parts.push(`Block ${Math.round(w.shield.shot*100)}%`)
      return parts.join(' · ')
    }
    const parts=[tSb('slots.'+item.slot)+' · '+tSb('weights.'+item.weight),`+${item.armor} ARM`]
    if(item.hp)parts.push(`+${item.hp} HP`)
    if(item.crit)parts.push(`+${Math.round(item.crit*100)}% Crit`)
    if(item.spell)parts.push(`+${Math.round(item.spell*100)}% Spell`)
    if(item.haste)parts.push(`+${Math.round(item.haste*100)}% Haste`)
    return parts.join(' · ')
  }

  function render(){
    const sb=getSandbox()
    if(!sb)return
    const lang=getLang()
    $('#sbTitle').textContent=tSb('title')
    $('#sbGold').textContent=tSb('gold',{n:sb.gold})
    $('#sbCleared').textContent=tSb('cleared',{n:sb.highestCleared})
    $('#sbBack').textContent=t('backToMenu')
    $('#sbReset').textContent=tSb('resetSandbox')
    $('#sbHiddenHint').textContent=tSb('hiddenHint')
    $('#sbReroll').textContent=tSb('rerollMap')
    $('#sbFightLabel').textContent=tSb('enterLevel',{n:sb.currentLevel})

    // Post-battle hidden-archetype reveal banner
    const resEl=$('#sbResult')
    if(sb.lastResult){
      const r=sb.lastResult
      const arch=tSb('archetypes.'+r.archetype)
      const head=tSb('resultHead',{level:r.level,type:arch})
      let body=tSb('resultBody',{gold:r.goldEarned,loot:r.lootCount})
      if(r.recruited){
        const rName=lang==='ru'?r.recruited.names.ru:r.recruited.names.en
        const rCls=lang==='ru'?BASE_CLASSES[r.recruited.baseClass].ru:BASE_CLASSES[r.recruited.baseClass].en
        body+=tSb('resultRecruit',{name:rName,cls:rCls,level:r.recruited.level})
      }
      resEl.innerHTML=`<strong>${esc(head)}</strong><span>${esc(body)}</span>`
      resEl.hidden=false
    }else resEl.hidden=true

    // Level strip (1 .. highestCleared + 1, scrollable window if high level)
    const maxLv=sb.highestCleared+1
    const lvWrap=$('#sbLevels')
    lvWrap.replaceChildren()
    const startLv=Math.max(1,Math.min(maxLv-9,sb.currentLevel-5))
    const endLv=Math.min(maxLv,startLv+9)
    if(startLv>1){
      const b=document.createElement('button')
      b.type='button';b.className='sb-lv';b.textContent='« 1'
      b.onclick=()=>{click();ensureSandboxLevel(sb,1,false);persistSandbox();render()}
      lvWrap.append(b)
    }
    for(let lv=startLv;lv<=endLv;lv++){
      const b=document.createElement('button')
      b.type='button'
      const cleared=lv<=sb.highestCleared
      b.className='sb-lv'+(cleared?' cleared':'')
      b.textContent=tSb('levelBtn',{n:lv})+(cleared?' ✓':'')
      b.setAttribute('aria-pressed',String(lv===sb.currentLevel))
      b.onclick=()=>{click();ensureSandboxLevel(sb,lv,false);persistSandbox();render()}
      lvWrap.append(b)
    }
    if(endLv<maxLv){
      const b=document.createElement('button')
      b.type='button';b.className='sb-lv';b.textContent=`${maxLv} »`
      b.onclick=()=>{click();ensureSandboxLevel(sb,maxLv,false);persistSandbox();render()}
      lvWrap.append(b)
    }

    // Tabs
    const tabLabels={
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
    if(tab==='squad')renderSquad(sb,body)
    else if(tab==='stash')renderStash(sb,body)
    else if(tab==='tavern')renderTavern(sb,body)
    else if(tab==='shop')renderShop(sb,body)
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
      card.innerHTML=`<div class="sb-h-top"><div class="sb-h-av" style="${sandboxPortraitStyle(heroPortraitIndex(h))}"></div><div><div class="sb-h-name">${esc(name)}</div><div class="sb-h-cls">${esc(heroClassLabel(h))} · ${t('levelShort',{n:h.level})}</div></div></div>`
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
      ins.innerHTML=`<div class="sb-ins-head"><div class="sb-ins-av" style="${sandboxPortraitStyle(heroPortraitIndex(cur))}"></div><div class="sb-ins-meta"><h3>${esc(hName)}</h3><div class="sb-ins-sub">${esc(heroClassLabel(cur))} · ${t('levelShort',{n:cur.level})}</div></div></div>`+
        `<div class="sb-stats-line">${esc(tSb('statsLine',{hp:totalHp,armor:st.armor,dmg:wDef?.damage||wDef?.healPower||0,crit:critPct,haste:(hastePct>=0?'+':'')+hastePct,match:st.matchedSlots}))}</div>`

      if(cur.level>=PROMOTE_LEVEL&&!cur.subclass){
        const promBtn=document.createElement('button')
        promBtn.type='button';promBtn.className='primary sb-go-btn'
        promBtn.textContent='★ '+tSb('promoteBtn')
        promBtn.onclick=()=>{click();openPromote(sb,cur.uid)}
        ins.append(promBtn)
      }

      const slotsGrid=document.createElement('div');slotsGrid.className='sb-slots-grid'
      // Weapon slot
      const wCard=document.createElement('div');wCard.className='sb-slot weapon'
      wCard.innerHTML=`<span class="sb-slot-lbl">${esc(cur.weapon?tSb('cats.'+cur.weapon.cat)+' · T'+TIER_ROMAN[cur.weapon.tier]:tSb('filterWeapons'))}</span>`+
        `<span class="sb-slot-name">${esc(cur.weapon?itemName(cur.weapon):tSb('emptySlot'))}</span>`+
        `<span class="sb-slot-stat">${esc(cur.weapon?itemStatsText(cur.weapon):'')}</span>`
      slotsGrid.append(wCard)

      // 5 Armor slots
      for(const slot of ARMOR_SLOTS){
        const item=cur.armor?.[slot]
        const isNative=item&&item.weight===st.prefWeight
        const cell=document.createElement('div')
        cell.className='sb-slot'+(isNative?' native':'')
        cell.innerHTML=`<span class="sb-slot-lbl">${esc(tSb('slots.'+slot))}${item?' · T'+TIER_ROMAN[item.tier]:''}${isNative?' ★':''}</span>`+
          `<span class="sb-slot-name">${esc(item?itemName(item):tSb('emptySlot'))}</span>`+
          `<span class="sb-slot-stat">${esc(item?itemStatsText(item):'')}</span>`
        if(item){
          const ub=document.createElement('button');ub.type='button';ub.className='sb-slot-act'
          ub.textContent=tSb('unequip')
          ub.onclick=()=>{click();unequipHeroSlot(sb,cur.uid,slot);persistSandbox();render()}
          cell.append(ub)
        }
        slotsGrid.append(cell)
      }
      ins.append(slotsGrid)

      // Quick-equip top stash items right inside inspector!
      if(sb.stash.length){
        const quick=document.createElement('div');quick.className='sb-items-grid'
        const sorted=sb.stash.slice().sort((a,b)=>(b.tier||1)-(a.tier||1)).slice(0,6)
        for(const item of sorted){
          const ic=document.createElement('div');ic.className='sb-item-card'+(item.tier>=5?' high':'')
          ic.innerHTML=`<div class="sb-item-top"><span class="sb-item-name">${esc(itemName(item))}</span><span class="sb-tier">T${TIER_ROMAN[item.tier||1]}</span></div>`+
            `<div class="sb-item-meta">${esc(itemStatsText(item))}</div>`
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
    body.append(bar)

    const items=sb.stash.filter(x=>stashFilter==='all'||x.kind===stashFilter).sort((a,b)=>(b.tier||1)-(a.tier||1))
    if(!items.length){
      const empty=document.createElement('p');empty.className='sb-hidden-hint';empty.textContent=tSb('emptyStash')
      body.append(empty);return
    }
    const grid=document.createElement('div');grid.className='sb-items-grid'
    for(const item of items){
      const card=document.createElement('div');card.className='sb-item-card'+(item.tier>=5?' high':'')
      const sellVal=Math.max(8,Math.round((item.price||20)*.48))
      card.innerHTML=`<div class="sb-item-top"><span class="sb-item-name">${esc(itemName(item))}</span><span class="sb-tier">T${TIER_ROMAN[item.tier||1]}</span></div>`+
        `<div class="sb-item-meta">${esc(itemStatsText(item))}</div>`
      const acts=document.createElement('div');acts.className='sb-item-acts'
      if(cur){
        const hFirst=(lang==='ru'?cur.names.ru:cur.names.en).split(' ')[0]
        const eb=document.createElement('button');eb.type='button';eb.className='sb-btn'
        eb.textContent=`${tSb('equip')} (${hFirst})`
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
      card.innerHTML=`<div class="sb-h-top"><div class="sb-h-av" style="${sandboxPortraitStyle(heroPortraitIndex(h))}"></div><div><div class="sb-h-name">${esc(name)}</div><div class="sb-h-cls">${esc(heroClassLabel(h))} · ${t('levelShort',{n:h.level})}</div></div></div>`+
        `<div class="sb-item-meta">${esc(itemName(h.weapon))} (T${TIER_ROMAN[h.weapon.tier]}) · ${esc(itemName(h.armor.chest))}</div>`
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
      card.innerHTML=`<div class="sb-item-top"><span class="sb-item-name">${esc(itemName(item))}</span><span class="sb-tier">T${TIER_ROMAN[item.tier||1]}</span></div>`+
        `<div class="sb-item-meta">${esc(itemStatsText(item))}</div>`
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
      card.innerHTML=`<div class="sb-ins-av" style="${sandboxPortraitStyle(sub.portrait)}"></div>`+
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

  // Wire static buttons once
  $('#sbBack').onclick=()=>{click();onBackToTitle()}
  $('#sbReset').onclick=()=>{click();onRequestReset()}
  $('#sbReroll').onclick=()=>{
    const sb=getSandbox();if(!sb)return
    click();sb.lastResult=null
    ensureSandboxLevel(sb,sb.currentLevel,true)
    persistSandbox();render()
  }
  $('#sbFight').onclick=()=>{
    const sb=getSandbox();if(!sb)return
    click();onEnterBattle(sb.currentLevel)
  }
  $('#promoteClose').onclick=()=>{click();$('#promoteModal').hidden=true;promoteUid=null}

  return {render,closePromote:()=>{$('#promoteModal').hidden=true;promoteUid=null}}
}
