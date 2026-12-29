// The battle map keeps its painter order. Render each visible articulated model
// into a depth-tested tile on the same WebGL context, then composite the tiles
// between the appropriate map props. No framebuffer readback or image upload.
import {buildCrypt} from './crypt.mjs'
import {appearance,buildModel} from './models.mjs'
import {JOINTS,skeleton} from './motion.mjs'
import {clamp} from './land.mjs'

export const ACTORS=30,SHADOW=31
const SIDE=256,PIVOT=154
const vs=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 pigment;
layout(location=3) in float matter;
layout(location=4) in float joint;
uniform float tick;
uniform mat4 joints[${JOINTS}];
uniform vec4 spin;
uniform vec3 origin;
uniform vec3 shadowTile;
out vec3 N,base,local,world,projected;
flat out int mat;
void main(){
  mat4 bone=joints[int(joint)];
  mat3 turn=mat3(spin.x,spin.y,0.,-spin.y,spin.x,0.,0.,0.,1.);
  mat3 fall=mat3(spin.z,0.,spin.w,0.,1.,0.,-spin.w,0.,spin.z);
  vec3 posed=(bone*vec4(position,1.)).xyz;
  if(joint==21.&&(matter==0.||matter==2.)){
    // The parted hem rides over each knee. Keep the waist pinned to the belt.
    float hem=smoothstep(0.,27.,-position.z);
    vec3 knee=joints[position.y>0.?14:17][3].xyz;
    vec3 foot=joints[position.y>0.?15:18][3].xyz;
    float weight=hem*smoothstep(0.,10.,position.x);
    float lead=mix(knee.x,foot.x,smoothstep(25.,44.,-position.z));
    float close=1.-smoothstep(5.,13.,abs(posed.y-knee.y));
    posed.x+=max(0.,lead+8.-posed.x)*weight*close;
    posed.z+=max(0.,foot.z-5.)*weight*.38;
  }
  vec3 p=turn*(fall*posed+vec3(25.,0.,9.)*spin.w);
  if(matter==11.){
    float h=max(0.,position.z-69.);
    float phase=position.y*.4+tick*.32;
    p.xy+=vec2(sin(phase+h*.12),cos(phase+h*.14))*h*.19;
    p.z+=h*.24*sin(phase);
  }
  vec2 shadow=(p.xy+vec2(.68,.44)*p.z+vec2(96.,104.))/256.;
#ifdef SHADOW_PASS
  gl_Position=vec4(shadow*2.-1.,-p.z/180.,1.);
#else
  projected=vec3(shadowTile.xy+shadow*shadowTile.z,.5-p.z/360.);
  vec3 normalScale=vec3(1./max(dot(bone[0].xyz,bone[0].xyz),.0001),
     1./max(dot(bone[1].xyz,bone[1].xyz),.0001),1./max(dot(bone[2].xyz,bone[2].xyz),.0001));
  N=normalize(turn*fall*mat3(bone)*(normal*normalScale));
  base=pigment;
  mat=int(matter);
  local=position;
  world=vec3(origin.xy,p.z*origin.z)+vec3(p.xy*origin.z,0.);
  vec2 screen=vec2(p.x,.66666667*p.y-.745356*p.z);
  gl_Position=vec4((screen+vec2(128.,${PIVOT}.))/128.-1.,-dot(p,vec3(0.,.745356,.666667))/212.,1.);
#endif
}`

const fs=`#version 300 es
precision highp float;
in vec3 N,base,local,world,projected;
uniform highp sampler2D shadowMap;
float visibility(float angle){
  vec2 px=1./vec2(textureSize(shadowMap,0));
  float z=projected.z-.003-.006*(1.-angle);
  vec2 uv=projected.xy-.5*px;
  vec2 w=fract(uv/px);
  float a=step(z,texture(shadowMap,uv).r);
  float b=step(z,texture(shadowMap,uv+vec2(px.x,0.)).r);
  float c=step(z,texture(shadowMap,uv+vec2(0.,px.y)).r);
  float d=step(z,texture(shadowMap,uv+px).r);
  return mix(mix(a,b,w.x),mix(c,d,w.x),w.y);
}
flat in int mat;
uniform vec4 lights[16];
uniform int lightCount;
uniform vec4 focus;
uniform float crypt;
out vec4 outColor;
const vec3 V=vec3(0.,.745356,.666667);
float noise3(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.x+p.y)*p.z);
}
vec3 brdf(vec3 n,vec3 l,vec3 dye,float metal,float rough){
  vec3 h=normalize(l+V);
  float nl=max(dot(n,l),0.),nh=max(dot(n,h),0.);
  float a=rough*rough, a2=a*a;
  float d=nh*nh*(a2-1.)+1.;
  float spec=a2/max(.0018,4.*d*d);
  vec3 f0=mix(vec3(.035),dye,metal);
  vec3 f=f0+(1.-f0)*pow(1.-max(dot(h,V),0.),5.);
  return (dye*(1.-.78*metal)+spec*f)*nl;
}
void main(){
  if(mat==11){
    float flame=clamp((local.z-68.)*.033,0.,1.);
    float curl=sin(local.x*.89+local.y*.31+local.z*.068)*.5+.5;
    flame=clamp(flame+.24*curl+.09*sin(local.y*1.4),0.,1.);
    outColor=vec4(1.-.22*flame,.12+.77*(1.-flame),.018+.42*pow(1.-flame,3.),1.);
    return;
  }
  vec3 n=normalize(N);
  if(dot(n,V)<0.)n=-n;
  float metal=(mat==1||mat==2||mat==9)?.82:0.;
  float rough=mat==1?.34:mat==2?.39:mat==6?.57:mat==3?.68:.86;
  float grit=noise3(floor(local*1.65));
  vec3 dye=base*base;
  float stroke=sin(local.z*4.5+sin(local.x*9.)*.6);
  float vertical=sin(atan(local.y,local.x+.00001)*35.+local.z*.18);
  float fold=sin((local.z+.66*local.y)*1.24+sin(local.x*.88));
  float patina=noise3(floor(local*.48));
  float pattern=mat==0?stroke*.085+vertical*.12+.13*fold:mat==4||mat==7?.32*vertical:mat==9?.29*stroke+.35*vertical:.0;
  dye*=.63+grit*.46+.25*patina+pattern;
  n=normalize(n+vec3(grit-.5,patina-.5,fold*.3)*(metal>.1?.095:.14));
  if(mat==10){
    float pit=noise3(floor(local*1.26));
    float large=noise3(floor(local*.17));
    dye*=.38+.41*large+.36*pit;
    dye*=mix(vec3(.43,.41,.35),vec3(1.),smoothstep(0.,18.,local.z));
    n=normalize(n+vec3(pit-.5,patina-.5,grit-.5)*.49);
  }
  vec3 key=normalize(vec3(-.68,-.44,1.)),back=normalize(vec3(.34,.9,.48));
  float lit=visibility(max(0.,dot(n,key)));
  float nv=clamp(dot(n,V),0.,1.);
  float fres=pow(1.-nv,2.6);
  vec3 sky=mix(vec3(.19,.235,.35),vec3(.12,.16,.29),crypt);
  vec3 amb=mix(vec3(.092,.058,.05),sky,n.z*.5+.5);
  vec3 reflection=reflect(-V,n);
  float polish=.1+1.2*smoothstep(-.03,.03,reflection.z)+1.75*pow(max(0.,reflection.z),5.);
  vec3 col=amb*dye*(.71+metal*polish*1.47);
  col+=brdf(n,key,dye,metal,rough)*mix(vec3(1.6,1.36,1.08),vec3(1.1,1.22,1.7),crypt)*lit;
  col+=brdf(n,back,dye,metal,rough)*vec3(.38,.52,.71);
  col+=vec3(.29,.48,.69)*fres*(.23+metal)*max(.1,n.z+.46);
  col+=vec3(1.,.48,.19)*pow(max(0.,n.x),3.)*(.07+fres*.58);
  col*=.56+.44*lit;
  for(int i=0;i<8;i++){
    if(i>=lightCount) break;
    vec4 source=lights[i*2];
    vec3 to=source.xyz-world;
    float d=length(to);
    float fade=max(0.,1.-d/source.w);
    if(fade>0.)col+=lights[2*i+1].rgb*brdf(n,to/max(.1,d),dye,metal,rough)*fade*fade;
  }
  if(focus.w>0.){
    float f=max(0.,1.-length(world-focus.xyz)/62.);
    col+=vec3(.035,.65,.31)*f*f*(.23+dye)*focus.w;
  }
  col*=.32+.68*smoothstep(-3.,28.,world.z);
  if(mat==5)col=dye*2.1+vec3(.17);
  col=max(vec3(0.),col-.0035)/(.88+.49*col);
  outColor=vec4(sqrt(max(col,vec3(0.))),1.);
}`

function compile(gl,shadow=false){
  const p=gl.createProgram()
  try{
    const v=shadow?vs.replace('\n','\n#define SHADOW_PASS\n'):vs
    const f=shadow?'#version 300 es\nprecision highp float;void main(){}':fs
    for(const [kind,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const s=gl.createShader(kind)
      gl.shaderSource(s,src)
      gl.compileShader(s)
      gl.attachShader(p,s)
      gl.deleteShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    }
    gl.linkProgram(p)
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
    return p
  }catch(e){gl.deleteProgram(p);throw e}
}

function upload(gl,{vertices,indices}){
  const vao=gl.createVertexArray(),v=gl.createBuffer(),idx=gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,v)
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  for(let i=0,off=0;i<5;i++){
    const size=i<3?3:1
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,size,gl.FLOAT,false,44,off)
    off+=size*4
  }
  gl.bindVertexArray(null)
  return {vao,count:indices.length,free(){
    gl.deleteBuffer(v);gl.deleteBuffer(idx);gl.deleteVertexArray(vao)
  }}
}

export function actorPass(gl){
  const program=compile(gl),models=new Map(),poses=new WeakMap(),rig=skeleton()
  const identity=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
  const uniform=k=>gl.getUniformLocation(program,k)
  const cast=compile(gl,true),sunFB=gl.createFramebuffer(),shadow=gl.createTexture()
  const animate=uniform('tick'),animateSun=gl.getUniformLocation(cast,'tick')
  const castJoints=gl.getUniformLocation(cast,'joints[0]'),castSpin=gl.getUniformLocation(cast,'spin')
  const tile=uniform('shadowTile'),shadowMap=uniform('shadowMap')
  const joints=uniform('joints[0]'),spin=uniform('spin'),origin=uniform('origin')
  const focus=uniform('focus'),crypt=uniform('crypt'),lights=uniform('lights[0]'),lightCount=uniform('lightCount')
  const tex=gl.createTexture(),fb=gl.createFramebuffer(),depth=gl.createRenderbuffer()
  const limit=Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
  const atlas={tex,shadow,width:0,height:0}
  let cell=0,cols=0,underused=0
  function allocate(n,density){
    // Limit total render target memory, with hysteresis on both crowd size and zoom.
    // Keep extra room temporarily as bodies move across the viewport.
    let grid=Math.max(2,Math.ceil(Math.sqrt(n)))
    if(grid<cols&&++underused<45)grid=cols
    if(grid>cols||n>(cols-1)**2)underused=0
    const close=density>1.7||density>1.47&&cell>400
    const next=Math.floor(Math.min(close?768:400,(close?3072:2448)/grid,limit/grid)/8)*8
    if(grid===cols&&cell===next)return
    cell=next;cols=grid;underused=0
    const size=cols*cell
    atlas.width=atlas.height=size
    gl.activeTexture(gl.TEXTURE7)
    gl.bindTexture(gl.TEXTURE_2D,shadow)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT16,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_SHORT,null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,sunFB)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0)
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
    const sunOK=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
    gl.activeTexture(gl.TEXTURE8)
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,atlas.width,atlas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,atlas.width,atlas.height)
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
    const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.bindRenderbuffer(gl.RENDERBUFFER,null)
    if(!ok||!sunOK)throw Error('Actor framebuffer incomplete')
  }
  function model(u,w){
    const desc=w.roster?.[u.id]
    const code=[u.kind,u.arm.key,u.gear.shield,u.gear.helmet,u.gear.doll,desc?.portrait,u.gear.mail,u.gear.leather,
      ...['helmet','chest','gloves','greaves','boots'].map(k=>u.armorPieces?.[k]?.weight)].join('/')
    let mesh=models.get(code)
    if(!mesh){
      const d=appearance(u,desc)
      mesh={...upload(gl,buildModel(d)),d}
      models.set(code,mesh)
    }
    return mesh
  }
  function render(bodies,w,t,dt,fall,source,density){
    if(gl.isContextLost())return
    allocate(bodies.length,density)
    gl.bindFramebuffer(gl.FRAMEBUFFER,sunFB)
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.useProgram(cast)
    gl.uniform1f(animateSun,t)
    for(let i=0;i<bodies.length;i++){
      const view=bodies[i],{u,x,y}=view
      const l=i%cols*cell,b=Math.floor(i/cols)*cell
      gl.viewport(l,b,cell,cell)
      view.frame=[l,b,cell,cell]
      if(!u){
        const {prop,angle,n}=view
        const key='crypt'+prop
        if(!models.has(key))models.set(key,upload(gl,buildCrypt(prop)))
        view.mesh=models.get(key)
        view.left=x-128*n;view.top=y-PIVOT*n
        view.width=view.height=n*SIDE
        view.pose={matrices:identity,angle}
        view.tilt=0
        gl.uniform4f(castSpin,Math.cos(angle),Math.sin(angle),1,0)
        gl.uniformMatrix4fv(castJoints,false,identity)
        gl.bindVertexArray(view.mesh.vao)
        gl.drawElements(gl.TRIANGLES,view.mesh.count,gl.UNSIGNED_SHORT,0)
        continue
      }
      const mesh=model(u,w),{d}=mesh
      let pose=poses.get(u)
      if(!pose){
        pose={angle:u.angle,matrices:new Float32Array(rig.bones.length)}
        poses.set(u,pose)
      }
      let a=pose.angle
      const angle=u.angle-a
      a+=Math.atan2(Math.sin(angle),Math.cos(angle))*(dt?1-Math.exp(-dt*(u.attack?.061:.023)):1)
      pose.angle=a
      const down=u.dead?clamp((t+fall-u.dead)/11,0,1):0
      const tilt=down*down*(3-2*down)*1.53
      const pulse=clamp(1-(t-(u.castAt??-100))/14,0,1)
      rig.pose(d,u,u.dead||u.frozen||t,pulse,clamp(1-(t-(u.blockAt??-100))/9,0,1))
      const n=view.n*d.scale,ca=Math.cos(a),sa=Math.sin(a)
      const baseX=view.left+128*view.n,baseY=view.top+PIVOT*view.n
      view.n=n
      view.left=baseX-128*n
      view.top=baseY-PIVOT*n
      view.width=view.height=n*SIDE
      view.headY=y-(d.kind===19?41:d.kind===13?55:85)*n
      const [hx,hy,hz]=rig.at(2)
      view.crownX=baseX+(hx*ca-hy*sa)*n
      view.crownY=baseY+((hx*sa+hy*ca)/1.5-hz*.745356)*n
      view.mesh=mesh;view.pose=pose;view.tilt=tilt
      pose.matrices.set(rig.bones)
      gl.uniform4f(castSpin,ca,sa,Math.cos(tilt),Math.sin(tilt))
      gl.uniformMatrix4fv(castJoints,false,rig.bones)
      if((d.focus||d.magic)&&!u.dead){
        const [rx,ry,rz]=rig.at(d.focus?12:8,d.focus?(d.focus>2?19:8):44)
        const dx=(rx*ca-ry*sa)*n,dy=(rx*sa+ry*ca)*n
        view.spark={x:baseX+dx,y:baseY+dy/1.5-rz*n*.745356,tint:d.focus?0x5cfda5:d.magic,pulse}
        view.lamp=[x+dx,y*1.5+dy,rz*n,d.focus?.07+pulse*1.65:0]
      }
      gl.bindVertexArray(mesh.vao)
      gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
    gl.clearColor(0,0,0,0)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.useProgram(program)
    gl.uniform1i(shadowMap,7)
    gl.uniform1f(animate,t)
    gl.uniform1f(crypt,source.crypt?1:0)
    gl.uniform4fv(lights,source.data)
    gl.uniform1i(lightCount,source.count)
    for(const {frame:[l,b],pose,mesh,tilt,lamp,x,y,n} of bodies){
      gl.viewport(l,b,cell,cell)
      gl.uniform3f(tile,l/atlas.width,b/atlas.height,1/cols)
      gl.uniform4f(spin,Math.cos(pose.angle),Math.sin(pose.angle),Math.cos(tilt),Math.sin(tilt))
      gl.uniform3f(origin,x,y*1.5,n)
      gl.uniformMatrix4fv(joints,false,pose.matrices)
      if(lamp)gl.uniform4fv(focus,lamp)
      else gl.uniform4f(focus,0,0,0,0)
      gl.bindVertexArray(mesh.vao)
      gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0)
    }
    gl.bindVertexArray(null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND)
  }
  function dispose(){
    for(const obj of models.values())obj.free()
    models.clear()
    gl.deleteProgram(cast);gl.deleteTexture(shadow);gl.deleteFramebuffer(sunFB)
    gl.deleteTexture(tex);gl.deleteRenderbuffer(depth);gl.deleteFramebuffer(fb)
    gl.deleteProgram(program)
  }
  try{allocate(1,1)}catch(err){dispose();throw err}
  return {atlas,render,dispose}
}
