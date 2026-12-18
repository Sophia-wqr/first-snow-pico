// One set of material functions shared by WebGL and the PICO renderer.
// Positions are local metres. Brush marks never move with the viewer.
export const trace=String.raw`
float discover(vec3 a, float progress){
 float record=-9.0;
 float along=0.64+0.34*smoothstep(0.22,0.79,progress);
 for (int n=0;n<11;n++){
  vec4 mark=strokes[n];
  if (mark.w>0.0001){
   vec3 gap=a-mark.xyz;
   float dr=length(gap*vec3(0.87,1.06,0.59));
   float spread=mark.w*along;
   float plume=spread*1.16-dr;
   record=max(record,plume);
  }
 }
 return record;
}`
export const pigment=String.raw`
vec3 branches(vec3 p, vec3 n, vec3 leaf, float touch, float progress, float fall, float light){
 vec2 region=p.xz*vec2(0.36,0.26)+p.y*vec2(0.46,0.68);
 float fine=texture2D(linen,region*3.17).r-0.5;
 float broad=texture2D(linen,region).r-0.5;
 float height=p.y*0.1176;
 float edge=0.059*sin(p.x*14.7+2.38*sin(5.7*p.y)+p.z*10.3);
 float rim=0.17*sin(p.x*6.37+p.z*4.23+0.52*p.y)+0.12*cos(4.0*p.x-4.9*p.y);
 float noiseSum=rim+edge+fine*0.44+broad*0.76;
 float eager=smoothstep(0.096,0.48,progress);
 float band=(progress*8.91-1.15)-p.y+0.029-1.43*(1.0-eager);
 band-=0.37*sin(1.95*p.x-1.47*p.z+p.y);
 band+=2.65*smoothstep(0.89,1.0,progress);
 float level=max(band,touch+0.091*rim);
 float cover=level+noiseSum;
 if(cover<0.0)discard;
 float side=clamp(0.5+0.5*dot(n,normalize(vec3(0.71,1.05,0.263))),0.0,1.0);
 float tip=clamp(length(p.xz)/max(0.3,3.55-0.33*p.y),0.0,1.0);
 float sun=side*side*0.47+side*0.23+0.14*tip+0.06*height+0.09;
 float grain=broad*0.191+fine*0.072;
 vec3 powder=mix(vec3(0.272,0.388,0.589),vec3(0.974,0.975,1.),clamp(sun+grain,0.0,1.0));
 powder+=vec3(.036,.026,.001)*max(n.x,.0)*sun;
 powder+=vec3(.09,.105,.127)*(1.0-smoothstep(0.0,0.26,cover));
 float breakOff=fall*1.29 + height - .977 + broad*.14+fine*.076+edge*.26;
 float melt=smoothstep(0.015,0.212,breakOff);
 vec3 c=mix(leaf,vec3(0.102,0.176,0.252),.14)*(0.49+0.53*side+0.12*tip+.23*height+grain);
 float bounce=smoothstep(-0.22,0.05,light-height);
 c+=vec3(.033,.053,.077)*(.31+.61*side);
 c+=vec3(.072,.04,.009)*bounce*(.41+.39*side+grain*1.7);
 c+=vec3(.096,.107,.12)*smoothstep(.754,.995,n.y+grain)*.6;
 return mix(powder,c,melt);
}`
export const shed=String.raw`
vec3 tumble(vec3 pos,vec3 center,float noiseSeed,float fall){
 float t=.5-sin(asin(clamp(1.-2.*fall,-1.,1.))/3.);
 float level=1.0-clamp(center.y/8.5,0.,1.);
 float launch=.5-sin(asin(clamp(1.-2.*level*.769,-1.,1.))/3.);
 float age=4.77*(t-launch-.096*noiseSeed+.032);
 float activeAge=max(age,0.);
 float size=smoothstep(-.06,.06,age)*(1.-smoothstep(.85,1.,fall));
 float drift=activeAge*(.21+.84*noiseSeed);
 vec3 axis=normalize(vec3(center.x,.08,center.z+0.04));
 vec3 move=vec3(0.,(.44+noiseSeed*.81)*activeAge-4.89*activeAge*activeAge,0.)+axis*drift;
 move+=vec3(sin(43.*noiseSeed+drift),0.,cos(120.*noiseSeed-drift))*(.026+drift*.45);
 float s=sin(activeAge*(4.22+noiseSeed*6.7)),c=cos(activeAge*(4.22+noiseSeed*6.7));
 vec3 v=pos-center;
 v.yz=vec2(c*v.y-s*v.z,s*v.y+c*v.z);
 size*=smoothstep(.01,.185,center.y+move.y);
 vec3 location=center+move;
 location.y=max(location.y,.042);
 return location+v*size;
}`
export const firWebVert=String.raw`
uniform vec4 strokes[11];uniform float revealed;
varying vec3 P,N,C;varying float touch;
__TRACE__
void main(){
 P=position;N=normal;C=sqrt(max(color,vec3(0.0)));
 touch=discover(position,revealed);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}
`.replace('__TRACE__',trace)
export const firWebFrag=String.raw`
uniform sampler2D linen; uniform float revealed,drop,hot;
varying vec3 P,N,C;varying float touch;
__PIGMENT__
void main(){
 gl_FragColor=vec4(branches(P,normalize(N),C,touch,revealed,drop,hot),1.);
}
`.replace('__PIGMENT__',pigment)
export const shedWebVert=String.raw`
attribute vec4 parcel;
varying float shine;
uniform float drop;
__SHED__
void main(){
 vec3 v=tumble(position,parcel.xyz,parcel.w,drop);
 shine=.73+.17*normal.y+.113*parcel.w;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
}
`.replace('__SHED__',shed)
export const shedWebFrag=String.raw`
varying float shine;
void main(){gl_FragColor=vec4(vec3(shine,shine+.061,shine+.093),1.);}
`
export const godotFir=String.raw`shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled;
uniform vec4 strokes[11];
uniform int hit_count=0;
uniform float progress=0.;
uniform float fall=0.;
uniform float light=0.;
uniform sampler2D linen:repeat_enable,filter_linear_mipmap;
varying vec3 aPos;
varying vec3 aNormal;
varying float aTrace;
__TRACE__
__PIGMENT__
void vertex(){
 aPos=VERTEX;
 aNormal=NORMAL;
 aTrace=discover(VERTEX,progress);
}
void fragment(){
 ALBEDO=branches(aPos,normalize(aNormal),COLOR.rgb,aTrace,progress,fall,light);
}
`.replace('__TRACE__',trace.replaceAll('progress','factor')).replace('__PIGMENT__',pigment.replaceAll('texture2D','texture').replaceAll('progress','advance').replaceAll('fall','levelDown').replaceAll('light','lamps'))
export const godotShed=String.raw`shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled;
uniform float sweep=0.;
varying float shine;
__SHED__
void vertex(){
 vec3 center=vec3(UV.x,UV2.x,UV.y);
 VERTEX=tumble(VERTEX,center,UV2.y,sweep);
 shine=.73+.17*NORMAL.y+.113*UV2.y;
}
void fragment(){ALBEDO=vec3(shine,shine+.061,shine+.093);}
`.replace('__SHED__',shed)

