import * as T from 'three'
import {V,smooth,solid,sprite,halo,orb} from './kit.mjs'
import {decor} from './models.mjs'
const {PI,sin,max}=Math
const curve=(lo,hi,v)=>smooth((v-lo)/(hi-lo))
const from=V(.379,.967,-1.451)
const top=V(-.05,.384,-.014)
export function keepsake(scene,cab,target){
 const mini=decor(scene,'friend')
 const pile=solid(cab,orb,new T.MeshStandardMaterial({color:0xf6faff,roughness:1}),from.x,from.y-.048,from.z)
 const gleam=sprite(scene,halo,0xffbe54,.81)
 gleam.material.blending=T.AdditiveBlending
 const saved=new T.Object3D(),carry=new T.Object3D()
 let returned=-10,at=-1
 const take=()=>{saved.position.copy(mini.position);saved.quaternion.copy(mini.quaternion);saved.scale.copy(mini.scale)}
 function reset(){at=-1;returned=-10;mini.visible=gleam.visible=pile.visible=false}
 function source(){return cab.localToWorld(from.clone().add(V(0,.17,0)))}
 function window(){return target.localToWorld(V(0,.211,0))}
 function place(t,k){
  mini.position.copy(saved.position).lerp(carry.position,k)
  mini.quaternion.copy(saved.quaternion).slerp(carry.quaternion,k)
  mini.scale.copy(saved.scale).lerp(carry.scale,k)
 }
 function frame(t,age,parcel,hand,time,tip,burst){
   at=parcel
   const grow=curve(3.385,4.237,age)
   pile.visible=!!(grow>.01&&!hand&&at<0)
   mini.visible=grow>.001;gleam.visible=false
   if(!mini.visible)return
   if(at>=0){
     const u=curve(0,1.44,at),arc=sin(PI*u)
     target.getWorldPosition(carry.position);target.getWorldQuaternion(carry.quaternion);target.getWorldScale(carry.scale)
     place(t,u)
     mini.position.y+=.328*arc
     mini.rotateZ(.176*arc)
     if(at>=1.44){
       const bounce=sin(PI*curve(1.44,1.86,at))
       mini.scale.multiply(V(1+.086*bounce,1-.113*bounce,1+.086*bounce))
     }else if(at>.08)burst(mini.position.clone().add(V(0,.102,0)))
     if(at<2.086){
       gleam.visible=true
       gleam.position.copy(mini.localToWorld(V(0,.187,-.103)))
       gleam.material.opacity=.291+.246*sin(at*PI/2.086)
     }
   }else if(hand){
     carry.quaternion.setFromEuler(new T.Euler(0,-.16,.079*sin(4.6*time)))
     carry.scale.setScalar(.431)
     carry.position.copy(tip).sub(top.clone().multiplyScalar(.431).applyQuaternion(carry.quaternion))
     place(t,curve(0,.37,time))
   }else{
     carry.position.copy(cab.localToWorld(from.clone()))
     carry.quaternion.setFromEuler(new T.Euler(-.092,-.298,.043*sin(t*2.6),'YXZ'))
     carry.scale.setScalar(.905*max(.001,grow*(1+.167*sin(PI*grow))))
     place(t,curve(0,.376,t-returned))
     gleam.visible=true
     gleam.position.copy(source()).add(V(0,.051,-.13))
     gleam.material.opacity=(.498+.174*sin(t*3.13))*grow
     pile.scale.set(.154,.049,.145).multiplyScalar(grow)
   }
 }
 reset()
 return {mini,target,reset,take,frame,source,window,abort(t){take();returned=t},elapsed:()=>at}
}
