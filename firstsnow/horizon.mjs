// Receding silhouettes in blue gouache. Separate geometry for every ridge:
// the overlapping sweeps open up into a low coastal horizon down the route.
const {cos,sin,abs,PI,floor,pow,max,min,exp,sqrt}=Math, tau=2*PI
function sat(v){return max(0,min(1,v))}
function smooth(v){v=sat(v);return v*v*(3-2*v)}
function mix(a,b,t){return a+(b-a)*t}
export function ridges(b){
 let x=10301
 const rand=()=>((x=16807*x%2147483647)/2147483647)
 const wave=(n)=>{
  let knots=Array.from({length:n},()=>2*rand()-1)
  return a=>{let k=(a/tau+3)*n,p=floor(k);return mix(knots[p%n],knots[(p+1)%n],smooth(k-p))}
 }
 const coast=wave(13)
 for(let l=0;l<5;l++){
  let count=817-l*43
  const r=87-3.3*l,loops=[wave(24+l),wave(51-l),wave(108+l*3),wave(209+l),wave(486-l)]
  const H=a=>{
    let g=1.-Math.abs(cos(a*1.75+.053*l))
    let airy=smooth((abs(sin(.5*a))-.038)/.2)
    let q=loops[0](a)*3.1+loops[1](a)*1.13+loops[2](a)*.523+loops[3](a)*.273+loops[4](a)*.082
    let peak=(2.4+1.683*cos(a*9+l)+6*g+1.364*coast(a)+q)*(1.-.118*l)
    return (l<2?.89:1.4)+peak*(.127+.873*airy)-l*2.74
  }
  let rv=[0x9395b8,0x6c7fa4,0x515f89,0x384d73,0x2a4166][l],sun=[0xc3afc6,0x9d99b6,0x727b9c,0x415780,0x314969][l]
  function point(j){
   let a=(j%count)*tau/count,h=H(a)
   const pt=(s,r,y)=>[r*sin(s),y,-r*cos(s)]
   const cut=(.146+.724*(1.-abs(loops[2](a)))+.309*abs(loops[3](a)))*(.82+.35*cos(13.*a+l))
   let y=smooth((h-1.95)/7.5)*(1.-l*.19)
   let lo=-13.542-l*.84+1.31*sin(a*7.6+PI*l)
   return [pt(a,r,h),pt(a+.0011,r-.34,h-cut*y),pt(a+.0131,r-1.04,mix(h,lo,.211)),pt(a+.0188,r-1.65,lo),pt(a+.017,r-1.95,-57.4)]
  }
  let prev=point(0)
  for(let j=1;j<=count;j++){
   const a=(j+.5)*tau/count,p=point(j)
   const f=sat(.5+.46*(H(a+.017)-H(a-.017))+.061*loops[0](a))
   const k=.879+.175*f+.027*cos(a*11)
   if(l<3)b.face(sun,[prev[0],p[0],p[1],prev[1]],.934+.18*f,l+1)
   b.face(rv,[prev[l<3?1:0],p[l<3?1:0],p[2],prev[2]],k,l+1)
   b.face(rv,[prev[2],p[2],p[3],prev[3]],.93+.052*f,l+1)
   if(l===4)b.face(rv,[prev[3],p[3],p[4],prev[4]],1,l+1)
   prev=p
  }
 }
 // Flecks of harbour light. Lens-sized clusters are geometry, not an environment picture.
 for(let i=0;i<59;i++){
   const arc=rand()*tau,Y=-6.96-4.1*rand()+cos(arc*6.0)*1.08
   const r=70.201
   for(let j=0;j<26;j++){
     const a=arc+(rand()-.5)*(.118+.126*rand()),u=cos(a),v=sin(a)
     const p=[v*r,Y+.76*sin(a*37)+.964*rand()-.069*j,-u*r]
     const t=.038+.12*pow(rand(),4),w=t*(.915+.867*rand())
     b.face(j%5?0xf6bd7f:0xc4dbf0,[[p[0]-w*u,p[1]+.21*t,p[2]-w*v],[p[0],p[1]+t,p[2]],[p[0]+w*u,p[1]-.17*t,p[2]+w*v],[p[0],p[1]-t,p[2]]],1,7+rand())
   }
 }
}
// The brush follows a fold in the ground rather than screen pixels.
const common=String.raw`
vec3 shore(vec3 at,vec3 paint,float band,vec2 tooth){
 float y=at.y;
 float a=atan(at.x,-at.z);
 float stroke=.59*tooth.x+.41*tooth.y;
 float gap=y+.487*sin(15.*a+band)+.32*sin(a*31.)+stroke*2.45;
 float sun=.64+.36*cos((a-.374)*4.);
 float veil=(1.-smoothstep(-13.,3.,gap));
 vec3 mist=mix(vec3(.26,.333,.49),vec3(.469,.502,.653),smoothstep(-14.,2.,gap));
 mist+=vec3(.123,.053,.033)*sun;
 vec3 rise=mix(paint,mist,.15+.142*sun+.427*veil);
 rise+=vec3(.125,.082,.037)*sun*(1.-smoothstep(0.,8.,abs(gap+1.3)));
 rise+=vec3(.12,.085,.141)*exp(-abs(gap+5.1)*.49);
 rise+=vec3(.084,.097,.133)*stroke;
 rise=mix(rise,vec3(.261,.353,.536),1.-smoothstep(-30.,-15.,gap));
 if(band>6.5)rise=mix(rise,paint,.43+.45*fract(band));
 return rise;
}
`
export const horizonV=`
attribute vec4 tint;
varying vec4 hue;
varying vec3 orig;
void main(){
 hue=tint;orig=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`
export const horizonF=common+`
uniform sampler2D linen;
uniform float wish;
varying vec4 hue;
varying vec3 orig;
void main(){
 vec2 st=vec2(atan(orig.x,-orig.z)*2.546479,orig.y*.114);
 vec2 tooth=vec2(texture2D(linen,st).r,texture2D(linen,st*.5).r)-.5;
 gl_FragColor=vec4(shore(orig,hue.rgb,hue.a,tooth)*mix(vec3(.128,.168,.274),vec3(1.),smoothstep(.0,.86,wish)),1.);
}
`
export const horizonGodot=`shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled;
uniform sampler2D linen:repeat_enable,filter_linear_mipmap;
uniform float wish;
varying vec3 orig;
varying vec4 hue;
void vertex(){
 orig=VERTEX;
 hue=vec4(COLOR.rgb,UV2.x);
}
`+common+`
void fragment(){
 vec2 st=vec2(atan(orig.x,-orig.z)*2.546479,orig.y*.114);
 vec2 tooth=vec2(texture(linen,st).r,texture(linen,st*.5).r)-.5;
 ALBEDO=shore(orig,hue.rgb,hue.a,tooth)*mix(vec3(.128,.168,.274),vec3(1.),smoothstep(.0,.86,wish));
}
`
