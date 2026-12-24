package art.firstsnow.spatiallab

import kotlin.math.*

internal fun uniform(size:Float)=V(size,size,size)
internal val one=uniform(1f)
internal data class Pose(val p:V=V.zero,val q:Q=Q.identity,val s:V=one) {
    fun at(pt:V):V=p+q.rot(V(pt.x*s.x,pt.y*s.y,pt.z*s.z))
    fun near(other:Pose,t:Float)=Pose(p.near(other.p,t),q.blend(other.q,t),s.near(other.s,t))
}
internal fun FloatArray.v(i:Int)=V(this[i],this[i+1],this[i+2])
internal fun FloatArray.pose(i:Int)=Pose(v(i),Q(this[i+3],this[i+4],this[i+5],this[i+6]),v(i+7))

internal class Motion(private val data:FloatArray){
    private val count=data.size/260
    init { require(count>0 && count*260==data.size) }
    fun bone(index:Int,clock:Float):Pose {
        val v=(clock-floor(clock))*count
        val a=v.toInt()%count
        return data.pose(a*260+index*10).near(data.pose((a+1)%count*260+index*10),v-floor(v))
    }
}
internal class Flight(private val route:FloatArray) {
    init {require(route.size==1153*23)}
    var town=V.zero; private set
    var sled=Pose(); private set
    var harness=Pose(); private set
    fun set(at:Float) {
        val t=(at*24f).coerceIn(0f,1152f)
        val a=t.toInt();val b=min(a+1,1152)
        town=route.v(a*23).near(route.v(b*23),t-a)
        sled=route.pose(a*23+3).near(route.pose(b*23+3),t-a)
        harness=route.pose(a*23+13).near(route.pose(b*23+13),t-a)
    }
}
internal object Trail {
    private val stops=arrayOf(V(.04f,0f,-2.14f),V(-.31f,0f,-2.77f),V(-1.32f,0f,-4.62f),
        V(-.76f,0f,-6.1f),V(.44f,0f,-7.19f),V(2.01f,0f,-9.8f))
    private val lengths=FloatArray(stops.size)
    val length:Float
    init {
        for(i in 1 until stops.size)lengths[i]=lengths[i-1]+(stops[i]-stops[i-1]).len()
        length=lengths.last()
    }
    fun at(a:Float):V {
        val x=a.coerceIn(0f,1f)*length
        var i=0
        while(i<stops.size-2 && lengths[i+1]<x)i++
        val t=(x-lengths[i])/(lengths[i+1]-lengths[i])
        val b=stops[i];val c=stops[i+1]
        val ab=(c-stops[max(0,i-1)])*.5f
        val cd=(stops[min(stops.lastIndex,i+2)]-b)*.5f
        return b.near(c,t*t*(3-2*t))+ab*(t*(t-1)*(t-1))+cd*(t*t*(t-1))
    }
    fun yaw(x:Float):Float { val u=at(x+.002f)-at(x-.002f);return atan2(u.x,u.z) }
}
