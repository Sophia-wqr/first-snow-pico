extends SceneTree
# Play the shipping game in Godot's fixed-frame film mode. Only ordinary press,
# drag and release actions are injected. There are no jumps between scenes.
var app
var event_index=0
var steps=[]
var origin
var frame=0
var down=false
var step=1./30.
var quick=false
var done=false
var failure=false
var last_phase=""
var end_at=200.
func _initialize():
    var args=OS.get_cmdline_user_args()
    for a in args:
        if a.begins_with("fps="):step=1./float(a.split("=")[1])
    quick="sample" in args
    seed(241225)
    call_deferred("start")
func at(t:float,action:String,n=-1):
    steps.append([roundi(t/step),action,n])
func start():
    app=load("res://night.tscn").instantiate()
    root.add_child(app)
    app.set_process(false)
    app.film=true
    origin=app.view_size()*.5
    at(2.19,"press")
    at(2.56,"up")
    at(6.09,"pet")
    for i in 18:
        at(6.31+.674*float(i)/17.,"motion",i)
    at(9.51,"up")
    var onset=18.612
    for i in 11:
        var hit=onset+[.0,.694,1.39,2.768,3.468,4.16,5.556,6.244,6.964,7.622,8.322][i]
        at(hit-.419,"gather",i)
        at(hit-.073,"target",i)
        at(hit,"up")
    at(30.67,"breathe")
    at(32.36,"exhale")
    at(46.97,"gift")
    at(47.33,"up")
    at(54.57,"press")
    at(54.95,"up")
    at(59.29,"press")
    at(59.71,"up")
    for j in 5:
        var cast=60.92+[23.87,27.82,32.21,36.269,40.735][j]
        at(cast-.73,"reach",j)
        at(cast-.133,"wish",j)
        at(cast,"up")
    at(114.486,"liftfriend")
    for j in 26:at(115.103+.797*j/25.,"bring",j)
    at(116.04,"up")
    # Time is advanced one frame at a time. Music and SFX are mixed by Godot.
    await process_frame
    while not done:
        while event_index<steps.size() and steps[event_index][0]<=frame:
            do_event(steps[event_index])
            event_index+=1
        app.music.frame_clock=frame*step
        app.update_story(step)
        if last_phase!=app.phase:
            print("MOVIE ",frame," ",snappedf(frame*step,.001)," ",app.phase," notes ",app.stage.hit_t.size()," snow ",app.carried)
            last_phase=app.phase
            if last_phase=="end":end_at=frame*step+4.7
        if quick and frame*step>=10.6:done=true
        elif frame*step>end_at:done=true
        elif frame*step>=129.3:
            check(false,"timeout / "+app.phase)
            done=true
        frame+=1
        await process_frame
    if quick:check(app.phase in ["run","release"],"lift and release")
    else:
        check(app.phase=="end","complete")
        check(app.stage.hit_t.size()==11,"eleven notes")
        check(app.carried==5,"five deliveries")
        check(app.answered,"snowman received")
    print("MOVIE ",("FAILED" if failure else "PASS")," ",frame," frames of actual gameplay")
    app.queue_free()
    await process_frame
    await process_frame
    await create_timer(.226).timeout
    quit(1 if failure else 0)
func check(value:bool,label:String):
    if not value:
        failure=true
        print("MOVIE FAIL ",frame," ",label," current ",app.phase)
func motion(at_pos:Vector2):
    var ev=InputEventMouseMotion.new()
    ev.position=at_pos
    app._input(ev)
func hold(pt:Vector2):
    app.pointer(pt,true)
    down=true
func do_event(row):
    var i=row[2]
    match row[1]:
        "press":hold(origin)
        "up":
            check(down,"release without press")
            app.pointer(app.mouse_at,false)
            down=false
        "pet":
            check(app.phase=="pet","pet")
            hold(app.camera.unproject_position(app.START))
        "motion":motion(app.mouse_from-Vector2(2,118)*smoothstep(.0,17.,float(i)))
        "gather":
            check(app.phase=="tree","gather")
            hold(app.view_size()*Vector2(.569,.927))
        "target":motion(app.camera.unproject_position(app.stage.aimpoint(i)))
        "breathe":
            check(app.phase=="blow","blow")
            app.wind_key=true
        "exhale":app.wind_key=false
        "gift":
            check(app.phase=="gift","gift")
            hold(app.camera.unproject_position(app.BOX))
        "liftfriend":
            check(app.available(),"ready for child")
            hold(app.camera.unproject_position(app.stage.source_center()))
        "bring":
            var goal=app.camera.unproject_position(app.stage.target_center())
            motion(app.mouse_from.lerp(goal,smoothstep(.0,25.,float(i))))
        "reach":
            check(app.giving(),"over city")
            hold(app.view_size()*Vector2(.41 if i%2==0 else .58,.81))
        "wish":motion(app.view_size()*Vector2(.141 if i%2==0 else .828,.441))
