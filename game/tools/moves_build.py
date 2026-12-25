# Builds site/models/moves.json + moves.bin out of the recordings in /home/user/assets/moves (see credits/moves.json).
# python3 tools/moves_build.py           needs numpy, node (for the bike clips, which moves.js itself works out)
import numpy as np, json, os, sys, subprocess, tempfile
from moves_bvh import *
A='/home/user/assets/moves/'; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site/models/'); FPS=30
KIND={'raw':'style','cmu':'cmu','robo':'robo'}; _c={}
UP=np.array([0,1.,0]); FT={s:(I['thigh_'+s],I['calf_'+s],I['foot_'+s],I['ball_'+s]) for s in 'lr'}
ss=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def load(f):
    if f not in _c: _c[f]=retarget(A+f+'.bvh',KIND[f.split('/')[0]])
    return _c[f]
def smooth(x,k): # box filter along time, ends held
    if k<2: return x
    y=np.concatenate([np.repeat(x[:1],k,0),x,np.repeat(x[-1:],k,0)]); c=np.cumsum(np.concatenate([np.zeros_like(y[:1]),y]),0); h=k//2; i=np.arange(len(x))+k; return (c[i+h+1]-c[i-h])/(2*h+1)
def yaw(W): f=qrot(W,np.array([0,0,1.])); return np.arctan2(f[...,0],f[...,2])
def ry(a): return axang(UP,a)
class Clip: pass
def cut(f,a,b,pre=0): # frames a-pre..b at the source's rate -> W,P
    r=load(f); return r['W'][a-pre:b],r['P'][a-pre:b]
def body(W,P): return fk(local(W),P)[1]
def feat(r): # pose seen from the body itself, for finding frames that match
    if 'F' in r: return r['F']
    X=r['X']; h=yaw(smooth_q(r['W'][:,0],int(r['fps']*.5)|1)); q=ry(-h); c=X[:,0]*np.array([1,0,1]); L=qrot(q[:,None],X-c[:,None]); w=np.ones(22); w[[9,13,17,21,5]]=2; V=np.gradient(L,1/r['fps'],axis=0)*.12; r['h']=np.unwrap(h); r['F']=np.concatenate([L*w[:,None],V*w[:,None]],-1).reshape(len(X),-1); return r['F']
def smooth_q(q,k): return norm(smooth(cont(q),k))
def best_loop(f,t0,t1,d0,d1,walk,vmin=.3):
    r=load(f); F=feat(r); fps=r['fps']; a0,a1=int(t0*fps),min(int(t1*fps),len(F)-1); X=r['X']; best=None; pre=int(.2*fps); path=X[:,0][:,[0,2]]
    for a in range(max(a0,pre),a1-int(d0*fps),(2 if a1-a0<900 else 4)):
        bs=np.arange(a+int(d0*fps),min(a+int(d1*fps),a1)); 
        if not len(bs): continue
        d=np.sqrt(((F[bs]-F[a])**2).sum(1))
        if walk:
            D=path[bs]-path[a]; L=np.linalg.norm(D,axis=1); m=path[(a+bs)//2]-path[a]; dev=np.abs(D[:,0]*m[:,1]-D[:,1]*m[:,0])/np.maximum(L,.1); d=d+np.abs(r['h'][bs]-r['h'][a])*1.5+dev*2.5+9*(L/((bs-a)/fps)<vmin)
        else: d=d+np.abs(r['h'][bs]-r['h'][a])*.8+np.linalg.norm(path[bs]-path[a],axis=1)*1.
        k=d.argmin()
        if best is None or d[k]<best[0]: best=(d[k],a,int(bs[k]))
    return best
def resample(W,P,n): # to n frames spread over len-1 source steps
    t=np.linspace(0,len(W)-1,n); i=np.minimum(t.astype(int),len(W)-2); k=(t-i)[:,None]; return slerp(W[i],W[i+1],k[...,None]),P[i]*(1-k)+P[i+1]*k
def straighten(W,P,h,o): q=ry(-h); return qmul(q,W),qrot(q,P-np.array([o[0],0,o[1]]))
def looped(f,a,b,walk,fade=.4):
    """Seamless loop a..b: the last `fade` seconds melt into what came before a. Returns in-place W,P (n+0 frames) and speed."""
    r=load(f); fps=r['fps']; k=min(int(fade*fps),a-1); W,P=r['W'],r['P']; h=lambda i:r['h'][i]; feat(r)
    if walk: d=P[b]-P[a]; hd=np.arctan2(d[0],d[2]); L=np.hypot(d[0],d[2])
    else: hd=np.mean(r['h'][a:b]); L=0
    W1,P1=straighten(W[a:b+1],P[a:b+1],hd,P[a][[0,2]]); m=b-a; tt=np.arange(m+1)/m
    if walk: dy=r['h'][b]-r['h'][a]; W1=qmul(ry(-(tt-.5)*dy)[:,None],W1); P1[:,2]-=tt*L; P1[:,0]-=tt*(P1[-1,0]-P1[0,0])
    # the run-up to a, laid on the end
    W0,P0=straighten(W[a-k:a+1],P[a-k:a+1],hd,P[a][[0,2]])
    if walk: W0=qmul(ry(.5*dy)[None],W0); t0=np.arange(-k,1)/m; P0[:,2]-=t0*L; 
    w=ss(np.arange(k+1)/k); W1[-k-1:]=slerp(W1[-k-1:],W0,w[:,None,None]); P1[-k-1:]=P1[-k-1:]*(1-w[:,None])+P0*w[:,None]
    n=round(m/fps*FPS); W2,P2=resample(W1,P1,n+1); P2=P2[:n]; W2=W2[:n]; P2[:,[0,2]]-=P2[:,[0,2]].mean(0); return W2,P2,L/(n/FPS)
def once(f,t0,t1,speed=1.):
    r=load(f); feat(r); a,b=int(t0*r['fps']),int(t1*r['fps']); W,P=straighten(r['W'][a:b+1],r['P'][a:b+1],r['h'][a],r['P'][a][[0,2]]); return resample(W,P,round((b-a)/r['fps']/speed*FPS)+1)
SOLE={s:(np.array([0,-REST[FT[s][2]][1],-.045]),np.array([0,-REST[FT[s][3]][1],0])) for s in 'lr'}
def runs(c,loop): # [from,to) stretches; a loop's may run past the end
    n=len(c); 
    if c.all(): return [[0,n]]
    if not c.any(): return []
    if loop: s=int(np.argmin(c)); d=np.roll(c,-s)
    else: s=0; d=c
    e=np.flatnonzero(np.diff(np.concatenate([[0],d.astype(int),[0]]))); return [[int(x+s),int(y+s)] for x,y in zip(e[::2],e[1::2])]
def tidy(c,loop,gap=2,least=3): # no single-frame flicker
    c=c.copy(); n=len(c)
    for val,lim in((False,gap),(True,least)):
        for a,b in runs(c==val,loop):
            if b-a<=lim and (loop or (a>0 and b<n)): c[np.arange(a,b)%n]=not val
    return c
def ik(W,X,s,T): # thigh and calf so that the ankle is at T; the knee keeps its side
    t,c,f,_=FT[s]; H=X[:,t]; l1=np.linalg.norm(REST[c]-REST[t]); l2=np.linalg.norm(REST[f]-REST[c]); d=T-H; D=np.linalg.norm(d,axis=1); D2=np.clip(D,.2,(l1+l2)*.9995); u=d/D[:,None]
    fw=qrot(W[:,t],np.array([0,0,1.]))*.05+(X[:,c]-(X[:,t]+X[:,f])/2); fw=norm(fw-u*np.sum(fw*u,1,keepdims=True)); ca=np.clip((l1*l1+D2*D2-l2*l2)/(2*l1*D2),-1,1); K=H+u*(l1*ca)[:,None]+fw*(l1*np.sqrt(1-ca*ca))[:,None]; F=H+u*D2[:,None]
    W=W.copy(); W[:,t]=qmul(between(X[:,c]-X[:,t],K-H),W[:,t]); W[:,c]=qmul(between(X[:,f]-X[:,c],F-K),W[:,c]); return W
def blur(x,k,loop):
    if loop: return np.mean([np.roll(x,i,0) for i in range(-k,k+1)],0)
    return smooth(x,2*k+1)
def plant(W,P,speed,loop,vmax=.35,hmax=.05,jog=False,stride=1.,width=1.,lift=0.,pin=False,keep=False):
    """Feet that touch the ground stay where they are: finds the contacts, fixes heel and ball in the world, solves the legs."""
    n=len(W); t=np.arange(n)/FPS; X=body(W,P); W=W.copy()
    for s in 'lr': # every suit measures the foot's pitch a little differently: on the ground the sole must be level
        f,b=FT[s][2:]; q=W[:,f]; y=np.minimum(X[:,b,1],X[:,f,1]-.05); B=X[:,b]+[0,0,0]; v=np.linalg.norm(np.gradient(B+np.stack([0*t,0*t,t*speed],1),1/FPS,axis=0)[:,[0,2]],axis=1); m=(v<vmax*(3 if jog else 1))&(y<np.percentile(y,60)); fd=qrot(q,np.array([0,0,1.])); a=np.arcsin(np.clip(fd[:,1],-1,1)); low=m&(np.abs(a)<.45)
        if low.sum()>3: h=np.histogram(a[low],np.arange(-.46,.47,.04)); c=h[1][h[0].argmax()]+.02; c=np.median(a[low&(np.abs(a-c)<.06)]) if (low&(np.abs(a-c)<.06)).any() else c; W[:,f]=qmul(q,axang([1,0,0],np.full(n,c))); W[:,b]=qmul(W[:,b],axang([1,0,0],np.full(n,c))); globals().setdefault('PITCH',{})[s]=round(float(np.degrees(c)),1)
    X=body(W,P); go=np.zeros((n,3)); go[:,2]=t*speed; pts={}
    for s in 'lr':
        f,b=FT[s][2:]; q=W[:,f]; pts[s]=[X[:,f]+qrot(q,SOLE[s][0]),X[:,b]+qrot(q,SOLE[s][1])]
    base=np.percentile(np.concatenate([np.minimum(pts[s][0][:,1],pts[s][1][:,1]) for s in 'lr']),12 if not jog else 6); P=P.copy(); base=0. if keep else base; P[:,1]-=base; X[:,:,1]-=base
    con={}; D={}; Wf={}
    for s in 'lr':
        t_,c_,f,b=FT[s]; H,B=[p-[0,base,0] for p in pts[s]]
        def touch(p,hm):
            q=p+go; e=np.array([0,0,n/FPS*speed]); v=(np.concatenate([q[1:],q[:1]+e])-np.concatenate([q[-1:]-e,q[:-1]]))*FPS/2 if loop else np.gradient(q,1/FPS,axis=0); return tidy((np.hypot(v[:,0],v[:,2])<vmax*(3. if jog else 1))&(p[:,1]<hm),loop)
        cb,ch=touch(B,hmax),touch(H,hmax*.9); flat=cb&ch
        if pin: cb=ch=flat=np.ones(n,bool)
        # level the sole while flat, keep the recorded roll of the foot otherwise
        q=W[:,f]; n_=qrot(q,UP); lev=qmul(between(n_,np.broadcast_to(UP,n_.shape)),q); w=np.maximum(blur(flat.astype(float),2,loop),flat)[:,None]; q=slerp(q,lev,w); Wf[s]=q
        yq=ry(yaw(q)); foot=qrot(q,REST[b]-REST[f]); hb=qrot(q,SOLE[s][1])+foot; hh=qrot(q,SOLE[s][0]); ank=X[:,f]; tgt=ank.copy(); any_=cb|ch; con[s]=runs(any_,loop)
        if stride!=1 or width!=1: # longer steps, narrower track
            c=(X[:,FT['l'][0]]+X[:,FT['r'][0]])/2; ank=ank.copy(); ank[:,2]=c[:,2]+(ank[:,2]-c[:,2])*stride; ank[:,0]=c[:,0].mean()+(ank[:,0]-c[:,0].mean())*width
        for a,e in con[s]:
            i=np.arange(a,e); j=i%n; sh=np.zeros((len(i),3)); sh[:,2]=((i//n)*n+j)/FPS*speed*stride; fl=flat[j]; w=(fl if fl.any() else np.ones(len(i),bool)).astype(float); wb=cb[j]
            ball=(ank[j]+hb[j]+sh); heel=(ank[j]+hh[j]+sh); use=w*wb if (w*wb).any() else w; Lb=(ball*use[:,None]).sum(0)/use.sum(); Lb[1]=0
            m=j[np.argmax(use)]; Lh=Lb+qrot(yq[m],(REST[f]+SOLE[s][0])-(REST[b]+SOLE[s][1]))*[1,0,1]
            if not wb.any(): Lh=heel.mean(0)*[1,0,1]
            # heel alone first, then the ball: roll over from one to the other
            k=np.where(wb,1.,0.); k=blur(k,1,False) if len(k)>3 else k; tgt[j]=((Lb-hb[j]+0)*k[:,None]+(Lh-hh[j])*(1-k)[:,None])-sh
        d=tgt-ank # carry the correction smoothly through the swing
        air=~any_
        if any_.any():
            for a,e in runs(air,loop):
                i=np.arange(a,e); d0=d[(a-1)%n] if loop or a>0 else d[min(e,n-1)]; d1=d[e%n] if loop or e<n else d0; k=ss((i-a+1)/(e-a+1))[:,None]; d[i%n]=d0*(1-k)+d1*k
        D[s]=ank+d; low=np.minimum((D[s]+hb)[:,1],(D[s]+hh)[:,1]); D[s][:,1]+=np.maximum(0,-low); con[s+'b']=cb
    # hips low enough for both legs to reach
    need=np.zeros(n); slack=np.full(n,1.)
    for s in 'lr':
        t_,c_,f,_=FT[s]; L=(np.linalg.norm(REST[c_]-REST[t_])+np.linalg.norm(REST[f]-REST[c_]))*.998; h=X[:,t_]; hz=np.hypot(*(D[s]-h)[:,[0,2]].T); top=D[s][:,1]+np.sqrt(np.maximum(L*L-hz*hz,.01)); need=np.maximum(need,h[:,1]-top); slack=np.minimum(slack,top-h[:,1])
    up=lift*blur(np.clip(slack,0,.09),2 if speed else 9,loop); P[:,1]+=up; need=np.maximum(need,up-slack) # suits measure knees as if never quite straight: stand up into the slack
    drop=need.copy()
    for k in range(1,5): drop=np.maximum(drop,np.maximum(np.roll(need,k),np.roll(need,-k)) if loop else np.maximum(np.concatenate([np.repeat(need[:1],k),need[:-k]]),np.concatenate([need[k:],np.repeat(need[-1:],k)])))
    drop=blur(drop,3,loop); P=P-np.stack([0*drop,drop,0*drop],1); X=body(W,P)
    for s in 'lr':
        W=ik(W,X,s,D[s]); f,b=FT[s][2:]; W[:,f]=Wf[s]; w=np.maximum(blur(con[s+'b'].astype(float),2,loop),con[s+'b'])[:,None]
        W[:,b]=slerp(Wf[s],ry(yaw(Wf[s])),w) # toes stay flat while the heel comes up
    return W,P,{s:con[s] for s in 'lr'},float(drop.max())
def slide(W,P,feet,speed,loop): # worst and mean speed of a planted ball or heel over the ground, m/s
    n=len(W); X=body(W,P); out=[]
    for s in 'lr':
        f,b=FT[s][2:]; B=X[:,b]+qrot(W[:,b],SOLE[s][1]); H=X[:,f]+qrot(W[:,f],SOLE[s][0])
        for a,e in feet[s]:
            for i in range(a,e-1):
                g=lambda p,i:p[i%n]+np.array([0,0,i/FPS*speed]); out.append(min(np.linalg.norm(g(p,i+1)-g(p,i))*FPS for p in(B,H)))
    return (max(out),float(np.mean(out))) if out else (0,0)
CL={}; INFO={}
def put(name,W,P,loop,speed=0,feet=None,**k):
    n=len(W); Q=local(W); Q=np.stack([cont(Q[:,j]) for j in range(22)],1); CL[name]=(Q,P,W); sl=slide(W,P,feet,speed,loop) if feet else (0,0)
    INFO[name]=dict(n=n,loop=bool(loop),speed=round(float(speed),4),**({'feet':feet} if feet else {}),**k)
    d=np.abs(body(W,P)[0]-body(W,P)[-1]).max() if loop else 0; st=np.abs(np.diff(body(W,P)+0,axis=0)).max() if n>1 else 0
    print(f'{name:14s} {n:4d} fr {n/FPS:5.2f}s speed {speed:5.3f}  slide max {sl[0]:.3f} mean {sl[1]:.3f}  seam {d*100:4.1f} cm (largest step {st*100:.1f})',flush=True)
def walk(name,f,t0,t1,d0,d1,over=None,jog=False,stride=1.,width=1.,after=None,fade=.18,lift=.62,**k):
    b=best_loop(f,t0,t1,d0,d1,True,.32); W,P,v=looped(f,b[1],b[2],True,fade); r=load(f); print(f'  {f} {b[1]/r["fps"]:.2f}-{b[2]/r["fps"]:.2f}s match {b[0]:.3f}',end=' ')
    if over: W=over(W,P)
    W,P,ft,dr=plant(W,P,v,True,vmax=.45,jog=jog,hmax=.06 if jog else .05,stride=stride,width=width,lift=lift); W=after(W,P) if after else W; print(f'hips -{dr*100:.1f}cm pitch',PITCH); put(name,W,P,True,v*stride,ft,**k)
def stand(name,f,t0,t1,d0,d1,over=None,fade=.7,pin=False,slow=1.,**k):
    b=best_loop(f,t0,t1,d0,d1,False); W,P,_=looped(f,b[1],b[2],False,fade); r=load(f); print(f'  {f} {b[1]/r["fps"]:.2f}-{b[2]/r["fps"]:.2f}s match {b[0]:.3f}',end=' ')
    if slow!=1: # calmer hands: stretched in time, then the limbs' quickest jerks evened out
        n=len(W); u=np.arange(int(n*slow))/slow; i=u.astype(int)%n; w=(u%1)[:,None]; Q=slerp(W[i],W[(i+1)%n],w[...,None]); P=P[i]*(1-w)+P[(i+1)%n]*w; g=np.exp(-.5*(np.arange(-5,6)/1.8)**2); q0=Q; Q=sum(a*np.roll(q0,j,0)*np.where((np.roll(q0,j,0)*q0).sum(-1,keepdims=True)<0,-1,1) for a,j in zip(g,range(-5,6))); W=Q/np.linalg.norm(Q,axis=-1,keepdims=True)
    if over: W=over(W,P)
    if name[:3]=='sit': X=body(W,P); P=P.copy(); P[:,1]+=.54-(X[:,14,1]+X[:,18,1]).mean()/2 # hips on a 45 cm bench
    W,P,ft,dr=plant(W,P,0,True,vmax=.13,lift=0 if name[:3]=='sit' else .55,pin=pin,keep=name[:3]=='sit'); print(f'hips -{dr*100:.1f}cm pitch',PITCH); put(name,W,P,True,0,ft,**k)
def act(name,f,t0,t1,speed=1,ease=.6,over=None,hold=0,**k): # once, from a rest pose back to one
    W,P=once(f,t0,t1,speed); n=len(W); m=int(ease*FPS); P=np.concatenate([P,np.repeat(P[-1:],hold,0)]); W=np.concatenate([W,np.repeat(W[-1:],hold,0)]); n+=hold; Q=local(W); w=ss((np.arange(n)-(n-1-m))/m)[:,None,None]; Q[:,1:14]=slerp(Q[:,1:14],np.broadcast_to(Q[:1,1:14],Q[:,1:14].shape),w); W=fk(Q,P)[0]
    if over: W=over(W,P)
    W,P,ft,dr=plant(W,P,0,False,vmax=.2,lift=.5); X=body(W,P); print(f'  {f} hips -{dr*100:.1f}cm'); put(name,W,P,False,0,ft,end=[round(float(P[-1,0]),3),round(float(P[-1,2]),3)],**k)
def fright(W,P): # hands fly up for a moment (arms of cmu/80_48 at 4.0 s)
    r=load('cmu/80_48'); R=r['Q'][int(4.05*r['fps'])]; Q=local(W); t=np.arange(len(W))/FPS; w=(ss((t-.1)/.22)*(1-ss((t-.75)/.75)))[:,None]
    for j in ARMS[:-2]: Q[:,I[j]]=slerp(Q[:,I[j]],np.broadcast_to(R[I[j]],(len(W),4)),w*.8)
    return fk(Q,P)[0]
def upper(f,t0,t1,joints,relax=0.): # lay the arms (and head) of another recording on a clip, turned with the chest
    def go(W,P):
        n=len(W); b=best_loop(f,t0,t1,(t1-t0)*.7,t1-t0,False); V,_,_=looped(f,b[1],b[2],False,.5); i=np.arange(n)%len(V); # repeats inside the clip; its own loop is smooth
        m=max(1,round(n/len(V))); t=np.arange(n)/n*m*len(V); a=t.astype(int)%len(V); c=(a+1)%len(V); V=slerp(V[a],V[c],(t%1)[:,None,None]); Q=local(W); R=local(V)
        for j in joints: Q[:,I[j]]=R[:,I[j]]
        if relax: Q[:,1:4]=slerp(Q[:,1:4],R[:,1:4],relax)
        return fk(Q,P)[0]
    return go
ARMS=['clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','neck_01','head']
RARM=['clavicle_r','upperarm_r','lowerarm_r','hand_r','neck_01','head']
def arm(W,X,s,T,H,out=None): # upper arm and forearm so that the wrist is at T; H = the hand's own turn
    a,b,c=I['upperarm_'+s],I['lowerarm_'+s],I['hand_'+s]; S=X[:,a]; l1=np.linalg.norm(REST[b]-REST[a]); l2=np.linalg.norm(REST[c]-REST[b]); d=T-S; D=np.linalg.norm(d,axis=1); u=d/D[:,None]; D=np.clip(D,.12,(l1+l2)*.999)
    e=X[:,b]-(S+X[:,c])/2+.02*qrot(W[:,I['spine_03']],np.array([.6 if s=='l' else -.6,-.4,-.7])) if out is None else np.broadcast_to(out,S.shape); e=norm(e-u*np.sum(e*u,1,keepdims=True)); ca=np.clip((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1); E=S+u*(l1*ca)[:,None]+e*(l1*np.sqrt(1-ca*ca))[:,None]; F=S+u*D[:,None]; W=W.copy()
    W[:,a]=qmul(between(X[:,b]-S,E-S),W[:,a]); W[:,b]=qmul(between(X[:,c]-X[:,b],F-E),W[:,b]); W[:,c]=H; return W
def pockets(W,P): # hands stay where the standing actor put them in the pockets, seen from the hips and a little from the thigh
    r=load('raw/HandsInPockets_ID'); a,b=int(9*r['fps']),int(20*r['fps']); V,Y=r['W'][a:b],r['X'][a:b]; X=body(W,P)
    for s in 'lr':
        t=I['thigh_'+s]; h=I['hand_'+s]; p=qrot(qinv(V[:,0]),Y[:,h]-Y[:,t]).mean(0); q=norm(cont(qmul(qinv(V[:,0]),V[:,h])).mean(0)); base=slerp(W[:,0],W[:,t],np.full((len(W),1),.3)); W=arm(W,X,s,X[:,t]+qrot(base,p),qmul(base,np.broadcast_to(q,base.shape)))
    return W
def feminine(W,P): # hips swing more, shoulders less
    W=W.copy(); m=norm(cont(W[:,0]).mean(0)); d=qmul(W[:,0],qinv(m[None])); d=np.where(d[:,3:]<0,-d,d); d2=d.copy(); d2[:,1]*=1.35; d2[:,2]*=1.9; W[:,0]=qmul(norm(d2),np.broadcast_to(m,d.shape)); W[:,1]=slerp(W[:,0],W[:,2],np.full((len(W),1),.5))
    for i in(3,4): c=norm(cont(W[:,i]).mean(0)); W[:,i]=slerp(np.broadcast_to(c,W[:,i].shape),W[:,i],np.full((len(W),1),.7))
    for s in 'lr': # upper arms nearer to the ribs, forearms a little out
        z=-1 if s=='l' else 1; W[:,I['upperarm_'+s]]=qmul(axang([0,0,1],np.full(len(W),z*.06)),W[:,I['upperarm_'+s]]); W[:,I['lowerarm_'+s]]=qmul(axang([0,0,1],np.full(len(W),-z*.13)),W[:,I['lowerarm_'+s]])
    return W
def main():
    walk('walk_relaxed','cmu/35_02',.1,3.3,1.9,2.7)
    walk('walk_brisk','cmu/07_10',.1,2.5,1.8,2.4)
    walk('walk_old','cmu/142_07',2,69,1.9,2.9,stride=1.5,lift=.25)
    walk('walk_phone','cmu/06_01',.1,4,2.1,2.8,over=upper('cmu/79_80',2.6,6.6,RARM,.35),hold={'r':'phone'})
    walk('walk_call','cmu/16_15',.1,3.8,2.1,2.8,over=upper('raw/OnPhoneRight_ID',9,29,RARM),hold={'r':'phone'})
    walk('walk_pockets','cmu/16_58',.1,2.9,1.9,2.6,after=pockets)
    walk('walk_woman','cmu/16_47',.1,3.4,1.9,2.6,over=feminine,width=.45)
    walk('jog','cmu/35_18',.1,1.5,.6,.9,jog=True,fade=.12,lift=.4)
    stand('idle_shift','cmu/77_02',.3,7.8,5,7.4,pin=True)
    stand('idle_look','cmu/113_21',.4,11.3,7,10.6,pin=True)
    stand('idle_hips','cmu/137_37',26.6,32.4,3.5,5.7,pin=True)
    stand('idle_arms','raw/ArmsFolded_ID',7,24.5,8,12,pin=True)
    stand('idle_phone','cmu/113_21',.4,11.3,4,7,over=upper('cmu/79_80',2.6,6.6,ARMS,.4),pin=True,hold={'r':'phone'})
    stand('idle_listen','cmu/18_08',2.6,9.9,4.5,7.3,pin=True)
    stand('talk_a','cmu/19_08',.8,17,9,15)
    stand('talk_b','cmu/18_08',8.4,17,5,8.5,pin=True)
    stand('talk_c','cmu/80_48',.9,9.6,5,8.6,fade=.5,slow=1.45)
    stand('sit_bench','cmu/86_15',16.5,27.5,6,10.5,pin=True)
    stand('sit_phone','cmu/86_15',16.5,27.5,5,8,over=upper('cmu/79_80',2.6,6.6,ARMS,.25),pin=True,hold={'r':'phone'})
    stand('sweep','cmu/143_28',.5,4.2,1.1,3.4,fade=.3,hold={'both':'broom'})
    act('wave','robo/D39',6.0,9.2,ease=.75)
    act('startle','robo/DR02',14.35,15.9,1.35,over=fright,hold=12)
def ref(): return REST.round(4).tolist()
def save():
    o=0; J_={'fps':FPS,'joints':J,'rest':ref(),'clips':{}}; buf=[]
    for k,(Q,P,W) in CL.items():
        n=len(Q); a=np.concatenate([np.round(P*1e4),np.round(Q.reshape(n,-1)*32767)],1); assert np.abs(a).max()<32768,k; buf.append(a.astype('<i2')); J_['clips'][k]={'o':o,**INFO[k]}; o+=n
    b=np.concatenate(buf).tobytes(); open(OUT+'moves.bin','wb').write(b); open(OUT+'moves.json','w').write(json.dumps(J_,separators=(',',':'))); print('moves.bin',len(b)/1e6,'MB',o,'frames; json',os.path.getsize(OUT+'moves.json'))
def bike(): # worked out by site/js/moves.js itself, for its default bike (FIT)
    js="""import {readFileSync} from 'fs'; const M=await import(process.argv[1]); M.setMoves(JSON.parse(readFileSync(process.argv[2])),new ArrayBuffer(0)); const out={},q=new Float32Array(88),p=new Float32Array(3),run=(k,n,f)=>{out[k]=[];for(let i=0;i<n;i++){f(i,n);out[k].push([...p,...q]);}};
    run('mount',67,i=>M.mountPose(i/30,q,p)); run('dismount',67,i=>M.mountPose(M.MOUNT.dur-i/30,q,p)); run('pedal_sit',25,(i,n)=>M.ridePose({crank:i/n*2*Math.PI},q,p)); run('pedal_stand',28,(i,n)=>M.ridePose({crank:i/n*2*Math.PI,stand:1},q,p)); run('wheelie',45,(i,n)=>{const s=Math.sin(i/n*2*Math.PI);M.ridePose({crank:1.45+.12*s,wheelie:1+.12*s,pitch:.62+.03*s},q,p)}); console.log(JSON.stringify(out));"""
    with tempfile.TemporaryDirectory() as d:
        open(d+'/moves.mjs','w').write(open(OUT+'../js/moves.js').read()); open(d+'/m.json','w').write(json.dumps({'fps':FPS,'rest':ref(),'clips':{}})); r=json.loads(subprocess.check_output(['node','--input-type=module','-e',js,d+'/moves.mjs',d+'/m.json']))
    for k,v in r.items():
        v=np.array(v); W,_=fk(v[:,3:].reshape(-1,22,4),v[:,:3]); lp=k[0] in 'pw'; put(k,W,v[:,:3],lp,0,None,made=True,**({'crank':[0,1]} if k[0]=='p' else {}))
if __name__=='__main__': main(); bike(); save()
