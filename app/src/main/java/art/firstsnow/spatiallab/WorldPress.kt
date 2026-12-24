package art.firstsnow.spatiallab

import com.pico.spatial.core.ecs.*
import com.pico.spatial.core.ecs.resource.*
import com.pico.spatial.ui.foundation.gesture.SpatialPointerInfo
import kotlin.math.abs

/** The same action can be delivered by PICO as a raw trigger/pinch or a targeted spatial pointer.
 * Keep one owner for each press; release must also be observable for a single-frame tap. */
internal class WorldPress(private val world:Node) {
    private val surface=world.group("Snow · interaction")
    private var touch=false
    private var pending=false
    private var releasing=false
    private var owner=-1L
    private var start=0f
    private var u=0f
    private var v=0f
    private var ignore=false
    private var enabled=false
    private var lastRaw=-99f
    init {
        surface.here(V(0f,1.55f,-3.55f))
        surface.e.components.set(InteractableComponent())
        surface.e.components.set(CollisionComponent(
            collisionShape=listOf(ShapeResource.createBox(V(12f,11f,.035f).vector())),
            physicsMaterial=PhysicsMaterialResource()))
        surface.on(false)
    }
    fun cancel(){
        touch=false;pending=false;releasing=false;owner=-1L;ignore=false
    }
    fun stage(act:Act){
        val active=when(act) {
            Act.FAWN,Act.LIFT,Act.EMBRACE,Act.TREE,Act.WIND,Act.PRESENT,
            Act.LETTER,Act.GLOVES,Act.RIDE,Act.WISH,Act.SNOWMAN->true
            else ->false
        }
        enabled=active
        surface.on(active)
        if(!active)cancel()
    }
    fun route(info:SpatialPointerInfo):Boolean {
        if(!enabled)return false
        val same=info.targetedEntity==surface.e
        val id=info.pointerId.value
        if(!same&&id!=owner)return false
        val x=info.x;val y=info.y
        return input(id,info.pressed,x/3.55f,y/3.55f)
    }
    fun input(id:Long,pressed:Boolean,x:Float,y:Float):Boolean{
        if(!enabled||owner!=-1L&&id!=owner)return false
        if(pressed){
            if(!touch){pending=true;owner=id;ignore=false}
            touch=true
            if(x.isFinite()&&y.isFinite()){u=x.coerceIn(-1.4f,1.4f);v=y.coerceIn(-1.25f,1.25f)}
        }else if(owner==id){touch=false;owner=-1L}
        return true
    }
    fun tick(s:Tale,raw:Boolean):Grip? {
        if(raw)lastRaw=s.now
        if(raw||s.now-lastRaw<.14f){
            if(touch)ignore=true
            pending=false;releasing=false
            return null
        }
        if(ignore||!(touch||pending||releasing))return null
        val down=touch||pending
        if(pending){start=s.now;pending=false}
        releasing=down
        val t=s.now-start
        var at=s.head+V(.19f+u*.13f,-.32f,-.52f)
        if(s.act==Act.LIFT||s.act==Act.EMBRACE)at+=V.up*(.192f*ease(.04f,.89f,t))
        if(s.act==Act.SNOWMAN)at+=V(-.15f,.056f,-.22f)*ease(.04f,.68f,t)
        val ray=when(s.act){
            Act.FAWN -> (s.fawnHead-at).unit()
            Act.SNOWMAN -> ((if(down&&s.holder<0)s.snowmanPos else s.snowmanTarget)-at).unit()
            Act.TREE -> if(abs(u)<.64f)(s.currentAim-at).unit() else V(u,v,-1f).unit()
            else->V(u,v,-1f).unit()
        }
        return Grip(at,ray,down,Q.pitch(.371f)*Q.roll(-.71f),false)
    }
}
