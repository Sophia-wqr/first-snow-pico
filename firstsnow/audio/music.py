"""White Christmas Eve | a four-part score with a stereo powder cascade.
Original synthesis and arrangement of J. Pierpont's Jingle Bells (1857).
Run foley.py first, then music.py, with Python + numpy, FFmpeg + libmp3lame.
"""
import os,re,subprocess,wave
from pathlib import Path
import numpy as np
os.chdir(Path(__file__).resolve().parent)
sr=44100; tau=np.pi*2; rng=np.random.default_rng(783448); R=rng.uniform
def T(s):return np.arange(round(sr*s))/sr
def f(n):return 440*2**((n-69)/12)
def env(t,a,d):return -np.expm1(-t/a)*np.exp(-t/d)
def fade(x,a,z):
    y=x.copy()
    for s,q in ((a,y),(z,y[::-1])):
        k=min(len(y),round(s*sr));q[:k]*=np.sin(np.linspace(0,tau/4,k))**2
    return y
def noise(t,c,w):
    h=np.fft.rfftfreq(len(t),1/sr);g=np.exp(-.5*(np.log2(np.maximum(h,1)/c)/w)**2)
    g[(h<42)|(h>15900)]=0
    y=np.fft.irfft(np.fft.rfft(rng.normal(size=len(t)))*g,n=len(t))
    return y/y.std()
def wav(name,rate=1.):
    with wave.open(name+'.wav','rb') as h:
        y=np.frombuffer(h.readframes(h.getnframes()),dtype='<i2').astype(float)/32768
        return np.interp(np.arange(0,len(y),h.getframerate()*rate/sr),np.arange(len(y)),y)
def session(sec):
    global mix,send,t
    t=T(sec);mix=np.zeros((2,len(t)));send=np.zeros_like(mix)
def put(s,y,v=1,p=0,r=.25):
    i=round(s*sr)
    if i<0:y=y[-i:]; i=0
    L=min(len(y),len(t)-i)
    if L<=0:return
    for k,m in enumerate((1-p,1+p)):
        a=y[:L]*(v*np.sqrt(m*.5))
        mix[k,i:i+L]+=a
        if r:send[k,i:i+L]+=a*r
def room(rt):
    u=T(rt); n=2**(len(t)+len(u)-2).bit_length()
    for k in range(2):
        ir=(noise(u,963,1.47)+.57*noise(u,3230,.81)*np.exp(-u/.236))*env(u,.062,rt/6)
        ir[:round(sr*.023)]=0;ir/=np.sqrt(np.sum(ir*ir))
        for d in [.027,.043,.054,.089,.123,.159]:ir[round(sr*(d+R(-.003,.003)))]+=R(.12,.31)
        src=send[k]*.79+send[1-k]*.21
        z=np.fft.irfft(np.fft.rfft(src,n)*np.fft.rfft(ir,n),n)[:len(t)]
        mix[k]+=z*src.std()/max(1e-9,z.std())
def meter(x):
    msg=subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar',str(sr),'-ac','2','-i','pipe:0','-af','ebur128=peak=true','-f','null','-'],input=x.T.astype('<f4').tobytes(),stderr=subprocess.PIPE,stdout=subprocess.DEVNULL).stderr.decode()
    return float(re.findall(r'\bI:\s*([-\d.]+) LUFS',msg)[-1]),float(re.findall(r'Peak:\s*([-\d.]+) dBFS',msg)[-1])
report=[]
def export(name,level,ceiling,rt,decay,drive=.27):
    room(rt)
    output=np.tanh(mix*drive/max(mix.std(),.00001))
    for x in output:x[:]=fade(x,.008,decay)
    if name=='ride':
        output[:,:18*sr]*=fade(np.ones(18*sr),.014,.161)
        output[:,18*sr:20*sr]=0
        output[:,20*sr:]*=np.interp(t[20*sr:],[20,42,45.5,48],[1,1,.65,0])
    lu,pk=meter(output); output*=10**(min(ceiling-pk,level-lu)/20)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','pipe:0','-codec:a','libmp3lame','-b:a','224k','-write_xing','1',name+'.mp3'],input=output.T.astype('<f4').tobytes(),check=True)
    raw=subprocess.check_output(['ffmpeg','-loglevel','error','-i',name+'.mp3','-f','f32le','pipe:1'])
    data=np.frombuffer(raw,dtype='<f4').reshape(-1,2).T
    lu,pk=meter(data)
    assert data.shape==mix.shape and np.max(np.abs(data))<.99
    rep=f'{name} {len(t)/sr:.3f}s  {lu:.1f} LUFS  {pk:.1f} dBTP   stereo correlation {np.corrcoef(data)[0,1]:.3f}'
    print(rep,flush=True);report.append(rep)
    if name=='ride':
        for a,b in [(0,10),(10,18),(18.025,19.975),(20,42),(42,48)]:
            part=data[:,round(a*sr):round(b*sr)]
            result=f'{a:g}–{b:g} s RMS {20*np.log10(max(part.std(),1e-9)):.2f} dBFS'
            print(result);report.append(result)
            if a==18.025:assert np.max(np.abs(part))<1e-5

# Powder moves from outer branches to the listener. A large wave followed by near silence.
session(5)
for k in (-1,1):
    a=t
    gain=np.interp(a,[0,.51,1.29,2.05,2.6,3.25,3.5,3.89,4.28,4.56,5],[0,.052,.178,.34,.67,.8,1,.73,.12,.02,0])
    gain*=.9+.08*np.sin(a*7.84+k)+.06*np.sin(a*15.7+1.2*k)
    wash=.53*noise(a,822,.91)+.36*noise(a,2412,.76)+.51*noise(a,271,.93)+.358*noise(a,121,.57)
    put(0,gain*wash,.54,k*.844,.21)
for i in range(153):
    s=R(.05,4.38);u=T(R(.028,.365))
    grain=noise(u,R(1033,4377),.79)*env(u,R(.0008,.0045),u[-1]/6)
    put(s,grain,R(.033,.34)*(.41+s*.202),R(-1,1),.38)
for i in range(19):
    s=R(1.03,4.11)
    put(s,wav('hit',R(.56,1.29)),R(.397,1.36),np.sin(s*7.22),.213)
for i,n in enumerate([88,91,86,88,84,79]):
    put(.213+i*.274,wav('note',f(n)/f(76)),.285-i*.022,(-1)**i*.58,.59)
export('fall',-23,-7,1.27,.398,.199)

# Soft felt piano. Two partially coupled strings, pluck transient and quiet damper.
def piano(s,n,v,p=0,d=.421,harp=False):
    u=T(d*5.33)
    h=f(n)*R(.99963,1.00037)
    ph=tau*h*(u+.000142*(1-np.exp(-u/.01)))
    y=0*u
    for j,a in enumerate([1.,.379,.191,.094,.052,.034,.019],1):
        z=ph*j*np.sqrt(1+.00012*j*j)
        y+=a*(np.sin(z+.224*j)+.359*np.sin(z*1.0021-.47))*env(u,.0026,d/j**.694)
    y+=.077*noise(u,1040,.84)*env(u,.00091,.012)
    if harp:y+=.184*np.sin(ph*4.051)*env(u,.0018,.086)
    put(s,fade(y,.0009,.079),v,p,.355)
def bell(s,n,v,p):
    put(s,wav('note',f(n)/f(76)),v,p,.235)
# Bowed desk pairs. Slow detuning, independent vibrato, bow change, dark wood modes.
def strings(s,n,v,p,length,vel=1.):
    u=T(length+.273)
    for i in (-1,1):
        h=f(n)*(1+i*R(.0013,.0038))
        phase=tau*h*(u+.000162*np.sin(tau*u*R(4.32,5.34)+R(0,6))+.000157*np.sin(tau*.65*u))
        phase+=R(0,tau)
        y=0*u
        for j in range(1,12):
            body=.74+.64*np.exp(-((h*j-426)/194)**2)+.385*np.exp(-((h*j-1332)/353)**2)
            y+=np.sin(j*phase)*body/(j**1.27*(1+(j*h/2827.)**3))
        y+=.016*noise(u,2260,.79)
        y*=.784+.172*np.sin(u/length*np.pi)+.045*np.sin(u*5.4+R(0,tau))
        y=fade(y,min(.263,.28*length)/vel,min(.511,.49*length))
        put(s+R(.001,.016),y,v*.647,p+i*.139,.394)
def choral(s,notes,length,v):
    for j,n in enumerate(notes):strings(s,n,v*R(.89,1.06),-.515+j*.327,length)
def celeste(s,n,v):
    bell(s,n,v,-.101)
    piano(s+.005,n-12,v*.17,.184,.33,True)
def shimmer(s,v,p):
    u=T(.34)
    y=u*0
    for j in range(8):
        k=R(1080,4830)
        y+=np.sin(tau*k*u)*env(np.maximum(u-R(.001,.051),0),.0013,R(.016,.047))/(1+k/2140)
    put(s,fade(y,.0006,.051),v,p,.32)
session(5)
for i,b in enumerate([.089,.561,1.051]):celeste(b,76,[.94,.79,1.01][i])
choral(1.039,[48,55,59,64],2.49,.039)
for i,n in enumerate([48,55,62,67,72]):piano(1.049+i*.082,n,.104-i*.011,.37-i*.154,.552)
shimmer(1.062,.034,.55)
bell(2.223,84,.21,.5)
export('fawn',-25,-8,2.1,1.229,.204)

# 8 bars of four, classic 32-beat chorus. Dotted articulations for the answer phrases.
A=[(0,76),(1,76),(2,76)]
B=[(0,76),(1,79),(2,72),(3,74)]
C=[(0,77),(1,77),(2,77),(3,77)]
D=[(0,77),(1,76),(2,76),(2.51,76),(3,76)]
# Half-beat score, expanded for the orchestra. Four beats per bar.
score=[A+A[:0],A,B,[(0,76)],C,D,[(0,76),(1,74),(2,74),(3,76)],[(0,74),(2,79)],
       A,A,B,[(0,76)],C,D,[(0,79),(1,79),(2,77),(3,74)],[(0,72)]]
changes=[(36,[48,55,60,64]),(35,[47,55,59,64]),(33,[48,52,55,60]),(36,[46,52,55,60]),
         (41,[48,53,57,60]),(40,[48,52,55,60]),(38,[48,53,57,62]),(31,[47,53,55,62]),
         (36,[48,55,59,64]),(35,[47,55,59,64]),(33,[48,52,55,60]),(36,[46,52,57,60]),
         (41,[48,53,57,60]),(40,[48,52,55,60]),(31,[47,53,57,62]),(36,[48,55,60,64])]
session(20)
beat=60/108
for m,(root,notes) in enumerate(changes):
    s=.108+m*2*beat
    held=2*beat+.23 if m<15 else 2.094
    piano(s,root,.128 if m<8 else .161,-.083,.449 if m!=15 else .71)
    if m>0:choral(s-.108,notes,held,.038 if m<7 else .055)
    if m>7:strings(s-.101,root,.092,.139,held)
    for j,(b,n) in enumerate(score[m]):
        pos=s+beat*b*.5+R(-.009,.009)
        vel=[.945,.79,.881,.759,.662][j]*R(.977,1.03)
        celeste(pos,n,vel)
        if m>=8:strings(pos,n-12,.061,-.25,.288 if len(score[m])>1 else .862,2.15)
    if m in (1,4,5,8,10,12,13,14):shimmer(s+beat,.035,.53)
    if m not in (7,15):
        for j,k in enumerate([1,2,3]):
            piano(s+(j+1)*beat*.5+R(-.011,.011),notes[k]+(12 if m>7 and j%2 else 0),[.084,.066,.058][j],.37,.196,True)
for m,notes in [(3,[67,69,70,72]),(7,[59,62,67]),(11,[64,67,69,72]),(15,[60,64,67,72,76,79,84])]:
    for j,n in enumerate(notes):piano(.108+(2*m+.346)*beat+j*.153,n,.079,.488-j*.14,.37,True)
bell(17.823,84,.29,.39)
export('light',-22,-7,2.363,.991,.222)

session(10)
choral(.019,[48,55,59,64],3.39,.026)
for j,n in enumerate([48,55,59,64,67]):piano(.113+j*.307,n,.081-j*.004,.33-j*.18,.619)
for j,s in enumerate([1.017,1.667,2.426]):
    celeste(s,76,[.596,.54,.719][j])
for j,n in enumerate([41,53,57,60]):piano(3.582+j*.126,n,.068,-.31+j*.21,.513)
choral(3.339,[41,53,57,60],1.74,.024)
choral(5.163,[48,55,60,64],2.72,.028)
for i,n in enumerate([36,48,55,60,64,67,72]):
    piano(5.214+i*.123,n,.071-i*.004,.415-.139*i,.619)
bell(6.34,84,.25,-.22)
export('end',-26,-9,2.514,1.39,.178)

# SLEIGH / 129 bpm. Hand-programmed 12 bar flight.
# Start with two actual hoofbeats and progressively fold the landing into each kick.
session(48)
def kick(s,v):
    u=T(.423)
    y=np.sin(tau*(49*u+1.381*(1-np.exp(-u/.019))+.283*(1-np.exp(-u/.0031))))*env(u,.0017,.131)
    y=np.tanh(1.86*y)
    y+=.128*noise(u,1929,.91)*env(u,.00041,.0063)
    y+=.213*noise(u,455,.68)*env(u,.00091,.014)
    put(s,fade(y,.0004,.058),v,0,.041)
def clap(s,v):
    u=T(.279)
    y=noise(u,1273,.972)*env(u,.0015,.053)
    for a in [.006,.013,.023]:
        y+=.55*noise(u,2185,.83)*env(np.maximum(u-a,0),.00064,.009)
    y+=.58*np.sin(tau*182*u)*env(u,.0019,.065)
    put(s,fade(y,.0007,.059),v,.082,.229)
def hat(s,v,p,l=.027):
    u=T(l*6)
    y=noise(u,7720,.51)+.267*noise(u,4180,.69)
    y+=.31*np.sin(tau*6532*u)*np.sin(tau*2071*u)+.211*np.sin(tau*7711*u)*np.sin(tau*1352*u)
    put(s,fade(y*env(u,.00078,l),.00026,.025),v,p,.15)
def growl(s,n,d,v,p):
    u=T(d+.061)
    ph=tau*f(n)*(u+.00071*(1-np.exp(-u/.017)))
    y=np.sin(ph)+.36*np.sin(2*ph)+.212*np.sin(3*ph)*np.exp(-u/.147)+.078*np.sin(ph*4)
    y=np.tanh(y*1.39)*env(u,.0047,.536)
    put(s,fade(y,.003,.079),v,p,.029)
def spark(s,n,d,v,p):
    u=T(d+.061)
    ph=tau*f(n)*u
    y=np.sin(ph)+.43*np.sin(2.008*ph)+.24*np.sin(3*.999*ph)+.196*np.sin(4*ph)
    y*=env(u,.0031,.119)
    put(s,fade(y,.0018,.086),v,p,.224)
def lead(s,n,d,v):
    u=T(d+.143)
    # Three softly detuned almost-saw oscillators; filter closes as the note decays.
    for det,p in [(.996,-.41),(1.004,.41),(1,0)]:
        ph=tau*f(n)*u*det+R(-.174,.174)
        y=np.sin(ph)+.373*np.sin(2*ph)+.193*np.sin(3*ph)+.139*np.sin(4*ph)*np.exp(-u/.116)
        y+=(.096*np.sin(5*ph)+.083*np.sin(6*ph)+.058*np.sin(7*ph))*np.exp(-u/.078)
        y+=.104*np.sin(ph*.5)
        y*=env(u,.0053,.248)
        put(s,fade(y,.0014,.149),v*.482,p,.279)
def sweep(s,d,v):
    u=T(d)
    for k in (-1,1):
        y=noise(u,1250,.98)*(1-u/d)+noise(u,5950,.73)*(u/d)+noise(u,3460,1.154)*.47
        y+=.084*np.sin(tau*129*d/np.log(8)*np.exp(u/d*np.log(8)))
        y*=(u/d)**1.79
        put(s,fade(y,.033,.046),v,.679*k,.167)
def comet(s,v):
    for k in (-1,1):
        u=T(2.741)
        y=noise(u,6116,.82)*env(u,.0023,.387)+.323*noise(u,437,.976)*env(u,.016,.511)
        put(s,fade(y,.0007,.107),v,k*.726,.387)
def hoof(s,v,p):
    put(s,wav('hoof',R(.902,1.127)),v,p,.216)
    put(s+.044,wav('scoop',R(1.38,1.53)),v*.169,p,.18)
s=.096
for i,step in enumerate([1.182,1.074,.96,.862,.796,.724,.653,.589,.563,.548,.539,.524,.502,.484]):
    frac=s/10
    hoof(s,1.787+frac*.76,-.38+frac*.293)
    hoof(s+step*.31,1.32+frac*.5,.419-frac*.28)
    if i and i%3==1:put(s+.043,wav('bell'),.435,-.31,.363)
    if i>3: kick(s,.074+.086*frac)
    if i>6:hat(s+step*.52,.023,.32)
    s+=step
for j,pos in enumerate([1.459,3.815,6.438,8.253]):
    choral(pos,[48,55,59,64] if j%2==0 else [45,52,55,60],2.271,.009+.003*j)
    bell(pos+.028,[76,76,76,79][j],.293,.37*(-1)**j)
for j in range(16):
    s=10+j*.5
    amt=j/16.
    if j<15:kick(s,.208+.091*amt)
    hoof(s,1.806,-.19)
    if j<14:growl(s+.241,[33,29,36,31][j//4],.204,.127+.044*amt,0)
    hat(s+.25,.041+.023*amt,.33)
    if j%2:clap(s,.057+.05*amt)
    if j>=8:
        divisions=[2,2,2,2,2,4,4,6][j-8]
        for ii in range(divisions):clap(s+ii*.5/divisions,.047+.06*amt)
    notes=[[60,64,67,72],[60,65,69,72],[60,64,67,72],[59,62,67,74]][j//4]
    for k in range(3):
        spark(s+.123*k,notes[(j+k)%4],.126,.052+.029*amt,.463*(-1)**k)
    if j<12:
        bell(s,[76,76,76,79][j%4],.36,-.16)
sweep(10.1,7.862,.091)
# First build tails stop dead at 18; the room is gated by export().
# Flight score; kicks, hats and bass are added after the harmony sidechain.
q=60/129
for j in range(24):
    # A reprise of the head, then a four-bar cadence.
    idx=j if j<16 else [0,1,2,3,12,13,14,15][j-16]
    s=20+j*2*q
    root,notes=changes[idx]
    choral(s,notes,q*2+.153,.047 if j<15 else .063)
    for b,n in score[idx]:
        pos=s+b*.5*q
        strength=.92 if b==0 else .81
        d=q*(.93 if len(score[idx])==1 else .41)
        lead(pos,n-12,d,.209*strength)
        bell(pos+.008,n,.848*strength,-.178)
        if j>=8:spark(pos+.005,n,d,.075,.23)
        if len(score[idx])==1:
            bell(pos+.752*q,n,.324,.409)
            bell(pos+1.476*q,n,.179,-.43)
    for k in range(8):
        if (k==0 or k==4) or (j%4==3 and k>4):continue
        n=notes[[0,2,1,3,0,1,3,2][k]]+12
        spark(s+q*k*.25,n,.114,.075+(.023 if k in (2,6) else 0),(-1)**k*.409)
    if j in (7,15,23):sweep(s,.843,.078)
phase=np.maximum(t-20,0)%q
duck=.244+.756*(1-np.exp(-phase/.087))
duck[(t<20)|(t>=42.261)]=1
mix*=duck;send*=duck
for i in range(48):
    j=i//2;idx=j if j<16 else [0,1,2,3,12,13,14,15][j-16]
    s=20+i*q
    root=changes[idx][0]
    if root>=37:root-=12
    if i not in (15,31,47):kick(s,.617 if i%4==0 else .559)
    if i%2==1 and i<47:clap(s+.007,.177)
    if i%4==0:shimmer(s,.069,-.414)
    if i<47:
        growl(s+q*.424,root,.184,.323,0)
        if i%2==0:growl(s+.768*q,root+12,.093,.162,-.082)
        if i>15:growl(s+q*.241,root,.094,.159,.022)
        hat(s+q*.5,.132,.246,.061)
        hat(s+q*.264,.056,-.448,.024)
        if i%2==1:hat(s+q*.766,.064,-.26,.018)
    if i in (15,31):
        clap(s+.242,.093);clap(s+.354,.117)
    if i in (0,16,32):comet(s,.135)
    if i in (6,14,22,30,38):
        hoof(s+.317,1.24,-.536);hoof(s+.432,1.034,.36)
comet(42.116,.078)
choral(42.09,[48,55,60,64],3.409,.058)
for j,n in enumerate([36,48,55,60,64,67,72]):
    piano(42.193+j*.122,n,.128-j*.008,.416-.132*j,.76)
for j,pos in enumerate([43.174,43.724,44.455]):bell(pos,76,.751-j*.104,.142*(-1)**j)
export('ride',-20,-6,1.603,1.287,.213)
Path('music-levels.txt').write_text('\n'.join(report)+'\n')
