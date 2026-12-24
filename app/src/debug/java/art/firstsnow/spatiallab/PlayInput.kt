package art.firstsnow.spatiallab
import android.content.Context
import android.util.Log
import java.io.File

/** Local debug emulator playback only. The marker lives in the test app's private sandbox. */
internal class PlayInput(ctx:Context) {
    private val control=File(ctx.filesDir,"story-example")
    private var script:ScriptedHands?=null
    private var at=-1f
    private var instructions=""
    private var started=false
    private var cycles=0
    private var lastAge=-1
    fun tick(s:Tale,dt:Float,l:Grip?,r:Grip?){
        if(s.now>=at){
            at=s.now+.64f
            val wanted=if(control.isFile)control.readText().take(45).trim() else ""
            if(wanted!=instructions){
                instructions=wanted
                s.reset()
                script=if(wanted.isBlank())null else ScriptedHands()
                started=false;cycles=0
                Log.i("Winter","local input replay="+(script!=null))
            }
        }
        val u=script
        if(u!=null){
            if(!started){
                val calm=if(instructions.contains("loop"))cycles%2==1 else instructions.contains("calm")
                if(s.calm!=calm)s.toggleCalm()
                started=true
            }
            val steps=when(instructions){"film","film-calm"->2;"quick","quick-loop"->3;else->1}
            repeat(steps){u.step(s,dt)}
            if(s.act==Act.RIDE&&s.age.toInt()/6!=lastAge){lastAge=s.age.toInt()/6;Log.i("Winter","ride time="+s.age.toInt())}
            if(s.act==Act.END && s.age>3.3f && instructions.contains("loop")){
                cycles++;Log.i("Winter","complete cycle=$cycles calm="+s.calm)
                s.activateMenu(0);script=ScriptedHands();started=false
            }
        }else s.tick(dt,l,r)
    }
}
