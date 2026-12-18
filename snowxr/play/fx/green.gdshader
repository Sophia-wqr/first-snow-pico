shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled;
uniform vec4 strokes[11];
uniform int hit_count=0;
uniform float progress=0.;
uniform float fall=0.;
uniform float light=0.;
uniform sampler2D linen:repeat_enable,filter_linear_mipmap;
varying vec3 aPos;
varying vec3 aNormal;
varying float aTrace;

float discover(vec3 a, float factor){
 float record=-9.0;
 float along=0.64+0.34*smoothstep(0.22,0.79,factor);
 for (int n=0;n<11;n++){
  vec4 mark=strokes[n];
  if (mark.w>0.0001){
   vec3 gap=a-mark.xyz;
   float dr=length(gap*vec3(0.87,1.06,0.59));
   float spread=mark.w*along;
   float plume=spread*1.16-dr;
   record=max(record,plume);
  }
 }
 return record;
}

vec3 branches(vec3 p, vec3 n, vec3 leaf, float touch, float advance, float levelDown, float lamps){
 vec2 region=p.xz*vec2(0.36,0.26)+p.y*vec2(0.46,0.68);
 float fine=texture(linen,region*3.17).r-0.5;
 float broad=texture(linen,region).r-0.5;
 float height=p.y*0.1176;
 float edge=0.059*sin(p.x*14.7+2.38*sin(5.7*p.y)+p.z*10.3);
 float rim=0.17*sin(p.x*6.37+p.z*4.23+0.52*p.y)+0.12*cos(4.0*p.x-4.9*p.y);
 float noiseSum=rim+edge+fine*0.44+broad*0.76;
 float eager=smoothstep(0.096,0.48,advance);
 float band=(advance*8.91-1.15)-p.y+0.029-1.43*(1.0-eager);
 band-=0.37*sin(1.95*p.x-1.47*p.z+p.y);
 band+=2.65*smoothstep(0.89,1.0,advance);
 float level=max(band,touch+0.091*rim);
 float cover=level+noiseSum;
 if(cover<0.0)discard;
 float side=clamp(0.5+0.5*dot(n,normalize(vec3(0.71,1.05,0.263))),0.0,1.0);
 float tip=clamp(length(p.xz)/max(0.3,3.55-0.33*p.y),0.0,1.0);
 float sun=side*side*0.47+side*0.23+0.14*tip+0.06*height+0.09;
 float grain=broad*0.191+fine*0.072;
 vec3 powder=mix(vec3(0.272,0.388,0.589),vec3(0.974,0.975,1.),clamp(sun+grain,0.0,1.0));
 powder+=vec3(.036,.026,.001)*max(n.x,.0)*sun;
 powder+=vec3(.09,.105,.127)*(1.0-smoothstep(0.0,0.26,cover));
 float breakOff=levelDown*1.29 + height - .977 + broad*.14+fine*.076+edge*.26;
 float melt=smoothstep(0.015,0.212,breakOff);
 vec3 c=mix(leaf,vec3(0.102,0.176,0.252),.14)*(0.49+0.53*side+0.12*tip+.23*height+grain);
 float bounce=smoothstep(-0.22,0.05,lamps-height);
 c+=vec3(.033,.053,.077)*(.31+.61*side);
 c+=vec3(.072,.04,.009)*bounce*(.41+.39*side+grain*1.7);
 c+=vec3(.096,.107,.12)*smoothstep(.754,.995,n.y+grain)*.6;
 return mix(powder,c,melt);
}
void vertex(){
 aPos=VERTEX;
 aNormal=NORMAL;
 aTrace=discover(VERTEX,progress);
}
void fragment(){
 ALBEDO=branches(aPos,normalize(aNormal),COLOR.rgb,aTrace,progress,fall,light);
}
