"""Breath, close animal contact calls, sled skids and powder dispersal. Original procedural sound sources. Build with numpy + ffmpeg."""
from pathlib import Path
# Reuse common offline synthesis primitives, without synthesizing the other tracks.
exec(Path(__file__).with_name("foley.py").read_text().split("# Inhale through the nose")[0])
rng=np.random.default_rng(920762);R=rng.uniform
def mew(t, start, length, pitch):
    u=np.maximum(0,(t-start)/length)
    amp=np.where((u>=1)|(u<=0),0,np.sin(np.pi*np.minimum(1,u))**.66)*(1-.18*u)
    amp*=.81+.11*np.sin(2.1+tau*(2.47*u+.3*u*u))+.04*smooth(t,25)
    f=pitch*(.75+.32*bump(u,.29,.18,.49)-.19*bump(u,.91,.13,.18)+.014*np.sin(2+tau*(4.1*u+.1*u*u))+.008*smooth(t,38))
    ph=np.cumsum(f)*tau/sr
    voice=np.zeros_like(t)
    for k in range(1,12):
        c=k*f
        # Nasal resonance and the slender falling vowel of a fawn.
        reson=.68*bump(c,555+159*amp,180,250)+1.52*bump(c,1190+150*amp,215,230)+.5*bump(c,2240,290,380)
        voice+=np.sin(ph*k+.26*k*k)*reson/(k**.87)
    rasp=.15*noise(t,1270,.45)+.09*noise(t,510,.44)+.05*noise(t,2310,.46)
    return amp*(voice+rasp)+.058*bump(u,.82,.081,.13)*noise(t,673,.61)
for i in [1,2]:
    t=T(2.03)
    y=mew(t,.24,.584 if i==1 else .445,576 if i==1 else 545)
    if i==1:y+=.42*mew(t,1.08,.34,493)
    x=y+.053*noise(t,680,.7)*bump(t,.204,.105,.069)+.04*noise(t,499,.6)*bump(t,1.07,.16,.32)
    for d,g in [(.055,.082),(.089,.054),(.173,.038),(.252,.021)]:put(x,y,d,g)
    save('call'+str(i),x,-26,-10,.04,.13,3500)
t=T(1.22)
y=(noise(t,1300,.61)+.52*noise(t,3027,.54)+.8*noise(t,425,.53))*bump(t,.226,.076,.242)
for i in range(120):
    a=R(.12,.85)
    y+=R(.08,.53)*np.sin(t*tau*R(1300,3500))*bump(t,a,.001,R(.003,.029))
save("powder",y,-31,-12,.04,.15,4850)
t=T(2.68)
y=(.5*noise(t,157,.45)+noise(t,476,.53)+.5*noise(t,2027,.6))*(bump(t,.62,.19,.441)+.65*bump(t,1.26,.19,.17))*(.9+.16*smooth(t,17))
y+=.31*np.sin(tau*np.cumsum(325+28*np.cos(4*t)+4*smooth(t,30))/sr)*bump(t,1.35,.12,.095)
y+=bump(t,1.741,.026,.098)*(1.7*noise(t,118,.5)+.5*noise(t,839,.54))
save('brake',y,-27,-9,.08,.16,4400)
t=T(1.53)
x=1.32*bump(t,.24,.08,.18)*noise(t,200,.56)+.51*noise(t,665,.48)*bump(t,.25,.135,.31)
for i in range(5):
 a=.12+.15*i
 x+=.68*bump(t,a,.02,.035)*noise(t,1098,.49)
save("pow",x,-26,-10,.05,.14,4300)
Path('calls-report.txt').write_text('\n'.join(report)+'\n')
