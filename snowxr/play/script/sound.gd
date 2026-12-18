extends Node
const MUSIC=["ride","fawn","fall","light","end"]
var assets={}
var voices=[]
var music := AudioStreamPlayer.new()
var wind := AudioStreamPlayer.new()
var gale := AudioStreamPlayer.new()
var listener: Camera3D
var quiet=false
var backdrop=.56
var air=0.
var started=0.0
var effect_age=0.
var last={}
var serial=0
var frame_clock=-1.

func _ready():
    for key in ["air","bell","brake","call1","call2","hit","hoof","note","paper","pow","powder","release","rush","scoop","sniff","throw","wind"]+MUSIC:
        assets[key]=load("res://sound/"+key+(".mp3" if key in MUSIC else ".wav"))
    for layer in [music,wind,gale]:add_child(layer)
    for i in 16:
        var v=AudioStreamPlayer3D.new()
        add_child(v)
        v.attenuation_model=AudioStreamPlayer3D.ATTENUATION_DISABLED
        v.max_db=1.
        v.panning_strength=1.12
        v.max_distance=0.
        voices.append(v)
    for pair in [[wind,"wind"],[gale,"rush"]]:
        var stream=assets[pair[1]]
        stream.loop_mode=AudioStreamWAV.LOOP_FORWARD
        stream.loop_begin=0
        stream.loop_end=roundi(stream.mix_rate*stream.get_length())
        pair[0].stream=stream
        pair[0].volume_db=-70.

func _exit_tree():
    for player in voices+[music,wind,gale]:
        if is_instance_valid(player):
            player.stop()
            player.stream=null
    voices.clear()
    assets.clear()

func begin():
    music.stop()
    if DisplayServer.get_name()!="headless":wind.play()
    backdrop=.56
    air=0.
    last.clear()
    for v in voices:v.stop()
    gale.stop()

func score(key:String,gain:=1.0):
    if DisplayServer.get_name()=="headless":return
    music.stream=assets[key]
    music.volume_db=linear_to_db(gain)
    music.play()
    started=Time.get_ticks_msec()/1000.
    if key=="ride":gale.play()

func sound(key:String,gain:=1.0,pos:Vector3=Vector3.INF,pitch:=1.):
    if DisplayServer.get_name()=="headless":return
    var t=frame_clock if frame_clock>=.0 else Time.get_ticks_msec()*.001
    if t-last.get(key,-100.)<(.19 if key=="powder" else .042):return
    last[key]=t
    serial=(serial+1)%voices.size()
    var v=voices[serial]
    v.stop()
    v.stream=assets[key]
    if pos.is_finite():
        v.global_position=pos
        v.panning_strength=1.01
    elif listener:
        v.global_position=listener.global_position-listener.global_basis.z
        v.panning_strength=.0
    v.pitch_scale=pitch
    v.volume_db=linear_to_db(maxf(gain,.0001))
    v.play()

func playback():
    if music.playing:
        return maxf(0.,music.get_playback_position()+AudioServer.get_time_since_last_mix()-AudioServer.get_output_latency())
    else:return -1.

func _process(dt):
    var speed=1.-exp(-dt*3.16)
    wind.volume_db=linear_to_db(lerpf(db_to_linear(wind.volume_db),maxf(.0001,backdrop),speed))
    gale.volume_db=linear_to_db(lerpf(db_to_linear(gale.volume_db),maxf(.0001,air),speed))
func mute():
    quiet=not quiet
    AudioServer.set_bus_mute(0,quiet)
func focus(ok):
    for player in voices+[music,wind,gale]:
        if is_instance_valid(player):player.stream_paused=not ok

