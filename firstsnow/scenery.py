"""Additional sets, executed within atelier.py. Y-up metres."""
coll=new_collection('02   ·   Hand woven    |    the sleigh')
basket=add('01 · Osier',p=(-3,.95,0))
model('basket',basket)
# Long, slightly flared ellipse. Only one original lives in the working scene.
def weave(t,h,offset):
 return ((.175+h*.16+offset)*sin(t),h,(.262+h*.15+offset)*cos(t))
for i in range(26):
 a=tau*i/26
 arc('Rib',basket,'a9552d',[weave(a,y,0) for y in [0,.078,.137,.214]],.008,5)
for i in range(9):
 h=.014+i*.022
 arc('Braided osier',basket,['cd773e','ecac63','d89354'][i%3],[weave(tau*k/104,h+.002*sin(k*pi/4),.007*cos(k*pi/4+i*pi)) for k in range(104)],.0102,5,True)
for i in [-1,1]:
 arc('Braid · rim',basket,'e1ac62' if i>0 else '8e482e',[weave(a*tau/112,.212+i*.005*sin(a*pi/2),i*.005*cos(a*pi/2)) for a in range(112)],.011,6,True)
oval('Basket base',basket,'613236',(0,.005,0),(.177,.012,.26),16,5)
for i in [-1,1]:
 arc('Leather clip',basket,'9d2330',[(0,.154,i*.299),(0,.224,i*.304),(0,.235,i*.279),(0,.175,i*.263)],.029,7)
 oval('Rivet',basket,'f4b562',(0,.174,i*.329),(.012,.012,.005),8,5)
powder=add('02 · Powder',None,basket) # separate anchor to animate the level
model('powder',powder)
oval('One handful',powder,'d4e5ff',(0,.193,0),(.194,.079,.292),20,10)
for i in range(15):
 a=tau*i/15
 oval('Scattered grains',powder,'f4f9ff',(.143*sin(a),.237+.009*sin(7*a),.213*cos(a)),(.04,.027+.024*(i%3)/2,.051),8,6)
for i in range(4):
 oval('Snowball',powder,'fbfcff',(.073*cos(1.7*i),.246+.023*i,.117*sin(2*i)),(.073,.062,.081),11,7)
coll=new_collection('03   ·   Across the ridge    |    spruce shutters')
win=add('Porcelain and louver',p=(4.,0,0))
model('porch',win)
# A late nineteenth century arch by the high valley. Open shutters catch rim light.
for j in [-1,1]:
 cuboid('Jamb',win,'edb77b',(j*.738,.995,.048),(.108,1.827,.164),.011)
 cuboid('Moulding',win,'ffd99f',(j*.804,.979,.102),(.044,1.837,.1),.009)
 cuboid('Capital',win,'e1a876',(j*.76,1.776,.097),(.207,.122,.208),.013)
 cuboid('Patina',win,'1f4a55',(j*1.059,1.07,.072),(.451,1.53,.136),.018)
 for q in [-1,1]:
  cuboid('Green shutter edge',win,'24646a',(j*1.06+.188*q,1.07,.154),(.051,1.53,.046),.006)
 for k in range(13):
  o=cuboid('Louvre',win,'377073' if k%2 else '397579',(j*1.06,.414+.107*k,.161),(.344,.077,.047),.005)
  o.rotation_euler[0]=-.366
 for y in [.44,1.681]:
  cuboid('Forged hinge',win,'252d40',(j*.917,y,.219),(.217,.044,.044))
  oval('Brass pin',win,'d2af67',(j*.992,y,.244),(.012,.012,.009),8,5)
for r,thick,c,z in [(.762,.082,'dea26c',.042),(.84,.038,'ffdea3',.078),(.677,.027,'633639',.114)]:
 arc('Arched lime',win,c,[(cos(k*pi/26)*r,1.823+r*sin(k*pi/26),z) for k in range(27)],thick,7)
arc('Seal',win,'f4ce91',[(0,2.49,.132,.091),(0,2.73,.132,.136)],n=4,sm=False)
for k in range(1,6):
 a=pi*k/6
 arc('Fan light',win,'824849',[(0,1.818,.012),(.66*cos(a),1.82+.66*sin(a),.012)],.018,6)
arc('Mullion',win,'814445',[(-.693,1.814,.025),(.693,1.814,.025)],.034,6)
# A soft amber room whose luminance is controlled in the game, isolated from its trim.
light=add('The room',None,win);model('room',light)
cuboid('Lamp shade',light,'ffcf79',(0,1.038,-.132),(1.43,1.59,.093))
v=[(0,1.814,-.085)]+[(.7*cos(i*pi/24),1.818+.7*sin(i*pi/24),-.086) for i in range(25)]
shape('Transom',light,'ffebbd',v,[(0,i+1,i+2) for i in range(24)],False,False)
for j in [-1,1]:
 cuboid('Drapery',win,'b95736',(j*.617,1.13,-.016),(.174,1.468,.099),.023)
 arc('Tied linen',win,'e58244',[(j*.506,1.781,.055,.142),(j*.523,1.594,.066,.146),(j*.601,1.056,.05,.062),(j*.532,.402,.044,.132)],n=8)
 arc('Tie',win,'f4b562',[(j*.66,1.056,.115),(j*.539,1.056,.115)],.018,5)
cuboid('Sill',win,'eabd88',(0,.384,.163),(1.83,.167,.52),.02)
cuboid('Line',win,'935642',(0,.291,.25),(1.672,.068,.245),.014)
ledge=add('First dusting',None,win,(0,.47,.277));model('ledge',ledge)
for k in range(7):
 oval('Snow on sill',ledge,'deeaff',(-.747+k*.251,.006,.032*cos(k*3)),(.157,.038+.023*sin(k),.106),10,6)
# Separate writing hand so the child can reach up, catch a flake, and wave.
coll=new_collection('04   ·   A child waiting for the snow')
child=add('Waiting',None,win,(.017,.38,.075));model('kid',child)
oval('Duffle',child,'c34039',(0,.249,.095),(.238,.36,.166),14,8)
oval('Knitted scarf',child,'146069',(0,.492,.111),(.225,.072,.183),16,7)
arc('Scarf end',child,'207474',[(-.085,.48,.253,.063),(-.13,.355,.261,.072),(-.097,.212,.275,.063)],n=6)
for i in range(3):
 oval('Horn button',child,'fad381',(.042,.346-i*.121,.259),(.016,.016,.009),8,5)
oval('Jackdaw hair',child,'382235',(0,.721,.104),(.225,.235,.205),18,13)
oval('Cheeks',child,'ffa96f',(0,.68,.19),(.191,.195,.161),18,12)
for s in [-1,1]:
 oval('Ear',child,'ff9568',(s*.178,.672,.157),(.05,.063,.043),9,6)
 oval('Rosy',child,'ec7650',(s*.114,.628,.308),(.042,.022,.013),9,6)
 oval('Ink',child,'221b2b',(s*.074,.692,.336),(.017,.024,.011),10,6)
 oval('A reflection',child,'fff8dc',(s*.075-.004,.701,.347),(.004,.004,.004),6,4)
 arc('Brow',child,'542c29',[(s*.049,.745,.334,.0045),(s*.075,.756,.326,.0067),(s*.102,.749,.308,.0021)],n=5)
 oval('Fringe',child,'362736',(s*.119,.806,.266),(.096,.056,.065),11,7,s*.44)
oval('Nose',child,'f7915e',(0,.654,.353),(.016,.017,.013),8,5)
arc('Smile',child,'6e2d32',[(-.044,.611,.337,.0037),(-.02,.597,.339,.006),(0,.594,.34,.006),(.02,.597,.339,.006),(.044,.611,.337,.0037)],n=6)
oval('Felt',child,'bd2d36',(-.019,.921,.117),(.222,.167,.225),16,9,.11)
oval('Wool',child,'ffdfac',(0,.87,.139),(.244,.061,.242),18,8,-.056)
oval('Pompon',child,'fff0d5',(-.126,1.08,.108),(.077,.072,.076),11,7)
arc('Sleeve on the sill',child,'a92638',[(-.173,.348,.108,.095),(-.25,.253,.182,.089),(-.288,.128,.274,.079)],n=10)
oval('Mitten',child,'20808a',(-.289,.148,.336),(.085,.072,.104),10,7)
wave=add('The first snow',None,child,(.178,.374,.145));model('wave',wave)
arc('Reach',wave,'c73034',[(0,0,0,.098),(.12,.053,.12,.091),(.185,.245,.168,.068)],n=10)
oval('Cuff',wave,'ffe8c6',(.184,.242,.17),(.082,.042,.08),10,6,-.24)
oval('Mitten',wave,'20808a',(.202,.329,.192),(.068,.096,.065),12,8,-.18)
oval('Thumb',wave,'20808a',(.146,.314,.215),(.047,.057,.037),9,5,.39)
arc('Stitched emblem',wave,'fff3d4',[(.168,.31,.259),(.216,.358,.25)],.005,5)
arc('Stitched emblem',wave,'fff3d4',[(.178,.359,.25),(.227,.319,.257)],.005,5)

