import * as T from 'three'
import {V,batch,TAU,smooth,rng,sparkles,halo} from './kit.mjs'
const {sin,cos,pow,PI,hypot,abs}=Math
export function treeline(parent){
 let b=batch(),rand=rng(62566),C=h=>new T.Color(h),stars=[]
 function pine(x,y,z,h,rx,near,snow){
   const colour=C(rand()>.5?0x152646:0x0f263f),bright=C(0x506587),rings=near?10:7
   let tip=rand()*.19-.095
   if(near)b.tube(V(x,y-.24,z),V(x+tip,y+h*.8,z),h*.013,.009,0x0c1932,6)
   for(let j=0;j<rings;j++){
    let a0=rand()*TAU,v=j/rings,wide=h*rx*pow(1-v,.72),sy=y+h*(.12+.858*v),n=near?20:10
    let head=b.dot(x+tip*v,sy+h*(.19-.05*v),z,colour.clone().lerp(bright,.14+.29*v))
    let first,last,top
    for(let k=0;k<n;k++){
     let a=a0+k*TAU/n,cloth=k%2?1:.663,l=wide*cloth*(.836+.288*rand())
     let px=x+tip*v+sin(a)*l,py=sy+(.32+rand()*.2)*(1-cloth)*wide-wide*(.07+rand()*.31),pz=z+cos(a)*l
     let shade=colour.clone().multiplyScalar(.66+rand()*.73+.23*sin(a-.23))
     if(j>5)shade.lerp(C(0x436286),.12)
     let idx=b.dot(px,py,pz,shade)
     if(last!==undefined)b.tri(head,idx,last)
     if(k===0)first=idx
     if(near&&k%2&&snow){
      let tip2=V(x+tip*v,sy+h*.074,z)
      let c=bright.clone().multiplyScalar((.42+.49*rand())*(.75+.31*sin(a+.29)))
      let q=b.dot(tip2.x+.21*sin(a)*wide,tip2.y,tip2.z+.21*cos(a)*wide,c.clone().multiplyScalar(.62))
      let r=b.dot(px-.074*wide*cos(a),py+.02*wide,pz+.074*wide*sin(a),c)
      let m=b.dot(px+.107*wide*cos(a),py+.059*wide,pz-.107*wide*sin(a),c)
      b.tri(q,r,m)
     }
     last=idx
    }
    b.tri(head,first,last)
   }
 }
 for(let j=0;j<176;j++){
   let angle=j*TAU/176+.06*rand(),d=16.34+rand()*21.91,x=sin(angle)*d,z=-cos(angle)*d,h=2.52+rand()*6.13
   if(z<0&&abs(x/-z-.243)<.167)h*=.46
   if(z<0&&abs(x/-z+.31)<.34)h*=.64
   pine(x,-.12,z,h,.136+rand()*.096,d<23,rand()>.32)
 }
 for(let [x,z,h] of [[-9.5,-9.71,6.42],[-8.27,-11.9,5.66],[-6.52,-14.27,4.87],[-2.46,-19.78,7.36],[4.821,-20.316,4.448],[8.3,-9.71,7.55],[8.42,-14.48,4.88],[9.62,-13.71,7.99],[4.1,-16.11,3.37],[-3.96,3.97,5.87],[5.7,1.75,6.66],[-8,-3,4.26]])pine(x,-.11,z,h,.207,true,true)
 const mesh=b.mesh(parent,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 return mesh
}
