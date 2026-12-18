shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never,fog_disabled;
uniform float clock=0.;
uniform float strength=0.;
varying float a;
varying vec3 c;
void vertex(){
 vec4 pt=MODELVIEW_MATRIX*vec4(0.,0.,0.,1.);
 vec3 seed=INSTANCE_CUSTOM.xyz;
 float t=seed.y*35.;
 float f=1.-smoothstep(strength*9.8-.63,strength*9.8+.13,seed.x*9.);
 a=(.84+.16*sin(clock*3.+t))*f;
 c=mix(vec3(1.,.467,.145),vec3(1.,.959,.716),seed.z);
 pt.xy+=VERTEX.xy*(.157+.482*seed.z);
 POSITION=PROJECTION_MATRIX*pt;
}
void fragment(){
 vec2 p=abs(UV*2.-1.);
 float r=dot(p,p);
 float x=max(0.,1.-r);
 float g=.16*x*x*x+.392*max(0.,1.-r*9.)+max(0.,1.-r*72.)*.94;
 g+=x*x*.38*max(0.,1.-min(p.x,p.y)*65.);
 ALBEDO=c; ALPHA=clamp(g*a,0.,1.);
}
