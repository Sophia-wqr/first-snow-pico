extends Node3D

# Quads at a comfortable reading distance. They are rendered separately for each eye.
var labels = {}
var nodes = {}
var materials = {}
var cache = {}
var card
var wash
var panel_shader = preload("res://fx/panel.gdshader")
var mesh := QuadMesh.new()
var t := 0.0
var last := ""
var stamp := 0.0

func _ready():
    labels = JSON.parse_string(FileAccess.get_file_as_string("res://ui/labels.json"))
    for line in ["heading","tag","prompt","extra","strength","glow"]:
        var board = MeshInstance3D.new()
        var mat = ShaderMaterial.new()
        mat.shader=panel_shader
        mat.render_priority=112
        board.mesh=mesh
        board.material_override=mat
        board.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        add_child(board)
        board.hide()
        nodes[line]=board
        materials[line]=mat
    wash = MeshInstance3D.new()
    wash.mesh=mesh
    var mist = ShaderMaterial.new()
    mist.shader = preload("res://fx/fade.gdshader")
    mist.render_priority=101
    wash.material_override=mist
    wash.extra_cull_margin=12.
    wash.position.z=-1.
    wash.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    wash.visible=false
    add_child(wash)
    card = MeshInstance3D.new()
    card.mesh=mesh
    var paper=StandardMaterial3D.new()
    paper.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
    paper.albedo_texture=load("res://ui/letter.png")
    paper.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
    paper.cull_mode=BaseMaterial3D.CULL_DISABLED
    card.material_override=paper
    card.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    add_child(card)
    card.hide()

func texture(key:String):
    if not cache.has(key):
        if cache.size()>15:cache.erase(cache.keys()[0])
        cache[key] = load("res://ui/"+key+".png")
    return cache[key]

func line(slot:String,key:String,at:Vector3,height:float,opacity:float=1.0,limit:float=2.33):
    var n=nodes[slot]
    if key=="" or opacity<.003:
        n.hide()
        return
    var data=labels[key]
    if n.get_meta(&"text","")!=key:
        materials[slot].set_shader_parameter("image",texture(key))
        n.set_meta(&"text",key)
    materials[slot].set_shader_parameter("alpha",clampf(opacity,0.,1.))
    var ratio=float(data[0])/data[1]
    var h=minf(height,limit/ratio)
    n.scale=Vector3(h*ratio,h,1)
    n.position=at
    n.visible=true

func update(phase:String,msg:String,sub:String,age:float,dt:float,fade:float,calm:bool,pano:bool=false):
    t+=dt
    var cover=phase=="cover"
    var end=phase=="end"
    if msg!=last:
        last=msg
        stamp=t-.017
    var opening=cover and age<2.16
    if opening:fade=1.-smoothstep(.41,2.16,age)
    wash.visible=fade>.001
    if wash.visible:
        wash.material_override.render_priority=124 if opening else 101
        wash.material_override.set_shader_parameter("blackout",opening)
        wash.material_override.set_shader_parameter("strength",fade)
        wash.material_override.set_shader_parameter("evening",end or phase=="snow")
    var alpha=smoothstep(.0,1.1,age)
    var offset=.71 if not pano else .327
    line("heading","welcome" if cover else ("end" if end else ""),Vector3(-offset if cover else 0.,.166 if cover else .706,-2.4),.333 if cover else .283,alpha)
    line("tag","hello" if cover else ("en" if end else ""),Vector3(-offset if cover else 0.,-.073 if cover else .49,-2.4),.153 if cover else .22,alpha)
    line("strength",("steady" if calm else "fast") if cover else "",Vector3(-offset,-.485,-2.4),.132,alpha*.9)
    var line_y=(-.744 if pano else -.889)
    if phase=="gift" and pano:line_y=-.313
    if phase=="letter":line_y=-.819
    if phase=="snow":line_y=.847 if pano else .936
    if phase=="hug" or phase=="release":line_y=-1.069 if pano else -1.158
    line("prompt",msg,Vector3(-offset if cover else 0.,-.286 if cover else (-.839 if end else line_y),-2.37),.185,smoothstep(0,.259,t-stamp),2.13)
    line("extra",sub,Vector3(0.,-1.078,-2.37),.139,.87,1.97)
    card.visible=phase=="letter"
    if card.visible:
        var a=smoothstep(.0,.737,age)
        card.position=Vector3(-.016,-.037-.46*(1.-a)+sin(t*1.43)*.008,-1.433-.7*(1.-a))
        card.rotation=Vector3(-.029-.63*(1.-a),.051*cos(t*1.1),.019*sin(t*1.07))
        card.scale=Vector3(1.027,.67,1.)*(.26+.74*a)

