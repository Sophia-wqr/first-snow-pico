shader_type spatial;
render_mode unshaded,cull_disabled,depth_draw_never;
uniform vec3 tint=vec3(.028,.059,.146);
uniform float opacity=.68;
uniform float square=0.;
void fragment(){
 vec2 d=UV*2.-1.;
 float k=max(0.,1.-dot(d,d));
 ALBEDO=tint;
 float edge=max(abs(d.x),abs(d.y));
 ALPHA=mix(k*k*k,1.-smoothstep(.415,.799,edge),square)*opacity;
}
