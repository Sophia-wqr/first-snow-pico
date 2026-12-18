from pathlib import Path
import sys
v=sys.argv[1]
major,minor,tiny=[int(x) for x in v.split('.')]
num=str(major*10000+minor*100+tiny)
conf=Path('play/project.godot')
old=conf.read_text().split('config/version="')[1].split('"')[0]
o=Path('pack/AndroidManifest.xml').read_text().split('versionCode="')[1].split('"')[0]
for f in ['play/project.godot','play/script/night.gd','play/export_presets.cfg','pack/AndroidManifest.xml']:
 p=Path(f)
 p.write_text(p.read_text().replace('versionCode="'+o+'"','versionCode="'+num+'"').replace('version/code='+o+'\n','version/code='+num+'\n').replace('/version="'+old+'"','/version="'+v+'"').replace('version/name="'+old+'"','version/name="'+v+'"').replace('versionName="'+old+'"','versionName="'+v+'"').replace('SnowXR ready v'+old+' ','SnowXR ready v'+v+' '))
 print(f,old,v)

