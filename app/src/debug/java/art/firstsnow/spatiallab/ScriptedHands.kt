package art.firstsnow.spatiallab

/** Test only. Uses the input boundary, never skips or writes story states. */
internal class ScriptedHands {
    var throwAt=-2f
    var lastAct=Act.COVER
    var entered=-1f
    var sent=false
    var liftAt=0f
    var throwingHand=0
    fun step(s:Tale,dt:Float,voice:Boolean=false) {
        if(entered<0f||s.act!=lastAct){
            lastAct=s.act;entered=s.now;sent=false;throwAt=s.now-.46f
        }
        val a=s.now-entered
        var at=V(.193f,1.14f,-.51f)
        var pressed=false
        var ray=V.front
        var side=1
        s.gaze=V.front
        s.mic=0f
        s.menuFocus=0
        when(s.act) {
            Act.COVER -> pressed=a in .38f..1.52f
            Act.FAWN -> {pressed=a>.82f;liftAt=s.now;ray=(V(.04f,.42f,-2.14f)-at).unit()}
            Act.LIFT, Act.EMBRACE -> {
                at+=V(-.057f,.219f,-.02f)*ease(.04f,.89f,s.now-liftAt)
                pressed=s.now-liftAt<2.88f
            }
            Act.TREE -> {
                if(s.now-throwAt>1.26f && s.shots.isEmpty() && s.now-s.lastHit>.27f)throwAt=s.now
                val t=s.now-throwAt
                pressed=t<.46f
                at+=V(.047f,.219f,-.158f)*ease(.26f,.51f,t)
                s.gaze=(s.currentAim-s.head).unit()
                ray=(s.currentAim-at).unit()
            }
            Act.WIND -> if(voice){s.micReady=true;if(a>1.55f)s.mic=.27f}else pressed=a>1.29f
            Act.PRESENT -> pressed=a in .74f..1.59f
            Act.LETTER -> pressed=a in 2.9f..3.22f
            Act.GLOVES -> pressed=a in 3.1f..3.45f
            Act.RIDE, Act.WISH -> if(s.giving) {
                if(s.now-throwAt>1.54f){throwAt=s.now;throwingHand=s.deliveries%2}
                val t=s.now-throwAt
                side=throwingHand
                val sign=2f*side-1f
                at=V(sign*(.18f+.23f*ease(.23f,.47f,t)),1.15f,-.55f)
                ray=V(sign*.67f,-.32f,-.7f).unit()
                pressed=t<.44f
            }
            Act.SNOWMAN -> {
                ray=(s.snowmanTarget-at).unit()
                s.gaze=ray
                pressed=a in 3.6f..5.13f
                at+=V(-.16f,.03f,-.197f)*ease(4.1f,5.17f,a)
            }
            else -> Unit
        }
        var free=Grip(V(-.273f,1.04f,-.436f),rot=Q.pitch(.34f)*Q.roll(.79f))
        // Input poses follow a seated player's reach. The palm basis faces up under the fawn.
        val holding=s.act==Act.LIFT||s.act==Act.EMBRACE
        val drop=if(s.act==Act.LOWER)ease(0f,.47f,a) else 0f
        val carry=if(holding)ease(.09f,.73f,s.now-liftAt)else if(s.act==Act.LOWER)1f-drop else 0f
        val sign=2f*side-1f
        var angle=.36f;var turn=.86f
        if(carry>0f){
            at=at.near(V(.072f,1.35f,-.596f),carry)
            free=Grip(free.pos.near(V(-.097f,1.35f,-.596f),carry),rot=Q.yaw(-.184f)*Q.pitch(.181f)*Q.roll(2.606f))
            turn=mix(turn,2.606f,carry);angle=mix(.49f,.181f,carry)
        }
        if(s.act==Act.TREE){turn=if(pressed)2.34f else 1.37f;angle=.55f}
        if(s.act==Act.RIDE){turn=1.83f;angle=.5f}
        val spin=Q.yaw(sign*.22f)*Q.pitch(angle)*Q.roll(-sign*turn)
        val active=Grip(at,ray,pressed,spin)
        s.tick(dt,if(side==0)active else free,if(side==1)active else Grip(V(.238f,1.05f,-.45f)))
    }
}
