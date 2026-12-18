"""Link PICO launcher resources into the stock Godot 4.7.1 Android resources.
AAPT2 is the reader/writer. We join only the disjoint entries of the resource
table protocol, so the engine's prebuilt DEX keeps its original resource IDs.
Refuse any collision or unexpected structure instead of guessing a new ID.
"""
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED
from subprocess import run
import re

def take(b, p):
    v = 0
    for shift in range(0, 70, 7):
        x = b[p]
        p += 1
        v |= (x & 127) << shift
        if x < 128:
            return v,p
    raise ValueError("bad varint")

def varint(v):
    return bytes([(v&127)|128]) + varint(v>>7) if v >= 128 else bytes([v])

def parse(data):
    p=0
    while p < len(data):
        start=p
        n,p=take(data,p)
        k,w=n>>3,n&7
        if w==2:
            m,p=take(data,p)
            value=data[p:p+m]
            p+=m
        elif w==0:
            value,p=take(data,p)
        elif w in (1,5):
            m=8 if w==1 else 4
            value=data[p:p+m]
            p+=m
        else:
            raise ValueError("unsupported resource wire type")
        if p>len(data):
            raise ValueError("truncated resource")
        yield k,value,data[start:p]

def bytes_field(k,payload):
    return varint((k<<3)|2)+varint(len(payload))+payload

def one(data,key,default=None):
    found=[v for k,v,_ in parse(data) if key==k]
    if not found and default is not None:
        return default
    if len(found)!=1:
        raise ValueError("expected one item for field "+str(key))
    return found[0]

def id_of(x):
    return one(one(x,1),1,0)

def merged_table(engine,overlay):
    # ResourceTable.package=2; Package.type=3; Type.entry=3.
    a=one(engine,2)
    b=one(overlay,2)
    assert id_of(a)==id_of(b)==127 and one(a,2)==b'com.godot.game'
    assert one(b,2)==b'art.firstsnow.noel'
    types={id_of(v):v for k,v,_ in parse(b) if k==3}
    assert set(types)=={6,10,15},('invalid resource types',list(types))
    blocks=[]
    for k,v,raw in parse(a):
        if k!=3 or id_of(v) not in types:
            blocks.append(raw)
            continue
        extra=types.pop(id_of(v))
        assert one(v,2)==one(extra,2)
        used={id_of(ent) for n,ent,_ in parse(v) if n==3}
        additions=[(id_of(e),f) for n,e,f in parse(extra) if n==3]
        assert additions and min(i for i,_ in additions)>max(used)
        blocks.append(bytes_field(3,v+b''.join(f for _,f in sorted(additions))))
    assert set(types)=={15} and one(types[15],2)==b'array'
    blocks.append(bytes_field(3,types[15]))
    return b''.join(bytes_field(2,b''.join(blocks)) if k==2 else raw for k,v,raw in parse(engine))

def link(root,android,template,out):
    pack=root/'pack'
    res=pack/'pico-res'
    def aapt(*args):
        run(['aapt2',*args],check=True)
    # Keep code, plugins, signatures and assets out of resource processing.
    with ZipFile(template) as src, ZipFile(out/'res-only.apk','w',ZIP_STORED) as z:
        for n in src.namelist():
            if n in ('AndroidManifest.xml','resources.arsc') or n.startswith('res/'):
                z.writestr(n,src.read(n))
    aapt('convert','--output-format','proto','-o',out/'engine-proto.apk',out/'res-only.apk')
    aapt('compile','--dir',res,'--no-crunch','-o',out/'launcher.zip')
    aapt('link','-I',android,'-I',template,'--manifest',pack/'AndroidManifest.xml',
         '--stable-ids',pack/'launcher-ids.txt','--proto-format','--no-auto-version',
         '-o',out/'pico-proto.apk',out/'launcher.zip')
    with ZipFile(out/'engine-proto.apk') as src, ZipFile(out/'pico-proto.apk') as add, ZipFile(out/'merged-proto.apk','w',ZIP_STORED) as z:
        z.writestr('AndroidManifest.xml',add.read('AndroidManifest.xml'))
        z.writestr('resources.pb',merged_table(src.read('resources.pb'),add.read('resources.pb')))
        for source in (src,add):
            for n in source.namelist():
                if n.startswith('res/') and not n.endswith('/'):
                    assert n not in z.namelist()
                    z.writestr(n,source.read(n))
    aapt('convert','--output-format','binary','-o',out/'spec.apk',out/'merged-proto.apk')

if __name__=='__main__':
    import os
    root=Path(__file__).resolve().parent.parent
    out=root/'runtime'
    out.mkdir(exist_ok=True)
    link(root,Path(os.environ['ANDROID_HOME'])/'platforms/android-35/android.jar',
         Path(os.environ['XR_KIT'])/'android_release.apk',out)
