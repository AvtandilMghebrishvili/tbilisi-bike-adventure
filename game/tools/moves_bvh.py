# Reads BVH mocap (100STYLE, CMU, RoboMoCap) and turns it to the common skeleton. Used by moves_build.py. numpy only.
import numpy as np, json, os
J = ['pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r']
PAR = [-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20]
I = {n:i for i,n in enumerate(J)}
def norm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def qmul(a,b):
    ax,ay,az,aw=np.moveaxis(a,-1,0); bx,by,bz,bw=np.moveaxis(b,-1,0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],-1)
def qinv(q): return q*np.array([-1,-1,-1,1.])
def qrot(q,v):
    u=2*np.cross(q[...,:3],v); return v+q[...,3:]*u+np.cross(q[...,:3],u)
def axang(ax,a):
    ax=np.asarray(ax,float); a=np.asarray(a,float)[...,None]/2; return np.concatenate([np.broadcast_to(ax,a.shape[:-1]+(3,))*np.sin(a),np.cos(a)],-1)
def between(a,b):
    a=norm(np.asarray(a,float)); b=norm(np.asarray(b,float)); return norm(np.concatenate([np.cross(a,b),1+np.sum(a*b,-1,keepdims=True)],-1))
def mat2q(m):
    m=np.asarray(m,float); q=np.empty(m.shape[:-2]+(4,)); t=np.trace(m,axis1=-2,axis2=-1)
    c=np.stack([m[...,0,0],m[...,1,1],m[...,2,2],t],-1); k=c.argmax(-1)
    for i in range(3):
        j,l=(i+1)%3,(i+2)%3; s=k==i; x=m[s]; r=np.empty((len(x),4)); r[:,i]=1+x[:,i,i]-x[:,j,j]-x[:,l,l]; r[:,j]=x[:,j,i]+x[:,i,j]; r[:,l]=x[:,l,i]+x[:,i,l]; r[:,3]=x[:,l,j]-x[:,j,l]; q[s]=r
    s=k==3; x=m[s]; q[s]=np.stack([x[:,2,1]-x[:,1,2],x[:,0,2]-x[:,2,0],x[:,1,0]-x[:,0,1],1+np.trace(x,axis1=1,axis2=2)],-1); return norm(q)
def frame(d,s): # rotation whose x is d and whose y is the part of s square to d
    x=norm(np.asarray(d,float)); y=norm(s-x*np.sum(x*s,-1,keepdims=True)); return mat2q(np.stack([x,y,np.cross(x,y)],-1)[None])[0]
def cont(q): # keep neighbours in time on the same side
    q=q.copy(); s=np.sign(np.sum(q[1:]*q[:-1],-1)); s[s==0]=1; q[1:]*=np.cumprod(s,0)[...,None]; return q
def slerp(a,b,t):
    d=np.sum(a*b,-1,keepdims=True); b=np.where(d<0,-b,b); return norm(a*(1-t)+b*t)

def bvh(path):
    head,mot=open(path).read().split('MOTION'); names=[];off=[];par=[];ch=[];st=[];end=False
    for l in head.splitlines():
        w=l.split()
        if not w: continue
        if w[0] in('ROOT','JOINT'): names.append(w[1]);par.append(st[-1] if st else -1);off.append(None);ch.append([]);cur=len(names)-1
        elif w[0]=='End': cur=-2
        elif w[0]=='{': st.append(cur)
        elif w[0]=='}': st.pop()
        elif w[0]=='OFFSET':
            v=[float(x) for x in w[1:4]]
            if st[-1]>=0: off[st[-1]]=v
        elif w[0]=='CHANNELS': ch[st[-1]]=w[2:]
    L=[l for l in mot.strip().splitlines() if l.strip()]; D=np.array([l.split() for l in L[2:]],float); n=len(D); k=0; Q=np.zeros((n,len(names),4)); root=np.zeros((n,3)); ax={'X':0,'Y':1,'Z':2}
    for j,c in enumerate(ch):
        q=np.tile([0,0,0,1.],(n,1))
        for x in c:
            if x[1:]=='position':
                if j==0: root[:,ax[x[0]]]=D[:,k]
            else: q=qmul(q,axang(np.eye(3)[ax[x[0]]],np.radians(D[:,k])))
            k+=1
        Q[:,j]=q
    off=np.array(off); W=np.zeros_like(Q); P=np.zeros((n,len(names),3)); R=np.zeros((len(names),3))
    for j,p in enumerate(par):
        if p<0: W[:,j]=Q[:,j]; P[:,j]=root
        else: W[:,j]=qmul(W[:,p],Q[:,j]); P[:,j]=P[:,p]+qrot(W[:,p],off[j]); R[j]=R[p]+off[j]
    return names,R,W,P
MAPS = {
 'style':dict(pelvis='Hips',spine_01='Chest',spine_02='Chest3',spine_03='Chest4',neck_01='Neck',head='Head',clavicle_='{}Collar',upperarm_='{}Shoulder',lowerarm_='{}Elbow',hand_='{}Wrist',thigh_='{}Hip',calf_='{}Knee',foot_='{}Ankle',ball_='{}Toe',fps=60,scale=.01),
 'cmu':dict(pelvis='Hips',spine_01='LowerBack',spine_02='Spine',spine_03='Spine1',neck_01='Neck1',head='Head',clavicle_='{}Shoulder',upperarm_='{}Arm',lowerarm_='{}ForeArm',hand_='{}Hand',thigh_='{}UpLeg',calf_='{}Leg',foot_='{}Foot',ball_='{}ToeBase',fps=120,scale=.0564),
 'robo':dict(pelvis='Hips',spine_01='Spine',spine_02='Spine2',spine_03='Spine4',neck_01='Neck',head='Head',clavicle_='{}Shoulder',upperarm_='{}Arm',lowerarm_='{}ForeArm',hand_='{}Hand',thigh_='{}UpLeg',calf_='{}Leg',foot_='{}Foot',ball_='{}ToeBase',fps=120,scale=.01)}

def rest_default(): # MakeHuman game_engine joints (mpfb2 rig.game_engine.json), y up, facing +z, feet on 0
    r=json.load(open('/home/user/assets/moves/mh/rig.game_engine.json')); f=lambda n:r[n]['head']['default_position']; c=lambda p:np.array([p[0],p[2]+.8183,-p[1]])
    return np.array([c(f(n)) for n in J]), {n:c(f(n)) for n in r}
_alt='/home/user/assets/moves/rest.json'
REST,FULL=rest_default()

def child(i): return {'hand_l':None,'hand_r':None,'head':None,'ball_l':None,'ball_r':None}.get(J[i],[k for k,p in enumerate(PAR) if p==i][0] if i else 1)
def fk(Q,P,rest=None):
    rest=REST if rest is None else rest; W=np.zeros(Q.shape); X=np.zeros(Q.shape[:-1]+(3,)); W[:,0]=Q[:,0]; X[:,0]=P
    for j in range(1,22): p=PAR[j]; W[:,j]=qmul(W[:,p],Q[:,j]); X[:,j]=X[:,p]+qrot(W[:,p],rest[j]-rest[p])
    return W,X
def local(W):
    Q=W.copy()
    for j in range(1,22): Q[:,j]=qmul(qinv(W[:,PAR[j]]),W[:,j])
    return Q
def retarget(path,kind,step=True):
    """-> dict(W world turns, X joints in metres on the common body, S source joints (scaled to it)) at the source's rate; root travels"""
    m=MAPS[kind]; names,R,W,P=bvh(path); ix=[]
    if kind=='robo' and 'Spine4' not in names: m={**m,'spine_02':'Spine1','spine_03':'Spine2'} # some takes have a three-part spine
    for n in J: k=m.get(n) or m[n[:-1]].format('Left' if n[-1]=='l' else 'Right'); ix.append(names.index(k))
    R=R[ix]*m['scale'];P=P[:,ix]*m['scale'];W=W[:,ix]; T=np.zeros((len(W),22,4))
    hand={s:(FULL['middle_01_'+s]-FULL['hand_'+s],FULL['index_01_'+s]-FULL['pinky_01_'+s]) for s in 'lr'}
    for i,n in enumerate(J):
        C=np.array([0,0,0,1.])
        if n[:-1] in('upperarm_','lowerarm_','thigh_','calf_'): C=between(REST[i+1]-REST[i],R[i+1]-R[i])
        elif n[:-1]=='foot_': C=between(REST[i+1]-REST[i],R[i+1]-R[i])
        elif n[:-1]=='hand_':
            d,s=hand[n[-1]]; x=R[i]-R[i-1]; C=qmul(frame(x,np.array([0,0,1.])),qinv(frame(d,s)))
        T[:,i]=qmul(W[:,i],np.broadcast_to(C,W[:,i].shape))
    for s in 'lr': # half of the hand's turn about its own length belongs to the forearm (no twist bones)
        a,h=I['lowerarm_'+s],I['hand_'+s]; d=norm(REST[h]-REST[a]); rel=qmul(qinv(T[:,a]),T[:,h]); t=np.sum(rel[:,:3]*d,-1); tw=norm(np.concatenate([d*t[:,None],rel[:,3:]],-1)); tw=np.where(tw[:,3:]<0,-tw,tw); half=norm(tw+np.array([0,0,0,1.])); T[:,a]=qmul(T[:,a],half)
    leg=lambda r:np.linalg.norm(r[I['calf_l']]-r[I['thigh_l']])+np.linalg.norm(r[I['foot_l']]-r[I['calf_l']]); k=leg(REST)/leg(R)
    X0=P[:,0]*k; hip=qrot(T[:,0],np.mean([REST[14],REST[18]],0)-REST[0]); sh=(P[:,14]+P[:,18])/2*k; X0=sh-hip
    Q=local(T); W2,X=fk(Q,X0); return dict(W=W2,Q=Q,X=X,P=X0,S=P*k,fps=m['fps'],k=k)
