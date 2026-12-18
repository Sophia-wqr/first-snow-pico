extends SceneTree
# Render the actual game glove and shader. The Y normal and the side of thumb
# can be read independently of colour. Checks rotation, handedness and scale.
var app
var dst
var seq=0
var ok=true
func _initialize():call_deferred("start")
func check(assertion,label):
    if not assertion:
        print("FAIL ",label)
        ok=false
func take(name:String):
    await process_frame
    await RenderingServer.frame_post_draw
    var frame=root.get_texture().get_image()
    frame.save_jpg(dst+"gloves_%02d.jpg"%seq,.959)
    print("GLOVE ",seq," ",name)
    seq+=1
func view_pose(kind,red,pitch,roll,curl,pinch=0.,cup=0.,ball=false,reach=.341):
    for j in 2:
        var s=-1. if j==0 else 1.
        var turn=Basis.from_euler(Vector3(pitch,.026*s,-s*roll))
        var pose=app.camera.global_transform*Transform3D(turn,Vector3(s*.105,-.031,-reach))
        app.stage.hand(j,pose,curl,true,1.,ball,false,0.,null,pinch,cup)
        app.stage.hand_mats[j].set_shader_parameter("scarlet",red)
        var tr=app.stage.mitts[j].global_transform
        var eye=app.camera.global_position-pose.origin
        var dorsal=tr.basis.y
        var radial=tr.basis.x
        check(signf(tr.basis.determinant())==-s,"width mirrored once "+str(j))
        if roll<.58:
            check(radial.dot(app.camera.global_basis.x)*s<-.68,"dorsal thumb near center")
            check(dorsal.dot(eye)>0.,"visible dorsum")
        if roll>2.49:
            check(radial.dot(app.camera.global_basis.x)*s>.59,"palmar thumb outside")
            check(dorsal.dot(eye)<0.,"visible palm")
        if ball:
            var w=tr.affine_inverse()*app.stage.globes[j].global_position
            check(w.y<-.05 and w.z<-.016,"snow rests against palm")
            app.stage.palms[j].hide()
    await take(kind)
func start():
    app=load("res://night.tscn").instantiate()
    root.add_child(app)
    app.set_process(false)
    app.film=true
    AudioServer.set_bus_mute(0,true)
    dst=ProjectSettings.globalize_path("res://../runtime/")
    await process_frame
    app.state("pet")
    app.update_story(.2)
    app.stage.deer.hide()
    app.stage.shadow.hide()
    if app.ui.has_method("hide"):app.ui.hide()
    app.camera.rotation.x=-.69
    await view_pose("back",1.,1.317,.061,.0)
    await view_pose("palm",1.,1.317,3.081,.0)
    await view_pose("opposed pinch",0.,1.077,1.697,.14,1.)
    await view_pose("palm of fist",1.,1.268,2.752,1.)
    await view_pose("knuckles",1.,1.082,.373,1.)
    await view_pose("oblique open",0.,1.114,2.481,.061)
    await view_pose("snowball",0.,.691,2.478,.111,0.,1.,true,.394)
    await view_pose("profile",1.,.391,1.341,.132)
    await view_pose("pinch from above",0.,1.107,2.193,.146,1.)
    await view_pose("cup",1.,1.203,2.49,.365,0.,1.)
    await view_pose("dorsal cream",0.,1.362,.144,.041)
    await view_pose("palm cream",0.,1.362,2.996,.041)
    print("PASS independent glove poses" if ok else "FAIL glove")
    app.queue_free()
    await process_frame
    await process_frame
    await create_timer(.19).timeout
    quit(0 if ok else 1)

