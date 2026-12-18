shader_type spatial;
render_mode cull_disabled,unshaded,fog_disabled;
uniform float scarlet=0.;
uniform bool follow_fingers=false;
uniform vec4 bones[20];
vec3 unit_bone(vec3 delta){
 return delta*inversesqrt(max(.00000001,dot(delta,delta)));
}

varying vec3 p;
varying float kind;
void vertex(){
 // OpenXR hand joint data are in glove-local metres. Every digit is its
 // own chain, including the thumb. Use the baked pose for a missing chain.
 if(follow_fingers && UV2.y>.5){
    int finger=clamp(int(UV2.y+.5)-1,0,4);
    int root=finger*4;
    if(bones[root].w>.5){
       float f=UV.y*.04;
       int i=clamp(int(floor(f)),0,2);
       int h=clamp(int(floor(f+.5)),1,2);
       vec3 c=mix(bones[root+i].xyz,bones[root+i+1].xyz,f-float(i));
       vec3 a=unit_bone(bones[root+h].xyz-bones[root+h-1].xyz);
       vec3 b=unit_bone(bones[root+h+1].xyz-bones[root+h].xyz);
       float d=f-float(h);
       vec3 axis=unit_bone(mix(a,b,smoothstep(-.32,.32,d)));
       if(dot(axis,axis)<.1) axis=a;
       float corner=max(0.,1.-abs(d)/.23);
       c+=.00102*corner*corner*(b-a);
       vec3 side=finger==4?vec3(.52,.0,.8542):vec3(1.,0.,0.);
       side-=axis*dot(side,axis);
       if(dot(side,side)<.02)side=vec3(0.,1.,0.)-axis*axis.y;
       side=unit_bone(side);
       vec3 up=cross(side,axis);
       float r=UV.x*.10388865;
       float scale=COLOR.r*.015625*(.996+.041*scarlet);
       float roll=COLOR.g*2.-1.;
       vec3 facing=cos(r)*side+sin(r)*up;
       VERTEX=c+scale*(cos(r)*side+(.959+.054*scarlet)*sin(r)*up);
       NORMAL=unit_bone(facing*sqrt(max(0.,1.-roll*roll))+roll*axis);
    }
 }
 p=VERTEX*1000.;
 kind=UV2.x;
 // Both sleeve ends disappear naturally behind the near plane.
 if(kind>2.5){
    float t=smoothstep(.101,.321,VERTEX.z);
    mat3 orient=mat3(MODELVIEW_MATRIX);
    VERTEX+=t*(transpose(orient)*vec3(0.,-.134,.05))/max(dot(orient[0],orient[0]),.01);
 }
}
float stitchline(vec2 p0,vec2 a,vec2 b){
 vec2 d=b-a;
 return length(p0-a-d*clamp(dot(p0-a,d)/dot(d,d),0.,1.));
}
float snow(vec2 pt){
 float r=length(pt);
 float a=abs(mod(atan(pt.y,pt.x)+.523599,1.047198)-.523599);
 vec2 v=r*vec2(cos(a),sin(a));
 float d=stitchline(v,vec2(1.,0.),vec2(18.4,0.))-.8;
 d=min(d,stitchline(v,vec2(11.,0.),vec2(15.5,4.65))-.66);
 d=min(d,stitchline(v,vec2(7.,0.),vec2(10.2,3.23))-.59);
 d=min(d,stitchline(v,vec2(4.1,0.),vec2(5.,3.25))-.75);
 d=min(d,length(v-vec2(20.45,0.))-1.32);
 d=min(d,abs(length(pt)-2.3)-.82);
 float aa=max(.18,fwidth(r)*.51);
 return 1.-smoothstep(-aa,aa,d);
}
void fragment(){
 float red=smoothstep(0.,1.,scarlet);
 vec3 cream=vec3(.893,.823,.731);
 vec3 col=mix(cream,vec3(.672,.084,.157),red);
 float gold=0.;
 if(kind<.5){
    // The raised star is on the back of either hand. Negative local Y is
    // the palm. This is invariant under left/right mirroring and wrist rolls.
    gold=smoothstep(5.,11.,p.y)*snow(p.xz-vec2(-1.,-.4));
    float under=smoothstep(0.,13.,-p.y);
    float edge=p.z+7.8+.012*(p.x+5.)*(p.x+5.);
    float leather=under*smoothstep(-1.,1.,edge);
    col*=mix(vec3(1.),mix(vec3(.93,.865,.811),vec3(.64,.68,.77),red),leather);
    col+=vec3(.155,.091,.069)*under*(1.-smoothstep(.28,.97,abs(edge-3.)))*smoothstep(-.7,.16,cos(p.x*1.52));
 }
 else if(kind>2.5){
    col=mix(cream,vec3(.453,.031,.077),red);
    gold=red*(1.-smoothstep(.48,1.12,abs(abs(p.z-101.)-2.85)));
 }else if(kind>1.5)col=vec3(1.,.964,.93);
 float yarn=cos(UV.y*3.15+2.3*abs(fract(UV.x*.53)-.5)*2.)*.5+.5;
 vec3 n=normalize(NORMAL);
 if(dot(n,VIEW)<0.)n=-n;
 float d=dot(n,normalize(vec3(-.44,.738,.589)));
 float fres=1.-min(1.,abs(dot(VIEW,n)));
 vec3 silk_tone=mix(vec3(.557,.629,.674),vec3(1.,.837,.365),red);
 vec3 final=mix(col,silk_tone,gold);
 float silk=.5+.5*cos(UV.x*1.72+sin(UV.y*3.11)*2.6);
 if(kind<.5){
    float rib=exp(-abs(abs(p.x)-27.)*.97);
    final+=smoothstep(3.,13.,p.y)*rib*vec3(.027,.014,.009);
 }
 float fuzz=kind>1.5&&kind<2.5?.143:.041;
 float occlusion=.956+.044*d;
 if(kind<.5)occlusion-=.185*smoothstep(22.,40.,p.z)+.099*smoothstep(26.,43.,-p.z);
 if(kind>.5&&kind<1.5)occlusion-=.077*(1.-smoothstep(-4.,18.,UV.y));
 ALBEDO=final*(.86+.23*d+.091*yarn+fuzz*(silk-.5))*occlusion+vec3(.107,.113,.154)*pow(fres,2.)+vec3(.036,.02,.034);
}
