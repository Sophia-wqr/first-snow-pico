shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never,depth_test_disabled,fog_disabled;
uniform float strength=0.;
uniform bool evening=false;
uniform bool blackout=false;
void vertex(){ POSITION=vec4(VERTEX.xy*2.,0.,1.); }
void fragment(){ALBEDO=evening?vec3(.035,.067,.163):vec3(.956,.971,.997);
 if(blackout)ALBEDO=vec3(0.);
 ALPHA=strength*(evening?.56+.44*smoothstep(.093,.285,abs(UV.y-.56)):1.);}
