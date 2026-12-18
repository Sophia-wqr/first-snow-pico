"""A two-hand Blender turntable from the actual runtime finger rings.
In firstsnow run node bake.mjs, then Blender --background --factory-startup
--python-exit-code 2 --python mittens.py -- --preview.
"""
from pathlib import Path
from math import pi, sin, cos, tau
import sys, bpy, struct, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
here=Path(__file__).resolve().parent
raw=here.parent/'snowxr'/'runtime'/'raw'
out=here/'art'
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
s=bpy.context.scene
s.name='The hands that bring snow'
s.unit_settings.system='METRIC'
s.render.fps=24
s.frame_start=1
s.frame_end=192
s.render.engine='CYCLES'
s.render.resolution_x=1260
s.render.resolution_y=774
s.render.resolution_percentage=100
s.cycles.device='CPU'
s.cycles.samples=6
s.cycles.max_bounces=3
s.cycles.use_denoising=True
s.render.image_settings.file_format='JPEG'
s.render.image_settings.quality=95
def group(name):
 c=bpy.data.collections.new(name);s.collection.children.link(c);return c
def obj(c,name,mesh,parent=None):
 o=bpy.data.objects.new(name,mesh);c.objects.link(o)
 if parent:o.parent=parent
 return o
def rgb(h):
 a=[int(h[j:j+2],16)/255 for j in (0,2,4)]
 return tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in a)
def material(name,h,scale=0,strength=.17,metal=0.):
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 col=(*rgb(h),1)
 m.diffuse_color=col
 nodes=m.node_tree.nodes
 p=nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=col
 p.inputs['Roughness'].default_value=.78 if metal<.1 else .32
 p.inputs['Metallic'].default_value=metal
 if scale:
    tex=nodes.new('ShaderNodeTexNoise');tex.location=(-440,-190)
    tex.inputs['Scale'].default_value=scale
    tex.inputs['Detail'].default_value=2.5
    bump=nodes.new('ShaderNodeBump');bump.location=(-192,-160)
    bump.inputs['Distance'].default_value=.00085
    bump.inputs['Strength'].default_value=strength
    m.node_tree.links.new(tex.outputs['Fac'],bump.inputs['Height'])
    m.node_tree.links.new(bump.outputs['Normal'],p.inputs['Normal'])
    if 'Sheen Weight' in p.inputs:p.inputs['Sheen Weight'].default_value=.117
 return m
red=material('01 · Cranberry wool','ad1635',164,.29)
fleece=material('02 · Shearling','fff2df',146,.58)
coat=material('03 · Cuff','741b2e',216,.33)
under=material('04 · Suede palm','7b2131',171,.19)
gold=material('05 · Brass thread','f8ce76',0,0,.44)
twine=material('06 · Glove stitch','cf705f',0)
def read(name):
 data=(raw/('glove_'+name+'.dat')).read_bytes()
 n,k=struct.unpack_from('<II',data)
 assert len(data)==8+n*36+k*4
 ps=[struct.unpack_from('<fff',data,8+36*i) for i in range(n)]
 tp=[round(struct.unpack_from('<f',data,8+36*i+28)[0]) for i in range(n)]
 ff=list(struct.iter_unpack('<III',data[8+36*n:]))
 return ps,tp,ff
def convert(points,d):return [(d*x,-z,y) for x,y,z in points]
pos,tp,faces=read('0')
def trace(c,parent,label,paths,mat,thickness):
 line=bpy.data.curves.new(label,'CURVE');line.dimensions='3D'
 line.bevel_depth=thickness;line.bevel_resolution=2;line.use_fill_caps=True
 line.materials.append(mat)
 for a in paths:
    poly=line.splines.new('POLY');poly.points.add(len(a)-1)
    for knot,pt in zip(poly.points,a):knot.co=(*pt,1)
 return obj(c,label,line,parent)
keydata={}
seq=['0']+[str(i) for i in range(1,11)]+[q+'_'+str(i) for q in ['pinch','cup'] for i in range(1,5)]
for id in seq[1:]:
 ps,names,fs=read(id)
 assert tp==names and fs==faces
 keydata[id]=ps
frames=[(1,.049),(12,.049),(41,pi-.08),(51,pi-.086),(65,1.65),(78,1.65),(99,2.49),(110,2.49),(134,2.87),(145,2.83),(173,.049),(192,.049)]
def motion(c,root,d):
 for frame,angle in frames:
    root.rotation_euler=(.061,-d*angle,-.035*d)
    root.keyframe_insert('rotation_euler',frame=frame)
def morph(glove,d):
 glove.shape_key_add(name='Open · 张开')
 key={}
 for id in seq[1:]:
    label='Flex · '+id if '_' not in id else id.replace('pinch_','Pinch · 捏合 ').replace('cup_','Cup · 捧雪 ')
    shape=glove.shape_key_add(name=label)
    shape.data.foreach_set('co',[v for p in convert(keydata[id],d) for v in p])
    key[id]=shape
 # Stepped samples interpolated as adjacent shape keys. Each hand can be edited independently.
 for start,count,phase,hold,step in [(53,4,'pinch_',6,2),(83,4,'cup_',9,2),(114,10,'',11,2)]:
    for k in range(1,count+1):
        sk=key[phase+str(k)]
        for j in range(count+1):
            for f in [start+step*j,start+step*(2*count-j)+hold]:
                sk.value=float(j==k)
                sk.keyframe_insert('value',frame=f)
def prepare(d):
 side='Left · 左手' if d>0 else 'Right · 右手'
 part=group(side)
 master=obj(part,side+' / Forearm',None)
 master.location=(-d*.113,0,0)
 pts=convert(pos,d)
 triangles=faces if d>0 else [tuple(reversed(f)) for f in faces]
 me=bpy.data.meshes.new(side+' / Topology')
 me.from_pydata(pts,[],triangles);me.update()
 for mat in (red,fleece,coat,under):me.materials.append(mat)
 for poly in me.polygons:
    k=tp[poly.vertices[0]]
    poly.material_index=1 if k==2 else 2 if k==3 else 0
    poly.use_smooth=True
 glove=obj(part,side+' / Mittens',me,master)
 glove['units']='metres'
 glove['runtime']='glove_0…10, glove_pinch_1…4, glove_cup_1…4'
 glove['axes']='Fingers +Y, palm -Z, back +Z'
 wrist=[f for f in triangles if tp[f[0]]==0]
 skin=BVHTree.FromPolygons(pts,wrist,all_triangles=True)
 def find(x,y,sign):
    v,n,index,dist=skin.ray_cast((x*d/1000,y/1000,.085*sign),(0,0,-sign))
    if v is None:raise ValueError((side,x,y,sign))
    return v+Vector((0,0,sign*.00036))
 def laid(a,b,count=7,sign=1):
    return [find(a[0]+(b[0]-a[0])*k/count,a[1]+(b[1]-a[1])*k/count,sign) for k in range(count+1)]
 star=[]
 for i in range(6):
    e=pi*i/3
    def point(x,y):return (x*cos(e)-y*sin(e)-1,x*sin(e)+y*cos(e)+.4)
    star.append(laid(point(0,0),point(18.4,0)))
    for z in (1,-1):
        for a,b,x in [(11,15.5,4.65),(7,10.2,3.23),(4.1,5.,3.25)]:
            star.append(laid(point(a,0),point(b,x*z),3))
    star.append([find(*point(20.45+cos(tau*n/12)*.71,sin(tau*n/12)*.71),1) for n in range(13)])
 trace(part,master,'Only on the back · 雪花刺绣',star,gold,.000704)
 # A separate fitted patch and curved running stitch distinguish the underside.
 leather=[]
 stitch=[]
 for k in range(35):
    x=-31+62*k/34
    brim=7.8+.012*(x+5)**2
    end=-34+5.7*(x/31)**2
    for r in range(13):
        u=r/12;y=brim+(end-brim)*u
        xx=x*(1-.14*u)
        leather.append(find(xx,y,-1))
    if k%2==0 and k<34:stitch.append(laid((x,brim-3),(x+1.87,7.8+.012*(x+1.87+5)**2-3),3,-1))
 q=[]
 for i in range(34):
    for j in range(12):
        a=i*13+j
        p=[a,a+13,a+14,a+1]
        q.append(p if d==1 else p[::-1])
 patch=bpy.data.meshes.new('Palm · lining')
 patch.from_pydata(leather,[],q);patch.update();patch.materials.append(under)
 for p in patch.polygons:p.use_smooth=True
 obj(part,'Palm only · 掌心护片',patch,master)
 for path in stitch:
    for pt in path:pt.z-=.00035
 trace(part,master,'Palm stitch · 弧形缝线',stitch,twine,.000246)
 bands=[]
 for depth in [.09815,.10385]:
    bands.append([Vector((.0381*cos(tau*i/72),-depth,.0303*sin(tau*i/72))) for i in range(73)])
 trace(part,master,'Cuff · 黄铜边线',bands,gold,.00066)
 morph(glove,d);motion(part,master,d)
 glove.active_shape_key_index=0
 return glove
left=prepare(1);right=prepare(-1)
for i,t in [(1,'01  Dorsal · 手背'),(43,'02  Palm · 掌心'),(63,'03  Lift · 捏合'),(99,'04  Cup · 捧雪'),(138,'05  Fist · 握拳'),(185,'06  Release · 展开')]:
 s.timeline_markers.new(t,frame=i)
env=group('Winter light')
cam=obj(env,'Hands · 58 mm',bpy.data.cameras.new('Close-up'))
cam.data.lens=58.;cam.data.clip_start=.02;cam.data.clip_end=4
cam.location=(0,-.019,.81);cam.rotation_euler=(.0,.0,.0)
s.camera=cam
s.world=bpy.data.worlds.new('Night')
s.world.color=rgb('354765')
floor=bpy.data.meshes.new('Blue velvet')
floor.from_pydata([(-1,-1,-.173),(1,-1,-.173),(1,1,-.173),(-1,1,-.173)],[],[(0,1,2,3)])
floor.materials.append(material('Moonlight','243e60',163,.33))
obj(env,'Ground',floor)
for name,location,tint,size,energy in [
 ('Softbox',(-.228,.34,.51),'ffebd0',.38,6.5),('Bounce',(.33,-.04,.38),'bad9fb',.32,3.75),('Edge',(0,.35,.035),'bad9ef',.22,2.6)]:
 data=bpy.data.lights.new(name,'AREA')
 data.color=rgb(tint);data.shape='DISK';data.size=size;data.energy=energy
 o=obj(env,name,data);o.location=location;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for screen in bpy.data.screens:
 for area in screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active;space.shading.type='SOLID';space.shading.color_type='MATERIAL';space.overlay.show_overlays=False;space.region_3d.view_perspective='CAMERA'
s.frame_set(1)
bpy.context.view_layer.objects.active=left
left.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'mittens.blend'),compress=True)
if '--preview' in sys.argv:
 for k in [1,43,63,99,138]:
    s.frame_set(k)
    s.render.filepath=str(here/('turn-%03d.jpg'%k))
    bpy.ops.render.render(write_still=True)
print('MITTENS',len(pos),'points',len(faces),'triangles',len(keydata),'shape keys on each side')

