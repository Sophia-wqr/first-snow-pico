shader_type spatial;
render_mode cull_disabled,unshaded,depth_draw_never,fog_disabled;
uniform sampler2D linen:repeat_enable,filter_linear_mipmap;
uniform float clock;
uniform float wish;
uniform float awakening;
uniform vec3 sun=vec3(0.28257836,0.33207457,-0.89993108);
varying vec3 P;
void vertex(){P=VERTEX;}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+31.32);return fract((q.x+q.y)*q.z);}
 float drift_noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 void fragment(){
  vec3 d=normalize(P);float y=d.y,a=atan(d.x,-d.z),t=clock*.094;
  vec3 dark=vec3(.024,.052,.137);
  vec3 c=mix(vec3(.446,.555,.741),vec3(.068,.142,.303),smoothstep(-.035,.24,y));
  c=mix(c,dark,smoothstep(.097,.657,y));
  c+=vec3(.29,.092,.032)*exp(-pow(abs(y-.039)*14.,2.));
  vec2 uv=vec2(a*2.86,y*10.);
  float dry=texture(linen,vec2(a*1.2732395,y*.97+.093*cos(a*3.))).r-.5;
  c+=dry*vec3(.139,.164,.203);
  float rag=drift_noise(uv*4.)*.36+drift_noise(uv*1.7)*.54+drift_noise(uv*9.)*.10;
  c+=vec3(.042,.047,.115)*rag*max(0.,1.-abs(y-.44-.2*sin(a*3.))*4.);
  // Multiple translucent, wavy aurora pleats.
  for(int i=0;i<2;i++){
   float k=float(i),p=a+.61*k,q=3.*p+t*.39;
   float base=.255+.089*sin(q*1.66)+.052*sin(q*2.38+.51)+.14*k+.021*sin(17.*p+.8*sin(q));
   float h=(y-base)*5.;
   float f=sin(5.*p+t)+.8*sin(3.*p+1.7*t);
   float bars=.5+.5*drift_noise(vec2(75.*p-2.*h+f+t,2.3*k+t*.24));
   float zone=.56+.37*cos(2.*p+.13*t)+.18*cos(9.*p+t);
   float strength=exp(-max(h,0.)*2.2)*smoothstep(-.31,.06,h)*zone*bars;
   c+=mix(vec3(.04,.58,.44),vec3(.24,.14,.49),smoothstep(-.1,.94,h))*strength*(.59+.17*wish);
  }
  vec3 m=normalize(vec3(.389,.275,-1.));float r=length(m-d);
  c+=vec3(.42,.32,.15)*exp(-r*11.)+vec3(.39,.30,.14)*exp(-r*31.);
  vec3 disk=vec3(1.,.939,.768)+.052*(drift_noise(d.xy*92.)-.6);
  disk+=vec3(.0,.048,.14)*(1.-smoothstep(0.,.047,r));
  c=mix(c,disk+.12*dry,1.-smoothstep(.052,.0548,r+dry*.005));
  c+=vec3(.093,.077,.052)*(.18/(.18+abs(r-.103)*190.));
  float cm=1.-smoothstep(.04,.19,abs(y+.058));
  c+=cm*vec3(.078,.113,.154)*rag;
  c*=mix(vec3(.173,.215,.312),vec3(1.),smoothstep(.0,.938,wish));
  vec2 sp=vec2(a*102.0,y*104.0);
  float spk=hash(floor(sp));
  float stars=(1.-smoothstep(.016,.137,length(fract(sp)-.5)))*step(.918,spk)*(.58+.24*sin(clock*1.04+spk*823.));
  ALBEDO=c+vec3(.84,.873,1.0)*stars*smoothstep(.07,.36,y);
 }