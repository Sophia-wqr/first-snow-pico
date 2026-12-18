// Extract the original rig for editing. No browser or renderer required.
import {stag} from './stag.mjs'
import fs from 'node:fs'
const {root,animate}=stag()
animate({time:.55,look:.26,ear:.52})
let bones=[],k=0
function bone(o,path='Stag'){
 let part={name:o.name,path,t:o.position.toArray(),q:o.quaternion.toArray(),s:o.scale.toArray(),geos:[]}
 bones.push(part)
 let x=0
 for(let f of o.children){
  if(!f.isMesh){bone(f,path+'/'+(x++));continue}
  part.geos.push({color:f.material.color.getHex().toString(16).padStart(6,'0'),pts:[...f.geometry.attributes.position.array]})
 }
}
bone(root)
fs.mkdirSync("art",{recursive:true})
fs.writeFileSync('art/rig.json',JSON.stringify(bones,(_,n)=>typeof n==='number'?Math.round(n*1e6)/1e6:n))
console.log(bones.length,bones.map(f=>f.name+':'+f.geos.length).join(' '))
