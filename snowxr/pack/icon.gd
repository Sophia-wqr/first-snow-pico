extends SceneTree
func _initialize():
    var image=Image.load_from_file(ProjectSettings.globalize_path("res://../runtime/icon_1.jpg"))
    image.resize(384,384,Image.INTERPOLATE_LANCZOS)
    for key in ["icon","icon_foreground","icon_monochrome","icon_background","splash_icon"]:
        var st=image.save_webp(ProjectSettings.globalize_path("res://../pack/icons/"+key+".webp"),true,.954)
        if st!=OK:
            quit(1)
            return
    quit()
