import * as T from 'three'
import {gesture} from './hands.mjs'
import {V,add,paint} from './kit.mjs'
export function controls({view,rig,renderer,shared,begin,end,cancel,start,quit,fail,time,sim,pinchOnly=()=>false}){
 let session,busy=false,center=false,locked=false,prev='',tracked=new Map(),gamepads=new Map(),last=0
 const aim=new T.Mesh(new T.RingGeometry(.01,.016,24),new T.MeshBasicMaterial({color:0xffd983,transparent:true,depthTest:false,opacity:.78,side:T.DoubleSide}))
 let dots=[aim,aim.clone()];for(let a of dots){a.visible=false;shared.add(a);a.renderOrder=120}
 let hint=add(shared,new T.Mesh(new T.PlaneGeometry(1.62,.148),new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,fog:false})))
 hint.renderOrder=125;hint.visible=false
 function label(str,high=false){
   hint.visible=!!session&&!!str;if(!hint.visible)return
   hint.position.set(0,high?.626:-.61,-1.63).applyQuaternion(view.quaternion).add(view.position);hint.quaternion.copy(view.quaternion)
   if(prev===str)return;prev=str
   hint.material.map?.dispose()
   hint.material.map=paint(1600,144,(c,w,h)=>{
     c.fillStyle='rgba(8,20,42,.61)';c.beginPath();c.roundRect(0,10,w,h-20,56);c.fill()
     c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff4dc';c.font='500 53px "PingFang SC",sans-serif';c.fillText(str,w/2,75,w-58)
   });hint.material.needsUpdate=true
 }
 function pose(p){return V(p.x,p.y,p.z).applyMatrix4(rig.matrixWorld)}
 function frameData(f,src){
   const ref=renderer.xr.getReferenceSpace();if(!ref||!f)return null
   const ray=src.targetRaySpace&&f.getPose(src.targetRaySpace,ref)
   const grip=src.gripSpace&&f.getPose(src.gripSpace,ref)
   if(!ray&&!grip)return null
   const base=(ray||grip).transform,origin=pose(base.position)
   const dir=V(0,0,-1).applyQuaternion(new T.Quaternion().copy(base.orientation)).transformDirection(rig.matrixWorld)
   const side=src.handedness==='left'?'left':'right'
   const palm=grip?pose(grip.transform.position):origin.clone().addScaledVector(dir,.36)
   if(!grip&&palm.distanceTo(view.position)<.5)palm.y-=.14
   let quat=view.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.28,side==='left'?-.21:.21,0)))
   return {side,origin,dir,palm,quat,curl:0,src}
 }
 function event(e){
   let src=e.inputSource
   if(tracked.get(src)?.joints||src.hand&&e.frame?.getJointPose&&tracked.has(src))return
   let data=frameData(e.frame,src)||tracked.get(src)
   if(!data)return
   let s=gamepads.get(src)||{down:false,at:-100}
   gamepads.set(src,s)
   if(e.type==='selectstart'){
    if(!s.down){begin(data);s.down=true}
   }else if(s.down){end(data);s.down=false;s.at=time()}
   else if(e.type==='select'&&time()-s.at>.14){begin(data);end(data);s.at=time()}
 }
 function read(f,dt){
   const ref=renderer.xr.getReferenceSpace(),vp=ref&&f.getViewerPose(ref)
   if(!vp){for(let d of tracked.values())cancel(d.side);tracked.clear();gamepads.clear();return}
   if(!center){
     const d=V(0,0,-1).applyQuaternion(new T.Quaternion().copy(vp.transform.orientation)),v=vp.transform.position
     rig.rotation.y=Math.atan2(d.x,-d.z)
     rig.position.copy(V(0,1.55,0)).sub(V(v.x,v.y,v.z).applyQuaternion(rig.quaternion))
     rig.updateMatrixWorld(true);center=true
   }
   view.position.copy(pose(vp.transform.position));view.quaternion.copy(vp.transform.orientation).premultiply(rig.quaternion);view.updateMatrixWorld(true)
   for(let d of dots)d.visible=false
   let i=0
   for(let src of f.session.inputSources){
    let data=frameData(f,src),past=tracked.get(src)
    if(!data&&src.hand)data={side:src.handedness,src,origin:view.position.clone(),dir:V(0,0,-1).applyQuaternion(view.quaternion),palm:V()}
    if(!data)continue
    if(src.hand&&f.getJointPose){
      let joints={}
      for(let [name,space] of src.hand){
        let jp=f.getJointPose(space,ref);if(!jp)continue
        let next=pose(jp.transform.position)
        joints[name]=past?.joints?.[name]?past.joints[name].clone().lerp(next,1-Math.exp(-dt/.032)):next
      }
      let g=gesture(joints,data.side)
      if(!g){if(past?.joints)continue}
      else{
       Object.assign(data,g,{joints})
       let v=past?.joints?g.palm.clone().sub(past.palm).divideScalar(Math.max(.007,dt)):V()
       data.speed=(past?.speed||V()).clone().lerp(v,.47)
       const a=joints['thumb-tip'],b=joints['index-finger-tip']
       if(a&&b)data.tip=a.clone().lerp(b,.5)
       if(pinchOnly()){
        if(!data.tip){if(past?.down){cancel(data.side)}data.down=false}
        else data.down=past?.down?g.pinch>.37:g.pinch>.74
       }else data.down=past?.down?g.curl>.35||g.pinch>.41:g.curl>.69||g.pinch>.77
       if(data.down&&!past?.down)begin(data)
       if(!data.down&&past?.down)end(data)
      }
    }
    if(!data.joints){
     data.down=!!gamepads.get(src)?.down
     if(past&&!past.joints)data.speed=(past.speed||V()).clone().lerp(data.palm.clone().sub(past.palm).divideScalar(Math.max(.01,dt)),.42)
    }
    data.seen=time();tracked.set(src,data)
    if(i<2){let dot=dots[i++];dot.visible=sim||data.down&&!data.joints;dot.position.copy(data.origin).addScaledVector(data.dir,1.54);dot.quaternion.copy(view.quaternion)}
   }
   for(let [s,d] of tracked)if(time()-d.seen>.13){cancel(d.side);tracked.delete(s);gamepads.delete(s)}
 }
 function stop(){
  if(!session)return
  session=null;tracked.clear();gamepads.clear();center=false;prev='';hint.visible=false;for(let d of dots)d.visible=false
  rig.position.setScalar(0);rig.quaternion.identity();rig.updateMatrixWorld(true);quit()
 }
 async function enter(){
   if(busy||session)return
   if(!navigator.xr?.requestSession||!isSecureContext){fail();return}
   busy=true
   try{
    let req=navigator.xr.requestSession('immersive-vr',{optionalFeatures:['hand-tracking','local-floor']})
    start('audio')
    session=await req
    await renderer.xr.setSession(session)
    session.addEventListener('end',stop,{once:true})
    for(let k of ['selectstart','select','selectend'])session.addEventListener(k,event)
    start('xr')
   }catch(e){if(session)try{await session.end()}catch{}stop();fail(e)}
   finally{busy=false}
 }
 function vibrate(side,strength=.16,duration=22){
   let source=[...tracked.keys()].find(s=>s.handedness===side)
   const motor=source?.gamepad?.hapticActuators?.[0]
   if(motor?.pulse)try{motor.pulse(strength,duration)?.catch?.(()=>{})}catch{}
 }
 return {read,label,enter,vibrate,input:side=>[...tracked.values()].find(x=>x.side===side),exit:()=>session?.end()}
}
