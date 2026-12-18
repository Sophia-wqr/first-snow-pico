shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled,blend_add,depth_draw_never;
uniform float snow=0.;
uniform bool coach=false;
uniform vec2 banks;
uniform vec4 throws[7];
float delivery(vec3 p){
 float top=0.;
 if(p.z< -134.){
  for(int i=0;i<7;i++){
   vec4 g=throws[i];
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
varying vec2 q;
varying vec4 c;
varying float sharp;
void vertex(){
 vec4 pt=MODELVIEW_MATRIX*vec4(VERTEX,1.);
 q=sign(UV);sharp=UV2.y;
 float depth=-pt.z;
 if(sharp<-.5)pt+=MODELVIEW_MATRIX*vec4(UV.x,0.,UV.y,0.);
 else pt.xy+=UV;
 float fade=1.-smoothstep(49.,88.,depth);
 float lit=coach?1.:glowing(UV2.x,street(VERTEX,snow,delivery(VERTEX)),VERTEX);
 c=vec4(COLOR.rgb,fade*lit);
 POSITION=PROJECTION_MATRIX*pt;
}
void fragment(){
 float rr=dot(q,q),a=max(0.,1.-rr);
 float g=a*a*a;
 if(sharp>0.){
   g=g*.246+max(0.,1.-rr*7.)*.36+max(0.,1.-rr*68.)*.66;
   if(sharp>1.5){vec2 u=abs(q);g+=max(0.,1.-min(u.x,u.y)*85.)*a*a*.49;}
 }
 ALBEDO=c.rgb;ALPHA=c.a*g;
}
