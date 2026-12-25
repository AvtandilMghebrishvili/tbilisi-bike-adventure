import pickle,numpy as np,math,json,shapely,urllib.request,concurrent.futures as cf,os,io,re
from PIL import Image
from scipy import ndimage
import pyarrow.parquet as pq, pyarrow.compute as pc
from rasterio.features import rasterize
from rasterio.transform import from_bounds
g=pickle.load(open('g1.pkl','rb')); LON0,LAT0,KX,KY=g['fw']; U=g['U']
X0,X1,Y0,Y1=-290,285,-135,160; W=4096; H=round(W*(Y1-Y0)/(X1-X0))
z=10; n=2**z*256
def tile(x,y):
    p=f'terr/{x}_{y}.png'
    if not os.path.exists(p): open(p,'wb').write(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',timeout=60).read())
    a=np.asarray(Image.open(p).convert('RGB')).astype(np.float32); return a[...,0]*256+a[...,1]+a[...,2]/256-32768
mx=lambda lon:(lon+180)/360*n; my=lambda lat:(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n
xs=X0+(np.arange(W)+.5)/W*(X1-X0); ys=Y1-(np.arange(H)+.5)/H*(Y1-Y0)
px=mx(LON0+xs/KX); py=my(LAT0+ys/KY); a,b,c,d=int(px[0]//256),int(px[-1]//256),int(py[0]//256),int(py[-1]//256)
with cf.ThreadPoolExecutor(16) as ex: T=list(ex.map(lambda t:tile(*t),[(x,y) for y in range(c,d+1) for x in range(a,b+1)]))
w=b-a+1; M=np.vstack([np.hstack(T[r*w:(r+1)*w]) for r in range(d-c+1)])
YY,XX=np.meshgrid(py-c*256-.5,px-a*256-.5,indexing='ij')
E=ndimage.map_coordinates(M,[YY,XX],order=1); E=np.maximum(E,-5); print('elev',E.max(),flush=True)
np.save('E.npy',E.astype(np.float32))
tr=from_bounds(X0,Y0,X1,Y1,W,H)
def fw(a): return np.stack([(a[:,0]-LON0)*KX,(a[:,1]-LAT0)*KY],1)
def ras(geoms,vals,**k): return rasterize(zip(geoms,vals),(H,W),transform=tr,fill=0,dtype='uint8',**k)
co=pq.read_table('cover.parquet',columns=['geometry','subtype','cartography'])
ca=co['cartography'].combine_chunks(); m=pc.and_(pc.less_equal(ca.field('min_zoom'),9),pc.greater_equal(ca.field('max_zoom'),9)); co=co.filter(m); print('cover rows',co.num_rows)
o=['shrub','grass','barren','moss','crop','wetland','forest','urban','snow']; st=co['subtype'].to_pylist(); cg=shapely.transform(shapely.from_wkb(co['geometry'].to_numpy()),fw)
od=np.argsort([o.index(s) for s in st]); C=ras([cg[i] for i in od],[o.index(st[i])+1 for i in od])
print(np.bincount(C.ravel()))
col=np.array([[176,178,128],[150,156,98],[168,176,108],[158,150,132],[150,156,120],[206,186,112],[120,150,120],[62,98,56],[176,150,128],[246,249,252]],np.float32)
rgb=col[C]; rgb=ndimage.gaussian_filter(rgb,(1.1,1.1,0))
e=E[...,None]
# altitude tint
def mix(a,b,t): return a+(np.array(b,np.float32)-a)*t
rgb=mix(rgb,[146,136,112],np.clip((e-1900)/900,0,1)*.45); rgb=mix(rgb,[250,252,255],np.clip((e-2900)/500,0,1)*.95)
rgb=mix(rgb,[226,190,104],np.clip(1-abs(e-250)/350,0,1)*.12)
# noise
rng=np.random.default_rng(1); nz=ndimage.gaussian_filter(rng.normal(size=(H,W)),1.2); rgb*=(1+.05*nz/nz.std())[...,None]
# buildings density
P=g['P']; ix=((P[:,0]-X0)/(X1-X0)*W).astype(int); iy=((Y1-P[:,1])/(Y1-Y0)*H).astype(int)
B=np.zeros((H,W),np.float32); np.add.at(B,(iy,ix),1); rgb=mix(rgb,[232,206,186],np.clip(np.sqrt(ndimage.gaussian_filter(B,.6)/9),0,1)[...,None]*.9)
# water
wt=pq.read_table('water.parquet',columns=['geometry','subtype']); wg=shapely.transform(shapely.from_wkb(wt['geometry'].to_numpy()),fw); ws=np.array(wt['subtype'].to_pylist())
ty=shapely.get_dimensions(wg); poly=wg[(ty==2)&(ws!='canal')]; ln=wg[(ty==1)&(ws=='river')]; ln=ln[shapely.length(ln)>9]
wm=np.maximum(ras(poly,[255]*len(poly),all_touched=True),ras(shapely.buffer(ln,.09),[150]*len(ln),all_touched=False)).astype(np.float32)/255
wm=ndimage.gaussian_filter(wm,.5)[...,None]; rgb=mix(rgb,[46,112,140],np.clip(wm*1.2,0,1))
# roads
rt=pq.read_table('roads.parquet',columns=['geometry','class']); rg=shapely.transform(shapely.from_wkb(rt['geometry'].to_numpy()),fw); rc=np.array(rt['class'].to_pylist())
rr=ras(shapely.buffer(rg,np.where(rc=='primary',.05,.11)),np.where(rc=='primary',130,230)).astype(np.float32)/255; rgb=mix(rgb,[255,244,214],ndimage.gaussian_filter(rr,.45)[...,None]*.85)
# hillshade
px_km=(X1-X0)/W*1000; gy,gx=np.gradient(ndimage.gaussian_filter(E,.8),px_km); gx*=3;gy*=3; nx,ny,nzv=-gx,gy,np.ones_like(gx); ln_=np.sqrt(nx**2+ny**2+1)
sh=np.clip((nx*-.55+ny*.55+nzv*.63)/ln_,0,1); sh2=np.clip((nzv)/ln_,0,1)
s=.30+.85*sh+.0; s*=.75+.25*sh2
low=ndimage.gaussian_filter(E,14); ao=np.clip(1+(E-low)/1500,.72,1.12); s*=ao
out=np.clip(rgb*(s/ .84)[...,None],0,255).astype(np.uint8)
Image.fromarray(out).save('out/color.webp',quality=82,method=4)
clay=np.clip(s/.84*222,0,255); clay=clay*(1-.18*wm[...,0]); Image.fromarray(clay.astype(np.uint8)).save('out/clay.webp',quality=80,method=4)
Image.fromarray(out).resize((1600,int(1600*H/W))).save('prev.jpg')
print({f:os.path.getsize('out/'+f) for f in os.listdir('out')},W,H)
