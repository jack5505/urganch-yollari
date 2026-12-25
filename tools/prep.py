import json, math, sys
d=json.load(open(sys.argv[1],encoding='utf-8'))
LAT0,LON0=41.550,60.630
KY=111320; KX=111320*math.cos(math.radians(LAT0))
def P(g): return [[round((p['lon']-LON0)*KX), round(-(p['lat']-LAT0)*KY)] for p in g]
W={'trunk':16,'primary':14,'secondary':11,'tertiary':9,'residential':7,'unclassified':7,'living_street':6,'service':5}
roads=[];blds=[];parks=[];water=[];canals=[];pois=[]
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
    try: h=float(lv)*3.2
    except: h=None
    if h is None:
      b=t['building']
      h={'apartments':15,'commercial':12,'office':12,'hospital':12,'school':9,'university':12,'public':10,'mosque':10,'retail':6,'garage':3,'shed':3,'house':4.5,'yes':5}.get(b,5)
    flat=[c for p in pts[:-1] for c in p]
    blds.append([round(h,1)]+flat)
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
# start point: nearest primary road vertex to origin
best=None
for r in roads:
  if r[2]>0: continue
  f=r[5]
  for i in range(0,len(f)-2,2):
    dd=f[i]**2+f[i+1]**2
    if best is None or dd<best[0]: best=(dd,f[i],f[i+1],f[i+2],f[i+3])
out={'roads':roads,'blds':blds,'parks':parks,'water':water,'canals':canals,'pois':pois,'start':best[1:]}
s=json.dumps(out,ensure_ascii=False,separators=(',',':'))
open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','data','data.json'),'w',encoding='utf-8').write(s)
print(len(s), len(roads),len(blds),len(pois),best)
