package art.firstsnow.spatiallab

import com.pico.spatial.core.ecs.ModelEntity
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.*
import kotlin.random.Random

/** One dynamic mesh for drifting flakes, loose powder, splashes and the throw guide. */
internal class Flurries(forms:Forms,world:Node) {
    private val random=Random(131)
    private val limit=684
    private val bytes=ByteBuffer.allocate(36+limit*(64+12)).order(ByteOrder.LITTLE_ENDIAN).apply{
        putInt(0x31574e53);putInt(limit*4);putInt(limit*6)
        putFloat(0f);putFloat(0f);putFloat(0f);repeat(3){putFloat(48f)}
        position(36+limit*64)
        repeat(limit){i->for(j in listOf(0,1,2,2,3,0))putShort((i*4+j).toShort())}
    }
    private val mesh=forms.store("snow_wind",bytes.array(),true)
    private val node=Node(ModelEntity(mesh,forms.ivory.m),world)
    private val x=FloatArray(369){random.nextFloat()}
    private val y=FloatArray(x.size){random.nextFloat()}
    private val z=FloatArray(x.size){random.nextFloat()}
    private class Grain {
        var p=V.zero;var v=V.zero;var gold=false;var age=9f;var life=0f;var r=.0f
    }
    private val grains=Array(214){Grain()}
    private var cursor=0
    private var time=-1f
    private val ice=rgb(217,233,255)
    private val silver=rgb(255,253,242)
    private val light=rgb(255,212,118)
    private var lastCount=0
    private var count=0
    private fun rgb(r:Int,g:Int,b:Int)=r or (g shl 8) or (b shl 16) or (255 shl 24)
    fun burst(at:V,gold:Boolean,large:Boolean) {
        repeat(if(large)82 else 23){
            val g=grains[cursor++%grains.size]
            g.p=at
            g.gold=gold
            g.age=0f
            g.life=.44f+.83f*random.nextFloat()
            g.r=.011f+.038f*random.nextFloat()
            g.v=V(random.nextFloat()-.5f,random.nextFloat()-.23f,random.nextFloat()-.45f)*(if(large)2.97f else 1.52f)
        }
    }
    private fun flake(x:Float,y:Float,z:Float,r:Float,color:Int) {
        if(count>=limit || r<.00011f)return
        bytes.position(36+count++*64)
        bytes.putFloat(x-r).putFloat(y).putFloat(z).putInt(color)
        bytes.putFloat(x).putFloat(y+r).putFloat(z+r*.21f).putInt(color)
        bytes.putFloat(x+r).putFloat(y).putFloat(z).putInt(color)
        bytes.putFloat(x).putFloat(y-r).putFloat(z-r*.21f).putInt(color)
    }
    fun render(s:Tale){
        val t=s.now;val elapsed=t-time
        if(elapsed<.021f)return
        time=t
        count=0
        val snow=if(s.inSleigh)s.snow else if(s.act==Act.FALL)sin(s.down*2.17f) else s.litUp
        val rain=if(s.act==Act.FALL)1f else 0f
        val n=(x.size*snow).toInt().coerceIn(0,x.size)
        for(i in 0 until n){
            val q=t*(.065f+.085f*x[i]+.317f*rain)
            val a=sin(6.28f*y[i]+q*3.8f)
            val d=if(rain>.1f) -10f+s.trackOffset+z[i]*6f-1.7f else -1.04f-z[i]*18.5f
            val drift=if(rain>.1f)8f else 23f
            val px=drift*(x[i]-.5f)+a*(.31f+rain*1.41f)
            val py=10.8f*(1f-((y[i]+q)%1f))-1.3f
            flake(px,py,d,(.0045f+.016f*y[i]+.014f*rain),if(i%7==0)silver else ice)
        }
        for(g in grains){
            if(g.age>=g.life)continue
            g.age+=min(.085f,elapsed)
            val f=g.age;val r=g.r*(1-f/g.life)
            flake(g.p.x+g.v.x*f,g.p.y+g.v.y*f-1.77f*f*f,g.p.z+g.v.z*f,r,if(g.gold)light else ice)
        }
        val marker=when(s.act){
            Act.TREE->s.currentAim
            Act.FAWN->if(s.age>3f)s.fawnHead+V(0f,.19f,0f)else null
            Act.WIND -> V(0f,5.34f,-6f)
            Act.PRESENT -> V(0f,.97f,-2.5f)
            Act.SNOWMAN -> if(s.holder<0&&s.age>2.1f)s.snowmanPos+V.up*.29f else null
            else->null
        }
        if(marker!=null){
            val wind=if(s.act==Act.WIND)s.wind else 0f
            val size=(marker-s.head).len()*.018f
            for(i in 0..35){
                val phi=i*.174533f+.29f*t
                val r=size*(1.65f+.31f*sin(t*2.56f+i*.58f)+wind*2.48f)
                flake(marker.x+r*cos(phi),marker.y+r*sin(phi),marker.z-size*.34f*(1f+sin(phi)),size*(.041f+.038f*(1f+sin(i*2.67f+.24f*t))),if(i%3==0)silver else light)
            }
        }
        for(ball in s.shots)for(j in 1..9){
            val p=ball.p(t-j*.011f)
            flake(p.x,p.y,p.z,.023f*(1f-j/10f),ice)
        }
        if(node.on(count>0)){
            for(i in count until lastCount){
                bytes.position(36+i*64)
                repeat(8){bytes.putLong(0)}
            }
            mesh.updateRawMeshVertexBuffer(0){buf->buf.put(bytes.array(),36,limit*64);true}
            lastCount=count
        }
    }
}
