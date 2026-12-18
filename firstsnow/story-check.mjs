import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio','--no-first-run']})
const p=await browser.newPage({viewport:{width:1152,height:720}})
const errs=[]
p.on('pageerror',e=>{if(errs.length<2)console.error(e.message);errs.push(e.message)})
p.on('console',m=>{if(m.type()==='error'){if(errs.length<3)console.log(m.text().slice(0,470));errs.push(m.text().slice(0,140))}})
const wait=t=>p.waitForTimeout(t),status=()=>p.evaluate(()=>qa.state())
const snap=async n=>{await wait(115);await p.screenshot({path:n+'.jpg',quality:92});let s=await status();console.log(n,s.phase,s.count,s.now.toFixed(1),s.calls,s.tri,s.gl)}
const phase=async (target,age=0,timeout=40000)=>p.waitForFunction(({target,age})=>qa.state().phase===target&&qa.state().age>age,{target,age},{timeout})
const click=async (x=576,y=390,len=105)=>p.mouse.click(x,y,{delay:len})
try{
 await p.goto(new URL('qa.html',import.meta.url).href)
 await wait(2380);await snap('cover')
 await p.click('#play');await phase('pet',2.36);await snap('start')
 await click(570,395,77);assert.equal((await status()).phase,'pet')
 await p.mouse.move(569,404);await p.mouse.down();await p.mouse.move(558,268,{steps:5})
 await phase('hug',1.22);await snap('hug');await p.mouse.up()
 await phase('run',2.54);await snap('run')
 await phase('tree',1);await snap('hint')
 await click(96,633);await wait(920);assert.equal((await status()).count,0)
 for(let i=1;i<=11;i++){
   await click(576,417,78);await p.waitForFunction(i=>qa.state().count===i,i,{timeout:3000})
   if([1,4,7,11].includes(i)){await wait(580);await snap('tree'+i)}
 }
 await phase('blow',1.7);await p.keyboard.down('b');await phase('fall',.23);await p.keyboard.up('b')
 await phase('fall',2.82);await snap('fall')
 await phase('glow',5.41);await snap('lit')
 await phase('gift',1.37);await snap('gift');await click(588,439);await phase('letter',2.08);await snap('letter')
 await click();await phase('gloves',3.27);await snap('red');await click()
 await phase('ride',1);await snap('reverse');await phase('ride',3);await snap('sled');await phase('ride',18.17,28000);await snap('peak');await phase('ride',25,15000);await snap('drop')
 await click(175,335,640);await wait(1140);await click(904,430,515);await wait(600);await snap('scatter');await phase('wish',1,45000);await p.mouse.move(611,336);await p.mouse.down();await wait(984);await snap('fist');await p.mouse.up()
 await phase('snow',5.8);await snap('snow')
 const [a,b]=await p.evaluate(()=>[qa.project(qa.mini().source()),qa.project(qa.mini().window())])
 await phase('snow',12.5)
 assert.equal((await status()).handover,-1)
 await p.mouse.move(...a);await p.mouse.down();await wait(638)
 assert.equal((await status()).keeper,'right')
 await snap('carry');await p.mouse.move(...b,{steps:12});await wait(217);await p.mouse.up()
 await wait(727);await snap('handover')
 await wait(1787);await snap('received')
 assert.equal((await status()).answered,true)
 assert.equal((await status()).sent,3)
 await phase('end',3.1);await snap('end');await p.click('#again');await phase('pet',.42);assert.equal((await status()).count,0)
 await p.keyboard.press('Escape');await phase('cover',.25)
 await p.setViewportSize({width:390,height:844});await wait(520);await snap('phone');await p.click('#play');await phase('pet',.6);await snap('phonegame')
 assert.equal((await status()).gl,0);assert.deepEqual(errs,[])
 console.log('PASS entire story including miss, 11 notes, breath, letter, gloves, ride, send snow, grab, receive, repeat, escape, portrait')
} catch(e){await p.screenshot({path:'fail.jpg'});console.error('failed',await status().catch(()=>''),e.message);process.exitCode=1}finally{await browser.close()}
