extends SceneTree
# Production scene and input, sped-up game clock, real rendered frames.
var app
var seq=0
var step=1./60.
var dst
func _initialize():call_deferred("start")
func start():
    app=load("res://night.tscn").instantiate()
    root.add_child(app)
    app.set_process(false)
    app.film=true
    app.ui.visible=false
    AudioServer.set_bus_mute(0,true)
    dst=ProjectSettings.globalize_path("res://../runtime/")
    await process_frame
    travel(1.8)
    await sample("cover")
    click_center()
    travel(3.8)
    await sample("pet")
    var animal=app.camera.unproject_position(app.START)
    app.pointer(animal,true)
    travel(.121)
    app.pointer(animal,false)
    require(app.phase=="pet","An early release must cancel")
    app.pointer(animal,true)
    drag_to(animal-Vector2(0,43))
    travel(.405)
    require(app.phase=="lift","Partial lift")
    drag_to(animal-Vector2(0,125))
    travel(1.16)
    await sample("hug")
    app.pointer(animal-Vector2(0,125),false)
    travel(4.557)
    await sample("run")
    travel(3.39)
    await sample("tree",0)
    var miss=app.view_size()*Vector2(.02,.99)
    click(miss)
    travel(1.1)
    require(app.stage.hit_t.size()==0,"miss counted")
    for i in 11:
        var p=app.stage.aimpoint(i)
        var pos=app.camera.unproject_position(p)
        app.pointer(app.view_size()*Vector2(.5,.937),true)
        travel(.235)
        if i==0:await sample("tree",0)
        drag_to(pos)
        app.pointer(pos,false)
        travel(1.035)
        require(app.stage.hit_t.size()==i+1,"hit "+str(i))
        if i in [0,4,8]:await sample("tree",i+1)
    travel(1.518)
    await sample("blow",11)
    app.wind_key=true
    travel(3.749)
    await sample("fall",11)
    travel(8.486)
    await sample("glow",11)
    travel(2.103)
    await sample("gift",11)
    click(app.camera.unproject_position(app.BOX))
    travel(3.135)
    await sample("letter",11)
    click_center()
    travel(3.58)
    await sample("gloves",11)
    click_center()
    travel(1.92)
    await sample("ride",11)
    travel(5.763)
    await sample("ride",11)
    click_center()
    require(app.carried==0,"early scatter")
    travel(11.502)
    await sample("ride",11)
    travel(3.92)
    await sample("ride",11)
    travel(4.724)
    await sample("ride",11)
    for j in 2:
        var x=app.view_size()*Vector2(.221+j*.583,.469)
        app.pointer(x,true)
        travel(.391)
        app.pointer(x,false)
        travel(.818)
        await sample("ride",11)
        travel(6.339)
    travel(8.157)
    await sample("wish",11)
    require(app.carried==2,"must wait for third snowfall")
    click_center()
    travel(4.945)
    await sample("snow",11)
    travel(8.237)
    await sample("end",11)
    click_center()
    travel(1.31)
    require(app.phase=="cover" and app.carried==0 and app.stage.hit_t.is_empty(),"reset")
    await sample("cover",0)
    print("PASS production gameplay, miss, cancellation, follow, 11 notes, tree, letter, acceleration, snow, end, replay")
    quit()
func click_center():click(app.view_size()*.5)
func click(q):
    app.pointer(q,true)
    travel(.161)
    app.pointer(q,false)
func drag_to(q):
    var ev=InputEventMouseMotion.new()
    ev.position=q
    app._input(ev)
func travel(sec):
    for i in roundi(sec/step):app.update_story(step)
func require(ok,expected):
    if not ok:
        print("FAIL ",expected," / ",app.phase," at ",app.age," ",app.clock)
        quit(2)
        assert(ok,expected)
func sample(which,n=-1):
    print("CHECK ",seq," ",app.phase," age=",snappedf(app.age,.01)," sec=",snappedf(app.ride,.01)," count=",app.stage.hit_t.size()," snow=",app.carried)
    require(which==app.phase and (n<0 or n==app.stage.hit_t.size()),"phase "+which)
    for i in 3:await process_frame
    if DisplayServer.get_name()!="headless":
        await RenderingServer.frame_post_draw
        var img=root.get_texture().get_image()
        img.save_jpg(dst+"art_%02d.jpg"%seq,.968)
    seq+=1

