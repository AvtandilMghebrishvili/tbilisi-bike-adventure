import json,os,subprocess,struct,zlib,math,time,sys
# which 0.02 x 0.0175 cells have houses
R='/home/user/biketbilisi/site/data/'
C={tuple(map(int,k.split(','))):v for k,v in json.load(open('/tmp/w-fences/cells.json')).items()}
cells=[c for c,k in C.items() if k>25]; print(len(cells),'cells')
ctr=lambda c:abs(44.66+c[0]*.02+.01-44.79)+abs(41.64+c[1]*.0175-41.715)
cells.sort(key=ctr)
def get(w,s,e,n,name,d=0):
    f=f'/tmp/w-fences/osm/{name}.json'
    if os.path.exists(f): return
    for t in range(4):
        r=subprocess.run(['curl','-sS','--compressed','-m','120','-A','osm-extract/1.0','-H','Accept: application/json','-w','%{http_code}','-o',f+'.t',f'https://api.openstreetmap.org/api/0.6/map.json?bbox={w:.5f},{s:.5f},{e:.5f},{n:.5f}'],capture_output=True,text=True)
        if r.stdout=='200':
            try: json.load(open(f+'.t')); os.rename(f+'.t',f); print(name,os.path.getsize(f),flush=True); return
            except Exception as x: print('bad',x)
        elif r.stdout=='400' and d<3:
            mx,my=(w+e)/2,(s+n)/2
            for k,q in enumerate([(w,s,mx,my),(mx,s,e,my),(w,my,mx,n),(mx,my,e,n)]): get(*q,name+'_'+str(k),d+1)
            return
        print(name,r.stdout,r.stderr[:100],flush=True); time.sleep(20*(t+1))
for c in cells: get(44.66+c[0]*.02,41.64+c[1]*.0175,44.68+c[0]*.02,41.6575+c[1]*.0175,f'{c[0]}-{c[1]}')
print('done',flush=True)
