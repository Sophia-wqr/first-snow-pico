import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--disable-background-networking','--no-first-run']})
try{
for(let sim of [false,true]){
const page=await browser.newPage({viewport:{width:1250,height:750}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
await page.goto(pathToFileURL(resolve(process.env.SNOW_OUT||'../dist',sim?'白色平安夜-头显模拟.html':'白色平安夜.html')).href)
await page.waitForSelector('#play',{timeout:6300})
console.log(await page.evaluate(()=>[document.title,document.querySelector('#play')?.textContent,document.querySelector('main')?.innerText?.slice(-80),document.body.innerText.slice(0,125)]))
await page.click('#play',{timeout:6000})
await page.waitForTimeout(1600)
const s=await page.evaluate(()=>[!!window.qa,document.querySelector('#world').getContext('webgl2').getError(),document.body.innerText.trim().slice(-90)])
console.log(s,errors)
assert.equal(s[0],false);assert.equal(s[1],0);assert.deepEqual(errors,[])
await page.close()
}
}finally{await browser.close()}
