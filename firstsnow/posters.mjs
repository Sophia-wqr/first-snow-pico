import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import fs from 'node:fs'
const bundle=await build({stdin:{contents:"import {winter} from './world.mjs'; import {companion} from './companion.mjs'; import {halo,glint,sprite} from './kit.mjs';import * as T from 'three';Object.assign(window,{T,winter,companion,halo,glint,sprite})",resolveDir:process.cwd()},bundle:true,platform:'browser',write:false})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1080,height:1080}})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))})
 await p.addScriptTag({content:bundle.outputFiles[0].text})
 const folder='../snowxr/runtime/'
 fs.mkdirSync(folder,{recursive:true})
 await p.evaluate(()=>{
    const T=window.T,renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false})
    renderer.setPixelRatio(1)
    const world=new T.Scene(),land=new T.Group(),cam=new T.PerspectiveCamera(49,1,.01,120)
    world.add(land)
    let animate=winter(world,land),deer=companion(world)
    animate(15.73,1,.2,false,.0,'cover',0)
    const sun=world.children.find(o=>o.material?.uniforms?.sun).material.uniforms.sun.value
    const stars=[]
    let seed=12450,rand=()=>((seed=seed*16807%2147483647)/2147483647)
    for(let i=0;i<78;i++){
        let v=sprite(world,i%6?halo:glint,i%3==0?0xffc566:0xffffff,.008+.028*rand(),(rand()-.5)*1.73,.76+rand()*1.55,-1.3-rand()*.74)
        v.material.opacity=.2+rand()*.56
        v.material.blending=T.AdditiveBlending
        stars.push(v)
    }
    const light=new T.DirectionalLight(0xe2eaff,.81);light.position.set(-3,2,2);world.add(light)
    window.paintPortrait=(z,fov,height,yaw,look,growth,sunx,suny,wide=false,x=0)=>{
        let w=wide?2560:1024,h=wide?1440:1024
        renderer.setSize(w,h,false)
        cam.fov=fov;cam.aspect=w/h;cam.updateProjectionMatrix()
        cam.position.set(0,height,0)
        sun.set(sunx,suny,-1).normalize()
        deer.pose({pos:new T.Vector3(x,0,-z),size:1,yaw,look,t:.78,phase:.5,bow:.05,growth,sniff:-1})
        const eye=deer.head.getWorldPosition(new T.Vector3()).lerp(deer.nose.getWorldPosition(new T.Vector3()),.18)
        deer.root.position.x+=x-eye.x
        cam.position.y=eye.y+height; cam.rotation.set(.0,.0,0)
        renderer.render(world,cam)
        const c=document.createElement('canvas');c.width=w;c.height=h
        const ctx=c.getContext('2d');ctx.drawImage(renderer.domElement,0,0)

        const band=ctx.createLinearGradient(0,0,wide?w:0,wide?0:h)
        band.addColorStop(0,'rgba(4,13,37,.58)');band.addColorStop(.38,'rgba(8,13,33,.37)');band.addColorStop(.67,'rgba(14,20,42,0)');band.addColorStop(1,'rgba(1,12,39,.05)')
        ctx.fillStyle=band;ctx.fillRect(0,0,w,h)
        let radial=ctx.createRadialGradient(w*(wide?.632:.5),h*.464,h*.12,w*.5,h*.431,h*(wide?1.07:.814))
        radial.addColorStop(0,'rgba(5,14,38,0)');radial.addColorStop(1,'rgba(0,8,27,.51)')
        ctx.fillStyle=radial;ctx.fillRect(0,0,w,h)
        function flare(x,y,long,opacity=1) {
          ctx.save(); ctx.translate(x,y);ctx.globalAlpha=opacity
          let radius=long*1.8, g=ctx.createRadialGradient(0,0,0,0,0,radius)
          g.addColorStop(0,'rgba(255,218,155,.48)');g.addColorStop(.51,'rgba(255,197,110,.1)');g.addColorStop(1,'rgba(212,187,100,0)')
          ctx.fillStyle=g; ctx.fillRect(-radius,-radius,radius*2,radius*2)
          ctx.scale(long*.72,long)
          ctx.fillStyle='#ffedbb';ctx.beginPath();ctx.moveTo(-1,0);ctx.quadraticCurveTo(0,-.04,0,-1);ctx.quadraticCurveTo(.02,-.07,1,0);ctx.quadraticCurveTo(.03,.029,0,1);ctx.quadraticCurveTo(-.015,.071,-1,0);ctx.fill()
          ctx.restore()
        }
        function spaced(text,cx,y,font,space,color,amount=1) {
          ctx.save();ctx.textBaseline='middle';ctx.textAlign='center';ctx.font=font;ctx.fillStyle=color
          ctx.globalAlpha=amount;ctx.letterSpacing=space+'px'
          ctx.shadowColor='rgba(4,7,23,.88)';ctx.shadowBlur=13;ctx.shadowOffsetY=4
          ctx.fillText(text,cx+space*.5,y);ctx.restore()
        }
        const S=wide?1:.616, cx=w*(wide?.3:.5),cy=h*(wide?.446:.184)
        let g=ctx.createLinearGradient(0,cy-S*114,0,cy+S*108)
        g.addColorStop(0,'#fff7e6');g.addColorStop(.43,'#fff4db');g.addColorStop(1,'#ffc476')
        spaced('白色平安夜',cx,cy,'600 '+(177*S)+'px "Songti SC","STSong",serif',24*S,g)
        spaced('初雪之城',cx,cy+S*177,'600 '+(54*S)+'px "Songti SC","STSong",serif',24*S,'#ffde9f')
        ctx.lineWidth=1.4*S
        for(let s of [-1,1]){
          let a=ctx.createLinearGradient(cx+s*219*S,0,cx+s*455*S,0)
          a.addColorStop(0,'rgba(255,215,139,.69)');a.addColorStop(1,'rgba(252,217,148,.01)')
          ctx.strokeStyle=a
          ctx.beginPath();ctx.moveTo(cx+s*216*S,cy+177*S);ctx.lineTo(cx+s*484*S,cy+177*S);ctx.stroke()
          flare(cx+s*195*S,cy+177*S,16*S)
        }
        if(wide)spaced('给山那边的孩子，送去第一场雪。',cx,cy+S*326,'400 '+(43*S)+'px "Songti SC","STSong",serif',11*S,'#e6ecff')
        let rr=13921,ran=()=>((rr=rr*16807%2147483647)/2147483647)
        for(let k=0;k<85;k++){
            const px=w*ran(),py=h*ran(),r=ran(),near=px/w>.55 && px/w<.9&&py/h>.26&&py/h<.9
            if(near||Math.abs(px-cx)<S*537&&Math.abs(py-cy)<S*(wide?354:235))continue
            let size=4+r*r*23*S
            if (k%5==0)flare(px,py,size,.48+ran()*.33)
            else{
              ctx.save();ctx.shadowColor='#c6e2fa';ctx.shadowBlur=size*.55;ctx.fillStyle='rgba(248,253,255,'+(.32+ran()*.51)+')'
              ctx.beginPath();ctx.arc(px,py,size*.136,0,Math.PI*2);ctx.fill();ctx.restore()
            }
        }
        flare(cx+361*S,cy-130*S,41*S)
        return c.toDataURL('image/jpeg',.961).split(',')[1]
    }
 })
 const cases=[[3.16,40,.17,-1.07,.789,.883,.157,.172,true,.81],[3.61,42,.39,-1.21,.887,.866,.557,.138,true,1.072],[2.69,40,.428,-1.06,.72,.687,-.237,.15,false,.012],[3.22,42,.468,-1.19,.68,.938,-.223,.133,false,-.018]]
 for(let [i,v] of cases.entries())fs.writeFileSync(folder+'poster_'+i+'.jpg',Buffer.from(await p.evaluate(v=>window.paintPortrait(...v),v),'base64'))
}finally{await browser.close()}
