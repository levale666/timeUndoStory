// Endless procedural Sandbox map generator:
// - Map dimensions scale smoothly with difficulty level (1..N)
// - Hidden map archetypes (balanced, swarm, boss, xp, loot, recruit, hardcore)
// - Multiple biomes including global thick-wall stone Labyrinth & Underground Crypt
// - Humanoid monsters wear real 5-slot tiered armor (50% intact drop) & tiered weapons
import {ISO,clamp,dist,ground,trailDistanceOn,useMap} from './land.mjs'
import {outfit} from './gear.mjs'
import {WEAPON_CATS,ARMOR_SLOTS,SANDBOX_WEAPONS,sandboxWeaponKey,makeArmorItem} from './sandbox-data.mjs'

export const ARCHETYPES=['balanced','swarm','boss','xp','loot','recruit','hardcore']
export const HUMANOID_KINDS=new Set([3,4,5,6,12,15,16,17,18])

function rng(seed){
  let n=(seed>>>0)||1
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}

export function rollArchetype(level,random){
  const r=random()
  if(level<=1){
    // Level 1 stays welcoming (no hardcore labyrinth on the very first fight)
    if(r<.30)return 'balanced'
    if(r<.48)return 'swarm'
    if(r<.62)return 'xp'
    if(r<.78)return 'loot'
    if(r<.90)return 'boss'
    return 'recruit'
  }
  if(r<.22)return 'balanced'
  if(r<.38)return 'swarm'
  if(r<.52)return 'boss'
  if(r<.66)return 'xp'
  if(r<.80)return 'loot'
  if(r<.90)return 'recruit'
  return 'hardcore'
}

// Build a procedural thick-wall labyrinth layout (guaranteed connected spanning tree + dead ends).
function buildLabyrinthLayout(W,H,seed,random){
  const cellW=560,cellH=420
  const cols=Math.max(4,Math.min(11,Math.floor((W-260)/cellW)))
  const rows=Math.max(3,Math.min(9,Math.floor((H-240)/cellH)))
  const ox=Math.round((W-cols*cellW)/2),oy=Math.round((H-rows*cellH)/2)
  const cx=c=>Math.round(ox+(c+.5)*cellW)
  const cy=r=>Math.round(oy+(r+.5)*cellH)

  // Randomized DFS spanning tree + a few extra loops so it feels like a real dungeon maze with dead ends!
  const vis=Array.from({length:rows},()=>Array(cols).fill(false))
  const openH=Array.from({length:rows},()=>Array(cols-1).fill(false))
  const openV=Array.from({length:rows-1},()=>Array(cols).fill(false))
  const stack=[[rows-1,0]]
  vis[rows-1][0]=true
  while(stack.length){
    const [r,c]=stack[stack.length-1]
    const dirs=[]
    if(c+1<cols&&!vis[r][c+1])dirs.push([r,c+1,'h',r,c])
    if(c-1>=0&&!vis[r][c-1])dirs.push([r,c-1,'h',r,c-1])
    if(r+1<rows&&!vis[r+1][c])dirs.push([r+1,c,'v',r,c])
    if(r-1>=0&&!vis[r-1][c])dirs.push([r-1,c,'v',r-1,c])
    if(!dirs.length){stack.pop();continue}
    const [nr,nc,kind,wr,wc]=dirs[Math.floor(random()*dirs.length)]
    vis[nr][nc]=true
    if(kind==='h')openH[wr][wc]=true
    else openV[wr][wc]=true
    stack.push([nr,nc])
  }
  // Open ~18% extra passages to prevent overly linear slogs while keeping plenty of dead ends
  for(let r=0;r<rows;r++)for(let c=0;c<cols-1;c++)if(!openH[r][c]&&random()<.18)openH[r][c]=true
  for(let r=0;r<rows-1;r++)for(let c=0;c<cols;c++)if(!openV[r][c]&&random()<.18)openV[r][c]=true

  const props=[],trails=[]
  const add=(atlas,kind,x,y,w,rx,ry,occludes=true)=>
    props.push({atlas,kind,x:Math.round(x),y:Math.round(y),width:Math.round(w),rx,ry:ry*ISO,occludes,flip:random()<.5})

  // Trails along open corridors
  for(let r=0;r<rows;r++)for(let c=0;c<cols-1;c++)if(openH[r][c]){
    trails.push([150,[[cx(c),cy(r)],[cx(c+1),cy(r)]]])
  }
  for(let r=0;r<rows-1;r++)for(let c=0;c<cols;c++)if(openV[r][c]){
    trails.push([150,[[cx(c),cy(r)],[cx(c),cy(r+1)]]])
  }

  // Perimeter stone walls
  for(let x=140;x<W-100;x+=310){
    add('crypt',3,x,110,270,96,46,true)
    add('crypt',3,x,H-85,270,96,46,true)
  }
  for(let y=280;y<H-220;y+=280){
    add('crypt',0,110,y,155,54,40,true)
    add('crypt',0,W-110,y,155,54,40,true)
  }

  // Internal thick global stone walls between closed maze cells!
  for(let r=0;r<rows;r++)for(let c=0;c<cols-1;c++)if(!openH[r][c]){
    const wx=ox+(c+1)*cellW,y0=oy+r*cellH+75,y1=oy+(r+1)*cellH-75
    for(let y=y0;y<=y1;y+=145)add('crypt',0,wx,y,150,56,42,true)
  }
  for(let r=0;r<rows-1;r++)for(let c=0;c<cols;c++)if(!openV[r][c]){
    const wy=oy+(r+1)*cellH,x0=ox+c*cellW+95,x1=ox+(c+1)*cellW-95
    for(let x=x0;x<=x1;x+=210)add('crypt',3,x,wy,245,92,44,true)
  }

  // Braziers, sarcophagi & bones inside rooms (away from cell center so paths stay wide)
  const chambers=[],deadEnds=[]
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const deg=(c>0&&openH[r][c-1]?1:0)+(c<cols-1&&openH[r][c]?1:0)+(r>0&&openV[r-1][c]?1:0)+(r<rows-1&&openV[r][c]?1:0)
    const pt=[cx(c),cy(r)]
    if(!(r===rows-1&&c===0)){
      chambers.push(pt)
      if(deg===1)deadEnds.push(pt)
    }
    if(random()<.55)add('crypt',2,pt[0]+(random()<.5?-110:110),pt[1]-68,118,36,24,false)
    if(random()<.35)add('crypt',5,pt[0]+(random()-.5)*140,pt[1]+72,155,0,0,false)
  }
  props.sort((a,b)=>a.y-b.y)
  const heroSpawn=[cx(0),cy(rows-1)]
  const camp=[cx(cols-1),cy(0)]
  return {
    layout:{id:'sandbox',width:W,height:H,biome:'crypt',heroSpawn,camp,trails,burned:[],props},
    chambers,deadEnds
  }
}

// Build a procedural open-world or crypt layout scaled to W x H with randomized orientation.
function buildProceduralLayout(W,H,theme,seed,random,level=1){
  if(theme==='labyrinth')return buildLabyrinthLayout(W,H,seed,random)
  const isCrypt=theme==='crypt'
  const orient=Math.floor(random()*4) // 4 distinct spawn/camp corners!
  const padX=Math.round(Math.min(540,W*.15)),padY=Math.round(Math.min(440,H*.16))
  const corners=[
    [[padX,H-padY],[W-padX,padY]],
    [[padX,padY],[W-padX,H-padY]],
    [[W-padX,H-padY],[padX,padY]],
    [[padX,Math.round(H*.52)],[W-padX,Math.round(H*.48)]]
  ]
  const [heroSpawn,camp]=corners[orient]
  const mid1=[Math.round(heroSpawn[0]*.66+camp[0]*.34+(random()-.5)*W*.14),Math.round(heroSpawn[1]*.66+camp[1]*.34+(random()-.5)*H*.14)]
  const mid2=[Math.round(heroSpawn[0]*.34+camp[0]*.66+(random()-.5)*W*.14),Math.round(heroSpawn[1]*.34+camp[1]*.66+(random()-.5)*H*.14)]
  const flankA=[clamp(Math.round(W*(.30+random()*.42)),padX,W-padX),clamp(Math.round(H*(.16+random()*.16)),padY,H-padY)]
  const flankB=[clamp(Math.round(W*(.30+random()*.42)),padX,W-padX),clamp(Math.round(H*(.68+random()*.16)),padY,H-padY)]
  const trails=[
    [isCrypt?165:148,[heroSpawn,mid1,mid2,camp]],
    [isCrypt?120:86,[heroSpawn,flankA,camp]],
    [isCrypt?115:82,[heroSpawn,flankB,camp]],
    [68,[flankA,mid1,flankB]]
  ]
  // Build well-separated group anchor points across the ENTIRE map, strictly outside
  // the hero spawn safe perimeter (minSpawnDist >= 920px) so enemies never spawn or
  // patrol onto the spawn point and never clump into 6-8 mob deathballs!
  const minSpawnDist=Math.min(1020,Math.max(920,Math.round(Math.hypot(W,H)*.28)))
  const minPostSep=level<=2?560:620
  const gridCandidates=[]
  const cols=Math.max(4,Math.round(W/520)),rows=Math.max(3,Math.round(H/460))
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const gx=clamp(Math.round(280+(c+.5)*(W-560)/cols+(random()-.5)*140),260,W-260)
    const gy=clamp(Math.round(250+(r+.5)*(H-500)/rows+(random()-.5)*120),240,H-240)
    gridCandidates.push([gx,gy])
  }
  for(let i=gridCandidates.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[gridCandidates[i],gridCandidates[j]]=[gridCandidates[j],gridCandidates[i]]
  }
  const rawSpots=[camp,mid2,flankA,flankB,...gridCandidates]
  const chambers=[]
  const tryCollect=(sep)=>{
    for(const pt of rawSpots){
      if(dist({x:pt[0],y:pt[1]},{x:heroSpawn[0],y:heroSpawn[1]})<minSpawnDist)continue
      if(chambers.some(c=>dist({x:c[0],y:c[1]},{x:pt[0],y:pt[1]})<sep))continue
      chambers.push(pt)
    }
  }
  tryCollect(minPostSep)
  if(chambers.length<5)tryCollect(460)
  if(!chambers.length)chambers.push(camp)
  const clearZones=[[heroSpawn[0],heroSpawn[1],310],[camp[0],camp[1],380],...chambers.map(([x,y])=>[x,y,250])]
  const props=[]
  const fits=(x,y,r)=>!props.some(p=>Math.abs(p.x-x)<p.rx+r&&Math.abs(p.y-y)<p.ry+r*ISO&&
    ((x-p.x)/(p.rx+r))**2+((y-p.y)/(p.ry+r*ISO))**2<1)
  const add=(atlas,kind,x,y,w,rx,ry,occludes=true)=>
    props.push({atlas,kind,x:Math.round(x),y:Math.round(y),width:Math.round(w),rx,ry:ry*ISO,occludes,flip:random()<.5})
  const clearOf=(x,y)=>clearZones.every(([zx,zy,r])=>dist({x,y},{x:zx,y:zy})>r)

  if(isCrypt){
    for(let x=140;x<W-100;x+=350){
      add('crypt',3,x,115,270,95,48,true);add('crypt',3,x,H-90,270,95,48,true)
    }
    for(let y=320;y<H-260;y+=330){
      add('crypt',0,115,y,155,54,40,true);add('crypt',0,W-115,y,155,54,40,true)
    }
    const pillarCount=Math.round(W*H/580000)
    for(let i=0;i<pillarCount*4&&props.length<pillarCount+50;i++){
      const x=260+random()*(W-520),y=240+random()*(H-480)
      if(!clearOf(x,y)||trailDistanceOn(x,y,trails)<95||!fits(x,y,105))continue
      const k=random()<.55?0:random()<.78?1:3
      const s=k===0?145:k===1?210:285
      add('crypt',k,x,y,s,k===0?52:k===1?84:96,k===0?38:k===1?46:50,true)
    }
    for(const [cx,cy] of [heroSpawn,mid1,mid2,flankA,flankB,camp]){
      if(fits(cx-120,cy-95,48))add('crypt',2,cx-120,cy-95,120,36,24,false)
      if(random()<.6&&fits(cx+115,cy+75,45))add('crypt',5,cx+115,cy+75,160,0,0,false)
    }
  }else{
    // Camp structures around camp (kept clear of center!)
    if(fits(camp[0]+140,camp[1]-170,130))add('outpost',0,camp[0]+140,camp[1]-170,310,118,92,true)
    if(fits(camp[0]-185,camp[1]-120,105))add('outpost',1,camp[0]-185,camp[1]-120,220,85,68,true)
    if(fits(camp[0],camp[1]+10,42))add('outpost',3,camp[0],camp[1]+10,102,28,19,false)
    // Mid-map ruins / outposts
    for(const [px,py] of [flankA,flankB]){
      if(fits(px-135,py-110,100))add(random()<.5?'outpost':'ruins',1,px-135,py-110,225,84,65,true)
      if(fits(px+125,py+95,65))add('ruins',5,px+125,py+95,160,60,24,false)
    }
    // Crags
    const cragCount=Math.round((theme==='highlands'?22:12)*(W*H/12000000))
    for(let i=0;i<cragCount*5;i++){
      const x=220+random()*(W-440),y=220+random()*(H-440)
      if(!clearOf(x,y)||trailDistanceOn(x,y,trails)<125||!fits(x,y,210))continue
      const s=320+random()*210,k=Math.floor(random()*3)
      add('crags',k,x,y,s,s*.41,s*.29,true)
    }
    // Forest clusters & rocks
    const clusters=Math.round((theme==='forest'?125:theme==='highlands'?58:85)*(W*H/16000000))
    for(let c=0;c<clusters;c++){
      const cx=random()*W,cy=random()*H
      for(let j=0;j<8;j++){
        const x=Math.round(cx+(random()-.5)*520),y=Math.round(cy+(random()-.5)*340)
        if(x<80||x>W-80||y<90||y>H-80||!clearOf(x,y)||trailDistanceOn(x,y,trails)<32)continue
        const k=random()<.12?4:c%3===0?(random()<.6?1:2):(random()<.55?0:3)
        const s=Math.round((k===1?250:k===2?160:k===4?170:200)*(.7+random()*.6))
        if(fits(x,y,s*.28))add('wood',k,x,y,s,k===3?40:22,k===3?25:20,true)
      }
    }
    const rocks=Math.round((theme==='highlands'?140:75)*(W*H/16000000))
    for(let i=0;i<rocks;i++){
      const x=random()*W,y=random()*H
      if(!clearOf(x,y)||trailDistanceOn(x,y,trails)<100)continue
      const s=75+random()*145,k=3+Math.floor(random()*3)
      if(fits(x,y,s*.48))add('crags',k,x,y,s,s*.38,s*.25,k!==5)
    }
  }
  props.sort((a,b)=>a.y-b.y)
  const burned=isCrypt?[]:[[heroSpawn[0],heroSpawn[1],Math.round(Math.min(W,H)*.28)]]
  return {
    layout:{id:'sandbox',width:W,height:H,biome:isCrypt?'crypt':'surface',heroSpawn,camp,trails,burned,props},
    chambers,deadEnds:[]
  }
}

function enemySkillPool(role,kind){
  if(kind===18||role==='boss'||role==='captain')return ['power','armor','lead','wall','speed','daze']
  if(kind===14||kind===17)return ['power','armor','daze']
  if(kind===13||kind===19)return ['speed','stride','critical']
  if(kind===15)return ['sorcery','shock','ward']
  if(role==='healer')return ['remedy','prayer']
  return ['power','armor','speed','critical']
}
function rollEnemySkills(role,kind,level,random){
  const skills={},pool=enemySkillPool(role,kind)
  const points=Math.max(0,Math.min(12,level-1))
  for(let i=0;i<points;i++){
    const k=pool[Math.floor(random()*pool.length)]
    skills[k]=(skills[k]||0)+1
  }
  return skills
}

// Equip humanoid monsters with 5-slot armor pieces & a tiered sandbox weapon so they can drop real loot!
function buildEnemyLoadout(kind,role,tier,isBoss,level,random){
  const humanoid=HUMANOID_KINDS.has(kind)
  let weaponKey='club',weight='leather'
  if(kind===13){weaponKey='fangs'}
  else if(kind===19){weaponKey='fangs'}
  else if(kind===14){weaponKey='maul'}
  else if(kind===15){weaponKey=sandboxWeaponKey(random()<.72?'battleMage':'buffer',tier);weight='cloth'}
  else if(kind===18){weaponKey=sandboxWeaponKey(random()<.5?'twoHand':'swordShield',Math.min(9,tier+(isBoss?1:0)));weight='heavy'}
  else if(kind===17){weaponKey=sandboxWeaponKey(random()<.55?'twoHand':'spear',tier);weight='heavy'}
  else if(kind===16){weaponKey=sandboxWeaponKey(random()<.45?'crossbow':random()<.7?'thrown':'swordShield',tier);weight='leather'}
  else if(kind===12){weaponKey=sandboxWeaponKey(random()<.4?'bow':random()<.7?'swordShield':'spear',tier);weight=random()<.5?'heavy':'leather'}
  else if(kind===6){weaponKey=sandboxWeaponKey('swordShield',Math.min(9,tier+1));weight='heavy'}
  else if(kind===5){weaponKey=sandboxWeaponKey(random()<.6?'bow':'thrown',tier);weight='leather'}
  else if(kind===4){weaponKey=sandboxWeaponKey(random()<.5?'swordShield':'spear',tier);weight=random()<.5?'heavy':'leather'}
  else {weaponKey=sandboxWeaponKey(random()<.5?'thrown':'swordShield',tier);weight='leather'}

  const wDef=SANDBOX_WEAPONS[weaponKey]
  const gear=outfit(weaponKey)
  if(wDef?.shield)gear.shield=tier>=7?'tower':tier>=5?'kite':tier>=3?'medium':'small'
  let armorPieces=null
  if(humanoid){
    armorPieces={}
    const wearChance=isBoss?.95:.65
    for(const slot of ARMOR_SLOTS){
      if(random()<wearChance){
        const aTier=clamp(tier+(isBoss&&random()<.45?1:0),1,9)
        armorPieces[slot]=makeArmorItem(slot,weight,aTier)
      }
    }
    if(armorPieces.helmet)gear.helmet='helmet'
    if(armorPieces.chest)gear.leather=weight!=='cloth'
  }
  return {weaponKey,gear,armorPieces,humanoid}
}

export function buildSandboxMap(level=1,seed=Math.floor(Math.random()*4294967296)){
  const random=rng(seed)
  const archetype=rollArchetype(level,random)
  const tierBase=clamp(Math.ceil(level/2),1,9)
  const lootTier=clamp(tierBase+(archetype==='loot'?1:archetype==='hardcore'?1:0),1,9)

  // Map size grows smoothly with difficulty level (+25% for hardcore!)
  const grow=Math.min(1,(level-1)/11)
  let W=Math.round((2816+grow*(7168-2816))/128)*128
  let H=Math.round((1920+grow*(4864-1920))/128)*128
  if(archetype==='hardcore'){W=Math.min(7680,Math.round(W*1.25/128)*128);H=Math.min(5120,Math.round(H*1.25/128)*128)}
  if(archetype==='boss'){W=Math.max(2816,Math.round(W*.86/128)*128);H=Math.max(1920,Math.round(H*.86/128)*128)}

  // Theme variety
  let theme
  if(archetype==='hardcore')theme=random()<.72?'labyrinth':'crypt'
  else{
    const tr=random()
    theme=tr<.24?'crypt':tr<.36&&level>=2?'labyrinth':tr<.62?'forest':tr<.82?'highlands':'moor'
  }

  const {layout,chambers,deadEnds}=buildProceduralLayout(W,H,theme,seed,random,level)
  const cover=[]
  useMap({layout,cover})

  // Strict safe perimeter around heroSpawn so NO enemy spawns or patrols into spawn!
  const hs={x:layout.heroSpawn[0],y:layout.heroSpawn[1]}
  const minSpawnDist=theme==='labyrinth'
    ?Math.min(860,Math.round(Math.hypot(W,H)*.25))
    :Math.min(1020,Math.max(920,Math.round(Math.hypot(W,H)*.28)))
  const minPatrolDist=minSpawnDist-120

  // Decide enemy pool by theme & level (full enemy stats — no nerf!)
  const poolFor=(isBoss)=>{
    if(isBoss)return level>=6?[18,14,17,6]:level>=3?[14,17,6,18]:[6,17,14]
    if(theme==='crypt'||theme==='labyrinth')return level>=4?[12,15,19,18,14]:[12,15,19,16]
    if(theme==='forest')return [3,4,5,13,16,19]
    if(theme==='highlands')return [4,5,13,14,16,17]
    return level>=3?[3,4,5,16,17,13,12,15]:[3,4,5,13,16]
  }
  const roleNames={3:'wander',4:'officer',5:'archer',6:'captain',12:'skeleton',13:'wolf',14:'troll',15:'cultist',16:'bandit',17:'orc',18:'dknight',19:'spider'}

  const pushAwayFromSpawn=(p,minD)=>{
    const d=dist(p,hs)
    if(d>=minD)return p
    const ang=d>1?Math.atan2(p.y-hs.y,p.x-hs.x):Math.atan2(layout.camp[1]-hs.y,layout.camp[0]-hs.x)
    return ground(hs.x+Math.cos(ang)*(minD+35),hs.y+Math.sin(ang)*(minD+35))
  }

  const jobs=[],chests=[]
  const addJob=(kind,pt,eLevel,group,isBoss=false,extra={})=>{
    const role=isBoss?'boss':(roleNames[kind]||'fighter')
    const tier=clamp(lootTier+(isBoss?1:0),1,9)
    const {weaponKey,gear,armorPieces,humanoid}=buildEnemyLoadout(kind,role,tier,isBoss,level,random)
    const jx=(random()*2-1)*50,jy=(random()*2-1)*40
    let basePt=ground(pt[0]+jx,pt[1]+jy)
    if(dist(basePt,hs)<minSpawnDist-40)basePt=pushAwayFromSpawn(basePt,minSpawnDist)
    const points=[basePt]
    if(!isBoss&&random()<.55){
      const span=theme==='labyrinth'?115:185
      let ox=(random()*2-1)*span,oy=(random()*2-1)*(span*.72)
      let wp2=ground(basePt.x+ox,basePt.y+oy)
      if(dist(wp2,hs)<minPatrolDist){
        // Reflect patrol vector away from heroSpawn so patrols never drift onto spawn!
        wp2=ground(basePt.x-ox,basePt.y-oy)
      }
      if(dist(wp2,hs)>=minPatrolDist&&dist(wp2,basePt)>=60){
        points.push(wp2)
      }
    }
    jobs.push({
      key:weaponKey,role,kind,gear,armorPieces,humanoid,
      boss:isBoss,group,level:Math.max(1,eLevel),
      points,speed:points.length>1?44:0,delay:75,
      angle:random()*Math.PI*2,until:Math.round(random()*60),
      optional:false,skills:rollEnemySkills(role,kind,eLevel,random),
      armorDropChance:archetype==='loot'?.65:.50,
      ...extra
    })
  }

  // Reasonable starting enemy count (5 on Lv.1, 7 on Lv.2...) spread across separated posts!
  let baseCount=Math.min(30,Math.round(3.5+level*1.8))
  let bossCount=level>=3?1:0
  let levelShift=0
  if(archetype==='swarm'){baseCount=level<=1?7:Math.min(36,Math.round(baseCount*1.6));bossCount=0;levelShift=-1}
  else if(archetype==='boss'){baseCount=Math.max(2,Math.round(baseCount*.4));bossCount=Math.min(4,1+Math.floor(level/3));levelShift=0}
  else if(archetype==='xp'){baseCount=Math.min(32,Math.round(baseCount*1.25));bossCount=level>=4?1:0}
  else if(archetype==='hardcore'){baseCount=Math.min(36,Math.round(baseCount*1.35));bossCount=Math.min(4,1+Math.floor(level/2));levelShift=1}

  const spawnPoints=chambers.length?chambers:[layout.camp]
  const usableChambers=spawnPoints.filter(p=>dist({x:p[0],y:p[1]},hs)>=minSpawnDist)
  const spots=usableChambers.length?usableChambers:[layout.camp]

  // Place regular squads evenly across separated spots (never dumping 6 mobs onto one spot!)
  const regPool=poolFor(false)
  for(let i=0;i<baseCount;i++){
    const spot=spots[i%spots.length]
    const kind=regPool[Math.floor(random()*regPool.length)]
    const eLvl=Math.max(1,level+levelShift+(random()<.28?1:0))
    addJob(kind,spot,eLvl,1+(i%spots.length),false)
  }
  // Place bosses in camp / deep dead-end chambers!
  const bossPool=poolFor(true)
  const bossSpots=[layout.camp,...deadEnds,...spots].filter(p=>dist({x:p[0],y:p[1]},hs)>=minSpawnDist)
  const validBossSpots=bossSpots.length?bossSpots:[layout.camp]
  for(let b=0;b<bossCount;b++){
    const spot=validBossSpots[b%validBossSpots.length]
    const kind=bossPool[Math.floor(random()*bossPool.length)]
    const bLvl=Math.max(2,level+2+(archetype==='hardcore'?1:0))
    addJob(kind,spot,bLvl,90+b,true)
  }

  // Chests: Gear-focused (`loot`) maps ALWAYS have >= 1 special chest; hardcore has 1-2; others may roll 1!
  const chestCount=archetype==='loot'?(1+(level>=4&&random()<.45?1:0))
    :archetype==='hardcore'?(1+(random()<.5?1:0))
    :(random()<.28?1:0)
  const chestSpots=[...(deadEnds.length?deadEnds:[]),layout.camp,...spots]
  for(let c=0;c<chestCount;c++){
    const pt=chestSpots[c%chestSpots.length]
    const p=ground(pt[0]+(random()*2-1)*55,pt[1]+(random()*2-1)*45)
    chests.push({
      id:`sb_chest_${level}_${c}`,x:p.x,y:p.y,
      tier:clamp(lootTier+1,1,9),
      label:'sandbox_special',opened:0
    })
  }

  return {
    seed,chapter:'sandbox',sandboxLevel:level,
    layoutVersion:2,spawnVersion:3,layout,cover,jobs,chests,
    meta:{
      level,archetype,theme,
      width:W,height:H,
      tier:lootTier,
      xpMult:archetype==='xp'?1.65:archetype==='hardcore'?1.35:1,
      goldReward:Math.round((55+level*38)*(archetype==='hardcore'?2.1:archetype==='boss'?1.45:archetype==='loot'?1.15:1))
    }
  }
}
