extends SceneTree
# Convert the identical geometry used by the browser into native ArrayMesh resources.
# All inputs are our own uncompressed little endian data. Only .res files ship.
func _initialize() -> void:
    var source := ProjectSettings.globalize_path("res://../runtime/raw/")
    var assets = JSON.parse_string(FileAccess.get_file_as_string(source + "assets.json"))
    var count := 0
    var total := 0
    for name in assets:
        var data := FileAccess.get_file_as_bytes(source+name+".dat")
        var n := data.decode_u32(0)
        var m := data.decode_u32(4)
        assert(data.size()==8+n*36+m*4)
        var normals := PackedVector3Array()
        var colors := PackedColorArray()
        var points := PackedVector3Array()
        var uv := PackedVector2Array()
        var uv2 := PackedVector2Array()
        normals.resize(n)
        colors.resize(n)
        points.resize(n)
        uv.resize(n)
        uv2.resize(n)
        var b := 8
        for i in n:
            points[i] = Vector3(data.decode_float(b),data.decode_float(b+4),data.decode_float(b+8))
            var normal := Vector3(data.decode_s8(b+12),data.decode_s8(b+13),data.decode_s8(b+14))
            normals[i] = normal.normalized() if normal.length_squared()>0.01 else Vector3.UP
            colors[i] = Color8(data[b+16],data[b+17],data[b+18])
            uv[i] = Vector2(data.decode_float(b+20),data.decode_float(b+24))
            uv2[i] = Vector2(data.decode_float(b+28),data.decode_float(b+32))
            b += 36
        var triangle := data.slice(b).to_int32_array()
        for i in range(0,m,3):
            var swap := triangle[i]
            triangle[i] = triangle[i+2]
            triangle[i+2] = swap
        var arrays := []
        arrays.resize(Mesh.ARRAY_MAX)
        arrays[Mesh.ARRAY_VERTEX] = points
        arrays[Mesh.ARRAY_INDEX] = triangle
        arrays[Mesh.ARRAY_COLOR] = colors
        if name.begins_with("ride_") or name.begins_with("sled_") or name.begins_with("glove_") or name=="peaks" or name=="crust":
            arrays[Mesh.ARRAY_TEX_UV] = uv
            arrays[Mesh.ARRAY_TEX_UV2] = uv2
        if not name.begins_with("ride_") and not name.begins_with("sled_"):
            arrays[Mesh.ARRAY_NORMAL] = normals
        var geom := ArrayMesh.new()
        geom.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
        if name.ends_with("_1") and (name.begins_with("ride_") or name.begins_with("sled_")):
            geom.custom_aabb = geom.get_aabb().grow(2.5)
        var error := ResourceSaver.save(geom,"res://model/"+name+".res",ResourceSaver.FLAG_COMPRESS)
        if error != OK:
            print("could not save ",name)
            quit(1)
            return
        count += 1
        total += m/3
    print("Saved ",count," native resources, ",total," triangles across all sections")
    quit()

