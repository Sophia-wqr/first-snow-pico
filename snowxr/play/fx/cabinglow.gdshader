shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never,fog_disabled;
uniform float strength=0.;
varying float fade;
void vertex(){
 vec4 pt=MODELVIEW_MATRIX*vec4(0.,0.,0.,1.);
 fade=.362*strength*(1.-smoothstep(12.,32.,length(pt.xyz)));
 pt.xy+=VERTEX.xy*1.618;
 POSITION=PROJECTION_MATRIX*pt;
}
void fragment(){
 vec2 p=UV*2.-1.;
 float x=max(0.,1.-dot(p,p));
 ALBEDO=vec3(1.,.533,.223);
 ALPHA=x*x*x*fade;
}
