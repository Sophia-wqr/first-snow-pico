import {keepsake} from './keepsake.mjs'
import {winterShade} from './winter-shade.mjs'
import {runway} from './runway.mjs'
import {tree} from './pines.mjs'
import {ridges,horizonV,horizonF} from './horizon.mjs'
// White Christmas • the valley of the brass bells
// All geometry lives in local metres. The viewer stays in a stationary XR reference space.
import * as T from 'three'
import {linen} from './impasto.mjs'
import {baskets,valleyWindows,decor} from './models.mjs'
import {snowTrails} from './flurries.mjs'
const {PI,sin,cos,sqrt,abs,pow,atan2,min,max,floor,hypot}=Math, tau=2*PI
const V=(...p)=>new T.Vector3(...p), sat=t=>max(0,min(1,t)), mix=(a,b,t)=>a+(b-a)*t
function ease(a,b,x){let t=sat((x-a)/(b-a));return t*t*(3-2*t)}
function random(seed){return (a=0,b=1)=>{seed=(seed*16807)%2147483647;return mix(a,b,seed/2147483647)}}
const night=0x142444,ink=0x132349,mid=0x244571,teal=0x193960,pine=0x17465c,
  snow=0xc6e2ff,ice=0x9ebfe9,blue=0x668ec4,silver=0x86a7d4,
  gold=0xf9b448,brass=0xbd7229,honey=0xffb239,cream=0xffedb0,lamp=0xffd371,
  red=0xb51b33,wine=0x6e142f,flame=0xff7734
const col=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]
const clockU=()=>({banks:{value:new T.Vector2()},coach:{value:false},time:{value:0},wish:{value:0},linen:{value:linen},gifts:{value:Array.from({length:7},()=>new T.Vector4(0,0,.01,0))}})
const touchSnow=`
uniform vec2 banks;
uniform vec4 gifts[7];
float delivery(vec3 p){
 float top=0.;
 if(p.z< -134.){
  for(int i=0;i<7;i++){
   vec4 g=gifts[i];
   vec2 q=(p.xz-g.xy)*vec2(1.,.48);
   float reach=max(.001,g.z);
   float k=1.-smoothstep(.18,1.,dot(q,q)/(reach*reach));
   top=max(top,k*g.w);
  }
 }
 return top;
}
// Sustained light travels along the street on the side that received the snow.
float street(vec3 p, float fall, float nearHit){
 float d=-p.z;
 float middle=1.5*sin(d*.073)+2.4*sin(d*.037)+3.7*sin((d-371.)*.082)*smoothstep(335.,390.,d);
 float bank=mix(banks.x,banks.y,smoothstep(-.91,.91,p.x-middle));
 return clamp(max(max(bank,nearHit),smoothstep(.49,.985,fall)),0.,1.);
}
float glowing(float windowFlag,float received,vec3 p){
 float rank=windowFlag>0.?windowFlag:.158+.22*(.5+.5*sin(p.z*.293+p.x*.17));
 rank=clamp(rank,.063,.84);
 return smoothstep(rank-.071,rank+.096,received)*smoothstep(.0,.08,received);
}
`
const duskValley=`
vec3 valley(vec3 ink,float falling,float received,float lightOn){
 // Moonless streets stay cool even if their original vertex paint is yellow.
 float brightness=dot(ink,vec3(.24,.56,.20));
 vec3 still=vec3(.009,.023,.057)+vec3(.077,.116,.183)*brightness;
 float fill=max(.184*smoothstep(.0,.44,falling),smoothstep(.008,.873,received));
 fill=max(fill,lightOn);
 return mix(still,ink,clamp(fill,0.,1.));
}
`
function mesh(group,geometry,material){
 const o=new T.Mesh(geometry,material);group.add(o);o.frustumCulled=false;return o
}
function geo(attrs,idx){
 const g=new T.BufferGeometry()
 for(const [name,size,array] of attrs)g.setAttribute(name,new T.Float32BufferAttribute(array,size))
 if(idx)g.setIndex(idx);return g
}
function shader(u,v,f,props={}){
 return new T.ShaderMaterial({uniforms:u,vertexShader:v,fragmentShader:f,...props})
}
const haloV=`${touchSnow}
attribute vec4 tint;
attribute vec3 mode;
varying vec2 Q; varying vec4 C; varying float sharp;
uniform bool coach;
uniform float time,wish;
void main(){
 vec4 pt=modelViewMatrix*vec4(position,1.);
 vec2 offset=uv*mode.xy; Q=uv;
 float depth=-pt.z;
 if(mode.z<-.5)pt+=modelViewMatrix*vec4(offset.x,0.,offset.y,0.);
 else pt.xy+=offset;
 float fade=1.-smoothstep(49.,88.,depth);
 float lit=coach?1.:glowing(tint.a,street(position,wish,delivery(position)),position);
 sharp=mode.z;C=vec4(tint.rgb,fade*lit);
 gl_Position=projectionMatrix*pt;
}`
const haloF=`
varying vec2 Q; varying vec4 C; varying float sharp;
uniform bool coach;
void main(){
 float rr=dot(Q,Q);
 float a=max(0.,1.-rr);
 float g=a*a*a;
 if(sharp>0.){
  g=g*.246+max(0.,1.-rr*7.)*.36+max(0.,1.-rr*68.)*.66;
  if(sharp>1.5){vec2 u=abs(Q);g+=max(0.,1.-min(u.x,u.y)*85.)*a*a*.49;}
 }
 gl_FragColor=vec4(C.rgb,C.a*g);
}`
function materials(u){
 const full=shader(u,`${touchSnow}
 attribute vec4 tint;
 varying vec3 colour; varying vec2 marks; varying float grain;varying vec4 site;varying vec2 streetInfo;
 uniform float time,wish;
 void main(){
   vec4 v=modelViewMatrix*vec4(position,1.);
   float d=length(v.xyz), f=smoothstep(21.,88.,d);
 float fresh=delivery(position);
 float received=street(position,wish,fresh);
 float lightOn=(tint.a>0.||abs(tint.a+1.)<.01)?glowing(tint.a,received,position):.0;
 float lit=tint.a<=0.?1.:lightOn;
 streetInfo=vec2(received,lightOn);
 vec3 c=tint.rgb*lit;
   if(tint.a>0.) c+=vec3(.035,.062,.13)*(1.-lit);
   if(tint.a<-1.5&&tint.a>-3.5){
    float ground=step(position.y,-15.61);
    vec3 tile=mix(vec3(.32,.198,.234),vec3(.155,.246,.373),ground);
    float blue=step(.518,fract(-position.z*.005+position.x*.0219));
    if(ground<.5)tile+=blue*vec3(-.104,.04,.133);
    if(tint.a<-2.5)tile=vec3(.063,.241,.271)*(.716+.52*c.b);
    float dust=smoothstep(.035,.87,max(.36*wish,received));
    c=mix(tile*(.52+.51*c.b),tint.rgb,dust);
   }
   site=vec4(position,tint.a);
   marks=position.xz*.088+position.y*vec2(.018,.093);
   grain=(1.-f)*.12;
   float e=abs(sign(tint.a))*step(-1.5,tint.a);
   vec3 haze=vec3(.278,.372,.575);
   c*=vec3(.86,.915,1.)+vec3(.14,.085,0.)*e;
   colour=mix(c,haze,f*(1.-.52*e*(1.-smoothstep(76.,89.,d))));
   gl_Position=projectionMatrix*v;
 }`,`uniform float time,wish;${winterShade}
 ${duskValley}
 uniform sampler2D linen;varying vec3 colour;varying vec2 marks;varying float grain;varying vec4 site;varying vec2 streetInfo;
 void main(){
  float b=texture2D(linen,marks).r-.5;
  vec3 decorated=snowRoad(site.xyz,colour,site.w,grain*b,clamp(grain*8.33,0.,1.),time);
  gl_FragColor=vec4(valley(decorated,wish,streetInfo.x,streetInfo.y),1.);
 }`,{side:T.DoubleSide})
 const halo=shader(u,haloV,haloF,{transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending})
 return {full,halo}
}
// Flat-shaded, packed geometry. Every 20 m section is one opaque and one light draw.
class Batch {
 constructor(){this.v=[];this.c=[];this.idx=[];this.lights=[];this.at()}
 at(x=0,y=0,z=0,r=0,s=1,lit=-1){this.x=x;this.y=y;this.z=z;this.a=cos(r)*s;this.b=sin(r)*s;this.s=s;this.lit=lit}
 point([x,y,z]){return [this.x+x*this.a+z*this.b,this.y+y*this.s,this.z+z*this.a-x*this.b]}
 face(c,pts,k=1,l=0){
  const n=this.v.length/3,r=(c>>16)/255,g=((c>>8)&255)/255,b=(c&255)/255
  let a=l!==0&&!this.terrain&&l>-2.9?1:k
  if(this.z+pts[0][2]<-137&&l===0&&[snow,ice,silver,0xa3c0e4,0x8eacd8,0x819ec9,0x739ac7].includes(c))l=-2
  for(const p of pts){const [x,y,z]=p;this.v.push(this.x+x*this.a+z*this.b,this.y+y*this.s,this.z+z*this.a-x*this.b)
   this.c.push(r*a,g*(l?1:a*.96+.04),b*(l?1:a*.82+.18),l)}
  for(let j=2;j<pts.length;j++)this.idx.push(n,n+j-1,n+j)
 }
 box(c,x,y,z,w,h,d,l=0){
  let a=x-w/2,b=x+w/2,p=y-h/2,q=y+h/2,f=z+d/2,t=z-d/2
  this.face(c,[[a,p,f],[b,p,f],[b,q,f],[a,q,f]],.83,l)
  this.face(c,[[a,p,t],[b,p,t],[b,q,t],[a,q,t]],.72,l)
  this.face(c,[[b,p,f],[b,p,t],[b,q,t],[b,q,f]],.97,l)
  this.face(c,[[a,p,f],[a,p,t],[a,q,t],[a,q,f]],.61,l)
  this.face(c,[[a,q,f],[b,q,f],[b,q,t],[a,q,t]],1.07,l)
  this.face(c,[[a,p,f],[b,p,f],[b,p,t],[a,p,t]],.5,l)
 }
 cone(c,x,y,z,r,q,h,n=8,l=0,rot=0){
  let prev,pt,cap=[]
  for(let i=0;i<=n;i++){
   const a=i*tau/n+rot,u=sin(a),v=cos(a);
   pt=[[x+r*u,y,z+r*v],[x+q*u,y+h,z+q*v]]
   if(i>0)this.face(c,q?[prev[0],pt[0],pt[1],prev[1]]:[prev[0],pt[0],pt[1]],.827+.197*sin(a+.5),l)
   if(i<n)cap.push(pt[1]);prev=pt
  }
  if(q>0)this.face(c,cap,1.09,l)
 }
 line(c,p,q,r,l=0,n=5,end=r){
  let a=V(...p),b=V(...q),v=b.clone().sub(a).normalize(),u=V(0,1,0)
  if(abs(v.y)>.93)u.set(1,0,0)
  u.cross(v).normalize();let w=v.clone().cross(u),prev
  for(let i=0;i<=n;i++){
   let t=i*tau/n,e=u.clone().multiplyScalar(cos(t)).addScaledVector(w,sin(t))
   let pt=[a.clone().addScaledVector(e,r).toArray(),b.clone().addScaledVector(e,end).toArray()]
   if(i)this.face(c,[prev[0],pt[0],pt[1],prev[1]],.84+.21*(e.x*.75+e.y*.63+e.z*.16),l)
   prev=pt
  }
 }
 curve(c,pts,r,l=0,n=5,d=20){
  const path=new T.CatmullRomCurve3(pts.map(v=>V(...v))).getPoints(d)
  for(let i=1;i<=d;i++)this.line(c,path[i-1].toArray(),path[i].toArray(),r,l,n)
 }
 disc(c,x,y,z,r,l=0,n=16){
  this.face(c,Array.from({length:n},(_,i)=>[x+r*sin(tau*i/n),y+r*cos(tau*i/n),z]),1,l)
 }
 star(x,y,z,r,l=-1,c=cream){
  for(let i=0;i<10;i++){
   const pt=j=>[x+sin(PI*j/5)*r*(j%2?.435:1),y+cos(PI*j/5)*r*(j%2?.435:1),z]
   this.face(i%2?c:gold,[[x,y,z+.32*r],pt(i),pt(i+1)],1,l)
  }
 }
 glow(c,x,y,z,r,amp=.65,l=-1,sharp=1,d=r){
  this.lights.push([this.point([x,y,z]),col(c).map(v=>v*amp),l,r*this.s,d*this.s,sharp])
 }
 ready(p,m){
  if(this.v.length)mesh(p,geo([['position',3,this.v],['tint',4,this.c]],this.idx),m.full)
  if(this.lights.length){
   let v=[],c=[],info=[],uv=[],i=[]
   for(const [point,rgb,l,w,h,sharp] of this.lights){
    let n=v.length/3
    for(let k=0;k<4;k++){v.push(...point);c.push(...rgb,l);info.push(w,h,sharp)}
    uv.push(-1,-1,1,-1,1,1,-1,1);i.push(n,n+1,n+2,n,n+2,n+3)
   }
   const o=mesh(p,geo([['position',3,v],['tint',4,c],['mode',3,info],['uv',2,uv]],i),m.halo)
   o.renderOrder=4
  }
 }
}
// A northern winter sky. The angular curtain is stable for both eyes as the viewer turns.
function sky(scene,u,R){
 const dome=mesh(scene,new T.SphereGeometry(94,64,36),shader(u,`
 varying vec3 P;
 void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,`
 uniform sampler2D linen; uniform float time,wish; varying vec3 P;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+31.32);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 void main(){
  vec3 d=normalize(P);float y=d.y,a=atan(d.x,-d.z),t=time*.094;
  vec3 dark=vec3(.024,.052,.137);
  vec3 c=mix(vec3(.446,.555,.741),vec3(.068,.142,.303),smoothstep(-.035,.24,y));
  c=mix(c,dark,smoothstep(.097,.657,y));
  c+=vec3(.29,.092,.032)*exp(-pow(abs(y-.039)*14.,2.));
  vec2 uv=vec2(a*2.86,y*10.);
  float dry=texture2D(linen,vec2(a*1.2732395,y*.97+.093*cos(a*3.))).r-.5;
  c+=dry*vec3(.139,.164,.203);
  float rag=noise(uv*4.)*.36+noise(uv*1.7)*.54+noise(uv*9.)*.10;
  c+=vec3(.042,.047,.115)*rag*max(0.,1.-abs(y-.44-.2*sin(a*3.))*4.);
  // Multiple translucent, wavy aurora pleats.
  for(int i=0;i<2;i++){
   float k=float(i),p=a+.61*k,q=3.*p+t*.39;
   float base=.255+.089*sin(q*1.66)+.052*sin(q*2.38+.51)+.14*k+.021*sin(17.*p+.8*sin(q));
   float h=(y-base)*5.;
   float f=sin(5.*p+t)+.8*sin(3.*p+1.7*t);
   float bars=.5+.5*noise(vec2(75.*p-2.*h+f+t,2.3*k+t*.24));
   float zone=.56+.37*cos(2.*p+.13*t)+.18*cos(9.*p+t);
   float strength=exp(-max(h,0.)*2.2)*smoothstep(-.31,.06,h)*zone*bars;
   c+=mix(vec3(.04,.58,.44),vec3(.24,.14,.49),smoothstep(-.1,.94,h))*strength*(.59+.17*wish);
  }
  vec3 m=normalize(vec3(.389,.275,-1.));float r=length(m-d);
  c+=vec3(.42,.32,.15)*exp(-r*11.)+vec3(.39,.30,.14)*exp(-r*31.);
  vec3 disk=vec3(1.,.939,.768)+.052*(noise(d.xy*92.)-.6);
  disk+=vec3(.0,.048,.14)*(1.-smoothstep(0.,.047,r));
  c=mix(c,disk+.12*dry,1.-smoothstep(.052,.0548,r+dry*.005));
  c+=vec3(.093,.077,.052)*(.18/(.18+abs(r-.103)*190.));
  float cm=1.-smoothstep(.04,.19,abs(y+.058));
  c+=cm*vec3(.078,.113,.154)*rag;
  c*=mix(vec3(.173,.215,.312),vec3(1.),smoothstep(.0,.938,wish));
  gl_FragColor=vec4(c,1.);
 }`,{side:T.BackSide,depthWrite:false}))
 dome.position.y=1.55;dome.renderOrder=-6
 const stars=new Batch()
 for(let j=0;j<1890;j++){
  const a=R(-PI,PI),y=R(.042,.997),r=sqrt(1-y*y)
  let x=sin(a)*r,z=-cos(a)*r
  if(hypot(x-.351,y-.248,z+.903)<.059)continue
  const big=j%17===0
  stars.glow(j%5?0xe8edff:0xffddaa,x*86,y*86+1.55,z*86,big?R(.56,1.58):R(.098,.382),R(.46,1.56),-1,big?2:0)
 }
 stars.ready(scene,materials({...u,coach:{value:true}}))
 // Distant painted mountain chain and snowfields, fixed on the horizon.
 const ranges=new T.Group();scene.add(ranges)
 const b=new Batch()
 // Preserve the route's local random stream when changing the silhouette.
 for(let j=0;j<269*3*2;j++)R()
 b.terrain=true
 ridges(b)
 const skyMat=shader(u,horizonV,horizonF,{side:T.DoubleSide})
 b.ready(ranges,{full:skyMat});ranges.children[0].renderOrder=-5
 return ranges
}
function lane(d){return 1.5*sin(d*.073)+2.4*sin(d*.037)*ease(75,130,d)}
function river(d){return lane(d)+3.7*sin((d-371)*.082)*ease(335,390,d)}
function slope(r,d){
 const valley=1-ease(188,239,d),bank=ease(11.6,43,r)
 return ease(138,157,d)*bank*(4.68+3.254*cos(d*.092)+8.93*valley)*(1-.52*ease(53,83,r))
}
function hill(d){return 13.1*ease(74,133,d)-30.05*ease(131,139,d)}
// Metres along the route and clearance above the village.
const keys=[[0,2.9,.35,-.1,0],[1.72,-1.67,.31,-.54,.03],[2.04,-1.8,.315,0,0],[3.21,1.39,.365,6.22,.04],[5.85,22.4,.406,9.76,.015],[10,60,.45,10.3,.14],[14,103,9,10,4.4],
 [17.82,129,17.61,.51,.06],[18.94,129.65,17.94,.07,0],[20,130,17.61,.42,-.69],[22.7,154,-1,17.4,-9],
 [25,189,-10.2,13.6,.07],[29,239,-7.7,11.4,1.25],[32,273,-3.7,11,0],
 [36,315,-10,10,.6],[40,355,-4.87,10,-.8],[42,374,-6.1,8.3,.34],
 [45.4,393.19,-10.39,3.67,-1.52],[47.27,396.68,-12.95,.86,-.25],[48,397,-13.02,0,0]]
export function flight(t,calm=false){
 t=max(0,min(48,t))
 let j=1;while(j<keys.length-1&&keys[j][0]<t)j++
 let p=keys[j-1],q=keys[j],d=q[0]-p[0],f=(t-p[0])/d
 let sample=[1,2].map(i=>mix(p[i],q[i],f*f*(3-2*f))+f*(1-f)*d*((1-f)*p[i+2]-f*q[i+2]))
 if(calm){
   if(t<10)sample[0]=mix(0,60,pow(t*.1,1.46))
   sample[1]=mix(sample[1],mix(15.43,-5.7,ease(16,28,t)),.88*ease(13,17,t)*(1-ease(25,31,t)))
 }
 return sample
}
function lantern(b,x,y,z,h,s=1){
 b.cone(ink,x,y,z,.086*s,.045*s,h,6)
 b.cone(brass,x,y+h-.143*s,z,.112*s,.168*s,.103*s,6)
 b.cone(lamp,x,y+h-.04*s,z,.126*s,.159*s,.297*s,6,-1)
 b.cone(ink,x,y+h+.255*s,z,.235*s,.051*s,.154*s,6)
 b.cone(gold,x,y+h+.409*s,z,.06*s,0,.147*s,6)
 b.glow(0xff8b32,x,y+h+.086*s,z,1.63*s,.96)
 b.glow(cream,x,y+h+.09*s,z,.65*s,.96,-1,2)
 b.glow(0xff9e46,x,y+.035,z,2.48*s,.48,-1,-1)
}
function house(b,R,far=false){
 const H=R(2.57,4.32),half=R(1.63,2.43),D=R(1.4,2.19),roof=R(1.64,2.82)
 const c=[0x9f3e3e,0x314c70,0x8d4256,0x305467,0x6f4752,0x9e633f,0x998479,0x48527a][floor(R(0,8))]
 b.box(c,0,H*.5-.12,0,half*2,H+.24,D*2)
 for(const s of [-1,1]){
  b.face(c,[[-half,H,s*D],[half,H,s*D],[0,H+roof,s*D]],s>0?.89:.61)
  let r=s*(half+.29),d=D+.31
  b.face(snow,[[0,H+roof+.22,d],[r,H+.023,d],[r,H+.023,-d],[0,H+roof+.22,-d]],s<0?.76:.99)
  b.face(ice,[[r,H+.023,d],[r,H-.204,d],[r,H-.204,-d],[r,H+.023,-d]],.68)
  for(let z of [d,-d])b.face(ice,[[0,H+roof+.22,z],[r,H+.023,z],[r,H-.204,z],[0,H+roof-.017,z]],.87)
  b.line(ink,[0,H+roof-.056,d],[r,H-.247,d],.078,0,4)
  b.box(ink,s*(half-.025),H*.5,D,.119,H,.128)
  for(let j=0;j<(H>3.48?2:1);j++){
   const y=j===0?1.273:H-.722,w=half*.33,x=half*.623*s,z=D+.032
   b.face(j%2?honey:lamp,[[x-w/2,y-.45,z],[x+w/2,y-.45,z],[x+w/2,y+.45,z],[x-w/2,y+.45,z]],1,b.lit)
   if(!far){
    b.face(ink,[[x-.036,y-.46,z+.01],[x+.036,y-.46,z+.01],[x+.036,y+.46,z+.01],[x-.036,y+.46,z+.01]])
    b.face(ink,[[x-w/2,y-.026,z+.02],[x+w/2,y-.026,z+.02],[x+w/2,y+.026,z+.02],[x-w/2,y+.026,z+.02]])
    b.box(silver,x,y-.49,z,w+.21,.076,.25)
   }
   b.glow(0xff9735,x,y,z+.12,1.68,.825,b.lit)
   for(let a of [-.48,.48]){
    const X=s*(half+.035),Z=D*a
    b.face(lamp,[[X,y-.4,Z-.32],[X,y+.4,Z-.32],[X,y+.4,Z+.32],[X,y-.4,Z+.32]],1,b.lit)
    if(!far)b.glow(0xff9744,X,y,Z,1.54,.77,b.lit)
   }
  }
  if(!far)for(let j=0;j<6;j++){
   let f=(j+.6)/6.2
   b.glow(j%3?lamp:honey,r*f,H+roof*(1-f)-.27,d+.07,.375,.99,b.lit)
  }
 }
 if(!far){
  for(let side of [-1,1]){
   b.box(ink,0,H-.14,.021+side*D,half*2+.034,.152,.149)
   b.box(0x4e3243,0,.204,side*D,half*2+.078,.414,.146)
   b.box(ice,0,.439,side*D,half*2+.076,.066,.178)
   for(let k=1;k<5;k++)b.glow(honey,side*half*k/5,H-.208-.12*sin(k*.73),D+.113,.301,.56,b.lit)
  }
  b.line(ink,[0,H-.159,D+.042],[0,H+roof*.135,D+.047],.048)
  b.box(ink,0,1.91,D+.154,1.17,.089,.397)
  b.box(ice,0,1.98,D+.154,1.18,.069,.419)
 }
 b.box(ink,-.015,.85,D+.025,.923,1.82,.113)
 b.box(0x734042,-.015,.827,D+.108,.718,1.69,.061)
 b.disc(ink,0,H+roof*.38,D+.024,.356,0,10)
 b.disc(lamp,0,H+roof*.38,D+.035,.292,b.lit,10)
 b.glow(0xff8a34,0,H+roof*.38,D+.12,1.56,.87,b.lit)
 b.glow(0xffb355,0,.036,D+.6,3.46,.43,b.lit,-1)
 if(!far){
  b.disc(ink,0,1.375,D+.159,.194,0,10)
  b.disc(lamp,0,1.375,D+.172,.142,b.lit,10)
  b.glow(lamp,0,1.411,D+.189,1.26,.54,b.lit)
 }
 let x=R(-.57,.57)*half,z=R(-1,.33)
 b.box(0x63334a,x,H+roof*.67,z,.508,roof*.687+1.21,.552)
 b.box(snow,x,H+roof*1.013+.62,z,.706,.148,.75)
}
function tower(b){
 // The town hall belfry, clock face and open bronze bell.
 b.box(0xaa6b54,0,4.88,0,3.71,10.15,3.52)
 for(let j=0;j<4;j++){
  b.box(j%2?ice:ink,0,[3.41,5.46,6.374,9.68][j],0,4.066,.174,3.94)
 }
 for(let k of [-1,1]){
  b.box(0xdebb87,k*1.68,4.918,1.755,.28,9.92,.192)
  for(let j=0;j<3;j++){
   b.box(lamp,k*.77,1.417+j*2,1.766,.398,1.14,.075,-1)
   b.glow(honey,k*.77,1.41+j*2,1.88,1.91,.86)
   b.box(lamp,k*1.88,1.53+j*2,-.076,.08,1.12,.71,-1)
  }
 }
 for(const [r,z,c] of [[1.52,1.87,ink],[1.395,1.888,gold],[1.296,1.891,ink],[1.186,1.91,cream]])b.disc(c,0,8.06,z,r,c===cream?-1:0,24)
 for(let j=0;j<12;j++){
  const a=tau*j/12;b.line(ink,[sin(a)*.946,8.06+cos(a)*.946,1.966],[sin(a)*1.118,8.06+cos(a)*1.118,1.966],.047,0,4)
 }
 b.line(ink,[0,8.06,1.95],[.038,8.88,1.95],.071)
 b.line(ink,[0,8.06,1.96],[-.648,8.439,1.96],.064)
 b.glow(honey,0,8.06,1.99,4.33,.42)
 b.cone(mid,0,9.89,0,3.09,1.784,.943,4,0,PI/4)
 for(let s of [-1,1])for(let a of [-1,1])b.box(0xdbb490,s*.925,11.461,a*.925,.274,1.969,.274)
 b.cone(gold,0,10.94,0,.883,.54,.448,10)
 b.cone(brass,0,11.33,0,.582,.408,.507,10)
 b.cone(gold,0,11.84,0,.418,0,.28,10)
 b.glow(0xff953f,0,11.35,.984,3.33,.912)
 b.cone(snow,0,12.242,0,1.84,.905,2.556,8)
 b.cone(0x285271,0,14.764,0,.911,.096,2.742,8)
 b.line(gold,[0,17,0],[0,18.3,0],.084)
 b.star(0,18.047,0,.835);b.glow(honey,0,18.05,0,3.887,1.288,-1,2)
 for(let i=0;i<=10;i++)b.glow(cream,(i-5)*.384,9.515-.552*sin(PI*i/10),2.05,.55,.89)
}
function bridge(b){
 for(let k of [-1,1]){
  let prev
  for(let i=0;i<=16;i++){
   let x=(i-8)*.704,y=.235+.931*cos(x*.28)
   if(prev){
    let [X,Y]=prev,z=k*1.085
    b.face(0x5e7294,[[x,y,z],[X,Y,z],[X,Y-.576,z],[x,y-.576,z]])
    b.face(ice,[[x,y,-z],[X,Y,-z],[X,Y,z],[x,y,z]],1)
    b.line(ink,[x,y+.804,z],[X,Y+.804,z],.053,0,4)
   }
   b.line(mid,[x,y,k*1.085],[x,y+.824,k*1.085],.048,0,4)
   b.glow(lamp,x,y+.876,k*1.085,.493,.93)
   prev=[x,y]
  }
  lantern(b,k*3.73,.742,.748,1.54,.85)
 }
}
function ribbon(b,d0,d1){
 // Winding blue ice with lamp reflections, flanked by sloping snowbanks.
 for(let d=d0;d<d1;d+=2){
  const x=river(d),X=river(d+2),z=-d,Z=z-2
  const w=3.74+.74*sin(.14*d),W=3.74+.74*sin(.14*(d+2))
  b.face(0x354f78,[[x-w,.022,z],[x+w,.022,z],[X+W,.022,Z],[X-W,.022,Z]],1,-5)
  for(let s of [-1,1]){
   let a=x+w*s,m=X+W*s
   b.face(ice,[[a,.022,z],[m,.022,Z],[m+s*.729,.28,Z],[a+s*.729,.28,z]])
   b.face(snow,[[a+s*.729,.28,z],[m+s*.729,.28,Z],[m+s*1.62,.02,Z],[a+s*1.62,.02,z]])
   for(let j=0;j<2;j++){
    let p=x+.87*s*w+.409*sin(5*d+j),h=z-.826*j
    b.face(j?0x8cb5d9:0x80b7cf,[[p-.39,.032,h],[p+.58,.032,h],[p+.113,.032,h+.086]])
   }
  }
 }
}
function valleyHouse(b,d,scale){
  // Limewash, striped awning, painted trim and hand-cut cornice.
  b.box(0xa26b5a,0,-.784,-1.979,4.91,7.676,3.84)
  b.box(0xe5ad83,0,3.008,-1.774,5.219,.176,4.474)
  b.box(0x603848,0,3.146,-1.77,5.301,.168,4.47)
  b.box(snow,0,3.243,-1.77,5.331,.044,4.526)
  b.box(0xd5a078,0,-.102,-1.696,5.034,.153,4.113)
  for(let s of [-1,1]){
    b.box(0xda9a70,s*2.18,-.824,.07,.203,7.52,.363)
    b.box(0xffdfb4,s*2.18,2.761,.11,.349,.333,.385)
    for(let k=0;k<3;k++){
     let y=2.006-k*1.99
     b.box(0x63374b,s*2.474,y,-1.91,.143,1.52,.852)
     b.box(lamp,s*2.559,y,-1.91,.06,1.26,.718,-1)
    }
    b.box(0x304460,s*.951,-1.854,.068,1.436,2.72,.216)
    b.box(lamp,s*.951,-1.79,.188,1.164,2.2,.048,-1)
    b.box(0x754853,s*.951,-1.79,.229,.076,2.2,.053)
    b.glow(honey,s*.951,-1.51,.25,1.241,.42)
    b.line(brass,[s*1.72,2.52,.14],[s*1.72,1.94,.14],.014)
    b.cone(brass,s*1.72,1.84,.14,.169,.066,.16,7)
    b.cone(lamp,s*1.72,1.551,.14,.116,.146,.29,7,-1)
    b.cone(ink,s*1.72,1.51,.14,.124,.126,.053,7)
    b.glow(0xff9633,s*1.72,1.69,.22,1.467,.99)
  }
  for(let j=-8;j<9;j++){
   b.box(0x925749,.283*j,2.871,.082,.109,.25,.272)
   b.glow(lamp,.284*j,2.81-.13*cos(j*.84),.227,.214,.581)
  }
 }
const frontWindow=[lane(397)-2.972,-12.916,402.129,.528,1.115]
const homes=[[river(231)+6.92,-13.1,231,-.96,1.14],[river(302)-6.65,-13.16,302,1.14,1.18],[river(344)+6.8,-12.89,344,-.99,1.14],frontWindow]
function world(scene,m,R){
 const root=new T.Group();scene.add(root)
 const chunks=[],farR=random(2027)
 for(let i=-4;i<26;i++){
  const b=new Batch(),lo=i*20,hi=lo+20
  let pack=new T.Group();root.add(pack);chunks.push([lo,pack])
  for(let d=lo;d<hi;d+=2){
   let x=lane(d),X=lane(d+2),y=hill(d),Y=hill(d+2)
   for(let s of [-1,1]){
    let prev
    for(let r of [0,1.27,1.425,3.1,5.7,11,17,24,31,41,55,97]){
     const h=u=>hill(u)+slope(r,u)+(1-ease(120,141,u))*min(3,max(0,r-3))*(.39+.18*sin(.259*u+s*7+r))
     const q=[[x+s*r,h(d),-d],[X+s*r,h(d+2),-d-2]]
     if(prev)b.face(r===1.425&&i<7?0x6785ad:r<3.2?0x93b3de:0x7899c5,[prev[0],prev[1],q[1],q[0]],.838+.042*cos(d*.409+r),d<138?-4:0)
     prev=q
    }
   }
  }
  if(lo<140){
   runway(b,lo,hi,lane,hill)
   for(let s of [-1,1]){
    for(let j=0;j<20;j++){
     const d=R(lo,hi),r=j<6?R(4.4,8.25):R(8.25,29)
     if(d>128)continue
     const h=R(4.6,10.1),x=lane(d)+r*s
     b.at(x,hill(d)+.26,-d,R(0,tau))
     tree(b,h,R,j%7===0&&j<7,j<5)
    }
    b.at()
    for(let j=0;j<2;j++){
     const d=lo+j*10
     if(d>125)continue
     lantern(b,lane(d)+3.216*s,hill(d)+.046,-d,2.177,.871)
     let old
     for(let k=0;k<=12;k++){
      let u=d+k*10/12
      if(u>126)continue
      const p=[lane(u)+s*3.186,hill(u)+2.086-.738*sin(PI*k/12),-u]
      if(old)b.line(ink,old,p,.012,0,3)
      b.glow(k%3?lamp:honey,...p,.288,1.11);old=p
     }
    }
   }
  }else{
   b.at(0,-16.95,0)
   ribbon(b,lo,hi)
   const bridges=[161,202,246,279,319,367,392,420,451,482]
   for(let d of bridges.filter(t=>t>=lo&&t<hi)){
    b.at(river(d),-16.95,-d,-.13*cos(d*.09));bridge(b)
   }
   for(let s of [-1,1]){
    for(let j=0;j<3;j++){
     const d=lo+(j+.37)*20/3,x=river(d)+s*5.49
     b.at(0,-16.95,0)
     lantern(b,x,0,-d,2.187,.89)
     b.glow(0xffa457,x-s*2.408,.051,-d,.885,.55,-1,-1,3.416)
     for(let k=0;k<6;k++)b.glow(honey,x-s*R(1.99,3.5),.074,-d+R(-1.85,1.85),R(.18,.53),.97,-1,-1,.062)
    }
    for(let row=0;row<5;row++){
     const count=row<3?3:2
     for(let j=0;j<count;j++){
      let d=lo+(j+.5)*20/count+R(-.62,.62),x=river(d)+s*(R(9.16,10.41)+row*6.697)
      let special=d>409&&d<432&&row===0
      if(special||row===0&&homes.some(([cx,y,cd])=>abs(cd-d)<5.3&&abs(cx-x)<10))continue
      const scale=R(.878,1.177), phase=R()
      const lit=phase<(d>400?.19:.27)?-1:.114+.81*R()
      const lift=slope(abs(x-lane(d)),d)
      b.at(x,-16.95+lift,-d,-s*R(.21,1.16),scale,lit)
      const t=[180,235,268,309,353,383].some(u=>abs(u-d)<3.3)&&row===0
      if(t&&s<0&&!(d>225&&d<250)&&!(d>302&&d<327))tower(b)
      else if(t&&s<0)tree(b,11.06,R,true,true)
      else if(t&&s>0)tree(b,10.816,R,true,true)
      else if(R()<(row>2?.42:.107))tree(b,R(4.2,8.2),R,row===0)
      else {
       if(lift>.06)b.box(0x40547c,0,-1.45,0,3.713,3.23,3.434)
       house(b,R,row>=2)
      }
     }
    }
    for(let j=0;j<7;j++){
     let d=R(lo,hi),x=river(d)+s*(j<2?R(5.9,6.782):R(19,49))
     if(d>408&&d<432&&j<2||homes.some(([cx,y,cd])=>abs(cd-d)<5.11&&abs(cx-x)<6))continue
     b.at(x,-16.95+slope(abs(x-lane(d)),d),-d,R(0,2))
     tree(b,R(2.91,5.83),R,false)
    }
   }
   for(let side of [-1,1])for(let j=0;j<19;j++){
    const d=farR(lo,hi),r=farR(39,54),x=lane(d)+r*side,y=slope(r,d)
    b.at(x,-17.94+y,-d,farR(-.48,.48))
    const h=farR(4,9)
    b.cone(0x355682,0,0,0,h*.186,0,h,5)
    b.cone(0x739ac7,0,h*.27,0,h*.149,0,h*.73,5)
    if(j%4===0)b.glow(lamp,0,h*.27,1.3,1.429,1.244)
   }
   if(lo===420){
    b.at(lane(397)-10.912,-16.95,-427,.182,1.04);tower(b)
    b.at(lane(397)+10.741,-16.95,-419,0,1.21);tree(b,11.85,R,true,true)
    b.at(lane(397)-14.487,-16.95,-422,.38,.91,-1);house(b,R)
    b.at(lane(397)+9.325,-16.95,-428,-.18,.94,.53);house(b,R)
    for(let j=0;j<21;j++){
     let a=j*tau/21
     b.at(lane(397)+10.741,-16.95,-419)
     b.glow(lamp,sin(a)*3.84,.22,cos(a)*3.84,.69,1.35)
    }
   }
  }
  for(let [x,y,d,r,k] of homes)if(d>=lo&&d<hi){b.at(x,y,-d,r,k);valleyHouse(b,d,k)}
  b.ready(pack,m)
 }
 const life=valleyWindows(root,homes)
 const move=(d,h,x,t,snow,side,hello,mini)=>{
  root.position.set(-x,-h,d)
  life(t,d,snow,hello,side,m.full.uniforms.banks.value,mini)
  for(let [lo,o] of chunks)o.visible=lo<d+91&&lo+20>d-84
 }
 move.destination=life.destination
 return move
}
function cloudBank(scene,u,R){
 const rows=[],root=new T.Group();scene.add(root)
 for(let j=0;j<86;j++){
  let d=R(137,509),x=(j%2?-1:1)*R(16,64)
  rows.push([x,R(-10,-3),-d,R(11.4,24),R(1.2,5.7),R(0,10)])
 }
 let pos=[],uv=[],idx=[],info=[]
 for(const [x,y,z,w,h,a] of rows){
  let n=pos.length/3
  for(let i=0;i<4;i++){pos.push(x,y,z);info.push(w,h,a)}
  uv.push(-1,-1,1,-1,1,1,-1,1);idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 const o=mesh(root,geo([['position',3,pos],['uv',2,uv],['mode',3,info]],idx),shader(u,`
 attribute vec3 mode; varying vec2 Q; varying vec2 A;uniform float time;
 void main(){vec4 v=modelViewMatrix*vec4(position,1.);Q=uv;A=vec2(mode.z,1.-smoothstep(36.,83.,length(v.xyz)));
 v.xy+=uv*mode.xy;v.x+=2.36*sin(time*.13+mode.z);gl_Position=projectionMatrix*v;}`,`
 varying vec2 Q;varying vec2 A;uniform float wish;
 void main(){
 float y=Q.y+.16*sin(7.*Q.x+A.x)+.11*sin(17.*Q.x+A.x);
 float alpha=max(0.,1.-Q.x*Q.x-y*y);
 gl_FragColor=vec4(mix(vec3(.312,.413,.624),vec3(.861,.741,.792),smoothstep(-.56,.72,y)),alpha*alpha*.43*A.y*smoothstep(.015,.72,wish));}`,{depthWrite:false,transparent:true}))
 o.renderOrder=3
 return (d,h,x)=>root.position.set(-x,-h,d)
}
// Gilded sleigh. The cockpit is stationary relative to the user except for subtle spring motion.
function sleigh(scene,m){
 const b=new Batch(),cab=new T.Group()
 scene.add(cab)
 const shell=decor(cab,'coach')
 shell.material.roughness=.54
 for(let s of [-1,1]){
  b.glow(0xff984b,.728*s,1.126,-1.247,.431,.815)
  b.glow(0xffedab,.728*s,1.143,-1.244,.202,.676,-1,2)
 }
 b.glow(0xffc169,0,.85,-1.267,.193,.56)
 b.ready(cab,m)
 return cab
}
function reins(scene,cab,harness){
 const cables=[]
 for(let s of [-1,1]){
  const path=new T.CatmullRomCurve3([V(),V(0,0,-1),V(0,0,-2),V(0,0,-3)])
  const geo=new T.TubeGeometry(path,37,.009,6,false)
  const o=mesh(scene,geo,new T.MeshBasicMaterial({color:0xffbd54}))
  const p=geo.attributes.position
  cables.push((t,h)=>{
   let a=V(s*.616,1.053,-1.354).applyMatrix4(cab.matrix)
   let b=V(-s*.15,.81,.311).applyQuaternion(harness.quaternion).add(harness.position)
   const start=h?a.clone().lerp(h.pos,h.weight):a
   for(let i=0;i<12;i++){
    const u0=i/12,c=start.clone().lerp(a,u0)
    c.y-=(h?.weight||0)*sin(u0*PI)*(.056+.016*cos(t*3.07+(s>0?1:0)+.7*u0))
    let width=.0049+.0031*u0
    for(let j=0;j<7;j++){let u=tau*j/6;p.setXYZ(i*7+j,c.x+width*cos(u),c.y+width*sin(u),c.z)}
   }
   for(let i=0;i<=25;i++){
    let f=i/25,x=mix(a.x,b.x,f),y=mix(a.y,b.y,f)+sin(f*PI)*(-.144+.031*sin(t*5-f*7)-.213*sin(PI*ease(0,3.14,t))),z=mix(a.z,b.z,f)
    for(let j=0;j<7;j++){let u=tau*j/6;p.setXYZ((i+12)*7+j,x+.008*cos(u),y+.008*sin(u),z)}
   }
   p.needsUpdate=true
  })
 }
 return (t,links=[])=>{cab.updateMatrix();cables.forEach((fn,j)=>fn(t,links[j]))}
}
export function voyage(scene){
 const u=clockU(),m=materials(u),R=random(24121982)
 scene.background=new T.Color(0x152849)
 scene.add(new T.HemisphereLight(0xc1e6ff,0x5d76a8,1.64))
 const key=new T.DirectionalLight(0xffe3bd,1.82);key.position.set(6,10,-3);scene.add(key)
 const rim=new T.DirectionalLight(0x92e1ff,1.06);rim.position.set(-3,4,4);scene.add(rim)
 const mountains=sky(scene,u,R),move=world(scene,m,R),cloud=cloudBank(scene,u,R)
 const cab=sleigh(scene,materials({...u,coach:{value:true}})),harness=new T.Group();scene.add(harness)
 harness.rotation.y=PI
 const tether=reins(scene,cab,harness),bins=baskets(cab)
 const mini=keepsake(scene,cab,move.destination)
 const dust=new T.Group();scene.add(dust)
 const trails=snowTrails(dust,u,lane,flight,frontWindow)
 const shadow=mesh(scene,new T.PlaneGeometry(1.59,2.79),shader(u,
   `varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   `uniform float time;varying vec2 q;void main(){float a=max(0.,1.-dot(q,q));gl_FragColor=vec4(.135,.256,.46,a*a*.59*(1.-smoothstep(9.,11.6,time)));}`,
   {depthWrite:false,transparent:true}))
 shadow.rotation.x=-PI/2
 function step(t,dt,snow=0,calm=false,hands=[],clock=t,hello=-1){
  u.time.value=t;u.wish.value=sat(snow)
  const [d,h]=flight(t,calm),[ahead,H]=flight(t+.42,calm)
  let x=lane(d),bob=calm?.016:.045
  let amplitude=calm?.33:1,vertical=h+bob*sin(t*2.01)
  if(calm)vertical+=3.75*ease(20,25,t)*(1-ease(40,47,t))
  trails.tick(clock,d,vertical,x)
  cloud(d,vertical,x)
  bins(clock,t>21.2,hands)
  mountains.position.y=1.55-h*.23
  const steer=(lane(ahead)-x)*.39,tilt=max(-.173,min(.166,(H-h)*.052))
  cab.rotation.z=amplitude*(-.033*steer+.006*sin(t*2.1))
  cab.rotation.x=amplitude*(tilt*.46+.0075*sin(t*3.05)+.056*sin(PI*ease(1.83,3.95,t))-.026*sin(PI*ease(.33,1.88,t)))
  cab.position.y=-.205+.01*sin(t*2.49)*amplitude-.135*ease(15,18,t)*(1-ease(20,24,t))*amplitude
  const wait=ease(42,47.84,t),headstart=(1-calm)*sin(PI*ease(0,3.84,t))
  harness.position.set(steer*.67+.086*sin(t*1.26)+wait*.593,.092+amplitude*(tilt*1.42+.057*sin(t*4.62)),-4.48+.092*cos(t*2.18)+headstart*.587-wait*.308)
  harness.rotation.set(-tilt*amplitude,PI-1.22*wait,steer*.076*amplitude,'YXZ')
  move(d,vertical,x,clock,snow,trails.state.side,hello,mini)
  shadow.visible=t<11.6
  shadow.position.set(harness.position.x,-vertical+.018,harness.position.z)
 }
 step(0,0,0,false)
 return {step,harness,tether,mini,send:trails.send,reset(){trails.reset();mini.reset()},status:()=>({...trails.info(),banks:u.banks.value.toArray()})}
}
