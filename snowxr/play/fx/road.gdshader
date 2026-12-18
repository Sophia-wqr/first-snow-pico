shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled;
uniform float snow=0.;
uniform float clock=0.;
uniform vec2 banks;
uniform vec4 throws[7];
float delivery(vec3 p){
 float top=0.;
 if(p.z< -134.){
  for(int i=0;i<7;i++){
   vec4 g=throws[i];
   vec2 q=(p.xz-g.xy)*vec2(1.,.48);
   float reach=max(.001,g.z);
   float k=1.-smoothstep(.18,1.,dot(q,q)/(reach*reach));
   top=max(top,k*g.w);
  }
 }
 return top;
}
// Sustained light travels along the street on the side that received the snow.
float street(vec3 p, float fall, float nearHit){
 float d=-p.z;
 float middle=1.5*sin(d*.073)+2.4*sin(d*.037)+3.7*sin((d-371.)*.082)*smoothstep(335.,390.,d);
 float bank=mix(banks.x,banks.y,smoothstep(-.91,.91,p.x-middle));
 return clamp(max(max(bank,nearHit),smoothstep(.49,.985,fall)),0.,1.);
}
float glowing(float windowFlag,float received,vec3 p){
 float rank=windowFlag>0.?windowFlag:.158+.22*(.5+.5*sin(p.z*.293+p.x*.17));
 rank=clamp(rank,.063,.84);
 return smoothstep(rank-.071,rank+.096,received)*smoothstep(.0,.08,received);
}
varying vec2 streetInfo;
vec3 valley(vec3 ink,float falling,float received,float lightOn){
 // Moonless streets stay cool even if their original vertex paint is yellow.
 float brightness=dot(ink,vec3(.24,.56,.20));
 vec3 still=vec3(.009,.023,.057)+vec3(.077,.116,.183)*brightness;
 float fill=max(.184*smoothstep(.0,.44,falling),smoothstep(.008,.873,received));
 fill=max(fill,lightOn);
 return mix(still,ink,clamp(fill,0.,1.));
}
uniform sampler2D linen:repeat_enable,filter_linear_mipmap;
varying vec2 marks;
varying vec3 colour;
varying float grain;varying vec4 site;

vec3 snowRoad(vec3 p,vec3 base,float flag,float stroke,float gaze,float sec){
 vec3 col=base+stroke*(.35+base);
 if(flag< -4.5){
    float d=-p.z;
    float meander=1.5*sin(d*.073)+2.4*sin(d*.037)+3.7*sin((d-371.)*.082)*smoothstep(335.,390.,d);
    float l=p.x-meander;
    float wave=.44*sin(p.x*6.87+p.z*2.5+sec)+.32*sin(p.z*33.36+p.x*2.68+sec*1.32)+stroke*2.1;
    float z=p.z+wave*.274;
    float ripple=.47*cos(z*17.05+sec+.53*l)+.35*cos(z*31.36+sin(l*7.)+sec*1.3)+.26*cos(z*71.+sec*.51);
    float shine=max(0.,ripple-.17)*.61+.29;
    float gold=exp(-1.63*abs(abs(l)+wave*.41-2.895))*shine;
    float cold=exp(-1.19*abs(l+wave*.78-.68))*shine;
    vec3 water=base*vec3(.535,.706,.882)+stroke*vec3(.24,.34,.36);
    water+=vec3(.074,.102,.156)*shine;
    water+=gold*vec3(.63,.378,.105)+cold*vec3(.219,.271,.392);
    col=mix(base,water,gaze);
 }else if(flag< -3.5){
    float d=-p.z;
    float x=p.x-1.5*sin(d*.073)-2.4*sin(d*.037)*smoothstep(75.,130.,d);
    float shift=.18*sin(5.*x+d*.413)+.36*cos(.72*d+x*.513);
    float v=mod(d+5.+shift,10.)-5.;
    vec2 l=vec2(abs(x)-3.16,v);
    float sheen=exp(-dot(l,l)*.359);
    float run=abs(abs(x)-.721);
    float ridge=1.-smoothstep(.035,.126,run);
    float track=1.-smoothstep(.04,.091,abs(run-.068));
    float cool=.809+.135*cos(.76*d+p.x*.588+shift)+.082*cos(d*.381-x*.75);
    vec3 powder=mix(vec3(.324,.433,.611),base,cool);
    powder*=.798+.181*cool;
    powder*=vec3(.914,.961,.991);
    powder+=vec3(.082,.061,.056)*smoothstep(-2.,1.,x);
    powder+=(stroke*.925+stroke*stroke)*vec3(1.,1.,1.4);
    powder+=vec3(.371,.247,.099)*sheen;
    powder+=vec3(.062,.076,.14)*track-ridge*vec3(.066,.072,.114);
    col=mix(base,powder,gaze);
 }
 return col;
}

void vertex(){
 float flag=UV2.x;
 vec4 v=MODELVIEW_MATRIX*vec4(VERTEX,1.);
 float d=length(v.xyz), f=smoothstep(21.,88.,d);
 float fresh=delivery(VERTEX);
 float received=street(VERTEX,snow,fresh);
 float lightOn=(flag>0.||abs(flag+1.)<.01)?glowing(flag,received,VERTEX):.0;
 float lit=flag<=0.?1.:lightOn;
 streetInfo=vec2(received,lightOn);
 vec3 c=COLOR.rgb*lit;
 if(flag>0.)c+=vec3(.035,.062,.13)*(1.-lit);
 if(flag<-1.5&&flag>-3.5){
    float ground=step(VERTEX.y,-15.61);
    vec3 tile=mix(vec3(.32,.198,.234),vec3(.155,.246,.373),ground);
    float blue=step(.518,fract(-VERTEX.z*.005+VERTEX.x*.0219));
    if(ground<.5)tile+=blue*vec3(-.104,.04,.133);
    if(flag<-2.5)tile=vec3(.063,.241,.271)*(.716+.52*c.b);
    float dust=smoothstep(.035,.87,max(.36*snow,received));
    c=mix(tile*(.52+.51*c.b),COLOR.rgb,dust);
 }
 site=vec4(VERTEX,flag);
   marks=VERTEX.xz*.088+VERTEX.y*vec2(.018,.093);
 grain=(1.-f)*.12;
 float e=abs(sign(flag))*step(-1.5,flag);
 vec3 haze=vec3(.278,.372,.575);
 c*=vec3(.86,.915,1.)+vec3(.14,.085,0.)*e;
 colour=mix(c,haze,f*(1.-.52*e*(1.-smoothstep(76.,89.,d))));
}
void fragment(){
 float b=texture(linen,marks).r-.5;
 vec3 decorated=snowRoad(site.xyz,colour,site.w,grain*b,clamp(grain*8.33,0.,1.),clock);
 ALBEDO=valley(decorated,snow,streetInfo.x,streetInfo.y);
}
