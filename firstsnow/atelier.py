"""Blender atelier. Geometry & lighting for White Christmas, in metres.
Run workbench.mjs first, then Blender --background --factory-startup -t 4 --python-exit-code 2 --python atelier.py -- [--sample] [--preview]"""
import bpy, bmesh, sys, os, json, base64, struct, math, time, shutil, random, collections
from math import pi, sin, cos, sqrt, tau
from mathutils import Vector,Matrix,Quaternion
from pathlib import Path
start=time.monotonic()
here=Path(__file__).resolve().parent
os.chdir(here)
sample="--sample" in sys.argv
out=here/'art'
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.name='A Night in December'
random.seed(2383)
def rgb(c):
 s=[int(c[j:j+2],16)/255.0 for j in (0,2,4)]
 return tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in s)
def coord(p):return Vector((p[0],-p[2],p[1]))
def uncoord(p):return (p.x,p.z,-p.y)
def qto(q):return Quaternion((q[3],q[0],-q[2],q[1]))
palette={}
def color(c):
 if c in palette:return palette[c]
 mat=bpy.data.materials.new(c)
 mat.use_nodes=True
 v=(*rgb(c),1)
 mat.diffuse_color=v
 node=mat.node_tree.nodes.get('Principled BSDF')
 node.inputs['Base Color'].default_value=v
 node.inputs['Roughness'].default_value=.71
 if c in ('f4b562','cc8036','bb722e','fad381','d2af67'):
  node.inputs['Metallic'].default_value=.48
  node.inputs['Roughness'].default_value=.28
 if c in ('ffcf79','ffebbd','fff8dc'):
  node.inputs['Emission Color'].default_value=v
  node.inputs['Emission Strength'].default_value=1.4
 palette[c]=mat
 return mat
def new_collection(name):
 layer=bpy.data.collections.new(name);scene.collection.children.link(layer);return layer
def add(name,dat=None,parent=None,p=(0,0,0)):
 ob=bpy.data.objects.new(name,dat)
 coll.objects.link(ob);ob.parent=parent;ob.location=coord(p)
 if not dat:ob.empty_display_size=.069
 return ob
def shape(name,base,c,verts,faces,sm=True,solid=True):
 m=bpy.data.meshes.new(name)
 m.from_pydata([coord(v) for v in verts],[],faces)
 m.validate();m.update()
 bm=bmesh.new();bm.from_mesh(m)
 bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000013)
 bmesh.ops.dissolve_degenerate(bm,dist=.000002,edges=list(bm.edges))
 if solid:bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.to_mesh(m);bm.free()
 for x in m.polygons:x.use_smooth=sm
 m.update()
 m.materials.append(color(c))
 return add(name,m,base)
def loft(name,base,c,rings,loop=False,cap=True,sm=True):
 count=len(rings[0]);n=len(rings)
 verts=[v for r in rings for v in r];f=[]
 for i in range(n-1+int(loop)):
  a=i*count;b=(i+1)%n*count
  for j in range(count):
   k=(j+1)%count
   f.append([a+j,a+k,b+k,b+j])
 if cap and not loop:f+=[list(reversed(range(count))),list(range((n-1)*count,n*count))]
 return shape(name,base,c,verts,f,sm)
def oval(name,base,c,p,s,n=14,m=9,tilt=0):
 x,y,z=p;rx,ry,rz=s
 def ring(a,b):
  dx=rx*cos(a)*cos(b);dy=ry*sin(b);dz=rz*sin(a)*cos(b)
  return (x+dx*cos(tilt)-dy*sin(tilt),y+dy*cos(tilt)+dx*sin(tilt),z+dz)
 return loft(name,base,c,[[ring(tau*j/n,pi*(i/m-.5)) for j in range(n)] for i in range(m+1)],cap=False)
def arc(name,base,c,points,r=.006,n=6,loop=False,sm=True):
 pts=[Vector(p[:3]) for p in points];rings=[];b=Vector((0,0,1));N=len(pts)
 for i,p in enumerate(pts):
  v=(pts[(i+1)%N if loop else min(i+1,N-1)]-pts[(i-1)%N if loop else max(i-1,0)]).normalized()
  if abs(b.dot(v))>.982:b=Vector((0,1,0))
  if abs(b.dot(v))>.982:b=Vector((1,0,0))
  u=b.cross(v).normalized();b=v.cross(u).normalized()
  rad=r if len(points[i])==3 else points[i][3]
  rings.append([p+(cos(tau*j/n)*u+sin(tau*j/n)*b)*rad for j in range(n)])
 return loft(name,base,c,rings,loop,not loop,sm)
def cuboid(name,base,c,p,s,bevel=0):
 x,y,z=p;rx,ry,rz=[k/2 for k in s]
 r=[[(x+a*rx,y+dy,z+b*rz) for a,b in [(1,1),(-1,1),(-1,-1),(1,-1)]] for dy in (-ry,ry)]
 obj=loft(name,base,c,r,sm=False)
 if bevel>0:
  mod=obj.modifiers.new('Rounded edge','BEVEL')
  mod.width=bevel;mod.segments=2 if bevel>.01 else 1
 return obj
def smooth(obj,n=1):
 sub=obj.modifiers.new('Silhouette','SUBSURF')
 sub.levels=n;sub.render_levels=n
 return obj
def ring(name,obj,c,h,rx,rz,r,z=0,n=28):
 return arc(name,obj,c,[(rx*sin(i*tau/n),h,rz*cos(i*tau/n)+z) for i in range(n)],r,5,True)
coll=new_collection('01   ·   Ivory and garnet    |    fawn')
parts={};bones={}
def model(key,ob):
 ob['game_part']=key;parts[key]=ob
def fawn():
 for bone in json.loads((out/'rig.json').read_text()):
  name=bone['name'];path=bone['path'];root=add(name,None,bones.get(path.rpartition('/')[0]),bone['t']);bones[path]=root
  root.rotation_mode='QUATERNION';root.rotation_quaternion=qto(bone['q'])
  root.scale=bone['s'][0],bone['s'][2],bone['s'][1]
  if bone['geos']:model(path,root)
  for i,g in enumerate(bone['geos']):
   c=g['color']
   if name=='Neck' and i>=3:continue
   if name=='Pinna' and i:c='db9e99'
   if name=='Crown' and i>0:c='f4b562'
   if name=='Eye':continue
   a=g['pts'];tri=[[j,j+1,j+2] for j in range(0,len(a)//3,3)]
   v=[a[j:j+3] for j in range(0,len(a),3)]
   if name=='Poll' and i==0:
    v=[(x*(1.014+.046*cos(6*z)),y*1.046,z*.955 if z>.09 else z) for x,y,z in v]
   if name=='Torso':
    v=[(x*1.07,(y-1)*1.03+1,z) for x,y,z in v]
   ob=shape(name+' · '+str(i),root,c,v,tri)
   if (name in ['Poll','Pinna','Neck','Torso','Shoulder','Haunch','Tail'] and i<3):smooth(ob)
  if name=='Eye':
   oval('Brown iris',root,'583931',(0,0,0),(.034,.028,.019),n=16,m=9)
   oval('Pupil',root,'121829',(-.001,0,.007),(.032,.026,.016),n=12,m=7)
   oval('Moonlight',root,'fff8dc',(-.008,.009,.022),(.0062,.0055,.0026),n=8,m=5)
   oval('Glint',root,'ffe1b7',(.009,-.01,.021),(.0025,.0023,.0021),n=6,m=4)
   arc('Lashes',root,'463537',[(-.032,.008,.008,.0012),(-.015,.023,.011,.0034),(.005,.026,.01,.0032),(.028,.015,.009,.002),(.039,.017,.007,.0003)],n=5)
  if name=='Neck':
   strip=[]
   for h,rx,rz in [(.309,.195,.219),(.32,.197,.227),(.373,.19,.217),(.417,.18,.203),(.431,.176,.199)]:
    strip.append([(rx*sin(i*tau/36),h+.011*cos(i*tau/36-.61),rz*cos(i*tau/36)+.028) for i in range(36)])
   loft('Cranberry velvet',root,'a9213a',strip)
   for r in (strip[1],strip[-2]):arc('Gold couching',root,'f4b562',r,.0057,5,True)
   for j in range(19):
    a=tau*j/19
    oval('Stitch',root,'fad381',(.19*sin(a),.373+.01*cos(a),.22*cos(a)+.027),(.0067,.0092,.0067),6,4)
   arc('Ribbon fold',root,'89132a',[(-.155,.38,-.079,.027),(-.228,.346,-.12,.061),(-.235,.31,-.176,.043),(-.204,.335,-.185,.027),(-.155,.39,-.086,.021)],n=6)
   oval('Knot',root,'bc2d35',(-.166,.37,-.09),(.044,.042,.043),9,6)
   for k in [-1,1]:
    silk=[(-.185,.366,-.105),(-.218,.32,-.17),(-.221,.305+k*.041,-.25),(-.192,.245+k*.086,-.321),(-.189,.213+k*.104,-.416)]
    def edge(p,j):
     x,y,z=p
     return x+j*.007,y+j*.039,z+j*.006
    a=[edge(p,j) for p in silk for j in [-1,1]]
    ob=shape('Split ribbon',root,'ad1633' if k>0 else '90132d',a,[(i,i+1,i+3,i+2) for i in (0,2,4,6)])
    thickness=ob.modifiers.new('Velvet','SOLIDIFY');thickness.thickness=.004
    arc('Gilt hem',root,'e8af58',[edge(p,-1) for p in silk],.0034,4)
  if name=='Bell':
   root.location=coord((0,.37,.251))
   ring('Embossed rim',root,'fad381',-.079,.0565,.0565,.0037,n=16)
   oval('Clapper',root,'bb722e',(0,-.107,0),(.018,.019,.018),9,6)
  if name=='Torso':
   for s in [-1,1]:
    for j in range(3):
     v=[(s*(.127-.111*k/3),1.249+.023*j-.073*k/3,-.24-.233*j-.22*k/3,.046*(1-k/3)+.001) for k in range(4)]
     arc('White guard hair',root,'fff6e9',v,n=6)
    for j,(z,h,rx) in enumerate([(-.58,1.22,.23),(-.42,1.21,.223),(-.26,1.2,.208),(-.49,1.14,.25),(-.34,1.126,.237),(-.16,1.12,.221)]):
     oval('Fawn mark',root,'fff9e4',(s*rx,h,z),(.01,.023,.039),8,4)
 return bones['Stag']
deer=fawn()


if not sample:
 exec((here/'scenery.py').read_text())
 exec((here/'coach.py').read_text())
# All exports use the final evaluated Blender mesh including modifiers and local pivots.
bpy.context.view_layer.update()
graph=bpy.context.evaluated_depsgraph_get()
def bake(parent):
 data=bytearray();triangles=[]
 for obj in parent.children_recursive:
  if obj.type!='MESH':continue
  if get_anchor(obj)!=parent:continue
  eo=obj.evaluated_get(graph);g=eo.to_mesh()
  try:
   g.calc_loop_triangles()
   mat=parent.matrix_world.inverted()@eo.matrix_world
   normal=mat.to_3x3().inverted().transposed()
   matc=bytes.fromhex(obj.data.materials[0].name[:6])
   # Split hard face corners only. Smooth normals stay shared.
   ids={}
   for face in g.loop_triangles:
    if face.area<1.e-12:continue
    for i in face.vertices:
     v=g.vertices[i];n=(normal@(v.normal if face.use_smooth else face.normal)).normalized()
     pos=uncoord(mat@v.co);nor=uncoord(n)
     key=(i,tuple(round(v*125) for v in nor))
     if key not in ids:
      ids[key]=len(data)//12
      length=[round(a*4096) for a in pos]
      assert all(abs(k)<32768 for k in length), (obj.name,length)
      data.extend(struct.pack('<hhhbbb',*length,*key[1])+matc)
     triangles.append(ids[key])
  finally:eo.to_mesh_clear()
 assert len(data)//12<65536
 indices=struct.pack('<'+'H'*len(triangles),*triangles)
 return [base64.b64encode(data).decode('ascii'),base64.b64encode(indices).decode('ascii')]
def get_anchor(obj):
 p=obj
 while p is not None:
  if p.get('game_part'):return p
  p=p.parent
def bake_models():
 from collections import Counter
 result={k:bake(p) for k,p in parts.items()}
 check={k:(len(base64.b64decode(v[0]))//12,len(base64.b64decode(v[1]))//6) for k,v in result.items()}
 assert all(v>0 and f>0 for v,f in check.values())
 assert sum(f for v,f in check.values())<130000
 (out/('proof.json' if sample else 'baked.json')).write_text(json.dumps(result,separators=(',',':')))
 return check
stats=bake_models()
coll=new_collection('07   ·   North light    |    camera tests')
def camera(name,pt,to,lens=50):
 data=bpy.data.cameras.new(name);obj=add(name,data,None,pt);obj.rotation_euler=(coord(to)-obj.location).to_track_quat('-Z','Y').to_euler()
 data.lens=lens;data.clip_start=.018;data.clip_end=190;return obj
def key(name,pt,to,col,w,size):
 light=bpy.data.lights.new(name,'AREA');light.energy=w;light.color=rgb(col);light.shape='DISK';light.size=size
 ob=add(name,light,None,pt);ob.rotation_euler=(coord(to)-ob.location).to_track_quat('-Z','Y').to_euler()
 return ob
cam0=camera('01 · Rime',(-3.48,1.76,2.41),(0,1.27,0),49)
scene.camera=cam0
world=bpy.data.worlds.new('Twilight')
scene.world=world;world.use_nodes=True
node=world.node_tree.nodes.get('Background');node.inputs[0].default_value=(*rgb('263758'),1);node.inputs[1].default_value=.64
key('Softbox',(-2,3.6,3.4),(0,1,0),'ffddb8',225,3.6)
key('Moon',(1.3,4,-2.07),(0,1,0),'cfe1ff',520,1.9)
key('Snow',(-2.8,1,-.6),(0,1,0),'7898fb',74,1.9)
floor=cuboid('Velvet ground',None,'344975',(0,-.14,0),(14,.27,12),.074)
scene.render.engine='CYCLES';scene.cycles.samples=6;scene.cycles.device='CPU'
scene.cycles.use_denoising=True;scene.cycles.max_bounces=3;scene.render.film_transparent=False
scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=94
scene.render.resolution_x=780;scene.render.resolution_y=780;scene.render.resolution_percentage=100
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   s=area.spaces.active
   s.shading.type='SOLID';s.shading.color_type='MATERIAL';s.overlay.show_overlays=False
   s.region_3d.view_perspective='CAMERA'
if not sample:
 cam1=camera('02 · First snowfall',(4.0,1.57,4.3),(4.17,1.15,0),45)
 key('Window lantern',(3.3,3.66,1.77),(4,1,0),'ffca9c',175,1.25)
 key('Window rim',(4.6,3.5,-1.7),(4,1,0),'93bcfe',330,1.46)
 cam2=camera('03 · The wicker basket',(-3.43,1.85,.76),(-3.,1.04,0.),66)
 key('Sledge',(-3.6,2.36,.68),(-3,1,0),'ffe4b0',57,.89)
 cam3=camera('04 · The driver',(-4.223,1.817,-3.716),(-3.976,.791,-5.248),32)
 cam4=camera('05 · Curved wood',(-1.007,2.441,-7.113),(-3.976,.758,-4.101),49)
 key('Brass',(-5.026,3.363,-3.246),(-3.59,.651,-4.31),'ffda9d',254,2.15)
 key('On the ridge',(-2.607,2.221,-6.052),(-3.976,.65,-4.873),'93bfff',264,1.6)
 fname=out/'atelier.blend' 
 bpy.ops.wm.save_as_mainfile(filepath=str(fname),compress=True)
if '--preview' in sys.argv:
 for cam,dest in ([(cam0,'deer')] if sample else [(cam0,'deer'),(cam1,'window'),(cam2,'basket'),(cam3,'coach'),(cam4,'hull')]):
  scene.camera=cam;scene.render.filepath=str(here/(dest+'.jpg'))
  bpy.ops.render.render(write_still=True)
meta={'blender':bpy.app.version_string,'meshes':len(bpy.data.meshes),'materials':len(palette),'pivots':len(parts),'triangles':sum(f for v,f in stats.values()),'vertices':sum(v for v,f in stats.values()),'seconds':round(time.monotonic()-start,2),'objects':stats}
(out/('check-small.json' if sample else 'check.json')).write_text(json.dumps(meta,ensure_ascii=False,indent=1))
print('ATELIER',str(meta)[:230])
