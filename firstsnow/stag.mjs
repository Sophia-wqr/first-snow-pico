// Snow stag. Local +Z forward, +Y up. One complete gait cycle travels 1.08 m.
import * as T from 'three';

const {PI,cos,sin,hypot,atan2}=Math, TAU=2*PI;
const V=(...a)=>new T.Vector3(...a);
const white=0xf9fbff, porcelain=0xeef4fa, frost=0xe1ebf4, ice=0xd5e0ed,
  shade=0xc2cfdd, earGrey=0xb7c4d1, ink=0x172536, velvet=0x405268,
  horn=0xf4e8c9, tip=0xfff4d8, gold=0xd2af67, umber=0x806043,
  silk=0xb78a4a, wine=0x80542a;
function pivot(parent,name,x=0,y=0,z=0){
  const o=new T.Group(); o.name=name; o.position.set(x,y,z); parent.add(o); return o;
}

// Loft a closed, faceted skin through hand-positioned elliptic cross sections.
// A section is [axis position, radius across, radius in profile, profile offset, x offset].
function skin(parent,col,rows,axis='y',n=12,offset=0){
  const rings=rows.map(([t,w,h,s=0,c=0])=>Array.from({length:n},(_,j)=>{
    const a=(j+offset)*TAU/n,u=w*sin(a),v=h*cos(a);
    return axis==='y'?V(c+u,t,s+v):V(c-u,s+v,t);
  }));
  return surface(parent,col,rings);
}
function surface(parent,col,rings){
  const pos=[], n=rings[0].length;
  function tri(a,b,c){pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)}
  for(let k=1;k<rings.length;k++){
    const a=rings[k-1],b=rings[k];
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      if((i+k)%2===1){tri(a[i],a[j],b[j]);tri(a[i],b[j],b[i])}
      else {tri(a[i],a[j],b[i]);tri(a[j],b[j],b[i])}
    }
  }
  const a=rings[0],b=rings[rings.length-1];
  for(let j=1;j<n-1;j++){tri(a[0],a[j+1],a[j]);tri(b[0],b[j],b[j+1])}
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,metalness:col===gold?.34:0,roughness:col===ink?.4:.83,flatShading:true}));
  parent.add(mesh);
  return mesh;
}
// Parallel-transport the local cross section so antler forks taper without twisting.
function branch(p,c,path,n=7){
  const q=path.map(([x,y,z])=>V(x,y,z));
  let a=V(0,0,1);
  const rings=q.map((pt,i)=>{
    const d=q[Math.min(q.length-1,i+1)].clone().sub(q[Math.max(0,i-1)]).normalize();
    if(Math.abs(a.dot(d))>.98)a=V(1,0,0);
    const b=d.clone().cross(a).normalize();a=b.clone().cross(d).normalize();
    return Array.from({length:n},(_,j)=>{
      const angle=TAU*j/n,r=path[i][3];
      return pt.clone().addScaledVector(a,r*cos(angle)).addScaledVector(b,r*sin(angle));
    });
  });
  return surface(p,c,rings);
}
function crown(skull,s){
  const shoot=(pts,c=horn)=>branch(skull,c,pts.map(([x,y,z,r])=>[x*s,y,z,r]),7);
  // Pedicle and burr. The beam sweeps first outwards, then backwards and in.
  shoot([[.072,.099,.034,.042],[.102,.181,.015,.032],[.111,.2,.011,.033]],porcelain);
  shoot([[.094,.159,.019,.041],[.10,.174,.017,.046],[.113,.192,.01,.04]],0xe1cfa6);
  shoot([[.103,.176,.012,.035],[.146,.235,-.014,.033],[.236,.277,-.078,.031],
    [.332,.317,-.145,.028],[.402,.392,-.199,.025],[.441,.471,-.242,.022],
    [.448,.572,-.274,.018],[.416,.677,-.281,.012],[.36+.013*s,.773+.017*s,-.255,.002]]);
  // Brow tine, bay, trez and the smaller outer points of the crown.
  shoot([[.133,.226,-.011,.024],[.159,.26,.069,.021],[.158,.325,.151,.016],[.125,.401,.21,.008],[.113,.446,.219,.0018]],tip);
  shoot([[.224,.274,-.069,.023],[.263,.338,-.022,.02],[.275,.439,.013,.015],[.261,.528,.021,.009],[.228,.591,.006,.0018]]);
  shoot([[.334,.321,-.147,.022],[.378,.386,-.091,.02],[.396,.466,-.046,.016],[.389,.537,-.049,.009],[.364,.594,-.071,.002]],tip);
  shoot([[.435,.467,-.238,.019],[.507,.521,-.224,.016],[.563,.596,-.194,.012],[.583,.671,-.171,.002]]);
  shoot([[.449,.568,-.274,.015],[.474,.618,-.332,.012],[.48,.695,-.372,.006],[.47,.741,-.369,.0018]],tip);
}
function makeEar(skull,s){
  const ear=pivot(skull,'Pinna',s*.103,.066,-.023);
  // Long leaf with a shallow, recessed inner cup.
  skin(ear,porcelain,[[0,.021,.024],[.055,.057,.036],[.113,.073,.033],
    [.173,.052,.028],[.23,.018,.016],[.253,.002,.003]],'y',8);
  skin(ear,earGrey,[[.031,.012,.008,.023],[.073,.038,.012,.026],[.128,.05,.012,.024],
    [.177,.029,.01,.022],[.223,.003,.003,.016]],'y',8);
  return ear;
}
function makeHead(neck){
  const head=pivot(neck,'Poll',0,.745,.055);
  // From occiput to tapered nasal bridge and chin.
  skin(head,white,[[-.131,.028,.044,-.003],[-.094,.097,.106,.017],
    [-.024,.138,.143,.018],[.056,.139,.154,.007],[.136,.124,.141,-.018],
    [.196,.102,.118,-.047],[.243,.085,.103,-.071],[.326,.073,.08,-.104],
    [.398,.079,.066,-.125],[.438,.06,.05,-.131],[.453,.031,.03,-.128]],'z',12);
  skin(head,porcelain,[[.013,.081,.045,-.102],[.098,.107,.062,-.108],
    [.186,.092,.046,-.139],[.287,.063,.035,-.162],[.37,.064,.03,-.178],[.419,.038,.016,-.177]],'z',10);
  skin(head,ink,[[.391,.061,.03,-.107],[.424,.079,.042,-.108],
    [.452,.066,.041,-.112],[.468,.039,.026,-.12]],'z',10);
  const nose=new T.Object3D();nose.name='Breath';nose.position.set(0,-.127,.468);head.add(nose);
  const eyes=[],ears=[];
  for(const s of [-1,1]){
    const mirror=pts=>pts.map(([x,y,z,r])=>[s*x,y,z,r]);
    // Narrow tear marks, brow ridges, black almond eyes and a single glint.
    branch(head,shade,mirror([[.13,.023,.117,.012],[.125,.012,.159,.009],[.107,-.014,.191,.003]]));
    branch(head,porcelain,mirror([[.109,.069,.064,.012],[.124,.073,.104,.018],[.124,.064,.142,.014],[.105,.042,.19,.005]]));
    const eye=pivot(head,'Eye',s*.128,.036,.134);
    eye.rotation.y=s*1.102;eye.rotation.z=-s*.169;
    skin(eye,ink,[[-.02,.032,.017],[-.005,.039,.025],[.009,.032,.022],[.016,.014,.013]],'z',10);
    skin(eye,white,[[.011,.006,.006,.006,-.008],[.017,.006,.006,.006,-.008]],'z',7);
    eyes.push(eye);
    branch(head,velvet,mirror([[.034,-.115,.462,.003],[.054,-.108,.457,.007],[.068,-.097,.44,.004]]),5);
    branch(head,velvet,mirror([[.071,-.156,.35,.0015],[.069,-.161,.389,.0028],[.053,-.166,.423,.0015],[.004,-.165,.449,.001]]),5);
    const antler=pivot(head,'Crown');crown(antler,s); ears.push(makeEar(head,s));
  }
  return {head,nose,ears,eyes};
}
function makeBell(neck){
  // A single oxblood silk band laid along the sloping throat.
  skin(neck,silk,[[.345,.182,.205,.026],[.356,.182,.206,.026],[.397,.172,.195,.03]],'y',16);
  skin(neck,wine,[[.344,.183,.207,.026],[.353,.183,.207,.026]],'y',16);
  const bell=pivot(neck,'Bell',0,.36,.225);
  skin(bell,gold,[[-.105,.029,.029],[-.097,.045,.045],[-.073,.056,.056],[-.048,.05,.05],
    [-.033,.036,.036],[-.025,.018,.018],[-.009,.009,.009],[0,.01,.01]],'y',12);
  skin(bell,umber,[[-.078,.056,.056],[-.074,.057,.057]],'y',12);
  skin(bell,gold,[[-.074,.058,.058],[-.067,.058,.058]],'y',12);
  branch(bell,umber,[[0,-.103,.014,.002],[0,-.098,.044,.003],[0,-.084,.053,.004]],6);
  return bell;
}
function makeLeg(root,s,fore){
  const z=fore?.546:-.54, x=s*(fore?.143:.148);
  const upper=pivot(root,fore?'Shoulder':'Haunch',x,1.18,z);
  const shank=pivot(root,fore?'Metacarpal':'Metatarsal',x,.49,z);
  const foot=pivot(root,'Hoof',x,0,z);
  if(fore){
    skin(upper,porcelain,[[-.642,.041,.048,.014],[-.593,.051,.064,.002],
      [-.529,.045,.056,-.006],[-.403,.058,.074,-.041],[-.307,.076,.097,-.075],
      [-.247,.091,.133,-.075],[-.118,.114,.165,-.007],[.04,.096,.17,-.036],
      [.136,.073,.101,-.078],[.177,.019,.025,-.137]],'y',10);
  }else{
    skin(upper,porcelain,[[-.712,.041,.051,.002],[-.659,.052,.077,-.018],
      [-.58,.052,.076,.016],[-.471,.074,.113,.064],[-.391,.092,.154,.081],
      [-.27,.119,.212,.05],[-.144,.128,.237,-.003],[-.045,.137,.227,-.036],
      [.072,.107,.182,-.039],[.147,.046,.083,-.045]],'y',12);
  }
  skin(shank,frost,[[-.452,.032,.033,.003],[-.432,.042,.048,-.008],[-.394,.042,.047,-.014],
    [-.335,.031,.036,-.007],[-.17,.033,.036,-.003],[-.078,.04,.042,-.004],
    [-.023,.048,.052,0],[.023,.038,.042,0]],'y',9);
  // Fetlock, dark coronet and two distinct tapered toes.
  skin(foot,ice,[[.057,.046,.053,.019],[.088,.042,.045,.013],[.135,.037,.041,-.003],[.16,.024,.026,-.006]],'y',9);
  for(const f of [-1,1]){
    skin(foot,ink,[[0,.024,.077,.036,f*.026],[.018,.027,.076,.036,f*.026],
      [.053,.026,.055,.014,f*.023],[.077,.019,.039,.01,f*.019]],'y',8,.5);
  }
  const link=(o,y0,z0,y1,z1,length)=>{
    o.position.y=y0;o.position.z=z0;
    o.rotation.x=-atan2(z1-z0,y0-y1);
    o.scale.y=hypot(y1-y0,z1-z0)/length;
  };
  return (phase,w,bob,sway)=>{
    // Four-beat lateral sequence. The stance moves backwards at exactly 1.08 m per cycle.
    const f=((phase/TAU+(s===1?.5:0)+(fore?0:.25))%1+1)%1;
    const contact=.61, t=Math.max(0,(f-contact)/(1-contact));
    const step=1.08*(contact*.5-f+t*t*(3-2*t))*w;
    const lift=sin(t*PI)**2*w;
    const baseY=(fore?1.177:1.193)+bob,baseZ=z+step*(fore?.19:.142);
    const stanceBias=s*(fore?.075:-.096)*(1-w);
    const ankleY=.128+lift*(fore?.144:.135),ankleZ=z+step+(fore?.021:-.047)+stanceBias;
    const jointY=baseY+(ankleY-baseY)*(fore?.588:.608);
    const jointZ=baseZ+(ankleZ-baseZ)*(fore?.588:.608)+(fore?.027+.152*lift:-.122-.058*lift);
    link(upper,baseY,baseZ,jointY,jointZ,fore?.615:.676);
    link(shank,jointY,jointZ,ankleY,ankleZ,.424);
    upper.position.x=x+sway*.72;shank.position.x=x+sway*.29;
    const toe=lift*(.35+.54*cos(t*PI));
    foot.rotation.x=toe;foot.position.y=ankleY-.128*cos(toe);foot.position.z=ankleZ-.128*sin(toe);
  };
}

export function stag(){
  const root=new T.Group();root.name='Winter Stag';
  const chest=pivot(root,'Torso');
  // Long sloping back, narrow flank and full brisket.
  skin(chest,white,[[-.872,.052,.116,1.061],[-.834,.156,.199,1.088],
    [-.736,.215,.265,1.103],[-.586,.248,.284,1.111],[-.391,.236,.251,1.117],
    [-.217,.213,.25,1.098],[-.046,.232,.291,1.063],[.161,.256,.323,1.041],
    [.354,.256,.335,1.06],[.49,.244,.311,1.084],[.619,.212,.278,1.092],
    [.718,.153,.21,1.1],[.784,.076,.126,1.128],[.808,.027,.063,1.16]],'z',14);
  const tail=pivot(chest,'Tail',0,1.265,-.789);
  skin(tail,frost,[[-.276,.006,.015,-.147],[-.199,.053,.047,-.147],
    [-.123,.073,.062,-.118],[-.058,.068,.066,-.067],[.017,.037,.034,-.015]],'y',9);
  const neck=pivot(chest,'Neck',0,1.16,.494);
  skin(neck,white,[[-.149,.173,.205,.035],[-.012,.241,.273,.031],
    [.129,.242,.281,.01],[.256,.202,.228,.017],[.349,.173,.2,.024],
    [.423,.156,.178,.031],[.564,.123,.147,.032],[.687,.117,.136,.043],
    [.751,.105,.11,.04],[.815,.062,.065,.031]],'y',12);
  // Pointed winter ruff and nape accent planes.
  skin(neck,porcelain,[[-.258,.009,.015,.187],[-.149,.095,.074,.195],
    [.014,.157,.128,.189],[.12,.142,.104,.199],[.224,.118,.075,.187],[.339,.062,.036,.17]],'y',9);
  skin(neck,frost,[[.055,.043,.053,-.184],[.194,.09,.079,-.179],
    [.311,.062,.071,-.136],[.38,.033,.028,-.109]],'y',8);
  const {head,nose,ears,eyes}=makeHead(neck),bell=makeBell(neck);
  const legs=[-1,1].flatMap(s=>[makeLeg(root,s,true),makeLeg(root,s,false)]);
  function animate({time=0,phase=0,walk=0,look=0,bow=0,breath=0,ear=0}={}){
    const inhale=sin(time*2.11),bob=.004*inhale+.016*sin(2*phase-.62)*walk;
    const sway=.017*walk*sin(phase-.23);
    chest.position.set(sway,bob,.006*walk*cos(2*phase));
    chest.scale.x=1+.009*inhale+.014*breath;
    tail.rotation.x=.057*sin(time*2.4)+.08*walk;
    tail.rotation.z=.085*sin(time*1.74)+.12*walk*cos(phase);
    const lean=.444+.883*bow+.01*inhale-.019*breath+.038*walk*cos(2*phase-.5);
    neck.rotation.set(lean,.39*look,-.019*walk*sin(phase),'YXZ');
    head.rotation.set(.309*bow-lean+.022*inhale+.025*walk*cos(phase*2-.8)-.027*breath,
      .61*look,.031*sin(time*.87)+.031*ear,'XYZ');
    bell.rotation.set(-lean-.1+.087*walk*sin(phase*2)+.035*sin(time*3),0,.08*sin(time*2.2)+.19*walk*sin(phase));
    const blink=1-.93*Math.max(0,1-Math.abs(((time+.99)%4.06)-2.03)/.093);
    for(let i=0;i<2;i++){
      const s=i*2-1,twitch=Math.sin(3.7*time+s)*.037+.012*walk*cos(phase);
      ears[i].rotation.set(-.203+twitch,s*(.22-.11*ear),-s*(1.167-.355*ear+twitch)+.095*look,'YZX');
      eyes[i].scale.y=blink;
    }
    for(const update of legs)update(phase,walk,bob,sway);
  }
  animate();return {root,animate,nose,head,neck,chest,eyes,ears};
}
