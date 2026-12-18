shader_type spatial;
render_mode unshaded,cull_disabled;
uniform sampler2D linen:repeat_enable,filter_linear_mipmap;
varying vec3 p;
void vertex(){p=VERTEX;}
void fragment(){
 float grain=texture(linen,p.xy*.79+p.z*.17).r-.5;
 float f=.5+.5*dot(NORMAL,normalize(vec3(-.26,.906,.367)));
 float edge=pow(1.-abs(dot(VIEW,NORMAL)),1.643);
 vec3 surface=mix(vec3(.561,.712,.865),vec3(1.,.996,.973),smoothstep(.061,.938,f));
 ALBEDO=surface+.157*grain+vec3(.187,.18,.159)*edge;
}
