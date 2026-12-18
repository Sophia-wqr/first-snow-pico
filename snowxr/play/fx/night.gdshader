shader_type spatial;
render_mode cull_disabled,unshaded,depth_draw_never,fog_disabled;
uniform sampler2D linen:repeat_enable,filter_linear_mipmap;
uniform float clock;
uniform float wish;
uniform float awakening;
uniform vec3 sun=vec3(0.28257836,0.33207457,-0.89993108);
varying vec3 P;
void vertex(){P=VERTEX;}
float hash(vec2 t){return fract(sin(dot(t,vec2(43.75,111.19)))*43758.54);}
float brush(vec2 p){return texture(linen,p).r-.50;}
void fragment(){
 vec3 d=normalize(P);
 float a=length(d-sun);
 float h=d.y;
 vec2 uv=vec2(atan(d.x,-d.z)*.15915494,asin(clamp(h,-1.,1.))*.3183099);
 uv.y+=sin(uv.x*25.1327+1.7)*.016+cos(uv.x*43.9823-1.9)*.007;
 float b=brush(uv*vec2(8.,4.)),m=brush(uv*vec2(27.,13.));
 float broad=brush(uv*vec2(3.,1.63));
 float dy=h+.11*broad+.027*b;
 // Silvery brush on a clear cobalt ground, with one small wax-yellow moon.
 vec3 c=mix(vec3(.242,.327,.536),vec3(.184,.266,.477),smoothstep(-.096,.15,dy));
 c=mix(c,vec3(.11,.169,.361),smoothstep(.096,.65,dy));
 c=mix(c,vec3(.066,.103,.251),smoothstep(.49,.941,h));
 c+=vec3(.009,.024,.032)*exp(-11.*abs(h-.412-.117*sin(d.x*3.+clock*.029)+.062*b));
 c+=vec3(.049,.047,.051)*exp(-a*a*13.);
 c+=vec3(.112,.089,.042)*exp(-a*a*209.);
 float mu=atan(d.y-sun.y,d.x-sun.x);
 vec2 px=vec2(mu*.9549297,a*6.);
 float churn=brush(px)+.54*brush(px*vec2(2.,1.61));
 float r=a+.003*churn+.0005*sin(mu*11.)+.00037*cos(mu*5.);
 c+=vec3(.058,.052,.079)*b+vec3(.041,.055,.085)*m+vec3(.051,.052,.071)*broad;
 c+=vec3(.184,.143,.062)*exp(-174.*abs(r-.0249));
 c=mix(c,vec3(.979,.885,.607)+.143*churn,1.-smoothstep(.0228,.0257,r));
 vec2 sp=vec2(uv.x*637.,uv.y*319.);
 float s=hash(floor(sp));vec2 delta=fract(sp)-.5;
 float r2=length(delta);
 float stars=(1.-smoothstep(.013,.102,r2))*step(.966,s)*(.59+.17*sin(clock*1.16+s*564.));
 stars+=step(.998,s)*(.21*exp(-6.*r2)+.57*(1.-smoothstep(.01,.043,min(abs(delta.x),abs(delta.y))))*exp(-4.*r2));
 c+=mix(vec3(.73,.88,1.),vec3(1.,.792,.476),s*.76)*stars*smoothstep(-.029,.179,h)*smoothstep(.067,.16,a);
 // Keep the sky empty until the last clump of snow has fallen.
 vec3 emptySky=vec3(.009,.016,.039)+vec3(.009,.017,.028)*(.5+.5*cos(2.1*h)+broad*.27);
 c=mix(emptySky,c,smoothstep(.012,.68,awakening));
 ALBEDO=c;
}