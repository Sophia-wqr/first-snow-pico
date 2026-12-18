// Powder paths are calculated in town coordinates, so the player can look away
// and turn back to the same snow. Every fling has a centre, a leading spray and a falling tail.
import * as T from 'three'
import {V,TAU,glint,halo,paint,sprite,add,sat,smooth,group,rng} from './kit.mjs'
const {sin,cos,max,min,sqrt,abs}=Math
const flakes=paint(64,64,(c,w,h)=>{
 c.translate(32,32);c.fillStyle='white';c.strokeStyle='white';c.lineCap='round'
 for(let j=0;j<6;j++){
  c.rotate(Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,27)
  c.moveTo(-7,11);c.lineTo(0,18);c.lineTo(7,11)
  c.lineWidth=3;c.stroke()
 }
})
export function snowTrails(parent,u,lane,flight,lastWindow){
 const rand=rng(684729),origin=V(),last=V(),rows=[],state={d:0,h:0,x:0,side:0,reach:0},gifts=u.gifts.value
 let pulse=0,t=0,next=0
 const pending=[],targetBank=new T.Vector2()
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{snow:{value:flakes}},blending:T.NormalBlending,
  vertexShader:`attribute float amp;attribute float r;attribute float twist;
  varying float a;varying float size;varying float theta;
  void main(){
   vec4 m=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*m;
   size=clamp(r*36./max(.16,-m.z),1.5,29.);
   gl_PointSize=size;
   a=amp*smoothstep(.14,.59,-m.z);theta=twist;
  }`,
  fragmentShader:`uniform sampler2D snow;varying float a;varying float size;varying float theta;
  void main(){
   vec2 uv=gl_PointCoord-.5;
   float c=cos(theta),s=sin(theta);
   vec2 q=mat2(c,s,-s,c)*uv+.5;
   float star=texture2D(snow,q).r;
   float d=length(uv);
   float opacity=mix(1.-smoothstep(.12,.49,d),star,smoothstep(7.,21.,size)*.91);
   gl_FragColor=vec4(mix(vec3(.75,.881,1.),vec3(1.),.55+.44*cos(theta)),a*opacity);
  }`
 })
 for(let j=0;j<7;j++){
  let count=407,randTable=new Float32Array(count*7),geo=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(count*3),3),a=new T.BufferAttribute(new Float32Array(count),1),r=new T.BufferAttribute(new Float32Array(count),1),tw=new T.BufferAttribute(new Float32Array(count),1)
  for(let i=0;i<randTable.length;i++)randTable[i]=rand()
  for(let i=0;i<count;i++)r.setX(i,.119+rand()**3*.74+.31*(i%13===0))
  for(let [key,v] of [['position',p],['amp',a],['r',r],['twist',tw]])geo.setAttribute(key,v)
  geo.setDrawRange(0,count)
  let spray=add(parent,new T.Points(geo,mat));spray.frustumCulled=false;spray.visible=false;spray.renderOrder=9
  let puff=sprite(parent,halo,0xf6f3e5,2);puff.visible=false
  rows.push({spray,puff,p,a,tw,randTable,alive:false})
 }
 function send(hand,dir,side,force,ride){
  const {d,h,x}=state,i=next++%rows.length,f=rows[i]
  const center=origin.clone().add(hand)
  let ahead=flight(min(48,ride+1.19))[0],speed=abs(ahead-d),distance=6.65+10*force+speed*.51
  const far=min(d+distance,421)
  let target=V(lane(far)+side*(6.04+5.88*abs(dir.x)+rand()*1.22),-10.95+rand()*2.06,-far)
  if(d>388&&side<0)target=V(lastWindow[0],lastWindow[1]+1.46,-lastWindow[2]+.27)
  if(d>388&&side>0){target.x=lane(d)+6.48;target.z=-d-10.2;target.y=h+.46}
  const arm=V(side*(2.33+.71*force),.42+force*1.38+max(-.76,dir.y)*1.25,-2.7).addScaledVector(dir,1.06)
  if(d>388)arm.y*=.64
  let ctrl=center.clone().lerp(target,.13).add(arm)
  let duration=d>388?1.59:1.21
  pending.push([t+.66,side<0?'x':'y']);state.side=side;state.reach=force;last.copy(target);pulse=t
  Object.assign(f,{alive:true,center,target,ctrl,side,force,duration,birth:t})
  gifts[i].set(target.x,target.z,.001,0)
 }
 function tick(now,d,h,x){
   const dt=max(0,min(.12,now-t))
   t=now;state.d=d;state.h=h;state.x=x
   while(pending.length&&pending[0][0]<=now){
    const key=pending.shift()[1]
    targetBank[key]=min(1,targetBank[key]+(targetBank[key]>.05?.218:.436))
   }
   u.banks.value.lerp(targetBank,1-Math.exp(-dt*.997))
   origin.set(x,h,-d);parent.position.copy(origin).negate()
   for(let [j,f] of rows.entries()){
    if(!f.alive)continue
    let age=now-f.birth
    const {spray,puff,p,a,tw,randTable:r,center:o,target:v,ctrl:k,duration,force,side}=f
    let progress=sat(age/duration)
    gifts[j].z=.02+(7+force*4)*smooth((age-.46)/1.74)
    gifts[j].w=smooth((age-.43)/.82)
    if(age>6.36||v.z+d>37){f.alive=false;spray.visible=puff.visible=false;continue}
    spray.visible=true
    puff.visible=age>.41&&age<3.18
    if(puff.visible){
     puff.position.copy(v).setY(v.y+1.97-age*.6)
     puff.material.opacity=.44*sin(Math.PI*(age-.41)/2.77)
     puff.scale.setScalar(3.79+5.27*progress)
    }
    for(let i=0;i<p.count;i++){
     const j=i*7,q=r[j],b=r[j+1],e=r[j+2],g=r[j+3],w=r[j+4],z=r[j+5],m=r[j+6]
     let u=max(0,(age-m*.29)/(duration*(.74+.83*q)))
     if(age<m*.29||u>(4.35+z*.74)){a.setX(i,0);continue}
     const l=1-min(1,u),f=1-l,after=max(0,u-1),decel=1-Math.exp(-after*.88)
     const radius=(.021+f**1.36*(.71+e*2.36)+decel*2.24)*force
     const x=l*l*o.x+2*l*f*k.x+f*f*v.x+radius*(cos(b*TAU)*(.4+g)+.11*sin(age*3+z*9))+after*(.05+.21*w)*side
     const y=l*l*o.y+2*l*f*k.y+f*f*v.y+f*(1.7+w*1.23)*sin(f*3.14159)+(z-.43)*radius*1.48-after*(1.41+2.26*g)+.26*f*sin(age*2.24+e*11.)
     const zz=l*l*o.z+2*l*f*k.z+f*f*v.z+radius*(w-.5)*2.75-after*(.021+.32*b)
     p.setXYZ(i,x,y,zz)
     a.setX(i,(.63+.37*g)*smooth(u*8)*(1-smooth((age-3.1-1.24*w)/1.91))*smooth((y+16.95)*1.87))
     tw.setX(i,e*TAU+age*(2*b-.55))
    }
    p.needsUpdate=a.needsUpdate=tw.needsUpdate=true
   }
 }
 function reset(){
  for(let r of rows){r.alive=r.spray.visible=r.puff.visible=false}
  for(let g of gifts)g.set(0,0,.01,0)
  pending.length=0;targetBank.set(0,0);u.banks.value.set(0,0)
  next=0;state.side=0;pulse=0
 }
 return {send,tick,reset,state,info:()=>({...state,sprays:rows.filter(r=>r.alive).length,throws:next,last:last.toArray()})}
}
