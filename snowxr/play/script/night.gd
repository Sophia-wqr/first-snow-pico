extends Node3D
# 白色平安夜 · 初雪之城
# One score, eleven notes. No counters or timed failure.
const Stage=preload("res://script/stage.gd")
const Panels=preload("res://script/panels.gd")
const Inputs=preload("res://script/tracking.gd")
const Breath=preload("res://script/breath.gd")
const Music=preload("res://script/sound.gd")
const SONG=[0,0,0,0,0,0,0,3,-4,-2,0]
const START=Vector3(.04,.36,-2.14)
const BOX=Vector3(.0,.58,-2.64)
const HUG=["pet","lift","hug"]
const RIDE=["ride","wish","snow","end"]
var origin=XROrigin3D.new()
var camera=XRCamera3D.new()
var stage=Stage.new()
var ui=Panels.new()
var music=Music.new()
var hands=Inputs.new()
var mic=Breath.new()
var xr
var live=false
var bright=true
var focused=false
var calm=false
var clock=0.
var age=0.
var phase="cover"
var grip=[null,null]
var using=-1
var up=0.
var high=0.
var carry_bias=Vector3.ZERO
var rest=0.
var last_drop=-9.
var last_pet=-9.
var last_call=-8.
var calls=0
var beat=0
var aim_tex=[]
var clap=0.
var carried=0
var cast_time=-8.
var tossed=[-8.,-8.]
var contact=[.0,.0]
var last_cast=-12.
var last_hit=-15.
var wind=0.
var light=0.
var snow=0.
var wish=0.
var shake=0.
var flake=0.
var ride=0.
var rode=false
var peek=0.
var falling=0.
var flash=0.
var film=false
var flying=[]
var tip=""
var until=-10.
var desktop_drag=false
var moving=false
var mouse_from=Vector2.ZERO
var mouse_at=Vector2.ZERO
var yaw=0.
var pitch=-.1
var headroom=0.
var got_hmd=false
var wind_key=false
var triggered=-1.
var nodding=-1.
var previous=0.
var hint_clock=0.
var focus_meter=0.
var latch=false
var current_button=""
var pad_virtual=[false,false]
var ghosts=[0.,0.]
var controls=[]
var start_time=0.
var last_mark=-3.
var running=true
var rejected=false
var tablet
var source="desk"
func _ready():
    xr=XRServer.find_interface("OpenXR")
    live=xr!=null and xr.is_initialized()
    add_child(origin)
    origin.add_child(camera)
    camera.current=true
    camera.fov=61.
    camera.far=138.
    camera.near=.04
    get_viewport().use_xr=live
    if live:
        DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
        if xr.has_signal("session_focussed"):xr.connect("session_focussed",_active)
        if xr.has_signal("session_visible"):xr.connect("session_visible",_visible)
        print("SnowXR OpenXR initialised ",xr.get_render_target_size()," hand tracking supported ",xr.is_hand_tracking_supported())
    else:
        camera.position.y=1.55
        if OS.get_name()=="Android":print("SnowXR fallback display, no immersive session")
    add_child(stage)
    camera.add_child(ui)
    add_child(music)
    music.listener=camera
    add_child(hands)
    hands.start(self,origin,camera,live)
    add_child(mic)
    if live:configure_buttons()
    mouse_at=get_viewport().get_visible_rect().size*.5
    reset()
    focused=not live
    print("SnowXR ready V1.3.1 live=",live," scene=",phase)
func _active():
    focused=true
    music.focus(true)
    print("SnowXR active, input trackers ",XRServer.get_trackers(XRServer.TRACKER_ANY).keys())
func _visible():
    focused=false
    if is_instance_valid(hands):hands.reset()
    if is_instance_valid(music):music.focus(false)
    mic.pause()
func _notification(what):
    if what==NOTIFICATION_WM_GO_BACK_REQUEST:
        if phase=="cover":get_tree().quit()
        else:reset()
    if not is_node_ready():return
    if what==NOTIFICATION_APPLICATION_PAUSED:
        bright=false
        hands.reset()
        mic.pause()
        music.focus(false)
    if what==NOTIFICATION_APPLICATION_RESUMED:
        bright=true
        if live:hands.hardware_permission=hands.HAND_PERMISSION in OS.get_granted_permissions()
        music.focus(not live or focused)
func _exit_tree():
    if is_instance_valid(mic):mic.stop()
func reset():
    phase="cover"
    clock=0.
    age=0.
    keeper=-1
    handover=-1.
    answered=false
    knitted=false
    gift_latched=false
    picked_at=-1.
    calls=0
    last_call=-8.
    last_pet=-8.
    using=-1
    triggered=-1.
    nodding=-1.
    last_drop=-10.
    cast_time=-8.
    last_cast=-8.
    last_hit=-11.
    hint_clock=0.
    start_time=0.
    beat=0
    up=0.
    high=0.
    carry_bias=Vector3.ZERO
    wind=0.
    shake=0.
    light=0.
    falling=0.
    snow=0.
    wish=0.
    flash=0.
    carried=0
    ride=0.
    rode=false
    previous=0.
    wind_key=false
    moving=false
    desktop_drag=false
    tip=""
    until=-5.
    headroom=0.
    yaw=0.
    pitch=-.1
    grip=[null,null]
    tossed=[-8.,-8.]
    contact=[.0,.0]
    flying.clear()
    stage.reset()
    hands.reset()
    mic.stop()
    last_mark=-4.
    music.begin()
    music.backdrop=.21
    if live:
        for row in controls:row[0].visible=true
func state(next):
    if phase==next:return
    var old=phase
    phase=next
    age=0.
    until=-1.
    print("SnowXR phase=",phase," at=",snappedf(clock,.01)," hit=",stage.hit_t.size()," gifts=",carried)
    match next:
        "pet":
            if old=="cover":
                last_call=clock-5.1
                music.backdrop=.52
                for button in controls:button[0].hide()
            last_pet=clock+.31
            up=0.
            high=0.
            pitch=-.393
        "lift":
            up=0.
            high=0.
            hands.vibrate(using,.15,.019)
        "hug":
            last_pet=clock+.17
            rest=up
            last_drop=-9.
            music.sound("sniff",.84,camera.global_transform*Vector3(0.,-.13,-.633))
            hands.vibrate(using,.219,.026)
        "release":
            using=-1
            nodding=-1.
        "run":
            music.score("fawn",.81)
            music.sound("call2",.34,START,1.08)
        "blow":
            last_pet=clock
            wind=.0
        "fall":
            mic.stop()
            music.score("fall")
            music.backdrop=.071
            wind_key=false
        "glow":
            music.score("light")
            music.backdrop=.568
        "letter":
            music.sound("paper",.935,BOX)
            stage.burst(BOX,clock,1.37,1.16,true)
        "gloves":music.sound("bell",.47)
        "board":music.backdrop=.0
        "ride":
            yaw=0.
            headroom=0.
            pitch=-.105
            music.score("ride",.81)
            music.sound("brake",.84)
            music.air=.052
            previous=0.
        "wish":
            music.air=.0
            music.backdrop=.515
            if carried>=3:state("snow")
        "snow":
            music.sound("release",.728)
            for j in 2:cancel(j)
            music.score("end")
            music.backdrop=.56
        "end":music.backdrop=.214

func configure_buttons():
    for i in 2:
        var node=stage.add_part(stage.woods,Node3D.new(),Vector3(-1.036+i*2.063,.656,-2.92))
        var tex=stage.shader("panel",{"image":ui.texture("enablehand" if i==0 else "mood")})
        var board=stage.part(node,stage.quad,tex,Vector3(.0,-.193,.0))
        board.scale=Vector3(.909,.147,1.)
        if i==0:
            var hand=stage.part(node,"glove_1",stage.pigment(3),Vector3(.0,.042,.0),Vector3.ONE*1.44)
            hand.rotation=Vector3(1.479,.0,-.16)
        else:
            var flake_mesh=stage.part(node,"star",stage.sand,Vector3.ZERO,Vector3.ONE*.159)
            flake_mesh.rotation.z=-.13
        var gl=stage.halo(node,Vector3.ZERO,.665,Vector3(1.,.701,.264),.31)
        node.look_at(Vector3(.0,1.55,0.),Vector3.UP,true)
        controls.append([node,gl,tex])
func menu(dt):
    if not live or phase!="cover":return
    var gaze=-camera.global_basis.z
    var hit=""
    if OS.get_name()=="Android":controls[0][0].visible=not hands.hardware_permission
    for i in 2:
        var row=controls[i]
        if not row[0].visible:continue
        var ray=(row[0].global_position-camera.global_position).normalized()
        var inside=gaze.dot(ray)>.988
        if inside:hit="hand" if i==0 else "calm"
        row[1].material_override.set_shader_parameter("strength",.411+focus_meter*.82 if inside else .25)
        row[1].scale=Vector3.ONE*(.55+focus_meter*.47 if inside else .39)
    if hit!=current_button:
        focus_meter=0.
        latch=false
        current_button=hit
    if hit!="" and not latch:
        focus_meter=clampf(focus_meter+dt*.773,0.,1.)
        if focus_meter>=1.:
            latch=true
            if hit=="hand":hands.ask()
            elif hit=="calm":toggle_mode()
func toggle_mode():
    if phase in RIDE:return
    calm=not calm
    music.sound("bell",.24)
    say("steady" if calm else "fast",1.36)
func say(key:String,span:=1.61):
    tip=key
    until=clock+span
var keeper=-1
var handover=-1.
var picked_at=-1.
var answered=false
var knitted=false
var gift_from=Vector3.ZERO
var gift_dir=Vector3.FORWARD
var gift_latched=false
func available():
    return phase=="snow" and age>=4.03 and handover<.0
func pick_up(i,e):
    if not available() or keeper!=-1:return
    var spot=stage.source_center()
    var near=e.tip!=null and e.tip.distance_to(spot)<.57
    var gaze=live and aim(camera.global_position,-camera.global_basis.z,spot,.719)
    if e.kind=="hand" and (e.tip==null or e.pinch<.61):return
    if e.kind!="nod" and not near and not gaze and not aim(e.origin,e.dir,spot,.348 if e.kind=="desk" else .534):return
    keeper=i
    picked_at=clock
    gift_latched=e.kind=="nod"
    stage.pickup_pose=stage.mini.global_transform
    gift_from=e.tip if e.tip!=null else e.pose.origin
    gift_dir=e.dir
    music.sound("scoop",.412,spot,1.32)
    hands.vibrate(i,.134,.029)
    print("SnowXR snowman picked ",i," ",e.kind)
func abort_gift():
    if keeper<0:return
    stage.return_pose=stage.mini.global_transform
    stage.return_stamp=clock
    keeper=-1
    gift_latched=false
    print("SnowXR snowman put back")
func drop_gift(i,e):
    if not available() or keeper!=i:return
    var dest=stage.target_center()
    var palm=e.tip if e.tip!=null else e.pose.origin
    var held_time=clock-picked_at
    var aimed=aim(e.origin,e.dir,dest,1.33)
    var towards=(palm-gift_from).dot((dest-gift_from).normalized())>.042
    var sweep=(e.dir-gift_dir).dot((dest-stage.source_center()).normalized())>.077
    # Aim assist also supports a seated player with limited range of motion.
    var delivered=aimed or towards or sweep or held_time>.856 or e.kind=="nod"
    if not delivered or (held_time<.113 and not aimed and e.kind!="nod"):
        abort_gift()
        return
    keeper=-1
    gift_latched=false
    stage.launch_pose=stage.mini.global_transform
    handover=.0
    music.sound("powder",.381,stage.launch_pose.origin,1.213)
    hands.vibrate(i,.195,.032)
    print("SnowXR snowman sent ",i," ",e.kind)
func mini_frame():
    if phase not in ["snow","end"]:return
    var point=stage.source_center()
    if keeper>=0:
        var sample=hands.state[keeper] if live and not gift_latched else null
        if sample!=null and sample.kind=="hand" and sample.tip!=null:
            point=sample.tip
        else:
            point=stage.mitts[keeper].global_transform*Vector3(.0375,-.054,-.0465)
        if point.distance_to(camera.global_position)<.207:
            point=camera.global_position-(camera.global_basis.z*.241)+Vector3(.084,-.025,.0)
    stage.guide_gift(clock,age if phase=="snow" else 22.,handover,keeper>=0,clock-picked_at,point)
func gift_gesture(j:int):
    var x=.0
    var y=.0
    var sample=hands.state[j] if live else null
    if gift_latched:
        x=.41
        y=.34
    elif sample!=null:
        x=clampf((gift_dir.x-sample.dir.x)*1.91,-.16,1.)
        y=clampf((sample.dir.y-gift_dir.y)*2.1,-.16,1.)
    elif not live:
        x=clampf((mouse_from.x-mouse_at.x)/(.31*view_size().x),-.16,1.)
        y=clampf((mouse_from.y-mouse_at.y)/(.173*view_size().y),-.16,1.)
    var s=1. if j==1 else -1.
    var shift=Vector3(.128-.276*x+.094*s,-.092+.111*y,-.541-.095*maxf(x,.0))
    var turn=Basis.from_euler(Vector3(.387,s*.217,-s*1.503))
    return Transform3D(turn,shift)
func occupied():
    return grip[0]!=null or grip[1]!=null
func giving():
    return (phase=="ride" and ride>=21.45) or phase=="wish"
func aim(pos,dir,center,threshold):
    var r=center-pos
    return r.dot(dir)>.0 and r.cross(dir.normalized()).length()<threshold
func height(e):
    return e.tip.y if e.tip!=null else e.pose.origin.y
func begin(i,e):
    if grip[i]!=null:return
    if phase in HUG and using!=-1:return
    source=e.kind
    var h={"born":clock,"start":e.pose.origin,"initial":height(e),"aim_start":e.dir.y,"phase":phase,"near":e.pose.origin.y<.631 or (e.kind=="desk" and e.dir.y<-.41),"paired":false,"gather":false,"lift":false,"blocked":false}
    grip[i]=h
    match phase:
        "pet":
            if e.kind=="hand" and (e.tip==null or e.pinch<.63):
                grip[i]=null
                return
            if aim(e.origin,e.dir,START,.907) or e.pose.origin.distance_to(START)<.819 or (live and aim(camera.global_position,-camera.global_basis.z,START,1.5)) or age>6.4 or e.kind=="nod":
                h.lift=true
                using=i
                state("lift")
            else:
                grip[i]=null
                say("hold" if live else "click")
        "tree":
            music.sound("scoop",.726 if h.near else .381,Vector3.INF,.968+randf()*.076)
            hands.vibrate(i,.13,.024)
            if h.near:
                var p=Vector3(e.pose.origin.x,.035,e.pose.origin.z)
                if not live:p=Vector3(e.dir.x*1.44,.034,-1.48)
                stage.stamp(p,clock)
                stage.burst(p,clock,.973,.637,false)
        "snow":
            if gift_latched:abort_gift()
            pick_up(i,e)
            if keeper!=i:grip[i]=null
        "blow":pass
        _:
            if giving():
                h.gather=true
                music.sound("scoop",.5,Vector3.INF,.897)
                hands.vibrate(i,.14,.019)
func move_hand(i,e):
    if grip[i]==null or phase!="lift" or using!=i:return
    var h=grip[i]
    var delta=height(e)-h.initial
    var amount=delta/.09
    if e.kind=="desk":
        amount=maxf((mouse_from.y-mouse_at.y)/minf(96.,view_size().y*.13),smoothstep(.25,1.043,age))
    elif e.kind=="pad":
        # Eye-hand emulation and laser pointers can rotate without translating their origin.
        var rise=(e.dir.y-h.aim_start)/.217
        if age>.126:amount=maxf(amount,rise)
        amount=maxf(amount,smoothstep(.91,1.518,age))
    elif e.kind=="nod":amount=smoothstep(.0,.842,age)
    high=maxf(high,clampf(amount,.0,1.))
    if amount>.994:state("hug")
func cancel(i):
    if keeper==i:abort_gift()
    var h=grip[i]
    grip[i]=null
    if h!=null and h.lift and using==i:
        using=-1
        if phase=="lift":
            state("pet")
            say("up")
        elif phase=="hug":last_drop=clock
func finish(i,e):
    if grip[i]==null:return
    var h=grip[i]
    if h.lift:move_hand(i,e)
    if keeper==i and h.phase=="snow" and phase=="snow":
        drop_gift(i,e)
        grip[i]=null
        return
    cancel(i)
    if h.lift:return
    if h.gather and giving():
        scatter(i,e,h)
        return
    if h.phase!=phase or h.blocked:return
    match phase:
        "cover":
            if current_button=="hand":
                if not latch:hands.ask()
            elif current_button=="calm":
                if not latch:toggle_mode()
            else:state("pet")
        "tree":
            if h.paired and grip[1-i]!=null:cancel(1-i)
            shoot(i,e,h)
        "blow":
            if e.kind=="nod":
                triggered=clock+.94
            elif live and age>.61 and clock-h.born<.47 and not mic.active:
                mic.request()
        "gift":
            if age>.36 and (aim(e.origin,e.dir,BOX,1.23) or age>4.8 or e.kind=="nod" or live and aim(camera.global_position,-camera.global_basis.z,BOX,1.562)):state("letter")
        "letter":
            if age>1.23:state("gloves")
        "gloves":
            if age>2.746:state("board")
        "end":
            if age>.91:reset()
func prop_origin(i,e):
    if stage.globes[i].visible:return stage.globes[i].position
    if stage.mitts[i].visible:
        var pos=stage.mitts[i].global_transform*Vector3(0,-.059,-.031)
        if pos.distance_to(camera.global_position)>.21:return pos
    return e.pose.origin
func shoot(i,e,h):
    var o=e.origin
    var d=e.dir.normalized()
    var p=prop_origin(i,e)
    tossed[i]=clock
    if h.paired:
        # A two-hand release opens sideways. Follow the last shared sphere,
        # otherwise the releasing hand would launch it away from the tree.
        if stage.globes[1].visible:p=stage.globes[1].position
        tossed[1-i]=clock
        o=camera.global_position
        d=-camera.global_basis.z
    elif e.kind=="hand":
        if e.velocity.length()>.57 and e.velocity.normalized().dot(-camera.global_basis.z)>.32:
            d=d.lerp(e.velocity.normalized(),.469).normalized()
        o=e.pose.origin
    var target=stage.target(o,d)
    if e.kind=="nod":target=stage.aimpoint(stage.hit_t.size())
    # Keep an off-axis throw. Allow head-aligned release if a 3DoF pointer returns to rest.
    if e.kind in ["hand","pad"]:
        var aim_at=stage.aimpoint(stage.hit_t.size())
        var toward=(aim_at-camera.global_position).normalized()
        var face=-camera.global_basis.z
        var gaze_ok=face.dot(toward)>.989
        var forward=d.z<-.39 and absf(d.x)<.563
        if gaze_ok and (d.dot(toward)>.925 or e.kind=="pad" and pad_virtual[i]):target=aim_at
        elif target==null and forward:target=stage.target(camera.global_position,face)
        if target==null and e.kind=="pad" and pad_virtual[i] and face.z<-.8:
            target=stage.target(camera.global_position,face)
    if live:print("SnowXR throw ",e.kind," hit=",target!=null," remote=",pad_virtual[i]," note=",stage.hit_t.size()+1)
    var hit=target!=null
    if not hit:
        var k=clampf(-o.y/d.y,.69,15.) if d.y<-.03 else 13.
        target=o+d*k
        target.y=maxf(target.y,.031)
    if p.distance_to(camera.global_position)<.175 or (e.kind in ["desk","nod"] and not stage.globes[i].visible):p=camera.global_transform*Vector3(.126,-.154,-.398)
    var stone=null
    for ball in stage.balls:
        if not ball.visible:
            stone=ball
            break
    if stone==null:return
    stone.show()
    stone.position=p
    stone.scale=Vector3.ONE*(.059 if h.paired else .045)
    flying.append({"origin":p,"target":target,"stone":stone,"at":clock,"hit":hit,"time":clampf(p.distance_to(target)/11.8,.26,.82),"side":i})
    music.sound("throw",.447,Vector3.INF,.988+.076*randf())
func shots():
    for i in range(flying.size()-1,-1,-1):
        var f=flying[i]
        var u=clampf((clock-f.at)/f.time,.0,1.)
        var p=f.target
        f.stone.position=f.origin.lerp(p,u)
        f.stone.scale=Vector3.ONE*lerpf(.045,.077,smoothstep(.0,.38,u))
        f.stone.position.y+=4.*u*(1.-u)*(.118+.84*f.time*f.time)
        if u<1.:continue
        f.stone.hide()
        flying.remove_at(i)
        stage.burst(p,clock,1.41,.891,false)
        music.sound("hit",.286 if f.hit else .648,p)
        if f.hit and phase=="tree" and clock-last_hit>.26:
            var j=stage.hit_t.size()
            if tip=="miss":until=-1.
            stage.land_hit(p,clock)
            if live:print("SnowXR note=",stage.hit_t.size())
            last_hit=clock
            music.sound("note",.896,p,pow(2.,SONG[j]/12.))
            hands.vibrate(f.side,.19,.026)
            stage.burst(p,clock,.79,.961,true)
            if stage.hit_t.size()==11:state("blow")
        elif p.y<.174:
            stage.stamp(p,clock)
            if phase=="tree" and stage.hit_t.is_empty():say("miss",1.88)
func scatter(i,e,h):
    var d=e.dir
    var p=prop_origin(i,e)
    var speed=e.velocity.length()
    if e.kind=="desk":
        var dx=(mouse_at.x-mouse_from.x)/view_size().x
        if absf(dx)>.08:d.x+=dx*1.48
    elif speed>.416:d=d.lerp(e.velocity.normalized(),.64)
    if d.dot(-camera.global_basis.z)<-.24:d=-camera.global_basis.z
    d=d.normalized()
    var s=signf(d.x) if absf(d.x)>.128 else (-1. if (i==0 if e.kind=="hand" else carried%2==0) else 1.)
    var power=clampf(.52+(clock-h.born)*.61+speed*.084+(.2 if h.paired else 0.),.0,1.)
    if clock-last_cast<.093 and not h.paired:return
    stage.scatter(p,d,s,power,ride,calm,clock)
    if clock-last_cast>.378:
        carried+=1
        last_cast=clock
    cast_time=clock
    wish=maxf(wish,minf(.934,.114+.124*carried))
    music.sound("powder",.96,Vector3.INF,.96+.118*randf())
    hands.vibrate(i,.196,.043)
    print("SnowXR delivery ",carried," bank ",s)
    if phase=="wish" and carried>=3:state("snow")


func nod():
    if occupied() or current_button!="" or age<.486:return
    var e=desk(view_size()*.5)
    e.kind="nod"
    if phase=="snow":
        if keeper==-1:pick_up(1,e)
        elif gift_latched:drop_gift(1,e)
        return
    begin(1,e)
    if phase=="lift":
        nodding=clock
    else:finish(1,e)
func view_size():
    return get_viewport().get_visible_rect().size
func desk(q):
    var p=camera.global_transform*Vector3(.135,-.148,-.402)
    return {"kind":"desk","pose":Transform3D(camera.global_basis,p),"origin":camera.global_position,"dir":-camera.global_basis.z if live else camera.project_ray_normal(q),"tip":null,"velocity":Vector3.ZERO,"down":false,"pinch":.0,"curl":.0}
func _input(e):
    if not is_node_ready():return
    if e is InputEventKey and not e.echo:
        if e.keycode==KEY_B:wind_key=e.pressed
        if e.keycode==KEY_ESCAPE and e.pressed:
            if phase=="cover" and not live:get_tree().quit()
            else:reset()
        if e.keycode==KEY_C and e.pressed:toggle_mode()
        if e.keycode==KEY_F and e.pressed:
            yaw=0.
            headroom=0.
            if live:XRServer.center_on_hmd(XRServer.RESET_BUT_KEEP_TILT,true)
        if e.keycode==KEY_M and e.pressed:music.mute()
        if e.keycode==KEY_SPACE or e.keycode==KEY_ENTER:
            var q=view_size()*.5
            if phase=="tree":q=camera.unproject_position(stage.aimpoint(stage.hit_t.size()))
            if phase=="snow":
                q=camera.unproject_position(stage.source_center() if e.pressed else stage.target_center())
                mouse_at=q
            if e.pressed:mouse_from=q;mouse_at=q;begin(1,desk(q))
            else:finish(1,desk(q))
    if live:return
    if e is InputEventMouseButton:
        if e.button_index==MOUSE_BUTTON_RIGHT:moving=e.pressed
        if e.button_index==MOUSE_BUTTON_LEFT:pointer(e.position,e.pressed)
    if e is InputEventScreenTouch and e.index==0:pointer(e.position,e.pressed)
    if e is InputEventMouseMotion or e is InputEventScreenDrag:
        mouse_at=e.position
        if moving:
            yaw=clampf(yaw-e.relative.x*.004,-PI,PI)
            headroom=clampf(headroom-e.relative.y*.0034,-1.067,.923)
        elif desktop_drag:move_hand(1,desk(mouse_at))
func pointer(p,on):
    mouse_at=p
    if on:
        if phase=="cover" and (p.y/view_size().y>.621 and p.y/view_size().y<.743) and p.x/view_size().x>.18 and p.x/view_size().x<.465:
            toggle_mode()
            return
        mouse_from=p
        desktop_drag=true
        begin(1,desk(p))
    elif desktop_drag:
        desktop_drag=false
        finish(1,desk(p))

func navigate(dt):
    if nodding>=0. and phase in ["lift","hug"]:
        var e=desk(view_size()*.5)
        e.kind="nod"
        if phase=="lift":move_hand(1,e)
        elif age>1.31:
            finish(1,e)
            nodding=-1.
    if phase=="pet":
        if clock-last_call>6.05+calls*1.61:
            last_pet=clock
            last_call=clock
            music.sound("call1" if calls%2==0 else "call2",.83 if calls==0 else .52,START,.987 if calls%2==1 else 1.)
            calls+=1
        if live and clock-last_pet>3.04:
            for e in hands.state:
                if e!=null and e.pose.origin.distance_to(stage.rig[4].to_global(Vector3(.0,-.127,.469)))<.285:
                    last_pet=clock
                    music.sound("sniff",.558,e.pose.origin)
                    break
    if phase=="lift":
        if not live and grip[1]!=null:move_hand(1,desk(mouse_at))
        up=lerpf(up,high,1.-exp(-dt*12.))
    if phase=="hug":
        up=lerpf(rest,1.,smoothstep(.0,.516,age))
        if last_drop>0. and age>1.689 and clock-last_drop>.237:state("release")
    if phase=="release":
        up=1.-smoothstep(.038,.786,age)
        if age>1.354:state("run")
    if phase=="run":
        var b=int(smoothstep(.0,5.17,age)*21.)
        if b>beat:
            beat=b
            if beat%2==0:music.sound("hoof",.28,stage.deer.position,1.+.1*randf())
        if age>5.89:state("tree")
    if (phase=="tree" or giving()) and live and grip[0]!=null and grip[1]!=null and hands.state[0]!=null and hands.state[1]!=null:
        if hands.state[0].pose.origin.distance_to(hands.state[1].pose.origin)<.249:
            if not grip[0].paired and phase=="tree":music.sound("scoop",.363,Vector3.INF,1.15)
            grip[0].paired=true
            grip[1].paired=true
    if phase=="blow":
        mic.tick(dt)
        var raw=0.
        if age>1.13:
            if mic.level>.14:raw=maxf(.51,mic.level)
            if wind_key or clock<triggered:raw=1.
            for h in grip:
                if h!=null and h.phase=="blow" and clock-h.born>(.34 if live else .07):raw=1.
            if wind<.001 and raw>0.:music.sound("air",.49)
            wind=clampf(wind+dt*(raw*1.58 if raw>0. else -.42),0.,1.)
            if wind>=1.:state("fall")
    if phase=="fall":
        wind=0.
        falling=smoothstep(.15,4.92,age)
        if age>6.08:state("glow")
    if phase=="glow":
        falling=1.
        light=smoothstep(.0,5.95,age)
        if age>6.82:state("gift")
    if phase=="gloves" and age<2.68 and clock-hint_clock>.343:
        hint_clock=clock
        stage.burst(stage.deer.position+Vector3(.0,.33+age*.516,.0),clock,.341,.831,true)
    if phase=="board" and age>1.12:state("ride")
    if phase=="ride":
        var music_time=music.playback()
        if film or music_time<.0 or (music_time<.01 and age>1.33):ride=age
        else:ride=maxf(ride,music_time)
        if previous<2.013 and ride>=2.013:music.sound("pow",.82)
        previous=ride
        var zone=0 if ride<2. else (1 if ride<17.6 else (2 if ride<20. else (3 if ride<33. else 4)))
        music.air=[.048,.316,.057,.667,.332][zone]*(1.-smoothstep(43.,48.,ride))
        if ride>=21.45 and not rode:
            rode=true
            for i in 2:cancel(i)
        if ride>=48.:state("wish")
    if giving():snow=lerpf(snow,wish,1.-exp(-dt*.71))
    if phase in ["wish","snow","end"]:ride=48.
    if phase=="snow":
        wish=maxf(wish,smoothstep(1.6,4.,age))
        snow=lerpf(snow,wish,1.-exp(-1.22*dt))
        if age>3.418 and not knitted:
            knitted=true
            stage.burst(stage.source_center(),clock,.57,.854,false,43,.019)
            music.sound("bell",.246,stage.source_center(),1.33)
            print("SnowXR snowman ready")
        if handover>=.0:
            handover+=dt
            if handover>1.449 and not answered:
                answered=true
                stage.burst(stage.target_center(),clock,.715,.981,true,52,.016)
                music.sound("bell",.586,stage.target_center(),.986)
                print("SnowXR snowman received")
            if handover>7.283:state("end")
    flash=0.
    match phase:
        "fall":flash=.217*smoothstep(2.39,3.72,age)*(1.-smoothstep(3.92,5.62,age))
        "board":flash=smoothstep(.0,1.12,age)
        "ride":flash=1.-smoothstep(.0,.649,age)
        "snow":flash=.414*smoothstep(4.711,7.26,handover)
        "end":flash=.414

func frame_view(dt):
    if live:return
    var target=-.1
    match phase:
        "pet":target=-.391
        "lift":target=-.396+.21*up
        "hug":target=-.116
        "release":target=-.24
        "run":target=-.37+.507*smoothstep(1.42,5.76,age)
        "tree","blow","fall","glow":target=.205
        "gift":target=-.215
        "letter":target=-.023
        "gloves","board":target=-.12
        "ride","wish","snow","end":
            target=-.119-.052*smoothstep(.1,1.88,ride)+.108*smoothstep(2.03,5.71,ride)+.189*smoothstep(9.,15.,ride)-.502*smoothstep(15.5,18.8,ride)-.095*smoothstep(20.,21.58,ride)+.351*smoothstep(21.7,25.11,ride)+.011*smoothstep(41.,48.,ride)
    pitch=lerpf(pitch,target,1.-exp(-dt*3.89))
    camera.rotation=Vector3(clampf(pitch+headroom,-1.395,1.39),yaw,0.)
func motion_grip(j:int):
    return smoothstep(.0,.211,clock-grip[j].born) if grip[j]!=null else .0
func gloves(dt:float):
    var give=giving() or phase in ["gloves","board"]
    var climb=0.
    if phase=="ride":climb=smoothstep(.0,1.73,age)*(1.-smoothstep(20.26,21.95,ride))
    var carry=up if phase in ["lift","hug","release"] else .0
    var support=smoothstep(.47,.968,carry)
    var twin=phase=="tree" and grip[0]!=null and grip[1]!=null and grip[0].paired and grip[1].paired
    for j in 2:
        var s=-1. if j==0 else 1.
        var h=grip[j]
        var sample=hands.state[j] if live else null
        var grab=motion_grip(j)
        var ball=phase=="tree" and h!=null and h.phase=="tree"
        var sprinkle=h!=null and h.gather and giving()
        var active=phase not in ["cover","end","letter"]
        var opened=1.-smoothstep(.0,.86,clock-cast_time) if phase in ["ride","wish","snow"] else .0
        var flick=1.-smoothstep(.0,.57,clock-tossed[j])
        var cupped=grab if ball else flick
        var pinching=(1.-support)*grab if phase in ["lift","hug"] and using==j else .0
        var show_red=1.-smoothstep(0.,2.,age) if phase=="ride" else 0.
        if phase in ["gloves","board"]:show_red=1.
        var fist=grab if sprinkle else .0
        if not live and giving() and grip[1]!=null and grip[1].gather:fist=motion_grip(1)
        # Positive roll on the left turns the thumb upward, then outward as
        # the palm supinates. The right wrist travels the opposite way.
        var turn=.608+.097*s+.049*sin(clock*1.67+j)
        var angle=.316+.032*sin(clock*1.1+j)
        var inward=.217
        var x=.187+.009*s
        var y=-.244-.0035*sin(clock*1.76+j)
        var z=-.423
        var curl=.134+.041*sin(clock*1.2+j)
        if phase in ["pet","lift","hug","release"]:
            var reach=smoothstep(.0,.28,age) if phase=="lift" else 1.
            var rise=maxf(carry,reach*pinching)
            x=lerpf(.17-.047*pinching,.07,support)
            y=lerpf(-.348+.163*rise,-.181,support)
            z=lerpf(-.444-.069*pinching,-.596,support)
            angle=lerpf(.53,.181,support)
            turn=lerpf(1.19+.226*pinching,2.606,support)
            inward=lerpf(.418,.184,support)
            curl=lerpf(.149,.167,support)
            if phase=="release":
                # Roll off the fingertips and clear the line of sight before the fawn trots away.
                var slip=smoothstep(.0,.374,age)
                x+=.133*slip*(1.-smoothstep(.728,1.322,age))
                y-=.208*slip*(1.-smoothstep(.62,1.328,age))
                angle-=.33*slip*(1.-smoothstep(.72,1.29,age))
        elif phase=="tree" or flick>.001:
            x-=.045*cupped
            y+=.083*cupped+.016*flick
            z-=.023*cupped+.095*flick
            turn=lerpf(turn,2.339,cupped)
            angle=lerpf(.324,.188,cupped)
            inward=.249
            curl=.091+.091*cupped
        elif phase in ["run","blow","fall","glow","gift"]:
            y-=.057
        if phase in ["gloves","board","ride","wish","snow"]:
            var city=1.-show_red-climb
            city=clampf(city,0.,1.)
            var tug=.016*sin(climb*ride*2.12+j*.712)
            x=.183+.026*opened-.017*climb+.009*s+tug*climb*.189
            y=-.159-.061*climb+.029*opened-.012*fist+.009*s-.019*city
            y+=climb*(tug*.52-.016*sin(ride*1.266))
            z=-.414-.023*opened-(.055+tug)*climb
            if phase=="gloves":y-=.206*(1.-smoothstep(.0,.82,age))
            if phase=="snow":y-=.226*smoothstep(.74,2.81,age)
            turn=.039*show_red+1.361*climb+(1.926+.32*opened+.37*fist)*city+.082*s
            if phase=="gloves":turn+=2.491*(1.-smoothstep(.63,2.34,age))
            angle=.852*show_red+.359*climb+(.491+.209*opened-.132*fist)*city+.023*s
            inward=.244-.121*climb+.119*show_red
            curl=.046*show_red+.731*climb+(.142+.823*fist-.103*opened)*city
        var q=Basis.from_euler(Vector3(angle,s*inward,-s*turn))
        var pose=camera.global_transform*Transform3D(q,Vector3(s*x,y,z))
        if sample!=null:
            var vp=camera.to_local(sample.pose.origin)
            var offscreen=vp.z>-.104 or vp.length()>1.21 or absf(vp.x)>-vp.z*.849 or vp.y<.899*vp.z or vp.y>-.803*vp.z
            var use_virtual=sample.kind=="pad" and (keeper==j or offscreen or phase in ["gloves","board","hug","release"])
            pad_virtual[j]=use_virtual
            if not use_virtual:
                pose=sample.pose
                if sample.kind=="hand":
                    curl=sample.curl
                    cupped=0.
                    pinching=sample.pinch if sample.curl<.52 else .0
                else:
                    pose.basis*=Basis(Vector3.BACK,-s*(turn-.71))
                    if not ball and pinching<.018:curl=maxf(curl,sample.curl*.951)
            elif phase in ["pet","tree","run","blow","fall","glow","gift"]:
                active=h!=null or carry>.012 or flick>.015
            if sample.kind=="pad":
                var dot=stage.caps[j]
                dot.visible=phase in ["pet","gift","tree"] or (available() and keeper==-1)
                if dot.visible:
                    var p=stage.target(sample.origin,sample.dir) if phase=="tree" else null
                    dot.position=p if p!=null else sample.origin+sample.dir*(2.36 if phase!="tree" else 5.67)
                    dot.scale=Vector3.ONE*(.115 if phase!="tree" else .213)
                    if phase=="snow":
                        dot.position=sample.origin+sample.dir*maxf(.117,sample.origin.distance_to(stage.source_center())-.22)
                        dot.scale=Vector3.ONE*.057
            else:stage.caps[j].hide()
        else:
            stage.caps[j].hide()
            pad_virtual[j]=false
            if phase=="pet":active=false
            if live and (hands.tracking_kind=="hand" or phase not in ["hug","gloves","release","board","ride","snow","wish"]):active=false
        var joints=sample.joints if sample!=null and sample.kind=="hand" else null
        if keeper==j and phase=="snow" and (sample==null or sample.kind!="hand"):
            var reach=smoothstep(.0,.318,clock-picked_at)
            active=true
            pose=pose.interpolate_with(camera.global_transform*gift_gesture(j),reach)
            pinching=reach
            curl=.146
            cupped=.0
        elif phase=="snow" and (sample==null or sample.kind=="pad") and age>3.16:active=false
        if phase in RIDE:
            var grasp=1.
            if sample!=null and not pad_virtual[j]:
                var point=camera.to_local(pose.origin)
                var reach=point.distance_to(Vector3(s*.21,-.218,-.448))
                grasp=smoothstep(.31,.73,curl)*(1.-smoothstep(.33,.57,reach))
            contact[j]=lerpf(contact[j],grasp if active else .0,1.-exp(-dt*13.))
        stage.hand(j,pose,clampf(curl,.0,1.),active,grab,ball,sprinkle,clock,joints,pinching,cupped*(1.-flick) if not ball else cupped)
    if phase in RIDE:stage.reins(clock,[contact[0]*climb,contact[1]*climb])
    if twin:
        var center=stage.globes[0].position.lerp(stage.globes[1].position,.5)
        var wrists=stage.mitts[0].position.lerp(stage.mitts[1].position,.5)
        if center.distance_to(wrists)<.064:center=wrists-camera.global_basis.z*.079
        stage.globes[0].hide()
        stage.globes[1].position=center
        stage.globes[1].scale=Vector3.ONE*(.039+.02*minf(motion_grip(0),motion_grip(1)))
        stage.palms[0].hide()
        stage.palms[1].material_override.set_shader_parameter("start",center)
func instructions():
    var k=""
    var extra=""
    var pad=live and hands.tracking_kind=="pad"
    var head=live and source=="nod"
    match phase:
        "cover":
            k="start" if not live else ("tip" if hands.hardware_permission else "beginpad")
            if current_button=="hand":k="enablehand"
            if current_button=="calm":k="steady" if calm else "fast"
        "pet":
            if age>2.:k="click" if not live else ("hintpad" if pad else ("hold" if hands.hardware_permission else "pad"))
            if live and (head or (age>6.12 and hands.tracking_kind=="none")):k="act"
        "lift":k="lift" if live else "up"
        "hug":
            if age>.66 and using>=0:k="free"
        "run":
            if 1.17<age and age<3.74:k="follow"
            if age>4.64:k="hint"
        "tree":
            if stage.hit_t.is_empty():k="hint" if age<5.65 else ("clicks" if not live else ("ctree" if pad else "aim"))
            elif clock-last_hit>4.62:k="tree"
            if head and age>4.83:k="hop"
        "blow":
            if age>1.21:k="blow"
            if age>3.46:k="button" if not live else ("openpad" if pad else "warm")
            if mic.active:k="waitmic"
            if head and age>2.21:k="drifts"
            if wind>.061:k="breath"
        "gift":
            k="gift"
            if age>2.59:k="unwrap" if not live else ("topen" if head else ("copen" if pad else "open"))
        "letter":
            if age>2.418:k="read" if not live else ("tread" if head else "letter_hint")
        "gloves":
            if age>.836:k="gloves"
            if age>4.01:k="car" if not live else ("tsled" if head else ("cb" if pad else "board"))
        "ride","wish":
            if ride>21.45 and ride<24.4 and carried==0:k="city"
            if giving() and ride>24.4:
                if occupied():k="out" if live else "pour"
                elif carried==0:k="pour" if not live else ("cgrab" if pad else "cast")
                elif phase=="wish" or (carried<3 and clock-last_cast>2.65):k="more" if carried==2 else "again"
                elif 35.4<ride and ride<38.27 and clock-last_cast>1.41:k="child"
                if head and k!="":k="nod"
        "snow":
            if handover>=.0:
                if handover>1.742 and handover<5.57:k="receive"
            elif keeper>=0:
                k="passh" if gift_latched else ("pass" if live else "passm")
            elif available():
                k="takem" if not live else ("takeh" if head else ("takep" if pad else "take"))
                if live and age>11.32 and not head:extra="ghelp"
            elif age>.993 and age<3.863:k="reply"
        "end":k="reclick" if not live else ("tend" if head else ("mback" if pad else "replay"))
    if live and phase in ["pet","tree","gift","letter","gloves","wish","end"] and age>7.4 and hands.tracking_kind!="hand" and not head:extra="ghelp"
    if phase=="tree" and occupied() and not stage.hit_t.is_empty():extra=""
    if until>clock:k=tip
    return [k,extra]

func _process(delta):
    if not running or not bright:return
    var dt=minf(delta,.091)
    if live:
        if xr.get_session_state()!=OpenXRInterface.SESSION_STATE_FOCUSED:
            if focused:_visible()
            return
        if not focused:_active()
        if not got_hmd:
            var head=camera.position
            if head.length()>.02 or Engine.get_frames_drawn()>26:
                got_hmd=true
                var forward=-camera.basis.z
                origin.rotation.y=atan2(forward.x,-forward.z)
                var v=origin.basis*head
                origin.position=Vector3(-v.x,1.55-v.y,-v.z)
                print("SnowXR base aligned, height ",snappedf(head.y,.01))
        hands.sample(dt)
        menu(dt)
    update_story(dt)
func update_story(dt):
    age+=dt
    clock+=dt
    navigate(dt)
    frame_view(dt)
    shots()
    var dst=camera.global_transform*Vector3(-.018,-.181,-.664)
    var delta=Vector3.ZERO
    if live and using>=0 and hands.state[using]!=null and hands.state[using].kind=="hand":
        var tracked=hands.state[using]
        var anchor=tracked.tip if tracked.tip!=null else tracked.pose.origin
        if anchor.y>.357 and anchor.distance_to(camera.global_position)>.311:
            var p=anchor+camera.global_basis*Vector3(-.061 if using==0 else .046,-.142,-.08)
            delta=(p-dst).limit_length(.332)*.78
    carry_bias=carry_bias.lerp(delta,1.-exp(-dt*(12. if using>=0 else 6.)))
    dst+=carry_bias
    stage.step(phase,clock,age,falling,light,wind,up,calm,dst,clock-last_pet,ride,snow,[motion_grip(0),motion_grip(1)])
    gloves(dt)
    mini_frame()
    var texts=instructions()
    ui.update(phase,texts[0],texts[1],age,dt,flash,calm,live)
    if live and clock-last_mark>15.:
        last_mark=clock
        print("SnowXR live state=",phase," fps=",Engine.get_frames_per_second()," tracked=",hands.tracking_kind," frames=",Engine.get_frames_drawn())

