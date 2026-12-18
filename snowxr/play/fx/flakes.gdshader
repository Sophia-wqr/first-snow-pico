shader_type spatial;
render_mode unshaded,blend_mix,cull_disabled,depth_draw_never,fog_disabled;
uniform float clock=0.;
uniform float strength=.2;
uniform float speed=0.;
uniform float depth=11.;
uniform float size=.019;
uniform float flurry=0.;
uniform float width=18.;
uniform float height=11.;
varying float a;
varying vec3 c;
void vertex(){
 vec4 seed=INSTANCE_CUSTOM;
 float t=clock*(.39+seed.w*.64);
 float x=(seed.x-.5)*width+sin(t*.5+seed.y*12.)*.37+flurry*(1.1+seed.w)*sin(seed.z*342.)*3.;
 float y=mod(seed.y*height-t-flurry*6.5,height)-.25;
 float z=mod(seed.z*depth+speed,depth)-depth*.73;
 vec4 v=MODELVIEW_MATRIX*vec4(x,y,z,1.);
 float fade=1.-smoothstep(depth*.52,depth*.86,-v.z);
 float factor=(.31+.69*seed.w)*size;
 v.xy+=VERTEX.xy*factor*vec2(1.,1.+.44*flurry);
 a=fade*strength*(.52+seed.y*.48)*smoothstep(.43,1.2,-v.z)*smoothstep(.0,.67,y);
 c=mix(vec3(.816,.886,1.),vec3(1.),seed.x);
 POSITION=PROJECTION_MATRIX*v;
}
void fragment(){
 float r=length(UV*2.-1.);
 ALBEDO=c;
 ALPHA=a*(1.-smoothstep(.36,1.,r));
}
