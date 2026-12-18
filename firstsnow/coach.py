"""Realtime curved sleigh, lamps, first snow and an orange tree by the mountain window.
Executed in the Y-up workspace of atelier.py. Metres. Meshes shared between both eyes."""
coll=new_collection('05   ·   Sledge    |    Lacquer, waxed cherry, brass')
car=add('06 · Chestnut coach',p=(-3.976,.113,-3.856));model('coach',car)
plum='472334'; velvet='8c1f38'; claret='9d2239'; oak='562937'
bronze='ba713b';gold='f6ba69'; lightgold='ffe096';cream='ffeab0'; blue='1f364f'
def curve(pts,steps=4):
 a=[Vector(v) for v in pts];q=[]
 for i in range(len(a)-1):
  p0,p1,p2,p3=a[max(i-1,0)],a[i],a[i+1],a[min(len(a)-1,i+2)]
  for j in range(steps):
   t=j/steps
   q.append(tuple(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t)))
 q.append(tuple(a[-1]))
 return q
def ring_near(name,root,color,center,radius,size,n=28):
 x,y,z=center
 return arc(name,root,color,[(x+radius*sin(i*tau/n),y+radius*cos(i*tau/n),z) for i in range(n)],size,6,True)
def starboard(parent,x,y,z,r,branches=5):
 def edge(i):
  h=r*(.422 if i%2 else 1.)
  return (x+h*sin(pi*i/branches),y+h*cos(pi*i/branches),z)
 for k in range(2*branches):
  shape('Hammered facet',parent,[lightgold,bronze,gold,cream][k%4],[(x,y,z+.281*r),edge(k),edge(k+1)],[[0,1,2]],False,False)
 arc('Star wire',parent,lightgold,[edge(i) for i in range(branches*2)],.041*r,5,True)
def fir_piece(root,point,angle,l,shade=0):
 x,y,z=point;u=sin(angle);v=cos(angle)
 def pos(a,b,h=0):return x+(a*u+b*v)*l,y+(a*v-b*u)*l,z+h*l
 verts=[pos(0,0),pos(.28,-.16),pos(.39,-.052),pos(.58,-.167),pos(.61,-.034),pos(1,0),pos(.61,.034),pos(.58,.167),pos(.39,.052),pos(.28,.16),pos(.47,0,.19)]
 c=['1c5453','307263','24675c'][shade%3]
 shape('Evergreen sprig',root,c,verts,[(i,(i+1)%10,10)for i in range(10)],False,False)
cuboid('Undercarriage',car,plum,(0,.154,-.24),(1.763,.163,2.302),.048)
for i in range(11):
 cuboid('Waxed floorboards',car,['733347','6a303f','632e3d'][i%3],((i-5)*.152,.241,-.211),(.152,.05,2.18),.005)
cuboid('Oak baseboard',car,'502339',(0,.398,.512),(1.732,.272,.697),.031)
cuboid('Padded seat',car,'9a263e',(0,.568,.463),(1.69,.173,.729),.084)
cuboid('Upholstered back',car,plum,(0,.718,.817),(1.741,1.042,.182),.073)
cuboid('Cranberry velvet',car,velvet,(0,.921,.706),(1.621,.628,.201),.099)
for i in range(-4,5):
 for j in (0,1):
  x=i*.165+.061*(1-j)
  oval('Capiton',car,bronze,(x,.791+j*.237,.605),(.021,.021,.008),7,4)
def rim(x,h=.0,d=.0):
 t=x/.868
 return x,.878+.211*t*t+.023*cos(t*pi*1.91)+h,-1.462+.211*t*t+d
# Front coaming. The brass reveal follows the curve of the hull on both sides.
loft('Rounded prow',car,claret,[[rim(j*.868/22,h,z) if h>-.52 else (j*.868/22,.127,rim(j*.868/22,0,z)[2]) for h,z in [(-.99,.0),(-.99,-.105),(-.003,-.094),(.0,0)]]for j in range(-22,23)])
for y,r,c,d in [(.0,.024,bronze,-.08),(.002,.029,velvet,-.031),(-.012,.012,lightgold,-.002),(-.057,.006,bronze,.0),(-.21,.008,gold,.008),(-.242,.012,plum,.003),(-.25,.006,bronze,-.103)]:
 arc('Bound in brass',car,c,[rim(j*.868/32,y,d)for j in range(-32,33)],r,7)
for s in [-1,1]:
 # Solid ski runners and steel-shod turned tips, so players can inspect the vehicle from outside.
 pts=[(.69*s,.104,.989),(.69*s,-.026,.813),(.69*s,-.055,-.88),(.69*s,-.026,-1.51),(.677*s,.174,-1.848),(.661*s,.366,-1.802),(.656*s,.399,-1.663),(.653*s,.311,-1.628)]
 arc('Steam bent runner',car,oak,curve(pts,6),.049,9)
 arc('Brass shoe',car,bronze,curve([(x,y-.041,z) for x,y,z in pts],5),.018,6)
 for u in (-1.068,.611):
  arc('Tie',car,bronze,[(.69*s,-.05,u),(.67*s,.179,u+.065)],.039,8)
 # Layered rails and rolled leather armrest, with a fine seat seam.
 cuboid('Bent cab side',car,velvet,(s*.871,.511,-.206),(.141,.743,2.262),.044)
 for v in (-.8,-.34,.12,.58):
  cuboid('Inset',car,oak,(s*.799,.526,v),(.041,.398,.419),.015)
  cuboid('Panel',car,'772039',(s*.774,.526,v),(.018,.342,.365),.009)
 for h in (.287,.741,.798):
  arc('Cockbead',car,gold if h>.78 else bronze,[(s*.784,h,.689),(s*.784,h,-1.092)],.01,6)
 pts=[(.85*s,1.161,.81),(.868*s,.964,.409),(.86*s,.898,-.255),(.853*s,.91,-.834),(.859*s,1.073,-1.23),(.863*s,1.256,-1.476),(.851*s,1.267,-1.59),(.835*s,1.172,-1.618),(.833*s,1.126,-1.543)]
 arc('Curled rail',car,oak,curve(pts,6),.049,10)
 arc('Gilded crest',car,gold,curve([(x-s*.002,y+.037,z-.001) for x,y,z in pts],6),.018,7)
 arc('Inner reveal',car,bronze,curve([(x-s*.042,y+.009,z)for x,y,z in pts],6),.011,7)
 oval('Rolled finial',car,bronze,pts[-1],(.056,.065,.062),14,9)
 for i,p in enumerate(curve(pts[:5],11)[::2]):
  x,y,z=p
  oval('Seam',car,'d29156',(x-.04*s,y+.025,z),(.0044,.005,.0117),6,4)
 # Signalling lamps. Only the glass and nearby brass carry a warm highlight in the game.
 x=.728*s;z=-1.302
 def turned(name,c,key,n=14):
  loft(name,car,c,[[(x+rad*sin(j*tau/n),h,z+rad*cos(j*tau/n)) for j in range(n)] for h,rad in key])
 turned('Brass lamp foot',bronze,[(.823,.044),(.956,.05),(1.017,.084),(1.039,.088)])
 turned('Opal glass',cream,[(1.028,.063),(1.142,.072),(1.196,.053)],10)
 turned('Enamel lamp hood',blue,[(1.192,.092),(1.211,.093),(1.267,.038),(1.28,.021)])
 turned('Brass tip',gold,[(1.261,.028),(1.284,.032),(1.319,.009)])
 # The underside of each lamp runs down onto a turned oak support.
 arc('Lantern support',car,bronze,[(x,.858,z,.058),(x,.736,z+.017,.046),(x,.698,z+.053,.041),(.826*s,.697,-1.181,.034)],n=8)
 for i in range(5):
  a=tau*(i+.5)/5;u=sin(a);v=cos(a)
  arc('Lamp ribs',car,bronze,[(x+u*.078,1.024,z+v*.078),(x+u*.083,1.171,z+v*.083),(x+u*.072,1.201,z+v*.072)],.004,5)
 for h,r in [(1.032,.085),(1.199,.093),(1.23,.074)]:
  arc('Lantern band',car,gold,[(x+r*sin(tau*i/18),h,z+r*cos(tau*i/18))for i in range(18)],.0067,5,True)
 # Attachment points for the reins. A strand of holly alongside the brass snow star.
 ring_near('Bridle anchor',car,bronze,(.616*s,1.053,-1.354),.051,.012,17)
 arc('Hook plate',car,gold,[(.616*s,1.028,-1.35),(.616*s,.908,-1.366)],.018,6)
 for k in range(2):
  points=[rim((.174+.45*a/32)*s,-.104+.042*sin(a*.284+s+k*.249)+k*.019,.014+k*.008)for a in range(33)]
  arc('Filigree',car,gold if k==0 else 'ba7e49',points,.0047 if k==0 else .0021,5)
  for j in range(5):
   q=4+j*6
   a=points[q];b=points[q+1]
   fir_piece(car,(a[0],a[1],a[2]+.004),s*(1.45+.819*(-1 if k==0 else 1)),.067+.013*cos(q),q+k)
   if not k:
    for u in (-.013,.006):
     oval('Winterberry',car,'d43530',(a[0]+u*s,a[1],a[2]+.017),(.011,.012,.015),6,4)
 for i in range(5):
  p=rim((i*.086+.199)*s,-.176,.013)
  oval('Stud',car,gold,p,(.006,.006,.006),6,4)
# A single star from the tree reappears in the centre of the sleigh.
oval('Gilt compass case',car,bronze,(0,.85,-1.396),(.167,.167,.049),32,10)
oval('Prussian enamel',car,blue,(0,.85,-1.366),(.151,.151,.035),32,10)
for rad,z,r,c in [(.16,-1.362,.007,bronze),(.137,-1.348,.0047,gold),(.106,-1.334,.0027,gold)]:ring_near('Spun rim',car,c,(0,.85,z),rad,r,36)
for i in range(24):
 a=tau*i/24
 arc('Compass tick',car,lightgold,[(r*sin(a),.85+r*cos(a),-1.331) for r in (.128,.119 if i%3 else .109)],.0024 if i%3 else .0037,5)
starboard(car,0,.85,-1.317,.097)
oval('Centre stud',car,'fff4c7',(0,.85,-1.283),(.0126,.0126,.009),10,6)


# A turned tangerine plant beside the shutter, and a snow figure made when the wish lands.
coll=new_collection('06   ·   A snowman from the sleigh')
for i,x0 in enumerate((-.585,)):
 y0=.461
 def pot(name,c,rows,n=12):
  return loft(name,win,c,[[(x0+sin(tau*j/n)*r,y0+h,.344+cos(tau*j/n)*r) for j in range(n)]for h,r in rows])
 pot('Terracotta','ad4e36',[(.0,.063),(.135,.087),(.171,.081)])
 pot('Lip','d68849',[(.133,.091),(.171,.093)])
 pot('Soil','503334',[(.17,.076),(.178,.079)])
 arc('Little orange tree',win,'623733',[(x0,.594,.34,.012),(x0-.028,.732,.341,.009),(x0+.014,.838,.363,.006),(x0-.021,.929,.348,.003)],n=6)
 for j in range(19):
  a=tau*j/19
  x=x0+sin(a)*.102*(.6+.41*abs(cos(5*a)));y=.822+.108*cos(a)+.052*cos(5*a);z=.345+.066*sin(3*a)
  oval('Leaves',win,['356050','1c4541','247059'][j%3],(x,y,z),(.028,.052,.024),8,4,-a)
  if j in [2,6,9,14,16]:oval('Tangerine',win,'ee8a37',(x,y-.017,z+.048),(.032,.032,.033),9,6)
snowman=add('A new friend',None,win,(.573,.479,.319));model('friend',snowman)
oval('First snow',snowman,'c2d9f1',(0,.076,0),(.129,.119,.12),15,9)
oval('Second snow',snowman,'f7f8fe',(0,.232,.007),(.101,.098,.099),14,9)
for s in [-1,1]:
 oval('Coal',snowman,blue,(s*.04,.249,.094),(.011,.012,.011),8,4)
 arc('Hands',snowman,'664947',[(s*.087,.103,.007,.011),(s*.147,.146,.018,.008),(s*.181,.214,.025,.003)],n=6)
arc('Carrot',snowman,'ff8221',[(0,.218,.094,.018),(-.034,.206,.179,.001)],n=8)
oval('Scarf',snowman,'b41c38',(0,.158,.001),(.112,.031,.114),15,6,.02)
arc('The loose end',snowman,'d52b39',[(.057,.156,.091,.024),(.074,.118,.111,.027),(.061,.056,.105,.019)],n=7)
oval('Cap',snowman,'176775',(-.011,.316,-.007),(.097,.067,.096),12,7,.214)
oval('Bobble',snowman,'fff7ea',(-.05,.384,-.014),(.027,.027,.027),11,6)
arch=add('The mitten flake',None,wave,(.208,.463,.221));model('crystal',arch)
for i in range(6):
 a=i*pi/3
 def flake(stem,side=0):return (sin(a)*stem+cos(a)*side,cos(a)*stem-sin(a)*side,.0)
 arc('Spoke',arch,'fff0c0',[flake(.0),flake(.076)],.005,5)
 for s in [-1,1]:arc('Spike',arch,'edf8ff',[flake(.039),flake(.056,s*.021)],.0037,5)
oval('Crystal',arch,'ffffff',(0.,0.,0.),(.015,.015,.011),10,5)
