extends Node3D
# Local metres. The camera is tracked by OpenXR. Only the scenery travels.
var woods:=Node3D.new()
var night_banks:=Vector2.ZERO
var bank_goal:=Vector2.ZERO
var incoming: Array = []
var last_flight:=0.
var field:=Node3D.new()
var fir:=Node3D.new()
var village:=Node3D.new()
var town:=Node3D.new()
var sled:=Node3D.new()
var harness:=Node3D.new()
var deer:=Node3D.new()
var gift:=Node3D.new()
var lid:=Node3D.new()
var beacon:=Node3D.new()
var moon
var flight
var bough
var trim
var frost
var tip
var pin
var roots=[]
var cone_glow
var toe
var inside
var scenery:=Node3D.new()
var hut_glow
var hut_windows
var hut_walls
var giftglow
var tree_glow
var mountains
var flakes
var lamps
var dust
var hoofmark
var shadow
var fern
var body
var ground
var green
var knit
var hand_mats=[]
var curtain
var sand
var steel
var road
var halos
var box_m
var atmosphere
var spark
var caps=[]
var ribbons=[]
var shadows=[]
var prints=[]
var feet=[]
var antlers=[]
var mitts=[]
var globes=[]
var balls=[]
var palms=[]
var powder=[]
var blocks=[]
var homes=[]
var glove_meshes=[]
var pinch_meshes=[]
var cup_meshes=[]
var vapor=[]
var slots=[]
var blizzards=[]
var last_shots=[]
var rig=[]
var clips={}
var ref={}
var path:=Curve3D.new()
var marks:=PackedVector4Array()
var hit_t=[]
var flakesquad:=QuadMesh.new()
var quad:=QuadMesh.new()
var ice:=SphereMesh.new()
var grain:Texture2D
var r:=RandomNumberGenerator.new()
var rope_path=[]
var xfer=-1.
var ticker=0.
var stages=["ride","wish","snow","end"]

func shader(n:String,params:Dictionary={}):
    var m=ShaderMaterial.new()
    m.shader=load("res://fx/"+n+".gdshader")
    for k in params:m.set_shader_parameter(k,params[k])
    if n in ["night","moon","flight","green","pigment","road","horizon"]:m.set_shader_parameter("linen",grain)
    return m
func pigment(id:int):
    return shader("pigment",{"kind":id})
func flat(c:Color):
    var m=StandardMaterial3D.new()
    m.albedo_color=c
    m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
    m.cull_mode=BaseMaterial3D.CULL_DISABLED
    return m
func add_part(parent,node,pos=Vector3.ZERO):
    parent.add_child(node)
    node.position=pos
    return node
func part(parent,source,material,pos=Vector3.ZERO,scale3=Vector3.ONE):
    var obj=MeshInstance3D.new()
    obj.mesh=load("res://model/"+source+".res") if source is String else source
    obj.material_override=material
    obj.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    obj.scale=scale3
    return add_part(parent,obj,pos)
func halo(parent,pos,size,tint:=Vector3(1.,.71,.31),s:=.56,star:=0.):
    var m=shader("ember",{"tint":tint,"strength":s,"star":star})
    m.render_priority=3
    var n=part(parent,quad,m,pos,Vector3.ONE*size)
    n.extra_cull_margin=size
    return n
func mark(parent,pos,width,height,alpha:=.8):
    var n=part(parent,quad,shader("print",{"opacity":alpha}),pos,Vector3(width,height,1.))
    n.rotation.x=-PI*.5
    return n
func sphere(parent,pos,size,mat):
    return part(parent,ice,mat,pos,Vector3.ONE*size)
func multi(parent,n,mat,bounds=40.):
    var batch=MultiMesh.new()
    batch.transform_format=MultiMesh.TRANSFORM_3D
    batch.use_custom_data=true
    batch.mesh=flakesquad
    batch.instance_count=n
    for i in n:
        batch.set_instance_transform(i,Transform3D.IDENTITY)
        batch.set_instance_custom_data(i,Color(r.randf(),r.randf(),r.randf(),r.randf()))
    var cloud=MultiMeshInstance3D.new()
    cloud.multimesh=batch
    cloud.material_override=mat
    cloud.custom_aabb=AABB(-Vector3.ONE*bounds,Vector3.ONE*(2.*bounds))
    cloud.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    parent.add_child(cloud)
    return cloud
func vec(a,offset=0):
    return Vector3(a[offset],a[offset+1],a[offset+2])
func xf(a,i=0):
    var q=Quaternion(a[i+3],a[i+4],a[i+5],a[i+6]).normalized()
    return Transform3D(Basis(q)*Basis.from_scale(vec(a,i+7)),vec(a,i))
func data(n):
    return JSON.parse_string(FileAccess.get_file_as_string("res://model/"+n+".json"))
func _ready():
    r.seed=170126
    grain=load("res://ui/grain.png")
    ref=data("world")
    ground=shader("moon")
    green=shader("green")
    knit=shader("knit")
    fern=pigment(1)
    body=pigment(0)
    steel=pigment(4)
    road=shader("road")
    halos=shader("lamps")
    box_m=pigment(0)
    sand=flat(Color("ffdd75"))
    spark=flat(Color("ffdb84"))
    ice.radius=1.
    ice.height=2.
    ice.radial_segments=14
    ice.rings=8
    ice.material=shader("ice",{"linen":grain})
    add_part(self,woods)
    add_part(woods,field)
    add_part(self,village)
    add_part(village,town)
    add_part(village,sled)
    add_part(village,harness)
    village.hide()
    var dome=SphereMesh.new()
    dome.radius=101.
    dome.height=202.
    dome.radial_segments=48
    dome.rings=26
    moon=part(woods,dome,shader("night"))
    flight=part(village,dome,shader("flight"))
    add_part(field,scenery)
    for key in ref.pines:
        if key=="wood_0":part(field,key,ground)
        else:part(scenery,key,fern)
    inside=add_part(field,Node3D.new())
    hut_windows=pigment(7)
    hut_walls=pigment(6)
    for key in ref.cottages:part(inside,key,hut_walls if key=="cabin_0" else hut_windows)
    var glints=data("cabinglow")
    var count=int(glints.size()/3)
    hut_glow=multi(inside,count,shader("cabinglow"))
    for i in count:
        hut_glow.multimesh.set_instance_transform(i,Transform3D(Basis.IDENTITY,vec(glints,i*3)))
    forest()
    character()
    packages()
    travel()
    atmosphere=shader("flakes")
    flakes=multi(self,2050,atmosphere)
    for i in 6:
        var burst=multi(self,89,shader("powder"))
        burst.hide()
        slots.append([burst,-10.,1.])
    for i in 7:
        var cloud=multi(village,329,shader("powder",{"mode":1.,"grains":.042}))
        cloud.hide()
        blizzards.append([cloud,-12.,Vector3.ZERO,Vector3.ZERO])
        last_shots.append(Vector4.ZERO)
    for i in 2:
        var material=knit.duplicate()
        hand_mats.append(material)
        var palm=part(self,"glove_0",material)
        palm.extra_cull_margin=.165
        var stone=sphere(self,Vector3.ZERO,.071,ice.material)
        var swirl=multi(self,84,shader("powder"))
        mitts.append(palm)
        globes.append(stone)
        palms.append(swirl)
        swirl.hide()
    for i in 11:glove_meshes.append(load("res://model/glove_"+str(i)+".res"))
    for k in range(1,5):
        pinch_meshes.append(load("res://model/glove_pinch_"+str(k)+".res"))
        cup_meshes.append(load("res://model/glove_cup_"+str(k)+".res"))
    for i in 9:
        var stone=sphere(self,Vector3.ZERO,.065,ice.material)
        balls.append(stone)
    reset()
    print("SnowXR models ready ",blocks.size()," blocks; ",rig.size()," deer joints")

func forest():
    add_part(woods,fir,Vector3(0,0,-10))
    roots=[mark(fir,Vector3(.0,.032,.0),10.79,6.97,.74),mark(fir,Vector3(-.11,.039,.17),3.97,3.35,.53)]
    bough=part(fir,"bough",green)
    part(fir,"twig",green)
    trim=part(fir,"trim",body)
    frost=part(fir,"crust",shader("shed"))
    frost.extra_cull_margin=3.7
    tip=part(fir,"star",sand,Vector3(0,9.23,0))
    cone_glow=halo(fir,Vector3(0,9.23,.06),3.51)
    pin=halo(fir,Vector3(0,9.23,.18),1.04,Vector3(1.,.918,.684),.95,1.)
    var dots=data("fairy")
    var n=int(dots.size()/3)
    lamps=multi(fir,n,shader("lights"))
    var light_mesh=MultiMesh.new()
    light_mesh.transform_format=MultiMesh.TRANSFORM_3D
    light_mesh.mesh=ice
    light_mesh.instance_count=n
    for i in n:
        var p=vec(dots,i*3)
        lamps.multimesh.set_instance_transform(i,Transform3D(Basis.IDENTITY,p))
        lamps.multimesh.set_instance_custom_data(i,Color(p.y/9.,r.randf(),r.randf(),1.))
        light_mesh.set_instance_transform(i,Transform3D(Basis.from_scale(Vector3.ONE*.026),p))
    tree_glow=MultiMeshInstance3D.new()
    tree_glow.multimesh=light_mesh
    tree_glow.material_override=flat(Color(1.,.897,.56))
    tree_glow.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    fir.add_child(tree_glow)
    marks.resize(11)
    add_part(woods,beacon)
    halo(beacon,Vector3.ZERO,1.33,Vector3(1.,.744,.292),.62)
    halo(beacon,Vector3.ZERO,.579,Vector3(1.,.963,.752),.939,1.)
    part(beacon,"star",sand,Vector3.ZERO,Vector3.ONE*.157)
    var pts=[Vector3(.04,0,-2.14),Vector3(-.31,0,-2.77),Vector3(-1.32,0,-4.62),Vector3(-.76,0,-6.1),Vector3(.44,0,-7.19),Vector3(2.01,0,-9.8)]
    for i in pts.size():
        var v=(pts[mini(i+1,pts.size()-1)]-pts[maxi(i-1,0)])*.185
        path.add_point(pts[i],-v,v)
    for i in 22:
        var p=path.sample_baked((i+.21)/22.*path.get_baked_length(),true)
        p.y=.028
        p.x+=(1. if i%2==0 else -1.)*.074
        var o=add_part(field,Node3D.new(),p)
        halo(o,Vector3.ZERO,.53,Vector3(1.,.622,.165),.65)
        for j in [-1,1]:
            var hoof=sphere(o,Vector3(j*.021,.0,0.),.036,sand)
            hoof.scale=Vector3(.016,.012,.049)
            hoof.rotation.y=.394*j
        prints.append(o)
    for i in 12:
        var f=mark(woods,Vector3(0,.018,0),.52,.58,.42)
        f.hide()
        shadows.append([f,-9.])

func character():
    var info=data("deer")
    add_part(self,deer)
    for i in info.links.size():
        var desc=info.links[i]
        var b=Node3D.new()
        add_part(deer if desc[1]<0 else rig[int(desc[1])],b)
        rig.append(b)
        if desc[2]!="":
            var obj=part(b,desc[2],steel if desc[0] in ["Crown","Bell"] else body)
            if desc[0]=="Crown":antlers.append(obj)
            if desc[0]=="Bell":halo(b,Vector3(0.,.02,.081),.445,Vector3(1.,.65,.29),.315)
            if desc[0] in ["Shoulder","Metacarpal","Haunch","Metatarsal","Hoof"]:feet.append(obj)
            if int(i)==12:toe=obj
    for key in info.poses:
        var frames=[]
        for f in info.poses[key]:
            var nodes=[]
            for p in f:nodes.append(xf(p))
            frames.append(nodes)
        clips[key]=frames
    shadow=mark(woods,Vector3.ZERO,1.51,2.2,.829)
    for i in 9:
        var m=halo(woods,Vector3.ZERO,.06,Vector3(.738,.813,.956),.07)
        vapor.append(m)
    for i in 2:
        var h=halo(woods,Vector3.ZERO,.24,Vector3(.92,.962,1.),.3)
        caps.append(h)
func packages():
    add_part(woods,gift,Vector3(.02,.018,-2.66))
    add_part(gift,lid,Vector3(0.,.64,0.))
    gift.rotation.y=-.25
    for i in ref.boxes.size():
        var d=ref.boxes[i]
        if i==5:continue
        var m=part(lid if d[0] else gift,"box_"+str(i),box_m)
        m.transform=xf(d[1])
    mark(gift,Vector3(.0,.013,.091),2.57,2.21,.895)
    var anchor=mark(gift,Vector3(.0,.01,.0),1.83,1.82,.718)
    anchor.material_override.set_shader_parameter("square",.968)
    giftglow=halo(gift,Vector3(.0,.84,.14),1.64)
# The flake the child catches returns across the gap. One keepsake mesh travels
# from the sleigh, to either hand, to the sill. Its local +Z is the face.
const CRADLE=Vector3(.379,.967,-1.451)
var mini
var gleam
var cushion
var gift_clock=-1.
var launch_pose=Transform3D.IDENTITY
var pickup_pose=Transform3D.IDENTITY
var return_pose=Transform3D.IDENTITY
var return_stamp=-10.
func rest_pose(t:float):
    return Transform3D(Basis.from_euler(Vector3(-.092,-.298,.043*sin(2.6*t))).scaled(Vector3.ONE*.905),sled.global_transform*CRADLE)
func source_center():
    return sled.global_transform*(CRADLE+Vector3(0,.17,.0))
func target_pose():
    return homes[3][6].global_transform
func target_center():
    return target_pose()*Vector3(0.,.211,.0)
func guide_gift(time:float,age:float,at:float,held:bool,hold_time:float,pivot:Vector3):
    # Never advance the response while a player is deciding whether to pick it up.
    gift_clock=at
    var build=smoothstep(3.385,4.237,age)
    mini.visible=build>.001
    cushion.visible=build>.01 and not held and at<.0
    gleam.visible=false
    if not mini.visible:return
    var port=rest_pose(time)
    var dest=target_pose()
    if at>=.0:
        var pass_t=smoothstep(.0,1.44,at)
        var arc=sin(PI*pass_t)
        var xf=launch_pose.interpolate_with(dest,pass_t)
        xf.origin.y+=arc*.328
        xf.basis=xf.basis*Basis(Vector3.BACK,.176*arc)
        if at>=1.44:
            var bounce=sin(PI*smoothstep(1.44,1.86,at))
            xf.basis=dest.basis*Basis.from_scale(Vector3(1.+bounce*.086,1.-bounce*.113,1.+bounce*.086))
        mini.global_transform=xf
        if at>=.084 and at<1.344 and time-ticker>.081:
            ticker=time
            burst(xf.origin+Vector3(.0,.04,.015),time,.169,.486,true,12,.0113)
    elif held:
        var handed=Transform3D(Basis.from_euler(Vector3(.0,-.16,.079*sin(4.6*hold_time))).scaled(Vector3.ONE*.431),pivot)
        handed.origin-=handed.basis*Vector3(-.05,.384,-.014)
        mini.global_transform=pickup_pose.interpolate_with(handed,smoothstep(.0,.37,hold_time))
    else:
        if time-return_stamp<.376:
            port=return_pose.interpolate_with(port,smoothstep(.0,.376,time-return_stamp))
        port.basis=port.basis.scaled(Vector3.ONE*maxf(.001,build*(1.+.167*sin(PI*build))))
        mini.global_transform=port
        gleam.visible=true
        gleam.global_position=source_center()+Vector3(.0,.051,-.13)
        gleam.material_override.set_shader_parameter("strength",(.498+.174*sin(time*3.13))*build)
        cushion.scale=Vector3(.154,.049,.145)*maxf(.001,build)
    if at>=.0 and at<2.086:
        gleam.visible=true
        gleam.global_position=mini.global_transform*Vector3(.0,.187,-.103)
        gleam.material_override.set_shader_parameter("strength",.291+.246*sin(at*PI/2.086))
func travel():
    mini=part(village,"friend",body)
    gleam=halo(village,Vector3.ZERO,.81,Vector3(1.,.754,.324),.361)
    cushion=sphere(sled,CRADLE-Vector3(.0,.048,.0),.1,flat(Color("c2d7ea")))
    mountains=part(village,"peaks",shader("horizon"))
    for i in ref.parts.size():
        var group=add_part(town,Node3D.new())
        for mesh_name in ref.parts[i]:part(group,mesh_name,halos if mesh_name.ends_with("_1") else road)
        blocks.append(group)
        group.hide()
    for pose in ref.windows:
        var win=add_part(town,Node3D.new())
        win.transform=xf(pose)
        var room=part(win,"room",pigment(10))
        var trim_mat=pigment(9)
        part(win,"porch",trim_mat)
        var ledge=part(win,"ledge",body,Vector3(0.,.47,.277))
        var kid=part(win,"kid",trim_mat,Vector3(.017,.38,.075))
        var wave=part(kid,"wave",trim_mat,Vector3(.178,.374,.145))
        var gl=halo(win,Vector3(0,1.4,.21),3.58,Vector3(1.,.68,.25),.16)
        var friend=add_part(win,Node3D.new(),Vector3(.573,.479,.319))
        var crystal=part(win,"crystal",pigment(3))
        var sparkler=halo(crystal,Vector3(.0,.0,.018),.624,Vector3(1.,.86,.522),.66,1.)
        homes.append([win,kid,wave,room,ledge,gl,friend,crystal,sparkler])
    part(sled,"sled_0",pigment(8))
    part(sled,"sled_1",shader("lamps",{"coach":true}))
    for s in [-1,1]:
        var basket=part(sled,"basket",body,Vector3(s*.517,.614,-1.078))
        basket.rotation=Vector3(.072,s*.16,0.)
        var snow=part(basket,"powder",body)
        var aura=halo(basket,Vector3(0.,.346,.04),.383,Vector3(.68,.892,1.),.49)
        powder.append([snow,aura])
        var rope=ImmediateMesh.new()
        var cord=part(village,rope,flat(Color("d9a048")))
        ribbons.append(cord)
    hoofmark=mark(village,Vector3(0,0,-4.5),2.,3.,.56)
func reset():
    gift_clock=-1.
    return_stamp=-10.
    for n in [mini,cushion,gleam]:n.hide()
    night_banks=Vector2.ZERO
    bank_goal=Vector2.ZERO
    incoming.clear()
    last_flight=0.
    marks.fill(Vector4.ZERO)
    hit_t.clear()
    for s in blizzards+slots+shadows:
        s[1]=-14.
        s[0].hide()
    for b in balls+mitts+globes+palms:b.hide()
    for i in last_shots.size():last_shots[i]=Vector4.ZERO
    for i in 2:roots[i].material_override.set_shader_parameter("opacity",0.)
    green.set_shader_parameter("strokes",marks)
    green.set_shader_parameter("progress",0.)
    green.set_shader_parameter("hit_count",0)
    woods.show()
    inside.hide()
    scenery.hide()
    flakes.hide()
    moon.material_override.set_shader_parameter("awakening",0.)
    ground.set_shader_parameter("glow",0.)
    village.hide()
    gift.hide()
    fir.hide()
    beacon.hide()
    field.position.z=0.
    for p in prints:p.hide()
    for m in caps:m.hide()
    if deer.get_parent()!=self:deer.reparent(self,false)
    for mat in hand_mats:
        mat.set_shader_parameter("scarlet",0.)
        mat.set_shader_parameter("follow_fingers",false)
    xfer=-1.
    ticker=0.


func flight_at(sec:float,calm:bool):
    var path_samples=ref.guided[1 if calm else 0]
    var t=clampf(sec*24.,0.,1152.)
    var j=int(t)
    var a=path_samples[j]
    var b=path_samples[mini(1152,j+1)]
    return [vec(a).lerp(vec(b),t-j),xf(a,3).interpolate_with(xf(b,3),t-j),xf(a,13).interpolate_with(xf(b,13),t-j)]
func reins(t:float,hold:Array):
    for j in 2:
        var rope=ribbons[j].mesh as ImmediateMesh
        var signx=1. if j==1 else -1.
        var a=sled.transform*Vector3(.616*signx,1.053,-1.354)
        var b=harness.transform*Vector3(-signx*.143,.774,.279)
        rope.clear_surfaces()
        rope.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
        # Fully slack at the brass rail. The free end follows the inner fingers
        # while the player holds it and falls back into the sleigh over town.
        if hold[j]>.001 and mitts[j].visible:
            var take=mitts[j].transform*Vector3(.004,-.027,-.033)
            var start=a.lerp(take,hold[j])
            for m in 12:
                var u0=float(m)/12.
                var point=start.lerp(a,u0)
                point.y-=hold[j]*sin(u0*PI)*(.056+.016*cos(t*3.07+j+.7*u0))
                var w=Vector3(.0051*signx,.0071,.0)*lerpf(.548,1.,u0)
                rope.surface_add_vertex(point-w)
                rope.surface_add_vertex(point+w)
        for k in 16:
            var p=k/15.
            var v=a.lerp(b,p)
            v.y-=(.208+.049*sin(t*4.78+3.*p+j))*sin(p*PI)
            var u=Vector3(.0051*signx,.0071,0)
            rope.surface_set_color(Color("ebbb55"))
            rope.surface_add_vertex(v-u)
            rope.surface_add_vertex(v+u)
        rope.surface_end()
func scatter(from:Vector3,d:Vector3,signx:float,strength:float,sec:float,calm:bool,t:float):
    var i=0
    for j in blizzards.size():
        if blizzards[j][1]<blizzards[i][1]:i=j
    incoming.append([t+.66,0 if signx<0 else 1])
    var spray=blizzards[i]
    var mat=spray[0].material_override
    var focus=-flight_at(sec+1.98,calm)[0]
    var target=Vector3(focus.x+signx*(3.82+absf(d.x)*4.28),maxf(-14.,focus.y-.98),focus.z-5.15-d.y*1.86)
    if sec>=44.:
        target=Vector3(-1.794 if signx<0 else 4.79,-11.91,-401.03)
    spray[0].show()
    spray[1]=t
    spray[2]=target
    spray[3]=town.position
    mat.set_shader_parameter("start",from)
    mat.set_shader_parameter("target",target+town.position)
    mat.set_shader_parameter("power",.59+strength*.56)
    mat.set_shader_parameter("life",3.62)
    mat.set_shader_parameter("clock",0.)
    mat.set_shader_parameter("drift",Vector3.ZERO)
    burst(from,t,.61,.747,false)
func travel_frame(sec:float,t:float,snow:float,calm:bool,grip:Array,hello:float):
    while not incoming.is_empty() and incoming[0][0]<=t:
        var key=incoming.pop_front()[1]
        bank_goal[key]=minf(1.,bank_goal[key]+(.218 if bank_goal[key]>.05 else .436))
    night_banks=night_banks.lerp(bank_goal,1.-exp(-.997*clampf(t-last_flight,.0,.12)))
    last_flight=t
    var q=flight_at(sec,calm)
    town.position=q[0]
    sled.transform=q[1]
    harness.transform=q[2]
    var dist=town.position.z
    var amp=1.-smoothstep(42.,47.82,sec)
    var active=smoothstep(1.94,2.88,sec)*amp
    var progress=sec*1.13+maxf(0.,sec-2.)*1.18+maxf(0.,sec-20.)*.451
    if deer.get_parent()!=harness:deer.reparent(harness,false)
    deer.position=Vector3.ZERO
    deer.rotation=Vector3.ZERO
    deer.scale=Vector3.ONE*.65
    animal("still",t/2.66,"guide",progress,active,0.,1.,t)
    rig[3].rotate_y((-1.08*smoothstep(15.98,17.75,sec)*(1.-smoothstep(19.5,21.,sec))+.67*smoothstep(44.,47.44,sec)))
    hoofmark.visible=sec<11.6
    hoofmark.position=Vector3(harness.position.x,town.position.y+.025,harness.position.z)
    for i in 2:
        var bin=powder[i]
        bin[0].scale.y=1.-.295*grip[i]
        bin[1].visible=sec>21.2
        bin[1].scale=Vector3.ONE*(.36+.196*grip[i]+.029*sin(t*3+i))
    mountains.position.y=1.55+town.position.y*.23
    var near=93 if sec>17.4 else 86
    for i in blocks.size():
        var a=(i-4)*20.
        blocks[i].visible=a<dist+near and a+20.>dist-78.
    for i in homes.size():
        var row=homes[i]
        var win=row[0]
        var delta=-win.position.z-dist
        win.visible=delta>-19. and delta<38.
        if not win.visible:continue
        var kid=row[1]
        var wave=row[2]
        var landed=maxf(night_banks[1-i%2],smoothstep(.486,.985,snow))
        var got=smoothstep(.053 if i==3 else .0,.442 if i==3 else .389,landed)
        row[4].visible=landed>.01
        row[4].scale.y=maxf(.01,smoothstep(.0,.74,landed))
        kid.material_override.set_shader_parameter("warmth",got)
        row[3].material_override.set_shader_parameter("warmth",got)
        row[5].material_override.set_shader_parameter("strength",.312*got)
        kid.position.y=.268+.113*got+.024*sin(t*2.62+i)
        kid.rotation=Vector3(-.061-.042*cos(t*1.96),.08*sin(t*1.21+i),0)
        wave.rotation=Vector3(.18+.22*sin(t*4.13+i)*got,-.11+got*.21*cos(t*3.6),-1.607+(1.51+.43*sin(t*6.06))*(.03+got*.97))
        row[7].hide()
        if i==3 and hello>0.:
            var hold=smoothstep(.12,.93,hello)*(1.-smoothstep(3.06,3.76,hello))
            var grow=smoothstep(.842,1.621,gift_clock)
            var look=smoothstep(.233,1.473,gift_clock)*(1.-smoothstep(2.89,4.002,gift_clock))
            kid.rotation.y+=.497*look
            kid.rotation.x-=.221*look
            wave.rotation.z=lerpf(wave.rotation.z,-.671,look)
            kid.rotation.y-=.342*hold
            kid.rotation.x+=.218*hold*cos(1.66*hello+1.1)
            kid.position.y+=.071*sin(PI*grow)
            wave.rotation.z=lerpf(wave.rotation.z,.283,hold)
            wave.rotation.x=lerpf(wave.rotation.x,.022,hold)
            var c=row[7]
            if hello<3.65:
                c.show()
                var u=smoothstep(.035,1.731,hello)
                var hop=smoothstep(2.514,3.306,hello)
                var aim=kid.transform*wave.transform*Vector3(.208,.457,.221)
                var drift=Vector3(-.21+.32*sin(hello*4.1),3.214,.790)
                var towards=win.to_local(source_center())
                c.position=drift.lerp(aim,u).lerp(towards,hop)
                c.position.y+=.427*sin(PI*hop)
                c.rotation.z=hello*4.16
                c.scale=Vector3.ONE*(1.19+.43*sin(3.*hello))*(1.-.638*hop)
                row[8].material_override.set_shader_parameter("strength",.654+.23*sin(t*4.45))
    for i in blizzards.size():
        var spray=blizzards[i]
        var elapsed=t-spray[1]
        spray[0].visible=elapsed<3.63
        if spray[0].visible:
            spray[0].material_override.set_shader_parameter("clock",elapsed)
            spray[0].material_override.set_shader_parameter("drift",town.position-spray[3])
        if spray[1]>=0.:
            last_shots[i]=Vector4(spray[2].x,spray[2].z,.02+10.68*smoothstep(.46,2.2,elapsed),smoothstep(.43,1.25,elapsed))
        else:last_shots[i]=Vector4.ZERO
    for mat in [road,halos]:
        mat.set_shader_parameter("banks",night_banks)
        mat.set_shader_parameter("throws",PackedVector4Array(last_shots))
        mat.set_shader_parameter("snow",snow)
    road.set_shader_parameter("clock",t)
    mountains.material_override.set_shader_parameter("wish",snow)
    flight.material_override.set_shader_parameter("clock",t)
    flight.material_override.set_shader_parameter("wish",snow)
    body.set_shader_parameter("light",.089)
func aimpoint(n:int):
    n=clampi(n,0,10)
    var y=1.46+.59*n if n<3 else (3.4+.49*(n-3) if n<6 else 4.86+.651*(n-6))
    var x=[0.,-1.72,1.64,-1.15,1.24,-.48,.96,-.87,.32,-.34,.07][n]
    return Vector3(x,y,-6.75-y*.34)
func target(o:Vector3,d:Vector3):
    if d.z>=-.01:return null
    for j in 38:
        var k=(-6.76-float(j)*.091-o.z)/d.z
        if k<.1:continue
        var p=o+d*k
        var rad=1.54 if p.y<.64 else maxf(.44,3.45-.355*p.y)
        if p.y>.025 and p.y<9.27 and Vector2(p.x,p.z+10.).length()<rad+.251:return p
    return null
func land_hit(p:Vector3,t:float):
    var i=hit_t.size()
    if i>=11:return
    hit_t.append(t)
    marks[i]=Vector4(p.x,p.y,p.z+10.,.017)
    fir.show()
    green.set_shader_parameter("hit_count",hit_t.size())
func tree_frame(t:float,drop:float,light:float,wind:float):
    var n=hit_t.size()
    ground.set_shader_parameter("glow",light)
    fern.set_shader_parameter("light",light)
    body.set_shader_parameter("light",light*.54)
    moon.material_override.set_shader_parameter("awakening",light)
    scenery.visible=light>.001
    inside.visible=light>.001
    if inside.visible:
        var u=smoothstep(0.,.65,light)
        inside.position.y=0.
        hut_walls.set_shader_parameter("light",u)
        hut_windows.set_shader_parameter("light",light)
        hut_glow.material_override.set_shader_parameter("strength",light)
    if n==0:return
    for i in n:
        var s=marks[i]
        s.w=maxf(.019,1.37*smoothstep(0.,.482,t-hit_t[i]))
        marks[i]=s
    var f=smoothstep(0.,.564,t-hit_t[-1])
    for i in 2:roots[i].material_override.set_shader_parameter("opacity",(.64-.28*i)*smoothstep(.011,4.59,n-1.+f))
    green.set_shader_parameter("strokes",marks)
    green.set_shader_parameter("progress",(n-1.+f)/11.)
    green.set_shader_parameter("fall",drop)
    green.set_shader_parameter("light",light*1.07)
    trim.visible=drop>.819
    frost.visible=drop>.001 and drop<.996
    if frost.visible:frost.material_override.set_shader_parameter("sweep",drop)
    tip.visible=n==11
    cone_glow.visible=tip.visible
    pin.visible=tip.visible
    tip.scale=Vector3.ONE*(.01+.804*f+.216*light)
    tip.rotation.y=sin(t*.74)*.22
    lamps.visible=light>.001
    tree_glow.visible=light>.48
    if lamps.visible:
        lamps.material_override.set_shader_parameter("strength",light)
        lamps.material_override.set_shader_parameter("clock",t)
    fir.rotation.z=sin(t*8.1)*(.006*wind+.014*sin(PI*drop))
    if frost.visible and t-ticker>.098:
        var a=r.randf()*TAU
        burst(Vector3(sin(a)*(1.+drop*2.13),7.41*(1.-drop)+.49,-9.4+cos(a)*2.),t,2.14,1.04,false)
        ticker=t
func stamp(p:Vector3,t:float):
    var row=shadows.pop_front()
    row[0].position=Vector3(p.x,.017,p.z)
    row[1]=t
    shadows.append(row)
func burst(pos:Vector3,t:float,power:=1.4,life:=.88,gold:=false,count:=89,radius:=.0):
    var pair=slots.pop_front()
    slots.append(pair)
    pair[1]=t
    pair[2]=life
    var mat=pair[0].material_override
    mat.set_shader_parameter("life",life)
    mat.set_shader_parameter("clock",.02)
    mat.set_shader_parameter("power",power)
    mat.set_shader_parameter("start",pos)
    pair[0].multimesh.visible_instance_count=clampi(count,1,89)
    mat.set_shader_parameter("grains",radius if radius>.0 else (.026 if gold else .041))
    mat.set_shader_parameter("colour",Vector3(1.,.806,.327) if gold else Vector3(.89,.959,1.))
    pair[0].show()
func animal(anim:String,u:float,next:String,v:float,blend:float,rest:float,horn:float,t:float):
    var aa=clips[anim]
    var ab=clips[next]
    var ua=fposmod(u,1.)*aa.size()
    var ub=fposmod(v,1.)*ab.size()
    var a1=aa[int(ua)%aa.size()]
    var a2=aa[(int(ua)+1)%aa.size()]
    var b1=ab[int(ub)%ab.size()]
    var b2=ab[(int(ub)+1)%ab.size()]
    for j in rig.size():
        var tr=a1[j].interpolate_with(a2[j],ua-floor(ua))
        if blend>.001:tr=tr.interpolate_with(b1[j].interpolate_with(b2[j],ub-floor(ub)),blend)
        rig[j].transform=tr
    for j in feet:j.visible=rest<.863
    if toe:
        # Tucked legs are children of the torso, roughly .8 m above its pivot.
        # Retract them into the belly instead of scaling them toward the ground.
        var tuck=smoothstep(.551,.891,rest)
        toe.visible=tuck>.001
        rig[12].scale=Vector3.ONE*maxf(.001,tuck)
        rig[12].position.y=1.087*(1.-tuck)
    for j in antlers:j.visible=horn>.025
    for k in [5,8]:
        var blink=maxf(.09,smoothstep(.0,.115,absf(fposmod(t+1.,4.41)-2.205)))
        rig[k].scale.y=rig[k].scale.y*blink
    rig[4].rotation.x+=.032*sin(t*1.91)
func field_frame(phase:String,t:float,age:float,drop:float,light:float,wind:float,lift:float,calm:bool,at:Vector3,sniff:float):
    var u=0.
    var off=0.
    var size=.51
    var yaw=-1.09
    var location=Vector3(.04,0,-2.14)
    var breathe=sniff
    var grown=0.
    var rest=0.
    var p=0.
    moon.material_override.set_shader_parameter("clock",t)
    var moving=phase=="run"
    var still=phase in ["pet","lift","hug","release"]
    var given=phase in ["glow","gift","letter","gloves","board"]
    var passed=phase!="cover" and not still
    var progress=smoothstep(0.,5.17,age) if moving else (1. if passed else .0)
    var distance=path.get_baked_length()
    if passed:off=(.74 if calm else 3.35)*(smoothstep(.75,5.54,age) if moving else 1.)
    field.position.z=off
    if phase=="cover":
        size=.791
        yaw=-.986
        location=Vector3(1.642,0,-2.63)
        grown=.59
        animal("idle",t*.354,"still",t*.34,grown,0.,grown,t)
        rig[3].rotate_y(.541)
        breathe=fposmod(t+4.536,5.83)
    elif still:
        rest=1.
        if phase!="pet":
            u=lift
            location=location.lerp(at,u)
            size=lerpf(.51,.226,u)
            yaw+=u*2.08
        # The legs stay tucked until landing. Then the chest rises as the
        # weight rolls onto the hooves. The reverse plays no detached parts.
        var rise=smoothstep(.791,1.316,age) if phase=="release" else .0
        rest=1.-rise
        if rise>.0:
            animal("lull",t/3.,"idle",t/3.,rise,rest,0.,t)
        else:
            animal("lull",t/3.,"held",t*.5,u,rest,0.,t)
            rig[3].rotate_y(-.89*u)
            if u>0.:rig[1].position.y-=.58*u
        if phase=="pet":rig[3].rotate_x(.172*(1.-smoothstep(.4,1.8,age)))
    elif moving:
        location=path.sample_baked(progress*distance,true)+Vector3(0.,0.,off)
        var direction=path.sample_baked(minf(progress+.002,1.)*distance,true)-path.sample_baked(maxf(progress-.002,.0)*distance,true)
        yaw=lerp_angle(atan2(direction.x,direction.z),-.93,smoothstep(4.28,5.42,age))
        p=progress*distance/(1.08*size)
        var speed=pow(maxf(0.,sin(PI*progress)),.46)
        location.y+=.09*absf(sin(TAU*p))*speed
        animal("idle",t/3.,"gallop",p,speed,0.,0.,t)
    else:
        yaw=-.93
        location=path.sample_baked(distance)+Vector3(0.,0.,off)
        if given:
            p=smoothstep(2.2,6.38,age) if phase=="glow" else 1.
            location=location.lerp(Vector3(1.49,0.,-3.86),p)
            yaw=-.277-.31*p
        if phase in ["gloves","board"]:
            grown=1. if phase=="board" else smoothstep(.0,2.62,age)
            size+=.338*grown
            yaw=-.68
            animal("idle",t/3.,"still",t/2.6,grown,0.,grown,t)
            rig[3].rotate_y(.56)
        else:
            animal("idle",t/3.,"gallop",p*5.46,sin(PI*p),0.,0.,t)
            rig[3].rotate_y(.42)
            rig[3].rotate_x(-.234*(1.-p))
        if phase=="blow":breathe=fposmod(age,5.2)
    deer.position=location
    deer.scale=Vector3.ONE*size
    deer.rotation=Vector3(0,yaw,0)
    shadow.position=Vector3(location.x-size*.036,.024,location.z+.041)
    shadow.scale=Vector3(2.52*size,3.92*size,1.)
    shadow.rotation=Vector3(-PI*.5,yaw,0.)
    shadow.material_override.set_shader_parameter("opacity",.67*(1.-u))
    for i in vapor.size():
        var steam=vapor[i]
        var delay=breathe-i*.066
        steam.visible=delay>=0. and delay<1.41
        if steam.visible:
            var exhale=rig[4].to_global(Vector3(.013*sin(i*1.7),-.142,.502))
            # A small cloud follows the nose for a moment, then drifts up.
            var drift=Vector3(-.237+.071*sin(i*1.8+t*3.6),.207*delay-.139+.025*cos(i),.311)
            steam.global_position=exhale+drift*delay*size
            steam.scale=Vector3(1.,.782,.84)*size*(.077+delay*.526)
            steam.material_override.set_shader_parameter("strength",.05*sin(PI*delay/1.43))
    for i in prints.size():prints[i].visible=(moving or phase=="tree") and progress>(i+.19)/22.
    tree_frame(t,drop,light,wind)
    beacon.visible=phase=="tree" or (phase=="pet" and age>4.6) or phase=="cover"
    if beacon.visible:
        var d=aimpoint(hit_t.size()) if phase=="tree" else Vector3(-.16,.841,-2.13)
        if phase=="cover":d=rig[4].to_global(Vector3(-.256,-.13,.641))
        beacon.position=d+Vector3(0.,.039*sin(t*1.99),0.)
        beacon.scale=Vector3.ONE*(1.18 if phase=="tree" else .31)*(.95+.132*sin(t*3.2))
        beacon.rotation.z=sin(t*1.6)*.21
    var open=phase in ["letter","gloves","board"]
    gift.visible=open or phase=="gift" or (phase=="glow" and age>4.4)
    if gift.visible:
        var m=1.
        if phase=="glow":m=smoothstep(4.4,6.42,age)
        if phase=="gloves":m=1.-smoothstep(.0,1.18,age)
        if phase=="board":m=.0
        gift.scale=Vector3.ONE*maxf(.001,m)
        var opening=smoothstep(.0,.777,age) if phase=="letter" else (1. if open else 0.)
        lid.position=Vector3(-.67*opening,.64+.58*sin(PI*opening)-.44*opening,.31*opening)
        lid.rotation.z=1.12*opening
        giftglow.material_override.set_shader_parameter("strength",(.629+.18*sin(t*3.))*(1.-opening))
func step(phase:String,t:float,age:float,drop:float,light:float,wind:float,lift:float,calm:bool,at:Vector3,sniff:float,sec:float,snow:float,grip:Array):
    var flying=phase in stages
    woods.visible=not flying
    village.visible=flying
    if flying:travel_frame(sec,t,snow,calm,grip,age if phase=="snow" else (22. if phase=="end" else -1.))
    else:field_frame(phase,t,age,drop,light,wind,lift,calm,at,sniff)
    for pair in slots:
        if pair[0].visible:
            var d=t-pair[1]
            pair[0].visible=d<pair[2]
            pair[0].material_override.set_shader_parameter("clock",d)
    for pair in shadows:
        var age_s=t-pair[1]
        pair[0].visible=not flying and age_s<6.
        if pair[0].visible:pair[0].material_override.set_shader_parameter("opacity",(.47-.47*smoothstep(0.,6.,age_s)))
    var red=smoothstep(.0,1.74,age) if phase=="gloves" else (1. if phase=="board" or flying else .0)
    for mat in hand_mats:mat.set_shader_parameter("scarlet",red)
    var gust=sin(PI*drop)
    atmosphere.set_shader_parameter("clock",t)
    atmosphere.set_shader_parameter("speed",(.17*sec+snow*.87 if flying else 5.1*drop))
    atmosphere.set_shader_parameter("flurry",gust if not flying else snow*.21)
    atmosphere.set_shader_parameter("size",.041 if flying else .022)
    atmosphere.set_shader_parameter("strength",snow*.975 if flying else smoothstep(.013,.33,drop)*.274+gust*.573+light*.151)
    flakes.visible=(snow>.011) if flying else (drop>.013 or light>.0)
    flakes.multimesh.visible_instance_count=int(625+1386*snow if flying else 786+1230*gust)
const FINGERS=[22,17,12,7,2]
func finger_frame(joints:Array,xfm:Transform3D):
    var pack=PackedVector4Array()
    pack.resize(20)
    var ti=xfm.affine_inverse()
    for finger in 5:
        var ok=true
        var old=Vector3.ZERO
        for i in 4:
            var key=FINGERS[finger]+i
            if joints[key]==null or not joints[key].is_finite():
                ok=false
                break
            var pos=ti*joints[key]
            if pos.length_squared()>.0529 or (i>0 and (old.distance_to(pos)<.004 or old.distance_to(pos)>.081)):
                ok=false
                break
            old=pos
            pack[4*finger+i]=Vector4(pos.x,pos.y,pos.z,1.)
        if not ok:pack[4*finger]=Vector4.ZERO
    return pack
func hand(j:int,pose:Transform3D,curl:float,show_glove:bool,amount:float,ball:bool,sprinkle:bool,t:float,joints=null,pinch=0.,cup=0.):
    var m=mitts[j]
    m.visible=show_glove
    var size=1. if j==0 else -1.
    var mat=hand_mats[j]
    var valid=show_glove and joints!=null and joints.size()==26 and joints[1]!=null
    mat.set_shader_parameter("follow_fingers",valid)
    var fit=clampf(joints[1].distance_to(pose.origin)/.0475,.7,1.4) if valid else 1.
    m.transform=pose*Transform3D(Basis.from_scale(Vector3(size,1.,1.)*fit),Vector3.ZERO)
    if valid:mat.set_shader_parameter("bones",finger_frame(joints,m.transform))
    if pinch>=.125:
        m.mesh=pinch_meshes[clampi(roundi(pinch*4.)-1,0,3)]
    elif cup>=.125:
        m.mesh=cup_meshes[clampi(roundi(cup*4.)-1,0,3)]
    else:m.mesh=glove_meshes[clampi(roundi(curl*10.),0,10)]
    # Local -Y is always the gloved palm, irrespective of hand and wrist roll.
    var deep=.037*smoothstep(.43,.94,curl) if valid else .0
    var center=pose*Vector3(.0,-(.039+.024*amount+deep)*fit,-.027*fit)
    var globe=globes[j]
    globe.visible=ball
    if ball:
        globe.position=center
        globe.scale=Vector3.ONE*(.021+.024*amount)*fit
    var p=palms[j]
    p.visible=(sprinkle or ball)
    if p.visible:
        p.material_override.set_shader_parameter("power",.086)
        p.material_override.set_shader_parameter("clock",.237+fposmod(t*.778,.54))
        p.material_override.set_shader_parameter("start",center)
        p.material_override.set_shader_parameter("grains",.014)

