"""White deer, synthetic foley. Run with NumPy and ffmpeg installed."""
from pathlib import Path
import os, wave, subprocess, re
import numpy as np
os.chdir(Path(__file__).resolve().parent)
sr=24000; tau=2*np.pi
rng=np.random.default_rng(9867)
R=rng.uniform
def T(s):return np.arange(round(s*sr))/sr
def noise(t,center,width):
    f=np.fft.rfftfreq(len(t),1/sr)
    amp=np.exp(-.5*(np.log2(np.maximum(f,.0001)/center)/width)**2)
    amp[(f<53)|(f>8000)]=0
    times=np.fft.irfft(np.fft.rfft(rng.normal(size=len(t)))*amp,n=len(t))
    return times/np.std(times)
def bed(t,center,width,amp):return noise(t,center,width)*amp
def bump(t,c,left,right):return np.exp(-.5*((t-c)/np.where(t<c,left,right))**2)
def env(t,a,d):return -np.expm1(-t/a)*np.exp(-t/d)
def fade(x,a=.001,z=.021):
    x=x.copy()
    for t,y in [(a,x),(z,x[::-1])]:
        n=min(len(x),round(sr*t));y[:n]*=np.sin(np.linspace(0,tau/4,n))**2
    return x
def put(x,y,at,amp=1.):
    i=round(at*sr)
    if i>=len(x):return
    n=min(len(y),len(x)-i)
    x[i:i+n]+=y[:n]*amp
def smooth(t,rate):
    n=max(3,round((t[-1]+.001)*rate))
    x=np.interp(t,np.linspace(0,t[-1],n),rng.normal(size=n))
    return x/x.std()
def soft(x,k):
    return np.tanh(x*k/x.std())
def meter(x):
    # pad only for the 400ms EBU analysis window
    if len(x)<sr*.401:x=np.pad(x,(0,round(sr*.41)-len(x)))
    r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar',str(sr),'-ac','1','-i','pipe:0','-af','ebur128=peak=true','-f','null','-'],input=x.astype('<f4').tobytes(),stderr=subprocess.PIPE,stdout=subprocess.DEVNULL)
    return float(re.findall(r'\bI:\s*([-\d.]+) LUFS',r.stderr.decode())[-1])
def save(name,x,target,peak,fadein=.002,fadeout=.027,cut=5800,loop=False):
    f=np.fft.rfftfreq(len(x),1/sr)
    x=np.fft.irfft(np.fft.rfft(x)*(1-np.exp(-(f/74)**6))/(1+(f/cut)**6),n=len(x))
    if not loop:x=fade(x,fadein,fadeout)
    x=x/np.max(np.abs(x));x*=10**(min(peak,target-meter(x))/20)
    pcm=np.rint(x*32767).astype('<i2')
    with wave.open(name+'.wav','wb') as out:
        out.setparams((1,2,sr,len(x),'NONE','not compressed'));out.writeframes(pcm.tobytes())
    with wave.open(name+'.wav','rb') as src:
        assert (src.getnchannels(),src.getsampwidth(),src.getframerate(),src.getnframes())==(1,2,sr,len(x))
        y=np.frombuffer(src.readframes(len(x)),dtype='<i2').astype(float)/32767
    assert np.max(np.abs(y))<.5
    if not loop: assert not y[0] and not y[-1]
    else: print("seam delta / typical",abs(y[-1]-y[0])/np.std(np.diff(y)))
    hi=np.fft.rfft(y)
    hi_share=np.sum(np.abs(hi[f>4500])**2)/np.sum(np.abs(hi)**2)
    s='%s %.3fs  %.1f LUFS  %.1f dBFS peak  %.1f dBFS rms  %.3f%% energy over 4.5 kHz'%(name,len(y)/sr,meter(y),20*np.log10(np.max(np.abs(y))),20*np.log10(np.sqrt(np.mean(y*y))),100*hi_share)
    print(s);report.append(s)
report=[]

# Inhale through the nose, a tiny pause, then a broad, warm unvoiced sigh.
t=T(1.92)
inward=bump(t,.249,.094,.067)*(.44+.038*smooth(t,30))
x=inward*(bed(t,390,.48,.75)+bed(t,815,.39,.85)+bed(t,1470,.53,.51)+bed(t,2200,.73,.16))
on=bump(t,.569,.047,.118)
flow=bump(t,.708,.091,.388)+.245*bump(t,1.047,.079,.231)
air=bump(t,.855,.158,.42)
chest=bed(t,158,.31,.58)+bed(t,272,.29,.68)
snout=bed(t,408,.37,.85)+bed(t,699,.39,.52)
vapour=bed(t,1120,.55,.48)+bed(t,1820,.53,.257)+bed(t,2511,.56,.116)
# Irregular pressure fluctuations, no pitched oscillator or steady vibrato.
pressure=(1+.061*smooth(t,33)+.039*smooth(t,71)+.056*smooth(t,9))
x+=pressure*((flow+.54*on)*chest+(.72*flow+.61*on)*snout+(.79*air+.36*on)*vapour)
x+=.185*bump(t,.554,.021,.081)*noise(t,493,.81)*np.maximum(.01,smooth(t,104)+.68)
x+=.103*bump(t,1.293,.137,.175)*noise(t,614,.59)
x=soft(x,.247)
save('sniff',x,-29,-12,.041,.203)

# One cloven hoof. A pair of close, dull contacts and snow grains settling.
t=T(.324)
x=0*t
for i,(at,amp) in enumerate(((.003,1.),(.0227,.67))):
    k=T(.166)
    click=noise(k,948,.72)*env(k,.0008,.0083)*.26
    click+=.58*env(k,.00063,.023)*np.sin(tau*(k*(293+39*i)+.57*(1-np.exp(-k/.0043))))
    click+=.18*env(k,.0007,.016)*np.sin(tau*k*(640-40*i))
    click+=.22*env(k,.001,.022)*noise(k,381,.37)
    put(x,click,at,amp)
x+=.81*np.sin(tau*(115*t+1.33*(1-np.exp(-t/.013))))*env(t,.0033,.032)
x+=.57*noise(t,273,.71)*env(t,.004,.046)
x+=.49*noise(t,1068,.78)*env(t,.003,.041)
x+=.28*noise(t,2489,.53)*env(t,.01,.062)
for i in range(100):
    at=R(.005,.248); k=T(R(.012,.037))
    g=noise(k,R(600,3100),.62)*env(k,.0008,R(.002,.0063))
    put(x,g,at,R(.087,.43)*np.exp(-at/.098))
x=soft(x,.134)
save('hoof',x,-31,-12.5,.0008,.046)

# Pursed-lip air stream with a shifting, bright mouth resonance.
t=T(1.1)
p=bump(t,.244,.103,.349)+.22*bump(t,.573,.142,.201)
p=p*(1+.042*smooth(t,41)+.082*smooth(t,12))
x=.54*noise(t,730,.57)+.54*noise(t,1265,.71)+.29*noise(t,2540,.74)
x+=.74*noise(t,1539,.24)*bump(t,.223,.109,.219)
x+=.73*noise(t,1105,.23)*bump(t,.554,.145,.241)
x+=.5*noise(t,817,.23)*bump(t,.793,.155,.159)
x+=.37*noise(t,289,.84)*bump(t,.217,.071,.216)
x*=p
x+=.12*noise(t,2200,.55)*bump(t,.079,.019,.048)
save('air',x,-30,-12,.045,.174,5000)

def new(s):return T(s)*0
TAU=tau
def thud(start,end,decay):
    t=T(6.5*decay)
    y=np.sin(TAU*(end*t+(start-end)*.013*(1-np.exp(-t/.013))))*env(t,.0015,decay)
    y+=.21*noise(t,182,.8)*env(t,.001,decay*1.7)
    return fade(y)
def dust(length, center, spread, number, grain=.01):
    x=new(length)
    for i in range(number):
        s=R(0,length*.985)
        t=T(R(.5,2)*grain*4)
        c=center*2**R(-spread,spread)
        g=noise(t,c,R(.34,1.2))*env(t,.00037,t[-1]/5.4)
        put(x,fade(g,.0001,.002),s,R(.1,1))
    return fade(x)
# Gloves close, then a soft swishing throw.
t=T(.54)
x=noise(t,380,1.)*np.exp(-((t-.109)/.062)**2)
x+=.44*noise(t,1450,.8)*np.exp(-((t-.074)/.037)**2)+.63*noise(t,145,.56)*np.exp(-((t-.15)/.075)**2)
x+=.29*np.sin(TAU*(525*t-510*t*t))*np.exp(-((t-.113)/.071)**2)
put(x,dust(.07,1860,.82,15),0,.21)
save('throw',x,-31,-13)

# Dense snow compresses at impact, then detaches in separate grains.
t=T(.88)
x=.7*noise(t,344,.83)*env(t,.0015,.057)+.54*noise(t,1300,.76)*env(t,.0041,.093)
x+=.28*noise(t,3800,.58)*env(t,.0034,.053)
put(x,thud(254,97,.071),.003,1.37)
x+=dust(.88,2300,.95,228,.006)*env(t,.002,.183)*.51
put(x,dust(.11,1000,1.,18,.009),.079,.26)
save('hit',soft(x,.186),-27,-10)

# Winter air, closed periodic spectra. All wind motions turn an integer number of times.
for name,length,LU in [('wind',16,-40),('rush',8,-34)]:
    t=T(length); a=tau*t/length
    if name=='wind':
        x=(.56+.15*np.cos(2*a)+.102*np.sin(5*a))*noise(t,167,.66)
        x+=(.45+.18*np.cos(3*a)+.077*np.sin(7*a))*noise(t,384,.69)
        x+=(.147+.065*np.sin(5*a)+.049*np.cos(9*a))*noise(t,1390,.87)
        x+=(.071+.046*np.cos(3*a))*noise(t,390,.11)
    else:
        x=(.87+.19*np.sin(2*a)+.128*np.cos(3*a))*noise(t,211,.9)
        x+=(.48+.14*np.sin(3*a)+.123*np.cos(7*a))*noise(t,670,.81)
        x+=(.18+.07*np.cos(5*a)+.05*np.sin(11*a))*noise(t,1930,.71)
        x+=.102*noise(t,784,.12)*(.89+.34*np.sin(a))
    save(name,x,LU,-18,loop=True)
# Mittens pull powder towards the palm. Compressed ice creaks under the fingers.
t=T(.72)
x=(.86*noise(t,437,.83)+.43*noise(t,1498,.74)+.18*noise(t,3420,.62))*(bump(t,.119,.058,.091)+.87*bump(t,.35,.054,.103))
x+=.36*noise(t,650,.26)*bump(t,.383,.018,.033)
x+=.69*dust(.72,2184,.94,168,.005)*(bump(t,.14,.069,.087)+bump(t,.34,.046,.088))
put(x,thud(242,117,.032),.355,.85)
save('scoop',soft(x,.245),-29,-12,.017,.079)
# A folded letter is drawn from an envelope, cracks at its crease, opens and settles.
t=T(1.48)
x=(.53*noise(t,1340,.64)+.49*noise(t,3020,.78)+.26*noise(t,696,.54))*bump(t,.214,.101,.143)
x+=.396*dust(1.48,1870,1.02,311,.0038)
x*=bump(t,.182,.1,.16)+.67*bump(t,.596,.053,.132)+.34*bump(t,1.037,.176,.104)
for at,c,amp in [(.043,1510,.48),(.275,2590,.4),(.441,850,.35),(.473,3360,.96),(.481,1357,1.26),(.539,3158,.49),(.592,2246,.33),(.948,831,.66),(1.149,1887,.37)]:
    k=T(.192)
    y=(noise(k,c,.61)+.28*noise(k,3229,.57))*env(k,.00091,R(.011,.027))
    put(x,y,at,amp)
for at,amp in [(.459,.98),(.831,.741),(1.164,.21)]:
    k=T(.246)
    y=.49*noise(k,430,.57)+.69*noise(k,1851,.62)+.45*noise(k,2522,.73)
    put(x,y*env(k,.021,.044)*(1+.29*smooth(k,49)),at,amp)
save('paper',soft(x,.212),-28,-12,.011,.125)
# Fine powder scatters from the palm.
t=T(1.32)
x=(noise(t,631,.87)+.48*noise(t,2212,.91))*env(t,.019,.153)
x+=.72*dust(1.32,1871,1.1,469,.0067)*env(t,.054,.303)
x+=.14*noise(t,4227,.48)*bump(t,.179,.088,.213)
for i,m in enumerate((84,91,88)):
    k=T(.87)
    put(x,np.sin(tau*440*2**((m-69)/12)*k)*env(k,.011,.113),.061+.104*i,.12-.022*i)
save('release',x,-28,-12,.005,.158)
# A single suspended, small bronze bell, then a separate pure, tunable E5 key.
for name,length,h in [('bell',1.6,783.99),('note',1.9,659.2551)]:
    t=T(length);x=t*0
    if name=='bell':
        partials=[(.501,.21,.227),(1,.718,.262),(1.004,.27,.218),(1.499,.237,.143),(2.02,.17,.11),(2.61,.092,.084),(3.008,.061,.061),(3.91,.044,.041)]
    else:
        partials=[(1,.92,.336),(1.0019,.157,.31),(2.001,.179,.138),(3.002,.062,.095),(4.001,.045,.081),(5.374,.077,.042)]
    for r,a,d in partials:
        x+=a*np.sin(tau*r*h*(t+.0001*(1-np.exp(-t/.021)))+R(-.34,.34))*env(t,.0036,d)
    x+=.08*(noise(t,550,.81)+.68*noise(t,1570,.94))*env(t,.0011,.009)
    ir=noise(t,1140,1.29)*env(t,.071,.231);ir[:641]=0
    z=np.fft.irfft(np.fft.rfft(x,2*len(t))*np.fft.rfft(ir,2*len(t)))[:len(t)]
    x+=.223*z*x.std()/z.std()
    save(name,x,-27 if name=='bell' else -25,-11,.0008,.122)
Path('foley-levels.txt').write_text('\n'.join(report)+'\n')
