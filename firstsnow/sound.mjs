// The build inlines the original audio. All clocks here use the audio timeline.
const raw=__SOUNDS__
const music=new Set(['light','ride','end','fawn'])
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const limits={note:3,hoof:3,hit:2,throw:2,scoop:2,bell:2,release:2,powder:2}
const gaps={note:.07,hoof:.058,hit:.085,throw:.092,scoop:.12,bell:.15,release:.14,powder:.31}

export function orchestra(){
  const cache=new Map(),decoded=new Map(),voices=new Set(),pending=new Set()
  const starts=new Map(),last=new Map()
  let ctx,master,active=false,muted=false,offline=false,pausedAt=null,skipped=0

  function start(){
    if(!ctx||ctx.state==='closed'){
      const AC=window.AudioContext||window.webkitAudioContext
      if(!AC)return
      ctx=new AC()
      offline=typeof ctx.startRendering==='function'
      master=ctx.createGain()
      master.gain.value=muted?0:1
      const limiter=ctx.createDynamicsCompressor()
      limiter.threshold.value=-4
      limiter.knee.value=3
      limiter.ratio.value=20
      limiter.attack.value=.002
      limiter.release.value=.12
      master.connect(limiter)
      limiter.connect(ctx.destination)
    }
    active=true
    pause(false)
    // Defer large MP3s. This first pass covers the opening gestures and the bed.
    for(const id of ['call1','call2','powder','brake','pow','scoop','throw','hit','note','wind','hoof','sniff','bell','paper','air','release'])
      if(raw[id]&&!cache.has(id))buffer(id).catch(()=>{})
  }

  function buffer(id){
    if(cache.has(id))return cache.get(id)
    if(!ctx||typeof raw[id]!=='string')return Promise.reject(new Error('Audio unavailable: '+id))
    const job=Promise.resolve().then(()=>{
      const text=atob(raw[id]),bytes=new Uint8Array(text.length)
      for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i)
      return ctx.decodeAudioData(bytes.buffer)
    }).then(b=>{decoded.set(id,b);return b},err=>{cache.delete(id);throw err})
    cache.set(id,job)
    return job
  }

  function ramp(param,value,when,seconds){
    // Safari versions without cancelAndHoldAtTime need the current value sampled first.
    if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(when)
    else{
      const old=param.value
      param.cancelScheduledValues(when)
      param.setValueAtTime(old,when)
    }
    if(seconds>0)param.linearRampToValueAtTime(value,when+seconds)
    else param.setValueAtTime(value,when)
  }

  function retire(v,when,seconds){
    if(v.end<=when)return
    if(v.when>=when)seconds=0
    v.end=when+seconds
    v.retired=true
    if(seconds)ramp(v.amp.gain,0,when,seconds)
    v.src.stop(v.end)
    if(v.when>=when&&starts.get(v.id)===v)starts.delete(v.id)
  }

  function schedule(v,b){
    // Stop/restart and superseded score cues invalidate in-flight decodes.
    if(!pending.delete(v)||!active)return
    const now=ctx.currentTime
    v.when=Math.max(now,v.when)
    v.skipped=skipped
    const {id,when,loop,rate}=v
    const others=[]
    let nextSong=Infinity
    for(const old of voices){
      if(old.end<=when||old.retired)continue
      if(music.has(id)&&music.has(old.id)){
        if(old.when>when){nextSong=Math.min(nextSong,old.when);continue}
        // Fade the previous cue out before a scheduled change, otherwise use a short release.
        const at=Math.max(now,when-.065)
        retire(old,at,Math.max(.012,when-at))
      }else if(old.id===id&&old.when<=when)others.push(old)
    }
    if(!music.has(id)){
      others.sort((a,b)=>a.when-b.when)
      const cap=loop?1:(limits[id]||1)
      while(others.length>=cap)retire(others.shift(),when,.045)
    }
    const src=ctx.createBufferSource(),amp=ctx.createGain()
    src.buffer=b
    src.playbackRate.value=rate
    src.loop=loop
    src.connect(amp)
    amp.gain.value=v.gain
    let pan=null
    if(v.pan!=null&&ctx.createStereoPanner){
      pan=ctx.createStereoPanner()
      pan.pan.value=v.pan
      amp.connect(pan)
      pan.connect(master)
    }else amp.connect(master)
    v.src=src
    v.amp=amp
    v.end=loop?Infinity:when+b.duration/rate
    src.onended=()=>{
      voices.delete(v)
      src.disconnect()
      amp.disconnect()
      pan?.disconnect()
      // Keep only timing information once the source has ended.
      if(starts.get(id)===v)starts.set(id,{when,skipped:v.skipped})
    }
    src.start(when)
    voices.add(v)
    starts.set(id,v)
    if(nextSong<Infinity){
      const at=Math.max(when,nextSong-.065)
      retire(v,at,nextSong-at)
    }
  }

  async function play(id,{pos=null,gain=1,rate=1,loop=false,delay=0}={}){
    if(!active||typeof raw[id]!=='string')return
    const when=ctx.currentTime+Math.max(0,delay)
    if(loop){
      for(const v of [...voices,...pending])
        if(v.id===id&&v.loop&&!v.retired){level(id,gain);return}
    }
    if(Math.abs(when-(last.get(id)??-Infinity))<(gaps[id]??.16))return
    if(music.has(id)){
      for(const p of pending)if(music.has(p.id)&&p.when<=ctx.currentTime&&delay===0)pending.delete(p)
    }
    last.set(id,when)
    // Snapshot listener-space direction now, before a reused Vector3 can change.
    const pan=pos==null?null:.84*pos.x/Math.max(.001,Math.hypot(pos.x,pos.z))
    const v={id,gain:clamp(gain,0,4),rate:clamp(rate,.125,4),loop,when,pan}
    pending.add(v)
    try{
      const audio=decoded.get(id)||await buffer(id)
      schedule(v,audio)
    }catch(err){pending.delete(v);console.warn('Cannot play '+id,err)}
  }

  function level(id,value,seconds=.18){
    const target=clamp(value,0,4)
    for(const p of pending)if(p.id===id)p.gain=target
    for(const v of voices)if(v.id===id&&!v.retired)
      ramp(v.amp.gain,target,ctx.currentTime,Math.max(0,seconds))
  }

  function elapsed(id){
    const item=starts.get(id)
    if(!item)return -1
    const delta=(pausedAt??ctx.currentTime)-item.when-(skipped-item.skipped)
    return delta<0?-1:delta
  }

  function stop(){
    active=false
    pending.clear()
    starts.clear()
    last.clear()
    for(const v of voices){
      v.src.stop()
      v.src.disconnect()
    }
    voices.clear()
    pausedAt=null
    skipped=0
  }

  function mute(){
    muted=!muted
    if(master)ramp(master.gain,muted?0:1,ctx.currentTime,.021)
    return muted
  }

  function pause(state){
    if(!ctx)return
    if(state){
      if(pausedAt==null)pausedAt=ctx.currentTime
    }else if(pausedAt!=null){
      skipped+=ctx.currentTime-pausedAt
      pausedAt=null
    }
    // Offline renderers advance their own suspended quanta. Never resume them here.
    if(!offline)return (state?ctx.suspend():ctx.resume()).catch(()=>{})
  }

  return {start,stop,play,level,elapsed,mute,pause,buffer}
}
