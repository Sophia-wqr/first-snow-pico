extends Node
# One local, short-lived microphone stream. No disk, record or network output.
var bus=-1
var capture
var input
var wanted=false
var active=false
var quiet=.004
var peak=0.
var level=0.
var wait=0.
var sustain=0.
var elapsed=0.
var last=0.
var begin_time=0.
var waiting_for_consent=false
func _ready():
    get_tree().on_request_permissions_result.connect(receive)
func receive(key:String,yes:bool):
    if wanted and "RECORD_AUDIO" in key:
        waiting_for_consent=false
        if yes:call_deferred("enable_mic")
        else:wanted=false
func request():
    if wanted or active:return
    if OS.get_name()!="Android":return
    wanted=true
    waiting_for_consent=true
    begin_time=Time.get_ticks_msec()*.001
    if "android.permission.RECORD_AUDIO" in OS.get_granted_permissions() or OS.request_permission("RECORD_AUDIO"):enable_mic()
func enable_mic():
    if not wanted or active:return
    waiting_for_consent=false
    if bus<0:
        bus=AudioServer.bus_count
        AudioServer.add_bus(bus)
        AudioServer.set_bus_name(bus,"WinterWind")
        capture=AudioEffectCapture.new()
        capture.buffer_length=.27
        AudioServer.add_bus_effect(bus,capture)
        AudioServer.set_bus_volume_db(bus,-83.)
        AudioServer.set_bus_mute(bus,true)
        input=AudioStreamPlayer.new()
        input.bus="WinterWind"
        input.stream=AudioStreamMicrophone.new()
        add_child(input)
    active=true
    elapsed=0.
    quiet=.003
    last=0.
    wait=.29
    sustain=0.
    level=0.
    capture.clear_buffer()
    input.play()
func pause():
    if not waiting_for_consent:stop()
func stop():
    waiting_for_consent=false
    wanted=false
    if input:input.stop()
    if capture:capture.clear_buffer()
    active=false
    sustain=0.
    level=0.
func analyze(buf:PackedVector2Array,dt:float):
    if buf.size()<4:return
    var energy=0.
    var high=0.
    var maxp=0.
    var edges=0
    for pair in buf:
        var x=(pair.x+pair.y)*.5
        energy+=x*x
        var dx=x-last
        high+=dx*dx
        if signf(x)!=signf(last):edges+=1
        last=x
        maxp=maxf(maxp,absf(x))
    var rms=sqrt(energy/buf.size())
    var d=sqrt(high/buf.size())/maxf(rms,.0002)
    var z=float(edges)/buf.size()
    elapsed+=dt
    var above=rms>maxf(.0096,quiet*2.71)
    var breath=above and maxp<rms*10. and (d>.305 or (d<.24 and z<.048)) and rms<.955
    if wait>0.:
        wait-=dt
        quiet=lerpf(quiet,minf(.016,rms),.083)
        return
    if not above:quiet=lerpf(quiet,minf(rms,.043),minf(.1,dt*.57))
    if breath:sustain+=dt
    else:sustain=maxf(0.,sustain-dt*2.33)
    level=lerpf(level,smoothstep(.109,.33,sustain),1.-exp(-dt*14.4))
func tick(delta):
    if waiting_for_consent and Time.get_ticks_msec()*.001-begin_time>1.:
        if "android.permission.RECORD_AUDIO" in OS.get_granted_permissions():enable_mic()
        elif Time.get_ticks_msec()*.001-begin_time>24.:stop()
    if not active:return
    if elapsed>13.:
        stop()
        return
    var n=mini(capture.get_frames_available(),4096)
    if n>10:analyze(capture.get_buffer(n),n/AudioServer.get_mix_rate())
    else:
        elapsed+=delta
        level=maxf(0.,level-delta*.36)

