export const winterShade=`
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
`
