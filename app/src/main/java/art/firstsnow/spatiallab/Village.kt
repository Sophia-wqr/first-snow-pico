package art.firstsnow.spatiallab

import kotlin.math.*

/** Translate the world along the recorded flight, not the headset. */
internal class Village(f:Forms,world:Node) {
    private val ride=world.group("Crossing")
    private val town=ride.group("Town")
    private val sled=ride.group("Sleigh")
    private val mountains=f.part(ride,"peaks")
    private val road=Array(2){f.paint()}
    private val warm=Array(2){f.paint()}
    private val skyTint=f.paint()
    private val sky=f.part(world,"sky",skyTint)
    private val moon=f.part(world,"moon")
    private val halo=f.part(world,"lamplight",f.bloom)
    private val routes=Array(2){Flight(f.assets.poseFile("route_$it"))}
    private val streets=Array(30){i->town.group("Street$i").also{g->
        for(j in 0..1)f.part(g,"street_"+i+"_"+j,if(i<11)f.ivory else road[j])
    }}
    private val windows=f.assets.poseFile("windows")
    private inner class Window(val i:Int,f:Forms){
        val bank=1-i%2
        val frame=windows.pose(i*10)
        val wall=town.group("Window$i")
        val child=f.part(wall,"kid",warm[bank])
        val hand=f.part(child,"wave",warm[bank])
        val glow=f.part(wall,"halo",f.bloom)
        val ledge=f.part(wall,"ledge")
        val crystal=f.part(wall,"crystal",f.gold)
        init {
            wall.pose(frame)
            f.part(wall,"porch",warm[bank])
            f.part(wall,"room",warm[bank])
            hand.here(V(.178f,.374f,.145f))
            ledge.here(V(0f,.47f,.277f))
        }
        fun draw(s:Tale,shift:V){
            val d=-frame.p.z-shift.z
            if(!wall.on(d> -19f&&d<38f))return
            val t=s.now
            val light=max(s.lit[bank],ease(.486f,.985f,s.snow))
            val u=ease(.051f,.432f,light)
            val cheer=i==3&&s.act>=Act.SNOWMAN
            val look=if(cheer&&s.act==Act.THANKS)ease(.231f,1.46f,s.age)*(1-ease(2.88f,4.06f,s.age)) else 0f
            if(glow.on(light>.04f))glow.pose(V(0f,1.12f,.21f),s=2.28f*u+.01f)
            if(ledge.on(light>.01f))ledge.size(V(1f,max(.016f,ease(0f,.74f,light)),1f))
            child.pose(V(.017f,.268f+.113f*u+.024f*sin(t*2.62f+i),.075f),
                Q.yaw(.08f*sin(t*1.21f+i)+.497f*look)*Q.pitch(-.061f-.042f*cos(t*1.96f)-.221f*look))
            hand.turn(Q.pitch(.18f+.22f*sin(t*4.13f+i)*u)*Q.yaw(-.11f+u*.21f*cos(t*3.6f))*
                Q.roll(-1.607f+(1.51f+.43f*sin(t*6.06f))*(.03f+u*.97f)))
            if(crystal.on(cheer&&s.act==Act.SNOWMAN&&s.age<3.54f)){
                val a=s.age
                crystal.pose(V(.36f,.96f+.09f*sin(a*3.1f),.35f),Q.roll(.49f*a),.72f*ease(.17f,1.1f,a)*(1f-ease(3.1f,3.62f,a))+.01f)
            }
        }
    }
    private val homes=Array(4){Window(it,f)}
    private val mini=f.part(ride,"friend")
    private val reins=Array(2){Array(5){f.part(ride,"sphere",f.gold)}}
    private val snow=Array(2){j->
        val side=2*j-1f
        val bag=f.part(sled,"basket")
        bag.pose(V(side*.517f,.614f,-1.078f),Q.pitch(.072f)*Q.yaw(side*.16f))
        f.part(bag,"powder")
    }
    init {
        moon.pose(V(29.8f,24.5f,-52f),Q.yaw(-.47f)*Q.pitch(.37f),3.19f)
        halo.pose(V(29.51f,24.26f,-51.47f),Q.yaw(-.47f)*Q.pitch(.37f),18.94f)
        f.part(sled,"sled_0")
    }
    private val cradle=V(.379f,.967f,-1.451f)
    private val sill=V(.573f,.479f,.319f)
    private var start=V.zero
    private var holding=false
    private fun keepsake(s:Tale,route:Flight){
        val end=homes.last().frame
        s.snowmanTarget=end.at(sill)+route.town
        val home=route.sled.at(cradle)
        if(!mini.on(s.act>=Act.SNOWMAN))return
        val t=s.age
        var pos=home
        var q=Q.pitch(-.092f)*Q.yaw(-.298f)*Q.roll(.043f*sin(2.6f*s.now))
        var size=.905f
        if(s.act==Act.SNOWMAN){
            val show=ease(1.16f,3.52f,t)
            size*=max(.001f,show)
            pos+=V.up*((1f-show)*.45f)
            if(s.holder>=0){
                val hand=s.hands[s.holder]
                if(!holding){start=s.snowmanPos;holding=true}
                val dest=(hand?.pos?:s.palmAt)+V(0f,-.055f,-.09f)
                pos=start.near(dest,ease(0f,.256f,s.now-s.lastCatch))
            }else{
                if(holding){holding=false;start=s.snowmanPos}
                if(t>3.55f)pos=s.snowmanPos.near(home,.16f)
            }
        }else{
            holding=false
            val u=if(s.act==Act.END)1f else ease(.035f,1.452f,t)
            pos=s.handedFrom.near(s.snowmanTarget,u)+V.up*(.53f*sin(PI.toFloat()*u))
            q=q.blend(end.q,u);size=mix(.905f,end.s.x,u)
        }
        s.snowmanPos=pos
        mini.pose(pos,q,size)
    }
    private fun reins(s:Tale,r:Flight){
        for(i in 0..1){
            val a=2*i-1f
            val p=r.sled.at(V(.616f*a,1.053f,-1.354f))
            val q=r.harness.at(V(-.143f*a,.774f,.279f))
            var prev=p
            for(k in 0..4){
                val t=(k+1f)/5f
                val next=p.near(q,t)-V.up*((.22f+.041f*sin(4*s.now))*(4*t-4*t*t))
                val delta=next-prev
                val axis=delta.unit()
                val yaw=atan2(-axis.x,-axis.z)
                val rot=Q.yaw(yaw)*Q.pitch(asin(axis.y.coerceIn(-1f,1f)))
                val piece=reins[i][k]
                piece.here(prev.near(next,.5f));piece.turn(rot)
                piece.size(V(.01f,.009f,.538f*delta.len()))
                prev=next
            }
        }
    }
    fun render(s:Tale):Pose{
        val night=if(s.act==Act.COVER).69f else if(s.inSleigh).41f+.46f*s.snow else s.litUp
        sky.on(night>.001f);moon.on(night>.063f);halo.on(night>.063f)
        skyTint.tint(uniform(night))
        if(!ride.on(s.inSleigh))return Pose()
        val r=routes[if(s.calm)1 else 0]
        r.set(s.flight)
        town.here(r.town);sled.pose(r.sled)
        mountains.here(V(0f,1.55f+r.town.y*.23f,0f))
        for(i in streets.indices){
            val d=(i-4)*20f-r.town.z
            streets[i].on(d<82f&&d> -89f)
        }
        for(i in 0..1){
            val v=s.lit[i]
            road[i].tint(V(.062f,.099f,.19f).near(one,v))
            warm[i].tint(V(.076f,.112f,.18f).near(one,ease(.03f,.47f,max(v,ease(.49f,.98f,s.snow)))))
            snow[i].size(V(1f,if(s.press[i]).72f else 1f,1f))
        }
        for(win in homes)win.draw(s,r.town)
        reins(s,r)
        keepsake(s,r)
        return r.harness
    }
}
