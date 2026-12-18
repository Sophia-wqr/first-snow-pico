const {sin,cos,PI,abs,min,max,floor}=Math
const iron=0x17243d,wood=0x66364a,red=0xa52c3b,gold=0xd2954a,verdigris=0x214457,straw=0xffedb8,candle=0xf8b967
// A runner line twisted through the snow, paired with the little brass
// lights one's hand passes while the team takes its two steps backwards.
export function runway(b,lo,hi,lane,hill){
 if(hi< -12)return
 b.at()
 for(let d=lo;d<min(129,hi);d+=2){
  if(d< -14)continue
  const x=lane(d),X=lane(d+2),Y=hill(d),y=hill(d+2)
  for(let sign of [-1,1]){
   for(let j=0;j<2;j++){
     const q=j*1.97, a=.721+.107*q
     let dx=a*sign, w=(.016+.014*sin(d*.4+sign)*sin(d*.573))*sign
     if(!j)b.face(0x536f9e,[[x+dx,Y+.009,-d],[x+dx+w,Y+.011,-d],[X+dx+w,y+.015,-d-2],[X+dx,y+.014,-d-2]],.847+.143*sin(d*.42))
     else if(d<118)b.face(0xadc3f1,[[x+dx,Y+.008,-d],[x+dx+w,Y+.012,-d],[X+dx+w,y+.012,-d-2],[X+dx,y+.007,-d-2]],.854+.123*sin(d*.52))
   }
   if(d%6===0&&d<126){
     let a=x+2.437*sign,h=.66+.074*sin(d*.11),z=-d-.02
     b.cone(wood,a,Y-.07,z,.075,.059,h,7)
     b.cone(red,a,Y+h-.136,z,.076,.078,.108,7)
     b.cone(gold,a,Y+h-.041,z,.081,.095,.031,7)
     b.cone(straw,a,Y+h-.01,z,.077,.071,.084,7,-1)
     b.cone(iron,a,Y+h+.066,z,.12,.016,.064,8)
     b.cone(0xb6cdeb,a,Y+h+.083,z,.109,.037,.082,8)
     b.glow(candle,a,Y+h+.034,z,.411,.74,-1,1)
     b.glow(0xffb165,a,Y+.018,z,.89,.21,-1,-1)
   }
   if(d<121){
    for(let j=0;j<6;j++){
     let s=.071+2.133*abs(sin(.821*d+j*9.49+sign)),p=cos(d*45+j*372)
     let t=(p+1)*.5
     const v=x+(X-x)*t+s*sign,w=Y+(y-Y)*t+.021
     b.glow(0xe2e7ff,v,w,-d-2*t,.039+.113*abs(sin(d*42+j)),.613,-1,j===3?2:1)
    }
   }
  }
 }
 // Curved timber uprights. The side facing the moon is cold blue, the lip is brass.
 for(let [d,alt] of [[21,0],[62,0],[116,2.23]]){
   if(d<lo||d>=hi)continue
   const x=lane(d),y=hill(d)
   b.at(x,y,-d,.0)
   for(let s of [-1,1]){
     let leg=s*3.21
     b.cone(iron,leg,-.07,0,.188,.076,5.22+alt,8)
     b.cone(verdigris,leg,.0,0,.206,.145,.91,8)
     b.cone(gold,leg,.851,0,.197,.157,.091,8)
     for(let h of [2.163,4.78+alt,5.139+alt])b.cone(gold,leg,h,0,.137,.146,.134,8)
     b.cone(candle,leg,5.261+alt,0,.147,.126,.45,8,-1)
     b.cone(iron,leg,5.71+alt,0,.226,.017,.426,8)
     b.glow(candle,leg,5.47+alt,0,1.131,.896)
     const arch=[[leg,3.177+alt,0],[s*3.05,4.12+alt,0],[s*2.136,5.003+alt,0],[s*.956,5.527+alt,0],[0,5.715+alt,0]]
     b.curve(iron,arch,.072,0,6,18)
     b.curve(gold,arch.map(([x,y,z])=>[x,y-.094,z]),.023,0,4,18)
     let prev
     for(let j=0;j<=18;j++){
       const t=j/18,px=3.215*s*(1.-t),py=5.262+alt-.858*sin(PI*t)+.46*t
       if(prev)b.line(wood,prev,[px,py,0],.011,0,3)
       prev=[px,py,0]
       if(j%2===0)b.glow(j%6===0?straw:candle,px,py-.033,.047,.285,.976)
       if(j===4||j===9||j===14){
         b.line(gold,[px,py,.025],[px,py-.233,.025],.005)
         b.cone(gold,px,py-.38,.024,.079,.019,.146,6)
         b.glow(candle,px,py-.388,.021,.314,.572)
         b.cone(candle,px,py-.409,.024,.03,.034,.047,6,-1)
       }
     }
   }
   b.line(gold,[0,5.693+alt,0],[0,5.272+alt,0],.011)
   b.star(0,5.109+alt,.041,.278)
   b.glow(straw,0,5.117+alt,.039,1.29,.687,-1,2)
   b.at()
 }
}
