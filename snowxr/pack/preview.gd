extends SceneTree
var stage
var camera:=Camera3D.new()
var panels
var frame=0
func _initialize():
    call_deferred("preview")
func preview():
    stage=load("res://script/stage.gd").new()
    root.add_child(stage)
    root.add_child(camera)
    panels=load("res://script/panels.gd").new()
    camera.add_child(panels)
    camera.current=true
    camera.fov=61.
    camera.position=Vector3(0.,1.55,0.)
    camera.far=131.
    camera.near=.042
    root.msaa_3d=Viewport.MSAA_2X
    await process_frame
    var dir=ProjectSettings.globalize_path("res://../runtime/")
    var data=[
        ["cover",1.2,-.1,"begin"],
        ["pet",3.38,-.391,"hold"],
        ["hug",1.31,-.125,"free"],
        ["run",3.03,-.164,"follow"],
        ["tree",1.,.203,"hint",0],
        ["tree",3.,.203,"",4],
        ["blow",1.4,.203,"blow",11],
        ["fall",3.139,.203,"",11],
        ["glow",5.3,.203,"",11],
        ["gift",.881,-.222,"gift",11],
        ["letter",2.9,-.025,"letter_hint",11],
        ["gloves",3.45,-.092,"board",11],
        ["ride",3.0,-.121,"",11],
        ["ride",18.32,-.344,"",11],
        ["ride",26.05,-.083,"cast",11],
        ["ride",33.9,-.087,"",11],
        ["snow",4.63,-.09,"reply",11],
        ["end",2.,-.09,"reclick",11]]
    for row in data:
        if row.size()>4:
            while stage.hit_t.size()<row[4]:stage.land_hit(stage.aimpoint(stage.hit_t.size()),-1.)
        var phase=row[0]
        var t=row[1]
        var a=int(frame)
        var k=phase in ["ride","snow","end"]
        var red=phase in ["gloves","ride","snow","end"]
        var fall=smoothstep(.15,4.92,t) if phase=="fall" else (1. if a>=8 and not k else 0.)
        var lit=smoothstep(.0,5.93,t) if phase=="glow" else (1. if a>8 and not k else 0.)
        var ride=t if phase=="ride" else (48. if k else 0.)
        var cover=smoothstep(25.,46.,ride)
        camera.rotation.x=row[2]
        var picked=camera.transform*Vector3(-.034,-.169,-.664)
        stage.step(phase,t,t,fall,lit,0.,1. if phase=="hug" else 0.,false,picked,.878,ride,cover,[0.,0.])
        for j in 2:
            var s=-1 if j==0 else 1
            var q=Basis.from_euler(Vector3(.65,-s*.41,.46*s+(PI if red else 0.)))
            var h=Transform3D(q,Vector3(.175*s,-.198,-.402))
            stage.hand(j,camera.global_transform*h,.04,a>=2,0.,false,false,t)
        for i in 3:
            panels.update(phase,row[3],"",t,.21,.789 if phase=="end" else 0.,false)
            await process_frame
        await RenderingServer.frame_post_draw
        var img=root.get_texture().get_image()
        img.save_jpg(dir+"scene_%02d.jpg"%frame,.94)
        print("Proof ",a," ",phase," ",img.get_size())
        frame+=1
    quit()
