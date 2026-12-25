import pickle,numpy as np,json,shapely,re,struct,math,triangle,gzip
from scipy import ndimage
g=pickle.load(open('v2/g1.pkl','rb')); LON0,LAT0,KX,KY=g['fw']; U=g['U']; P=g['P']; L=pickle.load(open('v2/L.pkl','rb'))
E=np.load('E.npy'); H,W=E.shape; X0,X1,Y0,Y1=-290,285,-135,160
Es=ndimage.gaussian_filter(E,2.2)
def hh(x,y): return np.maximum(0,ndimage.map_coordinates(Es,[(Y1-y)/(Y1-Y0)*H-.5,(x-X0)/(X1-X0)*W-.5],order=1,mode='nearest'))
R=6371.0072
def ll(a): return np.stack([a[:,0]/KX+LON0,a[:,1]/KY+LAT0],1)
def fw(a): return np.stack([(a[:,0]-LON0)*KX,(a[:,1]-LAT0)*KY],1)
def ea(gm): return shapely.transform(gm,lambda a:np.stack([R*np.radians(a[:,0]),R*np.sin(np.radians(a[:,1]))],1)).area
SP=1.25; blob=b''; units=[]
regs=sorted({u['r'] for u in U if u['r']})
tot=[0,0]
for u in U:
    if u.get('x'): units.append(dict(n=u['n'],e=u['e'],r='',a=0,b=0,o=len(blob),nv=0,ni=0,rings=[],c=[0,0],p=[],x=1)); continue  # merged into a neighbour; the index stays, reservations use it
    V=[];I=[];rings=[]
    for p in shapely.get_parts(u['s']):
        if p.geom_type!='Polygon' or p.area<.3: continue
        d=shapely.segmentize(p,SP); pts=[];seg=[];hol=[]
        for k,r in enumerate([d.exterior]+list(d.interiors)):
            c=np.asarray(r.coords)[:-1]; b=len(pts); m=len(c); pts+=c.tolist(); seg+=[[b+i,b+(i+1)%m] for i in range(m)]
            if k: q=shapely.Polygon(r).representative_point(); hol.append([q.x,q.y])
            rings.append([len(V)+b,m])
        x0,y0,x1,y1=p.bounds; gx=np.arange(math.ceil(x0/SP),math.floor(x1/SP)+1); gy=np.arange(math.ceil(y0/SP),math.floor(y1/SP)+1)
        if len(gx) and len(gy):
            X,Y=np.meshgrid(gx,gy); q=np.stack([(X+(Y%2)*.5).ravel()*SP,Y.ravel()*SP],1); ins=shapely.buffer(p,-SP*.45); q=q[shapely.contains_xy(ins,q[:,0],q[:,1])]
            pts+=q.tolist()
        D=dict(vertices=np.array(pts),segments=np.array(seg)); 
        if hol: D['holes']=np.array(hol)
        t=triangle.triangulate(D,'p'); assert len(t['vertices'])>=len(pts)
        b=len(V); V+=t['vertices'].tolist(); I+=(t['triangles']+b).ravel().tolist()
    V=np.array(V); h=hh(V[:,0],V[:,1]); vb=np.stack([np.round(V[:,0]*100),np.round(V[:,1]*100),np.round(h)],1).astype('<i2'); ib=np.array(I,'<u2'); assert len(V)<65536
    # ccw winding
    t=ib.reshape(-1,3).astype(int); a=V[t]; cr=(a[:,1,0]-a[:,0,0])*(a[:,2,1]-a[:,0,1])-(a[:,1,1]-a[:,0,1])*(a[:,2,0]-a[:,0,0]); t[cr<0]=t[cr<0][:,::-1]; ib=t.astype('<u2').ravel()
    bb=vb.tobytes()+ib.tobytes(); bb+=b'\0'*(-len(bb)%4)
    c=u['s'].representative_point(); 
    poly=[[np.round(ll(np.asarray(r.coords)),4).tolist() for r in [shapely.simplify(p,.25).exterior]+[i for i in shapely.simplify(p,.25).interiors]] for p in shapely.get_parts(u['s']) if p.area>.3]
    units.append(dict(n=u['n'],e=u['e'],r=u['r'],a=round(u['a'],1),b=u['b'],o=len(blob),nv=len(V),ni=len(ib),rings=rings,c=np.round(ll(np.array([[c.x,c.y]])),4)[0].tolist(),p=poly))
    blob+=bb; tot[0]+=len(V);tot[1]+=len(ib)//3
print(tot,len(blob)); open('v2/out/mesh.bin','wb').write(blob)
RN=dict(__import__('ast').literal_eval(re.search(r'RN=(\{.*\})',open('geo1.py').read()).group(1)))
regions={r:dict(n=RN[r][0],e=RN[r][1]) for r in regs}
# settlements with buildings
from scipy.spatial import cKDTree
kd=cKDTree(P); S=[]; 
lim=lambda c:60 if c in('city','town') else 30
for k,e,ui,lon,lat,cl,pop,pg in L:
    q=fw(np.array([[lon,lat]]))[0]; poly=None
    if pg is not None:
        a=ea(pg)
        if .15<a<=(100 if cl in('city','town') else 30):
            s=shapely.transform(pg,fw); s=max(shapely.get_parts(shapely.simplify(s,.06)),key=lambda p:p.area); x0,y0,x1,y1=s.bounds
            c=np.array(kd.query_ball_point([(x0+x1)/2,(y0+y1)/2],math.hypot(x1-x0,y1-y0)/2)); b=int(shapely.contains_xy(s,P[c,0],P[c,1]).sum()) if len(c) else 0
            poly=[v for pt in np.round(ll(np.asarray(s.exterior.coords)[:-1]),4).tolist() for v in pt]; a=ea(shapely.Polygon(np.array(poly).reshape(-1,2)))
    if poly is None:
        rr={'city':4,'town':2,'hamlet':.6}.get(cl,1.); b=len(kd.query_ball_point(q,rr)); a=math.pi*rr*rr; poly=rr
    S.append([k,e if re.match('[ -~]*$',e) else '',ui,round(lon,4),round(lat,4),{'city':3,'town':2,'village':1,'hamlet':0}.get(cl,1),b,round(a,2),poly])
S.sort(key=lambda s:(-s[5],-s[6]))
print(len(S),S[0][:8],S[5][:8])
G=np.zeros((295,575),np.uint16); np.add.at(G,((Y1-P[:,1]).astype(int),(P[:,0]-X0).astype(int)),1); open('v2/out/count.bin','wb').write(G.astype('<u2').tobytes()); print('max cell',G.max(),G.sum())
bl=np.round(np.asarray(g['built'].exterior.coords),4).tolist()
T=[i for i,u in enumerate(units) if u['r']=='GE-TB'][0]
json.dump(dict(lon0=LON0,lat0=LAT0,kx=KX,ky=KY,box=[X0,X1,Y0,Y1],total=round(sum(u['a'] for u in units),1),buildings=len(P),regions=regions,units=units,tbilisi=dict(unit=T,built=bl,km2=399.6,buildings=159346)),open('v2/out/units.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(S,open('v2/out/places.json','w'),ensure_ascii=False,separators=(',',':'))
import os; print({f:os.path.getsize('v2/out/'+f) for f in os.listdir('out')})
