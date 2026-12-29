// Short, non-musical Foley. The audio graph is created on the first gesture.
let ctx,noise,bus
export let enabled=true
export function activate(){
  if(!enabled||!window.AudioContext)return
  if(!ctx){
    ctx=new AudioContext({latencyHint:'interactive'})
    bus=ctx.createGain()
    bus.gain.value=.38
    const comp=ctx.createDynamicsCompressor()
    bus.connect(comp).connect(ctx.destination)
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
export function toggle(){
  enabled=!enabled
  if(enabled)activate()
  if(bus)bus.gain.setTargetAtTime(enabled?.38:0,ctx.currentTime,.016)
  click()
}
function scrape(hz,to,length,vol,tone=false,delay=0){
  if(!ctx||!enabled)return
  const t=ctx.currentTime+delay,env=ctx.createGain()
  env.gain.setValueAtTime(.001,t)
  env.gain.exponentialRampToValueAtTime(vol,t+.007)
  env.gain.exponentialRampToValueAtTime(.001,t+length)
  env.connect(bus)
  let src,fr
  if(tone){
    src=ctx.createOscillator()
    src.type='triangle'
    src.connect(env)
    fr=src.frequency
  }else{
    src=ctx.createBufferSource();src.buffer=noise
    const filter=ctx.createBiquadFilter()
    filter.type='bandpass';filter.Q.value=1.31
    src.connect(filter).connect(env)
    fr=filter.frequency
  }
  fr.setValueAtTime(hz,t);fr.exponentialRampToValueAtTime(to,t+length)
  src.start(t);src.stop(t+length)
}
export function click(){scrape(1650,650,.09,.31);scrape(335,105,.072,.12,true)}
export function rewind(){scrape(90,3210,.88,.68);scrape(112,25,.7,.44,true,.075);scrape(2200,144,.45,.36,false,.29)}
export function rescued(){scrape(440,880,.32,.26,true,0);scrape(660,1320,.36,.24,true,.07);scrape(880,1760,.44,.22,true,.15)}
export function listen(){scrape(520,780,.26,.18,true,0);scrape(1180,420,.34,.14,false,.03)}
export function chest(){scrape(523,1046,.28,.24,true,0);scrape(659,1318,.32,.22,true,.07);scrape(784,1568,.42,.24,true,.14)}
export function foley(w){
  if(!enabled)return
  const p=w.player
  if(p.step&&Math.floor(p.walk/43)!==Math.floor((p.walk-p.step)/43))scrape(450,92,.116,p.sprinting?.23:.15)
  for(const e of w.events){
    if(e.kind==='chest'){chest();continue}
    const u=w.actors[e.who],level=u===p?1:.64
    if(!u||Math.hypot(u.x-p.x,(u.y-p.y)*1.5)>620)continue
    if(e.kind==='block'){scrape(4420,1344,.25,.48);scrape(640,510,.19,.21,true)}
    if(e.kind==='heal')scrape(310,2130,.29,.2)
    if(e.kind==='loot')scrape(1410,3100,.16,.23)
    if(e.kind==='report'){scrape(230,110,.34,.23,true);scrape(730,235,.38,.43)}
    if(e.kind==='wind'&&!u.arm.ranged)scrape(224,u.kind===2?1830:998,.136,.24*level)
    if(e.kind==='swing')scrape(u.arm.ranged?3590:910,u.kind===2?4030:130,.16,.33*level)
    if(e.kind==='hit'){
      const source=w.actors[e.from],k=source.kind
      const volume=(u===p||source===p?1:.57)*(e.crit?1.18:1)
      scrape(164+Math.random()*22,43,.154,.54*volume,true)
      scrape(2430,190,.128,.94*volume)
      if(k===0||k===6)scrape(534,62,.182,.85*volume,false,.012)
      if(k===1||k===5)scrape(3990,1340,.062,.77*volume)
      if(k===2){scrape(3450,120,.29,.66*volume);scrape(98,40,.24,.47*volume,true)}
      if(u.gear.leather||u.gear.helmet)scrape(5100,1395,.21,.47*volume)
      if(e.crit||u.dead)scrape(104,30,.28,.55*volume,true,.008)
    }
    if(e.kind==='saved'&&!w.finished){if(e.rescued)rescued();else rewind()}
    if(e.kind==='death')scrape(96,28,.36,.36,true)
  }
}
