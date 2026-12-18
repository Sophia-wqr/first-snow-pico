extends SceneTree
# Check every transition from the ground to the palms and back.
var app
var dt=1./72.
var frame=0
var failed=false
var dst=""
func _initialize():call_deferred("test")
func require(condition,reason):
    if not condition and not failed:
        print("FAIL ",reason," ",app.phase," ",app.age)
        failed=true
func advance(n):
    for j in n:
        app.update_story(dt)
        if app.phase=="release":
            if app.up>.03:require(not app.stage.feet[0].visible,"untucked in flight")
            if app.stage.toe.visible:
                var pos=app.stage.rig[12].transform*Vector3(0.,.81,.415)
                require(pos.y>.785 and pos.y<1.095,"folded legs detached")
            if app.age<.64:
                require(app.stage.toe.visible,"early switch")
func shot():
    if DisplayServer.get_name()=="headless":return
    await process_frame
    await RenderingServer.frame_post_draw
    root.get_texture().get_image().save_jpg(dst+"fawn_%02d.jpg"%frame,.95)
    frame+=1
func test():
    app=load("res://night.tscn").instantiate()
    root.add_child(app)
    app.set_process(false)
    app.live=true
    app.film=true
    app.hands.tracking_kind="pad"
    app.camera.fov=79.
    app.camera.rotation=Vector3.ZERO
    app.state("pet")
    AudioServer.set_bus_mute(0,true)
    dst=ProjectSettings.globalize_path("res://../runtime/")
    var e={"kind":"pad","dir":(app.START-app.camera.global_position).normalized(),"pose":Transform3D(Basis.IDENTITY,Vector3(0.,1.52,-.02)),"origin":app.camera.global_position,"pinch":1.,"curl":1.,"tip":null,"down":true,"velocity":Vector3.ZERO}
    app.hands.state[1]=e
    await process_frame
    advance(168)
    app.begin(1,e)
    for span in [53,28,16,12,22]:
        app.move_hand(1,e)
        for i in span:
            app.move_hand(1,e)
            advance(1)
        await shot()
    app.finish(1,e)
    e.curl=0.
    e.down=false
    advance(78)
    require(app.phase=="hug","early drop")
    await shot()
    while app.phase=="hug" and app.age<4.:advance(1)
    require(app.phase=="release","release")
    for span in [2,6,6,8,8,11,12,10,6,7,7,6,6,8]:
        advance(span)
        await shot()
    require(app.phase=="run","follow")
    print("FAIL transition" if failed else "PASS 72 Hz lift, handoff, landing, first step")
    app.queue_free()
    await process_frame
    await process_frame
    await create_timer(.19).timeout
    quit(1 if failed else 0)

