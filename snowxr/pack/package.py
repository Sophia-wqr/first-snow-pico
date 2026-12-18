"""Link the signed, offline arm64 game from the official unmodified Godot export templates.
Use pack/export.sh first. Dependencies are described in BUILD.md. No Gradle downloads.
"""
from pathlib import Path
import os, struct, zipfile, subprocess as sp, secrets, sys, shutil, re
from zipfile import ZIP_STORED as store, ZIP_DEFLATED as compress, ZipFile
root=Path(__file__).resolve().parent.parent
kit=Path(os.environ.get('XR_KIT',root.parent/'xr-kit')).resolve()
out=root/'runtime'
out.mkdir(exist_ok=True)
android=Path(os.environ['ANDROID_HOME'])/'platforms/android-35/android.jar'
template=kit/'android_release.apk'
def run(*args):
    print('>',args[0],flush=True)
    sp.run(list(map(str,args)),check=True)
def encode(args):
    return struct.pack('<I',len(args))+b''.join(struct.pack('<I',len(a.encode()))+a.encode() for a in args)
def put(z,n,data,c=compress):
    if n in z.namelist():raise RuntimeError('duplicate: '+n)
    info=zipfile.ZipInfo(n,(2026,12,18,12,0,0))
    info.compress_type=c
    info.external_attr=0o644<<16
    z.writestr(info,data,compresslevel=3)
os.umask(0o077)
keydir=Path(os.environ.get('SNOW_KEYS',root.parent/'signing')).resolve()
keydir.mkdir(mode=0o700,parents=True,exist_ok=True)
key=keydir/'snow.p12'
pwd=keydir/'pass.txt'
if not key.exists():
    if not pwd.exists():
        pwd.write_text(secrets.token_urlsafe(32)+'\n')
    run('keytool','-genkeypair','-storetype','PKCS12','-keystore',key,'-alias','snow','-storepass:file',pwd,'-keypass:file',pwd,'-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=First Snow,OU=Independent XR')
from launcher import link
link(root,android,template,out)
def compile_vendor():
    (kit/'inspect/dex').mkdir(parents=True,exist_ok=True)
    with ZipFile(kit/'inspect/pico.aar') as z:
        (kit/'inspect/pico.jar').write_bytes(z.read('classes.jar'))
    run('d8','--release','--lib',android,'--min-api','29','--output',kit/'inspect/dex',kit/'inspect/pico.jar')
compile_vendor()
with ZipFile(out/'unsigned.apk','w') as z:
    with ZipFile(out/'spec.apk') as spec:
        put(z,'AndroidManifest.xml',spec.read('AndroidManifest.xml'))
        put(z,'resources.arsc',spec.read('resources.arsc'),store)
        for n in spec.namelist():
            if not n.startswith('res/') or n.endswith('/'): continue
            img=root/'pack'/'icons'/Path(n).name
            data=img.read_bytes() if n.endswith('.webp') and img.is_file() else spec.read(n)
            put(z,n,data,store if n.endswith(('.png','.webp')) else compress)
    with ZipFile(template) as base:
        for n in base.namelist():
            if n.endswith('/'):continue
            if n=='classes.dex' or n.startswith(('lib/arm64-v8a/','kotlin/','META-INF/services/')) or n.endswith(('.properties','.kotlin_module')):
                put(z,n,base.read(n))
    put(z,'classes2.dex',(kit/'inspect/dex/classes.dex').read_bytes())
    for name in ['pico','loader']:
        with ZipFile(kit/'inspect'/f'{name}.aar') as aar:
            for n in aar.namelist():
                if n.endswith('/'):continue
                if n.startswith('jni/arm64-v8a/') and n.endswith('.so'):put(z,'lib/'+n[4:],aar.read(n))
                if n.startswith('assets/') and n.endswith('.gdextension'):put(z,n,aar.read(n))
    with ZipFile(out/'base.zip') as game:
        assert 'project.binary' in game.namelist()
        for n in game.namelist():
            if n.endswith('/') or n=='.godot/extension_list.cfg':continue
            put(z,'assets/'+n,game.read(n),store if n.endswith(('.mp3str','.sample','.ctex','.oggstr','.dat','.bin')) else compress)
    put(z,'assets/.godot/extension_list.cfg',b'res://addons/godotopenxrvendors/plugin.gdextension\n')
    put(z,'assets/_cl_',encode(['--xr-mode','on','--immersive']))
run('zipalign','-P','16','-f','4',out/'unsigned.apk',out/'aligned.apk')
run('apksigner','sign','--ks',key,'--ks-key-alias','snow','--ks-pass','file:'+str(pwd),'--v4-signing-enabled','false','--out',out/'firstsnow.apk',out/'aligned.apk')
run('apksigner','verify','--verbose',out/'firstsnow.apk')
run('zipalign','-P','16','-c','4',out/'firstsnow.apk')
badge=sp.check_output(['aapt','dump','badging',out/'firstsnow.apk']).decode()
(out/'badging.txt').write_text(badge)
print('\n'.join(l for l in badge.splitlines() if l.startswith(('package:','launchable-activity:','native-code:','application:','uses-permission:'))))
assert 'art.firstsnow.noel' in badge and 'com.godot.game.GodotApp' in badge and 'arm64-v8a' in badge
print('PASSED',out/'firstsnow.apk')

