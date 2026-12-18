extends SceneTree
func _initialize():
    var out=FileAccess.open("res://THIRD_PARTY_NOTICES.txt", FileAccess.WRITE)
    out.store_line("白色平安夜 · 初雪之城\n\nThis work uses the Godot game engine.\nhttps://godotengine.org/license\n")
    out.store_string(Engine.get_license_text())
    out.store_line("\nThird-party notices included in Godot " + str(Engine.get_version_info().string))
    for part in Engine.get_copyright_info():
        out.store_line("\n"+str(part.name))
        for origin in part.parts:
            for author in origin.copyright:out.store_line(str(author))
            out.store_line("License: "+str(origin.license))
    var library=Engine.get_license_info()
    for key in library:out.store_line("\n"+key+"\n"+library[key])
    out.close()
    quit()
