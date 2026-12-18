extends SceneTree
var mesh := BoxMesh.new()
func _initialize():
    var camera=XRCamera3D.new()
    root.add_child(camera)
    var i=0
    for f in DirAccess.get_files_at("res://fx"):
        if f.ends_with(".gdshader"):
            var m=ShaderMaterial.new()
            m.shader=load("res://fx/"+f)
            print(f," / ", m.shader.get_shader_uniform_list().size())
            var n=MeshInstance3D.new()
            n.mesh=mesh
            n.material_override=m
            n.position=Vector3(i%5-2.0,i/5-1.0,-5)
            root.add_child(n)
            i+=1
    await process_frame
    await process_frame
    await process_frame
    quit()
