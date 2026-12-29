import {ACTORS,SHADOW} from './actors.mjs'
// Terrain and effects use fixed slots. The live depth-rendered atlas owns
// samplers 7 and 8 in 3D mode. Legacy sheets and crypt props use the remaining LRU.
const VS=`#version 300 es
in vec2 pos; in vec2 uv; in vec4 tint; in vec3 mode;
out vec2 local; out vec2 coord; out vec4 color; flat out int sheet; out vec2 special;
void main(){
  gl_Position=vec4(pos,0.,1.);
  int k=gl_VertexID%6;
  local=vec2(k==1||k==2||k==4?1.:0.,k==2||k==4||k==5?1.:0.);
  coord=uv; color=tint; sheet=int(mode.x); special=mode.yz;
}`
const FS=`#version 300 es
precision highp float;
in vec2 local; in vec2 coord; in vec4 color; flat in int sheet; in vec2 special;
uniform sampler2D page[16];
uniform float tileScale;
uniform float cryptMode;
uniform vec4 viewBox;
uniform vec4 lights[16];
uniform int lightCount;
uniform float time;
uniform bool models;
out vec4 result;
void main(){
  vec4 c;
  switch(sheet){
    case 0: {
      vec3 mask=texture(page[14],coord).rgb;
      vec2 uv=coord*tileScale;
      if(cryptMode>.5){
        vec3 stoneA=texture(page[0],uv*1.15).rgb;
        vec3 stoneB=texture(page[13],uv*1.4+.23).rgb;
        vec3 base=mix(stoneA,stoneB*.78,smoothstep(.2,.85,1.-mask.r));
        base=base*mask.g*1.48*vec3(.92,.96,1.06);
        c=vec4(max(vec3(0.),base)+vec3(.004,.007,.015),1.);
      }else{
        vec2 turb=vec2(sin(uv.y*9.)+sin(uv.x*17.),cos(uv.x*7.)+sin(uv.y*15.))*.006;
        vec2 turf=uv+turb;
        vec2 stone=uv*1.12+turb+.146;
        vec3 dirt=texture(page[13],stone).rgb;
        vec3 grass=texture(page[0],turf).rgb;
        float grain=(grass.g-.18)*1.15;
        float earth=smoothstep(.04,.93,mask.r+grain);
        vec3 moor=grass*vec3(1.,1.056,1.1);
        vec3 road=dirt*vec3(1.14,1.08,1.016);
        vec3 base=mix(moor,road,earth);
        float luminance=dot(base,vec3(.22,.65,.13));
        base=mix(base,vec3(luminance)*vec3(.97,.92,.93),.64*mask.b);
        base=base*mask.g*1.57*vec3(.95,1.,1.095);
        c=vec4(max(vec3(0.),(base-.16)*1.13+.16)+vec3(.002,.011,.024),1.);
      }
      break;
    }
    case 1: c=texture(page[1],coord); break;
    case 2: c=texture(page[2],coord); break;
    case 3: c=texture(page[3],coord); break;
    case 4: c=texture(page[4],coord); break;
    case 5: c=texture(page[5],coord); break;
    case 6: c=texture(page[6],coord); break;
    case 7: {
      if(!models){c=texture(page[7],coord);break;}
      vec2 px=max(.4*fwidth(coord),.7/vec2(textureSize(page[7],0)));
      vec4 ds=vec4(texture(page[7],coord+px).r,texture(page[7],coord-px).r,
                  texture(page[7],coord+vec2(-px.x,px.y)).r,texture(page[7],coord+vec2(px.x,-px.y)).r);
      c=vec4(0.,0.,0.,1.-dot(step(vec4(.54),ds),vec4(.25)));
      break;
    }
    case 8: {
      if(models){
        vec2 px=0.24*fwidth(coord);
        c=.25*(texture(page[8],coord+px)+texture(page[8],coord-px)
             +texture(page[8],coord+vec2(px.x,-px.y))+texture(page[8],coord+vec2(-px.x,px.y)));
      }else c=texture(page[8],coord);
      break;
    }
    case 9: c=texture(page[9],coord); break;
    case 10:c=texture(page[10],coord); break;
    case 11:c=texture(page[11],coord); break;
    case 12:c=texture(page[12],coord);break;
    default:c=texture(page[15],coord);
  }
  if(sheet>=9){
    if(sheet==15&&cryptMode>.5){
      c.rgb*=vec3(.94,.95,1.02);
    }else{
      float cover=sheet==9||sheet==12?smoothstep(.796,.96,c.a):smoothstep(.21,.8,c.a);
      // Feather grass and rubble into the terrain at the actual contact line.
      float edge=(sheet==9?.808:sheet==12?.72:.805);
      float rim=abs(local.x-.5)*.22;
      float ground=1.-smoothstep(edge,1.,local.y+rim);
      cover*=ground;
      c.rgb*=cover/max(.87,c.a);
      c.a=cover;
      c.rgb*=vec3(.86,.913,1.025);
      c.rgb+=vec3(.001,.006,.016)*c.a;
    }
  }
  if(sheet==0||sheet>=9||sheet>=2&&sheet<7&&models){
    vec2 p=viewBox.xy+vec2(gl_FragCoord.x*viewBox.z,gl_FragCoord.y*viewBox.w);
    float lum=dot(c.rgb,vec3(.24,.62,.14));
    vec3 normal=normalize(vec3(-dFdx(lum),dFdy(lum),.205));
    float mottled=sin(p.x*.004+p.y*.003+time*.004)+sin(p.x*.009-p.y*.006-time*.002);
    float dapple=mix(.96+clamp(mottled,-1.,1.)*.09,.91,cryptMode);
    float sun=dot(normal,vec3(-.6,-.34,.72))-.72;
    c.rgb*=dapple+sun*(sheet==0?.32:.135);
    c.rgb*=mix(vec3(.94,.99,1.055),vec3(1.,.985,1.),smoothstep(.05,.41,lum));
    for(int i=0;i<8;i++){
      if(i>=lightCount)break;
      vec4 src=lights[2*i];
      vec3 delta=src.xyz-vec3(p.x,p.y*1.5,0.);
      float d=length(delta);
      float f=max(1.-d/src.w,0.);
      if(f>0.)c.rgb+=(.09*c.a+c.rgb)*lights[2*i+1].rgb*f*f*(.17+.31*max(0.,dot(normal,delta/max(d,1.))));
    }
  }
  vec3 rgb=mix(c.rgb,vec3(c.a),special.y)*color.rgb;
  result=vec4(rgb*color.a,c.a*color.a*(1.-special.x));
}`
export function context(canvas){
  return canvas.getContext('webgl2',{alpha:false,depth:false,stencil:false,antialias:false,powerPreference:'high-performance'})
}
export function batch(canvas,images,atlas=null){
  const gl=context(canvas)
  if(!gl)return software(canvas,images)
  const triangles=new Float32Array(6*11*4096), program=gl.createProgram()
  for(const [kind,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,src)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const vao=gl.createVertexArray(),vbo=gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
  gl.bufferData(gl.ARRAY_BUFFER,triangles.byteLength,gl.DYNAMIC_DRAW)
  let offset=0
  for(const [key,n] of [['pos',2],['uv',2],['tint',4],['mode',3]]){
    const loc=gl.getAttribLocation(program,key)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc,n,gl.FLOAT,false,44,offset)
    offset+=n*4
  }
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  const textures=[],bindings=[],used=new Uint32Array(9)
  let stamp=0
  function bind(slot,i){
    gl.activeTexture(gl.TEXTURE0+slot)
    gl.bindTexture(gl.TEXTURE_2D,textures[i])
    bindings[slot]=i
  }
  images.forEach((image,i)=>{
    textures[i]=gl.createTexture()
    bind(i<16?i:2,i)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,(i===0||i===13)?gl.REPEAT:gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,(i===0||i===13)?gl.REPEAT:gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i>=9&&i<=12||i===15?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
    if(i>=9&&i<=12||i===15)gl.generateMipmap(gl.TEXTURE_2D)
  })
  gl.uniform1iv(gl.getUniformLocation(program,'page[0]'),Int32Array.from({length:16},(_,i)=>i))
  const uTile=gl.getUniformLocation(program,'tileScale')
  const uCrypt=gl.getUniformLocation(program,'cryptMode')
  const uView=gl.getUniformLocation(program,'viewBox'),uLights=gl.getUniformLocation(program,'lights[0]')
  const uCount=gl.getUniformLocation(program,'lightCount'),uTime=gl.getUniformLocation(program,'time')
  gl.uniform1i(gl.getUniformLocation(program,'models'),Number(!!atlas))
  gl.uniform1f(uTile,4)
  gl.uniform1f(uCrypt,0)
  function configure(tile=4,crypt=false){
    gl.useProgram(program)
    gl.uniform1f(uTile,tile)
    gl.uniform1f(uCrypt,crypt?1:0)
  }
  function replaceTexture(i,image){
    if(!textures[i])return
    images[i]=image
    bind(i<16?i:2,i)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
    if(i>=9&&i<=12||i===15)gl.generateMipmap(gl.TEXTURE_2D)
  }
  function dispose(){
    for(const tex of textures)if(tex)gl.deleteTexture(tex)
    textures.length=0
    gl.deleteBuffer(vbo)
    gl.deleteVertexArray(vao)
    gl.deleteProgram(program)
  }
  let cursor=0,view,sx,sy
  function start(cam,light,t=0){
    view=cam;sx=2/cam.w;sy=-2/cam.h
    gl.useProgram(program)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
    if(atlas){
      gl.activeTexture(gl.TEXTURE7)
      gl.bindTexture(gl.TEXTURE_2D,atlas.shadow)
      gl.activeTexture(gl.TEXTURE8)
      gl.bindTexture(gl.TEXTURE_2D,atlas.tex)
    }
    gl.uniform4f(uView,cam.x,cam.y+cam.h,cam.w/canvas.width,-cam.h/canvas.height)
    gl.uniform1f(uTime,t)
    gl.uniform1i(uCount,light?.count||0)
    if(light?.count)gl.uniform4fv(uLights,light.data)
    gl.viewport(0,0,canvas.width,canvas.height)
    cursor=0
  }
  function finish(){
    if(!cursor)return
    gl.bufferSubData(gl.ARRAY_BUFFER,0,triangles,0,cursor)
    gl.drawArrays(gl.TRIANGLES,0,cursor/11)
    cursor=0
  }
  function draw(tex,x,y,w,h,r,c=0xffffff,alpha=1,add=0,rot=0,flash=0,shear=0){
    if(alpha<=0||x>view.x+view.w+Math.abs(h)||x+w<view.x-Math.abs(h)||y+h<view.y-w||y>view.y+view.h+w)return
    if(cursor+66>triangles.length)finish()
    let slot=tex
    if(tex===ACTORS&&atlas)slot=8
    else if(tex===SHADOW&&atlas)slot=7
    else if(tex>=16||tex>=2&&tex<=8){
      slot=bindings.indexOf(tex,2)
      if(slot<0){
        slot=2
        for(let i=3;i<=(atlas?6:8);i++)if(used[i]<used[slot])slot=i
        if(cursor)finish()
        bind(slot,tex)
      }
      used[slot]=++stamp
    }
    const s=Math.sin(rot),co=Math.cos(rot)
    let ax=co*w*sx,ay=s*w*sy,bx=(shear-s*h)*sx,by=co*h*sy
    const x0=(x+w*.5-view.x)*sx-1-(ax+bx)*.5,y0=(y+h*.5-view.y)*sy+1-(ay+by)*.5
    const image=tex===ACTORS||tex===SHADOW?atlas:images[tex],u0=r[0]/image.width,v0=r[1]/image.height,u1=(r[0]+r[2])/image.width,v1=(r[1]+r[3])/image.height
    const red=(c>>16)/255, green=(c>>8&255)/255, blue=(c&255)/255
    for(let k=0;k<6;k++){
      let i=k===1||k===2||k===4,j=k===2||k===4||k===5
      triangles[cursor++]=x0+(i?ax:0)+(j?bx:0)
      triangles[cursor++]=y0+(i?ay:0)+(j?by:0)
      triangles[cursor++]=i?u1:u0;triangles[cursor++]=j?v1:v0
      triangles[cursor++]=red;triangles[cursor++]=green;triangles[cursor++]=blue
      triangles[cursor++]=alpha;triangles[cursor++]=slot;triangles[cursor++]=add;triangles[cursor++]=flash
    }
  }
  return {start,draw,finish,configure,replaceTexture,dispose,name:atlas?'WebGL 2 · 3D':'WebGL 2'}
}
function cpuMaterials(original){
  const images=original.slice()
  function raster(img,w=img.width,h=img.height){
    const image=document.createElement('canvas');image.width=w;image.height=h
    const ctx=image.getContext('2d');ctx.drawImage(img,0,0,w,h)
    return {ctx,image,px:ctx.getImageData(0,0,w,h)}
  }
  const {image,ctx,px}=raster(images[14],3072,2048)
  const turf=raster(images[0]).px.data,dirt=raster(images[13]).px.data
  const fold=f=>1-Math.abs(f%2-1)
  for(let y=0;y<2048;y++){
    const ty=Math.min(1023,Math.floor(fold(y/512)*1024))*1536
    const ry=Math.floor((.01+fold(y/512*1.12+.146)*.98)*1024)*1536
    for(let x=0;x<3072;x++){
      const tx=4*(ty+Math.min(1535,Math.floor(fold(x/768)*1536)))
      const rx=4*(ry+Math.floor((.01+fold(x/768*1.12+.146)*.98)*1536))
      const i=(y*3072+x)*4,e=px.data[i]/255,b=px.data[i+1]/160
      for(let j=0;j<3;j++)px.data[i+j]=(dirt[rx+j]*e+turf[tx+j]*(1-e))*b*(j===2?1.14:1)
    }
  }
  ctx.putImageData(px,0,0);images[0]=image
  for(const i of [9,10,11,12,15]){
    const {ctx,image,px}=raster(images[i])
    for(let j=3;j<px.data.length;j+=4)px.data[j]=(px.data[j]-(i===9||i===12?201:86))*4
    ctx.putImageData(px,0,0);images[i]=image
  }
  return images
}
function software(canvas,original){
  const images=cpuMaterials(original)
  const ctx=canvas.getContext('2d',{alpha:false}),colors=new Map()
  let view
  function start(cam){
    view=cam
    ctx.setTransform(canvas.width/cam.w,0,0,canvas.height/cam.h,0,0)
    ctx.translate(-cam.x,-cam.y)
  }
  function draw(tex,x,y,w,h,r,c=0xffffff,alpha=1,add=0,rot=0){
    if(alpha<=0||x>view.x+view.w+h||x+w<view.x-h||y+h<view.y-w||y>view.y+view.h+w)return
    if(c===0&&tex>1)return
    if(tex===0)r=[0,0,3072,2048]
    let img=images[tex],l=r[0],t=r[1]
    if(c!==0xffffff&&tex===1){
      const key=c+'-'+l+'-'+t
      if(!colors.has(key)){
        const tile=document.createElement('canvas')
        tile.width=r[2];tile.height=r[3]
        const g=tile.getContext('2d')
        g.drawImage(img,l,t,r[2],r[3],0,0,r[2],r[3])
        g.globalCompositeOperation='source-in';g.fillStyle='#'+c.toString(16).padStart(6,'0');g.fillRect(0,0,r[2],r[3])
        colors.set(key,tile)
      }
      l=t=0;img=colors.get(key)
    }
    ctx.globalAlpha=Math.min(1,alpha)
    ctx.globalCompositeOperation=add?'lighter':'source-over'
    if(rot||r[2]<0){
      ctx.save();ctx.translate(x+w*.5,y+h*.5);ctx.rotate(rot)
      if(r[2]<0){ctx.scale(-1,1);l+=r[2]}
      ctx.drawImage(img,l,t,Math.abs(r[2]),r[3],-w*.5,-h*.5,w,h);ctx.restore()
    }else ctx.drawImage(img,l,t,r[2],r[3],x,y,w,h)
  }
  return {name:'Canvas 2D',start,draw,finish(){},configure(){},replaceTexture(){},dispose(){colors.clear()}}
}
