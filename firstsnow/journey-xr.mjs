import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--mute-audio','--disable-background-timer-throttling']})
const p=await browser.newPage({viewport:{width:960,height:600}})
const err=[]
p.on('pageerror',e=>{if(!err.length)console.log(String(e));err.push(e.message)})
p.on('console',m=>{if(m.type()==='error')err.push(m.text().slice(0,280))})
const phase=async (ph,t=0,timeout=54000)=>p.waitForFunction(([s,t])=>qa.state().phase===s&&qa.state().age>=t,[ph,t],{timeout})
const snap=async n=>{let s=await p.evaluate(()=>{if(!qa.view.matrixWorld.elements.every(Number.isFinite)||!qa.deer.root.matrixWorld.elements.every(Number.isFinite))throw Error('Invalid world transform');return qa.state()});console.log(n,s.phase,s.count,s.vr,s.gl,s.age.toFixed(2),s.rideTime.toFixed(2));assert.equal(s.gl,0);assert.ok(s.vr);await p.screenshot({path:'review-'+n+'.jpg',quality:92})}
const fire=async(y=300,d=115)=>p.mouse.click(240,y,{delay:d})
try{
 await p.goto(new URL('sim.html',import.meta.url).href)
 await p.click('#calm')
 await p.click('#vr')
 await phase('pet',.28)
 await p.keyboard.press('v')
 await p.waitForSelector('#simulation.dual')
 await phase('pet',2.41);await snap('dawn')
 await p.mouse.move(240,451);await p.mouse.down();await p.mouse.move(240,257,{steps:4});await phase('hug',1.2);await snap('hug');await p.mouse.up()
 await phase('tree',.4);await fire(561);await p.waitForTimeout(970)
 assert.equal((await p.evaluate(()=>qa.state())).count,0)
 for(let i=1;i<=11;i++){
   await fire(302-i*10)
   await p.waitForFunction(i=>qa.state().count===i,i,{timeout:9200})
 }
 await phase('blow',1.8);await snap('fir')
 await p.mouse.move(240,275);await p.mouse.down();await phase('fall',.23);await p.mouse.up()
 await phase('glow',5);await snap('light')
 await phase('gift',.91);await fire(410);await phase('letter',2.2);await snap('letter');await fire(287)
 await phase('gloves',3.18);await snap('red');await fire()
 await phase('ride',2);await snap('ride');await p.waitForFunction(()=>qa.state().rideTime>18,null,{timeout:70000});await snap('cliff')
 await phase('wish',.8,60000);await snap('wish')
 await fire(354,880);await p.waitForTimeout(732);await fire(364,818);await p.waitForTimeout(707);await fire(311,691)
 await phase('snow',4.8);await snap('town')
 await p.mouse.move(319,417);await p.mouse.down();await p.waitForTimeout(663)
 await snap('capture')
 assert.equal((await p.evaluate(()=>qa.state())).keeper,'right')
 await p.mouse.move(105,292,{steps:16});await p.waitForTimeout(377);await p.mouse.up()
 await p.waitForFunction(()=>qa.state().answered,null,{timeout:11000})
 await snap('thanks')
 await phase('end',1.1);await snap('end');await fire();await phase('pet',.39)
 await p.keyboard.press('Escape');await phase('cover',.3)
 let st=await p.evaluate(()=>qa.state());assert.equal(st.vr,false);assert.equal(st.count,0);assert.deepEqual(err,[])
 console.log('PASS full stereo simulator, trigger, 11 notes, blow fallback, gift, letter, ride in alternate mode, release snow and restart')
}catch(e){console.error('FAILED',e.message,await p.evaluate(()=>qa.state()),err.slice(0,2));await p.screenshot({path:'sim-fail.jpg'});process.exitCode=1}
finally{await browser.close()}
