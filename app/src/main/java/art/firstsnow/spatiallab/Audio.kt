package art.firstsnow.spatiallab

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.media.*
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.*

/** Local playback, preloaded one-shots and a single score. The microphone is opt-in. */
internal class Audio(private val ctx:Context) {
    private val effects=SoundPool.Builder().setMaxStreams(12).setAudioAttributes(
        AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build()
    private val keys=mapOf(
        "air" to R.raw.air,"bell" to R.raw.bell,"brake" to R.raw.brake,"call1" to R.raw.call1,"call2" to R.raw.call2,
        "hit" to R.raw.hit,"hoof" to R.raw.hoof,"note" to R.raw.note,"paper" to R.raw.paper,"pow" to R.raw.pow,
        "powder" to R.raw.powder,"release" to R.raw.release,"scoop" to R.raw.scoop,"sniff" to R.raw.sniff,"throw" to R.raw.toss
    ).mapValues{effects.load(ctx,it.value,1)}
    private val songs=mapOf("ride" to R.raw.ride,"fawn" to R.raw.fawn,"light" to R.raw.light,"end" to R.raw.end,"fall" to R.raw.fall)
    private val wind=MediaPlayer.create(ctx,R.raw.wind)?.apply{isLooping=true;setVolume(.31f,.31f)}
    private val rush=MediaPlayer.create(ctx,R.raw.rush)?.apply{isLooping=true;setVolume(0f,0f)}
    private var score:MediaPlayer?=null
    private var prepared=false
    private var finished=false
    private var present=false
    private var lastVol=-1f
    fun focus(ok:Boolean){
        if(ok==present)return
        present=ok
        if(ok){
            effects.autoResume()
            wind?.start();rush?.start()
            if(prepared&&!finished)score?.start()
        }else{
            effects.autoPause()
            wind?.pause();rush?.pause()
            if(prepared&&score?.isPlaying==true)score?.pause()
        }
    }
    fun play(name:String,vol:Float,x:Float,pitch:Float){
        if(!present)return
        val key=keys[name]?:return
        val pan=(x*.27f).coerceIn(-.57f,.57f)
        effects.play(key,vol*(1-max(0f,pan)),vol*(1+min(0f,pan)),1,0,pitch.coerceIn(.5f,2f))
    }
    fun music(name:String){
        score?.release()
        score=null;prepared=false;finished=false
        val res=songs[name]?:return
        val player=MediaPlayer()
        score=player
        player.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
        ctx.resources.openRawResourceFd(res).use {player.setDataSource(it.fileDescriptor,it.startOffset,it.length)}
        player.setOnPreparedListener{ if(score===it){
            prepared=true;it.setVolume(.78f,.78f)
            if(present)it.start()
        }}
        player.setOnCompletionListener{if(score===it)finished=true}
        player.setOnErrorListener{mp,_,_->if(score===mp){prepared=false;finished=true};true}
        player.prepareAsync()
    }
    fun update(t:Tale){
        val n=ease(1.9f,5.2f,t.flight)*(1f-ease(35f,47.3f,t.flight))
        val v=when {
            t.inSleigh ->.049f+n*.217f
            t.act==Act.WIND -> .27f+t.wind*.23f
            t.act>=Act.FALL -> .093f
            else->.31f
        }
        if(abs(lastVol-v)>.003f){
            wind?.setVolume(v,v);rush?.setVolume(.39f*n,.39f*n);lastVol=v
        }
    }
    fun close(){
        present=false
        effects.release();wind?.release();rush?.release();score?.release();score=null
    }
}

/** Only an RMS envelope leaves this worker. No files, transmissions or persisted buffers. */
internal class Breath(private val ctx:Context) {
    @Volatile var level=0f;private set
    @Volatile var listening=false;private set
    private val version=AtomicInteger(0)
    private var worker:Thread?=null
    fun stop(){
        version.incrementAndGet()
        worker?.interrupt()
        worker=null;level=0f;listening=false
    }
    @SuppressLint("MissingPermission")
    fun start(){
        if(ctx.checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED||worker!=null)return
        val id=version.incrementAndGet()
        worker=Thread({
            var capture:AudioRecord?=null
            val block=ShortArray(640)
            try{
                val channel=AudioFormat.CHANNEL_IN_MONO
                val pcm=AudioFormat.ENCODING_PCM_16BIT
                val min=AudioRecord.getMinBufferSize(16000,channel,pcm)
                if(min<=0||id!=version.get())return@Thread
                val input=AudioRecord(MediaRecorder.AudioSource.MIC,16000,channel,pcm,max(min,4096))
                capture=input
                if(input.state!=AudioRecord.STATE_INITIALIZED||id!=version.get())return@Thread
                input.startRecording()
                if(input.recordingState!=AudioRecord.RECORDSTATE_RECORDING)return@Thread
                if(id==version.get())listening=true
                var reads=0
                while(id==version.get()&&reads++<375){
                    val n=input.read(block,0,block.size)
                    if(n<1)break
                    var power=0.0
                    for(i in 0 until n){val a=block[i]/32768.0;power+=a*a}
                    if(id==version.get())level=max(level*.78f,min(1f,3.9f*sqrt(power/n).toFloat()))
                }
            }catch(_:RuntimeException){ /* Long press always remains available. */ }
            finally {
                block.fill(0)
                runCatching{capture?.stop()};capture?.release()
                if(id==version.get()){listening=false;level=0f}
            }
        },"snow-amplitude").apply{start()}
    }
}
