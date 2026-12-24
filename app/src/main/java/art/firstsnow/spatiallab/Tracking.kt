package art.firstsnow.spatiallab

import android.content.Context
import android.content.pm.PackageManager
import android.os.SystemClock
import android.util.Log
import com.pico.spatial.tracking.controller.*
import com.pico.spatial.tracking.hand.*
import com.pico.spatial.tracking.hmd.*
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.collect
import kotlin.math.*

private fun orient(x:V,y:V,z:V):Q {
    val trace=x.x+y.y+z.z
    return when{
        trace>0f -> {
            val a=2f*sqrt(1f+trace)
            Q((y.z-z.y)/a,(z.x-x.z)/a,(x.y-y.x)/a,a*.25f)
        }
        x.x>y.y&&x.x>z.z->{
            val a=2f*sqrt(1f+x.x-y.y-z.z)
            Q(.25f*a,(x.y+y.x)/a,(x.z+z.x)/a,(y.z-z.y)/a)
        }
        y.y>z.z->{
            val a=2f*sqrt(1f+y.y-x.x-z.z)
            Q((x.y+y.x)/a,.25f*a,(y.z+z.y)/a,(z.x-x.z)/a)
        }
        else->{
            val a=2f*sqrt(1f+z.z-x.x-y.y)
            Q((x.z+z.x)/a,(y.z+z.y)/a,.25f*a,(x.y-y.x)/a)
        }
    }
}
internal const val HAND_ACCESS="com.picovr.permission.HAND_TRACKING"

/** A provider snapshot is read on the Stage thread. Controller callbacks only exchange state. */
internal class Tracking(private val ctx:Context,private val space:Node,private val world:Node,private val s:Tale) {
    private val hmd=HMDTrackingProvider()
    private val hands=HandTrackingProvider()
    private val pads=ControllerTrackingProvider()
    private var active=false
    private var handLive=false
    private var calibrated=false
    var hasHead=false;private set
    private val pinch=BooleanArray(2)
    private val held=BooleanArray(2)
    private var beforeB=false
    private var beforeY=false
    private var scope:CoroutineScope?=null
    private var h:HMDPose?=null
    private var p:ControllerTrackingData?=null
    private var gotPads=0L
    private var gotHands=0L
    private var bare:HandTrackingData?=null
    @Volatile private var buttons:ControllerActionData?=null
    @Volatile private var updated=0L
    private val listen=ControllerTrackingProvider.ControllerActionListener{buttons=it;updated=SystemClock.uptimeMillis()}
    fun granted()=ctx.checkSelfPermission(HAND_ACCESS)==PackageManager.PERMISSION_GRANTED
    fun resume(){
        if(active)return
        active=true
        val ui=CoroutineScope(SupervisorJob()+Dispatchers.Main.immediate)
        scope=ui
        ui.launch{hmd.dataFlow.collect{h=it.hmdPose}}
        ui.launch{pads.dataFlow.collect{p=it;gotPads=SystemClock.uptimeMillis()}}
        ui.launch{hands.dataFlow.collect{bare=it;gotHands=SystemClock.uptimeMillis()}}
        pads.addControllerActionListener(listen)
        val hs=hmd.start();val cs=pads.start()
        if(BuildConfig.DEBUG)Log.i("Winter","head=$hs pads=$cs")
        permit()
    }
    fun permit() {
        if(!active)return
        s.handReady=granted()
        if(!handLive && s.handReady){
            val status=hands.start();handLive=true
            if(BuildConfig.DEBUG)Log.i("Winter","hands=$status")
        }else if(handLive&&!s.handReady){
            hands.stop();handLive=false;bare=null
        }
    }
    fun pause(){
        if(!active)return
        active=false;scope?.cancel();scope=null
        pads.removeControllerActionListener(listen)
        hmd.stop();pads.stop()
        if(handLive)hands.stop()
        handLive=false;buttons=null;bare=null;p=null;h=null
        s.cancelTracking();held.fill(false);pinch.fill(false)
    }
    fun centre(){calibrated=false}
    fun head(){
        val current=h?:return
        val pos=space.point(current.position.v(),null)
        val rot=space.rotation(current.rotation.q(),null)
        if(!pos.len().isFinite()||!rot.w.isFinite())return
        if(!calibrated){
            val d=rot.rot(V.front)
            val yaw=atan2(-d.x,-d.z)
            world.pose(pos-V.up*1.55f,Q.yaw(yaw))
            calibrated=true
            if(BuildConfig.DEBUG)Log.i("Winter","stage centred")
        }
        hasHead=true
        s.head=world.point(current.position.v(),null)
        s.gaze=world.rotation(current.rotation.q(),null).rot(V.front).unit()
    }
    private fun hand(i:Int,data:HandTrackingData):Grip?{
        val left=i==0
        val pose=(if(left)data.left else data.right)?:run{pinch[i]=false;return null}
        fun joint(k:HandJoint.Index)=pose[k]?.position?.v()
        val wrist=joint(HandJoint.Index.WRIST)?:return null
        val index=joint(HandJoint.Index.INDEX_PROXIMAL)?:return null
        val little=joint(HandJoint.Index.LITTLE_PROXIMAL)?:return null
        val tip=joint(HandJoint.Index.INDEX_TIP)?:return null
        val thumb=joint(HandJoint.Index.THUMB_TIP)?:return null
        val center=index.near(little,.5f)
        val z=(wrist-center).unit()
        val side=if(left)1f else -1f
        val up=z.cross((index-little)*side).unit()
        val x=up.cross(z)
        if(!x.len().isFinite() || x.len()<.82f || (center-wrist).len() !in .023f.. .194f)return null
        val pos=world.point(wrist.near(center,.55f),null)
        val rot=world.rotation(orient(x,up,z),null)
        val signal=if(left)data.leftPinch else data.rightPinch
        val ratio=(tip-thumb).len()/(center-wrist).len()
        val q=(if(left)data.leftAim else data.rightAim)?.aimPose
        val aim=if(q!=null)world.rotation(q.rotation.q(),null).rot(V.front) else rot.rot(V.front)
        val strength=if(signal?.isReady==true)signal.pinchValue else 0f
        pinch[i]=if(pinch[i])strength>.45f||ratio<.45f else strength>.74f||ratio<.29f
        return Grip(pos,s.gaze.near(aim,.34f).unit(),pinch[i],rot,true)
    }
    fun input(i:Int):Grip?{
        val now=SystemClock.uptimeMillis()
        val b=buttons?.takeIf{now-updated<270}
        val action=if(i==0)b?.left else b?.right
        val trigger=action?.triggerValue?:0f
        val push=action?.triggerPressed==true || trigger>(if(held[i]).24f else .64f)||action?.aButtonPressed==true||action?.xButtonPressed==true
        held[i]=push
        if(!push&&handLive&&now-gotHands<201){
            val a=bare?.let{hand(i,it)}
            if(a!=null)return a
        }
        val data=p?.takeIf{now-gotPads<280}
        val ctl=(if(i==0)data?.left else data?.right)?:return null
        val pos=world.point(ctl.position.v(),null)
        if(!pos.x.isFinite()||(pos-s.head).len() !in .055f..2.2f)return null
        val rot=world.rotation(ctl.rotation.q(),null)
        return Grip(pos,rot.rot(V.front),push,rot*Q.pitch(.371f)*Q.roll(if(i==0).71f else -.71f),false)
    }
    fun shortcuts(){
        val b=buttons
        val bb=b?.right?.bButtonPressed==true
        val yy=b?.left?.yButtonPressed==true
        if(bb&&!beforeB){
            if(s.act==Act.COVER)s.toggleCalm() else s.reset()
        }
        if(yy&&!beforeY)centre()
        beforeB=bb;beforeY=yy
    }
}
