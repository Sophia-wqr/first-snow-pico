// Self-contained desktop preview. Only this copy of the game gets a virtual headset.
import {Quaternion,Vector3,Euler,Matrix4} from 'three'
const el=id=>document.getElementById(id),canvas=el('world'),panel=el('simulation')
const V=(...a)=>new Vector3(...a),unit=V(1,1,1)
let session=null,stereo=false,yaw=0,pitch=0,mx=0,my=0,drag=null,press=false,stamp=0
const keys=new Set()
function setMode(){
 stereo=!stereo
 el('stereo').textContent=stereo?'双眼 · V':'单眼 · V'
 panel.classList.toggle('dual',stereo)
 mx=my=0
}
function center(){yaw=pitch=mx=my=0}
function turns(dx,dy){
 yaw+=dx;pitch=Math.min(1.15,Math.max(-1.03,pitch+dy))
}
const quat=()=>new Quaternion().setFromEuler(new Euler(pitch,yaw,0,'YXZ'))
const source={handedness:'right',profiles:['generic-trigger'],targetRayMode:'tracked-pointer',targetRaySpace:{},gripSpace:{},hand:null,gamepad:{mapping:'xr-standard',axes:[0,0,0,0],buttons:Array.from({length:6},()=>({pressed:false,value:0,touched:false})),hapticActuators:[]}}
function transform(q,p){
 return {position:{x:p.x,y:p.y,z:p.z,w:1},orientation:{x:q.x,y:q.y,z:q.z,w:q.w},matrix:Float32Array.from(new Matrix4().compose(p,q,unit).elements)}
}
const fovy=()=>stereo?1.03:.71
const ratio=()=>innerWidth/(stereo?2:1)/innerHeight
class PreviewFrame{
 constructor(s){this.session=s}
 getViewerPose(){
  let q=quat(),h=fovy(),w=h*ratio()
  let {depthNear:n,depthFar:f}=this.session.renderState
  let proj=Float32Array.of(1/w,0,0,0,0,1/h,0,0,0,0,-(f+n)/(f-n),-1,0,0,-2*f*n/(f-n),0)
  return {transform:transform(q,V()),emulatedPosition:true,views:(stereo?['left','right']:['none']).map((eye,i)=>({
   eye,projectionMatrix:proj,transform:transform(q,V(stereo?(i?.032:-.032):0,0,0).applyQuaternion(q))
  }))}
 }
 getPose(space){
  if(space!==source.targetRaySpace&&space!==source.gripSpace)return null
  let q=quat(),target=V(mx*ratio()*fovy(),my*fovy(),-1).normalize()
  let pos=space===source.gripSpace?V(.158+target.x*.25,-.164+target.y*.24,-.396).applyQuaternion(q):V()
  return {transform:transform(q.multiply(new Quaternion().setFromUnitVectors(V(0,0,-1),target)),pos),emulatedPosition:true}
 }
}
class PreviewLayer{
 constructor(session,gl){
  let factor=Math.min(devicePixelRatio,1.5,Math.sqrt(2100000/(innerWidth*innerHeight)))
  this.framebufferWidth=Math.round(innerWidth*factor/2)*2;this.framebufferHeight=Math.round(innerHeight*factor)
  this.framebuffer=null;this.ignoreDepthValues=false;this.fixedFoveation=0
 }
 getViewport(v){
  let width=this.framebufferWidth/(stereo?2:1)
  return {x:v.eye==='right'?width:0,y:0,width,height:this.framebufferHeight}
 }
}
class PreviewSession extends EventTarget{
 constructor(){
  super()
  this.inputSources=[];this.environmentBlendMode='opaque';this.visibilityState='visible'
  this.renderState={depthNear:.035,depthFar:100}
  this.enabledFeatures=['viewer','local'];this.mode='immersive-vr'
  center();stamp=0;press=false;keys.clear()
  document.body.classList.add('simOn');panel.hidden=false
 }
 updateRenderState(next){Object.assign(this.renderState,next)}
 async requestReferenceSpace(kind){return Object.assign(new EventTarget(),{kind})}
 requestAnimationFrame(cb){
  return requestAnimationFrame(t=>{
   if(this!==session)return
   if(!this.inputSources.length){
    this.inputSources.push(source)
    this.dispatchEvent(Object.assign(new Event('inputsourceschange'),{session:this,added:[source],removed:[]}))
   }
   let dt=stamp?Math.min(.1,(t-stamp)/1000):0;stamp=t
   const down=(a,b)=>+(keys.has(a)||keys.has(b))
   turns((down('KeyA','ArrowLeft')-down('KeyD','ArrowRight'))*dt*1.45,(down('KeyW','ArrowUp')-down('KeyS','ArrowDown'))*dt*1.1)
   cb(t,new PreviewFrame(this))
  })
 }
 cancelAnimationFrame(id){cancelAnimationFrame(id)}
 fire(name){
  const active=name==='selectstart'
  Object.assign(source.gamepad.buttons[0],{pressed:active,touched:active,value:+active})
  this.dispatchEvent(Object.assign(new Event(name),{inputSource:source,frame:new PreviewFrame(this)}))
 }
 async end(){
  if(!session)return
  session=null;press=false;drag=null;keys.clear();panel.hidden=true;document.body.classList.remove('simOn')
  this.dispatchEvent(new Event('end'))
 }
}
function install(obj,k,value){Object.defineProperty(obj,k,{configurable:true,value})}
install(window,'XRWebGLBinding',undefined)
install(window,'XRWebGLLayer',PreviewLayer)
if(window.WebGL2RenderingContext)install(WebGL2RenderingContext.prototype,'makeXRCompatible',async function(){})
install(navigator,'xr',Object.assign(new EventTarget(),{
 isSessionSupported:async m=>m==='immersive-vr',
 requestSession:async m=>{if(m!=='immersive-vr'||session)throw new Error('模拟会话不可用');return session=new PreviewSession()}
}))
function move(e){
 let u=e.clientX/innerWidth
 if(stereo)u=(u*2)%1
 mx=u*2-1;my=1-2*e.clientY/innerHeight
}
function trigger(on){
 if(!session||on===press)return
 press=on;panel.classList.toggle('throwing',on)
 if(on)session.fire('selectstart')
 else{session.fire('selectend');session?.fire('select')}
}
canvas.addEventListener('contextmenu',e=>{if(session)e.preventDefault()})
canvas.addEventListener('pointerdown',e=>{
 if(!session||!e.isPrimary)return
 canvas.setPointerCapture(e.pointerId)
 if(e.button===2||e.shiftKey)drag=[e.clientX,e.clientY]
 else if(e.button===0){move(e);trigger(true)}
})
canvas.addEventListener('pointermove',e=>{
 if(!session||!e.isPrimary)return
 if(drag){turns((e.clientX-drag[0])*2/innerHeight,(e.clientY-drag[1])*1.8/innerHeight);drag=[e.clientX,e.clientY]}
 else move(e)
})
canvas.addEventListener('pointerup',e=>{if(!session)return;if(!drag){move(e);trigger(false)}drag=null})
canvas.addEventListener('pointercancel',()=>{drag=null;trigger(false)})
window.addEventListener('blur',()=>{keys.clear();drag=null;trigger(false)})
const keyboard=['Space','KeyA','KeyD','KeyW','KeyS','KeyV','KeyF','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape']
window.addEventListener('keydown',e=>{
 if(!session||!keyboard.includes(e.code)||e.metaKey||e.ctrlKey||e.altKey)return
 e.preventDefault();e.stopImmediatePropagation()
 if(e.repeat)return
 keys.add(e.code)
 if(e.code==='KeyV')setMode()
 if(e.code==='KeyF')center()
 if(e.code==='Space')trigger(true)
 if(e.code==='Escape')session.end()
},true)
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')trigger(false)})
el('stereo').onclick=setMode;el('front').onclick=center;el('leave').onclick=()=>session?.end()
el('vr').lastChild.textContent='开始模拟'
el('vr').classList.add('primary')
el('play').classList.remove('primary')
el('play').firstChild.textContent='平面试玩'
document.querySelector('#intro aside').textContent='WebXR 桌面模拟　·　无需连接头显'
