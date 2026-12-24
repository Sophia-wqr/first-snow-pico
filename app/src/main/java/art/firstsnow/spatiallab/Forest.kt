package art.firstsnow.spatiallab

import kotlin.math.*

internal class Forest(f:Forms,root:Node) {
    private val forest=root.group("Moonlit path")
    private val field=forest.group("Clearing")
    private val dark=f.part(field,"wood_0")
    private val dawn=f.paint()
    private val day=field.group("Awakening")
    private val pine=forest.group("Eleven notes")
    private val snowPaint=f.paint()
    private val treePaint=f.paint()
    private val shell=Array(11){i->
        val n=pine.group("Frost$i")
        for(part in listOf("bough","twig","crust"))f.part(n,"fir_"+i.toString().padStart(2,'0')+"_"+part,snowPaint)
        n
    }
    private val fir=pine.group("Spruce")
    private val lights=pine.group("Lanterns")
    private val star=f.part(pine,"star")
    private val gift=forest.group("Letter from the children")
    private val lid=gift.group("Bow")
    private val leading=f.part(forest,"star")
    private val halo=f.part(forest,"halo",f.bloom)
    private val cap=f.part(pine,"lamplight",f.bloom)
    private val giftLight=f.part(gift,"halo",f.bloom)
    private val glow=Array(7){i->f.part(lights,"halo",f.bloom).apply{
        val y=1.55f+i*.996f
        val theta=i*2.44f
        val r=3.12f-y*.287f
        pose(V(sin(theta)*r,y,abs(cos(theta))*r+.21f),s=.694f)
    }}
    init{
        for(n in listOf("dayfield","wood_1","wood_3","wood_4","cabin_0","cabin_1"))f.part(day,n,dawn)
        pine.here(V(0f,0f,-10f))
        f.part(fir,"pine_bough",treePaint)
        f.part(fir,"pine_twig",treePaint)
        f.part(lights,"trim")
        f.part(lights,"garland")
        star.here(V(0f,9.23f,0f))
        val boxes=f.assets.poseFile("gifts")
        for(i in 0..6)if(i!=5)f.part(if(i<5)lid else gift,"box_$i").pose(boxes.pose(i*10))
        gift.here(V(.02f,.018f,-2.66f));gift.turn(Q.yaw(-.25f))
    }
    fun draw(s:Tale) {
        if(!forest.on(!s.inSleigh))return
        val t=s.now;val a=s.age;val w=s.litUp; val d=s.down
        field.here(V(0f,0f,s.trackOffset))
        dark.on(w<=.075f)
        if(day.on(w>.075f))dawn.tint(V(.18f,.21f,.26f).near(one,ease(.075f,.97f,w)))
        val lit=s.act>=Act.WIND
        if(pine.on(s.hits>0)){
            val bend=if(s.act==Act.FALL)sin(a*7.2f)*.058f*sin(PI.toFloat()*d) else s.wind*.023f*sin(t*6.3f)
            pine.turn(Q.roll(bend))
            star.on(lit)
            if(cap.on(lit))cap.pose(V(0f,9.27f,.094f),s=1.71f+.23f*sin(1.85f*t))
            for(i in 0..10){
                val u=ease(.031f*(10-i),.62f+.031f*(10-i),d)
                val e=shell[i]
                if(e.on(s.hits>i&&u<.994f)){
                    val rise=if(s.hits==i+1)ease(0f,.39f,t-s.lastHit) else 1f
                    val drift=u*sin(2.26f*i+u*2.28f)
                    e.here(V(1.24f*drift,-u*u*(Tale.target(i).y+1.11f)-.324f*(1-rise),u*1.68f))
                    e.size(V(1f+.23f*u,1f-.25f*u,1f+.19f*u))
                }
            }
            if(fir.on(d>.1f))treePaint.tint(V(.18f,.24f,.32f).near(one,ease(.1f,.89f,d)))
            lights.on(d>.819f)
            snowPaint.tint(V(.83f,.925f,1f).near(V(1f,1f,1f),ease(0f,.39f,t-s.lastHit)))
        }
        val beacon=s.act==Act.TREE||s.act==Act.PRESENT||(s.act==Act.FAWN&&a>3.7f)
        halo.on(beacon)
        if(leading.on(beacon)){
            val p=when(s.act){
                Act.TREE -> s.currentAim
                Act.PRESENT -> V(0f,.993f,-2.47f)
                else -> s.fawnHead+V(-.061f,.193f,.092f)
            }
            halo.pose(p+V(0f,.022f*sin(t*1.91f),.16f),s=(p-s.head).len()*.09f)
            leading.pose(p+V(0f,.027f*sin(t*1.9f),.13f),Q.roll(.157f*sin(t*1.55f)),(p-s.head).len()*(.032f+.004f*sin(t*3.15f)))
        }
        val m=when(s.act){
            Act.LIGHT->ease(4.4f,6.42f,a)
            Act.PRESENT,Act.LETTER->1f
            Act.GLOVES->1f-ease(0f,1.18f,a)
            else ->0f
        }
        if(gift.on(m>.001f)){
            gift.size(uniform(m))
            if(giftLight.on(s.act<Act.LETTER))giftLight.pose(V(0f,.85f,.43f),s=1.38f+.14f*sin(t*2.4f))
            val open=if(s.act==Act.LETTER)ease(0f,.777f,a)else if(s.act>Act.LETTER)1f else 0f
            lid.pose(V(-.67f*open,.64f+.58f*sin(PI.toFloat()*open)-.44f*open,.31f*open),Q.roll(1.12f*open))
        }
    }
}

internal class HandsAndThrows(f:Forms,world:Node){
    private val wool=f.paint()
    private val palms=Array(2){world.group("Hand$it")}
    private val shape=Array(2){i->
        listOf("glove_0","glove_cup_2","glove_pinch_4","glove_10").map{
            f.part(palms[i],it,wool).apply{size(V(if(i==0)1f else -1f,1f,1f))}
        }
    }
    private val held=Array(2){f.part(world,"sphere")}
    private val balls=Array(3){f.part(world,"sphere")}
    fun draw(s:Tale) {
        val dress=if(s.act==Act.GLOVES)ease(.32f,1.52f,s.age) else if(s.act>Act.GLOVES)1f else 0f
        wool.tint(one.near(V(.79f,.054f,.089f),dress))
        for(i in 0..1) {
            var p=s.hands[i]
            val support=if(s.cradle)ease(.33f,.9f,s.lift) else 0f
            if(support>.001f){
                // Match the original controller grip. The tracked bare hands always remain live.
                val sign=2f*i-1f
                val slip=if(s.act==Act.LOWER)ease(.01f,.38f,s.age) else 0f
                val off=V(sign*(.072f+.141f*slip),-.038f-.208f*slip,.068f)
                val q=Q.yaw(.184f*sign)*Q.pitch(.181f-.33f*slip)*Q.roll(-sign*2.606f)
                val from=p?.pos?:s.head+V(.21f*sign,-.55f,-.44f)
                val rot=p?.rot?:Q.pitch(.43f)
                p=Grip(from.near(s.palmAt+off,support),rot=rot.blend(q,support),bare=false)
            }
            val yes=p!=null&&s.act!=Act.COVER&&s.act!=Act.END&&(p.pos-s.head).len()>.145f
            val grabbing=s.press[i]&&(s.act==Act.TREE||s.giving)
            if(palms[i].on(yes)&&p!=null){
                palms[i].pose(p.pos,p.rot)
                val pose=when{
                    grabbing->3
                    s.lift>.19f->1
                    s.press[i]->2
                    else->0
                }
                for(j in shape[i].indices)shape[i][j].on(j==pose)
            }
            if(held[i].on(yes&&grabbing)&&p!=null)held[i].pose(p.pos+p.rot.rot(V(0f,-.065f,-.049f)),s=.064f)
        }
        for(i in balls.indices)if(balls[i].on(i<s.shots.size)){
            val b=s.shots[i]
            balls[i].pose(b.p(s.now),s=if(b.bank<0).081f else .127f)
        }
    }
}
