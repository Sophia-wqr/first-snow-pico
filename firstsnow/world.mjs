import {depth,cottages} from './cottages.mjs'
import * as T from 'three'
import {V,PI,TAU,sat,smooth,rng,add,batch,box,orb,cone,gem,glint,halo,group,sparkles,shadow,sprite} from './kit.mjs'
const {sin,cos,pow,abs,max,min}=Math, C=c=>new T.Color(c)
import {treeline} from './evergreen.mjs'
import {linen,skyPaint,undergrowth} from './impasto.mjs'
export function winter(scene,land){
 const glow={value:0},dusk={value:1}
 const rand=rng(5581),night={value:0},clock={value:0},sun={value:V(.49,.19,-1).normalize()}
 scene.fog=new T.FogExp2(0xf6f9fa,.053)
 const sky=add(scene,new T.Mesh(new T.SphereGeometry(72,48,28),new T.ShaderMaterial({
  uniforms:{night,clock,sun,awakening:glow,linen:{value:linen}},side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 v;void main(){v=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader: skyPaint
 })));sky.renderOrder=-20
 let hemi=add(scene,new T.HemisphereLight(0xf1f1ff,0x809acb,2.17)),key=add(scene,new T.DirectionalLight(0xffedcf,1.47),5,5.7,1.2),rim=add(scene,new T.DirectionalLight(0xcbe7ff,.7),-4,.7,-4.8)
 const plain=new T.PlaneGeometry(104,104,91,91);plain.rotateX(-PI/2)
 let p=plain.attributes.position,cols=[]
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),z=p.getZ(i),l=Math.hypot(x,z),h=smooth((l-7)/17)
  p.setY(i,depth(x,z))
  let q=.938+h*.04+.017*sin(.37*x+.52*z)
  cols.push(q*.91,q*.956,q)
 }
 plain.computeVertexNormals();plain.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 let earth=add(land,new T.Mesh(plain,new T.MeshBasicMaterial({vertexColors:true})))
 earth.material.onBeforeCompile=s=>{
   s.uniforms.linen={value:linen};s.uniforms.glow=glow;s.uniforms.dusk=dusk
   s.vertexShader='varying vec3 p;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\np=position;')
   s.fragmentShader='varying vec3 p; uniform sampler2D linen;uniform float glow,dusk;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 v=p.xz;
   v.y+=.51*sin(v.x*.67+v.y*.28)+.27*sin(v.y*.53)+.081*cos(v.x*1.18+v.y*.35);
   float b=texture2D(linen,v*vec2(.116,.087)).r-.5;
   float c=texture2D(linen,v*vec2(.046,.057)).r-.5;
   float e=texture2D(linen,v*vec2(.531,.498)).r-.5;
   float f=fract(sin(dot(floor(p.xz*712.),vec2(167.,94.)))*5833.);
   vec3 lake=vec3(.071,.217,.352);
   vec3 deep=vec3(.013,.052,.129);
   float moon=exp(-.19*pow(abs(p.x+.247*p.z+.087+c*2.1),2.));
   float shadow=.15*cos(v.y*.88+v.x*.4)+.68*c+.087*cos(v.x+v.y*1.53);
   vec3 layer=mix(deep,lake,clamp(.32+shadow+moon*.58+.31*b+e*.206,0.,1.1));
   layer+=vec3(.024,.035,.042)*moon*(.7+b+.48*c);
   float g=sin(.44*p.x+.07*p.y-.11*p.z+c*.34);
   layer*=1.-(.419-.226*glow)*smoothstep(.325,.77,g)*smoothstep(2.,11.,length(p.xz));
   layer+=vec3(.014,.052,.081)*clamp(.69+shadow,.0,1.);
   float near=1.-smoothstep(0.,9.,length(p.xz-vec2(.06,-2.55)));
   layer+=dusk*near*vec3(.021,.031,.047);
   vec3 shine=vec3(1.,.67,.32)*glow*exp(-.029*dot(p.xz+vec2(0.,12.),p.xz+vec2(0.,12.)));
   layer+=shine*(.17+b*.26+e*.094)+.16*step(.997,f)*near;
   float pool=1.-smoothstep(1.06,6.33,length((p.xz-vec2(.33,-2.39))*vec2(1.,.81))+.43*b+.31*c);
   float path=exp(-.32*pow(abs(v.x+.37*c),2.))*(1.-smoothstep(4.,14.,abs(v.y)));
   float beam=.49*pool+.20*path;
   vec3 dark=vec3(.0014,.00263,.00557)+layer*(beam*beam)+vec3(.0014,.003,.006)*pool;
   outgoingLight=mix(dark,layer,smoothstep(.0,.611,glow));
   #include <opaque_fragment>`)
 }
 const firstProp=land.children.length
 undergrowth(land)
 const birch=batch(),wood=C(0x17162c)
 function branch(a,phi,tilt,r,h,n){
  let b=a.clone().add(V(sin(phi)*sin(tilt),cos(tilt),cos(phi)*sin(tilt)).multiplyScalar(h))
  birch.tube(a,b,r,r*.57,wood,5)
  if(n>0){branch(b,phi+rand()-.46,tilt*.9+.055*(rand()-.55),r*.74,h*.71,n-1)
   branch(b,phi+(rand()>.5?1:-1)*(.55+1.15*rand()),tilt*.84+.26+rand()*.42,r*.57,h*(.43+.37*rand()),n-1)
  }
 }
  for(let [x,z,k] of [[-4.93,-20.8,1.02],[-3.184,-21.3,1.17],[-8.911,-22.2,1.126],[1.063,-23.88,1.021],[1.967,-27.531,1.266],[8.356,-20.18,1.112],[-9.5,-10,.87],[8.5,-9,.86],[-6.4,-13,.53],[6.87,-13,.54],[8,0,.86],[-10,1,.87],[-2.8,9,.91],[12,-3,1]]){
   branch(V(x,-.25,z),0,.04,.092*k,k*2.45,7)
 }
 let woods=treeline(land),twigs=birch.mesh(land,new T.MeshBasicMaterial({vertexColors:true}))
 const {house:homes,wall:chalet,glass:windows,gleam}=cottages(land)
 const dust=[]
 for(let j=0;j<1750;j++)dust.push((rand()-.5)*27,.015+rand()*.008,(rand()-.6)*27)
 const d=sparkles(land,dust,0xffffff,.041,glint)
 const environment=land.children.slice(firstProp)
 let snow=weather(scene,1100,18,12)
 const fogDay=C(0xf8faf9),fogNight=C(0x243963),nightBase=C(0x587198)
 function step(t,n,storm,portrait,lights,phase,walk){
   clock.value=t;night.value=n;sky.position.y=0
   const near=phase==='cover'||phase==='pet'||phase==='lift'||phase==='hug'
   glow.value=lights;dusk.value=near?1:0
   sun.value.set(portrait?-.183:.314,portrait?.123:.369,-1).normalize()
   earth.material.color.set(0xffffff).lerp(nightBase,n)
   const wake=smooth(lights/.63)
   for(const prop of environment)prop.visible=lights>.001
   woods.material.color.setScalar((.556+.583*lights)*wake*wake)
   twigs.material.color.setHex(0x7c6b8f).multiplyScalar(wake*wake)
   scene.fog.color.setHex(0x050811).lerp(fogNight,wake*wake);scene.fog.density=.029+.001*lights
   hemi.intensity=1.19+.09*lights;key.intensity=1.62+.21*lights;rim.intensity=1.47-.28*lights
   homes.visible=lights>.001
   const duskLight=smooth(lights*1.58)
   homes.position.y=0.
   chalet.material.color.setRGB(.113+.75*duskLight,.269+.624*duskLight,.427+.49*duskLight).multiplyScalar(wake*wake)
   chalet.material.fog=true
   windows.material.color.setScalar(.015+.858*lights)
   gleam.material.opacity=.524*lights
   snow(t,smooth(storm/1.55)*(.31+lights*.35+Math.min(1,storm*.6)*(1-lights)*.47),storm);d.material.opacity=.25*wake
 }
 return step
}
export function weather(scene,num,L,H){
 let rand=rng(4835),a=[],p=[]
 for(let i=0;i<num;i++){a.push((rand()-.5)*L,rand()*H,(rand()-.65)*L);p.push(rand())}
 const g=new T.BufferGeometry(),time={value:0},density={value:1},velocity={value:0}
 g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('seed',new T.Float32BufferAttribute(p,1))
 const mat=new T.ShaderMaterial({uniforms:{time,density,velocity,wh:{value:new T.Vector2(L,H)}},transparent:true,depthWrite:false,
 vertexShader:`uniform float time,density,velocity;uniform vec2 wh;attribute float seed;varying float alpha;
 void main(){vec3 q=position;float k=fract(seed*432.4);q.x+=.23*sin(time*.63+seed*167.)+.53*sin(time*.24+k*54.);
 q.y=mod(q.y-time*(.19+.36*k)-velocity*(1.+.25*k),wh.y);
 vec4 m=modelViewMatrix*vec4(q,1.);
 gl_Position=projectionMatrix*m;gl_PointSize=clamp((10.+23.*k)/(-m.z),1.2,19.);
 alpha=.82*smoothstep(.28,1.45,-m.z)*smoothstep(0.,.45,q.y)*smoothstep(0.,.145,density-seed);}`,
 fragmentShader:`varying float alpha;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.99,.97,alpha*(1.-smoothstep(.19,.5,r)));}`})
 let cloud=add(scene,new T.Points(g,mat));cloud.frustumCulled=false
 return(t,n,wind)=>{time.value=t;density.value=n;velocity.value=wind;cloud.visible=n>.005}
}
export function motes(scene){
 const count=2200,g=new T.BufferGeometry(),pos=new Float32Array(count*3),dots=[],cs=new Float32Array(count*3)
 pos.fill(500)
 const p=new T.BufferAttribute(pos,3),col=new T.BufferAttribute(cs,3);g.setAttribute('position',p);g.setAttribute('color',col)
 const layer=add(scene,new T.Points(g,new T.PointsMaterial({size:.038,map:halo,vertexColors:true,transparent:true,depthWrite:false})))
 layer.frustumCulled=false;let idx=0
 function burst(pt,num,vel,gold=false,gravity=2,life=.9,up=.3){
   for(let i=0;i<num;i++){
    let j=idx++%count,c=gold?C(0xffcd71):C(Math.random()>.26?0xf9fcff:0xc1d6e7)
    col.setXYZ(j,c.r,c.g,c.b)
    let v=V(Math.random()-.5,Math.random()-.5+up,Math.random()-.5).multiplyScalar(vel)
    dots[j]={v,x:pt.clone(),a:0,g:gravity,life:(.51+Math.random()*.5)*life}
   }
   col.needsUpdate=true
 }
 function step(dt){for(let j=0;j<dots.length;j++){
   let d=dots[j];if(!d)continue;d.a+=dt;d.v.y-=d.g*dt;d.x.addScaledVector(d.v,dt)
   if(d.a>d.life||d.x.y<0){dots[j]=null;p.setXYZ(j,500,500,500)}
   else p.setXYZ(j,d.x.x,d.x.y,d.x.z)
 }p.needsUpdate=true}
 return {step,burst,clear(){pos.fill(500);p.needsUpdate=true;dots.length=idx=0}}
}
