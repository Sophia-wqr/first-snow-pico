// Five real planes per shoot. Layered, asymmetric fans catch snow along
// the upper edges, leaving the dark needles visible beneath the rim.
const {sin,cos,PI,floor,abs,min,max,atan2}=Math,tau=2*PI
const gold=0xf6b348,saffron=0xe98632,light=0xffce73,scarlet=0xb22034,cream=0xffe7a0
export function tree(b,h,R,lights=false,detail=false){
 const layers=detail?6:4,N=detail?8:6,w=h*R(.164,.226)
 const rngSeed=w/h, city=b.z< -137, trunk=0x332d45
 const dark=[0x123147,0x0e364d,0x1b3f59],pine=[0x1b545d,0x214860,0x295964]
 const shade=city?-3:0
 b.cone(trunk,0,-.42,0,w*.121,w*.063,.82*h,5)
 const east=sin(atan2(b.b,b.a)),south=cos(atan2(b.b,b.a))
 let phase=rngSeed*61.84
 for(let i=0;i<layers;i++){
   let t=i/layers,a=R(0,1)*tau,top=i===layers-1
   let y=h*(.103+t*.785),r=w*(1.-.815*t),span=h*((top?.897:1.32)/layers+.1*(1.-t))
   let p=i%3, branch=top?5:N-(i>=2?1:0)
   const apex=[w*.041*sin(a),top?h:y+span,w*.034*cos(a)]
   const heart=[0.,y+.13*span,0.]
   const q=(u,len,Y,skew=0)=>[r*len*sin(u)+r*skew*cos(u),Y,r*len*cos(u)-r*skew*sin(u)]
   let edge=[]
   for(let j=0;j<branch;j++){
     const u=a+tau*j/branch,v=u-.536*tau/branch
     const depression=sin(u*5+i*2.726)*.061, f=1.03+.107*cos(u*3+phase)+.031*sin(u*8)
     const left=q(v,.72+.047*sin(v*7),y+(.122+.045*sin(2*v))*span)
     const rim=y+span*(depression+.024*sin(4*u+phase))
     const point=q(u,f,rim,.043)
     const cap=q(u,.934*f,rim+span*.096,.041)
     const ridge=q(u,.559*f,y+span*(.316+.32*depression),.097)
     edge.push({left,point,cap,ridge,u,f,rim})
   }
   for(let j=0;j<branch;j++){
     const {left,point,cap,ridge,u,f,rim}=edge[j], {left:right}=edge[(j+1)%branch]
     let k=.809+.163*(east*cos(u)+south*sin(u))+.045*sin(u*4)
     let snow=0xc3d8f8, lilac=0x90b0db
     if(detail){
       const edge1=q(u,.788*f,rim+.041*span,-.228),edge2=q(u,.824*f,rim+.045*span,.25)
       const lay1=q(u,.758*f,rim+.126*span,-.246),lay2=q(u,.804*f,rim+.154*span,.216)
       b.face(dark[p],[heart,left,edge1,point,edge2,right],k*.887)
       b.face(pine[p],[left,edge1,point,cap,lay1],k)
       b.face(pine[(p+1)%3],[point,edge2,right,lay2,cap],k*.872)
       b.face(dark[p],[edge1,point,lay1],k)
       b.face(pine[p],[edge2,point,lay2],k)
       b.face(lilac,[left,lay1,ridge,apex],k*.97,shade)
       b.face(snow,[lay1,cap,ridge],k,shade)
       b.face(snow,[cap,lay2,ridge],k*1.134,shade)
       b.face(lilac,[lay2,right,apex,ridge],k*1.07,shade)
       // A lower, slender spire alternates with broader tufts of powder.
       if((j+i)%2===1){
          const v=u+tau*.414/branch
          let lo=q(v,.959,rim+.019*span), hi=q(v,.852,rim+.117*span)
          b.face(dark[p],[right,lo,lay2],k)
          b.face(snow,[right,hi,lay2],k,shade)
          b.face(pine[p],[lay2,hi,lo],k)
       }
     }else{
       b.face(dark[p],[heart,left,point,right],k)
       b.face(pine[p],[left,point,cap],k)
       b.face(pine[p],[point,right,cap],k)
       b.face(lilac,[left,cap,apex],k,shade)
       b.face(snow,[apex,cap,right],k,shade)
     }
   }
   if(lights){
     let prev
     const n=detail?21-i*2:10
     for(let j=0;j<=n;j++){
       const u=tau*j/n+.721*i,f=1.042+.018*sin(u*5-1),Y=y+r*(.116+.107*cos(u*4+.151*i))+.014
       const eye=q(u,f,Y)
       if(prev&&detail)b.line(0xa06335,prev,eye,.0067,0,3)
       prev=eye
       if(j===n)continue
       let [x,Y1,z]=eye
       let hot=j%4?light:0xff8235
       b.glow(hot,x,Y1,z,h*.038*(.947+.167*cos(u*3)),1.16,-1,j%3?1:2)
       if(detail&&(j+i)%2===0){
         let s=h*(.0077+.0014*sin(j+i)),C=j%5?scarlet:gold
         b.line(gold,[x,Y1,z],[x,Y1-s*1.225,z],s*.103,0,3)
         b.cone(C,x,Y1-2.86*s,z,s*.468,s,s,6)
         b.cone(C,x,Y1-1.86*s,z,s,s*.35,s,6)
         b.glow(cream,x+.34*s,Y1-1.46*s,z+.827*s,s*.675,.921)
       }
     }
   }
 }
 if(!lights)return
 // Volumetric hammered brass, rather than a floating sign.
 const a=-atan2(b.b,b.a)+.077,sz=h*.0474
 let o=h+sz*.731
 b.line(saffron,[0,h-.05*h,0],[0,o,0],.023)
 for(let j=0;j<10;j++){
  function ray(k,delta=0){
   let t=PI*k/5,d=sz*(k%2?.479:1.)
   return [d*sin(t)*cos(a)+delta*sin(a),o+d*cos(t),-d*sin(t)*sin(a)+delta*cos(a)]
  }
  for(let s of [-1,1]){
   let k=.376*sz*s
   b.face((j%2===1)?cream:gold,[[sin(a)*k,o,cos(a)*k],ray(j),ray(j+1)],1,-1)
  }
 }
 b.glow(light,0,o,.033,h*.146,.997,-1,2)
}
