import * as T from 'three'
import {bindFawn} from './models.mjs'
import {V,PI,TAU,batch,add,group,sat,smooth,shadow,halo,sprite,glint,orb,paint,box,solid,star} from './kit.mjs'
import {stag} from './stag.mjs'
export function companion(scene){
 const {root,animate,nose,head,chest,eyes,neck,ears}=stag()
 const crowns=[],feet=[]
 bindFawn(root,crowns,feet)
 scene.add(root)
 const dark=shadow(scene,0,0,1,1,0x11203d),soft=shadow(scene,0,0,1,1,0x152546)
 const tucked=group(chest),curled=batch()
 for(let s of [-1,1]){
  curled.put(orb,s*.137,.817,.405,.113,.091,.291,0xf1f7ff)
  curled.put(orb,s*.122,.767,.171,.065,.061,.094,0x4a4457)
  curled.put(orb,s*.165,.846,-.5,.111,.137,.247,0xe3edf7)
 }
 curled.mesh(tucked)
 const snow=group(chest)
 for(let i=0;i<7;i++)solid(snow,orb,0xf9fcff,(i%2-.5)*.131,1.29+.05*Math.cos(i*3),-.63+.185*i).scale.set(.223,.14,.31)
 const steam=Array.from({length:9},()=>sprite(scene,halo,0xf1faff,.1))
 const pendant=sprite(neck,halo,0xffc152,.47,0,.31,.274)
 const headLight=sprite(head,glint,0xffda9a,.11,.18,.42,-.09)
 for(let a of eyes)a.position.x*=1.012
 function pose({pos,size=.48,yaw=0,rest=0,look=0,bow=.02,run=0,t=0,phase=0,ice=0,growth=0,sniff=-1,cover=false,held=0,eyelid=1,ground=true}){
  root.position.copy(pos);root.rotation.y=yaw;root.scale.setScalar(size)
  animate({time:t,phase,walk:run,look,bow,ear:.52+.25*Math.sin(t*2),breath:sniff>0&&sniff<1?1:0})
  chest.position.y-=rest*.978;neck.scale.setScalar(.89+growth*.11)
  head.scale.set(1.36-.36*growth,1.36-.36*growth,1.03-.03*growth)
  for(let e of eyes){e.scale.y*=1.35*eyelid;e.scale.x=1.23}
  for(let e of ears)e.scale.setScalar(1.15-.15*growth)
  for(let c of crowns){c.visible=growth>.01;c.scale.setScalar(Math.max(.001,growth))}
  for(let m of feet){m.position.y*=1-rest*.79;m.scale.y=(m.name==='Hoof'?1:m.scale.y)*(1-rest*.79);m.visible=rest<.633}
  const tuck=smooth((rest-.401)/.249)
  tucked.visible=tuck>.001;tucked.scale.setScalar(Math.max(.001,tuck));tucked.position.y=1.087*(1-tuck);snow.visible=ice>.005;snow.scale.set(1,Math.max(.001,ice),1)
  snow.position.y=1.34*(1-ice)
  pendant.material.opacity=.40+.19*Math.sin(t*2)
  headLight.visible=growth>.7;headLight.material.opacity=.65+.32*Math.sin(t*3.4)
  for(let [i,s] of [dark,soft].entries()){
   s.visible=ground&&pos.y>-.3;s.rotation.order='YXZ';s.rotation.y=yaw
   s.position.set(pos.x-(i?.3:0)*size,.012+i*.001,pos.z+i*size*.27);s.scale.set(size*(i?3.04:1.94),size*(i?4.31:3.2),1)
   s.material.opacity=(i?.51:.79)*(1-held)
  }
  let p=nose.getWorldPosition(V())
  for(let [i,s] of steam.entries()){
    let u=sniff-i*.058;s.visible=u>0&&u<1.44
    if(!s.visible)continue
    s.material.opacity=.107*Math.sin(u/1.44*PI)
    s.position.copy(p).addScaledVector(V(-.237+.071*Math.sin(i*1.8+t*3.6),.207*u-.139+.025*Math.cos(i),.311),u*size)
    s.scale.setScalar(size*(.084+u*.592))
  }
 }
 return {root,head,pose,nose}
}
export function parcel(scene){
 const root=group(scene,.02,.018,-2.66),lid=group(root,0,.64,0),s=shadow(root,0,0,2.6,1.8)
 function boxes(parent,w,h,d,y){
   let b=batch()
   b.put(box,0,y,0,w,h,d,0xb1202a);b.put(box,0,y,0,w+.01,h+.009,.112,0xefbc64)
   b.put(box,0,y,0,.109,h+.012,d+.013,0xffd077)
   for(let k of [-1,1])b.put(box,0,y+k*(h*.5-.014),0,w+.007,.012,d+.004,0xe8b667)
   b.mesh(parent)
 }
 boxes(root,.89,.60,.72,.3);boxes(lid,.94,.14,.77,0)
 for(let sign of [-1,1]){
   let bow=solid(lid,new T.TorusGeometry(.13,.026,9,26),0xfac76f,.149*sign,.159,0)
   bow.rotation.z=sign*.29;bow.scale.set(1.26,.55,1)
 }
 solid(lid,orb,0xe99e44,0,.114,0).scale.setScalar(.075)
 let charm=solid(lid,star(.083),0xffcf62,.09,-.11,.412);charm.rotation.z=-.24
 const starry=sprite(root,halo,0xffbd42,1.54,0,.84,.14)
 root.rotation.y=-.25
 return {root,lid,starry}
}
export function envelope(scene){
 const tex=paint(1380,900,(c,w,h)=>{
  c.fillStyle='#fff9e8';c.fillRect(0,0,w,h)
  for(let i=0;i<16000;i++){c.fillStyle='rgba(139,103,59,.06)';c.fillRect(Math.random()*w,Math.random()*h,1,1)}
  c.strokeStyle='#c99f5e';c.lineWidth=3;c.strokeRect(31,31,w-62,h-62)
  c.strokeStyle='#dfc99c';c.lineWidth=1;c.strokeRect(45,45,w-90,h-90)
  c.fillStyle='#aa3732';c.font='italic 42px Georgia';c.fillText('24   XII',1070,156)
  c.fillStyle='#334451';c.font='58px "Kaiti SC","STKaiti","Songti SC",serif'
  c.fillText('亲爱的圣诞老人，',144,194)
  c.fillText('我们住在山那边，从没见过雪。',206,342)
  c.fillText('今年平安夜，能请您送来',206,457)
  c.fillText('一场雪吗？',206,565)
  c.font='47px "Kaiti SC","STKaiti","Songti SC",serif';c.fillText('山那边的孩子们',810,716)
  c.strokeStyle='#bb4336';c.lineWidth=5;c.beginPath()
  for(let j=0;j<6;j++){
    let x=200+j*72,y=762-(j%3)*23
    for(let [u,v] of [[0,0],[0,-63],[32,-96],[66,-63],[66,0],[0,0]])c.lineTo(x+u,y+v)
  }c.stroke()
 })
 let m=solid(scene,new T.PlaneGeometry(1.12,.73),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,fog:false}))
 return m
}
