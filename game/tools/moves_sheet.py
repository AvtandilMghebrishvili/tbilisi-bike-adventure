# Contact sheet of a raw recording on the common skeleton: python3 moves_sheet.py kind file.bvh out.png [from to] [n]
import sys, numpy as np; from PIL import Image, ImageDraw; from moves_bvh import *
def draw(X,out,labels,cell=(150,210),cols=12,scale=95,view=0,center=True,ground=0):
    n=len(X); rows=-(-n//cols); im=Image.new('RGB',(cols*cell[0],rows*cell[1]),'white'); d=ImageDraw.Draw(im)
    for k in range(n):
        x=X[k]; ox=(k%cols+.5)*cell[0]; oy=(k//cols+1)*cell[1]-14; c=x[0] if center else np.zeros(3); a=view; f=np.array([np.cos(a),0,-np.sin(a)]); dep=np.array([np.sin(a),0,np.cos(a)])
        p=lambda v:(ox+np.dot(v-c*[1,0,1],f)*scale,oy-(v[1]-ground)*scale); d.line([ox-70,oy,ox+70,oy],fill='#aaa')
        for j in sorted(range(1,22),key=lambda j:np.dot(x[j],dep)):
            col='#d33' if J[j][-2:]=='_l' else '#26c' if J[j][-2:]=='_r' else '#333'; d.line([p(x[PAR[j]]),p(x[j])],fill=col,width=6 if j<6 or j>13 else 4)
        h=p(x[5]+(x[5]-x[4])*.6); d.ellipse([h[0]-9,h[1]-11,h[0]+9,h[1]+11],fill='#333'); d.text((ox-68,oy-cell[1]+16),labels[k],fill='black')
    im.save(out)
def facing(X): # heading of the hips
    v=X[:,14]-X[:,18]; return np.arctan2(-v[:,2],v[:,0])
if __name__=='__main__':
    kind,f,out=sys.argv[1:4]; r=retarget(f,kind); X=r['X']; a=int(float(sys.argv[4])*r['fps']) if len(sys.argv)>4 else 0; b=int(float(sys.argv[5])*r['fps']) if len(sys.argv)>5 else len(X); n=int(sys.argv[6]) if len(sys.argv)>6 else 48
    ks=np.linspace(a,min(b,len(X))-1,n).astype(int); h=facing(X); Y=X[ks].copy()
    for i,k in enumerate(ks): c=Y[i,0]*[1,0,1]; Y[i]=qrot(axang([0,1,0],-h[k]),Y[i]-c)
    draw(Y,out,[f'{k/r["fps"]:.1f}s' for k in ks],view=.6 if len(sys.argv)<8 else float(sys.argv[7]),ground=np.percentile(X[:,[17,21],1],3)); print(f,len(X)/r['fps'],'s scale',r['k'],'min foot',X[:,[17,21],1].min())
