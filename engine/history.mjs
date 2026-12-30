// A recorded command is five IEEE-754 doubles (position, facing, input vector or
// waypoint) and two uint32s (inclusive end tick and flags). Repeated commands
// with the same outcome are one run. No quantization of collision coordinates.
const STRIDE=5
const SPRINT=1<<24,REQUEST=1<<25,SEEK=1<<26,GO=1<<27,PAIN=1<<28
export function track(source){
  // The reader uses the previous arrays in place. A branch records its own outcomes.
  return {length:0,count:0,values:source?.values||new Float64Array(),runs:source?.runs||new Uint32Array()}
}
export function nextFrame(t){
  const tick=++t.length
  if(!t.count||tick>t.runs[2*t.count-2])t.count++
  const i=t.count-1,j=i*STRIDE,flags=t.runs[i*2+1]
  return {x:t.values[j],y:t.values[j+1],angle:t.values[j+2],
    start:(flags&255)-1,target:((flags>>>8)&255)-1,sprint:!!(flags&SPRINT)}
}
export function append(t,u,c){
  const n=t.count
  if(2*n===t.runs.length){
    const capacity=Math.max(64,n+Math.ceil(n/2))
    const values=new Float64Array(capacity*STRIDE),runs=new Uint32Array(capacity*2)
    values.set(t.values);runs.set(t.runs)
    t.values=values;t.runs=runs
  }
  const a=t.values,b=t.runs,j=n*STRIDE
  const dx=c.go?.x??(c.dx||0),dy=c.go?.y??(c.dy||0)
  const flags=(u.started+1)|((u.target+1)<<8)|(((c.target??-1)+1)<<16)|
    (u.sprinting?SPRINT:0)|(c.sprint?REQUEST:0)|(c.seek?SEEK:0)|(c.go?GO:0)|(c.torture?PAIN:0)
  t.length++
  if(n&&b[2*n-1]===flags&&a[j-5]===u.x&&a[j-4]===u.y&&a[j-3]===u.angle&&a[j-2]===dx&&a[j-1]===dy){
    b[2*n-2]=t.length
    return
  }
  a[j]=u.x;a[j+1]=u.y;a[j+2]=u.angle;a[j+3]=dx;a[j+4]=dy
  b[2*n]=t.length;b[2*n+1]=flags
  t.count++
}
export function seal(t){
  const {length,count}=t
  if(count*2===t.runs.length&&(!count||t.runs[count*2-2]===length))return t
  // slice (not subarray) releases the discarded future, even in mid-run.
  const runs=t.runs.slice(0,2*count)
  if(count)runs[2*count-2]=length
  return {length,count,values:t.values.slice(0,STRIDE*count),runs,...(t.joins?{joins:t.joins.slice()}:{})}
}
export function command(t,index){
  const flags=t.runs[index*2+1],a=t.values[index*STRIDE+3],b=t.values[index*STRIDE+4]
  return {...(flags&GO?{go:{x:a,y:b}}:{dx:a,dy:b}),target:((flags>>>16)&255)-1,
    sprint:!!(flags&REQUEST),seek:!!(flags&SEEK),...(flags&PAIN?{torture:true}:{})}
}

// The initial company and recorded hero motion determine every enemy tick.
// Keep a rolling diagnostic trace during play. Full battles can be regenerated
// from their sealed tracks, so this buffer never enters the persisted story.
export const orders=['wander','ambush','hunter','patrol','watch','officer','healer','captain',
  'fight','report','investigate','search']
export const WINDOW=300
export function journal(){return {length:0,rows:new Float32Array(WINDOW*10)}}
export function logEnemy(tape,u){
  const i=(tape.length++%WINDOW)*10,p=tape.rows
  p[i]=u.x;p[i+1]=u.y;p[i+2]=u.angle;p[i+3]=u.hp;p[i+4]=u.stamina
  p[i+5]=u.target;p[i+6]=u.started;p[i+7]=orders.indexOf(u.state)
  p[i+8]=u.memory?.x??-1;p[i+9]=u.memory?.y??-1
}

