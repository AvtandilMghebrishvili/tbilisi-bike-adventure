// What landmarks have standing on carriageways: node tools/onroad_test.mjs   (metres into the street, kind, place, street). About 20 places are walls of real houses that touch a lane
import { game } from './nogl.mjs';
const g=await game({query:'?still&q=mid'});
const w=await import('../site/js/world.js');const {W}=w;
const m=g.marks||globalThis.game.marks;await m.ready;
const o=[0,0,0,0];const memo=new Map();
function edges(x,z){const k=Math.floor(x/50)*9999+Math.floor(z/50);if(memo.has(k))return memo.get(k);const s=new Set();for(const i of[-1,0,1])for(const j of[-1,0,1])for(const e of W.tileEdges[w.tileOf(x+i*60,z+j*60)]||[])if(e.c<6&&!e.tu&&!e.br&&!e.vault)s.add(e);memo.set(k,s);return s}
function depth(x,z){let best=-9,E=null;for(const e of edges(x,z)){const P=e.P;let b=1e9,S=0,s=0;for(let i=1;i<e.k;i++){const ax=P[2*i-2],az=P[2*i-1],dx=P[2*i]-ax,dz=P[2*i+1]-az,l=Math.hypot(dx,dz)||1e-6,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l/l)),d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d<b){b=d;S=s+t*l}s+=l}if(b>25)continue;const q=w.halfAt(e,S)-b;if(q>best){best=q;E=e}}return[best,E]}
const out=[];
for(const c of m.solids){const[d,e]=depth(c[0],c[1]);const q=d+Math.min(c[2],1);if(q>.5&&d>-.2)out.push([q,'round r'+c[2],c[0],c[1],e])}
for(const s of m.segs){if(s[5]!==undefined)continue;const L=Math.hypot(s[2]-s[0],s[3]-s[1]),n=Math.max(1,Math.ceil(L/2));let B=[-9];for(let i=0;i<=n;i++){const x=s[0]+(s[2]-s[0])*i/n,z=s[1]+(s[3]-s[1])*i/n,[d,e]=depth(x,z);if(d>B[0])B=[d,'wall L'+L.toFixed(0),x,z,e]}if(B[0]>.5)out.push(B)}
out.sort((a,b)=>b[0]-a[0]);
const cl=[];for(const q of out){const c=cl.find(c=>Math.hypot(c[2]-q[2],c[3]-q[3])<12);if(c)c.n++;else{q.n=1;cl.push(q)}}
console.log(m.solids.length,m.segs.length,'bad',out.length,'places',cl.length);
for(const q of cl)console.log(q[0].toFixed(1),q[1],q[2].toFixed(1),q[3].toFixed(1),'c'+q[4].c,'w'+q[4].w,String(q[4].n?W.names[q[4].n]:'-').slice(0,40),'x'+q.n);
process.exit()
