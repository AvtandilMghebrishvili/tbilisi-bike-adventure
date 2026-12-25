# Looks at the finished file: python3 moves_view.py out.png [clip …]   side view above, front view below
import sys, json, numpy as np; from moves_bvh import *; from moves_sheet import draw
import os; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site/models/'); M=json.load(open(O+'moves.json')); D=np.fromfile(O+'moves.bin','<i2').reshape(-1,91)
def clip(k): c=M['clips'][k]; d=D[c['o']:c['o']+c['n']]; return c,d[:,3:].reshape(-1,22,4)/32767,d[:,:3]*1e-4
if __name__=='__main__':
    X=[];L=[]
    for k in sys.argv[2:] or M['clips']:
        c,Q,P=clip(k); x=fk(norm(Q),P)[1]; i=np.linspace(0,c['n']-1,12).astype(int)
        for v in(-1.35,3.14): X+=[qrot(axang([0,1,0],-v),y) for y in x[i]]; L+=[f'{k[:14]} {j}' for j in i]
    draw(np.array(X),sys.argv[1],L,cell=(130,190),scale=95,center=False)
