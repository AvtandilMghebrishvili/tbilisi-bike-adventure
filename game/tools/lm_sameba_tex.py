# Carved stone for the cathedral: one 1024x1024 picture, own work, no sources. R,G = slope, B = height.
# Bands (tile in u): v 0-.25 plait, .25-.5 vine scroll, .5-.625 rope, .625-.75 dog-tooth; bottom quarter: four panels (cross in a ring, figures, rosette, knot).
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
S=1024; H=np.zeros((S,S)); tau=2*np.pi
def grid(h,w,un): v,u=np.mgrid[0:h,0:w]; return (u+.5)/w*un,(v+.5)/h
def tube(d,w): return np.sqrt(np.clip(1-(d/w)**2,0,1))
# plait: three strands of double thread
u,v=grid(256,S,4); h=np.zeros_like(u)
for k in range(3):
    y=.5+.3*np.sin(tau*u+k*tau/3); s=.3*tau*np.cos(tau*u+k*tau/3)/4; d=(v-y)/np.sqrt(1+(s*.9)**2); lift=.55+.45*np.cos(2*(tau*u+k*tau/3)*1.5+k)
    h=np.maximum(h,(d.__abs__()<.115)*(.35+.4*lift)*(.62+.38*np.maximum(tube(np.abs(d)-.058,.05),0)))
edge=np.maximum(tube(v-.045,.04),tube(v-.955,.04)); H[0:256]=np.maximum(h,edge*.9)
# vine scroll with leaves
u,v=grid(256,S,4); f=u%1; sgn=np.where((u.astype(int)%2)==0,1,-1); stem=tube(v-(.5+.27*np.sin(np.pi*u)),.055)*.8; x=(f-.5)*1.0; y=(v-.5+.1*sgn); r=np.hypot(x,y); a=np.arctan2(y,x)
leaf=np.clip(1-r/(.20+.12*np.abs(np.cos(2.5*a))),0,1)**.5*(.65+.35*np.abs(np.cos(5*a))); ring=tube(r-.355,.04)*.7*(np.abs(v-.5)<.42); H[256:512]=np.maximum.reduce([stem,leaf*.95,ring,edge*.9])
# rope
u,v=grid(128,S,16); H[512:640]=tube(v-.5,.46)*(.6+.4*np.abs(np.sin(np.pi*(u+v*1.1))))
# dog-tooth
u,v=grid(128,S,12); f=np.abs(u%1-.5)*2; H[640:768]=np.clip(1-np.maximum(f,np.abs(v-.5)*2.1),0,1)*.95
def panel(): return np.mgrid[-1:1:256j,-1:1:256j][::-1]
x,y=panel(); r=np.hypot(x,y); a=np.arctan2(y,x)
fr=np.maximum(tube(np.maximum(abs(x),abs(y))-.93,.06),0)
cr=np.zeros_like(r)
for q in range(4):
    X=x*np.cos(q*np.pi/2)+y*np.sin(q*np.pi/2); Y=-x*np.sin(q*np.pi/2)+y*np.cos(q*np.pi/2); cr=np.maximum(cr,((X>0)&(X<.62)&(abs(Y)<.09+.3*np.clip(X,0,1)**1.6))*.75)
H[768:,0:256]=np.maximum.reduce([cr,tube(r-.76,.09)*.9,fr])
# two standing figures under arches
P=np.zeros_like(r)
for cx in (-.42,.42):
    head=np.clip(1-((x-cx)**2+(y+.42)**2)/.022,0,1)**.5; halo=tube(np.hypot(x-cx,y+.42)-.23,.035)*.6; w=.17+.10*np.clip(y+.2,0,1); body=((y>-.27)&(y<.72))*np.sqrt(np.clip(1-((x-cx)/w)**2,0,1))*(.72+.12*np.sin((x-cx)*48)); arm=tube((y-.02)+.5*abs(x-cx),.06)*(abs(x-cx)<.2)*.95
    P=np.maximum.reduce([P,head*.95,halo,body,arm,tube(np.where(y<-.35,np.hypot(x-cx,y+.35),abs(x-cx))-.37,.045)*.8])
H[768:,256:512]=np.maximum(P,fr)
ro=np.clip(1-r/.8,0,1)**.4*(.45+.55*np.abs(np.cos(6*a)))*(r>.2)+(r<=.2)*(.6+.4*np.sqrt(np.clip(1-(r/.2)**2,0,1))); H[768:,512:768]=np.maximum.reduce([ro*.9*(r<.8),tube(r-.84,.06)*.8,fr])
k=np.zeros_like(r)
for (p,q) in ((1,1),(1,-1)):
    for o in (-1.2,-.6,0,.6,1.2):
        d=(x*p+y*q)/1.414-o*.7071; over=.5+.5*np.sign(np.sin((x*q-y*p)*np.pi/.6*1.0+o*5)*(1 if q>0 else -1)); k=np.maximum(k,tube(d,.12)*(.55+.35*over))
H[768:,768:]=np.maximum(k*(np.maximum(abs(x),abs(y))<.84),fr)
rng=np.random.default_rng(3); n=gf(rng.standard_normal((S,S)),1.2,mode='wrap'); n/=n.std(); m=gf(rng.standard_normal((S,S)),7,mode='wrap'); m/=m.std()
H=gf(H,1.1)*(1+.05*m)+.018*n
gx=(np.roll(H,-1,1)-np.roll(H,1,1))*5; gy=(np.roll(H,-1,0)-np.roll(H,1,0))*5
o=np.stack([np.clip(.5+gx*.25,0,1),np.clip(.5+gy*.25,0,1),np.clip(H,0,1)],-1); Image.fromarray((o*255).astype('uint8')).save('site/tex/lm-sameba-n.webp',quality=82,method=6); Image.fromarray((o*255).astype('uint8')).save('/tmp/sb_orn.png')
