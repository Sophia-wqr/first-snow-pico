import {build} from 'esbuild'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
fs.mkdirSync('../snowxr/runtime/raw',{recursive:true})
await build({entryPoints:['native-source.mjs'],bundle:true,platform:'node',format:'cjs',outfile:'../snowxr/runtime/baker.cjs',banner:{js:"const stub=new Proxy(function(){},{get:(t,k)=>k==='width'?512:stub,apply:()=>stub});globalThis.document={createElement:()=>({getContext:()=>stub})};"}})
execFileSync(process.execPath,['../snowxr/runtime/baker.cjs'],{stdio:'inherit'})

