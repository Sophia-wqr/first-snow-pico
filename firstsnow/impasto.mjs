// A tileable dry-brush height field. The marks stay attached to the surface in stereo.
import * as T from 'three'
import {V,TAU,paint,rng,group,halo,sprite,glint,PI,batch,orb,sparkles,add} from './kit.mjs'
export const linen=paint(768,768,(c,w,h)=>{
 const rand=rng(2612)
 c.fillStyle='#888888';c.fillRect(0,0,w,h)
 for(let k=0;k<3;k++){
  for(let j=0;j<[2000,11700,34500][k];j++){
   const x=rand()*w,y=rand()*h,l=[117,43,10][k]*(.23+rand()*.82),d=[29,10,3][k]*(.16+rand()*.94)
   const a=-.12+.16*Math.sin(y*TAU/h*5+x*TAU/w)+.18*(rand()-.5)
   const v=Math.trunc(15+rand()*230)
   c.fillStyle='rgb('+v+','+v+','+v+')'
   c.globalAlpha=([.47,.38,.27][k])*(.64+rand()*.42)
   for(let i of x<130?[x,x+w]:x>w-130?[x,x-w]:[x])
    for(let b of y<78?[y,y+h]:y>h-78?[y,y-h]:[y]){
     c.save();c.translate(i,b);c.rotate(a)
     c.beginPath();c.moveTo(0,-d*.2);c.lineTo(l*.61,-d*.44);c.lineTo(l*.53,-d*.25);c.lineTo(l*.99,-d*.15)
     c.lineTo(l*.86,d*.35);c.lineTo(l*.59,d*.42);c.lineTo(l*.83,d*.22);c.lineTo(l*.02,d*.19);c.closePath();c.fill()
     c.fillRect(-l*.04,-d*.28,l*.31,.67);c.fillRect(l*.24,d*.37,l*.7,.64);c.restore()
    }
  }
 }
})
linen.wrapS=linen.wrapT=T.RepeatWrapping;linen.colorSpace=T.NoColorSpace
export const skyPaint=String.raw`
varying vec3 v; uniform vec3 sun; uniform float night,clock,awakening;
uniform sampler2D linen;
float hash(vec2 t){return fract(sin(dot(t,vec2(43.75,111.19)))*43758.54);}
float brush(vec2 p){return texture2D(linen,p).r-.50;}
void main(){
 vec3 d=normalize(v);
 float a=length(d-sun);
 float h=d.y;
 vec2 uv=vec2(atan(d.x,-d.z)*.15915494,asin(clamp(h,-1.,1.))*.3183099);
 uv.y+=sin(uv.x*25.1327+1.7)*.016+cos(uv.x*43.9823-1.9)*.007;
 float b=brush(uv*vec2(8.,4.)),m=brush(uv*vec2(27.,13.));
 float broad=brush(uv*vec2(3.,1.63));
 float dy=h+.11*broad+.027*b;
 // Silvery brush on a clear cobalt ground, with one small wax-yellow moon.
 vec3 c=mix(vec3(.242,.327,.536),vec3(.184,.266,.477),smoothstep(-.096,.15,dy));
 c=mix(c,vec3(.11,.169,.361),smoothstep(.096,.65,dy));
 c=mix(c,vec3(.066,.103,.251),smoothstep(.49,.941,h));
 c+=vec3(.009,.024,.032)*exp(-11.*abs(h-.412-.117*sin(d.x*3.+clock*.029)+.062*b));
 c+=vec3(.049,.047,.051)*exp(-a*a*13.);
 c+=vec3(.112,.089,.042)*exp(-a*a*209.);
 float mu=atan(d.y-sun.y,d.x-sun.x);
 vec2 px=vec2(mu*.9549297,a*6.);
 float churn=brush(px)+.54*brush(px*vec2(2.,1.61));
 float r=a+.003*churn+.0005*sin(mu*11.)+.00037*cos(mu*5.);
 c+=vec3(.058,.052,.079)*b+vec3(.041,.055,.085)*m+vec3(.051,.052,.071)*broad;
 c+=vec3(.184,.143,.062)*exp(-174.*abs(r-.0249));
 c=mix(c,vec3(.979,.885,.607)+.143*churn,1.-smoothstep(.0228,.0257,r));
 vec2 sp=vec2(uv.x*637.,uv.y*319.);
 float s=hash(floor(sp));vec2 delta=fract(sp)-.5;
 float r2=length(delta);
 float stars=(1.-smoothstep(.013,.102,r2))*step(.966,s)*(.59+.17*sin(clock*1.16+s*564.));
 stars+=step(.998,s)*(.21*exp(-6.*r2)+.57*(1.-smoothstep(.01,.043,min(abs(delta.x),abs(delta.y))))*exp(-4.*r2));
 c+=mix(vec3(.73,.88,1.),vec3(1.,.792,.476),s*.76)*stars*smoothstep(-.029,.179,h)*smoothstep(.067,.16,a);
 // Keep the sky empty until the last clump of snow has fallen.
 vec3 emptySky=vec3(.009,.016,.039)+vec3(.009,.017,.028)*(.5+.5*cos(2.1*h)+broad*.27);
 c=mix(emptySky,c,smoothstep(.012,.68,awakening));
 gl_FragColor=vec4(c,1.);
}`
// A few connected winter grass silhouettes in the near field.
export function undergrowth(parent){
 let b=batch(),rand=rng(291718),heads=[]
 for(let j=0;j<156;j++){
  let side=rand()<.5?1:-1,x=side*(1.45+rand()*10.4),z=5.4-rand()*18
  if(z>-4&&Math.abs(x)<2.27||z<-6&&Math.abs(x)<3)continue
  let scale=.38+.75*rand()
  for(let k=0;k<5;k++){
   let p=V(x+(rand()-.5)*.29,-.024,z+(rand()-.5)*.3),q=p.clone().add(V((rand()-.5)*.21,(.14+rand()*.29)*scale,(rand()-.5)*.17))
   let m=p.clone().lerp(q,.64);m.x-=.031*scale
   let c=rand()<.71?0x596081:0x977575
   b.tube(p,m,.0071,.0048,c,3);b.tube(m,q,.0048,.0032,c,3)
   if(rand()<.43){b.tube(q,q.clone().add(V(.003,.026,.001)),.007,.002,0xceb184,3);heads.push(q.x,q.y,q.z)}
  }
 }
 b.mesh(parent,new T.MeshBasicMaterial({vertexColors:true}));let flecks=sparkles(parent,heads,0xffcf84,.078,halo);flecks.material.opacity=.32
}
