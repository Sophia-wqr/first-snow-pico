// After the QA build, run "node xr-check.mjs" for both suites.
// "node xr-check.mjs --hands" runs only the synthetic 25-joint input suite (no browser).
import assert from 'node:assert/strict'
import * as T from 'three'
import {chromium} from 'playwright-core'

async function checkHandInput(){
  // kit.mjs draws two static textures during import. This no-op context is
  // scoped to this Node import only. Runtime controls and gesture logic are real.
  const original=Object.getOwnPropertyDescriptor(globalThis,'document')
  const noop=()=>{}
  const ctx={createRadialGradient:()=>({addColorStop:noop}),fillRect:noop,translate:noop,rotate:noop,
    beginPath:noop,moveTo:noop,quadraticCurveTo:noop,fill:noop}
  let controls
  try {
    globalThis.document={createElement:()=>({getContext:()=>ctx})}
    ;({controls}=await import('./input.mjs'))
  } finally {
    if(original)Object.defineProperty(globalThis,'document',original)
    else delete globalThis.document
  }
  const V=(...args)=>new T.Vector3(...args)
  const view=new T.PerspectiveCamera(),rig=new T.Group(),shared=new T.Group()
  const ref={},viewer={position:V(),orientation:new T.Quaternion()},log=[]
  let now=0,pinchOnly=false
  const actions=controls({view,rig,shared,sim:false,pinchOnly:()=>pinchOnly,time:()=>now,
    renderer:{xr:{getReferenceSpace:()=>ref}},start:noop,quit:noop,fail:assert.fail,
    begin:data=>log.push('grab '+data.side),
    end:data=>log.push('throw '+data.side),
    cancel:side=>log.push('cancel '+side)})
  function skeleton(side,curl,pinch=false){
    const mirrors=side==='left'?1:-1
    const q=new T.Quaternion().setFromEuler(new T.Euler(.52,-.24*mirrors,.14))
    const palm=V(-.17*mirrors,-.19,-.39)
    const joint=(x,y,z)=>V(x*mirrors,y,z).multiplyScalar(.001).applyQuaternion(q).add(palm)
    const j={wrist:joint(0,0,47)}
    for(const [i,finger] of ['pinky','ring','middle','index'].entries()){
      const prefix=finger+'-finger-',x=(i-1.5)*20
      let y=0,z=-39
      j[prefix+'metacarpal']=joint(x*.48,0,21)
      j[prefix+'phalanx-proximal']=joint(x,y,z)
      for(const [name,size,a] of [['phalanx-intermediate',39,1.29],['phalanx-distal',23,2.93],['tip',18,4.02]]){
        y-=Math.sin(a*curl)*size;z-=Math.cos(a*curl)*size
        j[prefix+name]=joint(x,y,z)
      }
    }
    j['thumb-metacarpal']=joint(19,-5,21)
    j['thumb-phalanx-proximal']=joint(38,-12,6)
    j['thumb-phalanx-distal']=joint(50,-17,-18)
    j['thumb-tip']=pinch?j['index-finger-tip'].clone().add(V(.011,0,0)):joint(70,-18,-42)
    return j
  }
  function makeHand(handedness){
    const map=skeleton(handedness,0)
    const hand=new Map(Object.keys(map).map(name=>[name,{jointName:name,handedness}]))
    assert.equal(hand.size,25)
    return {handedness,hand,targetRaySpace:{},gripSpace:{},targetRayMode:'tracked-pointer'}
  }
  const left=makeHand('left'),right=makeHand('right')
  const pose={left:skeleton('left',0),right:skeleton('right',0)}
  const f={
    session:{inputSources:[left,right]},
    getViewerPose:()=>({transform:viewer}),
    getPose:()=>({transform:viewer}),
    getJointPose:({jointName,handedness})=>{
      const position=pose[handedness]?.[jointName]
      return position?{transform:{position,orientation:viewer.orientation},radius:.007}:null
    }
  }
  function frames(n){for(let i=0;i<n;i++){now+=1/72;actions.read(f,1/72)}}
  frames(8)
  assert.deepEqual(log,[])
  assert.ok(Math.abs(actions.input('left').palm.y-1.36)<.01)
  pose.left=skeleton('left',1)
  frames(17)
  assert.ok(actions.input('left').curl>.69)
  assert.deepEqual(log,['grab left'])
  // Brief occlusion must not release the held snowball.
  pose.left=null;frames(5)
  pose.left=skeleton('left',.93);frames(10)
  assert.deepEqual(log,['grab left'])
  pose.left=skeleton('left',0);frames(17)
  assert.deepEqual(log,['grab left','throw left'])
  // Pinch without a fist, followed by deliberate release.
  pose.right=skeleton('right',0,true);frames(16)
  assert.ok(actions.input('right').pinch>.77)
  pose.right=skeleton('right',0);frames(16)
  assert.deepEqual(log.slice(2),['grab right','throw right'])
  // Losing either the joint stream or the entire source must cancel once.
  pose.left=skeleton('left',1);pose.right=skeleton('right',1)
  frames(16)
  assert.deepEqual(log.slice(4),['grab left','grab right'])
  pose.left=null;f.session.inputSources=[left]
  frames(15)
  assert.deepEqual(log.slice(6).sort(),['cancel left','cancel right'])
  pose.left=skeleton('left',0);pose.right=skeleton('right',0)
  f.session.inputSources=[left,right];frames(16)
  assert.equal(log.length,8,'Tracking recovery must not launch a snowball')
  pinchOnly=true
  pose.left=skeleton('left',1);frames(22)
  assert.equal(log.length,8,'A fist is not a two-finger lift')
  pose.left=skeleton('left',0);frames(17)
  pose.right=skeleton('right',0,true);frames(17)
  const start=actions.input('right').tip.y
  for(let pos of Object.values(pose.right))pos.y+=.12
  frames(19)
  assert.ok(actions.input('right').tip.y-start>.11)
  pose.right=skeleton('right',0);frames(17)
  assert.deepEqual(log.slice(8),['grab right','throw right'])
  console.log('PASS simulated joint stream, fist, pinch, release and cancellation',log)
}

async function checkSimulator(){
  const browser=await chromium.launch({channel:'chrome',headless:true,args:[
    '--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader',
    '--disable-background-networking','--disable-background-timer-throttling','--no-first-run'
  ]})
  const errors=[],width=1120,height=700
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(11000)
  page.on('pageerror',e=>errors.push(e.stack||String(e)))
  page.on('console',m=>{if(m.type()==='error'||/INVALID_|CONTEXT_LOST|Shader Error/.test(m.text()))errors.push(m.text().slice(0,480))})
  const wait=(fn,arg)=>page.waitForFunction(fn,arg,{polling:65})
  const phase=next=>wait(expected=>window.qa?.state?.().phase===expected,next)
  const inspect=()=>page.evaluate(()=>{
    const gl=document.querySelector('#world').getContext('webgl2'),state=window.qa?.state?.()
    return {phase:state?.phase,count:state?.count,gl:gl?.getError(),lost:gl?.isContextLost(),
      viewport:gl?[...gl.getParameter(gl.VIEWPORT)]:null,pose:window.poseProbe,
      note:document.querySelector('#note')?.textContent,modal:document.querySelector('dialog[open]')?.innerText}
  })
  async function check(step){
    const info=await inspect()
    console.log(step,JSON.stringify(info))
    assert.equal(info.gl,0);assert.equal(info.lost,false);assert.deepEqual(errors,[])
    return info
  }
  try{
    await page.goto(new URL('./sim.html',import.meta.url).href)
    await phase('cover')
    await page.waitForSelector('#loading',{state:'hidden'})
    await check('cover')
    // Observe actual simulated viewer poses and control events. No pose or
    // scene state is set by the test. Browser actions below produce the motion.
    await page.evaluate(()=>{
      const xr=navigator.xr,request=xr.requestSession.bind(xr)
      const probe=window.poseProbe={frames:0,eyes:0,yaw:0,events:[]}
      xr.requestSession=async(...args)=>{
        const session=await request(...args)
        probe.mode=args[0]
        const ref=await session.requestReferenceSpace('local')
        for(const type of ['selectstart','selectend','select','end'])session.addEventListener(type,()=>probe.events.push(type))
        const original=session.requestAnimationFrame.bind(session)
        session.requestAnimationFrame=handler=>original((stamp,frame)=>{
          const pose=frame.getViewerPose(ref)
          if(pose){
            probe.frames++;probe.eyes=pose.views.length
            const q=pose.transform.orientation
            probe.yaw=2*Math.atan2(q.y,q.w)
          }
          handler(stamp,frame)
        })
        return session
      }
    })
    await page.click('#vr')
    await page.waitForSelector('.simOn #simulation')
    await phase('pet')
    await wait(()=>poseProbe.frames>=3 && poseProbe.eyes===1)
    const mono=await check('mono')
    assert.equal(mono.pose.mode,'immersive-vr')
    await page.keyboard.press('v')
    await wait(()=>poseProbe.eyes===2 && document.getElementById('simulation').classList.contains('dual'))
    const stereo=await check('stereo')
    assert.equal(stereo.viewport[2],mono.viewport[2]/2)
    // In dual view each half has its own optical center.
    const x=width*.25,y=height*.5
    await page.mouse.move(x,y)
    await page.mouse.down({button:'right'})
    await page.mouse.move(x+122,y-23,{steps:5})
    await page.mouse.up({button:'right'})
    await wait(()=>Math.abs(poseProbe.yaw)>.21)
    await check('right button turned viewer')
    await page.keyboard.press('f')
    await page.mouse.move(x,y)
    await wait(()=>Math.abs(poseProbe.yaw)<.01)
    await page.mouse.move(x,527)
    await page.mouse.down({button:'left'})
    await page.mouse.move(x,292,{steps:6})
    await phase('hug')
    await page.mouse.up({button:'left'})
    const landed=await check('deer found')
    assert.deepEqual(landed.pose.events,['selectstart','selectend','select'])
    await page.keyboard.press('Escape')
    await phase('cover')
    await page.waitForSelector('#simulation',{state:'hidden'})
    await page.waitForSelector('#vr',{state:'visible'})
    const closed=await check('exit')
    assert.equal(closed.pose.events.at(-1),'end')
    console.log('PASS desktop XR simulation, stereo, turn, center, pinch substitute, deer and exit.')
  }catch(error){
    console.error('XR QA failed',errors,await inspect().catch(()=>null))
    throw error
  }finally{await browser.close()}
}
await checkHandInput()
if(!process.argv.includes('--hands'))await checkSimulator()
