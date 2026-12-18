extends Node

# Grip and aim are tracked separately. Near pinch is driven by joint distance,
# never synthesized from a menu click or inferred on tracking loss.
const HAND_PERMISSION="com.picovr.permission.HAND_TRACKING"
var origin:XROrigin3D
var view:Camera3D
var app
var live=false
var pads=[]
var beams=[]
var state=[null,null]
var lost=[0.,0.]
var gone=0.
var focus=false
var tracking_kind="none"
var hardware_permission=false
var last_signal=-10.
var last_look=0.
var look_delta=0.
var nod_stage=0
var nodded_at=-4.
var nod_base=0.
var suppressed=[false,false]
var click_key=[false,false]
var waiting_release=[false,false]
var status_stamp=-10.
var debug_counter=0

func start(scene,xr,head,enabled):
    origin=xr
    app=scene
    view=head
    live=enabled
    hardware_permission=(OS.get_name()!="Android" or HAND_PERMISSION in OS.get_granted_permissions())
    if not live:return
    for tracker in ["left_hand","right_hand"]:
        var p:=XRController3D.new()
        var a:=XRController3D.new()
        p.tracker=tracker
        a.tracker=tracker
        p.pose="grip"
        a.pose="aim"
        origin.add_child(p)
        origin.add_child(a)
        pads.append(p)
        beams.append(a)
    get_tree().on_request_permissions_result.connect(_on_result)
func _on_result(name:String,enabled:bool):
    if name==HAND_PERMISSION:
        hardware_permission=enabled
        print("SnowXR hand permission ",enabled)
        reset()
func ask():
    if OS.get_name()!="Android" or not live:return
    hardware_permission=(HAND_PERMISSION in OS.get_granted_permissions()) or OS.request_permission(HAND_PERMISSION)
func reset():
    for i in 2:
        lost[i]=0.
        if state[i]!=null and state[i].down:app.cancel(i)
        state[i]=null
        waiting_release[i]=true
    nod_stage=0
    gone=0.
func vibrate(i:int,intensity:float,seconds:float):
    if not live or i<0 or i>1 or state[i]==null or state[i].kind!="pad":return
    if pads[i].get_is_active():pads[i].trigger_haptic_pulse("haptic",0.,intensity,seconds,.0)
func hand_pose(j:Array,idx:int):
    if j.size()<26:return null
    var side=1. if idx==0 else -1.
    var wrist=j[1]
    if wrist==null:return null
    var index=j[7]
    var little=j[22]
    if index==null or little==null or j[12]==null:return null
    var center=(index+little)*.5
    var z=(wrist-center)
    var x=(index-little)*side/3.
    var length=z.length()
    if length<.029 or length>.17:return null
    z=z.normalized()
    x-=z*x.dot(z)
    if x.length_squared()<.000042 or x.length_squared()>.0019:return null
    var hand_size=clampf(.64*length/.087+.36*x.length()/.02,.61,1.52)
    x=x.normalized()
    # Local +Y is dorsal for both sides, -Y is palmar. Mirror only width.
    var dorsal=z.cross(x).normalized()
    var basis=Basis(x,dorsal,z).orthonormalized()
    var palm=wrist.lerp(center,.55)
    var pinch=0.
    var tip=null
    if j[5]!=null and j[10]!=null:
        pinch=1.-smoothstep(.016,.05,j[5].distance_to(j[10])/hand_size)
        tip=(j[5]+j[10])*.5
    var curl=0.
    var weight=0.
    var n=0
    for finger in 4:
        var root=7+5*finger
        var base=j[root]
        var end=j[root+3]
        if base==null or end==null:continue
        var reach=-(end-base).dot(z)
        var span=[.082,.092,.084,.067][finger]*hand_size
        if j[root+1]!=null and j[root+2]!=null:
            span=(base-j[root+1]).length()+(j[root+1]-j[root+2]).length()+(j[root+2]-end).length()
        if span<.023 or span>.16:continue
        var grip=1.-smoothstep(-.11,.96,reach/span)
        var near=1.-smoothstep(.036,.104,(end-palm).length()/hand_size)
        var factor=[.85,1.,1.,.75][finger]
        curl+=(grip*.72+near*.28)*factor
        weight+=factor
        n+=1
    if n<2:return null
    curl=clampf(curl/weight,0.,1.)
    var facing=-view.global_basis.z
    var beam=(center-view.global_position).normalized()
    var aim=facing.lerp(beam,.269).normalized()
    return {"kind":"hand","pose":Transform3D(basis,palm),"down":false,"curl":curl,"pinch":pinch,"tip":tip,"origin":view.global_position,"dir":aim,"velocity":Vector3.ZERO,"joints":j}

func tracked(idx,dt):
    if not hardware_permission:return null
    var name="left" if idx==0 else "right"
    var tracker=XRServer.get_tracker("/user/hand_tracker/"+name)
    if not tracker is XRHandTracker:
        var options=XRServer.get_trackers(XRServer.TRACKER_HAND)
        for key in options:
            if name in String(key) and options[key] is XRHandTracker:tracker=options[key]
    if not tracker is XRHandTracker or not tracker.has_tracking_data:return null
    var joints=[]
    var old=state[idx]
    var parent=origin.global_transform*XRServer.get_reference_frame()
    for i in 26:
        if tracker.get_hand_joint_flags(i)&XRHandTracker.HAND_JOINT_FLAG_POSITION_VALID:
            var v=parent*tracker.get_hand_joint_transform(i).origin
            if old!=null and old.kind=="hand" and old.joints[i]!=null:
                v=old.joints[i].lerp(v,1.-exp(-dt/.027))
            joints.append(v)
        else:joints.append(null)
    return hand_pose(joints,idx)

func pad(idx):
    var grip=pads[idx]
    var aim=beams[idx]
    if not grip.get_is_active() and not aim.get_is_active():return null
    if not grip.get_has_tracking_data() and not aim.get_has_tracking_data():return null
    var p=grip.global_transform if grip.get_has_tracking_data() else aim.global_transform
    var point=aim.global_transform if aim.get_has_tracking_data() else p
    var down=maxf(grip.get_float("trigger"),grip.get_float("grip"))
    if grip.is_button_pressed("trigger_click") or grip.is_button_pressed("grip_click") or grip.is_button_pressed("ax_button"):down=1.
    var switch=grip.is_button_pressed("by_button")
    if switch and not click_key[idx]:app.toggle_mode()
    click_key[idx]=switch
    var palm=Transform3D(p.basis*Basis.from_euler(Vector3(.371,0,-.71 if idx==1 else .71)),p.origin)
    return {"kind":"pad","pose":palm,"tip":null,"dir":-point.basis.z,"origin":point.origin,"velocity":Vector3.ZERO,"down":false,"curl":down,"pinch":down}
func evaluate(i,d,dt):
    var old=state[i]
    if d==null:
        lost[i]+=dt
        if old!=null and lost[i]>.173:
            if old.down:app.cancel(i)
            state[i]=null
            waiting_release[i]=true
        return
    lost[i]=.0
    if old!=null and old.kind!=d.kind:
        if old.down:app.cancel(i)
        old=null
        waiting_release[i]=true
    var prev=old!=null and old.down
    if old!=null:
        var v=(d.pose.origin-old.pose.origin)/maxf(.007,dt)
        d.velocity=old.velocity.lerp(v.limit_length(6.),.49)
    if d.kind=="hand":
        if app.phase in ["pet","lift","hug","snow"]:
            if d.tip==null:
                if prev:app.cancel(i)
                waiting_release[i]=true
                d.down=false
                prev=false
            else:d.down=d.pinch>(.359 if prev else .731)
        else:
            d.down=(d.curl>.339 or d.pinch>.421) if prev else (d.curl>.671 or d.pinch>.749)
    else:d.down=d.curl>(.258 if prev else .561)
    if waiting_release[i]:
        if not d.down:waiting_release[i]=false
        d.down=false
    state[i]=d
    if d.down and not prev:
        last_signal=app.clock
        app.begin(i,d)
    elif prev and not d.down:
        last_signal=app.clock
        app.finish(i,d)
    elif d.down:app.move_hand(i,d)
func sample(dt):
    if not live:return
    for i in 2:
        var d=tracked(i,dt)
        if d==null and not (state[i]!=null and state[i].kind=="hand" and lost[i]<.17):d=pad(i)
        evaluate(i,d,dt)
    var active="none"
    for e in state:
        if e!=null:
            if e.kind=="hand":
                active=e.kind
                break
            active=e.kind
    if active!=tracking_kind:
        tracking_kind=active
        print("SnowXR source ",active)
    if active=="none":gone+=dt
    else:gone=0.
    # Head pitch is read locally. A deliberate dip and return can be used without hand permission.
    if active=="hand" or app.occupied() or app.clock-last_signal<1.2:
        nod_stage=0
        return
    var pitch=asin(clampf(-view.global_basis.z.y,-1.,1.))
    if nod_stage==0:
        nod_base=pitch
        nod_stage=1
    elif nod_stage==1:
        nod_base=lerpf(nod_base,pitch,1.-exp(-dt*1.46))
        if pitch<nod_base-.178:
            nodded_at=app.clock
            nod_stage=2
    elif app.clock-nodded_at>.916:nod_stage=0
    elif pitch>nod_base-.056 and app.clock-nodded_at>.107:
        last_signal=app.clock
        nod_stage=0
        app.nod()

