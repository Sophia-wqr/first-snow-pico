import {build} from 'esbuild'
import fs from 'node:fs'
let raw={}
for(let f of fs.readdirSync('audio'))if(/\.(wav|mp3)$/.test(f))raw[f.split('.')[0]]=fs.readFileSync('audio/'+f,'base64')
let output=(process.env.SNOW_OUT||'../dist')+'/'
fs.mkdirSync(output,{recursive:true})
for(let sim of [false,true]){
 const qa=process.argv.includes('--qa')
 const r=await build({entryPoints:[sim?'sim-entry.mjs':'game.mjs'],write:false,bundle:true,minify:!qa,define:{__SOUNDS__:JSON.stringify(raw),__TEST__:String(qa)},target:'es2020',legalComments:'inline'})
 const dest=qa?(sim?'sim.html':'qa.html'):output+(sim?'白色平安夜-头显模拟.html':'白色平安夜.html')
 let page=fs.readFileSync('shell.html','utf8').replace('/*GAME*/',()=>r.outputFiles[0].text.replaceAll('</script','<\\/script')).replace('</head>','<!-- '+fs.readFileSync('../node_modules/three/LICENSE','utf8')+' -->\n</head>')
 if(sim)page=page.replace('白色平安夜 · 初雪之城','白色平安夜 · 头显模拟')
 fs.writeFileSync(dest,page);console.log(dest,page.length)
}
