shader_type spatial;
render_mode unshaded,cull_disabled;
uniform int kind=0;
uniform float light=0.;
uniform float warmth=0.;
uniform sampler2D linen:repeat_enable,filter_linear_mipmap;
varying vec3 painted;
varying vec2 brush;
void vertex(){
 vec3 n=normalize(MODEL_NORMAL_MATRIX*NORMAL);
 vec3 rgb=COLOR.rgb;
 vec3 view=(MODELVIEW_MATRIX*vec4(VERTEX,1.)).xyz;
 float d=length(view);
 float k=dot(n,normalize(vec3(5.,6.6,1.4)));
 float edge=max(0.,dot(n,normalize(vec3(-4.,.7,-4.8))));
 float rim=1.-abs(dot(normalize(view),normalize(MODELVIEW_NORMAL_MATRIX*NORMAL)));
 brush=VERTEX.xz*vec2(.71,.33)+VERTEX.y*vec2(.17,-.33);
 if (kind==1) {
    rgb*=.644+.47*light;
    rgb=mix(rgb,vec3(.136,.191,.353),1.-exp(-pow(d*(.027+.001*light),2.)));
 } else if(kind==2){
    rgb=mix(vec3(.258,.354,.543),rgb,smoothstep(-7.,4.,VERTEX.y));
    rgb+=vec3(.055,.065,.104)*exp(-abs(VERTEX.y+3.)*.58);
 } else if(kind==3){
    rgb*=1.1+warmth*.17;
 } else if (kind==6) {
    rgb*=.84+.16*k+max(0.,n.y)*.153;
    vec3 evening=vec3(.158,.213,.36);
    vec3 dark=rgb*vec3(.31,.51,.634)+vec3(.014,.008,.024);
    rgb=mix(evening,mix(dark,rgb,light),exp(-pow(d*(.022+.013*light),2.)));
 } else if (kind==7) {
    float candle=step(.76,fract(sin(dot(floor(VERTEX.xz*.443),vec2(5.26,16.19)))*813.272));
    candle*=1.-smoothstep(2.,2.74,VERTEX.y);
    vec3 glass=mix(vec3(.142,.179,.237),rgb*.719,candle);
    rgb=mix(glass,rgb*(1.135-.015*d),smoothstep(.03,.91,light));
 } else if(kind==8){
    vec3 clay=rgb;
    float gold=smoothstep(.427,.644,rgb.g)*smoothstep(.436,.681,rgb.r);
    vec3 lamp=vec3(.579,.624,.78)+max(0.,k)*vec3(.476,.418,.294)+.184*edge;
    rgb*=lamp;
    rgb+=vec3(.175,.081,.038)*(1.-smoothstep(.026,.382,distance(vec3(.727,1.111,-1.286),vec3(abs(VERTEX.x),VERTEX.yz))));
    rgb+=gold*vec3(.228,.167,.046)*(.41+.81*pow(max(0.,k),5.)+.56*edge);
    rgb+=vec3(.073,.057,.046)*pow(rim,2.);
    if(clay.g>.879&&clay.r>.943)rgb=mix(rgb,clay,.8);
 } else if(kind==4){
    rgb=rgb*(.79+.24*k+.14*edge)+vec3(.29,.125,.032);
 } else {
    vec3 fill=vec3(.577,.627,.732)+vec3(.326,.305,.254)*max(0.,k)+vec3(.027,.049,.097)*k;
    fill+=edge*vec3(.183,.196,.21);
    if (kind==5)fill*=vec3(.79,.84,.96);
    rgb*=fill;
    rgb+=pow(rim,3.)*vec3(.15,.15,.179)*(.34+.58*rgb);
    rgb+=vec3(.113,.072,.031)*light*(.7+.3*n.y);
 }
 if(kind==9 || kind==10){
   float dim=dot(rgb,vec3(.29,.52,.19));
   vec3 night=vec3(.015,.027,.054)+vec3(.069,.117,.196)*dim;
   rgb=mix(night,kind==9?rgb:COLOR.rgb*1.216,warmth);
 }
 if(kind==1 || kind==6 || kind==7){
   rgb=mix(vec3(.018,.033,.067),rgb,smoothstep(.006,.58,light));
 }
 painted=rgb;
}
void fragment(){
 float pat=texture(linen,brush).r-.5;
 ALBEDO=painted*(1.+pat*.078);
}
