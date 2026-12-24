package art.firstsnow.spatiallab

import android.Manifest
import android.content.pm.PackageManager
import android.util.Log
import art.firstsnow.spatiallab.platform.SpatialApplication
import com.pico.spatial.core.container.SpatialViewContent
import com.pico.spatial.core.ecs.Entity
import kotlinx.coroutines.*
import kotlin.math.*

internal data class Page(val act:Act,val words:String="",val calm:Boolean=false,val hand:Boolean=false,
    val focus:Int=-1,val ready:Boolean=true)

internal class WinterSession(private val ctx:SpatialApplication,private val content:SpatialViewContent,
                     private val panel:Entity?,private val show:(Page)->Unit,private val leave:()->Unit):Cues {
    private val root=Node(Entity())
    private val world=root.group("First snow")
    val touch=WorldPress(world)
    private var hitSeen=0
    private var routesSeen=0
    private val book=panel?.let{Node(it,world)}
    private val forms=Forms(ctx.assets)
    private val audio=Audio(ctx)
    private val breath=Breath(ctx)
    private val s=Tale(this)
    private val tracking=Tracking(ctx,root,world,s)
    private val play=PlayInput(ctx)
    private lateinit var forest:Forest
    private lateinit var village:Village
    private lateinit var deer:Stag
    private lateinit var mittens:HandsAndThrows
    private lateinit var snow:Flurries
    private var lastPage:Page?=null
    private var started=false
    private var running=false
    private var disposed=false
    private var voiceRequested=false
    private var asked=0f
    private var lastSelect=-2f
    private var permissionCheck=0f
    private var lastMenu=-1
    private var dwell=0f
    private var targetHold=0f
    private var nodLock=0f
    private var nodReady=false
    private var fallback=false
    private var lastPhysical=-8f
    private var noSensor=false
    private var pageClock=0f
    private var frameCount=0
    private var measured=0f
    private var longest=0f

    suspend fun setup(){
        book?.pose(V(0f,1.55f,-2.84f),s=3.21f)
        content.addEntity(root.e)
        val keys=withContext(Dispatchers.IO){ctx.assets.list("noel").orEmpty().filter{it.endsWith(".snw")}.map{it.dropLast(4)}}
        for((i,key) in keys.withIndex()){
            val data=withContext(Dispatchers.IO){forms.read(key)}
            if(disposed)return
            forms.store(key,data)
            if(i%8==0)yield()
        }
        forest=Forest(forms,world)
        village=Village(forms,world)
        deer=Stag(forms,world)
        mittens=HandsAndThrows(forms,world)
        snow=Flurries(forms,world)
        started=true
        frame(.012f)
        if(BuildConfig.DEBUG)Log.i("Winter","ready "+keys.size+" meshes foreground="+(ctx.foreground!=null)+" panel="+(book!=null))
    }
    override fun music(name:String)=audio.music(name)
    override fun sound(name:String,volume:Float,x:Float,pitch:Float)=audio.play(name,volume,x,pitch)
    override fun puff(pos:V,gold:Boolean,large:Boolean)=snow.burst(pos,gold,large)
    override fun phase(a:Act){
        touch.stage(a)
        if(BuildConfig.DEBUG)Log.i("Winter","phase=$a hits="+s.hits+" deliveries="+s.deliveries+" calm="+s.calm)
        if(a!=Act.WIND){breath.stop();voiceRequested=false;s.micReady=false}
        if(a==Act.COVER){lastMenu=-1;dwell=0f;targetHold=0f}
        pageClock=0f
    }
    private fun ask(permission:String,code:Int){
        val host=ctx.foreground?:return
        if(host.checkSelfPermission(permission)==PackageManager.PERMISSION_GRANTED)return
        host.requestPermissions(arrayOf(permission),code)
    }
    override fun requestHands(){
        if(!tracking.granted())ask(HAND_ACCESS,1201)
        else s.notice("手势已开启")
    }
    override fun requestBreath(){
        if(s.act!=Act.WIND)return
        voiceRequested=true;asked=s.now
        if(ctx.checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED)breath.start()
        else ask(Manifest.permission.RECORD_AUDIO,1202)
    }
    override fun quit(){if(!disposed)leave()}
    fun press(index:Int) {
        if(!started||s.now-lastSelect<.46f)return
        if(s.act==Act.COVER||s.act==Act.END){
            lastSelect=s.now
            s.cancelTracking()
            s.activateMenu(index)
            pageClock=0f
        }
    }
    fun focus(active:Boolean) {
        if(!started||disposed||active==running)return
        running=active;audio.focus(active)
        if(active){ tracking.resume();permissionCheck=0f }
        else{ touch.cancel();s.cancelTracking();tracking.pause();breath.stop();s.micReady=false;targetHold=0f }
    }
    private fun noHands(dt:Float):Grip? {
        val y=s.gaze.y
        if(y>-.28f)nodReady=true
        if(nodReady&&y<-.477f&&s.now>nodLock&&targetHold<=0f&&s.age>.49f){
            nodReady=false;targetHold=when(s.act){
                Act.FAWN -> .9f
                Act.WIND -> 1.41f
                Act.SNOWMAN -> .75f
                else -> .18f
            }
            nodLock=s.now+targetHold+.6f
        }
        val active=targetHold>0f
        targetHold-=dt
        if(!active&&!fallback)return null
        fallback=active
        var at=s.head+V(.18f,-.414f,-.45f)
        if(s.act==Act.LIFT||s.act==Act.EMBRACE)at+=V.up*(.22f*ease(.02f,.54f,.9f-targetHold))
        if(s.act==Act.SNOWMAN)at+=V.front*(.2f*ease(.02f,.58f,.75f-targetHold))
        val dir=when(s.act){
            Act.TREE -> (s.currentAim-at).unit()
            Act.FAWN -> (s.fawnHead-at).unit()
            Act.SNOWMAN -> (s.snowmanTarget-at).unit()
            else->s.gaze
        }
        return Grip(at,dir,active,Q.pitch(.371f)*Q.roll(-.71f),false)
    }
    private fun menu(dt:Float) {
        if(s.act!=Act.COVER&&s.act!=Act.END){s.menuFocus=-1;return}
        val p=s.head+s.gaze*((-2.84f-s.head.z)/min(-.01f,s.gaze.z))
        val which=when{
            s.gaze.z>-.51f||abs(p.x)>1.28f||abs(p.y-1.55f)>1.06f -> -1
            p.y<1.41f && p.x>.604f->3
            s.act==Act.END && p.x>.32f&&p.y<1.54f->3
            s.act==Act.END ->0
            p.y<1.41f && p.x < -.421f->1
            p.y<1.41f && p.x>.145f->2
            else ->0
        }
        if(which!=lastMenu){lastMenu=which;dwell=0f}
        s.menuFocus=which
        if(noSensor&&which==0&&(s.act==Act.COVER||s.act==Act.END)&&abs(p.x)<.25f&&abs(p.y-1.55f)<.26f){
            dwell+=dt
            if(dwell>7.4f && s.act==Act.COVER)press(0)
        }else dwell=0f
    }
    private fun words():String {
        val a=s.age
        val onlyHead=noSensor&&a>4.3f
        if(s.messageUntil>s.now)return s.message
        return when(s.act){
            Act.COVER -> if(noSensor&&dwell>1.35f)"注视片名进入雪夜   ·   也可点选下方手势" else "山那边的孩子，从未见过雪。"
            Act.FAWN -> when{
                onlyHead->"看向小鹿，轻轻点头"
                a>1.25f->"捏住小鹿，轻轻往上提一掌"
                else->""
            }
            Act.LIFT->"轻轻向上提"
            Act.EMBRACE->if(a>.7f)"慢慢松开手" else ""
            Act.LOWER->""
            Act.TRACKS->if(a in 1.12f..3.87f)"跟着蹄印走" else ""
            Act.TREE->when{
                onlyHead->"看向金光，点一下头，抛一颗雪"
                s.hits==0&&a<5.7f->"可以试着在地上捧起什么，捏成球向远处砸去"
                s.hits==0||s.now-s.lastHit>4.3f->"指向金光，捏住或扣下扳机，松手投雪"
                else->""
            }
            Act.WIND->when{
                a<1.12f ->""
                s.wind>.11f->"风来了"
                onlyHead->"轻轻点头，唤一阵风"
                s.micReady->"朝松枝轻轻吹一口气"
                else->"长按一秒召风    ·    轻捏一下可开启麦克风吹气"
            }
            Act.PRESENT->if(onlyHead)"轻轻点头，拆开礼物" else "捏一下，打开礼盒"
            Act.LETTER->if(onlyHead)"点头收起信" else "捏一下，收起信"
            Act.GLOVES->if(a<2.69f)"今夜，你是圣诞老人。" else if(onlyHead)"点头登车" else "轻捏登上雪橇"
            Act.RIDE,Act.WISH->when {
                s.flight<21.45f -> ""
                onlyHead&&s.deliveries<3 -> "看向屋顶，点头送雪"
                s.deliveries<3 || s.act==Act.WISH ->"向两边屋顶撒雪，让窗子亮起来"
                else ->""
            }
            Act.SNOWMAN->when{
                a<3.5f->""
                onlyHead->"点头送出小雪人"
                s.holder<0->"看向雪橇右边，捏起小雪人"
                else -> "伸手，送给窗前的孩子"
            }
            Act.THANKS -> if(a>3.02f)"山那边，下雪了。" else ""
            Act.END -> "这场雪，落在了孩子的手心。"
            else -> ""
        }
    }
    fun frame(dt:Float){
        if(disposed||!started)return
        focus(ctx.foreground!=null)
        if(!running)return
        if(s.now>=permissionCheck){
            permissionCheck=s.now+.42f
            tracking.permit()
            if(voiceRequested&&s.now-asked<15f&&s.act==Act.WIND)breath.start()
        }
        tracking.head();tracking.shortcuts()
        s.mic=breath.level;s.micReady=breath.listening
        val left=tracking.input(0);val right=tracking.input(1)
        if(left!=null||right!=null)lastPhysical=s.now
        noSensor=s.now-lastPhysical>1.71f&&tracking.hasHead
        menu(dt)
        val pointer=touch.tick(s,left?.pressed==true||right?.pressed==true)
        if(pointer!=null)lastPhysical=s.now
        val substitute=if(pointer==null&&noSensor&&s.act!=Act.COVER)noHands(dt)else null
        play.tick(s,dt,left,pointer?:right?:substitute)
        if(BuildConfig.DEBUG&&(s.hits!=hitSeen||s.deliveries!=routesSeen)){
            hitSeen=s.hits;routesSeen=s.deliveries
            Log.i("Winter","progress hits="+s.hits+" deliveries="+s.deliveries)
        }
        val ride=village.render(s)
        forest.draw(s)
        deer.render(s,ride)
        mittens.draw(s)
        snow.render(s)
        audio.update(s)
        pageClock-=dt
        if(pageClock<=0){
            pageClock=.092f
            val page=Page(s.act,words(),s.calm,s.handReady,s.menuFocus)
            if(page!=lastPage){
                lastPage=page
                val full=page.act==Act.COVER||page.act==Act.LETTER||page.act==Act.END
                val where=when{
                    full->V(0f,1.59f,-2.84f)
                    page.act==Act.TREE||page.act==Act.WIND->V(0f,1.08f,-2.5f)
                    page.act==Act.FAWN||page.act==Act.PRESENT -> V(0f,1.39f,-1.91f)
                    else->V(0f,2.045f,-2.55f)
                }
                book?.pose(where,Q.identity,when{
                    page.act==Act.LETTER ->3.37f
                    full->3.24f
                    page.act==Act.FAWN||page.act==Act.PRESENT->1.92f
                    else->2.27f
                })
                show(page)
            }
        }
        if(BuildConfig.DEBUG) {
            frameCount++;measured+=dt;longest=max(longest,dt)
            if(measured>=12f){
                Log.i("Winter","stage frame callbacks="+frameCount+" seconds="+measured+" maxDelta="+longest+" phase="+s.act)
                measured=0f;frameCount=0;longest=0f
            }
        }
    }
    fun close(){
        if(disposed)return
        disposed=true;started=false
        tracking.pause();breath.stop();audio.close()
        content.removeEntity(root.e)
        root.e.destroy(true)
        forms.close()
        if(BuildConfig.DEBUG)Log.i("Winter","session released")
    }
}
