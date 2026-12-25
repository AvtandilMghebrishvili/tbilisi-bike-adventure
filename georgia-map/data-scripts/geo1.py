# units, settlements, building counts
import pyarrow.parquet as pq,shapely,numpy as np,json,re,math,pickle
from shapely import wkb
from shapely.geometry import box,Point
G=re.compile('[ა-ჰ]')
LAT0=42.2; KX=111.320*math.cos(math.radians(LAT0)); LON0=43.4; KY=111.06
R=6371.0072
def ea(g): return shapely.transform(g,lambda a:np.stack([R*np.radians(a[:,0]),R*np.sin(np.radians(a[:,1]))],1)).area
def ka(x):
    n=x['names']; c=dict(n['common'] or [])
    for v in (c.get('ka'),n['primary']):
        if v and G.search(v): return v.split(';')[0].strip()
def en(x): return dict(x['names']['common'] or []).get('en') or ''
RN={'GE-AB':('აფხაზეთი','Abkhazia'),'GE-AJ':('აჭარა','Adjara'),'GE-GU':('გურია','Guria'),'GE-SZ':('სამეგრელო-ზემო სვანეთი','Samegrelo-Zemo Svaneti'),'GE-IM':('იმერეთი','Imereti'),'GE-RL':('რაჭა-ლეჩხუმი და ქვემო სვანეთი','Racha-Lechkhumi and Kvemo Svaneti'),'GE-SK':('შიდა ქართლი','Shida Kartli'),'GE-SJ':('სამცხე-ჯავახეთი','Samtskhe-Javakheti'),'GE-KK':('ქვემო ქართლი','Kvemo Kartli'),'GE-MM':('მცხეთა-მთიანეთი','Mtskheta-Mtianeti'),'GE-TB':('თბილისი','Tbilisi'),'GE-KA':('კახეთი','Kakheti')}
FIX={'Гал араион':('გალის მუნიციპალიტეტი','Gali'),'Тҟәарчал араион':('ტყვარჩელის მუნიციპალიტეტი','Tkvarcheli'),'Очамчыра араион':('ოჩამჩირის მუნიციპალიტეტი','Ochamchire'),'Аҟəа':('სოხუმი','Sokhumi'),'Аҟәа араион':('სოხუმის მუნიციპალიტეტი','Sokhumi Municipality'),'Гагра араион':('გაგრის მუნიციპალიტეტი','Gagra'),'Гәдоуҭа араион':('გუდაუთის მუნიციპალიტეტი','Gudauta'),'Гәылрыԥшь араион':('გულრიფშის მუნიციპალიტეტი','Gulripshi'),'Цхинвал':('ცხინვალი','Tskhinvali'),'Цхинвалы район':('ცხინვალის მუნიციპალიტეტი','Tskhinvali Municipality'),'Знауыры район':('ყორნისის მუნიციპალიტეტი','Kornisi'),'Дзауы район':('ჯავის მუნიციპალიტეტი','Java'),'Ленингоры район':('ახალგორის მუნიციპალიტეტი','Akhalgori'),'Къуайса':('კვაისა','Kvaisa'),'ბაღდათის მუნიციპალიტეტი':('ბაღდათის მუნიციპალიტეტი','Baghdati')}
A=pq.read_table('division_area.parquet').to_pylist(); D=pq.read_table('division.parquet').to_pylist()
U=[]
for x in A:
    g=wkb.loads(x['geometry'])
    if x['subtype']=='county' or x['subtype']=='region' and x['region']=='GE-TB':
        p=x['names']['primary']; k,e=FIX.get(p,(ka(x),en(x))); 
        if x['subtype']=='region': k,e='თბილისი','Tbilisi'
        U.append(dict(n=k,e=e.replace(' Municipality','') if p not in FIX else e,r=x['region'],g=shapely.make_valid(g)))
print(len(U),[u['n'] for u in U if not G.search(u['n'])])
# coverage simplify in km plane
def fw(a): return np.stack([(a[:,0]-LON0)*KX,(a[:,1]-LAT0)*KY],1)
gs=[]
for u in U:
    u['a']=ea(u['g']); g=shapely.transform(u['g'],fw)
    ps=[p for p in shapely.get_parts(g) if p.geom_type=='Polygon' and p.area>.5] or [max(shapely.get_parts(g),key=lambda p:p.area)]
    gs.append(shapely.MultiPolygon([shapely.Polygon(p.exterior) if True else p for p in ps]))
# carve holes: city inside municipality
order=sorted(range(len(U)),key=lambda i:gs[i].area)
raw=[shapely.transform(u['g'],fw) for u in U]
print('valid cov',shapely.coverage_is_valid(raw))
S=shapely.coverage_simplify(raw,0.35)
print('pts',sum(shapely.get_num_coordinates(s) for s in S), shapely.coverage_is_valid(list(S)))
for u,s in zip(U,S): u['s']=s
T=sum(u['a'] for u in U); print('total',T)
# buildings
b=pq.read_table('bld.parquet')['bbox'].combine_chunks()
lo=(b.field('xmin').to_numpy()+b.field('xmax').to_numpy())/2; la=(b.field('ymin').to_numpy()+b.field('ymax').to_numpy())/2
P=np.stack([(lo-LON0)*KX,(la-LAT0)*KY],1)
ar=((b.field('xmax').to_numpy()-b.field('xmin').to_numpy())*KX*(b.field('ymax').to_numpy()-b.field('ymin').to_numpy())*KY*1e6)
own=np.full(len(P),-1,np.int16)
import shapely.prepared
for i,u in enumerate(U):
    x0,y0,x1,y1=u['s'].bounds; c=np.where((P[:,0]>=x0)&(P[:,0]<=x1)&(P[:,1]>=y0)&(P[:,1]<=y1)&(own<0))[0]
    shapely.prepare(u['s']); m=shapely.contains_xy(u['s'],P[c,0],P[c,1]); own[c[m]]=i; u['b']=int(m.sum())
print('buildings in GE',(own>=0).sum()); print(sorted([(u['b'],u['n'],round(u['a'])) for u in U])[-8:])
# built Tbilisi area = game map box
tb=[u for u in U if u['r']=='GE-TB'][0]
lon0,lat0=44.8015,41.6934; kx=111.320*math.cos(math.radians(lat0)); kz=111.06
bx=box(max(44.66,lon0-11.6/kx),max(41.64,lat0-5.8/kz),min(44.94,lon0+11.4/kx),min(41.83,lat0+15.0/kz)); print('box',bx.bounds)
built=bx.intersection(tb['g']); print('built km2',ea(built),'of',tb['a'])
BL=shapely.transform(built,fw); m=(own>=0)&shapely.contains_xy(BL,P[:,0],P[:,1]); print('buildings built',m.sum())
built=max(shapely.get_parts(shapely.simplify(built,.002)),key=lambda p:p.area)
# grid of counts 1km
X0,X1=-290,285; Y0,Y1=-135,160
al=shapely.union_all(list(S)); print('bounds',al.bounds)
pickle.dump(dict(U=U,P=P[own>=0],built=built,all=al,fw=(LON0,LAT0,KX,KY)),open('g1.pkl','wb'))
# settlements
cb=[(i,u) for i,u in enumerate(U)]
polys={x['division_id']:wkb.loads(x['geometry']) for x in A if x['subtype']=='locality'}
L=[]
for x in D:
    if x['subtype']!='locality' : continue
    k=ka(x); 
    if not k: continue
    pt=wkb.loads(x['geometry']); q=fw(np.array([[pt.x,pt.y]]))[0]
    ui=next((i for i,u in cb if shapely.contains_xy(u['s'],*q)),None)
    if ui is None: continue
    if k=='თბილისი': continue
    pg=polys.get(x['id'])
    L.append((k,en(x),ui,pt.x,pt.y,x['class'] or 'village',x['population'] or 0,pg))
print(len(L),'with poly',sum(1 for l in L if l[7]),'towns',[l[0] for l in L if l[5]=='city'], [ (l[0],round(ea(l[7]),1)) for l in L if l[7] and l[5] in('city','town')][:80])
pickle.dump(L,open('L.pkl','wb'))
