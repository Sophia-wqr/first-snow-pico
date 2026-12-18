shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled;
uniform float sweep=0.;
varying float shine;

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
}
void vertex(){
 vec3 center=vec3(UV.x,UV2.x,UV.y);
 VERTEX=tumble(VERTEX,center,UV2.y,sweep);
 shine=.73+.17*NORMAL.y+.113*UV2.y;
}
void fragment(){ALBEDO=vec3(shine,shine+.061,shine+.093);}
