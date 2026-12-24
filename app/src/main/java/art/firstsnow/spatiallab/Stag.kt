package art.firstsnow.spatiallab

import kotlin.math.*

/** Sample the original local skeleton in metres; the rider's head is never animated. */
internal class Stag(forms:Forms,private val world:Node) {
    private val body=world.group("White deer")
    private val links=intArrayOf(-1,0,1,1,3,4,4,4,4,4,4,3,1,1,0,0,0,0,0,0,0,0,0,0,0,0)
    private val bones=ArrayList<Node>(26)
    private val clips=listOf("lull","idle","gallop","held","still","guide").associateWith{Motion(forms.assets.poseFile("deer_$it"))}
    private val shade=forms.part(world,"shadow",forms.translucent)
    private val breath=Array(5){forms.part(world,"breath",forms.translucent)}
    private val steps=Array(23){forms.part(world,"step")}
    init {
        for(i in links.indices){
            val parent=if(i==0)body else bones[links[i]]
            bones+=if(i==0||i==13)parent.group("Pivot$i") else forms.part(parent,"deer_$i")
        }
    }
    private fun animate(t:Float,from:String,u:Float,to:String,v:Float,weight:Float,
                        tucked:Float,horns:Float,neck:Q,lower:Float=0f) {
        val a=clips.getValue(from)
        val b=clips.getValue(to)
        val tuck=ease(.551f,.891f,tucked)
        val blink=max(.09f,ease(0f,.115f,abs((t+1f)%4.41f-2.205f)))
        for(i in bones.indices){
            val node=bones[i]
            if(!node.on(when(i){
                6,9 -> horns>.025f
                12 -> tuck>.001f
                in 14..25 -> tucked<.863f
                else -> true
            })) continue
            val frame=when{
                weight<.001f -> a.bone(i,u)
                weight>.999f -> b.bone(i,v)
                else -> a.bone(i,u).near(b.bone(i,v),weight)
            }
            val offset=when(i){
                1 -> frame.p-V.up*(.58f*lower)
                12 -> V(0f,1.087f*(1-tuck),0f)
                else -> frame.p
            }
            val size=when(i){
                5,8 -> frame.s.copy(y=frame.s.y*blink)
                12 -> uniform(max(.001f,tuck))
                6,9 -> frame.s*ease(.01f,.6f,horns)
                else -> frame.s
            }
            node.here(offset)
            node.size(size)
            node.turn(when(i){
                3->frame.q*neck
                4->frame.q*Q.pitch(.032f*sin(t*1.91f))
                else->frame.q
            })
        }
    }
    fun render(s:Tale,ride:Pose){
        val t=s.now; val a=s.age; val act=s.act
        var size=.51f
        var pos=Trail.at(0f)
        var angle=Q.yaw(-1.09f)
        val off=V(0f,0f,s.trackOffset)
        if(s.inSleigh){
            val f=s.flight
            val pace=f*1.13f+max(0f,f-2f)*1.18f+max(0f,f-20f)*.451f
            val stride=ease(1.94f,2.88f,f)*(1f-ease(42f,47.82f,f))
            val look=-1.08f*ease(15.98f,17.75f,f)*(1f-ease(19.5f,21f,f))+.67f*ease(44f,47.44f,f)
            pos=ride.p;angle=ride.q;size=.65f
            animate(t,"still",t/2.66f,"guide",pace,stride,0f,1f,Q.yaw(look))
        }else if(act==Act.COVER){
            size=.791f;pos=V(1.642f,0f,-2.63f);angle=Q.yaw(-.986f)
            animate(t,"idle",t*.354f,"still",t*.34f,.59f,0f,.59f,Q.yaw(.541f))
        }else if(act<=Act.LOWER){
            val u=s.lift
            val stand=if(act==Act.LOWER)ease(.791f,1.316f,a) else 0f
            pos=pos.near(s.palmAt,u);size=mix(.51f,.226f,u)
            angle=Q.yaw(-1.09f+u*2.08f)
            val look=Q.yaw(-.89f*u)*Q.pitch(if(act==Act.FAWN).172f*(1f-ease(.4f,1.8f,a)) else 0f)
            if(stand>0f)animate(t,"lull",t/3,"idle",t/3,stand,1f-stand,0f,look)
            else animate(t,"lull",t/3,"held",t*.5f,u,1f,0f,look,u)
        }else if(act==Act.TRACKS){
            val progress=s.running
            val p=progress*Trail.length/(1.08f*size)
            val speed=max(0f,sin(PI.toFloat()*progress)).pow(.46f)
            angle=Q.yaw(Trail.yaw(progress)).blend(Q.yaw(-.93f),ease(4.28f,5.42f,a))
            pos=Trail.at(progress)+off+V.up*(.09f*abs(sin(6.283f*p))*speed)
            animate(t,"idle",t/3,"gallop",p,speed,0f,0f,Q.identity)
        }else{
            val w=if(act==Act.LIGHT)ease(2.2f,6.38f,a) else if(act>Act.LIGHT)1f else 0f
            val grown=if(act==Act.GLOVES)ease(0f,2.62f,a) else if(act>Act.GLOVES)1f else 0f
            pos=(Trail.at(1f)+off).near(V(1.49f,0f,-3.86f),w)
            angle=Q.yaw(mix(-.93f,-.68f,w))
            size+=.338f*grown
            if(act>=Act.GLOVES)animate(t,"idle",t/3,"still",t/2.6f,grown,0f,grown,Q.yaw(.56f))
            else animate(t,"idle",t/3,"gallop",w*5.46f,sin(PI.toFloat()*w),0f,0f,Q.yaw(.42f)*Q.pitch(-.234f*(1f-w)))
        }
        body.pose(pos,angle,size)
        if(act<=Act.LOWER)s.fawnHead=world.point(V(0f,.05f,.18f),bones[4])
        if(shade.on(!s.inSleigh&&s.lift<.94f)){
            shade.here(V(pos.x,.016f,pos.z+.04f));shade.turn(angle)
            shade.size(V(size*1.31f,.4f,size*1.81f)*(1f-s.lift*.86f))
        }
        val since=when{
            act==Act.COVER->(t+4.536f)%5.83f
            act==Act.WIND->s.age%5.2f
            act<Act.TRACKS->t-s.petAt
            else->9f
        }
        for(i in breath.indices){
            val r=since-i*.073f
            if(breath[i].on(r>0f&&r<1.29f)){
                val snout=world.point(V(.007f*sin(i*1.61f),-.142f,.503f),bones[4])
                val drift=V(-.23f+.068f*sin(i*1.79f+t*3.5f),.241f*r-.11f,.35f)
                val rad=.35f*size*sqrt(r)*(1f-ease(.75f,1.29f,r))
                breath[i].pose(snout+drift*r*size,Q.identity,max(.0001f,rad))
            }
        }
        for(i in steps.indices){
            val w=(i+1f)/(steps.size+1)
            val p=Trail.at(w)+off
            if(steps[i].on(!s.inSleigh&&s.running>w&&s.litUp<.6f&&p.z<-.67f)){
                val r=Trail.yaw(w)
                steps[i].pose(p+V(if(i%2==0).08f else -.08f,.026f,0f).yaw(r),Q.yaw(r),1.44f+.179f*sin(t*2-i*.54f))
            }
        }
    }
}
