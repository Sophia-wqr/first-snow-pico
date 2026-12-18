from pathlib import Path
home=Path(__file__).resolve().parent.parent
for kind in ('night','flight'):
    raw=(home/('runtime/raw/'+kind+'.glsl')).read_text()
    raw=raw[raw.index('float hash('):]
    shader='''shader_type spatial;
render_mode cull_disabled,unshaded,depth_draw_never,fog_disabled;
uniform sampler2D linen:repeat_enable,filter_linear_mipmap;
uniform float clock;
uniform float wish;
uniform float awakening;
uniform vec3 sun=vec3(0.28257836,0.33207457,-0.89993108);
varying vec3 P;
void vertex(){P=VERTEX;}
'''+raw.replace('void main()', 'void fragment()').replace('normalize(v)','normalize(P)').replace('texture2D','texture').replace('gl_FragColor=vec4(c,1.);','ALBEDO=c;').replace('t=time*','t=clock*')
    shader=shader.replace('float noise(', 'float drift_noise(').replace('noise(', 'drift_noise(').replace('drift_drift_noise(','drift_noise(')
    if kind=='flight':
        shader=shader.replace('  ALBEDO=c;', '''  vec2 sp=vec2(a*102.0,y*104.0);
  float spk=hash(floor(sp));
  float stars=(1.-smoothstep(.016,.137,length(fract(sp)-.5)))*step(.918,spk)*(.58+.24*sin(clock*1.04+spk*823.));
  ALBEDO=c+vec3(.84,.873,1.0)*stars*smoothstep(.07,.36,y);''')
    (home/'play/fx'/(kind+'.gdshader')).write_text(shader)

