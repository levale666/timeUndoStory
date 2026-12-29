// Shared inventory glyphs and hand-held sprites. All weapon tiles point up.
export function armory(tile,c){
  function fill(path,color,border='#18110d',weight=3){
    const p=new Path2D(path)
    c.strokeStyle=border;c.lineWidth=weight;c.lineJoin='round';c.stroke(p)
    c.fillStyle=color;c.fill(p)
  }
  function metal(x=-16,r=34,col=['#53505a','#e0dbcf','#838588','#413d38']){
    const g=c.createLinearGradient(x,0,x+r,0)
    col.forEach((v,i)=>g.addColorStop(i/(col.length-1),v))
    return g
  }
  const wood=()=>metal(-9,18,['#3e1d0c','#cb8740','#78401e','#41220f'])
  const gold=()=>metal(-14,28,['#5b2e13','#fcd577','#ce8641','#553118'])
  const rod=()=>fill('M-5 58L-7 -43L5 -47L6 58Z',wood())
  for(const name of ['stick','club','spikes'])tile(name,()=>{
    rod()
    if(name==='stick')return
    fill('M-6 22L-17 -45L-12 -55L8 -58L17 -48L7 19Z',wood())
    for(const [y,r] of [[-47,17],[-23,15],[1,12]]){
      fill('M-'+r+' '+y+'h'+2*r+'v7h-'+2*r+'Z',metal(),undefined,2)
      if(name==='spikes')for(const k of [-1,1]){
        c.save();c.translate(k*r,y+2);c.scale(k,1)
        fill('M-5 -5L18 -11L-3 6Z','#d7d7c5','#211914',2);c.restore()
      }
    }
  })
  tile('sword',()=>{
    fill('M-6 57V22L-12 16L-11 -38L0 -61L12 -39L10 21L6 24V57Z',metal())
    fill('M0 -52L10 -36L7 21H0Z','#565c69','#b7bdbc',1)
    fill('M-26 13L-11 18L0 13L13 18L26 13L23 25L0 30L-21 25Z',gold())
    fill('M-6 30H6V49H-6Z','#743216')
    fill('M-8 48H8L10 56L0 62L-10 56Z',gold())
  })
  tile('spear',()=>{
    fill('M-4 60V-35H4V60Z',wood())
    fill('M0 -62L12 -36L5 -22H-5L-12 -36Z',metal())
    fill('M-6 -25H7V-18H-6Z',gold())
    fill('M6 -23L36 -14L25 -12L33 -2L6 -9Z','#294189')
  })
  tile('rapier',()=>{
    fill('M-4 56V15L0 -62L4 15V56Z',metal(-5,10))
    fill('M-27 17Q-7 13 0 21Q21 8 27 19L9 25Q41 55 0 56Q24 51 3 28Q-13 33 -27 17Z',gold())
    fill('M-8 48H7L0 62Z','#f43144','#ffda74',2)
  })
  tile('longbow',()=>{
    fill('M-25 -60Q30 -35 27 0Q30 35 -25 60L-12 48Q44 0 -12 -48Z',gold())
    fill('M-24 -58L-25 57L-29 0Z','#ffe8c8','#fff6d7',1)
    fill('M14 -11H29V11H14Z',wood())
  })
  tile('doll',()=>{
    fill('M-11 -23Q-33 -57 0 -58Q31 -57 10 -23L44 -28L47 -14L12 -8L33 52L9 57L0 16L-10 57L-32 52L-12 -8L-47 -14L-44 -28Z',gold())
    for(const y of [-29,-5,7,39])fill('M-16 '+y+'h32v5h-32Z','#bd2e15','#832918',1)
  })
  tile('mail',()=>{
    fill('M-55 -29L-21 -51Q0 -16 21 -51L55 -29L47 5H32V49H-32V5H-47Z',metal(-60,115),'#f7e7c6')
    for(let j=0;j<7;j++)for(let i=0;i<5;i++){
      c.beginPath();c.arc(-23+11*i+(j%2)*4,-25+11*j,6,0,Math.PI);c.strokeStyle='#414351';c.lineWidth=3;c.stroke()
    }
  })
  tile('bow',()=>{
    fill('M-20 -59Q11 -44 12 0Q12 40 -20 59L-9 43Q9 0 -10 -43Z',wood())
    fill('M-20 -57L-20 57L-23 0Z','#ffe3b7','#be975b',1)
    fill('M4 -12H15V13H3Z',gold())
  })
  tile('stone',()=>fill('M-43 -18L-20 -42L29 -33L47 -1L27 32L-21 40L-48 12Z',metal(-37,90)))
  tile('sling',()=>{
    fill('M-14 50L-10 -20L-7 -20L-6 46Z','#ffc572')
    fill('M13 46L20 -28L26 -27L18 51Z','#dc9247')
    fill('M-21 -33L-9 -54L19 -44L29 -25L3 -8L-21 -18Z',wood())
  })
  for(const [name,color] of [['staff','#81ffff'],['wand','#fd6034'],['charm','#d698fe'],['cross','#83ffad']])tile(name,()=>{
    rod()
    fill('M-8 -16L-22 -37L-14 -56L-6 -39H6L14 -56L22 -37L8 -16Z',gold())
    if(name==='cross')fill('M-31 -35H-8V-57H8V-35H31V-20H8V-5H-8V-20H-31Z',color)
    else fill('M0 -61L12 -43L0 -24L-12 -43Z',color,'#ffffce',2)
  })
  for(const key of ['small','medium','buckler','kite'])tile(key,()=>{
    const round=key==='buckler'
    fill(round?'M0 -55A55 55 0 1 0 0 55A55 55 0 1 0 0 -55':'M0 -59L51 -42L42 18L0 60L-42 18L-51 -42Z',metal(-56,110))
    c.scale(.83,.83)
    fill(round?'M0 -55A55 55 0 1 0 0 55A55 55 0 1 0 0 -55':'M0 -59L51 -42L42 18L0 60L-42 18L-51 -42Z',key==='kite'?'#173d7c':key==='medium'?'#6a241e':'#513222')
    fill('M-5 -46H5L11 -7L39 0L9 8L0 47L-8 8L-39 0L-11 -8Z',gold())
    fill('M0 -17L17 0L0 17L-17 0Z',metal())
  })
  tile('helmet',()=>{
    fill('M-52 7Q-51 -52 0 -51Q48 -50 52 7L42 46L28 37L34 5L8 8L5 32H-5L-9 8L-34 6L-30 37L-44 46Z',metal(-61,118))
    fill('M-52 4V-9H52V4L0 10Z',gold())
  })
  tile('leather',()=>fill('M-49 -38L-24 -51Q0 -20 24 -51L49 -38L35 -11L28 44L0 55L-28 44L-35 -11Z',metal(-45,92,['#472713','#b27847','#754426','#4c2d1e']),'#e9ba7c',4))
  tile('greatsword',()=>{
    fill('M-8 59V20L-15 12L-14 -44L0 -62L14 -44L15 12L8 20V59Z',metal(-18,36))
    fill('M0 -54L12 -40L10 14H0Z','#565c69','#c7d0d4',1)
    fill('M-42 12L-14 20H14L42 12L36 26L0 33L-36 26Z',gold())
    fill('M-6 31H6V52H-6Z','#6b2a14')
    fill('M-11 50H11L0 62Z',gold())
  })
  tile('crossbow',()=>{
    fill('M-6 58V-42H6V58Z',wood())
    fill('M-54 -18Q0 -50 54 -18L48 -6Q0 -32 -48 -6Z',metal(-55,110))
    fill('M-50 -10L0 12L50 -10', '#0000','#f6e2b4',3)
    fill('M-3 -58L5 -38H-5Z',metal(-6,12))
    fill('M-9 10H9V24H-9Z',gold())
  })
  tile('axe',()=>{
    fill('M-5 58L-6 -46L6 -48L7 58Z',wood())
    fill('M4 -48Q44 -56 50 -16Q36 6 4 -6Z',metal(0,52))
    fill('M-5 -42L-22 -30L-5 -16Z',metal(-24,22))
    fill('M-8 -50H9V-42H-8Z',gold())
  })
  tile('gloves',()=>{
    fill('M-32 48L-36 -8L-26 -48L-14 -48L-12 -14L-4 -54L8 -54L8 -14L18 -50L30 -48L26 -8L36 -22L44 -14L26 24L24 48Z',metal(-38,82),'#e8c98a',3)
    fill('M-34 24H26V48H-34Z',gold())
  })
  tile('boots',()=>{
    fill('M-22 -52H18L16 14L46 28V48H-32V18L-24 -52Z',metal(-34,82,['#472713','#b27847','#754426','#3a2012']),'#e8c98a',3)
    fill('M-24 -52H20V-36H-24Z',gold())
  })
  tile('greaves',()=>{
    fill('M-38 -52H38L30 52H8L0 2H-8L-30 52H-30Z',metal(-40,80),'#e8c98a',3)
    fill('M-38 -52H38V-36H-38Z',gold())
  })
  tile('robe',()=>{
    fill('M-44 -42L-18 -54Q0 -30 18 -54L44 -42L36 -8L42 52H-42L-36 -8Z',metal(-44,88,['#281e3b','#6c53a3','#45336c','#1e172c']),'#ebd08b',3)
    fill('M-10 -34H10V52H-10Z',gold())
  })
  tile('socket',()=>{
    fill('M0 -60L60 0L0 60L-60 0Z','#180f09','#c09652',5)
  })
  tile('slot',()=>fill('M-54 -39L-39 -54H39L54 -39V39L39 54H-39L-54 39Z','#181310ed','#b48b51',4))
}

