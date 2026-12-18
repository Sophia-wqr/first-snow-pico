// Run node work/breath-test.mjs. No browser, hardware permissions or audio files used.
import assert from 'node:assert/strict'
import {soundInput} from './breath.mjs'
let seed=20334
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2147483648)-1
let rate,stream,ctx,requested=0,mode='normal',approve
// Windowed FFT for generated signals, independent of the classifier.
function spectrum(x,out){
  const n=x.length,r=new Float64Array(n),im=new Float64Array(n)
  for(let i=0,j=0;i<n;i++){
    r[j]=x[i]*(.42-.5*Math.cos(2*Math.PI*i/n)+.08*Math.cos(4*Math.PI*i/n))
    let mask=n>>1
    while(mask && (j&mask)){j^=mask;mask>>=1}
    j|=mask
  }
  for(let n2=2;n2<=n;n2*=2){
    for(let j=0;j<n2/2;j++){
      const c=Math.cos(2*Math.PI*j/n2),s=-Math.sin(2*Math.PI*j/n2)
      for(let a=j;a<n;a+=n2){
        const b=a+n2/2,re=c*r[b]-s*im[b],ii=s*r[b]+c*im[b]
        r[b]=r[a]-re;im[b]=im[a]-ii
        r[a]+=re;im[a]+=ii
      }
    }
  }
  for(let i=0;i<out.length;i++)out[i]=20*Math.log10(Math.hypot(r[i],im[i])/n)
}
class Analyser {
  set fftSize(n){this.size=n;this.time=new Float32Array(n)}
  get fftSize(){return this.size}
  get frequencyBinCount(){return this.size/2}
  push(x){this.time.copyWithin(0,x.length);this.time.set(x,this.size-x.length)}
  getFloatTimeDomainData(x){x.set(this.time)}
  getFloatFrequencyData(x){spectrum(this.time,x)}
  disconnect(){}
}
globalThis.AudioContext=class {
  constructor(){this.state='suspended';this.sampleRate=rate;this.currentTime=0;this.nodes=[];ctx=this}
  async resume(){this.state='running'}
  async close(){this.state='closed'}
  createMediaStreamSource(){return {connect:node=>this.nodes.push(node),disconnect(){}}}
  createAnalyser(){return new Analyser()}
}
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{async getUserMedia(o){
  requested++;assert.equal(o.video,false);assert.ok(o.audio)
  if(mode==='deny')throw Object.assign(new Error('denied'),{name:'NotAllowedError'})
  if(mode==='pending')await new Promise(resolve=>approve=resolve)
  const track={stopped:false,stop(){this.stopped=true}}
  return stream={track,getTracks:()=>[track]}
}}}})
const flags=[],levels=[]
let claps=0
const input=soundInput({status:(state,text)=>flags.push([state,text]),clap:()=>claps++,blow:v=>{assert.ok(v>=0&&v<=1);levels.push(v)}})
assert.equal(requested,0)
assert.equal(input.enabled(),false)
for(const [sr,fps] of [[48000,72],[44100,60],[48000,24],[96000,90]]){
  rate=sr;claps=0;levels.length=0
  await input.toggle()
  assert.equal(input.enabled(),true)
  const chunk=Math.round(rate/fps)
  const feed=(seconds,fn=()=>0)=>{
    const count=Math.ceil(seconds*fps)
    for(let frame=0;frame<count;frame++){
      const samples=Float32Array.from({length:chunk},(_,i)=>random()*.001+fn((frame*chunk+i)/sr))
      ctx.nodes.forEach(node=>node.push(samples))
      ctx.currentTime+=chunk/sr
      input.step(chunk/sr)
    }
  }
  feed(.4)
  feed(.6,t=>.12*Math.sin(2*Math.PI*440*t))
  feed(.4)
  assert.equal(claps,0,'no false clap on steady tone')
  assert.equal(Math.max(...levels),0,'ignore quiet and narrow-tone playback')
  for(let i=0;i<2;i++){
    feed(.55,t=>t>.055 && t<.14 ? .64*random()*Math.exp(-58*(t-.055)) : 0)
    assert.equal(claps,i+1,'one callback per transient')
  }
  assert.equal(Math.max(...levels),0,'clap should not blow')
  feed(.8,()=>random()*.13)
  const blowing=levels.at(-1)
  assert.ok(blowing>.7,'sustained hiss')
  feed(.7)
  assert.equal(levels.at(-1),0)
  assert.equal(claps,2,'sustained hiss should not clap')
  let gust=0
  feed(.85,()=>gust=.966*gust+.016*random())
  const wind=levels.at(-1)
  assert.ok(wind>.18,'low frequency wind')
  assert.equal(claps,2)
  console.log({sr,fps,claps,blowing,wind})
  await input.toggle()
  assert.ok(!input.enabled() && stream.track.stopped && ctx.state==='closed')
}
mode='deny';await input.toggle()
assert.ok(!input.enabled() && ctx.state==='closed' && flags.at(-1)[0]==='error')
mode='pending'
const open=input.toggle()
assert.equal(flags.at(-1)[0],'busy')
input.stop();approve();await open
assert.ok(!input.enabled() && stream.track.stopped && ctx.state==='closed')
mode='normal';await input.toggle();stream.track.onended()
assert.ok(!input.enabled() && stream.track.stopped && ctx.state==='closed' && flags.at(-1)[0]==='error')
console.log('PASS — no real audio devices, includes denied permission, cancellation and disconnect.')
