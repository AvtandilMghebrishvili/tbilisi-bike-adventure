# official division: Tkvarcheli district (de facto, 1995) goes back to Ochamchire and Gali; Kvaisa goes back to Java.
# Sources: Georgian Encyclopedia (Gali 1002.5 km2 and its 25 councils; Achigvara community; Agubedia in Ochamchire). The Gali-Ochamchire line is
# drawn between the listed villages in the lowland and along the high ground in the mountains, so it is approximate.
import pickle,numpy as np,shapely
from shapely.ops import split
from skimage.graph import route_through_array
from scipy import ndimage
g=pickle.load(open('g1.pkl','rb'));U=g['U'];P=g['P'];LON0,LAT0,KX,KY=g['fw']
R=6371.0072
def ea(q): return shapely.transform(q,lambda a:np.stack([R*np.radians(a[:,0]/KX+LON0),R*np.sin(np.radians(a[:,1]/KY+LAT0))],1)).area
assert U[9]['n'].startswith('ტყვ') and U[59]['n']=='კვაისა' and U[60]['n'].startswith('ჯავ')
A=shapely.union_all([U[i]['s'] for i in(4,8,9)])
E=np.load('E.npy');H,W=E.shape;X0,X1,Y0,Y1=-290,285,-135,160
px=lambda x,y:(int((Y1-y)/(Y1-Y0)*H),int((x-X0)/(X1-X0)*W))
r0,c0=px(-142,82);r1,c1=px(-116,59);S=ndimage.gaussian_filter(E,1.5)[r0:r1,c0:c1]
tp=S-ndimage.gaussian_filter(S,12); cost=np.exp(-tp/90)+.05
low=[(-160,49.9),(-155.5,52.6),(-151,55),(-149.8,56.6),(-149.4,59),(-146.5,60.5),(-144.6,61.3),(-142.6,61.7),(-139,62.1)]
V=[q for q in A.exterior.coords if abs(q[0]+124.7)<.06 and abs(q[1]-70.8)<.06][:1]; best=None
s=px(-138.5,63); s=(s[0]-r0,s[1]-c0)
for v in V:
    e=px(*v); e=(min(max(e[0]-r0,0),S.shape[0]-1),min(max(e[1]-c0,0),S.shape[1]-1))
    p,c=route_through_array(cost,s,e,fully_connected=True,geometric=True)
    q=[((c0+b+.5)/W*(X1-X0)+X0,Y1-(r0+a+.5)/H*(Y1-Y0)) for a,b in p]
    ln=shapely.simplify(shapely.LineString(low+q[:-1]+[tuple(v)]),.3)
    d=np.array(v)-np.array(ln.coords[-2]); ln2=shapely.LineString(list(ln.coords)+[tuple(np.array(v)+d/np.hypot(*d)*.01)])
    ps=[x for x in split(A,ln2).geoms if x.area>1]
    if len(ps)!=2: continue
    gali=min(ps,key=lambda x:x.centroid.y); a=ea(gali); print(np.round(v,1),round(c/len(p),2),round(a,1))
    if best is None or abs(a-1002.5)<abs(best[0]-1002.5): best=(a,gali,max(ps,key=lambda x:x.centroid.y),ln)
a,gali,och,ln=best; print('chosen',a,ea(och))
# neighbours keep their vertices
def setu(i,s): U[i]['s']=s;U[i]['a']=ea(s); m=shapely.contains_xy(s,P[:,0],P[:,1]); U[i]['b']=int(m.sum())
setu(8,gali);setu(4,och);j=shapely.union_all([U[59]['s'],U[60]['s']]);setu(60,j)
print(U[60]['a'],j.geom_type,len(getattr(j,'interiors',[])))
for i in(9,59): U[i].update(s=shapely.Polygon(),a=0,b=0,r='',x=1)
E={4:'Ochamchire',5:'Gulripshi',8:'Gali',20:'Dedoplistskaro',50:'Tkibuli',53:'Chkhorotsku',77:'Sighnaghi',3:'Sokhumi Municipality'}
for i,e in E.items(): U[i]['e']=e
g['U']=U;pickle.dump(g,open('v2/g1.pkl','wb'));pickle.dump(ln,open('v2/line.pkl','wb'))
