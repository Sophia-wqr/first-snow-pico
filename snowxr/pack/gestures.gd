extends SceneTree
var app
var good=true
var t=0.
var dt=1./72.
func _initialize():call_deferred("test")
func require(ok,msg):
    if not ok:
        good=false
        print("FAIL ",msg," stage=",app.phase)
    else:print("OK ",msg)
func skeleton(i:int,f:float,pinched:bool,height:float,z:float=-.389):
    var side=1. if i==0 else -1.
    var palm=Vector3(-.162*side,height,z)
    var basis=Basis.from_euler(Vector3(.187,-.24*side,-.02))
    var j=[]
    j.resize(26)
    j[0]=palm
    j[1]=palm+basis*Vector3(0.,.0,.046)
    for k in 4:
        var x=(1.5-k)*.020*side
        var y=.0
        var p=-.039
        var n=6+k*5
        j[n]=palm+basis*Vector3(.43*x,0,.021)
        j[n+1]=palm+basis*Vector3(x,0,p)
        for seg in 3:
            var a=[1.29,2.93,4.02][seg]*f
            var r=[.039,.023,.018][seg]
            y-=sin(a)*r
            p-=cos(a)*r
            j[n+2+seg]=palm+basis*Vector3(x,y,p)
    j[2]=palm+basis*Vector3(.02*side,-.005,.021)
    j[3]=palm+basis*Vector3(.038*side,-.012,.006)
    j[4]=palm+basis*Vector3(.049*side,-.015,-.018)
    j[5]=j[10]+Vector3(.011,0.,0.) if pinched else palm+basis*Vector3(.07*side,-.018,-.042)
    return j
func feed(j,frames,i=1):
    for k in int(frames):
        t+=dt
        var e=app.hands.hand_pose(j,i) if j!=null else null
        app.hands.evaluate(i,e,dt)
        app.update_story(dt)
func test():
    app=load("res://night.tscn").instantiate()
    root.add_child(app)
    app.set_process(false)
    app.film=true
    app.live=true
    app.camera.rotation.x=-.412
    var open=skeleton(1,.0,false,1.21)
    var pinch=skeleton(1,.0,true,1.21)
    var fist=skeleton(1,1.,false,1.21)
    var lift=skeleton(1,.0,true,1.341)
    var regular=app.hands.hand_pose(open,1)
    var grab=app.hands.hand_pose(fist,1)
    require(regular.curl<.25 and grab.curl>.73,"joint curl "+str(grab.curl))
    require(absf(app.hands.hand_pose(pinch,1).pinch-1.)<.03,"thumb and index pinch")
    feed(open,8)
    feed(pinch,16)
    feed(open,32)
    require(app.phase=="pet","menu start")
    feed(fist,37)
    require(app.phase=="pet","fist cannot lift fawn")
    feed(open,36)
    feed(pinch,99)
    require(app.phase=="lift" and app.high<.1,"no automatic lift")
    feed(null,25)
    require(app.phase=="pet" and app.using==-1,"tracking drop cancels")
    feed(open,19)
    feed(pinch,19)
    feed(skeleton(1,0.,true,1.244),22)
    require(app.phase=="lift" and app.up>.232 and app.up<.58,"3 cm is partial")
    feed(lift,42)
    require(app.phase=="hug","13 cm lifts and embraces")
    feed(open,96)
    require(app.phase=="release" or app.phase=="run","release")
    for f in 558:
        if app.phase=="tree":break
        feed(open,1)
    require(app.phase=="tree" and app.up<.001,"land and follow within 7.75 seconds")
    app.camera.rotation.x=.141
    feed(fist,18)
    feed(null,5)
    require(app.grip[1]!=null,"brief occlusion keeps ball")
    feed(null,20)
    require(app.grip[1]==null and app.flying.is_empty(),"no ghost throw on loss")
    feed(open,9)
    var scoop=skeleton(1,1.,false,.462)
    feed(scoop,17)
    require(app.grip[1]!=null and app.grip[1].near,"scooped from floor")
    feed(fist,27)
    feed(open,64)
    require(app.stage.hit_t.size()==1,"fist to open palm sends one ball")
    feed(skeleton(0,.0,false,1.22),11,0)
    feed(skeleton(0,1.,false,1.22),23,0)
    feed(skeleton(0,.0,false,1.22),82,0)
    require(app.stage.hit_t.size()==2,"left hand is independent")
    test_air()
    print("PASS native gesture regression" if good else "FAILED native gesture regression")
    app.queue_free()
    await process_frame
    await process_frame
    await create_timer(.215).timeout
    quit(0 if good else 1)

func test_air():
    var module=app.mic
    module.wait=.25
    module.quiet=.004
    var noise=RandomNumberGenerator.new()
    noise.seed=22
    var buf=PackedVector2Array()
    buf.resize(881)
    for i in 55:
        for j in 881:
            var value=noise.randfn(.0,.0019)
            if i==29 and j<10:value+=.58
            buf[j]=Vector2(value,value)
        module.analyze(buf,.02)
    require(module.level<.066,"single click and quiet room do not blow")
    for i in 40:
        for j in 881:
            var value=noise.randfn(.0,.069)
            buf[j]=Vector2(value,value)
        module.analyze(buf,.02)
    require(module.level>.866,"sustained breath-like noise")

