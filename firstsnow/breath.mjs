// Optional, user-initiated Web Audio input. No recorder, speaker connection or network path.
export function soundInput({clap,blow,status}){
  let current=null
  const enabled=()=>!!current?.active
  function release(s){
    if(!s)return
    if(s.hide)globalThis.removeEventListener?.('pagehide',s.hide)
    for(const t of s.stream?.getTracks()||[]){
      t.onended=null
      try{t.stop()}catch{}
    }
    for(const node of [s.source,s.wave,s.spectrum])try{node?.disconnect()}catch{}
    if(s.ctx && s.ctx.state!=='closed')try{s.ctx.close().catch(()=>{})}catch{}
    s.x?.fill(0);s.bins?.fill(0)
    if(s.active)blow(0)
    s.active=false
  }
  function stop(){
    const old=current
    current=null
    release(old)
    status('off','麦克风已关闭')
  }
  function fail(s,message){
    if(current!==s)return
    current=null
    release(s)
    status('error',message)
  }
  async function toggle(){
    if(current){stop();return false}
    const AC=globalThis.AudioContext||globalThis.webkitAudioContext
    const mic=globalThis.navigator?.mediaDevices
    if(!AC || !mic?.getUserMedia || globalThis.isSecureContext===false){
      status('error','当前页面无法使用麦克风')
      return false
    }
    const s=current={active:false}
    s.hide=stop
    globalThis.addEventListener?.('pagehide',s.hide)
    status('busy','请允许使用麦克风')
    try{
      // Begin both operations directly in the user gesture. If the player cancels
      // before the browser replies, stop a late stream immediately on arrival.
      s.ctx=new AC()
      const resume=s.ctx.resume()
      const open=async()=>{
        const stream=await mic.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:false,autoGainControl:false},video:false})
        if(current!==s){stream.getTracks().forEach(t=>t.stop());return}
        s.stream=stream
        for(const t of stream.getTracks())t.onended=()=>fail(s,'麦克风已断开')
      }
      await Promise.all([resume,open()])
      if(current!==s)return false
      const rate=s.ctx.sampleRate
      s.source=s.ctx.createMediaStreamSource(s.stream)
      s.wave=s.ctx.createAnalyser()
      // Preserve short transients between slow XR frames, independently of FFT size.
      s.wave.fftSize=rate>56000?16384:8192
      s.spectrum=s.ctx.createAnalyser()
      s.spectrum.fftSize=rate>56000?4096:2048
      s.spectrum.smoothingTimeConstant=0
      s.source.connect(s.wave)
      s.source.connect(s.spectrum)
      Object.assign(s,{x:new Float32Array(s.wave.fftSize),bins:new Float32Array(s.spectrum.frequencyBinCount),
        time:s.ctx.currentTime,active:true,quiet:.002,previous:0,level:0,sustain:0,cool:.16,pulse:null})
      status('on','试试拍手或持续吹气')
      return true
    }catch(e){
      fail(s,e.name==='NotAllowedError'?'未获麦克风权限':e.name==='NotFoundError'?'未找到麦克风':'麦克风暂不可用')
      return false
    }
  }
  function step(dt){
    const s=current
    if(!s?.active)return
    const rate=s.ctx.sampleRate,time=s.ctx.currentTime
    const span=Number.isFinite(time)?time-s.time:dt
    s.time=time
    if(s.ctx.state!=='running'||span>.45){
      s.pulse=null;s.sustain=s.level=0;s.cool=.15
      blow(0);return
    }
    if(!(span>0)){blow(s.level);return}
    const {x,bins}=s
    s.wave.getFloatTimeDomainData(x)
    s.spectrum.getFloatFrequencyData(bins)
    // Air noise generally spreads over many bins. Ignore stable narrow tones and
    // voiced midrange sounds. Allow both low-frequency wind and high hiss.
    const hz=rate/s.spectrum.fftSize
    let total=0,edge=0,max=0
    for(let i=Math.max(1,Math.ceil(50/hz)); i<bins.length && i*hz<8000; i++){
      const energy=10**(bins[i]/10)
      if(!Number.isFinite(energy))continue
      total+=energy;max=Math.max(energy,max)
      if(i*hz<380 || i*hz>1700)edge+=energy
    }
    const airy=total>1e-10 && max<total*.36 && edge>total*.42
    // Only consume samples since the previous step. 8 ms windows resolve a sharp
    // broadband attack and its decay even when the rendering loop is slow.
    const size=Math.max(1,Math.round(rate*.008)),lag=Math.max(1,Math.round(rate*.00018))
    let from=Math.max(0,x.length-Math.round(span*rate))
    while(from<x.length){
      const end=Math.min(x.length,from+size),n=end-from,seconds=n/rate
      let power=0,diff=0,peak=0
      for(let i=from;i<end;i++){
        const v=x[i],d=v-x[Math.max(0,i-lag)]
        power+=v*v;diff+=d*d;peak=Math.max(peak,Math.abs(v))
      }
      const rms=Math.sqrt(power/n),gate=Math.max(.008,s.quiet*3.2)
      s.cool-=seconds
      if(s.pulse){
        const p=s.pulse
        p.age+=seconds;p.top=Math.max(p.top,rms)
        if(p.age>.038 && rms<Math.max(gate,p.top*.26))p.tail+=seconds
        else p.tail=0
        if(p.tail>.018){
          s.pulse=null;s.cool=.28;s.sustain=0
          clap()
          if(s!==current)return
        }else if(p.age>.135)s.pulse=null
      }else if(s.cool<=0 && s.sustain<.05 && rms>Math.max(.03,s.quiet*6,s.previous*2.45)
             && peak>.075 && diff>power*.34){
        s.pulse={age:0,top:rms,tail:0}
      }
      if(rms<gate && !s.pulse)s.quiet+=(Math.max(.001,rms)-s.quiet)*Math.min(1,seconds*.7)
      s.previous=rms
      const air=airy && rms>gate
      s.sustain=Math.max(0,Math.min(.28,s.sustain+(air?1:-2.5)*seconds))
      const target=air && s.sustain>.15 && !s.pulse ? Math.min(1,(rms-.6*gate)/Math.max(.043,gate*2.4)) : 0
      s.level+=(target-s.level)*(1-Math.exp(-seconds/(target>s.level?.075:.115)))
      from=end
    }
    if(s.level<.009)s.level=0
    blow(s.level)
  }
  return {toggle,stop,step,enabled}
}
