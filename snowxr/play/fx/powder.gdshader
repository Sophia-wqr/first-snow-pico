shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never;
uniform float clock=0.;
uniform float life=1.;
uniform float mode=0.;
uniform vec3 target=vec3(0.);
uniform vec3 start=vec3(0.);
uniform vec3 drift=vec3(0.);
uniform float power=1.;
uniform float grains=.031;
uniform vec3 colour=vec3(.91,.963,1.);
varying float a;
void vertex(){
 vec4 s=INSTANCE_CUSTOM;
 vec3 n=vec3(s.x-.5,s.y-.5,s.z-.5);
 float z=clock/life;
 float u=max(0.,z-.21*s.w);
 vec3 p;
 if(mode<.5){
   p=start+vec3(n.x,n.y+.169,n.z)*power*u*3.01;
   p.y-=2.75*u*u*power;
 }else{
   float k=clamp(u*2.2,0.,1.);
   p=mix(start,target,1.-pow(1.-k,1.46));
   p+=n*vec3(6.73,3.48,7.4)*u*power;
   p+=drift*k;
   p.y+=3.6*k*(1.-k)-4.1*pow(k,2.)*u+s.w*.72*k;
   p.x+=.39*sin(12.*u+s.z*137.)*k;
 }
 vec4 q=MODELVIEW_MATRIX*vec4(p,1.);
 q.xy+=VERTEX.xy*(.36+.89*s.y)*grains*(mode<.5?1.:1.+u*1.8);
 POSITION=PROJECTION_MATRIX*q;
 a=(1.-smoothstep(.54,1.,z))*smoothstep(.0,.065,u)*smoothstep(.105,.282,-q.z);
}
void fragment(){
 vec2 d=UV*2.-1.;
 float r=dot(d,d);
 ALBEDO=colour;
 ALPHA=a*(1.-smoothstep(.13,1.,r));
}
