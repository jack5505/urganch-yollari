import json, math, sys
d=json.load(open(sys.argv[1],encoding='utf-8'))
LAT0,LON0=41.550,60.630
KY=111320; KX=111320*math.cos(math.radians(LAT0))
def P(g): return [[round((p['lon']-LON0)*KX), round(-(p['lat']-LAT0)*KY)] for p in g]
W={'trunk':16,'primary':14,'secondary':11,'tertiary':9,'residential':7,'unclassified':7,'living_street':6,'service':5}
roads=[];blds=[];braw=[];btype=[];parks=[];water=[];canals=[];pois=[]
bad=('мусор','black','черный','Мусор')
for e in d['elements']:
  t=e.get('tags',{})
  if e['type']=='node':
    n=t.get('name:ru') or t.get('name')
    if not n or any(b in n.lower() for b in bad): continue
    pois.append([round((e['lon']-LON0)*KX), round(-(e['lat']-LAT0)*KY), n.replace('"','')])
    continue
  g=e.get('geometry')
  if not g: continue
  pts=P(g)
  if 'building' in t:
    if len(pts)<4: continue
    lv=t.get('building:levels')
    try: lv=float(lv)
    except: lv=None
    flat=[c for p in pts[:-1] for c in p]
    braw.append((t,lv,flat))
  elif 'highway' in t:
    hw=t['highway']
    flat=[c for p in pts for c in p]
    roads.append([W[hw], (t.get('name:ru') or t.get('name') or ''), {'trunk':0,'primary':0,'secondary':1,'tertiary':2}.get(hw,3), int(t.get('lanes',0) or 0) if str(t.get('lanes','0')).isdigit() else 0, t.get('oneway')=='yes']+[flat])
  elif t.get('leisure')=='park':
    parks.append([c for p in pts for c in p])
  elif t.get('natural')=='water':
    water.append([c for p in pts for c in p])
  elif t.get('waterway')=='canal':
    canals.append([c for p in pts for c in p])

# ---------- building classification (most OSM buildings here are just building=yes) ----------
def poly_area(f):
  a=0
  n=len(f)//2
  for i in range(n):
    x,z=f[2*i],f[2*i+1];x2,z2=f[2*((i+1)%n)],f[2*((i+1)%n)+1];a+=x*z2-x2*z
  return abs(a)/2
def obb(f):
  n=len(f)//2;best=None
  for i in range(n):
    x,z=f[2*i],f[2*i+1];x2,z2=f[2*((i+1)%n)],f[2*((i+1)%n)+1]
    L=math.hypot(x2-x,z2-z)
    if L<0.5: continue
    ux,uz=(x2-x)/L,(z2-z)/L
    us=[f[2*k]*ux+f[2*k+1]*uz for k in range(n)];vs=[-f[2*k]*uz+f[2*k+1]*ux for k in range(n)]
    a=(max(us)-min(us))*(max(vs)-min(vs))
    if best is None or a<best[0]: best=(a,max(us)-min(us),max(vs)-min(vs))
  return best or (1,1,1)
MAJ={}
G=60
for r in roads:
  if r[2]>1: continue
  f=r[5]
  for i in range(0,len(f)-2,2):
    x,z,x2,z2=f[i],f[i+1],f[i+2],f[i+3];L=math.hypot(x2-x,z2-z);k=max(1,int(L/20))
    for j in range(k+1):
      px=x+(x2-x)*j/k;pz=z+(z2-z)*j/k;MAJ.setdefault((int(px//G),int(pz//G)),[]).append((px,pz))
def near_major(x,z,R):
  gx,gz=int(x//G),int(z//G)
  for a in (-1,0,1):
    for b in (-1,0,1):
      for px,pz in MAJ.get((gx+a,gz+b),()):
        if (px-x)**2+(pz-z)**2<R*R: return True
  return False
import random
random.seed(7)
for t,lv,flat in braw:
  b=t.get('building','yes');A=poly_area(flat);oa,o1,o2=obb(flat);L,W=max(o1,o2),max(0.1,min(o1,o2))
  fill=A/max(oa,1);asp=L/W;n=len(flat)//2
  cx=sum(flat[0::2])/n;cz=sum(flat[1::2])/n
  maj=near_major(cx,cz,45)
  rel=t.get('amenity')=='place_of_worship' or b in ('mosque','church')
  if rel: k='m'
  elif b in ('apartments','dormitory'): k='a'
  elif b in ('school','kindergarten','university','college','hospital','public','civic','government','train_station','transportation'): k='p'
  elif b in ('commercial','retail','office','supermarket','kiosk') or t.get('shop') or t.get('amenity') in ('bank','restaurant','cafe','marketplace','fast_food','pharmacy','clinic'): k='o' if b=='office' or t.get('amenity')=='bank' else 'c'
  elif b in ('industrial','warehouse','greenhouse','construction','roof','shelter','football arena','bakehouse'): k='i'
  elif b in ('garage','garages','shed','hut'): k='g'
  elif b in ('house','detached','residential','semidetached_house'): k='a' if (lv and lv>=3) else 'h'
  else:
    if A<28: k='g'
    elif lv and lv>=3: k='a' if A<3000 else 'p'
    elif A<300: k='h'
    elif A<2600 and fill>0.82 and asp>2.3 and W>9 and W<16: k='a'
    elif maj and A<5000: k='c'
    elif A>=2600: k='i'
    elif A<450: k='h'
    else: k='p'
  if lv: h=lv*{'h':3.1,'a':2.9,'c':3.8,'o':3.6,'p':3.6,'m':5,'g':3,'i':5}[k]
  elif k=='h': h=3.4 if random.random()<0.72 else 6.4
  elif k=='a': h=random.choice((14.5,14.5,14.5,11.6,26.1)) if A>500 else 11.6
  elif k=='c': h=random.choice((4.4,4.4,8.2,11.8))
  elif k=='o': h=random.choice((11,14.6,18.2))
  elif k=='p': h=random.choice((7.2,10.8,10.8,14.4))
  elif k=='m': h=8
  elif k=='g': h=2.8
  else: h=random.choice((5,6.5,8))
  blds.append([round(h,1)]+flat);btype.append(k)
# start point: nearest primary road vertex to origin
best=None
for r in roads:
  if r[2]>0: continue
  f=r[5]
  for i in range(0,len(f)-2,2):
    dd=f[i]**2+f[i+1]**2
    if best is None or dd<best[0]: best=(dd,f[i],f[i+1],f[i+2],f[i+3])
out={'roads':roads,'blds':blds,'bt':''.join(btype),'parks':parks,'water':water,'canals':canals,'pois':pois,'start':best[1:]}
s=json.dumps(out,ensure_ascii=False,separators=(',',':'))
open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','data','data.json'),'w',encoding='utf-8').write(s)
import collections
print(len(s), len(roads),len(blds),len(pois),best,collections.Counter(btype).most_common())
