// A handful of inhabited houses. Every window has recessed glass,
// two timber mullions, a sill, a soft pool of light and a small cap of snow.
import * as T from 'three'
import {V,PI,TAU,rng,smooth,batch,box,orb,gem,group,halo,sparkles} from './kit.mjs'
const {abs,sin,cos,max,min,pow}=Math
export function depth(x,z){
 const l=Math.hypot(x,z)
 const h=smooth((l-6.7)/18.4),edge=max(smooth((abs(x)-4.12)/6.2),smooth((-z-14.94)/6.64),smooth((z-4.71)/8.81))
 return h*(1.68+.892*sin(x*.37+z*.125)+.521*sin(z*.44)+.301*cos(z*.56-x*.435))*edge
}
export function cottages(parent){
 const walls=batch(), panes=batch(),dots=[],house=group(parent),R=rng(73218)
 const palette=[0x653748,0x384762,0x6b4951,0x653145,0x594356,0x40546f]
 const trim=0x432936,cover=0x94afda,cream=0xb9cff3,ink=0x28243b,gold=0xb87a44
 function gable(x,z,a,width,h,roof,length,id){
   const y=depth(x,z)-.17
   const turn=new T.Quaternion().setFromAxisAngle(V(0,1,0),a)
   function q(px,py,pz){return V(x+px*cos(a)+pz*sin(a),y+py,z+pz*cos(a)-px*sin(a))}
   function block(c,px,py,pz,w,d,l,r=0,o=walls,g=box){
     let k=turn
     if(r)k=turn.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),r))
     let v=q(px,py,pz);o.put(g,v.x,v.y,v.z,w,d,l,c,k)
   }
   const glint=(px,py,pz)=>dots.push(...q(px,py,pz).toArray())
   const pole=(p1,p2,c,t)=>walls.tube(q(...p1),q(...p2),t,t,c,5)
   const half=width*.5,L=length*.5,colour=palette[id%6]
   const slope=Math.atan2(roof,half),rim=half+.27
   block(colour,0,h*.5-.53,0,width,h+1.12,length)
   block(0x3b3449,0,.13,0,width+.06,.64,length+.06)
   block(0x837785,0,h-.32,0,width+.036,.073,length+.045)
   function pane(u,v,sz,side,mirror){
     const S=side===0?1:mirror,front=side===0
     const paneColor=[0xffd284,0xffc066,0xffad5b,0xf7bf7c][~~(R()*4)]
     const light=(c,along,dv,dn,w,h,t,b=walls)=>front?
       block(c,u+along,v+dv,L+dn,w,h,t,0,b):block(c,S*(half+dn),v+dv,u+along,t,h,w,0,b)
     light(ink,0,0,.026,sz*.913,sz*1.162,.117)
     light(gold,0,0,.089,sz*.809,sz*.975,.041)
     light(paneColor,0,0,.124,sz*.687,sz*.868,.053,panes)
     light(0x764334,0,0,.159,.034,sz*.927,.037)
     light(0x733734,0,.041,.16,sz*.803,.029,.024)
     light(0x7c493d,0,-sz*.534,.131,sz*1.077,.098,.241)
     light(cover,0,-sz*.49,.168,sz*1.113,.057,.19)
     if(front)glint(u,v,L+.182)
     else glint(S*(half+.185),v,u)
   }
   block(ink,0,.964,L+.055,.847,2.047,.139)
   block(0x753931,0,.939,L+.134,.711,1.873,.07)
   block(0xfabe68,0,1.545,L+.183,.423,.443,.035,0,panes)
   block(0x914436,0,1.545,L+.203,.035,.479,.015)
   block(0x894133,0,1.545,L+.201,.45,.032,.014)
   block(cover,0,.209,L+.247,1.13,.101,.37)
   glint(0,1.523,L+.215)
   for(const s of [-1,1]){
     const gcol=new T.Color(colour)
     const point=(px,py,pz)=>{let p=q(px,py,pz);return walls.dot(p.x,p.y,p.z,gcol)}
     const o=s*L
     const i=point(-half,h-.02,o),j=point(half,h-.02,o),k=point(0,h+roof-.014,o)
     walls.tri(i,s>0?j:k,s>0?k:j)
     block(trim,s*(half-.024),h*.5,L+.034,.135,h,.132)
     block(ink,s*(half+.024),h-.123,0,.21,.25,length+.43)
     let len=rim/Math.cos(slope), center=h+roof*.5-.134*Math.tan(slope)
     block(ink,s*rim*.5,center+.012,0,len+.13,.197,length+.69,-s*slope)
     block(s>0?cover:cream,s*rim*.5,center+.133,0,len+.153,.155,length+.741,-s*slope)
     block(0x68423f,s*rim*.5,center+.012,L+.351,len+.076,.141,.083,-s*slope)
     for(let c=0;c<8;c++){
        let v=(c+.28)/8
        let u=s*rim*v
        let q=h+roof*(1.-abs(u)/half)
        if(c%2===0)block(cover,u,q+.159,L+.347,.273+R()*.156,.093+R()*.054,.138,-s*slope,walls,gem)
        block(0xffc566,u,q-.049,L+.394,.035,.033,.031,0,panes,gem)
        if(c%3===0)glint(u,q-.026,L+.441)
     }
     pane(s*half*.631,h*.477,min(.902,width*.215),0,1)
     pane(s*L*.51,h*.478,min(.923,L*.47),1,1)
     pane(s*L*.51,h*.528,min(.811,L*.43),1,-1)
     if(h>3.11)pane(s*half*.659,h*.784,.608,0,1)
     block(cream,s*half*.835,.088,L+.212,.863+R()*.218,.51+R()*.253,.583,0,walls,gem)
   }
   pane(.0,h+.382,.635,0,1)
   let xf=half*.519,zt=-L*.398,ht=h+roof*.91
   block(0x623a44,xf,ht-.29,zt,.448,2.08,.491)
   block(ink,xf,ht+.716,zt,.617,.169,.687)
   block(cover,xf,ht+.82,zt,.648,.092,.71)
   if(id%2===0){
     let c=0
     for(const s of [-1,1]){
       let v=half*.33*s
       for(let j=0;j<5;j++,c++){
          let px=s*(half+.13+j*.429),pz=L+1.03+.127*sin(c)
          pole([px,-.241,pz],[px,.837,pz],trim,.069)
          block(cream,px,.854,pz,.105,.05,.106,0,walls,gem)
          if(j)for(let h of [.31,.61])pole([px,h,pz],[px-s*.429,h,L+1.03+.127*sin(c-1)],0x563749,.049)
       }
     }
   }
 }
 let arches=[
  [-6.223,-18.06,.48,3.57,3.06,1.88,3.19],[6.106,-17.865,-.417,4.09,2.86,2.28,3.44],
  [-10.07,-14.04,.56,3.14,2.67,1.86,3.46],[10.62,-15.56,-.51,3.46,3.07,1.89,3.52],
  [-3.69,-24.34,.356,3.39,2.871,1.68,3.87],[3.554,-24.18,-.25,3.74,3.3,1.86,3.43]]
 for(let j=0;j<11;j++){
   let a=(j+.26)/11*4.373+.935,r=15.95+R()*5.48
   arches.push([sin(a)*r,-cos(a)*r,-a,3.167+R()*.776,2.856+R()*.819,1.826+R()*.469,3.188+R()*.699])
 }
 arches.forEach((a,i)=>gable(...a,i))
 const wall=walls.mesh(house,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 const glass=panes.mesh(house,new T.MeshBasicMaterial({vertexColors:true,fog:false}))
 const gleam=sparkles(house,dots,0xff9f4f,1.73);gleam.name='warmth'
 return {house,wall,glass,gleam}
}
