import {firWebVert,firWebFrag,shedWebVert,shedWebFrag} from './fir-brush.mjs'
import {linen} from './impasto.mjs'
import * as T from 'three'
import {V,TAU,PI,batch,box,orb,cone,gem,group,sat,smooth,rng,add,star,solid,shadow,sparkles,halo,glint,sprite} from './kit.mjs'
const {sin,cos,abs,max,min,pow}=Math
const Z=-10, Y=9.23
export function fir(scene){
 const root=group(scene,0,0,Z),foliage=batch(),needles=batch(),trim=batch(),rand=rng(2844),lights=[],tints=[],packets=[]
 let offset=V(0,0,Z),sh=shadow(scene,0,Z,9.7,6.4,0x324561)
 foliage.tube(V(0,0,0),V(0,9.08,0),.32,.045,0x755746,12)
 const ballColors=[0xac2822,0xe3ba60,0x8a1024,0xf1dbad,0xb36922]
 function stroke(origin,point,tip,tangent,w,top,under){
   const g=needles
   function v(p,colour,k=1){return g.dot(p.x,p.y,p.z,colour.clone().multiplyScalar(k))}
   let left=point.clone().addScaledVector(tangent,-w),right=point.clone().addScaledVector(tangent,w)
   left.y-=w*.31;right.y-=w*.41
   let ridge=point.clone();ridge.y+=w*.52
   let a=v(origin,under),b=v(left,under,1.09),c=v(ridge,top),d=v(right,under),e=v(tip,top,1.09)
   g.tri(a,c,b);g.tri(b,c,e);g.tri(a,d,c);g.tri(e,c,d)
 }
 function sprig(a,h,r,wide,tip,tier,brim){
  const angle=sin(a*5)*.14, fw=V(sin(a),0,cos(a)),side=V(cos(a),0,-sin(a))
  let pts=[],row
  const dy=.548+rand()*.44, tilt=.119+rand()*.204
  const scale=1.-.36*tier/16, twist=rand()*PI, lift=rand()*.134
  const base=new T.Color(0x0e4551).lerp(new T.Color(0x055243),rand()*.94)
  const under=new T.Color(0x092d3f), edge=new T.Color(0x317168)
  for(let i=0;i<7;i++){
   let u=i/6,sag=(pow(1-u,2)*dy-tilt*sin(PI*u)+(.084+lift)*u*u)*scale,h1=h+sag+.049*sin(a*8+4*u)
   let w=wide*[.31,.646,.866,.917,.73,.447,.035][i]*(.88+.22*rand())
   let c=fw.clone().multiplyScalar(r*(tip+u*(1-tip))).addScaledVector(side,angle*u);c.y=h1
   pts.push(c)
   let deep=(.026+(1-pow(u,1.4))*.167+.043*rand())*scale
   let f
   for(let j=0;j<8;j++){
    let p=j*PI/4,b=c.clone().addScaledVector(side,w*cos(p));b.y+=deep*sin(p)-.056*abs(cos(p))+.036*cos(p)*sin(twist+u*3.4)
    let col=(j<5?base:under).clone().lerp(edge,.22*u).multiplyScalar(.72+.42*rand()+.11*sin(p))
    let k=foliage.dot(b.x,b.y,b.z,col)
    if(j===0)f=k
   }
   if(i)for(let j=0;j<8;j++){let l=(j+1)%8;foliage.quad(row+j,row+l,f+l,f+j)}
   row=f
  }
  // Short shoots arch off the long bough. No camera-facing cards.
  for(let i=1;i<6;i++)for(let s of [-1,1]){
   let u=i/6,c=pts[i].clone();c.y+=.056*scale
   let axis=fw.clone().multiplyScalar(.46+.43*u).addScaledVector(side,s*(.904-.45*u)).normalize()
   let cross=V(axis.z,0,-axis.x)
   let reach=wide*(1.147-.56*u)+(.089+rand()*.23)*scale
   let end=c.clone().addScaledVector(axis,reach);end.y+=scale*(rand()*.214-.155+.051*i/6)
   let mid=c.clone().lerp(end,.463);mid.y+=.012
   let green=base.clone().lerp(edge,.16+rand()*.67)
   stroke(c,mid,end,cross,wide*(.463-.18*u),green,base)
   for(let k=-1;k<2;k++){
     const v=mid.clone().lerp(end,.68+.29*rand()).addScaledVector(cross,k*(.082+rand()*.114)*scale)
     v.y+=(-.047+rand()*.12)*scale
     const tail=v.clone().addScaledVector(axis,(.08+rand()*.19)*scale)
     tail.y+=(-.068+rand()*.186)*scale
     stroke(mid,v,tail,cross,(.039+rand()*.052)*scale,green.clone().multiplyScalar(.78+.42*rand()),base.clone().multiplyScalar(.8))
   }
  }
  if(brim){
    let e=pts[5]
    if(rand()>.477){let s=(.049+rand()*.07)*(1.04-.028*tier)
      const bead=rand()
      trim.tube(e,e.clone().add(V(0,-.212,0)),.005,.005,0xc89448,4)
      trim.tube(e.clone().add(V(0,-.182,0)),e.clone().add(V(0,-.212,0)),.023,.028,0xe9b566,6)
      trim.put(orb,e.x,e.y-.212-s,e.z,s,s*1.067,s,ballColors[~~(bead*5)])
      trim.put(gem,e.x+s*.34,e.y-.212-s*.52,e.z+s*.78,s*.213,s*.241,s*.11,0xffe2bb)
    }
    let k=pts[6];lights.push(k.x,k.y+.045,k.z);tints.push(k.x,k.y+.046,k.z)
    for(let j of [3,4,5,5,6])packets.push([pts[j].clone().addScaledVector(side,(rand()-.5)*wide*1.4),scale])
  }
 }
 for(let j=0;j<16;j++){
   let r=2.97*(1-j/16.9)**.848,h=.775+j*.48,n=~~(r*5.38)+6
   for(let i=0;i<n;i++){
    let a=(i+.412*j+.27*rand())*TAU/n
    sprig(a,h+rand()*.271+.081*sin(3*a+j),r*(.868+.249*rand()),r*PI/n*1.323,.017,j,true)
   }
   if(j%2===0){
    let last
    for(let k=0;k<=128;k++){
     let th=TAU*k/128+j,d=r*(1.031+.043*cos(th*9)),y=h+.21+.148*cos(th*(j>9?5:8))+.062*sin(th*3.+j*.34)
     let pos=V(sin(th)*d,y,cos(th)*d)
     if(last)trim.tube(last,pos,.009,.009,0xbd8439,4);last=pos
     if(k%2===0)lights.push(...pos.toArray())
     if(k%4===0)tints.push(...pos.toArray())
    }
   }
 }
 // Blown snow rounds the trunk and settles between spreading roots.
 const tuft=rng(91521)
 for(let i=0;i<16;i++){
   let a=i*TAU/16+tuft()*.15,l=.28+tuft()*.862
   let p=V(l*sin(a),.006,l*cos(a))
   if(i%2===1) trim.tube(V(.0,.41,0),p,.175,.053,0x644a43,7)
   trim.put(orb,p.x,.0,p.z,.51+tuft()*.32,.1+tuft()*.162,.39+tuft()*.25,i%2?0x9db2d6:0xc1cde8)
 }
 const strokes={value:Array.from({length:11},()=>new T.Vector4(0,0,0,0))},revealed={value:0},drop={value:0},dark={value:0},hot={value:0}
 const m=new T.ShaderMaterial({uniforms:{strokes,revealed,drop,hot,linen:{value:linen}},vertexColors:true,side:T.DoubleSide,
 vertexShader:firWebVert,fragmentShader:firWebFrag})

 const pine=foliage.mesh(root,m),bristles=needles.mesh(root,m)
 const trimmesh=trim.mesh(root,new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.16}))
 const bulbs=sparkles(root,lights,0xffdc8a,.19,halo),starlight=sparkles(root,tints,0xffc765,.53),fires=sparkles(root,tints,0xffebac,.185,glint)
 for(let light of [bulbs,starlight,fires]){
   light.material.onBeforeCompile=s=>{
     s.uniforms.level=hot;s.vertexShader='uniform float level;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nif(position.y>level*9.)mvPosition.z=99.;\nif(position.y>level*9.)gl_Position=vec4(3.,3.,3.,1.);')
   }
   light.material.fog=false
 }
 const top=solid(root,star(.58),new T.MeshBasicMaterial({color:0xffda71,fog:false}),0,Y,0)
 const shine=sprite(root,halo,0xffb432,3.25,0,Y,.07),pin=sprite(root,glint,0xfff8c4,.76,0,Y,.08)
 const snow=batch(),fields=[]
 const raw=new T.IcosahedronGeometry(1,0),points=raw.attributes.position.count
 for(const [point,scale] of packets){
    const {x,y,z}=point, seed=rand(),s=(.017+.082*rand()**1.94)*scale
    snow.put(raw,x,y,z,s*1.26,s*(.43+.34*seed),s,0xe9f2fc)
    for(let i=0;i<points;i++)fields.push(x,y,z,seed)
 }
 let crust=snow.geo();crust.setAttribute('parcel',new T.Float32BufferAttribute(fields,4))
 let clumps=add(root,new T.Mesh(crust,new T.ShaderMaterial({uniforms:{drop},vertexShader:shedWebVert,fragmentShader:shedWebFrag,side:T.DoubleSide})))
 clumps.frustumCulled=false

 let strikes=[],cool=0
 function reset(){strikes=[];cool=0;for(let s of strokes.value)s.w=0}
 function hit(pt,t){if(strikes.length===11)return;let p=pt.clone().sub(offset);strikes.push({p,t});cool=t}
 function target(o,d){
   if(d.z>=-.01)return
   for(let i=0;i<=36;i++){
    let k=(Z+3.24-i*.091-o.z)/d.z
    if(k<.1)continue
    let p=o.clone().addScaledVector(d,k)
    if(p.y>.025&&p.y<9.27&&Math.hypot(p.x,p.z-Z)<(p.y<.64?1.54:Math.max(.44,3.45-.355*p.y))+.21)return p
   }
 }
 function step(t,level,night,light,breath){
   let u=smooth((t-cool)/.51),cnt=strikes.length
   revealed.value=cnt?(cnt-1+u)/11:0;drop.value=level;dark.value=night;hot.value=light*1.08
   root.visible=!!cnt
   for(let i=0;i<cnt;i++){
     let a=strikes[i];strokes.value[i].set(a.p.x,a.p.y,a.p.z,1.37*smooth((t-a.t)/.482))
   }
   sh.material.opacity=.416*smooth((revealed.value-.055)/.442)
   top.visible=pin.visible=shine.visible=cnt===11
   top.scale.setScalar(.004+.81*(cnt===11?u:0)+.23*light)
   pin.material.opacity=.64+.28*sin(t*3);shine.material.opacity=.57+light*.37
   trimmesh.visible=level>.82;bulbs.visible=fires.visible=starlight.visible=light>.01
   fires.material.opacity=.83+.12*sin(3*t);starlight.material.opacity=.93
   clumps.visible=level>.001&&level<.995
   root.rotation.z=sin(t*8.1)*(.006*breath+.014*sin(level*PI))
 }
 return {step,reset,hit,target,count:()=>strikes.length,root}
}
