shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled;
uniform sampler2D linen : repeat_enable, filter_linear_mipmap;
uniform float glow=0.;
varying vec3 p;
varying float faraway;
void vertex(){
 p=VERTEX;
 faraway=length((MODELVIEW_MATRIX*vec4(VERTEX,1.)).xyz);
}
void fragment(){
 vec2 v=p.xz;
 v.y+=.51*sin(v.x*.67+v.y*.28)+.27*sin(v.y*.53)+.081*cos(v.x*1.18+v.y*.35);
 float b=texture(linen,v*vec2(.116,.087)).r-.5;
 float c=texture(linen,v*vec2(.046,.057)).r-.5;
 float e=texture(linen,v*vec2(.531,.498)).r-.5;
 float f=fract(sin(dot(floor(p.xz*712.),vec2(167.,94.)))*5833.);
 vec3 lake=vec3(.293,.488,.621);
 vec3 deep=vec3(.114,.247,.392);
 float moon=exp(-.19*pow(abs(p.x+.247*p.z+.087+c*2.1),2.));
 float shade=.135*cos(v.y*.88+v.x*.4)+.62*c+.067*cos(v.x+v.y*1.53);
 vec3 layer=mix(deep,lake,clamp(.28+shade+moon*.58+.28*b+e*.184,0.,1.1));
 layer+=vec3(.039,.045,.043)*moon*(.72+b+.48*c);
 float g=sin(.44*p.x+.07*p.y-.11*p.z+c*.34);
 layer*=1.-(.319-.19*glow)*smoothstep(.325,.77,g)*smoothstep(2.,11.,length(p.xz));
 layer+=vec3(.011,.024,.034)*clamp(.69+shade,.0,1.);
 float closeup=1.-smoothstep(0.,9.,length(p.xz-vec2(.06,-2.55)));
 layer+=closeup*vec3(.024,.031,.042);
 vec3 shine=vec3(1.,.67,.32)*glow*exp(-.029*dot(p.xz+vec2(0.,11.),p.xz+vec2(0.,11.)));
 layer+=shine*(.214+b*.26+e*.094)+.16*step(.997,f)*closeup;
 float pool=1.-smoothstep(1.06,6.33,length((p.xz-vec2(.33,-2.39))*vec2(1.,.81))+.43*b+.31*c);
 float path=exp(-.32*pow(abs(v.x+.37*c),2.))*(1.-smoothstep(4.,14.,abs(v.y)));
 vec3 dark=vec3(.018,.033,.067)+layer*(.457*pool+.177*path)+vec3(.008,.029,.043)*pool;
 ALBEDO=mix(dark,mix(layer,vec3(.231,.332,.463),smoothstep(12.,38.,faraway)),smoothstep(.0,.611,glow));
}
