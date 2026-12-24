package art.firstsnow.spatiallab

import kotlin.math.*

/** Metres, right handed, negative z is forward. All state changes run on the Stage clock. */
internal data class V(val x:Float=0f,val y:Float=0f,val z:Float=0f) {
    operator fun plus(b:V)=V(x+b.x,y+b.y,z+b.z)
    operator fun minus(b:V)=V(x-b.x,y-b.y,z-b.z)
    operator fun times(a:Float)=V(x*a,y*a,z*a)
    fun dot(v:V)=x*v.x+y*v.y+z*v.z
    fun len()=sqrt(dot(this))
    fun unit()=this*(1f/max(.00001f,len()))
    fun near(v:V,t:Float)=this+(v-this)*t
    fun cap(m:Float)=if(len()<=m)this else unit()*m
    fun cross(b:V)=V(y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x)
    fun yaw(r:Float)=V(x*cos(r)+z*sin(r),y,z*cos(r)-x*sin(r))
    companion object { val zero=V(); val front=V(0f,0f,-1f); val up=V(0f,1f,0f) }
}
internal fun V.room(m:Float=1.55f)=V(x,y+m,z)
internal data class Q(val x:Float=0f,val y:Float=0f,val z:Float=0f,val w:Float=1f) {
    fun rot(d:V):V { val q=V(x,y,z); return d+q.cross(q.cross(d)+d*w)*2f }
    operator fun times(o:Q) = Q(w*o.x+x*o.w+y*o.z-z*o.y,w*o.y-x*o.z+y*o.w+z*o.x,w*o.z+x*o.y-y*o.x+z*o.w,w*o.w-x*o.x-y*o.y-z*o.z)
    fun blend(o:Q,t:Float):Q {
        val s=if(x*o.x+y*o.y+z*o.z+w*o.w<0f)-t else t
        val f=1f-t;val a=x*f+s*o.x; val b=y*f+s*o.y; val c=z*f+s*o.z; val d=w*f+s*o.w
        val l=max(.000001f,sqrt(a*a+b*b+c*c+d*d))
        return Q(a/l,b/l,c/l,d/l)
    }
    companion object {
        val identity=Q()
        fun yaw(r:Float)=Q(0f,sin(r*.5f),0f,cos(r*.5f))
        fun pitch(r:Float)=Q(sin(r*.5f),0f,0f,cos(r*.5f))
        fun roll(r:Float)=Q(0f,0f,sin(r*.5f),cos(r*.5f))
    }
}
internal fun ease(a:Float,b:Float,v:Float):Float {
    val x=((v-a)/(b-a)).coerceIn(0f,1f);return x*x*(3f-2f*x)
}
internal fun mix(a:Float,b:Float,t:Float)=a+(b-a)*t
internal enum class Act { COVER, FAWN, LIFT, EMBRACE, LOWER, TRACKS, TREE, WIND, FALL, LIGHT, PRESENT, LETTER, GLOVES, BOARD, RIDE, WISH, SNOWMAN, THANKS, END }
internal data class Grip(val pos:V,val ray:V=V.front,val pressed:Boolean=false,val rot:Q=Q.identity,val bare:Boolean=true)
internal data class Shot(val from:V,val at:V,val born:Float,val duration:Float,val bank:Int=-1,val hit:Boolean=true) {
    fun progress(t:Float)=((t-born)/duration).coerceIn(0f,1f)
    fun p(t:Float):V {val a=progress(t);return from.near(at,a)+V.up*(4f*a*(1f-a)*if(bank<0) .63f else .94f)}
}
internal interface Cues {
    fun sound(name:String,volume:Float=1f,x:Float=0f,pitch:Float=1f){}
    fun music(name:String){}
    fun puff(pos:V,gold:Boolean,large:Boolean){}
    fun phase(a:Act){}
    fun requestHands(){}
    fun requestBreath(){}
    fun quit(){}
}
internal class Tale(private val cues:Cues) {
    var act=Act.COVER; private set
    var age=0f; private set
    var now=0f; private set
    var hits=0;private set
    var deliveries=0;private set
    var calm=false; private set
    var lift=0f; private set
    var wind=0f;private set
    var flight=0f;private set
    var petAt=-10f;private set
    var lastHit=-10f;private set
    var holder=-1;private set
    var palmAt=V(0f,1.3f,-.68f);private set
    var cradle=false;private set
    var handedFrom=V(.37f,.86f,-1.52f);private set
    var lastCatch=0f;private set
    var head=V(0f,1.55f,0f)
    var gaze=V.front
    var mic=0f
    var micReady=false
    var handReady=false
    var handHint=false
    var message=""
    var messageUntil=-1f
    var snowmanPos=V(.38f,.86f,-1.48f)
    var snowmanTarget=V(-2.33f,.66f,-4.89f)
    var fawnHead=V(-.24f,.51f,-2.08f)
    val shots=ArrayList<Shot>(4)
    val lit=FloatArray(2)
    val aimed=FloatArray(2)
    val hands=arrayOfNulls<Grip>(2)
    val press=BooleanArray(2)
    private val downAt=FloatArray(2)
    private val born=Array(2){V.zero}
    private val vel=Array(2){V.zero}
    private val holdPhase=arrayOf(Act.COVER,Act.COVER)
    private val consumed=BooleanArray(2)
    private val lost=FloatArray(2)
    private var high=0f
    private var relaxed=false
    private var lastSigh=-5.15f
    private var hoof=-1
    private var steps=0
    private var firstHit=-9f
    private var menuWait=0f
    private var resting=0f
    private var lastDelivery=-1f
    private var castBias=V.zero
    val inSleigh get()=act>=Act.RIDE
    val giving get()=(act==Act.RIDE&&flight>=21.45f)||act==Act.WISH
    val litUp get()=if(act==Act.LIGHT)ease(.1f,5.95f,age) else if(act>Act.LIGHT)1f else 0f
    val down get()=if(act==Act.FALL)ease(.15f,4.92f,age) else if(act>Act.FALL)1f else 0f
    val running get()=if(act==Act.TRACKS)ease(0f,5.17f,age) else if(act>Act.TRACKS) 1f else 0f
    val trackOffset get()=(if(calm).74f else 3.35f)*(if(act==Act.TRACKS)ease(.75f,5.54f,age) else if(act>Act.TRACKS)1f else 0f)
    val snow get()=max(lit[0],lit[1])
    val currentAim get()=target(hits)
    companion object {
        val notes=intArrayOf(0,0,0,0,0,0,0,3,-4,-2,0)
        val dx=floatArrayOf(0f,-1.72f,1.64f,-1.15f,1.24f,-.48f,.96f,-.87f,.32f,-.34f,.07f)
        fun target(k:Int):V {
            val i=k.coerceIn(0,10)
            val y=when {i<3 ->1.46f+.59f*i; i<6 ->3.4f+.49f*(i-3);else ->4.86f+.651f*(i-6)}
            return V(dx[i],y,-6.75f-y*.34f)
        }
    }
    fun notice(s:String,span:Float=1.64f){message=s;messageUntil=now+span}
    fun reset(){
        cradle=false;hits=0;deliveries=0;lift=0f;flight=0f;wind=0f;holder=-1;high=0f;firstHit=-9f
        lastHit=-10f;lastDelivery=-2f;relaxed=false;lastSigh=now-5.15f;hoof=-1;steps=0
        petAt=now-4f;castBias=V.zero;resting=0f;menuWait=0f;messageUntil=-1f
        shots.clear();lit.fill(0f);aimed.fill(0f);consumed.fill(true)
        change(Act.COVER)
    }
    private fun change(next:Act) {
        act=next;age=0f;messageUntil=-1f
        cues.phase(next)
        when(next) {
            Act.COVER -> cues.music("")
            Act.FAWN -> {lastSigh=now-4.9f;lift=0f;high=0f;holder=-1}
            Act.LIFT -> {lift=0f;high=0f}
            Act.EMBRACE -> {resting=lift;relaxed=false;petAt=now;cues.sound("sniff",.72f)}
            Act.LOWER -> holder=-1
            Act.TRACKS -> {cues.music("fawn");cues.sound("call2",.39f)}
            Act.WIND -> wind=0f
            Act.FALL -> {wind=0f;cues.music("fall")}
            Act.LIGHT -> cues.music("light")
            Act.LETTER -> {cues.sound("paper",.84f);cues.puff(V(0f,.84f,-2.65f),true,true)}
            Act.GLOVES -> cues.sound("bell",.47f)
            Act.RIDE -> {flight=0f;cues.music("ride");cues.sound("brake",.8f)}
            Act.SNOWMAN -> {holder=-1;aimed.fill(1f);cues.sound("release",.7f)}
            Act.THANKS -> {holder=-1;handedFrom=snowmanPos}
            Act.END -> {cues.music("end");shots.clear()}
            else -> Unit
        }
    }
    fun toggleCalm() {
        if(act!=Act.COVER)return
        calm=!calm
        cues.sound("bell",.38f,0f,if(calm).83f else 1.13f)
        notice(if(calm)"舒缓飞行已开启" else "标准飞行已开启")
    }
    fun activateMenu(which:Int){
        if(act!=Act.COVER&&act!=Act.END)return
        when(which) {0 -> if(act==Act.END)reset() else change(Act.FAWN); 1->toggleCalm(); 2->{handHint=true;cues.requestHands()}; 3->cues.quit()}
    }
    // Targets on the stage are selected with the gaze or the controller on *release*.
    var menuFocus=-1
    private fun begin(i:Int,p:Grip) {
        consumed[i]=false;press[i]=true;downAt[i]=now;born[i]=p.pos;holdPhase[i]=act
        when(act){
            Act.FAWN -> {
                val d=(V(.04f,.37f,-2.14f)-p.pos).unit()
                val looks=(V(.04f,.37f,-2.14f)-head).unit().dot(gaze)
                if(p.bare || p.ray.dot(d)>.72f || looks>.72f || age>4f) {holder=i;change(Act.LIFT)}
                else notice("看看雪地里的小鹿")
            }
            Act.TREE -> cues.sound("scoop",.41f,p.pos.x)
            Act.SNOWMAN -> if(holder<0 && age>3.45f) {
                val dir=(snowmanPos-p.pos).unit()
                if(p.pos.minus(snowmanPos).len()<.61f || p.ray.dot(dir)>.64f || gaze.dot((snowmanPos-head).unit())>.67f || age>9f) {
                    holder=i;lastCatch=now;cues.sound("scoop",.5f,p.pos.x)
                } else notice("看向雪橇右边的小雪人")
            }
            else -> if(giving)cues.sound("scoop",.3f,p.pos.x)
        }
    }
    private fun end(i:Int,p:Grip) {
        press[i]=false
        if(consumed[i])return
        if(holder==i)when(act) {
            Act.LIFT -> {if(high>.48f){change(Act.EMBRACE);relaxed=true}else{change(Act.FAWN);notice("捏住再往上提一掌")};return}
            Act.EMBRACE -> {relaxed=true;return}
            Act.SNOWMAN -> {
                val aimedAtWindow=max(gaze.dot((snowmanTarget-head).unit()),p.ray.dot((snowmanTarget-p.pos).unit()))>.69f
                if(now-lastCatch>.21f && (aimedAtWindow || p.pos.z<born[i].z-.084f || age>12f))change(Act.THANKS)
                else {holder=-1;notice("捏住小雪人，朝窗前的孩子伸手再松开")}
                return
            }
            else -> Unit
        }
        if(holdPhase[i]!=act)return
        if(giving){cast(i,p,true);return}
        when(act){
            Act.COVER -> activateMenu(max(0,menuFocus))
            Act.TREE -> cast(i,p,false)
            Act.WIND -> if(now-downAt[i]<.41f && !micReady){cues.requestBreath();notice("也可以直接捏住一秒，唤来一阵风",2.2f)}
            Act.PRESENT -> if(age>.32f)change(Act.LETTER)
            Act.LETTER -> if(age>1.21f)change(Act.GLOVES)
            Act.GLOVES -> if(age>2.7f)change(Act.BOARD)
            Act.END -> if(age>.8f)activateMenu(if(menuFocus==3)3 else 0)
            else -> Unit
        }
    }
    private fun cast(i:Int,p:Grip,onRoad:Boolean){
        if(shots.size>=3||now-firstHit<.31f)return
        if(press[1-i]&&p.pos.minus(hands[1-i]?.pos?:head).len()<.28f)consumed[1-i]=true
        val origin = if(p.pos.minus(head).len()>.18f)p.pos else head+V((i-.5f)*.58f,-.26f,-.42f)
        val moving=vel[i].len()>.45f
        val d=if(moving)p.ray.near(vel[i].unit(),.48f).unit() else p.ray
        if(onRoad){
            if(now-lastDelivery<.37f)return
            val bank=if(abs(d.x)>.15f){if(d.x<0)0 else 1}else if(p.bare)i else deliveries%2
            val side=bank*2f-1f
            val landing=V(side*(3.7f+abs(d.x)*3.8f),-1.84f,-6.9f)
            shots.add(Shot(origin,landing,now,.79f,bank))
            lastDelivery=now;deliveries++;cues.sound("powder",.87f,side)
        }else{
            val at=currentAim
            val assisted=(at-head).unit().dot(gaze)>.736f || (at-origin).unit().dot(d)>.801f
            val hit=assisted && shots.none{it.hit} && now-lastHit>.13f
            val goal=if(hit)at else origin+d*6f-V.up*1.04f
            shots.add(Shot(origin,goal,now,if(moving).48f else .61f,hit=hit))
            firstHit=now
            cues.sound("throw",.64f,p.pos.x)
        }
    }
    private fun impact(shot:Shot) {
        cues.puff(shot.at,false,true)
        if(shot.bank>=0){
            val k=shot.bank;aimed[k]=(aimed[k]+if(aimed[k]<.1f).44f else .24f).coerceAtMost(1f)
            cues.sound("bell",.14f,if(k==0)-1f else 1f,.87f+.055f*min(deliveries,5))
        }else if(act==Act.TREE){
            if(shot.hit){
                cues.sound("hit",.26f,shot.at.x)
                cues.sound("note",.91f,shot.at.x,2f.pow(notes[hits]/12f))
                cues.puff(shot.at,true,false)
                hits++;lastHit=now
                if(hits==11)change(Act.WIND)
            }else{cues.sound("hit",.39f);notice("目光跟着金色星光，再抛一次")}
        }
    }
    private fun cancel(i:Int) {
        press[i]=false;consumed[i]=true;vel[i]=V.zero
        if(holder==i) {
            if(act==Act.LIFT)change(Act.FAWN)
            if(act==Act.EMBRACE) relaxed=true
            holder=-1
        }
    }
    fun cancelTracking(){for(i in 0..1){cancel(i);hands[i]=null}}
    fun tick(dt0:Float, left:Grip?,right:Grip?){
        val dt=dt0.coerceIn(.0001f,.075f)
        age+=dt;now+=dt
        for(i in 0..1){
            val p=if(i==0)left else right
            val was=hands[i]
            if(p==null){
                lost[i]+=dt
                if(lost[i]>.18f && was!=null){cancel(i);hands[i]=null}
                continue
            }
            if(was!=null&&was.bare!=p.bare){cancel(i)}
            vel[i]=if(was!=null&&lost[i]==0f&&was.bare==p.bare)vel[i].near(((p.pos-was.pos)*(1f/dt)).cap(5f),1f-exp(-dt*23f)) else V.zero
            hands[i]=p;lost[i]=0f
            if(p.pressed && !press[i])begin(i,p)
            if(holder==i&&act==Act.LIFT){
                high=max(high,((p.pos.y-born[i].y)/.164f).coerceIn(0f,1f))
                if(high>.82f||(!p.bare && age>1.14f))change(Act.EMBRACE)
            }
            if(!p.pressed&&press[i])end(i,p)
        }
        if((act==Act.COVER||act==Act.END)&&menuFocus>=0&&menuFocus!=3&& !press[0]&&!press[1]){
            if(menuFocus==0&&left==null&&right==null)menuWait+=dt else menuWait=0f
        }else menuWait=0f
        val home=head+V(-.016f,-.164f,-.664f)
        val owner=if(holder>=0)hands[holder] else null
        if(act==Act.LIFT||act==Act.EMBRACE){
            if(owner!=null)cradle=!owner.bare
        }else if(act!=Act.LOWER)cradle=false
        // Palm normals distinguish a two-handed cradle from a pinch on the collar.
        val bias=if(owner!=null&&owner.bare&&act<=Act.EMBRACE){
            val up=ease(.04f,.72f,-owner.rot.rot(V.up).y)
            val off=V(0f,-.122f,-.105f).near(V(if(holder==0).059f else -.086f,.037f,-.068f),up)
            (owner.pos+off-home).cap(.28f)
        }else V.zero
        if(act!=Act.LOWER)castBias=castBias.near(bias,1f-exp(-dt*10f))
        palmAt=home+castBias
        for(j in shots.lastIndex downTo 0) if(shots[j].progress(now)>=1f)impact(shots.removeAt(j))
        for(i in 0..1)lit[i]=mix(lit[i],aimed[i],1f-exp(-dt*1.86f))
        when(act){
            Act.FAWN -> {
                if(now-lastSigh>6.05f+steps*1.61f){cues.sound(if(steps++%2==0)"call1" else "call2",.51f);lastSigh=now}
                if(now-petAt>2.5f && hands.any{it!=null&&it.pos.minus(fawnHead).len()<.3f}){petAt=now;cues.sound("sniff",.56f)}
            }
            Act.LIFT -> lift=mix(lift,high,1f-exp(-dt*12f))
            Act.EMBRACE -> {lift=mix(resting,1f,ease(0f,.52f,age));if(relaxed&&age>1.69f)change(Act.LOWER)}
            Act.LOWER -> {lift=1f-ease(.038f,.786f,age);if(age>1.354f)change(Act.TRACKS)}
            Act.TRACKS -> {
                val b=(running*21).toInt()
                if(b>hoof){hoof=b;if(b%2==0)cues.sound("hoof",.29f)}
                if(age>=5.89f)change(Act.TREE)
            }
            Act.WIND -> {
                if(age>1.1f){
                    val gust=mic>.14f || (0..1).any{press[it]&&holdPhase[it]==Act.WIND&&now-downAt[it]>.34f}
                    if(wind<=0f&&gust)cues.sound("air",.48f)
                    wind=(wind+dt*(if(gust)1.58f else -.42f)).coerceIn(0f,1f)
                    if(wind>=1f)change(Act.FALL)
                }
            }
            Act.FALL -> if(age>6.08f)change(Act.LIGHT)
            Act.LIGHT -> if(age>6.82f)change(Act.PRESENT)
            Act.BOARD -> if(age>1.12f)change(Act.RIDE)
            Act.RIDE -> {
                if(flight<2.013f&&age>=2.013f)cues.sound("pow",.81f)
                flight=age.coerceAtMost(48f)
                if(flight>=48f)change(Act.WISH)
            }
            Act.WISH -> if(deliveries>=3 && shots.isEmpty())change(Act.SNOWMAN)
            Act.THANKS -> {
                if(age>=1.45f&&age-dt<1.45f){cues.sound("bell",.58f);cues.puff(snowmanTarget,true,false)}
                if(age>7.283f)change(Act.END)
            }
            else -> Unit
        }
    }
}
