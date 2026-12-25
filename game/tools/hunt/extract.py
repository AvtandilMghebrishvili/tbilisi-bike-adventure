import json,glob,math,os
from collections import Counter
K=111320*math.cos(math.radians(41.6934)); xy=lambda n:(round((n['lon']-44.8015)*K,2),round((41.6934-n['lat'])*111060,2))
N={};Wy={};R={}
for f in glob.glob('/tmp/w-fences/osm/*.json'):
    J=json.load(open(f))
    for e in J['elements']:
        if e['type']=='node': N[e['id']]=(xy(e),e.get('tags'))
        elif e['type']=='way': Wy[e['id']]=(e['nodes'],e.get('tags') or {})
        else: R[e['id']]=(e['members'],e.get('tags') or {})
print(len(N),len(Wy),len(R))
P=lambda ns:[N[n][0] for n in ns if n in N]
def rings(ms):
    L=[list(Wy[m['ref']][0]) for m in ms if m['type']=='way' and m['ref'] in Wy and (m['role'] or 'outer') in('outer','outline')]; out=[]
    while L:
        r=L.pop()
        while r[0]!=r[-1]:
            for j,q in enumerate(L):
                if q[0]==r[-1]: r+=q[1:];break
                if q[-1]==r[-1]: r+=q[::-1][1:];break
            else: break
            L.pop(j)
        if r[0]==r[-1] and len(r)>3: out.append(P(r)[:-1])
    return out
keep=('amenity','shop','tourism','historic','man_made','leisure','office','landuse','healthcare','craft','military','railway','public_transport','highway','brand','name','construction','disused','natural','power','barrier','aeroway','sport','emergency')
poly=[];pt=[]
bl=lambda t:any(k in t for k in('building','building:part')) or any(k.split(':')[0] in('demolished','razed','removed','abandoned','was') for k in t)
cl=lambda t:{k:v for k,v in t.items() if not k.startswith(('addr:c','addr:p','source','wiki','contact','note')) and not (k.startswith('name:') and k not in('name:en','name:ka'))}
for i,(ns,t) in Wy.items():
    if not t or len(ns)<4 or ns[0]!=ns[-1]: continue
    if bl(t) or any(k in t for k in keep): poly.append(['w%d'%i,cl(t),P(ns)[:-1]])
for i,(ms,t) in R.items():
    if t and (bl(t) or any(k in t for k in keep)):
        for r in rings(ms): poly.append(['r%d'%i,cl(t),r])
for i,(p,t) in N.items():
    if t and any(k in t for k in keep if k not in('natural','highway','barrier','power')): pt.append(['n%d'%i,cl(t),p])
os.makedirs('/tmp/x-hunt',exist_ok=True)
json.dump(dict(poly=poly,pt=pt),open('/tmp/x-hunt/osm.json','w'))
B=[p for p in poly if 'building' in p[1]]
print(len(poly),len(B),len(pt)); print(Counter(p[1]['building'] for p in B).most_common(60))
print('levels',sum('building:levels' in p[1] for p in B),'height',sum('height' in p[1] for p in B),'colour',sum('building:colour' in p[1] for p in B),'mat',Counter(p[1].get('building:material') for p in B).most_common(8))
print('fuel poly',sum(p[1].get('amenity')=='fuel' for p in poly),'pt',sum(p[1].get('amenity')=='fuel' for p in pt)); print(Counter((p[1].get('brand') or p[1].get('name:en') or p[1].get('name')) for p in poly+pt if p[1].get('amenity')=='fuel').most_common(40))
print(Counter(k for p in poly for k in p[1] if k.split(':')[0] in('demolished','razed','removed','abandoned','was')).most_common(10))
