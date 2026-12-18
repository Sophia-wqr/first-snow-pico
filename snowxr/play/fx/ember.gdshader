shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never,blend_add,fog_disabled;
uniform vec3 tint=vec3(1.,.76,.33);
uniform float strength=1.;
uniform float star=0.;
uniform bool face=true;
void vertex(){
 if(face) {
   vec4 q=MODELVIEW_MATRIX*vec4(0.,0.,0.,1.);
   q.xy+=VERTEX.xy*vec2(length(MODEL_MATRIX[0].xyz), length(MODEL_MATRIX[1].xyz));
   POSITION=PROJECTION_MATRIX*q;
 } else {
   POSITION=PROJECTION_MATRIX*MODELVIEW_MATRIX*vec4(VERTEX,1.);
 }
}
void fragment(){
 vec2 p=abs(UV*2.-1.);
 float r=dot(p,p);
 float x=max(1.-r,0.);
 float a=x*x*x*(.74-.45*star)+.38*max(0.,1.-r*13.);
 a+=star*(x*x*.43*max(0.,1.-min(p.x,p.y)*41.)+max(0.,1.-r*133.)*.784);
 ALBEDO=tint;ALPHA=clamp(a*strength,0.,1.);
}
