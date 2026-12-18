import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--mute-audio','--no-first-run']})
let p=await browser.newPage({viewport:{width:1100,height:780}})
const errs=[]
p.on('pageerror',e=>errs.push(e.message.slice(0,280)))
p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,355))})
const folder=process.env.SNOW_OUT||'../dist',snap=async name=>{await p.waitForTimeout(861);await p.screenshot({path:name+'.jpg',quality:94})}
p.setDefaultTimeout(12500)
try{
 await p.goto(new URL(folder+'/手套·翻转试看.html',import.meta.url).href)
 await snap('studio0')
 for(let [mode,expected] of [['palm','180°'],['back','0°']]){
   await p.click('#'+mode);assert.equal(await p.innerText('#degree'),expected)
   if(mode==='palm')await snap('studio1')
 }
 await p.click('#color')
 await p.click('button[data-pose="1"]');await snap('studio2')
 await p.setViewportSize({width:390,height:844})
 await p.click('button[data-pose="2"]');await snap('studio3')
 await p.click('button[data-pose="3"]');await p.click('#color');await snap('studio4')
 assert.equal(await p.innerText('#degree'),'157°')
 await p.mouse.move(255,358);await p.mouse.down();await p.mouse.move(46,358,{steps:4});await p.mouse.up()
 assert.ok(parseInt(await p.innerText('#degree'))<17)
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
 assert.deepEqual(errs,[])
 console.log('PASS real-time rotation, colour, all poses, touch width')
 await p.setViewportSize({width:1152,height:720});await p.goto(new URL('qa.html',import.meta.url).href)
 await p.click('#play');await p.waitForTimeout(1703)
 await p.mouse.move(566,394);await p.mouse.down();await p.mouse.move(558,250,{steps:6})
 await p.waitForFunction(()=>qa.state().phase==='hug'&&qa.state().age>1.02)
 await snap("sleeves");await p.mouse.up()
 assert.deepEqual(errs,[]);console.log('PASS game lift')
}finally{await browser.close()}
