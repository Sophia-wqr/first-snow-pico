"""Validate the three published engine dependencies. Optionally accept archives the user has already obtained."""
from pathlib import Path
import sys,hashlib,os,zipfile
root=Path(__file__).resolve().parent
kit=Path(os.environ.get('XR_KIT',root/'xr-kit')).resolve()
kit.mkdir(exist_ok=True,parents=True)
(kit/'inspect').mkdir(exist_ok=True)
deps={
'android_release.apk':'0e876f4825096d6004e79b9003736f85a7ed0bd1a8bb8336db4fdce872247b51',
'inspect/pico.aar':'ee7c56b9f09e47924427129551dbf7d57c64e4a088e505802e8eb8761ef2cf37',
'inspect/loader.aar':'8495a9cb5f792d53effbee25825557227dee2192f15455fbd2214037d0d3b97c',
}
def save(out,data):
 if hashlib.sha256(data).hexdigest()!=deps[out]:
    raise ValueError('Unexpected version or checksum: '+out)
 dst=kit/out
 if not dst.exists():dst.write_bytes(data)
def member(file,name,out):
 with zipfile.ZipFile(file) as z:
    candidates=[n for n in z.namelist() if n.endswith('/'+name) or n==name]
    if len(candidates)!=1:raise ValueError(name)
    save(out,z.read(candidates[0]))
if len(sys.argv)==4:
 member(sys.argv[1],'android_release.apk','android_release.apk')
 member(sys.argv[2],'godotopenxr-pico-release.aar','inspect/pico.aar')
 save('inspect/loader.aar',Path(sys.argv[3]).read_bytes())
elif len(sys.argv)!=1:
 raise SystemExit('Usage: python3 prepare.py [templates.tpz godotopenxrvendorsaddon.zip openxr_loader_for_android.aar]')
for k,v in deps.items():
 path=kit/k
 if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest()!=v:
    raise SystemExit('Missing or mismatched: '+str(path)+'\nSee BUILD.md, step 1.')
 print('OK',v,k)

