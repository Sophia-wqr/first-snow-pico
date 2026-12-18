// Hand coordinates: metres in the world, millimetres inside the glove.
// Left, dorsum +Y / palm -Y / fingers -Z / thumb +X. Mirror only X for right.
import * as T from 'three'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {sin,cos,PI,abs,sqrt}=Math, TAU=2*PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const smooth=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)}
const names=['pinky-finger','ring-finger','middle-finger','index-finger','thumb']
const segments=['phalanx-proximal','phalanx-intermediate','phalanx-distal','tip']
const ids=names.map((name,k)=>(k===4?['metacarpal','phalanx-proximal','phalanx-distal','tip']:segments).map(j=>name+'-'+j))
const valid=p=>p && Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)
const sign=side=>side==='right'?-1:1

// Use the width between the knuckles to make both pinch and curl scale independent.
// Absent joints are ignored. Tracking loss returns null rather than a false gesture.
export function gesture(joints,side){
  if(!joints||!valid(joints.wrist))return null
  const wrist=joints.wrist,base=ids.slice(0,4).map(a=>joints[a[0]])
  let lo=-1,hi=-1,n=0
  const center=V()
  for(let i=0;i<4;i++)if(valid(base[i])){
    if(lo<0)lo=i
    hi=i;center.add(base[i]);n++
  }
  if(n<2)return null
  center.multiplyScalar(1/n)
  const across=V().subVectors(base[hi],base[lo]).multiplyScalar(1/(hi-lo))
  center.addScaledVector(across,1.5-(lo+hi)*.5)
  const back=V().subVectors(wrist,center),length=back.length()
  if(length<.029||length>.17)return null
  back.normalize()
  across.addScaledVector(back,-back.dot(across))
  if(across.lengthSq()<.000042||across.lengthSq()>.0019)return null
  const scale=clamp(.64*length/.087+.36*across.length()/.020,.61,1.52)
  const x=across.normalize().multiplyScalar(sign(side))
  const y=V().crossVectors(back,x).normalize()
  const quat=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,back)).normalize()
  const palm=V().lerpVectors(wrist,center,.55)
  const thumb=joints['thumb-tip'],index=joints['index-finger-tip']
  const pinch=valid(thumb)&&valid(index)?1-smooth(.016,.050,V().subVectors(thumb,index).length()/scale):0
  let curling=0,weights=0
  for(let i=0;i<4;i++){
    const [a,b,c,d]=ids[i].map(k=>joints[k])
    if(!valid(a)||!valid(d))continue
    const tip=V().subVectors(d,a),reach=-tip.dot(back)
    let span=[.067,.084,.092,.082][i]*scale
    if(valid(b)&&valid(c))span=V().subVectors(b,a).length()+V().subVectors(c,b).length()+V().subVectors(d,c).length()
    if(span<.023||span>.16)continue
    const closing=1-smooth(-.11,.96,reach/span)
    const nearPalm=1-smooth(.037,.104,V().subVectors(d,palm).length()/scale)
    const w=[.75,1,1,.85][i]
    curling+=w*(closing*.72+nearPalm*.28);weights+=w
  }
  if(weights===0)return null
  return {palm,curl:clamp(curling/weights),pinch,quat}
}

const vertexShader=`
  attribute vec3 stitch;
  varying vec3 vLocal,vNorm,vEye,vStitch;
  void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    if(stitch.x>2.5)eye.xyz+=smoothstep(101.,321.,position.z)*vec3(0.,-.134,.05);
    vLocal=position;vEye=-eye.xyz;
    vNorm=normalMatrix*normal;vStitch=stitch;
    gl_Position=projectionMatrix*eye;
  }`
const fragmentShader=`
  varying vec3 vLocal,vNorm,vEye,vStitch;
  uniform float phase,opacity,grasp;
  float stroke(vec2 p,vec2 a,vec2 b){
    vec2 d=b-a;
    return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
  }
  // Polar mirroring draws all six branches in the same palm material.
  float snow(vec2 p){
    float r=length(p);
    float angle=abs(mod(atan(p.y,p.x)+.523599,1.047198)-.523599);
    vec2 v=r*vec2(cos(angle),sin(angle));
    float d=stroke(v,vec2(1.,0.),vec2(18.4,0.))-.8;
    d=min(d,stroke(v,vec2(11.,0.),vec2(15.5,4.65))-.66);
    d=min(d,stroke(v,vec2(7.,0.),vec2(10.2,3.23))-.59);
    d=min(d,stroke(v,vec2(4.1,0.),vec2(5.,3.25))-.75);
    d=min(d,length(v-vec2(20.45,0.))-1.32);
    d=min(d,abs(length(p)-2.3)-.82);
    float aa=max(.18,fwidth(r)*.51);
    return 1.-smoothstep(-aa,aa,d);
  }
  float hash(vec2 uv){
    vec3 p3=fract(uv.xyx*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  void main(){
    vec3 n=normalize(vNorm),view=normalize(vEye);
    float face=clamp(dot(view,n),0.,1.);
    float fres=pow(1.-face,2.);
    float warm=smoothstep(0.,1.,phase);
    float red=smoothstep(1.,2.,phase);
    vec3 l=normalize(vec3(-.47,.82,.43));
    float key=.5+.5*dot(n,l);
    float fill=.5+.5*dot(n,normalize(vec3(.78,.35,-.49)));
    float kind=vStitch.x;
    vec2 uv=vStitch.yz;
    vec3 pale=mix(vec3(.62,.868,1.),vec3(.985,.89,.74),warm);
    vec3 dye=mix(pale,vec3(.80,.014,.024),red);
    float fuzz=0.,gold=0.;
    if(kind<.5){
      // The back alone is embroidered. A darker swatch wraps the heel of the palm.
      float back=smoothstep(5.,11.,vLocal.y);
      gold=back*snow(vLocal.xz-vec2(-1.,-.4));
      if(vLocal.y<0.){
        float under=smoothstep(0.,13.,-vLocal.y);
        float edge=vLocal.z+7.8+.012*pow(abs(vLocal.x+5.),2.);
        float leather=under*smoothstep(-1.,1.,edge);
        dye*=mix(vec3(1.),mix(vec3(.89,.785,.687),vec3(.57,.59,.74),red),leather);
        dye+=vec3(.092,.057,.038)*under*(1.-smoothstep(.28,.97,abs(edge-3.)))*smoothstep(-.7,.16,cos(vLocal.x*1.52));
      }
    }else if(kind>2.5){
      dye=mix(pale,vec3(.31,.012,.028),red);
      float d=abs(abs(vLocal.z-101.)-2.85);
      gold=red*(1.-smoothstep(.48,1.12,d));
    }else if(kind>1.5){
      dye=mix(vec3(.81,.945,1.),vec3(1.,.95,.86),warm);
      fuzz=1.;
    }
    float yarn=cos(uv.y*3.15+2.3*abs(fract(uv.x*.53)-.5)*2.)*.5+.5;
    float grain=hash(floor(uv*3.1))-.5;
    float knit=(.926+.07*yarn+.057*grain)*(1.-fuzz)+fuzz*(.98+.15*grain);
    vec3 ice=vec3(.28,.49,.66);
    vec3 shade=mix(ice,vec3(.54,.38,.39),warm);
    shade=mix(shade,vec3(.36,.14,.18),red*(1.-fuzz));
    vec3 c=dye*mix(shade,vec3(1.08,1.04,.98),smoothstep(.035,.97,key));
    c*=knit*(.88+.14*fill);
    c+=vec3(1.,.84,.62)*.038*pow(max(dot(n,normalize(view+l)),0.),17.);
    float occlusion=1.;
    if(kind<.5){
      occlusion-=.21*smoothstep(20.,40.,vLocal.z);
      float arch=smoothstep(21.,43.,-vLocal.z);
      occlusion-=(.13+.25*grasp)*arch;
      occlusion-=.19*smoothstep(17.,36.,vLocal.x)*(1.-smoothstep(5.,26.,abs(vLocal.z-10.)));
      occlusion-=.13*grasp;
    }else if(kind<1.5){
      occlusion-=.105*(1.-smoothstep(.0,16.,uv.y));
      occlusion-=.057*(1.-smoothstep(.3,2.75,abs(mod(uv.y+12.5,25.)-12.5)));
    }else if(kind<2.5){
      occlusion-=.18*smoothstep(12.,24.,abs(vLocal.z-69.));
    }
    c*=occlusion;
    c+=vec3(.94,.98,1.)*fres*(.265-.17*red+.045*fuzz);
    c=mix(c,vec3(.19,.43,.59),.43*(1.-warm)*smoothstep(.21,.98,fres));
    vec3 thread=mix(vec3(.89,.42,.076),vec3(1.,.92,.51),.66*key+.30*yarn+.04*grain);
    thread=mix(vec3(.367,.537,.641)*(.78+.35*key),thread,red);
    c=mix(c,thread,gold);
    float a=opacity*mix(.46+.50*fres,1.,warm);
    // A soft end on the sleeve prevents an abrupt cut when a tracked wrist turns.
    a*=1.-smoothstep(253.,339.,vLocal.z);
    gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
  }`

const thumbOpen=[[.765,-.29,-.58],[.685,-.254,-.73],[.429,-.146,-.891]]
const thumbFist=[[.47,-.731,-.497],[-.19,-.801,-.568],[-.808,-.342,-.481]]
// The fingers trace the outside of a 90 mm ball, and the two ends of a pinch
// meet on the pads, not along the backs of the two terminal joints.
const cupThumb=[[.811,-.553,-.234],[.49,-.817,-.317],[-.14,-.902,-.42]]
const pinchThumb=[[.569,-.708,-.426],[.172,-.569,-.803],[-.21,-.376,-.905]]
const pinchIndex=[[.113,-.69,-.71],[.1,-.921,.38],[.033,-.245,.969]]
const ring=16
const X=Array.from({length:ring},(_,i)=>cos(TAU*i/ring))
const Y=Array.from({length:ring},(_,i)=>sin(TAU*i/ring))
function cloth(){
  const pos=[],normal=[],stitch=[],faces=[]
  function vertex(x,y,z,nx,ny,nz,kind,u,v){
    pos.push(x,y,z);normal.push(nx,ny,nz);stitch.push(kind,u,v)
  }
  function bridge(a,b,num,flip=false){
    for(let j=0;j<num;j++){
      const k=(j+1)%num
      if(!flip)faces.push(a+j,b+j,a+k,b+j,b+k,a+k)
      else faces.push(a+j,a+k,b+j,b+j,a+k,b+k)
    }
  }
  function loft(rings,kind,num,exponent=1,ruffle=0){
    let last=-1
    for(let j=0;j<rings.length;j++){
      const start=pos.length/3
      const [z,w,h,dx=0,dy=0]=rings[j]
      const prev=rings[Math.max(0,j-1)],next=rings[Math.min(rings.length-1,j+1)]
      const slope=1/Math.max(.01,prev[0]-next[0])
      for(let k=0;k<num;k++){
        const a=TAU*k/num,c=cos(a),s=sin(a),r=u=>Math.sign(u)*abs(u)**exponent
        const ripple=ruffle*(.62*sin(17*a+.3*j)+.4*sin(23*a-.8*j)+.24*cos(39*a+.4*j))
        let x=dx+(w+ripple)*r(c),y=dy+(h+ripple)*r(s)
        const bump=kind===0?Math.exp(-((x-21)**2/272+(z-13)**2/675)):0
        if(s<0){
          y+=5.35*bump*s
          if(kind===0)y-=3.22*s*Math.exp(-((x+2)**2/285+(z+4)**2/778))
        }
        let nx=Math.sign(c)*abs(c)**(2-exponent)*h,ny=Math.sign(s)*abs(s)**(2-exponent)*w
        const tilt=(next[1]-prev[1])*r(c)*nx+(next[2]-prev[2])*r(s)*ny
        const n=V(nx,ny,tilt*slope).normalize()
        if(ruffle){
          const t=.19*sin(a*17-.27*j)+.09*cos(a*23+.59*j)
          n.x+=t*s;n.y-=t*c;n.z+=.16*sin(a*21+j)
        }
        if(kind===0&&s<0){
          const pit=Math.exp(-((x+2)**2/285+(z+4)**2/778))
          n.x+=bump*(x-21)*.036-pit*(x+2)*.022
          n.z+=bump*(z-13)*.015-pit*(z+4)*.008
          n.normalize()
        }
        vertex(x,y,z+ripple*.63,n.x,n.y,n.z,kind,kind===0?x:a*32,z)
      }
      if(last>=0)bridge(last,start,num)
      last=start
    }
  }
  // Palm breadth and thenar pad. The fingertip roots are buried in the curved end.
  loft([[61,26,16],[46,29,17],[36,31,17],[26,34,17.2,1],[17,36.8,16.9,1.5],
    [8,38.5,16.9,1.1],[0,39.8,16.4,.7],[-9,40.3,15.6],[-16,40.7,14.8,-.55],[-24,41,13.3,-.5],
    [-31,40.6,12.4],[-36,39.4,11.3,1],[-41,37.5,9.4,2.3],[-45,32.9,7.6,4],
    [-48,27.1,5.91,5],[-51,18.1,3.5,6.1],[-52,.1,.1,6.1]],0,48,.787)
  // Sleeve and braided edging below the sheepskin cuff.
  loft([[344,.12,.12],[338,42,41],[320,52,47],[248,48,42],[183,45,38],[151,43,34],
    [139,42,34],[133,40,33],[130,41,34],[118,39,32],[111,37,30],[106,37.5,29],[98,37,29],[85,35,25],[60,27,17]],3,48,.94,.57)
  loft([[94,31,22],[92,38,29],[89,43,34],[85,45,36],[80,46,37],[74,46,37],
    [69,46,36.5],[64,46,36],[59,45.6,35],[54,45,34.6],[50,43,33],
    [47,39.5,30],[45,35,24],[44,30,19],[43.5,25,13]],2,112,.95,1.9)
  // Digit meshes use closed, adaptive rings. Their frames follow each phalanx.
  const offsets=[]
  for(let f=0;f<5;f++){
    const start=pos.length/3;offsets.push(start)
    for(let r=0;r<profile.length;r++){
      const offset=pos.length/3
      for(let j=0;j<ring;j++)vertex(0,0,0,0,1,0,1,j*3.78,profile[r][0]*25)
      if(r)bridge(offset-ring,offset,ring)
    }
  }
  const g=new T.BufferGeometry()
  for(const [k,arr] of [['position',pos],['normal',normal],['stitch',stitch]]){
    const attr=new T.Float32BufferAttribute(arr,3)
    if(k!=='stitch')attr.setUsage(T.DynamicDrawUsage)
    g.setAttribute(k,attr)
  }
  g.setIndex(faces)
  return {g,offsets}
}
// Position (phalanges), relative girth and tip normal roll.
const profile=[
  [-.42,.0002,-.95],[-.35,.74,-.66],[-.23,1,-.26],[0,1,0],[.21,.96,0],[.5,.91,0],[.79,.88,0],
  [.92,.89,0],[1,.93,0],[1.1,.91,0],[1.26,.86,0],[1.62,.84,0],[1.87,.83,0],[2,.85,0],
  [2.13,.83,0],[2.4,.80,0],[2.59,.77,.13],[2.75,.71,.37],[2.88,.55,.69],[2.968,.32,.89],[3,.0002,1]
]
const bases=[[-29.4,-.8,-31],[-10.1,0,-36.8],[10.4,0,-39.1],[30,-.5,-35.6],[21,-6.5,22]]
const lengths=[[30.4,18.2,17.7],[39.5,23.4,19.6],[43,25.6,20.8],[38.8,22.6,19.3],[28,30.8,23]]
const girth=[9.05,10.04,10.23,9.89,12.24]
function digitRadius(i,r){
 const [along,width]=profile[r]
 const flare=1+(i===4?.418:.12)*(1-smooth(.01,i===4?1.34:.67,along))
 return girth[i]*width*flare
}

export function fingerLayout(g){
 // Packed once for the OpenXR vertex shader. Ring location and azimuth
 // are already in stitch coordinates. Preserve the exact same fingertip profile.
 const stitch=g.attributes.stitch,layout=new Float32Array(stitch.count*3)
 let k=0
 for(let i=0;i<stitch.count;i++){
   if(stitch.getX(i)!==1)continue
   const digit=Math.floor(k/(profile.length*ring)),level=Math.floor(k/ring)%profile.length
   layout[i*3]=digit+1
   layout[i*3+1]=digitRadius(digit,level)*.001
   layout[i*3+2]=profile[level][2]
   k++
 }
 if(k!==ring*profile.length*5)throw Error('Invalid digit layout')
 return new T.Float32BufferAttribute(layout,3)
}
export function createHand(scene,side){
  const dir=sign(side),root=new T.Group()
  root.name='Snow glove · '+side;root.visible=false;root.renderOrder=21
  const {g,offsets}=cloth()
  const uniform={opacity:{value:1},phase:{value:0},grasp:{value:0}}
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:uniform,transparent:true,depthWrite:false,toneMapped:false})
  // Only the nearest layer of the frosted glove blends into the snow behind it.
  // The depth pass must bend the sleeves using exactly the same vertex shader.
  const depth=new T.Mesh(g,new T.ShaderMaterial({vertexShader,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',transparent:true,colorWrite:false,depthWrite:true,toneMapped:false}))
  const mesh=new T.Mesh(g,mat)
  depth.frustumCulled=mesh.frustumCulled=false
  depth.renderOrder=20;mesh.renderOrder=21
  root.add(depth,mesh);scene.add(root)
  const vertices=g.attributes.position,normals=g.attributes.normal
  const pts=[V(),V(),V(),V()],line=[V(),V(),V()],fwd=V(),u=V(),v=V(),axis=V(),center=V()
  const inv=new T.Quaternion(),temp=V(),previous=V()
  const skin=(id,metal)=>{
    for(let j=0;j<3;j++)line[j].subVectors(pts[j+1],pts[j]).normalize()
    // The lateral axis is fixed in the digit's flexion plane, including when
    // the last phalanx turns back toward the wrist.
    if(id===4)axis.set(.52,0,.8542)
    else axis.set(1,0,0)
    let k=offsets[id]
    for(let r=0;r<profile.length;r++){
      const [a,width,nose]=profile[r],bone=clamp(Math.floor(a),0,2)
      center.lerpVectors(pts[bone],pts[bone+1],a-bone)
      const hinge=clamp(Math.round(a),1,2),d=a-hinge
      fwd.copy(line[hinge-1]).lerp(line[hinge],smooth(-.32,.32,d)).normalize()
      if(abs(d)<.23){
        const k=.17*(1-abs(d)/.23)**2
        center.addScaledVector(line[hinge],k*6).addScaledVector(line[hinge-1],-k*6)
      }
      // Parallel transport avoids a rotational jump at a curled distal joint.
      u.copy(axis).addScaledVector(fwd,-axis.dot(fwd))
      if(u.lengthSq()<.02)u.set(0,1,0).addScaledVector(fwd,-fwd.y)
      u.normalize()
      if(id===4)axis.copy(u)
      v.crossVectors(u,fwd)
      const w=digitRadius(id,r)*(1+.041*metal)
      const h=w*(.956+.06*metal)
      const side=Math.sqrt(Math.max(0,1-nose*nose))
      for(let j=0;j<ring;j++){
        const x=X[j]*w,y=Y[j]*h
        vertices.setXYZ(k,center.x+x*u.x+y*v.x,center.y+x*u.y+y*v.y,center.z+x*u.z+y*v.z)
        const a=X[j]*side,b=Y[j]*side
        normals.setXYZ(k++,a*u.x+b*v.x+nose*fwd.x,a*u.y+b*v.y+nose*fwd.y,a*u.z+b*v.z+nose*fwd.z)
      }
    }
  }
  function update({pos,quat,curl=0,pinch=0,cup=0,phase=0,opacity=1,time=0,joints=null}){
    root.visible=opacity>.003 && valid(pos) && !!quat
    if(!root.visible)return
    root.position.copy(pos);root.quaternion.copy(quat);inv.copy(quat).invert()
    let scale=1
    const w=joints?.wrist
    if(valid(w)){
      const len=temp.subVectors(w,pos).length()
      if(len>.018 && len<.105)scale=clamp(len/.0475,.70,1.4)
    }
    root.scale.set(dir*scale*.001,scale*.001,scale*.001)
    uniform.opacity.value=clamp(opacity)
    uniform.phase.value=clamp(phase,0,2)
    const mitten=smooth(1,2,phase),grip=clamp(curl)
    uniform.grasp.value=grip
    for(let i=0;i<5;i++){
      const q=clamp(grip+(1-grip)*(.009*sin(time*2.2+i*.74)+.048*(2-i)*(1-cup)))
      pts[0].set(...bases[i])
      for(let j=0;j<3;j++){
        if(i===4){
          // Abduction and opposition are independent of index flexion.
          fwd.fromArray(thumbOpen[j]).lerp(temp.fromArray(thumbFist[j]),grip)
          fwd.lerp(temp.fromArray(cupThumb[j]),cup).lerp(temp.fromArray(pinchThumb[j]),pinch).normalize()
        }else{
          const start=[.032,.09,.126][j]
          const end=[1.26,2.828,3.949][j]+[.041,-.007,.018][j]*(3-i)
          const angle=start+(end-start)*q
          const spread=([-.177,-.056,.023,.158][i]+.012*sin(time*1.83+i))*(1-q)
          fwd.set(spread*cos(angle)-q*.008*(i-1.5),-sin(angle),-cos(angle)).normalize()
          if(cup){
            const a=[.413,1.071,1.636][j]+.057*Math.abs(i-1.62)
            fwd.lerp(temp.set(.04*(i-1.5),-sin(a),-cos(a)).normalize(),cup).normalize()
          }
          if(i===3&&pinch)fwd.lerp(temp.fromArray(pinchIndex[j]),pinch).normalize()
        }
        pts[j+1].copy(pts[j]).addScaledVector(fwd,lengths[i][j])
      }
      if(joints){
        previous.set(0,0,0)
        for(let j=0;j<4;j++){
          const p=joints[ids[i][j]]
          // If a fingertip briefly disappears retain the previous bone's offset.
          if(valid(p)){
            temp.subVectors(p,pos).applyQuaternion(inv).multiplyScalar(1000/scale)
            temp.x*=dir
            if(temp.lengthSq()<225*225){
              previous.subVectors(temp,pts[j])
              pts[j].copy(temp)
              continue
            }
          }
          pts[j].add(previous)
        }
      }
      skin(i,mitten)
    }
    for(const attribute of [vertices,normals]){
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(offsets[0]*3,(attribute.count-offsets[0])*3)
      attribute.needsUpdate=true
    }
    root.updateMatrixWorld()
  }
  return {root,update}
}
