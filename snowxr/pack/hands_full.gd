extends SceneTree
# End-to-end using synthetic OpenXR positions, independent left and right hands,
# real gesture decoder, camera, shaders, game clock and display. No hand device.
var app
var good=true
var step=1./72.
var frame_id=0
var dst
var test_scale=1.
var flow=0.
var offset=0.
func _initialize():call_deferred("test")
func require(ok,msg):
    if not ok:
        good=false
        print("FAIL ",msg," at ",app.phase," #",app.stage.hit_t.size())
    else:print("OK ",msg)
func pose(i:int,k:String,where:Vector3,twist:float=.0):
    var side=1. if i==0 else -1.
    var p=where
    var turn=1.97 if k=="paired" else (1.307 if k=="pinch" else .53)
    var basis=Basis.from_euler(Vector3(.71,-.204*side,turn*side+twist))
    var j=[]
    j.resize(26)
    j[0]=p
    j[1]=p+basis*Vector3(0.,.0,.046)*test_scale
    var grip=1. if k=="closed" or k=="paired" else (.24 if k=="pinch" else .04)
    for digit in 4:
        var n=6+digit*5
        var x=(1.5-digit)*.020*side
        var y=.0
        var z=-.039+[.003,.0,.001,.006][digit]*test_scale
        j[n]=p+basis*Vector3(.42*x,0.,.021)*test_scale
        j[n+1]=p+basis*Vector3(x,y,z)*test_scale
        for seg in 3:
            var bend=grip*[1.44,2.88,3.92][seg]+.045*digit
            var r=[.039,.023,.018][seg]*[.978,1.08,1.,.818][digit]
            x+=r*(1.-grip)*(.123-.074*digit)*side
            y-=sin(bend)*r
            z-=cos(bend)*r
            j[n+seg+2]=p+basis*Vector3(x,y,z)*test_scale
    j[2]=p+basis*Vector3(.021*side,-.005,.021)*test_scale
    j[3]=p+basis*Vector3(.041*side,-.014,.004)*test_scale
    j[4]=p+basis*Vector3(.057*side,-.017,-.018)*test_scale
    j[5]=p+basis*Vector3(.071*side,-.019,-.043)*test_scale
    if k=="pinch":
        var thumb=[Vector3(.021,.006,.018),Vector3(.044,.025,-.003),Vector3(.048,.042,-.024),Vector3(.039,.053,-.041)]
        var index=[Vector3(.03,.0,-.035),Vector3(.035,.02,-.069),Vector3(.037,.042,-.068),Vector3(.036,.055,-.052)]
        for q in 4:
            for finger in [0,1]:
                var v=(index[q] if finger else thumb[q])
                v.x*=side
                v.y*=-1.
                j[(7 if finger else 2)+q]=p+basis*v*test_scale
    elif k in ["closed","paired"]:
        j[3]=p+basis*Vector3(.034*side,-.033,-.001)*test_scale
        j[4]=p+basis*Vector3(.026*side,-.055,-.014)*test_scale
        j[5]=p+basis*Vector3(.006*side,-.062,-.023)*test_scale
    return j
func hand(i,kind,y=1.278,x=.165,z=-.383,a=.0):
    if kind=="":return null
    return pose(i,kind,Vector3(x*(-1. if i==0 else 1.),y,z),a)
func feed(seconds:float,r=null,l=null):
    for i in maxi(1,roundi(seconds/step)):
        for side in [0,1]:
            var coords=r if side==1 else l
            var data=app.hands.hand_pose(coords,side) if coords!=null else null
            app.hands.evaluate(side,data,step)
        app.update_story(step)
func view(p):
    app.camera.look_at(p,Vector3.UP)
func shot(label:String):
    if DisplayServer.get_name()=="headless":return
    for i in 2:await process_frame
    await RenderingServer.frame_post_draw
    var img=root.get_texture().get_image()
    img.save_jpg(dst+"handwalk_%02d.jpg"%frame_id,.954)
    print("SAMPLE ",frame_id," ",label," ",app.phase)
    frame_id+=1
func test():
    app=load("res://night.tscn").instantiate()
    root.add_child(app)
    AudioServer.set_bus_mute(0,true)
    app.set_process(false)
    app.film=true
    app.live=true
    app.hands.tracking_kind="hand"
    app.camera.rotation.x=-.353
    dst=ProjectSettings.globalize_path("res://../runtime/")
    await process_frame
    var r=hand(1,"open")
    var l=hand(0,"open")
    var f=hand(1,"closed")
    var lf=hand(0,"closed")
    var rp=hand(1,"pinch")
    var lp=hand(0,"pinch")
    for s in [.76,1.,1.27]:
        test_scale=s
        for idx in 2:
            var sample=app.hands.hand_pose(hand(idx,"pinch"),idx)
            var fit=clampf(hand(idx,"pinch")[1].distance_to(sample.pose.origin)/.0475,.7,1.4)
            var xf=sample.pose*Transform3D(Basis.from_scale(Vector3(1. if idx==0 else -1.,1.,1.)*fit),Vector3.ZERO)
            var digits=app.stage.finger_frame(sample.joints,xf)
            require(digits[16].w>.98 and digits[12].w>.98 and sample.pinch>.731,"visible pinch "+str(idx)+" size "+str(s))
            var p=digits[19]
            require((xf*Vector3(p.x,p.y,p.z)).distance_to(sample.joints[5])<.0001,"thumb pose in tracking space")
            var bad=sample.joints.duplicate()
            bad[4]=null
            var short=app.stage.finger_frame(bad,xf)
            require(short[16].w<.01 and short[8].w>.9,"one missing thumb joint leaves other fingers live")
    test_scale=1.
    feed(1.3,r,l)
    feed(.332,rp,l)
    feed(.96,r,l)
    require(app.phase=="pet","started")
    view(app.START)
    feed(.5,r,l)
    await shot("at rest")
    feed(.45,rp,l)
    require(app.phase=="lift","pinch engaged")
    await shot("pinch")
    for n in 16:
        feed(.041,hand(1,"pinch",1.278+n*.0073),l)
        if n==6:await shot("lift")
    require(app.phase=="hug","lifted")
    app.camera.rotation.x=-.198
    feed(1.03,hand(1,"pinch",1.388),hand(0,"open",1.323))
    await shot("held")
    for n in 179:
        if app.phase=="run":break
        feed(step,r,l)
    require(app.phase=="run" and app.up<.001,"following on foot within 2.49 seconds")
    app.camera.rotation.x=.013
    feed(6.07,r,l)
    require(app.phase=="tree","throw stage")
    view(app.stage.aimpoint(0))
    var low=hand(1,"closed",.38)
    feed(.327,low)
    require(app.grip[1]!=null and app.grip[1].near,"hand low")
    feed(.96,f)
    await shot("gathered")
    feed(.104,r)
    await shot("launched")
    feed(.92,r,l)
    require(app.stage.hit_t.size()==1,"first note")
    for n in range(1,11):
        view(app.stage.aimpoint(n))
        var left=n%2==1
        if n==3:
            feed(.39,hand(1,"paired",1.33,.061),hand(0,"paired",1.33,.061))
            require(app.grip[1].paired and app.grip[0].paired,"paired scoop")
            require(not app.stage.globes[0].visible and app.stage.globes[1].visible,"one shared ball")
            await shot("paired")
        else:feed(.39,r if left else f,lf if left else l)
        feed(1.01,r,l)
        require(app.stage.hit_t.size()==n+1,"aim at note "+str(n+1))
    require(app.phase=="blow","all notes")
    app.camera.rotation.x=.211
    feed(1.61,r,l)
    feed(1.52,f,l)
    require(app.phase=="fall","quiet fallback")
    feed(13.19,r,l)
    view(app.BOX)
    feed(.862,r,l)
    require(app.phase=="gift","gift")
    for target in ["letter","gloves","ride"]:
        feed(.43,rp,l)
        feed(3.321,r,l)
        require(app.phase==target,target)
        app.camera.rotation.x=-.092
    feed(7.38,r,l)
    feed(.38,r,lf)
    feed(1.03,r,l)
    require(app.carried==0,"no snow before the valley")
    feed(14.31,r,l)
    require(app.giving(),"city")
    feed(.61,f,l)
    await shot("hold")
    feed(.08,r,l)
    feed(1.11,r,l)
    require(app.carried==1,"first release")
    feed(.53,r,lf)
    feed(.19,r,l)
    await shot("release")
    require(app.carried==2,"both hands")
    feed(25.11,r,l)
    require(app.phase=="wish","no unwanted auto snowfall")
    feed(.57,r,lf)
    feed(1.92,r,l)
    require(app.phase=="snow","snow")
    await shot("child")
    feed(4.0,r,l)
    await shot("snowman")
    require(app.available() and app.handover<0.,"waiting for snowman")
    view(app.stage.source_center())
    feed(.514,rp,l)
    require(app.keeper==1,"right pinch holds snowman")
    await shot("keepsake")
    feed(.319,null,l)
    require(app.keeper==-1 and app.handover<0.,"no delivery if tracking lost")
    feed(.541,r,l)
    feed(.567,r,lp)
    require(app.keeper==0,"left pinch holds after recovery")
    feed(.131,r,hand(0,"pinch",1.353,.255,-.452))
    view(app.stage.target_center())
    feed(.177,r,hand(0,"pinch",1.397,.286,-.506))
    feed(.723,r,l)
    require(app.handover>.5,"directed release")
    await shot("exchange")
    feed(2.16,r,l)
    require(app.answered and app.carried==3,"child accepts a single keepsake")
    await shot("thanks")
    feed(5.93,r,l)
    require(app.phase=="end","last frame")
    feed(.441,r,lp)
    feed(1.31,r,l)
    require(app.phase=="cover" and app.stage.hit_t.is_empty(),"reset")
    print("PASS whole journey with synthetic joints" if good else "FAIL test")
    app.queue_free()
    await process_frame
    await process_frame
    await create_timer(.21).timeout
    quit(0 if good else 1)
