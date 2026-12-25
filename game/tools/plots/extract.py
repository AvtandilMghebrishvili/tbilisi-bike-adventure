import json,glob,math
K=111320*math.cos(math.radians(41.6934)); xy=lambda n:(round((n['lon']-44.8015)*K,2),round((41.6934-n['lat'])*111060,2))
N={};Wy={};R={}
for f in glob.glob('/tmp/w-fences/osm/*.json'):
    try: J=json.load(open(f))
    except Exception: continue
    for e in J['elements']:
        if e['type']=='node': N[e['id']]=(xy(e),e.get('tags'))
        elif e['type']=='way': Wy[e['id']]=(e['nodes'],e.get('tags') or {})
        else: R[e['id']]=(e['members'],e.get('tags') or {})
def cls(t):
    a=t.get('amenity');l=t.get('landuse');s=t.get('leisure')
    if a in('school','kindergarten','hospital','clinic','university','college','parking','place_of_worship','police','prison','fuel','monastery','courthouse','embassy','research_institute','fire_station'): return a
    if l in('industrial','cemetery','construction','military','railway','garages','orchard','vineyard','brownfield','greenhouse_horticulture','allotments','farmland','meadow','religious','plant_nursery'): return l
    if s in('pitch','stadium','sports_centre','playground','garden','track'): return s
    if t.get('power') in('substation','plant'): return 'power'
    if t.get('natural') in('scrub','grassland','bare_rock','scree','sand'): return t['natural']
P=lambda ns:[N[n][0] for n in ns if n in N]
bar=[];gate=[];area=[];bld=[];used=0
for i,(ns,t) in Wy.items():
    b=t.get('barrier')
    if b in('fence','wall','hedge','retaining_wall','guard_rail','jersey_barrier','handrail') : bar.append([b,{k:t[k] for k in('fence_type','height','material','wall','colour') if k in t},P(ns)])
    c=cls(t)
    if c and len(ns)>3 and ns[0]==ns[-1] and t.get('parking') not in('underground','multi-storey','street_side','lane'):
        area.append([c,{k:t[k] for k in('sport','surface','parking','capacity','orientation','barrier','access') if k in t},P(ns)[:-1]])
    if t.get('building') and t['building']!='no' and t.get('location')!='underground' and len(ns)>3 and ns[0]==ns[-1]:
        bld.append([i,t['building'],t.get('building:levels'),t.get('height'),t.get('building:colour'),t.get('building:min_level'),P(ns)[:-1],t.get('name:en') or t.get('name') or ''])
def rings(ms,role):
    L=[list(Wy[m['ref']][0]) for m in ms if m['type']=='way' and m['ref'] in Wy and (m['role'] or 'outer')==role]; out=[]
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
for i,(ms,t) in R.items():
    c=cls(t)
    if c: [area.append([c,{k:t[k] for k in('sport','surface') if k in t},r]) for r in rings(ms,'outer')]
    if t.get('building') and t['building']!='no': [bld.append([-i,t['building'],t.get('building:levels'),t.get('height'),t.get('building:colour'),t.get('building:min_level'),r,t.get('name:en') or t.get('name') or '']) for r in rings(ms,'outer')]
for p,t in N.values():
    if t and t.get('barrier') in('gate','lift_gate','swing_gate','sliding_gate','entrance'): gate.append([p[0],p[1],t['barrier']])
json.dump(dict(bar=bar,gate=gate,area=area,bld=bld),open('/tmp/w-fences/osm.json','w'))
from collections import Counter
L=lambda p:sum(math.dist(a,b) for a,b in zip(p,p[1:]))
km=Counter()
for b in bar: km[b[0]+':'+str(b[1].get('fence_type') or b[1].get('material') or '')]+=L(b[2])/1000
print('barriers',len(bar),{k:round(v,1) for k,v in km.most_common(22)},'gates',len(gate)); print(Counter(a[0] for a in area)); print(Counter(a[1].get('sport') for a in area if a[0]=='pitch').most_common(12)); print('buildings',len(bld))
