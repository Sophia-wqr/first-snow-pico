import * as T from 'three'
import dict from './art/baked.json'
import {V,solid,halo,group,sprite,smooth} from './kit.mjs'
const {sin,cos,PI,min,max,abs}=Math
const clamp=x=>min(1,max(0,x))
const cache=new Map(),library=new Map()
const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0))
// One immutable, indexed Blender mesh per animated part. Packed locally at 1/4096 metre precision.
export function sculpt(name){
 if(cache.has(name))return cache.get(name)
 if(!dict[name])throw Error('Missing mesh '+name)
 let [points,faces]=dict[name].map(bytes),v=new DataView(points.buffer),count=points.length/12
 let p=new Float32Array(count*3),n=new Float32Array(count*3),col=new Float32Array(count*3),c=new T.Color()
 for(let i=0;i<count;i++){
   let j=i*12
   for(let k=0;k<3;k++){p[i*3+k]=v.getInt16(j+2*k,true)/4096;n[i*3+k]=v.getInt8(j+6+k)/125}
   c.setRGB(points[j+9]/255,points[j+10]/255,points[j+11]/255,T.SRGBColorSpace)
   c.toArray(col,i*3)
 }
 let geo=new T.BufferGeometry()
 geo.name=name;geo.setIndex(new T.BufferAttribute(new Uint16Array(faces.buffer),1))
 for(let [key,data] of [['position',p],['normal',n],['color',col]])geo.setAttribute(key,new T.BufferAttribute(data,3))
 geo.computeBoundingSphere();cache.set(name,geo);return geo
}
export function decor(parent,name,x=0,y=0,z=0){
 if(!library.has(name))library.set(name,name==='room'?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}):new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74,metalness:.021}))
 const ob=solid(parent,sculpt(name),library.get(name),x,y,z)
 ob.name=name
 return ob
}
export function bindFawn(root,crowns,feet){
 const fur=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:0,side:T.DoubleSide})
 const eyes=new T.MeshStandardMaterial({vertexColors:true,roughness:.2,side:T.DoubleSide})
 const horns=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.26,emissive:0xca7418,emissiveIntensity:.53,side:T.DoubleSide})
 const bronze=new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.29,emissive:0xe39227,emissiveIntensity:.17,side:T.DoubleSide})
 function rec(bone,key){
  let i=0
  for(let m of [...bone.children]){
    if(!m.isMesh){
     if(m.name==='Crown')crowns.push(m)
     if(['Shoulder','Haunch','Metacarpal','Metatarsal','Hoof'].includes(m.name))feet.push(m)
     if(m.name==='Bell')m.position.set(0,.37,.251)
     rec(m,key+'/'+(i++))
    }else{
     bone.remove(m);m.material.dispose();m.geometry.dispose()
    }
  }
  if(dict[key]){const m=solid(bone,sculpt(key),bone.name==='Crown'?horns:bone.name==='Eye'?eyes:bone.name==='Bell'?bronze:fur);m.name=key}
 }
 rec(root,'Stag')
}
export function baskets(cab){
 let bins=[]
 for(let s of [-1,1]){
  let basket=decor(cab,'basket',s*.517,.614,-1.078),snow=decor(basket,'powder')
  basket.rotation.y=s*.16;basket.rotation.x=.072
  let pop=sprite(basket,halo,0xcdeaff,.19,0,.346,.04)
  bins.push({basket,snow,pop})
 }
 return (t,active,held=[])=>bins.forEach(({basket,snow,pop},i)=>{
  let amount=held[i]||0
  snow.scale.y=1-.31*amount
  pop.visible=active;pop.material.opacity=.5+.23*sin(t*3+i);pop.scale.setScalar(.16+.26*amount)
 })
}
export function valleyWindows(parent,positions){
 // All buildings share the child's geometry. The right shoulder has its own pivot.
 const array=positions.map(([x,y,d,angle,scale],i)=>{
  const house=group(parent,x,y,-d);house.rotation.y=angle;house.scale.setScalar(scale)
  const trim=decor(house,'porch'),room=decor(house,'room'),ledge=decor(house,'ledge',0,.47,.277)
  const kid=decor(house,'kid',.017,.38,.075),arm=decor(kid,'wave',.178,.374,.145)
  for(let obj of [room,trim,kid,arm])obj.material=obj.material.clone()
  const gl=sprite(house,halo,0xffb753,3.58,0,1.4,.21);gl.renderOrder=2
  gl.material.blending=T.AdditiveBlending
  const friend=group(house,.573,.479,.319),crystal=decor(house,'crystal')
  const shimmer=sprite(crystal,halo,0xffda8c,.64,0,0,.015);shimmer.material.blending=T.AdditiveBlending
  return {house,d,kid,arm,trim,room,ledge,gl,friend,crystal,shimmer}
 })
 const move=(t,d,level,last,pan,banks,mini)=>{
  for(let [i,o] of array.entries()){
   let dist=o.d-d
   o.house.visible=dist>-13&&dist<37
   if(!o.house.visible)continue
   const final=i===array.length-1
   const delivered=max(i%2===0?banks.y:banks.x,smooth((level-.486)/.499))
   const got=smooth((delivered-(final?.053:0))/.389)
   o.gl.material.opacity=.312*got
   o.room.material.color.setRGB(.003+.97*got,.007+.97*got,.025+.97*got)
   for(let obj of [o.trim,o.kid,o.arm])obj.material.color.setRGB(.004+.996*got,.008+.992*got,.029+.971*got)
   o.ledge.visible=delivered>.01;o.ledge.scale.y=max(.01,smooth(delivered*1.38))
   o.kid.position.y=.268+.113*got+.024*sin(t*2.62+i)
   o.kid.rotation.y=.08*sin(t*1.21+i)+.1*pan
   o.kid.rotation.x=-.061-.042*cos(t*1.96)
   o.arm.rotation.z=-1.607+(1.51+.43*sin(t*6.06))*(.03+got*.97)
   o.arm.rotation.x=.18+.22*sin(t*4.13+i)*got
   o.arm.rotation.y=-.11+got*.21*cos(t*3.58)
   const catchAt=final?last:-1
   const cl=smooth((catchAt-.12)/.81)*(1-smooth((catchAt-3.06)/.7))
   const received=final&&mini?mini.elapsed():-1
   const grow=smooth((received-.842)/.779)
   const look=smooth((received-.233)/1.24)*(1-smooth((received-2.89)/1.112))
   o.kid.rotation.y+=.497*look;o.kid.rotation.x-=.221*look
   o.arm.rotation.z+=(-.671-o.arm.rotation.z)*look
   o.kid.rotation.y-=.342*cl
   o.kid.rotation.x+=.218*cl*Math.cos(1.66*catchAt+1.1)
   o.kid.position.y+=.071*Math.sin(grow*Math.PI)
   o.arm.rotation.z+=(.283-o.arm.rotation.z)*cl
   o.arm.rotation.x+=(.022-o.arm.rotation.x)*cl
   const glitter=final&&catchAt>0.&&catchAt<3.65
   o.crystal.visible=glitter
   if(glitter){
     const offset=smooth((catchAt-.035)/1.696),hop=smooth((catchAt-2.514)/.792)
     let a=V(.208,.457,.221)
     o.arm.updateMatrix();o.kid.updateMatrix()
     a.applyMatrix4(o.arm.matrix).applyMatrix4(o.kid.matrix)
     a.lerp(V(-.21+.32*sin(catchAt*4.1),3.214,.79),1.-offset)
     if(mini)a.lerp(o.house.worldToLocal(mini.source()),hop)
     a.y+=.427*sin(PI*hop)
     o.crystal.position.copy(a);o.crystal.rotation.z=4.16*catchAt
     o.crystal.scale.setScalar((1.19+.43*sin(3.*catchAt))*(1-.638*hop))
     o.shimmer.material.opacity=.65+.23*sin(t*4.45)
   }
  }
 }
 move.destination=array[array.length-1].friend
 return move
}
