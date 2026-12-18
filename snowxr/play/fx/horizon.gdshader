shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled;
uniform sampler2D linen:repeat_enable,filter_linear_mipmap;
uniform float wish;
varying vec3 orig;
varying vec4 hue;
void vertex(){
 orig=VERTEX;
 hue=vec4(COLOR.rgb,UV2.x);
}

vec3 shore(vec3 at,vec3 paint,float band,vec2 tooth){
 float y=at.y;
 float a=atan(at.x,-at.z);
 float stroke=.59*tooth.x+.41*tooth.y;
 float gap=y+.487*sin(15.*a+band)+.32*sin(a*31.)+stroke*2.45;
 float sun=.64+.36*cos((a-.374)*4.);
 float veil=(1.-smoothstep(-13.,3.,gap));
 vec3 mist=mix(vec3(.26,.333,.49),vec3(.469,.502,.653),smoothstep(-14.,2.,gap));
 mist+=vec3(.123,.053,.033)*sun;
 vec3 rise=mix(paint,mist,.15+.142*sun+.427*veil);
 rise+=vec3(.125,.082,.037)*sun*(1.-smoothstep(0.,8.,abs(gap+1.3)));
 rise+=vec3(.12,.085,.141)*exp(-abs(gap+5.1)*.49);
 rise+=vec3(.084,.097,.133)*stroke;
 rise=mix(rise,vec3(.261,.353,.536),1.-smoothstep(-30.,-15.,gap));
 if(band>6.5)rise=mix(rise,paint,.43+.45*fract(band));
 return rise;
}

void fragment(){
 vec2 st=vec2(atan(orig.x,-orig.z)*2.546479,orig.y*.114);
 vec2 tooth=vec2(texture(linen,st).r,texture(linen,st*.5).r)-.5;
 ALBEDO=shore(orig,hue.rgb,hue.a,tooth)*mix(vec3(.128,.168,.274),vec3(1.),smoothstep(.0,.86,wish));
}
