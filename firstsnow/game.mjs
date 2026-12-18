import * as T from 'three'
import {V,PI,TAU,sat,smooth,add,group,star,solid,shadow,halo,glint,sprite,orb,gem,sparkles,rng} from './kit.mjs'
import {winter,weather,motes} from './world.mjs'
import {fir} from './fir.mjs'
import {companion,parcel,envelope} from './companion.mjs'
import {createHand} from './hands.mjs'
import {voyage} from './voyage.mjs'
import {controls} from './input.mjs'
import {orchestra} from './sound.mjs'
import {soundInput} from './breath.mjs'
const $=s=>document.getElementById(s),{sin,cos,abs,min,max,exp}=Math,curve=(a,b,t)=>smooth((t-a)/(b-a))
const canvas=$('world'),sim=$('vr').textContent.includes('模拟')
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');renderer.xr.setFramebufferScaleFactor(.92)
const garden=new T.Scene(),sky=new T.Scene(),shared=group(garden),rig=group(shared),cam=add(rig,new T.PerspectiveCamera(62,1,.025,98))
const view=new T.Object3D()
const landscape=group(garden),world=winter(garden,landscape),tree=fir(garden),deer=companion(garden),gift=parcel(garden),letter=envelope(garden)
const effect=motes(shared),audio=orchestra()
const wash=solid(shared,new T.PlaneGeometry(6,6),new T.MeshBasicMaterial({color:0xf6f8fc,transparent:true,opacity:0,depthWrite:false,depthTest:false,fog:false}))
wash.renderOrder=110
let trip=null,downfall=null,scene=garden
function initRide(){if(!trip){trip=voyage(sky);downfall=weather(sky,3580,19,11)}}
const wings=['left','right'],hands=wings.map(s=>createHand(shared,s)),held={},palms=[V(),V()],balls=[],fly=[],trail=[],prints=[]
const ice=new T.SphereGeometry(1,23,17),attr=ice.attributes.position,rand=rng(667)
for(let i=0;i<attr.count;i++){let k=1+.017*sin(attr.getY(i)*23)*cos(attr.getX(i)*32);attr.setXYZ(i,attr.getX(i)*k,attr.getY(i)*k,attr.getZ(i)*k)}
ice.computeVertexNormals()
let snowMat=new T.MeshStandardMaterial({color:0xfcfeff,roughness:1,emissive:0x343e49})
for(let i=0;i<10;i++){let m=solid(shared,ice,snowMat);m.scale.setScalar(.077);m.visible=false;balls.push(m)}
const attention=group(garden),core=sprite(attention,glint,0xffdc95,.24),aura=sprite(attention,halo,0xffb035,.68)
const footprints=new T.Group();garden.add(footprints)
for(let i=0;i<21;i++){
 let q=group(footprints);trail.push(q)
 for(let s of [-1,1]){let g=solid(q,orb,new T.MeshBasicMaterial({color:0xca984d,transparent:true,opacity:.78}),s*.019,.012,0)
 g.scale.set(.013,.005,.038);g.rotation.y=s*.21}
 let glow=sprite(q,halo,0xffd578,.26,0,.03,0)
}
for(let i=0;i<13;i++){
 let q=shadow(garden,0,0,.72,.72,0x86a9bf);q.visible=false;prints.push(q)
}
let mist=sprite(garden,halo,0xffc263,1.32)
const gather=Array.from({length:2},()=>{let o=[],data=[]
 for(let i=0;i<148;i++){data.push(rand(),rand(),rand());o.push(0,0,0)}
 let points=sparkles(shared,o,0xe2f4ff,.012,halo)
 return {points,data}
})
let phase='cover',now=0,enter=0,dt=0,age=0,playing=false,vr=false,prev=-1,yaw=0,pitch=-.18,look=-.18,viewed=false,usrTilt=0
let tick=0,arm=0,handPhase=0,pet=-6,downAt=0,turnWarm=0,drop=0,night=0,light=0,wind=0,drift=0,storm=0,worldFade=0,rideTime=0,rush=-1
let lastShot=-10,lastStrike=-10,snowfall=0,wish=0,toss=-8,relax=matchMedia('(prefers-reduced-motion:reduce)').matches,blowKey=false,micLevel=0
let lastGrab=-12,quick='',messageEnd=0,drag=null,lastText='',letters=0,holdSide='',atPet=false,prevX=0
let lift=0,liftOrigin=0,liftPeak=0,liftDone=0,followZ=0,lastCall=0,calls=0,sent=0,lastSend=-5,arrived=false,callBack=0,lastFlurry=-2
const base=V(.04,0,-2.14),startP=V(.04,.36,-2.14),path=new T.CatmullRomCurve3([base,V(-.31,0,-2.77),V(-1.32,0,-4.62),V(-.76,0,-6.1),V(.44,0,-7.19),V(2.01,0,-9.8)])
let keeper='',handover=-1,pickedAt=-1,answered=false,knitted=false,ticker=0
const available=()=>phase==='snow'&&age>=4.03&&handover<0
function pickUp(e,h){
 if(!available()||keeper||e.joints&&(!e.tip||e.pinch<.61))return false
 const at=trip.mini.source()
 const close=e.tip&&e.tip.distanceTo(at)<.57
 const gaze=vr&&spot(view.position,V(0,0,-1).applyQuaternion(view.quaternion),at,.719)
 if(!close&&!gaze&&!spot(e.origin,e.dir,at,vr?.534:.348))return false
 keeper=e.side;pickedAt=now;h.dir=e.dir.clone();h.point=(e.tip||e.palm).clone()
 trip.mini.take()
 play('scoop',at,.412,1.32);xr.vibrate(e.side,.134,29)
 return true
}
function giveFriend(e,h){
 if(!available()||keeper!==e.side||!h)return
 const dest=trip.mini.window(),d=dest.clone().sub(trip.mini.source()).normalize()
 const aimed=spot(e.origin,e.dir,dest,1.33)
 const towards=(e.tip||e.palm).clone().sub(h.point).dot(dest.clone().sub(h.point).normalize())>.042
 const sweep=e.dir.clone().sub(h.dir).dot(d)>.077
 const hold=now-pickedAt
 if(!aimed&&(!towards&&!sweep&&hold<=.856||hold<.113))return
 keeper='';handover=0
 trip.mini.take();play('powder',trip.mini.mini.position,.381,1.213);xr.vibrate(e.side,.195,32)
}
function miniFrame(){
 if(phase!=='snow'&&phase!=='end')return
 const input=keeper&&vr&&xr.input(keeper)
 let tip=keeper?(input?.tip?.clone()||hands[keeper==='left'?0:1].root.localToWorld(V(37.5,-54,-46.5))):V()
 if(keeper&&tip.distanceTo(view.position)<.207)tip=local(.084,-.025,-.241)
 trip.mini.frame(now,phase==='end'?22:age,handover,keeper,now-pickedAt,tip,p=>{
   if(now-ticker>.082){ticker=now;effect.burst(p,7,.36,true,.67,.54,.38)}
 })
}
function reply(){
 if(age>3.418&&!knitted){
   knitted=true
   const p=trip.mini.source()
   effect.burst(p,43,.57,false,.68,.85,.39);play('bell',p,.246,1.33)
 }
 if(handover<0)return
 handover+=dt
 if(handover>1.449&&!answered){
  answered=true
  const p=trip.mini.window()
  effect.burst(p,52,.73,true,.53,.96,.32);play('bell',p,.586,.986)
 }
 if(handover>7.283)state('end')
}
const giving=()=>phase==='ride'&&rideTime>=21.45||phase==='wish'
const pinchOnly=()=>['pet','lift','hug','snow'].includes(phase)
const groundHint='可以试着在地上捧起什么，捏成球向远处砸去'
const yOf=e=>(e.tip||e.palm).y
const melody=[0,0,0,0,0,0,0,3,-4,-2,0]
const say=(s,d=1.9)=>{quick=s;messageEnd=now+d}
let timer
function toast(s){$('toast').hidden=false;$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3200)}
const mic=soundInput({clap:()=>{},blow:v=>micLevel=v,status:(state,msg)=>{
 const on=state==='on'||mic.enabled()
 $('mic').setAttribute('aria-pressed',String(on));$('mic').querySelector('span').textContent=on?'关闭吹气':state==='busy'?'取消启用':'开启吹气'
 if(!on)micLevel=0
 if(state!=='off'||playing)toast(msg)
}})
function info(title,detail){$('info').querySelector('h2').textContent=title;$('info').querySelector('p').textContent=detail;$('info').showModal();if(playing)audio.pause(true)}
$('info').querySelector('button').onclick=()=>$('info').close()
$('info').onclose=()=>{prev=-1;if(playing)audio.pause(false)}
$('help').onclick=()=>info('把雪送到山那边','对准小鹿，按住向上拖，再松手。头显里用拇指和食指捏合，向上提约一掌，再松开。跟着蹄印走，坐着也能到达。\n\n对准金光，按住捧雪，松开投球。头显里可以握拳取雪，抬手向前挥、张开。也可以用扳机或直接点按。11 次命中会拼出一段旋律。\n\n看到提示后，吹一口气，或按住 B、画面、扳机。吹气默认关闭，开启后只在本机分析。拆开礼物，读完信再上车。\n\n越过山口后，两手都可以握住、朝窗外张开。把雪撒向两边，点亮窗户。桌面按住向外划再松开，或用空格。\n\n雪橇停稳后，捏住车边的小雪人，送到孩子窗前再松手。桌面可拖动小雪人，也可以按住空格再松开。右键拖动环顾，F 回正，Esc 退出。容易晕车可在封面选舒缓。')
$('mic').onclick=()=>mic.toggle()
$('mute').onclick=()=>{let m=audio.mute();$('mute').setAttribute('aria-pressed',String(m));$('off').setAttribute('opacity',m?'1':'0')}
function setCalm(){ $('calm').textContent='飞行 · '+(relax?'舒缓':'标准');$('calm').setAttribute('aria-pressed',String(relax)) }
setCalm();$('calm').onclick=()=>{if(!playing){relax=!relax;setCalm()}}
const portrait=()=>innerWidth/innerHeight<.8
function size(){
 if(vr||renderer.xr.isPresenting)return
 renderer.setPixelRatio(min(devicePixelRatio,1.75,Math.sqrt(2300000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=!playing?(portrait()?55:42):portrait()?78:64;cam.updateProjectionMatrix()
}
window.addEventListener('resize',size)
function reset(live,xr=false){
 playing=live;vr=xr
 scene=garden;scene.add(shared);scene.add(deer.root)
 document.body.classList.toggle('live',live);document.body.classList.remove('dark')
 $('intro').hidden=live;$('again').hidden=$('ending').hidden=true
 for(let s of wings)cancel(s)
 tick=arm=handPhase=turnWarm=drop=light=wind=drift=storm=rideTime=snowfall=wish=worldFade=0
 night=1;landscape.position.z=followZ=lift=liftPeak=sent=calls=0;lastSend=-4;lastCall=now-5.08;arrived=false;callBack=0;lastFlurry=-2
 keeper='';answered=knitted=false;handover=pickedAt=-1;ticker=0
 trip?.reset?.();document.body.classList.toggle('dark',true)
 view.position.set(0,1.55,0);view.quaternion.identity();cam.position.set(0,1.55,0);cam.quaternion.identity()
 if(!vr){rig.position.setScalar(0);rig.quaternion.identity()}
 lastStrike=lastShot=lastGrab=pet=toss=-9;carryBias.set(0,0,0);flickAt[0]=flickAt[1]=-9;contact[0]=contact[1]=0;holdSide='';rush=-1;blowKey=false;drag=null;messageEnd=0;look=pitch=-.394;yaw=usrTilt=0
 tree.reset();effect.clear();for(let q of [...balls,...prints])q.visible=false;fly.length=0
 chest(false);size();audio.stop();phase=live?'pet':'cover';enter=now;age=0
 if(live){audio.start();audio.play('wind',{loop:true,gain:.55});pet=now+.35}
 else{mic.stop();$('toast').hidden=true}
}
function chest(v){letter.visible=gift.root.visible=v}
function start(s){if(s==='audio'){audio.start();return}reset(true,s==='xr')}
function quit(){reset(false);size()}
function cancel(side){
 if(keeper===side){trip.mini.abort(now);keeper=''}
 delete held[side]
 if(side===holdSide){
   holdSide=''
   if(phase==='lift'){state('pet');say(vr?'保持捏合，手再向上抬一点':'按住小鹿，向上拖一点再松开')}
   else if(phase==='hug')downAt=now
 }
}
function relative(p){return p.clone().sub(view.position).applyQuaternion(view.quaternion.clone().invert())}
function local(x,y,z){return V(x,y,z).applyQuaternion(view.quaternion).add(view.position)}
function play(id,p,gain=1,rate=1){audio.play(id,{pos:p?relative(p):null,gain,rate})}
function state(next){
 phase=next;enter=now;age=0;messageEnd=0;quick=''
 if(next==='pet'){pet=now;lift=liftPeak=0;play('sniff',startP,.52)}
 if(next==='lift'){lift=liftPeak=0;downAt=-10;xr.vibrate(holdSide,.15,17)}
 if(next==='hug'){liftDone=lift;pet=now+.17;play('sniff',startP,.84);turnWarm=now;xr.vibrate(holdSide,.21,25)}
 if(next==='run'){audio.play('fawn',{gain:.81});lastShot=now;play('call2',startP,.34,1.09)}
 if(next==='blow'){pet=now;wind=0}
 if(next==='fall'){audio.play('fall');audio.level('wind',.07,.5);audio.buffer('light').catch(()=>{})}
 if(next==='glow'){audio.play('light');audio.level('wind',.66,3)}
 if(next==='gift'){audio.buffer('ride').catch(()=>{});initRide()}
 if(next==='letter'){play('paper');effect.burst(gift.root.position.clone().setY(.63),93,2,true)}
 if(next==='gloves'){play('bell',null,.47)}
 if(next==='board'){initRide();audio.level('wind',0,.5)}
 if(next==='ride'){
   scene=sky;scene.add(shared);trip.harness.add(deer.root);effect.clear()
   yaw=usrTilt=0;look=-.105;audio.play('ride',{gain:.81});audio.play('brake',{gain:.82});audio.play('pow',{delay:2.01,gain:.81});audio.play('rush',{gain:.05,loop:true})
 }
 if(next==='wish'){audio.level('rush',0,.32);audio.level('wind',.54,1);if(sent>=3)state('snow')}
 if(next==='snow'){for(let s of wings)cancel(s);audio.play('release',{gain:.73});audio.play('end');audio.level('wind',.56,1)}
 if(next==='end'){audio.level('wind',.25,2);if(!vr){$('ending').hidden=false;$('again').hidden=false}}
}
function spot(o,d,c,r){let v=c.clone().sub(o),k=v.dot(d);return k>0&&v.lengthSq()-k*k<r*r}
function begin(e){
 if(!playing||held[e.side])return
 let h=held[e.side]={at:now,p0:e.palm.clone(),kind:phase,near:e.palm.y<.56||!vr&&e.dir.y<-.47,down:true}
 if(phase==='tree'){
  play('scoop',null,h.near?.72:.39,.95+rand()*.093);xr.vibrate(e.side,.12,28)
  if(h.near){
    let scoop=e.palm.clone().setY(.035)
    if(!vr)scoop.set(e.dir.x*1.36,.035,-1.52)
    h.scoop=scoop;effect.burst(scoop,27,1.54)
    let m=prints[tick++%prints.length];m.position.copy(scoop).setY(.012);m.userData.t=now;m.visible=true
   }
 }else if(phase==='pet'){
   if(e.joints&&(!e.tip||e.pinch<.67)){delete held[e.side];return}
   if(spot(e.origin,e.dir,startP,.89)||e.palm.distanceTo(startP)<.78||e.joints&&spot(view.position,V(0,0,-1).applyQuaternion(view.quaternion),startP,1.53)||age>6){
     h.hug=true;holdSide=e.side;liftOrigin=yOf(e);state('lift')
   }else{delete held[e.side];say(vr?'看向小鹿，拇指和食指轻轻捏合':'对准小鹿，按住向上拖动')}
 }else if(phase==='snow'){if(!pickUp(e,h))delete held[e.side]}
 else if(giving()){h.wishing=true;play('scoop',null,.49,.87);lastGrab=now;xr.vibrate(e.side,.14,19)}
}
function lifting(e){
  if(phase!=='lift'||!holdSide||!e||e.side!==holdSide)return
  const hand=e.joints,dy=yOf(e)-liftOrigin
  const amount=hand?dy/.09:vr&&!sim?max(dy/.1,curve(1.12,1.97,age)):max((drag?(drag.py-drag.y)/min(96,innerHeight*.13):0),dy/.089,curve(.24,1.03,age))
  liftPeak=max(liftPeak,sat(amount));lift+=(liftPeak-lift)*(1-exp(-dt*13))
  if(amount>=.995)state('hug')
}
function end(e){
 const h=held[e.side];if(h?.hug)lifting(e)
 if(phase==='snow'&&keeper===e.side)giveFriend(e,h)
 cancel(e.side);if(!playing||!h)return
 let ageHeld=now-h.at
 if(phase==='hug'&&h.hug){downAt=now;return}
 if(h.wishing&&giving()){
   const p=e.palm.clone(),facing=V(0,0,-1).applyQuaternion(view.quaternion)
   let d=e.dir.clone(),speed=e.speed
   if(!vr&&drag){
     const dx=(drag.x-drag.px)/innerWidth
     if(abs(dx)>.08)d.x+=dx*1.55
   }
   if(d.dot(facing)<-.18)d.copy(facing)
   if(speed?.length()>.42)d.lerp(speed.clone().normalize(),.63)
   d.normalize()
   let intensity=sat(.52+ageHeld*.61+(speed?.length()||0)*.1+(h.paired?.22:0))
   if(now-lastSend<.085&&!h.paired)return
   const side=Math.abs(d.x)>.14?Math.sign(d.x):e.joints?(e.side==='left'?-1:1):sent%2===0?-1:1
   trip?.send?.(p,d,side,intensity,rideTime)
   effect.burst(p,17,1.36,false,.48,.81,.18)
   if(now-lastSend>.38){sent++;lastSend=now}
   toss=now;wish=max(wish,min(.91,.12+.124*sent))
   xr.vibrate(e.side,.19,43);play('powder',null,.96,.96+rand()*.12)
   if(phase==='wish'&&sent>=3)state('snow')
   return
 }
 if(h.kind!==phase)return
 if(h.rubbed)cancel(e.side==='left'?'right':'left')
 if(phase==='tree')shoot(e,h)
 else if(phase==='gift'&&age>.35&&(spot(e.origin,e.dir,V(0,.58,-2.64),1.14)||age>5))state('letter')
 else if(phase==='letter'&&age>1.24)state('gloves')
 else if(phase==='gloves'&&age>2.82)state('board')
 else if(phase==='end'&&age>.6)reset(true,vr)
}
function shoot(e,h){
 if(now-lastShot<.29)return
 lastShot=now
 let o=e.origin.clone(),d=e.dir.clone(),p=e.palm.clone()
 const idx=e.side==='left'?0:1
 flickAt[idx]=now
 if(balls[idx].visible)p.copy(balls[idx].position)
 if(h.rubbed){
    flickAt[1-idx]=now
    if(balls[1].visible)p.copy(balls[1].position)
    o.copy(view.position);d.set(0,0,-1).applyQuaternion(view.quaternion)
 }else if(e.joints&&e.speed?.length()>.46){
   let v=e.speed.clone().normalize(),f=V(0,0,-1).applyQuaternion(view.quaternion)
   if(v.dot(f)>.45)d.lerp(v,.5).normalize()
 }
 if(e.joints&&d.dot(V(0,0,-1).applyQuaternion(view.quaternion))<.18)d=V(0,0,-1).applyQuaternion(view.quaternion)
 if(h.near&&p.y>h.p0.y+.16&&d.y<-.64)d=V(0,0,-1).applyQuaternion(view.quaternion)
 let target,key='miss',charge=sat((now-h.at)/.88)
 target=tree.target(o,d)
 if(!target&&e.joints&&d.z<-.57&&abs(d.x)<.43)target=tree.target(view.position,V(0,0,-1).applyQuaternion(view.quaternion))
 if(target)key='note'
 if(!target){
   let k=d.y<-.03?min(-o.y/d.y,14):13
   target=o.clone().addScaledVector(d,k);target.y=max(.03,target.y)
 }
 let b=balls.slice(2).find(x=>!x.visible);if(!b)return
 if(p.distanceTo(view.position)<.11)p=local(.13,-.14,-.34)
 b.visible=true;b.position.copy(p);b.scale.setScalar(h.rubbed?.059:.045)
 fly.push({p,target,key,b,start:now,span:max(.26,min(.82,p.distanceTo(target)/11.8)),side:e.side})
 play('throw',null,phase==='tree'?.37:.67,.98+.08*rand())
}
function shots(){
 for(let j=fly.length-1;j>=0;j--){
   let f=fly[j],u=sat((now-f.start)/f.span),p=f.target
   f.b.scale.setScalar(.045+.032*curve(0,.38,u));f.b.position.lerpVectors(f.p,p,u);f.b.position.y+=4*u*(1-u)*(.12+.84*f.span*f.span)
   if(u<1)continue
   f.b.visible=false;fly.splice(j,1)
   effect.burst(p,60,2.2,false,3,.94);play('hit',p,f.key==='note'?.26:.68)
   if(f.key==='note'&&phase==='tree'&&now-lastStrike>.27){
    let i=tree.count();tree.hit(p,now);lastStrike=now
    play('note',p,.89,2**(melody[i]/12));xr.vibrate(f.side,.19,23)
    effect.burst(p,21,1.31,true,.58,1.04)
    if(tree.count()===11)state('blow')
   }else if(p.y<.18){
    let m=prints[tick++%prints.length];m.position.set(p.x,.008,p.z);m.visible=true;m.userData.t=now
   }
 }
 for(let m of prints)if(m.visible){m.material.opacity=.38*(1-smooth((now-m.userData.t)/6));if(m.material.opacity<=0)m.visible=false}
}
const xr=controls({view,rig,shared,renderer,sim,pinchOnly,begin,end,cancel,start,quit,time:()=>now,fail:()=>info('在头显里打开','请将 PICO 与 Mac 通过 USB 连接，启动同目录下的「连接 PICO 试玩」，在头显浏览器里进入 VR。\n\n仅在电脑上预览时，可点「走进雪夜」或打开单独的头显模拟版。')})
$('vr').onclick=xr.enter;$('play').onclick=()=>start('flat');$('exit').onclick=quit;$('again').onclick=()=>reset(true)
let pointer={x:0,y:0}
function mouse(x,y,side='right'){
 let origin=view.position.clone(),dir=V(2*x/innerWidth-1,1-2*y/innerHeight,.4).unproject(cam).sub(origin).normalize()
 return {side,dir,origin,palm:palms[side==='left'?0:1].clone()}
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(!playing||vr||!e.isPrimary)return
 canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,at:now,rot:e.button===2||e.shiftKey}
 if(!drag.rot)begin(mouse(e.clientX,e.clientY))
}
canvas.onpointermove=e=>{
 pointer={x:e.clientX,y:e.clientY}
 if(!drag||vr||!e.isPrimary)return
 if(!drag.rot&&now-drag.at<.25&&Math.hypot(e.clientX-drag.px,e.clientY-drag.py)>11&&phase!=='hug'&&phase!=='blow'&&phase!=='lift'&&phase!=='tree'&&phase!=='snow'&&!giving()){drag.rot=true;cancel('right')}
 if(drag.rot){yaw+=(e.clientX-drag.x)*2.04/innerHeight;usrTilt=T.MathUtils.clamp(usrTilt+(e.clientY-drag.y)*1.73/innerHeight,-1.05,1.08)}
 drag.x=e.clientX;drag.y=e.clientY;if(phase==='lift')lifting(mouse(e.clientX,e.clientY))
}
canvas.onpointerup=e=>{if(!drag||!e.isPrimary)return;if(!drag.rot)end(mouse(e.clientX,e.clientY));drag=null}
canvas.onpointercancel=()=>{drag=null;cancel('right')}
function key(e,on){
 if(!playing||e.repeat||$('info').open||e.altKey||e.metaKey||e.ctrlKey)return
 if(e.code==='KeyB'){blowKey=on;return}
 if(vr)return
 if(e.code==='Space'){
   e.preventDefault()
   const input=mouse(innerWidth*.5,innerHeight*.5)
   if(phase==='snow')input.dir=(on?trip.mini.source():trip.mini.window()).sub(input.origin).normalize()
   if(on)begin(input);else end(input)
   return
 }
 if(!on)return
 if(e.code==='Escape')quit()
 if(e.code==='KeyF'){yaw=usrTilt=0}
 if(e.code==='ArrowUp')usrTilt+=.082
 if(e.code==='ArrowDown')usrTilt-=.082
 if(e.code==='ArrowLeft')yaw+=.082
 if(e.code==='ArrowRight')yaw-=.082
}
window.addEventListener('keydown',e=>key(e,true));window.addEventListener('keyup',e=>key(e,false))
window.addEventListener('blur',()=>{if(!vr){blowKey=false;drag=null;cancel('right')}})
document.addEventListener('visibilitychange',()=>{if(!vr&&playing){audio.pause(document.hidden||$('info').open);prev=-1}})

function progress(){
 if(phase==='pet'&&now-lastCall>6.06+calls*1.64){
  pet=now;play(calls%2?'call2':'call1',startP,calls?.52:.81,calls%2?.977:1);lastCall=now;calls++
 }
 if(phase==='lift'&&holdSide)lifting(vr?xr.input(holdSide):mouse(pointer.x,pointer.y))
 if(phase==='hug'&&!holdSide&&age>1.689&&now-downAt>.237)state('release')
 if(phase==='run'){
   followZ=(relax?.74:3.35)*curve(.82,5.51,age)
   landscape.position.z=followZ
 }
 if(phase==='pet'&&vr&&now-pet>3.1){
   for(let side of wings){
    let hand=xr.input(side)
    if(hand?.palm.distanceTo(deer.nose.getWorldPosition(V()))<.255){pet=now;play('sniff',hand.palm,.55);break}
   }
 }
 if(phase==='run'&&age>5.89)state('tree')
 if(phase==='release'&&age>1.354)state('run')
 if(phase==='blow'&&age>1.32){
   let input=micLevel>.14?max(.51,micLevel):0
   if(blowKey||wings.some(s=>held[s]?.kind==='blow'))input=1
   if(wind<.001&&input)play('air',null,.48)
   wind=sat(wind+dt*(input>0?input*1.58:-.42))
   if(wind===1)state('fall')
 }
 if(phase==='fall'){
   drop=curve(.15,4.92,age);drift=5.1*drop
   if(age<4.3&&age>.4){
    let a=rand()*TAU,r=1+drop*2.13
    effect.burst(V(sin(a)*r,7.4*(1-drop)+.42,-9.4+cos(a)*r),Math.floor(1160*dt),3.86,false,6,2.1,.09)
   }
   night=1
   if(age>6.08)state('glow')
 }
 if(phase==='glow'){light=curve(0,5.95,age);if(age>6.83)state('gift')}
 if(phase==='gloves'||phase==='board')handPhase=phase==='board'?2:1+smooth(age/1.72)
 else if(phase==='hug')handPhase=.66+.34*smooth(age/.8)
 else if(phase==='lift')handPhase=.66*lift
 else if(['release','run','tree','blow','fall','glow','gift','letter'].includes(phase))handPhase=1
 else if(scene===sky)handPhase=2
 if(phase==='board'&&age>1.16)state('ride')
 if(phase==='ride'){
  rideTime=max(0,audio.elapsed('ride'))
  if(rideTime===0&&age>1.5)rideTime=age
  const zone=rideTime<2?0:rideTime<17.6?1:rideTime<20?2:rideTime<33?3:4
  if(zone!==rush){rush=zone;audio.level('rush',[.14,.47,.012,.8,.31][rush],.35)}
  if(rideTime>=21.45&&!arrived){arrived=true;for(let s of wings)cancel(s)}
  if(rideTime>=48)state('wish')
 }
 if(giving())snowfall+=(wish-snowfall)*(1-exp(-dt*.71))
 if(phase==='wish'||phase==='snow'||phase==='end'){
  rideTime=48+max(0,audio.elapsed('ride')-48)
  if(phase==='snow'){wish=max(wish,curve(1.6,4,age));snowfall+=(wish-snowfall)*(1-exp(-dt*1.22));reply()}
 }
 worldFade=phase==='fall'?.234*curve(2.39,3.72,age)*(1-curve(3.92,5.62,age)):phase==='board'?smooth(age/1.12):phase==='ride'?1-smooth(age/.64):phase==='snow'?.382*curve(4.711,7.26,handover):phase==='end'?.382:0
 document.body.classList.toggle('dark',night>.45&&worldFade<.55)
}
function camera(){
 if(vr)return
 let phone=portrait()
 if(!playing){
   cam.position.set(0,1.48,phone?2.77:1.97);cam.rotation.set(phone?-.086:-.104,0,0,'YXZ')
 }else{
   let target=phase==='cover'?-.1:phase==='pet'?-.392:phase==='lift'?-.395+.21*lift:phase==='hug'?-.116:phase==='release'?-.24:phase==='run'?-.37+.507*curve(1.42,5.76,age):phase==='tree'||phase==='blow'||phase==='glow'||phase==='fall'?.205:phase==='gift'?-.215:phase==='letter'?-.023:phase==='gloves'||phase==='board'?-.12:-.084
   if(phase==='ride'){
     let r=rideTime;target=-.119-.052*curve(.1,1.88,r)+.108*curve(2.03,5.71,r)+.189*curve(9,15,r)-.502*curve(15.5,18.8,r)-.095*curve(20,21.58,r)+.351*curve(21.7,25.11,r)+.011*curve(41,48,r)
     if(relax)target=-.135+.046*curve(43,48,r)
   }
   look+=(target-look)*(1-exp(-dt*(phase==='ride'?3.8:1.86)))
   cam.position.set(0,1.55,0);cam.rotation.set(T.MathUtils.clamp(look+usrTilt,-1.18,1.36),yaw+(phone?.299*curve(43.4,47.8,rideTime):0),0,'YXZ')
 }
 cam.updateMatrixWorld(true);view.position.copy(cam.position);view.quaternion.copy(cam.quaternion);view.updateMatrixWorld(true)
}
function field(){
 let t=now,phone=portrait(),pos=base.clone(),size=.51,rest=0,ice=0,run=0,face=-.92,bow=.046,follow=.55,blink=1,heldUp=0,grow=0,cycle=0,sniff=now-pet
 world(t,night,drift,!playing&&phone,light,phase,followZ);tree.step(now,drop,night,light,wind)
 let v=0
 if(phase==='cover'){
  pos.set(phone?.16:min(1.69,cam.aspect*1.03),0,-2.39);face=-1.06;follow=.69;size=phone?.625:.871;grow=.53;sniff=(t+2)%6;bow=.04+.045*sin(t*.68)
 }else if(phase==='pet'){
   rest=.77-.034*curve(.71,1.67,age);blink=.3+.7*curve(.6,1.37,age);bow=.32-.31*curve(.54,1.82,age);face=-1.09;follow=.802;sniff=now-pet
 }else if(phase==='lift'||phase==='hug'||phase==='release'){
   v=phase==='lift'?.65*lift:phase==='hug'?.65*liftDone+(1-.65*liftDone)*smooth(age/.57):1-curve(.038,.786,age)
   let dst=local(-.034,-.159,-.664)
   const delta=V()
   if(vr&&holdSide&&xr.input(holdSide)?.joints){
     const tracked=xr.input(holdSide),anchor=tracked.tip||tracked.palm
     if(anchor.distanceTo(view.position)>.311&&anchor.y>.357){
        delta.copy(anchor).add(V(holdSide==='left'?-.061:.046,-.142,-.08).applyQuaternion(view.quaternion)).sub(dst).clampLength(0,.332).multiplyScalar(.78)
     }
   }
   dst.add(carryBias.lerp(delta,1-exp(-dt*(holdSide?12:6))))
   const small=phone?.182:.218
   pos.lerp(dst,v);size+=(small-size)*v;face=-1.09+v*2.105;follow=.802-1.578*v;rest=phase==='release'?.76*(1-curve(.791,1.316,age)):.76;heldUp=v
   pos.y+=.018*sin(v*PI);bow=.09+.045*sin(age*2.5);sniff=(now-pet)%4.6
 }else if(phase==='run'){
   const l=smooth(age/5.17);pos=path.getPointAt(l);pos.z+=followZ
   let a=path.getTangentAt(l);face=Math.atan2(a.x,a.z);run=sin(PI*l)**.4;cycle=l*path.getLength()/(1.08*size)*TAU
   pos.y+=.094*abs(sin(cycle))*run;follow=-.09
   face+=Math.atan2(sin(-.93-face),cos(-.93-face))*curve(4.3,5.43,age)
   if(Math.floor(l*21)>arm){arm=Math.floor(l*21);if(arm%2===0)play('hoof',pos,.21,1+rand()*.1)}
 }else{
   pos=path.getPointAt(1);pos.z+=followZ;face=-.93;follow=.44;bow=-.265
   if(phase==='blow')sniff=age%5.2
   if(phase==='glow'||phase==='gift'||phase==='letter'||phase==='gloves'||phase==='board'){
     let u=phase==='glow'?curve(2.2,6.38,age):1
     pos.lerp(V(1.49,0,-3.86),u);cycle=TAU*u*5.46;run=sin(u*PI);face=-.277-.31*u;bow=.12;follow=.235
     if(phase==='gloves'||phase==='board'){
       grow=phase==='board'?1:smooth(age/2.62);size+=.338*grow;face=-.68;follow=.647;bow=.08+.14*sin(grow*PI)
       if(phase==='gloves'&&age<2.68)effect.burst(pos.clone().setY(.32+grow*1.4),1,.72,true,.02,.84,.96)
     }
   }
 }
 deer.pose({pos,size,yaw:face,t,rest,ice,walk:run,run,look:follow,bow,growth:grow,phase:cycle,sniff,held:heldUp,eyelid:blink})
 const trailOn=phase==='run'||tree.count()>0||phase==='tree'
 footprints.visible=trailOn&&light<.31;footprints.position.z=followZ
 if(footprints.visible)for(let [i,q] of trail.entries()){
   let k=(i+.23)/21;q.visible=phase!=='run'||smooth(age/5.17)>k
   let f=path.getTangentAt(k);q.position.copy(path.getPointAt(k)).add(V(.079*f.z,0,-.079*f.x).multiplyScalar(i%2?1:-1))
   q.rotation.y=Math.atan2(f.x,f.z);q.scale.setScalar(1.21)
 }
 attention.visible=false;mist.visible=false
 if(phase==='pet'||phase==='tree'){
    let j=tree.count(),y=j<3?1.46+.59*j:j<6?3.4+.49*(j-3):4.86+.651*(j-6)
    let x=[0,-1.72,1.64,-1.15,1.24,-.48,.96,-.87,.32,-.34,.07][j]||0
    let mark=phase==='tree'?V(x,y,-10+3.25-y*.34):V(-.16,.849,-2.13)
    attention.visible=phase!=='pet'||age>4.5;attention.position.copy(mark);attention.position.y+=sin(t*2)*.042
    let k=(phase==='tree'?1.18:.39)*(.95+.134*sin(t*3.2))
    attention.scale.setScalar(k);core.material.rotation=t*.28;aura.material.opacity=.73+.24*sin(t*2.35)
 }
 if(phase==='cover'){
    mist.visible=true;let n=deer.nose.getWorldPosition(V());mist.position.copy(n).add(V(-.176,.092,.085));mist.scale.setScalar(.32);mist.material.opacity=.79
    attention.visible=true;attention.position.copy(mist.position);attention.scale.setScalar(.492+.071*sin(now*2));core.material.rotation=sin(t)*.21
 }
 let open=phase==='letter'||phase==='gloves'||phase==='board'
 gift.root.visible=phase==='gift'||open||phase==='glow'&&age>4.4
 if(gift.root.visible){
   gift.root.scale.setScalar(phase==='glow'?curve(4.4,6.42,age):phase==='gloves'?max(.001,1-smooth(age/1.18)):phase==='board'?.001:1)
   let v=phase==='letter'?smooth(age/.777):open?1:0
   gift.lid.position.set(-.67*v,.64+.58*sin(PI*v)-.44*v,.31*v)
   gift.lid.rotation.z=1.12*v;gift.starry.material.opacity=(.64+.2*sin(t*3))*(1-v)
 }
 letter.visible=phase==='letter'||phase==='gloves'&&age<.62
 if(letter.visible){
   let k=phase==='letter'?smooth(age/1.33):1-smooth(age/.59)
   let l=phone?.6:1
   if(phase==='letter'&&age<.09||!letters){letterAnchor.set(0,-.034,vr?-1.37:-1.12).applyQuaternion(view.quaternion).add(view.position);letterRot.copy(view.quaternion);letters=1}
   letter.position.copy(V(.01,.6,-2.63)).lerp(letterAnchor,k)
   letter.scale.setScalar(max(.01,k*l*(vr?1.13:1)));letter.quaternion.copy(letterRot)
 }else letters=0
}
const letterAnchor=V(),letterRot=new T.Quaternion()
function flight(){
 trip.step(rideTime,dt,snowfall,relax,wings.map(side=>held[side]?.wishing?smooth((now-held[side].at)/.32):0),now,phase==="snow"?age:phase==="end"?22:-1)
 let k=(.16+.84*curve(1.92,3.05,rideTime))*(1-curve(42,47.82,rideTime)),pace=1.16
 deer.pose({pos:V(),yaw:0,size:.65,t:now,phase:TAU*(rideTime*1.13+max(0,rideTime-2)*1.18+max(0,rideTime-20)*.451),run:k,growth:1,ground:false,look:1.26*curve(16,18,rideTime)*(1-curve(19.6,21,rideTime))-.76*curve(44,47.44,rideTime)})
 downfall(now,snowfall*.82,.12*rideTime+snowfall*.83+max(0,rideTime-48)*.124)
}
const carryBias=V(),flickAt=[-8,-8],contact=[0,0],links=[null,null]
function gloves(){
 const cc=phase==='lift'?.65*lift:phase==='hug'?.65*liftDone+(1-.65*liftDone)*smooth(age/.57):phase==='release'?1-curve(.038,.786,age):0
 const support=curve(.47,.968,cc),phone=portrait()
 const climb=phase==='ride'?curve(0,1.73,age)*(1-curve(20.26,21.95,rideTime)):0
 const mix=(a,b,k)=>a+(b-a)*k
 for(let j=0;j<2;j++){
   const side=wings[j],s=j?1:-1,h=held[side],grab=h?smooth((now-h.at)/.211):0,give=h?.wishing,xrHand=vr&&xr.input(side)
   const front=!!xrHand,live=!!xrHand?.joints,ball=!!h&&h.kind==='tree'&&h.kind===phase
   const open=scene===sky?1-smooth((now-toss)/.86):0,flick=1-smooth((now-flickAt[j])/.57)
   let cup=ball?grab:flick,pinch=(h?.hug&&!live?(1-support)*grab:0)
   let turn=.608+.097*s+.049*sin(now*1.67+j),angle=.316+.032*sin(now*1.1+j),inward=.217
   let x=.187+.009*s,y=-.244-.0035*sin(now*1.76+j),z=-.423,curl=.134+.041*sin(now*1.2+j)
   if(['pet','lift','hug','release'].includes(phase)){
      const rise=max(cc,(phase==='lift'?smooth(age/.28):1)*pinch)
      x=mix(.17-.047*pinch,.07,support)
      y=mix(-.348+.163*rise,-.181,support)
      z=mix(-.444-.069*pinch,-.596,support)
      angle=mix(.53,.181,support)
      turn=mix(1.19+.226*pinch,2.606,support)
      inward=mix(.418,.184,support)
      curl=mix(.149,.167,support)
      if(phase==='release'){
         const slip=curve(0,.374,age)
         x+=.133*slip*(1-curve(.728,1.322,age))
         y-=.208*slip*(1-curve(.62,1.328,age))
         angle-=.33*slip*(1-curve(.72,1.29,age))
      }
   }else if(phase==='tree'||flick>.001){
      x-=.045*cup;y+=.083*cup+.016*flick;z-=.023*cup+.095*flick
      turn=mix(turn,2.339,cup);angle=mix(.324,.188,cup);inward=.249;curl=.091+.091*cup
   }else if(['run','blow','fall','glow','gift'].includes(phase))y-=.057
   if(phase==='gloves'||phase==='board'||scene===sky){
      const showRed=phase==='ride'?1-smooth(age/2):(['gloves','board'].includes(phase)?1:0),city=sat(1-showRed-climb)
      const fist=give?grab:!vr&&giving()&&held.right?.wishing?smooth((now-held.right.at)/.211):0
      let tug=.016*sin(climb*rideTime*2.12+j*.712)
      x=.183+.026*open-.017*climb+.009*s+tug*climb*.189
      y=-.159-.061*climb+.029*open-.012*fist+.009*s-.019*city
      y+=climb*(tug*.52-.016*sin(rideTime*1.266))
      z=-.414-.023*open-(.055+tug)*climb
      if(phase==='gloves')y-=.206*(1-smooth(age/.82))
      if(phase==='snow')y-=.226*curve(.74,2.81,age)
      turn=.039*showRed+1.361*climb+(1.926+.32*open+.37*fist)*city+.082*s
      if(phase==='gloves')turn+=2.491*(1-curve(.63,2.34,age))
      angle=.852*showRed+.359*climb+(.491+.209*open-.132*fist)*city+.023*s
      inward=.244-.121*climb+.119*showRed
      curl=.046*showRed+.731*climb+(.142+.823*fist-.103*open)*city
   }
   if(phone){x*=.572+.256*support;y+=.012;z-=.02}
   let pos=front?xrHand.palm:local(s*x,y,z)
   let quat=live?xrHand.quat:view.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(angle,s*inward,-s*turn,'YXZ')))
   if(live){curl=xrHand.curl;pinch=curl<.52?xrHand.pinch:0;cup=0}
   let opacity=playing&&!['end','letter'].includes(phase)?(vr&&!front&&!sim?0:1):0
   if(vr&&sim&&!front&&opacity)opacity=.82
   if(!vr&&phase==='pet')opacity=0
   if(!vr&&phase==='lift')opacity=curve(0,.21,age)
   if(!live&&phase==='snow'&&age>3.16)opacity=0
   if(keeper===side&&!live){
      let dx=0,dy=0
      if(drag){dx=(drag.px-drag.x)/(.31*innerWidth);dy=(drag.py-drag.y)/(.173*innerHeight)}
      if(xrHand&&h){dx=(h.dir.x-xrHand.dir.x)*1.91;dy=(xrHand.dir.y-h.dir.y)*2.1}
      dx=max(-.16,min(dx,1));dy=max(-.16,min(dy,1))
      const lift=smooth((now-pickedAt)/.318)
      const at=local((.128-.276*dx+.094*s)*(phone?.66:1),-.092+.111*dy,-.541-.095*max(dx,0))
      const hand=view.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.387,s*.217,-s*1.503,'YXZ')))
      pos=pos.clone().lerp(at,lift);quat=quat.clone().slerp(hand,lift)
      opacity=1;pinch=lift;curl=.146;cup=0
   }
   hands[j].update({pos,quat,curl,pinch,cup:ball?cup:cup*(1-flick),opacity,phase:handPhase,time:now,joints:live?xrHand.joints:null})
   if(scene===sky){
     const reach=pos.distanceTo(local(s*.21,-.218,-.448)),grasp=front?curve(.31,.73,curl)*(1-curve(.33,.57,reach)):1
     contact[j]+=((opacity>.01?grasp:0)-contact[j])*(1-exp(-dt*13))
     links[j]={pos:hands[j].root.localToWorld(V(4,-27,-33)),weight:climb*contact[j]}
   }
   palms[j].copy(pos)
   const fit=live?hands[j].root.scale.y*1000:1
   let b=balls[j];b.visible=ball
   const center=pos.clone().add(V(0,-(.039+.024*grab+(live?.037*curve(.43,.94,curl):0)),-.027).multiplyScalar(fit).applyQuaternion(quat))
   if(b.visible){
     b.position.copy(center)
     if(h.scoop)b.position.lerp(h.scoop,1-curve(0,.31,now-h.at))
     b.scale.setScalar((.021+.024*grab)*fit)
   }
   let {points,data}=gather[j];points.visible=!!give||ball||giving()&&!vr&&!!held.right?.wishing
   if(points.visible){
     let a=points.geometry.attributes.position
     for(let i=0;i<a.count;i++){
       let k=i*3,angle=data[k]*TAU+now*2.27,d=(1-((now*1.22+data[k+1])%1))**2*(give?.275:.123)+.027
       a.setXYZ(i,center.x+d*sin(angle),center.y+(data[k+2]-.5)*d*1.6,center.z+d*cos(angle))
     }
     a.needsUpdate=true
   }
 }
 if(scene===sky)trip.tether(now,links)
 if(held.left&&held.right&&(held.left.paired||palms[0].distanceTo(palms[1])<.249)){
   held.left.paired=held.right.paired=true
   if(balls[0].visible&&balls[1].visible){
     if(!held.left.rubbed){play('scoop',null,.71);held.left.rubbed=held.right.rubbed=true}
     balls[0].visible=false;gather[0].points.visible=false
     balls[1].position.lerp(balls[0].position,.5)
     const mid=palms[0].clone().lerp(palms[1],.5)
     if(mid.distanceTo(balls[1].position)<.064)balls[1].position.copy(mid.add(V(0,0,-.079).applyQuaternion(view.quaternion)))
     balls[1].scale.setScalar(.059)
   }
 }
}
function guide(){
 const hold=vr?'握拳或捏合，松开':'轻点',tip=vr?'按住扳机或握拳':'长按画面或按住 B'
 let text=''
 if(phase==='pet'&&age>2.05)text=vr?sim?'对准小鹿，按住向上拖动':'看向小鹿，拇指和食指捏合，向上轻提':'按住小鹿，轻轻向上提'
 if(phase==='lift')text=vr&&!sim?'捏住，向上抬起一掌':'向上提，或继续按住'
 if(phase==='hug'&&age>.79&&holdSide)text='松开手，让它带路'
 if(phase==='run'&&age>1.17&&age<3.74)text='跟着小鹿走'
 if(phase==='run'&&age>4.64||phase==='tree'&&tree.count()===0&&age<5.1)text=groundHint
 if(phase==='tree'&&tree.count()===0&&age>=5.1)text=vr?'握拳捧雪，朝金光挥手再张开':'按住捧雪，朝金光松手投出'
 if(phase==='tree'&&tree.count()>0&&now-lastStrike>4.7)text='继续向松枝投雪，听完这句旋律'
 if(phase==='blow'&&age>1.29)text=wind>.04?'呼——':mic.enabled()&&age<7?'试着，吹一口气。':age<3.95?'试着，吹一口气。':tip+'  ·  代替吹气'
 if(phase==='gift')text='小鹿替你找到了一件礼物'
 if(phase==='gift'&&age>2.62)text=vr?'对准丝带，捏合松开':'点开礼物盒'
 if(phase==='letter'&&age>2.44)text=vr?'握住信，再松开':'轻点，收下这封信'
 if(phase==='gloves'&&age>2.84)text=vr?'握拳再松开，登上雪橇':'轻点，登上雪橇'
 if(phase==='ride'&&rideTime>21.45&&rideTime<24.4&&sent===0)text='山那边的孩子，从未见过雪。'
 if(giving()&&phase!=='snow'&&(phase==='wish'||rideTime>24.4)){
    if(wings.some(s=>held[s]?.wishing))text=vr?'朝窗外，张开手掌':'朝窗外松开手'
    else if(!sent)text=vr?'握拳，再向窗外张开手，撒下初雪':'按住捧雪，向窗外划出，松开手'
    else if(phase==='wish'||sent<3&&now-lastSend>2.8)text=sent===2?'再撒一捧雪，点亮那扇窗':'向两边的窗子，继续撒雪'
    else if(rideTime>35.4&&rideTime<38.27&&now-lastSend>1.41)text='窗边有孩子在等。'
 }
 if(phase==='snow'){
    if(handover>=0){if(handover>1.742&&handover<5.57)text='「它也和我一样，第一次看雪吗？」'}
    else if(keeper)text=vr?'朝孩子伸手，再松开':'拖到孩子窗前，松开手'
    else if(available())text=vr?sim?'对准小雪人，按住扳机':'捏住车边的小雪人':'按住小雪人，送给窗边的孩子'
    else if(age>.993&&age<3.863)text='「快看，真的下雪了！」'
 }
 const upper=scene===sky&&phase!=='end'
 $('note').classList.toggle('window',upper)
 if(phase==='end'&&vr)text='平安夜，山那边下雪了。　·　握住再松开，重玩'
 if(now<messageEnd)text=quick
 xr.label(text,upper)
 if(!vr&&lastText!==text){$('note').textContent=text;lastText=text}
}
function frame(stamp,fr){
 if($('info').open||document.hidden&&!vr)return
 dt=prev<0?0:min(.095,max(0,(stamp-prev)*.001));prev=stamp;now+=dt;age=now-enter
 if(vr&&fr)xr.read(fr,dt)
 if(playing){mic.step(dt);shots();progress()}
 camera()
 if(scene===garden)field();else flight()
 gloves();miniFrame();effect.step(dt);guide()
 wash.material.color.setHex(phase==="snow"||phase==="end"?0x081429:0xf6f8fc);wash.visible=worldFade>.001;wash.material.opacity=worldFade
 if(wash.visible){wash.position.copy(local(0,0,-.083));wash.quaternion.copy(view.quaternion)}
 renderer.render(scene,cam)
 $('loading').hidden=true
}
reset(false);renderer.setAnimationLoop(frame)
if(__TEST__)window.qa={renderer,cam,view,tree,deer,scene:garden,audio,begin,end,mini:()=>trip?.mini,project(p){p=p.clone().project(cam);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]},state:()=>({phase,count:tree.count(),age,now,rideTime,snowfall,vr,handPhase,wind,lift,followZ,sent,keeper,handover,answered,ready:available(),awake:light,trip:trip?.status?.(),hint:lastText,held:Object.keys(held),calls:renderer.info.render.calls,tri:renderer.info.render.triangles,gl:renderer.getContext().getError()})}

