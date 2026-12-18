import * as T from 'three'
import {fir} from './fir.mjs'
import {companion,parcel} from './companion.mjs'
import {voyage,flight} from './voyage.mjs'
import {winter} from './world.mjs'
import {sculpt} from './models.mjs'
import {createHand,fingerLayout} from './hands.mjs'
import {skyPaint} from './impasto.mjs'
import fs from 'node:fs'
import {horizonGodot} from './horizon.mjs'
fs.writeFileSync('../snowxr/play/fx/horizon.gdshader',horizonGodot)
import {godotFir,godotShed} from './fir-brush.mjs'
fs.writeFileSync('../snowxr/play/fx/green.gdshader',godotFir)
fs.writeFileSync('../snowxr/play/fx/shed.gdshader',godotShed)
const file='../snowxr/runtime/raw/',play='../snowxr/play/model/'
const json=(name,v)=>fs.writeFileSync(play+name+'.json',JSON.stringify(v,(k,n)=>typeof n==='number'?+(n.toFixed(5)):n))
const V=(...a)=>new T.Vector3(...a),c=new T.Color(),point=V(),normal=V()
const index=[]
function bake(name,obj,opt={}){
 const g=obj.geometry||obj,a=g.attributes,sz=a.position.count
 const addr=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:sz},(_,i)=>i)
 const buff=Buffer.alloc(8+36*sz+4*addr.length)
 buff.writeUInt32LE(sz);buff.writeUInt32LE(addr.length,4)
 if(!a.normal&&!a.tint)g.computeVertexNormals()
 const rgb=(i,n)=>buff.writeUInt8(Math.min(255,Math.max(0,Math.round(n*255))),i)
 for(let i=0;i<sz;i++){
  let off=8+i*36
  point.fromBufferAttribute(a.position,i).multiplyScalar(opt.scale??1)
  if(opt.matrix)point.applyMatrix4(opt.matrix)
  normal.set(0,1,0)
  if(a.normal){normal.fromBufferAttribute(a.normal,i);if(opt.matrix)normal.transformDirection(opt.matrix)}
  for(let k=0;k<3;k++){
   buff.writeFloatLE(point.getComponent(k),off+4*k)
   buff.writeInt8(Math.min(127,Math.max(-127,Math.round(127*normal.getComponent(k)))),off+12+k)
  }
  if(a.tint)c.fromBufferAttribute(a.tint,i)
  else{
    c.setHex(0xffffff);if(a.color)c.fromBufferAttribute(a.color,i)
    if(obj.material?.color)c.multiply(obj.material.color)
    c.convertLinearToSRGB()
  }
  if(a.finger)c.setRGB(a.finger.getY(i)*64,.5+.5*a.finger.getZ(i),1.)
  rgb(off+16,c.r);rgb(off+17,c.g);rgb(off+18,c.b);rgb(off+19,1)
  let tint=a.tint?.getW(i)??0,q=0,u=0,v=0
  if(a.mode){q=a.mode.getZ(i);u=a.uv.getX(i)*a.mode.getX(i);v=a.uv.getY(i)*a.mode.getY(i)}
  if(a.finger)q=a.finger.getX(i)
  if(a.stitch){tint=a.stitch.getX(i);u=a.stitch.getY(i);v=a.stitch.getZ(i)}
  if(a.uv&&!a.mode&&!a.stitch){u=a.uv.getX(i);v=a.uv.getY(i)}
  if(a.parcel){u=a.parcel.getX(i);v=a.parcel.getZ(i);tint=a.parcel.getY(i);q=a.parcel.getW(i)}
  buff.writeFloatLE(u,off+20);buff.writeFloatLE(v,off+24);buff.writeFloatLE(tint,off+28);buff.writeFloatLE(q,off+32)
 }
 for(let j=0;j<addr.length;j++)buff.writeUInt32LE(addr[j],8+36*sz+4*j)
 fs.writeFileSync(file+name+'.dat',buff);index.push(name)
}
const round=a=>a.map(x=>Math.round(x*1e5)/1e5)
const transform=obj=>round([...obj.position.toArray(),...obj.quaternion.toArray(),...obj.scale.toArray()])
const meshInfo=obj=>[obj.type,obj.name,obj.children.length,obj.geometry?.attributes?.position?.count??0,obj.geometry&&Object.keys(obj.geometry.attributes).join('/')]
const park=new T.Scene(),land=new T.Group()
park.add(land);winter(park,land)
console.log('winter',land.children.map(meshInfo))
let pines=[],cottages=[]
land.children.forEach((o,i)=>{
 if(o.isMesh){let n='wood_'+i;bake(n,o);pines.push(n)}
 if(o.isGroup)o.children.filter(m=>m.isMesh).forEach((m,j)=>{bake('cabin_'+j,m);cottages.push('cabin_'+j)})
})
const entry=land.getObjectByName('warmth');json('cabinglow',Array.from(entry.geometry.attributes.position.array))
const spruce=fir(park)
console.log('fir',spruce.root.children.map(meshInfo))
const names=['bough','twig','trim','bulb','light','spark','star','beam','shimmer','crust']
spruce.root.children.forEach((o,i)=>{
 if(o.isMesh)bake(names[i],o)
 if(o.isPoints&&i===3)json('fairy',Array.from(o.geometry.attributes.position.array))
})
const gift=parcel(park)
gift.root.updateWorldMatrix(true,true)
let boxes=[]
gift.root.traverse(obj=>{
 if(!obj.isMesh)return
 const cap=obj.parent===gift.lid
 const tr=transform(obj)
 bake('box_'+boxes.length,obj)
 boxes.push([cap,tr])
})
const gloves=createHand(park,'left')
const gloveG=gloves.root.children[1].geometry
gloveG.setAttribute('finger',fingerLayout(gloveG))
for(let i=0;i<=10;i++){
 gloves.update({pos:V(),quat:new T.Quaternion(),curl:i/10,phase:2,opacity:1})
 bake('glove_'+i,gloves.root.children[1],{scale:.001})
}
for(let i=1;i<=4;i++){
 gloves.update({pos:V(),quat:new T.Quaternion(),curl:.14,pinch:i/4,phase:2})
 bake('glove_pinch_'+i,gloves.root.children[1],{scale:.001})
 gloves.update({pos:V(),quat:new T.Quaternion(),curl:.14,cup:i/4,phase:2})
 bake('glove_cup_'+i,gloves.root.children[1],{scale:.001})
}
const buddy=companion(park),bones=[],poses={},links=[],tags=[]
function walk(o,parent=-1){
 const id=bones.length
 bones.push(o);links.push([o.name,parent,''])
 for(let m of o.children){
  if(m.isMesh){
   if(m.name.startsWith('Stag')||(!m.name&&m.geometry.attributes.position.count>170&&m.geometry.attributes.color)){
     links[id][2]='deer_'+id;bake('deer_'+id,m)
   }
  }else if(m.isGroup)walk(m,id)
 }
}
walk(buddy.root)
console.log('deer',links.map(x=>x[0]+':'+x[2]).join(' '))
function snapshot(mode,duration,count,data){
 let frames=[]
 for(let i=0;i<count;i++){
   let a=i/count
   buddy.pose({pos:V(),size:1,t:a*duration,phase:a*Math.PI*2,...data(a)})
   const f=bones.map(o=>transform(o))
   frames.push(f)
 }
 poses[mode]=frames
}
snapshot('lull',3,25,a=>({rest:.733,look:.84,bow:.075+.062*Math.sin(a*6.28),sniff:a*3}))
snapshot('held',2,24,a=>({rest:.14,look:.31,bow:.041+.033*Math.cos(a*6.28),held:1}))
snapshot('idle',3,25,a=>({rest:0,look:.142*Math.sin(a*6.28),bow:.067+.04*Math.cos(a*6.28)}))
snapshot('gallop',.55,34,a=>({run:1,bow:.035}))
snapshot('guide',.75,36,a=>({run:1,bow:.01,growth:1,ground:false}))
snapshot('still',2.65,28,a=>({run:.009,bow:.07,growth:1,ground:false,look:.13+.13*Math.sin(a*6.28)}))
json('deer',{links,poses})
for(let key of ['basket','powder','porch','room','ledge','kid','wave','friend','crystal'])bake(key,sculpt(key))

const plane=new T.Scene(),ride=voyage(plane)
console.log('voyage',plane.children.map(meshInfo))
const road=plane.children.find(c=>c.isGroup&&c.children.length>=30)
const cabin=plane.children.find(c=>c.isGroup&&c.children.find(e=>e.name==='basket'))
const range=plane.children.find(c=>c.isGroup&&c.children.length===1&&c.children[0].geometry?.attributes?.tint)
if(!cabin||!road||!range)throw new Error('Missing ride object')
bake('peaks',range.children[0])
let parts=[],windows=[]
for(let [i,o] of road.children.entries()){
 if(i<30){
  let a=[]
  o.children.forEach((m,j)=>{let n='ride_'+i+'_'+j; bake(n,m);a.push(n)})
  parts.push(a)
 }else if(o.children[0]?.name==='porch')windows.push(transform(o))
}
cabin.children.slice(0,2).forEach((m,i)=>bake('sled_'+i,m))
let guided=[]
for(let calm of [false,true]){
 let ff=[]
 for(let i=0;i<=48*24;i++){
   ride.step(i/24,1/24,0,calm,[],i/24)
   ff.push([...round(road.position.toArray()),...transform(cabin),...transform(ride.harness)])
 }
 guided.push(ff)
}
json('world',{pines,cottages,boxes,parts,windows,guided})
fs.writeFileSync(file+'assets.json',JSON.stringify(index))
fs.writeFileSync(file+'night.glsl',skyPaint)
fs.writeFileSync(file+'flight.glsl',plane.children.find(c=>c.isMesh&&c.geometry.type==='SphereGeometry').material.fragmentShader)
console.log('Native mesh library:',index.length,'meshes,',windows.length,'porches')

