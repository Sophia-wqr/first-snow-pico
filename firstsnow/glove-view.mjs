import {build} from 'esbuild'
import fs from 'node:fs'
const script=String.raw`
import * as T from 'three'
import {createHand} from './hands.mjs'
const $=id=>document.getElementById(id),cv=$('scene'),flip=$('spin'),V=(...a)=>new T.Vector3(...a)
let engine
try{engine=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:false})}catch(e){$('oops').hidden=false;throw e}
const camera=new T.PerspectiveCamera(41,1,.01,8),scene=new T.Scene()
const hands=['left','right'].map(s=>createHand(scene,s))
const balls=hands.map(()=>{
 const g=new T.IcosahedronGeometry(.045,4)
 let p=g.attributes.position
 for(let i=0;i<p.count;i++){const v=V().fromBufferAttribute(p,i);v.multiplyScalar(1+.028*Math.sin(v.x*177)*Math.cos(v.z*222));p.setXYZ(i,v.x,v.y,v.z)}
 g.computeVertexNormals()
 const o=new T.Mesh(g,new T.MeshStandardMaterial({color:0xf1faff,roughness:.96}));scene.add(o);return o
})
const key=new T.DirectionalLight(0xffefcf,2.3);key.position.set(-2,4,1)
scene.add(key,new T.HemisphereLight(0xe9fbff,0x598ab9,1.86))
function resize(){
 const w=cv.clientWidth,h=cv.clientHeight
 camera.aspect=w/h;camera.fov=2*Math.atan(.39/Math.min(camera.aspect,1.33))*180/Math.PI
 camera.updateProjectionMatrix()
 engine.setPixelRatio(Math.min(window.devicePixelRatio,2.2));engine.setSize(w,h,false)
}
resize();addEventListener('resize',resize)
const controls=Array.from(document.querySelectorAll('button[data-pose]'))
const states=[
 [0,.024,0,0,1.37,'雪花绣在手背上，翻过手看掌心的缝线。'],
 [105,.14,1,0,1.01,'让拇指碰到食指，捏住，再往上提。'],
 [143,.13,0,1,.73,'掌心托住雪球，向前一送，松开手指。'],
 [157,1,0,0,1.17,'四指收进掌心，拇指搭在外面。张手就能撒雪。']
]
let at=0,turn=0,current=[...states[0]],colour=2,dye=2,drag=null,time=0,active=0
function update(n){
 const value=Math.max(0,Math.min(180,Math.round(n)));flip.value=value;turn=value
 $('face').textContent=value<55?'手背':value<125?'侧面':'掌心'
 $('degree').textContent=value+'°'
 flip.style.setProperty('--range',value/1.8+'%')
}
function pose(i){
 at=i;controls.forEach((b,n)=>b.setAttribute('aria-pressed',n===i?'true':'false'))
 $('hint').textContent=states[i][5];update(states[i][0])
}
controls.forEach((b,i)=>b.onclick=()=>pose(i))
flip.oninput=()=>update(Number(flip.value))
$('back').onclick=()=>update(0);$('palm').onclick=()=>update(180)
$('color').onclick=()=>{colour=3-colour;$('color').textContent=colour===2?'换雪白手套':'换红手套'}
cv.onpointerdown=e=>{drag={x:e.clientX,turn};cv.setPointerCapture(e.pointerId)}
cv.onpointermove=e=>{if(drag)update(drag.turn+(e.clientX-drag.x)*254/cv.clientWidth)}
cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=()=>drag=null
addEventListener('keydown',e=>{
 if(e.target===flip)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){update(turn+(e.key==='ArrowLeft'?-9:9));e.preventDefault()}
 if('1234'.includes(e.key))pose(Number(e.key)-1)
})
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
function draw(stamp){
 if(!document.hidden){
    const dt=Math.min(.079,(stamp-time)*.001),g=reduced?1:1-Math.exp(-dt*12)
    time=stamp
    let change=Math.abs(dye-colour)
    for(let p=0;p<5;p++){
       let target=p?states[at][p]:turn
       change+=Math.abs(current[p]-target)
       current[p]+=(target-current[p])*g
    }
    dye+=(colour-dye)*g
    if(change>.0001||active++<3||cv.width!==Math.floor(cv.clientWidth*engine.getPixelRatio())){
      const [roll,curl,pinch,cup,pitch]=current
      hands.forEach((h,k)=>{
        const s=k?1:-1
        const pos=V(s*.099,-.031-.022*cup,-.487)
        const quat=new T.Quaternion().setFromEuler(new T.Euler(pitch,s*.044,-s*roll*Math.PI/180,'YXZ'))
        h.update({pos,quat,curl,pinch,cup,phase:dye,opacity:1,time:0})
        const b=balls[k];b.visible=cup>.17;b.position.copy(pos).add(V(0,-.063,-.027).applyQuaternion(quat));b.scale.setScalar(cup)
      })
      engine.render(scene,camera)
      if(change>.0001)active=0
    }
 }
 requestAnimationFrame(draw)
}
addEventListener('resize',()=>active=0)
pose(0);requestAnimationFrame(draw)
`
const css=`
*{box-sizing:border-box}html{color-scheme:dark}body{min-height:100svh;margin:0;background:radial-gradient(ellipse 65% 62% at 50% 44%,#395776 0%,#1b304c 53%,#0d182c 99%);font:15px/1.6 system-ui,sans-serif;color:#fffaef;display:grid;place-items:center;overflow-x:hidden}
main{max-width:1120px;margin:0 auto;width:92vw;padding:clamp(18px,3vh,34px) 0}
small{letter-spacing:.24em;color:#b8cee0;font-size:10px;font-family:Georgia,serif}
h1{font:400 clamp(26px,4vw,41px) "Songti SC",serif;letter-spacing:.1em;padding:0;margin:5px 0 2px}
header,section,nav{display:flex;align-items:center;justify-content:space-between;gap:6px}
button{font:inherit;appearance:none;cursor:pointer;color:inherit;background:none;border:none;outline-offset:6px}
button:hover{color:#ffdb92}button:focus-visible{outline:1px solid #ffe3b9}
#color{font-size:13px;color:#ffdf9d;border:1px solid #cfaf7555;line-height:2.8;border-radius:8em;padding:0 1.3em}
figure{position:relative;margin:6px 0 14px;overflow:hidden;mask-image:linear-gradient(0deg,transparent,#000 8%)}
canvas{width:100%;height:clamp(310px,50vh,640px);display:block;cursor:ew-resize;touch-action:none}
figcaption{pointer-events:none;position:absolute;top:8%;right:4px;font-size:13px;letter-spacing:.18em;color:#d1e4ee}
b{font:italic 22px Georgia,serif;color:#f4d8aa;display:inline-block;text-align:right;width:50px;letter-spacing:0}
section{max-width:610px;margin:auto;color:#f6d7a5;font-size:14px}section button{flex-shrink:0}
input{width:100%;appearance:none;height:4px;margin:0 14px;cursor:ew-resize;background:linear-gradient(90deg,#d8b473 var(--range),#455c75 var(--range));border-radius:10px}
input::-webkit-slider-thumb{appearance:none;background:#fff5df;width:16px;height:16px;border-radius:50%;box-shadow:0 0 0 6px #ffeda21f}
nav{margin:20px auto 8px;max-width:530px;gap:5px}nav button{flex:1;font:500 16px/2.6 "Songti SC",STSong,serif;border-radius:9em;letter-spacing:.12em;color:#bdccdf}nav button[aria-pressed=true]{background:#fcdfac;color:#17253c}
p{text-align:center;color:#c1d0df;font-size:14px;margin:16px auto 2px}
footer{text-align:center;color:#8ea2bd;font-size:12px;letter-spacing:.03em;margin-top:15px}
@media(max-width:560px){body{font-size:12px}canvas{height:clamp(262px,86vw,420px)}figcaption{top:2px;right:8px;font-size:11px}p{font-size:13px}#color{font-size:12px}small{letter-spacing:.1em}main{width:90vw}nav button{font-size:15px}footer{font-size:11px}b{font-size:17px}}
`
const r=await build({stdin:{contents:script,resolveDir:process.cwd()},bundle:true,write:false,minify:true,target:'es2020'})
const output=process.env.SNOW_OUT||'../dist'
fs.mkdirSync(output,{recursive:true})
fs.writeFileSync(output+'/手套·翻转试看.html',`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>白色平安夜 · 翻转手套</title><style>${css}</style><!-- ${fs.readFileSync('../node_modules/three/LICENSE','utf8')} --></head>
<body><main><header><div><small>WHITE CHRISTMAS EVE　 /　 FIRST SNOW</small><h1>翻转手套</h1></div><button id="color">换雪白手套</button></header>
<figure><canvas id="scene" aria-label="手套三维预览，左右拖动转腕"></canvas><figcaption><span id="face"></span> <b id="degree"></b></figcaption></figure>
<section><button id="back">手背</button><input aria-label="转腕角度" type="range" min="0" max="180" step="1" value="0" id="spin"><button id="palm">掌心</button></section>
<nav aria-label="选择手势"><button data-pose="0">张开</button><button data-pose="1">捏合</button><button data-pose="2">捧雪</button><button data-pose="3">握拳</button></nav>
<p id="hint" aria-live="polite"></p><p id="oops" hidden>请用支持 WebGL 2 的浏览器打开。</p>
<footer>左右拖动手套或滑杆转腕　·　游戏模型预览，动作由滑杆控制</footer></main>
<script>${r.outputFiles[0].text.replaceAll('</script','<\\/script')}</script></body></html>`)

