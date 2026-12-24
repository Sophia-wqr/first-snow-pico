package art.firstsnow.spatiallab

import org.junit.Assert.*
import org.junit.Test
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.*

class StoryTest {
    private class Events:Cues {
        val states=mutableListOf<Act>()
        val notes=mutableListOf<Float>()
        var permissions=0
        var quit=false
        override fun phase(a:Act){states+=a}
        override fun sound(name:String,volume:Float,x:Float,pitch:Float){if(name=="note")notes+=pitch}
        override fun requestBreath(){permissions++}
        override fun quit(){quit=true}
    }
    private fun play(calm:Boolean,mic:Boolean,rate:Int) {
        val e=Events()
        val s=Tale(e)
        val user=ScriptedHands()
        if(calm)s.toggleCalm()
        for(i in 0..rate*135){
            if(s.act==Act.END)break
            user.step(s,1f/rate,mic)
        }
        assertEquals("stalled at "+s.act+" h="+s.hits+" d="+s.deliveries,Act.END,s.act)
        assertEquals(Act.entries.drop(1),e.states)
        assertEquals(11,s.hits)
        assertEquals(11,e.notes.size)
        assertEquals(0,e.permissions)
        assertTrue(s.lit.all{it>.93f})
        assertTrue(s.deliveries>8)
        assertEquals(48f,s.flight,.01f)
        assertEquals(calm,s.calm)
        s.activateMenu(0)
        assertEquals(Act.COVER,s.act)
        assertEquals(0,s.hits)
        assertTrue(s.shots.isEmpty()&&s.deliveries==0&&s.snow==0f)
        s.activateMenu(3);assertTrue(e.quit)
    }
    @Test fun replayFromAnIdleMenu() {
        val game=Tale(Events())
        repeat(2000){game.tick(1f/60,null,null)}
        repeat(2){
            game.reset()
            val player=ScriptedHands()
            repeat(8100){if(game.act!=Act.END)player.step(game,1f/60)}
            assertEquals(Act.END,game.act)
        }
    }
    @Test fun standardNoMic()=play(false,false,90)
    @Test fun calmNoMic()=play(true,false,72)
    @Test fun amplitude()=play(true,true,60)
    @Test fun lowRate()=play(false,false,24)
    @Test fun failedLiftAndControllerHold() {
        val s=Tale(Events())
        val p=Grip(V(.2f,1f,-.6f),pressed=true)
        s.activateMenu(0)
        s.tick(.02f,null,p)
        s.tick(.02f,null,p.copy(pressed=false))
        assertEquals(Act.FAWN,s.act)
        s.tick(.016f,p,null)
        repeat(16){s.tick(.016f,null,null)}
        assertEquals(Act.FAWN,s.act)
        assertTrue(!s.press[0])
        repeat(81){s.tick(.016f,null,p.copy(bare=false))}
        assertEquals(Act.EMBRACE,s.act)
        s.cancelTracking()
        repeat(231){s.tick(.016f,null,null)}
        assertEquals(Act.TRACKS,s.act)
    }
    @Test fun missTrackingAndDeniedMic() {
        val e=Events()
        val s=Tale(e)
        val user=ScriptedHands()
        repeat(1800){if(s.act!=Act.TREE)user.step(s,1f/72)}
        assertEquals(Act.TREE,s.act)
        val p=Grip(V(0f,1.16f,-.4f),V(1f,0f,0f))
        s.gaze=p.ray
        s.tick(.03f,null,p.copy(pressed=true))
        s.tick(.03f,null,p)
        repeat(40){s.tick(.03f,null,p)}
        assertEquals(0,s.hits)
        s.tick(.02f,null,p.copy(pressed=true))
        repeat(40){s.tick(.02f,null,null)}
        assertEquals(0,s.hits)
        assertTrue(s.shots.isEmpty())
        repeat(1400){if(s.act!=Act.WIND)user.step(s,1f/60)}
        assertEquals(Act.WIND,s.act)
        s.tick(.02f,p.copy(pressed=true),null)
        s.tick(.02f,p,null)
        assertEquals(1,e.permissions)
        assertFalse(s.micReady)
        repeat(150){s.tick(.02f,p.copy(pressed=true),null)}
        assertEquals(Act.FALL,s.act)
    }
    @Test fun bothRoutesAndClips() {
        fun data(n:String):FloatArray{
            val f=ByteBuffer.wrap(File("src/main/assets/noel/$n.pose").readBytes()).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer()
            return FloatArray(f.remaining()).also{f.get(it)}
        }
        for(i in 0..1){
            val r=Flight(data("route_$i"))
            r.set(0f)
            for(j in 1..4320){
                val prev=r.town;r.set(j/90f)
                assertTrue((r.town-prev).len()<.49f)
                assertTrue(abs(r.harness.q.rot(V.front).len()-1f)<.002f)
            }
            assertEquals(397f,r.town.z,.005f)
            assertEquals(0f,(r.town+data("windows").v(30)).z+5.129f,.01f)
        }
        for(name in listOf("idle","lull","held","gallop","still","guide")){
            val motion=Motion(data("deer_$name"))
            for(i in 0..25)for(j in 0..66) {
                val b=motion.bone(i,j/67f)
                assertTrue(b.p.len().isFinite()&&b.s.len().isFinite()&&abs(b.q.rot(V.up).len()-1f)<.001f)
            }
        }
        assertEquals(Trail.at(0f),V(.04f,0f,-2.14f))
        assertTrue((Trail.at(1f)-V(2.01f,0f,-9.8f)).len()<.0001f)
    }
}
