import { World, W } from '/home/user/biketbilisi/tools/plots/world.mjs'; import fs from 'fs'; const B=W.b,{nearest}=World,{min,max,abs,hypot,floor}=Math;
const O=JSON.parse(fs.readFileSync('/tmp/x-hunt/osm.json'));
const inP=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if(P[i][1]>z!==P[j][1]>z&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c;};
const area=P=>{let a=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];});return abs(a/2);};
const G=50,key=(i,j)=>i*100003+j,gb=new Map(),ga=new Map(),gp=new Map();
const put=(g,q)=>{const [a,b,c,d]=q.box;if((c-a)*(d-b)>4e6)return;for(let i=floor(a/G);i<=floor(c/G);i++)for(let j=floor(b/G);j<=floor(d/G);j++){const k=key(i,j);(g.get(k)||g.set(k,[]).get(k)).push(q);}};
for(const [id,t,P] of O.poly){ if(P.length<3)continue; const X=P.map(p=>p[0]),Z=P.map(p=>p[1]),q={id,t,P,box:[min(...X),min(...Z),max(...X),max(...Z)],A:area(P)}; const isB=(t.building&&t.building!=='no'); put(isB?gb:ga,q);}
for(const [id,t,p] of O.pt){const k=key(floor(p[0]/G),floor(p[1]/G));(gp.get(k)||gp.set(k,[]).get(k)).push({id,t,p});}
const at=(g,x,z)=>(g.get(key(floor(x/G),floor(z/G)))||[]).filter(q=>x>=q.box[0]&&x<=q.box[2]&&z>=q.box[1]&&z<=q.box[3]&&inP(q.P,x,z));
const out=[]; const MAIN=new Set([1,2,3,4,5]);
for(let b=0;b<B.n;b++){ if(B.kind[b]===8)continue; const P=W.outline(b); const bx=[min(...P.map(p=>p[0])),min(...P.map(p=>p[1])),max(...P.map(p=>p[0])),max(...P.map(p=>p[1]))],A=area(P); const s=max(1,hypot(bx[2]-bx[0],bx[3]-bx[1])/9); const cnt=new Map(); let n=0,un=0; const ar=new Map();
 for(let z=bx[1]+s/2;z<bx[3];z+=s)for(let x=bx[0]+s/2;x<bx[2];x+=s)if(inP(P,x,z)){n++;const h=at(gb,x,z);if(!h.length)un++;for(const q of h)cnt.set(q,(cnt.get(q)||0)+1);for(const q of at(ga,x,z))ar.set(q,(ar.get(q)||0)+1);}
 if(!n)continue; const best=[...cnt].sort((a,c)=>c[1]/c[0].A-a[1]/a[0].A).sort((a,c)=>(c[1]>n*.4)-(a[1]>n*.4))[0]; const q=best&&best[1]>n*.35?best[0]:null; const pts=[]; for(let i=floor(bx[0]/G);i<=floor(bx[2]/G);i++)for(let j=floor(bx[1]/G);j<=floor(bx[3]/G);j++)for(const p of gp.get(key(i,j))||[])if(inP(P,...p.p))pts.push(p.t);
 const r=nearest(B.x[b],B.z[b],110,e=>!e.tu&&e.c<5); const rd=r?r.d-min(B.w[b],B.d[b])/2:999;
 out.push({b,k:B.kind[b],h:+B.h[b].toFixed(1),mh:B.mh[b],A:Math.round(A),x:+B.x[b].toFixed(1),z:+B.z[b].toFixed(1),un:+(un/n).toFixed(2),cov:q?+(best[1]/n).toFixed(2):0,qa:q?Math.round(q.A):0,id:q?.id,t:q?.t,ar:[...ar].filter(a=>a[1]>n*.5).map(a=>[a[0].t,Math.round(a[0].A),a[0].id]),pts,rd:Math.round(rd),rn:r&&r.e.n?W.names[r.e.n-1][1]:'',real:W.real.has(b)?1:0}); }
fs.writeFileSync('/tmp/x-hunt/cmp.json',JSON.stringify(out)); console.log(B.n,out.length,'no osm',out.filter(q=>!q.id).length);
process.exit();
