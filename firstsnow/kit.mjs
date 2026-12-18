import * as T from 'three'
export const V=(...args)=>new T.Vector3(...args), PI=Math.PI, TAU=2*PI
export const sat=x=>Math.max(0,Math.min(x,1)),smooth=x=>(x=sat(x),x*x*(3-2*x)),rng=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
export function add(root,obj,x=0,y=0,z=0){root.add(obj);obj.position.set(x,y,z);return obj}
export const group=(root,...p)=>add(root,new T.Group(),...p)
export function paint(w,h,fn){
 let a=document.createElement('canvas');a.width=w;a.height=h;fn(a.getContext('2d'),w,h)
 let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export const halo=paint(128,128,c=>{
 let r=c.createRadialGradient(64,64,0,64,64,64);for(let [k,a] of [[0,1],[.14,.67],[.4,.24],[.75,.055],[1,0]])r.addColorStop(k,'rgba(255,255,255,'+a+')')
 c.fillStyle=r;c.fillRect(0,0,128,128)
})
export const glint=paint(128,128,c=>{
 c.fillStyle='white';c.translate(64,64);for(let i=0;i<4;i++){c.rotate(PI/2);c.beginPath();c.moveTo(-14,0);c.quadraticCurveTo(-3,4,0,i%2?62:43);c.quadraticCurveTo(3,4,14,0);c.fill()}
})
export function sprite(root,map,color,w,...p){let m=add(root,new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,fog:false})),...p);m.scale.setScalar(w);return m}
export function shadow(root,x,z,w,d,c=0x60798e){let m=add(root,new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:halo,color:c,depthWrite:false,transparent:true,opacity:.62})),x,.009,z);m.rotation.x=-PI/2;return m}
export const solid=(r,g,c,...p)=>add(r,new T.Mesh(g,typeof c==='object'?c:new T.MeshStandardMaterial({color:c,roughness:.75})),...p)
export function star(rad,arms=5,inside=.43){
 let a=new T.Shape()
 for(let i=0;i<arms*2;i++){let th=PI/2+i*PI/arms,d=rad*(i%2?inside:1);a[i?'lineTo':'moveTo'](Math.cos(th)*d,Math.sin(th)*d)}
 a.closePath();return new T.ExtrudeGeometry(a,{depth:rad*.09,bevelEnabled:true,bevelSize:rad*.042,bevelThickness:rad*.048,bevelSegments:1})
}
export function batch(){
 const P=[],C=[],I=[],v=V()
 function dot(x,y,z,c){P.push(x,y,z);C.push(c.r,c.g,c.b);return P.length/3-1}
 function tri(a,b,c){I.push(a,b,c)}
 function quad(a,b,c,d){I.push(a,b,c,a,c,d)}
 function put(geo,x,y,z,w,h,d,c,q=null){
   let col=c.isColor?c:new T.Color(c),p=geo.attributes.position,f=geo.index,start=P.length/3
   for(let i=0;i<p.count;i++){v.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d);if(q)v.applyQuaternion(q);dot(v.x+x,v.y+y,v.z+z,col)}
   if(f)for(let k=0;k<f.count;k++)I.push(f.getX(k)+start);else for(let i=0;i<p.count;i++)I.push(i+start)
 }
 function tube(a,b,r1,r2,c,n=6){
   let t=b.clone().sub(a),l=t.length();if(l<.00001)return
   t.normalize();let d=V(0,1,0);if(Math.abs(t.y)>.94)d=V(1,0,0);let u=d.cross(t).normalize(),w=t.clone().cross(u),start=P.length/3
   c=c.isColor?c:new T.Color(c)
   for(let i=0;i<n;i++){
     const s=TAU*i/n;v.copy(u).multiplyScalar(Math.cos(s)).addScaledVector(w,Math.sin(s))
     dot(a.x+v.x*r1,a.y+v.y*r1,a.z+v.z*r1,c);dot(b.x+v.x*r2,b.y+v.y*r2,b.z+v.z*r2,c)
   }
   for(let i=0;i<n;i++){let a=start+i*2,b=start+((i+1)%n)*2;quad(a,b,b+1,a+1)}
 }
 function geo(){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g}
 function mesh(root,m){return add(root,new T.Mesh(geo(),m||new T.MeshStandardMaterial({vertexColors:true})))}
 return {dot,tri,quad,put,tube,geo,mesh}
}
export const box=new T.BoxGeometry(1,1,1),orb=new T.SphereGeometry(1,10,7),gem=new T.IcosahedronGeometry(1,1), cone=new T.ConeGeometry(1,1,9)
export function sparkles(root,coords,color,size,map=halo){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 let o=add(root,new T.Points(g,new T.PointsMaterial({map,color,size,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));o.frustumCulled=false;return o
}
