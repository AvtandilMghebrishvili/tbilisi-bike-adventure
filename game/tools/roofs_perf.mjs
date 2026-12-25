import { open } from './lib.mjs';
const o=await open('lab.html?m=js/detail/roofs.js',300,200);await o.p.waitForFunction(()=>window.ready,null,{timeout:120000});
console.log(JSON.stringify(await o.p.evaluate(async()=>{
 const T=await import('/lib/three.module.js'),w=await import('/js/world.js'),r=await import('/js/detail/roofs.js'),W=w.W;await w.load(()=>{});r.init();await r.init.ready;
 const out=[];let sk=0,bad=0,poly=0;const B=W.b;
 for(let i=0;i<B.n;i+=7){const O=W.outline(i);const f=r.form(B.kind[i],B.seed[i],B.w[i],B.d[i],B.h[i],B.roof[i]);if(!f.pitched)continue;sk++;let a=0;const P=O.slice();for(let j=0;j<P.length;j++){const q=P[(j+1)%P.length];a+=P[j][0]*q[1]-q[0]*P[j][1]}if(a<0)P.reverse();if(P.length>4)poly++;if(!r.skeleton(P))bad++}
 const ids=[9272,4421,5462,8807,4536,4651,7190];const cx=w.tileOf(0,0);for(const d of [0,1,-1,W.TX,-W.TX,W.TX+1])ids.push(cx+d);
 const mk=id=>{const hs=[];for(let i=W.bFirst[id];i<W.bFirst[id+1];i++){const k=B.kind[i],O=W.outline(i),par=(k==0||k==1||k==5||k==6)?0:.7;let lo=1e9;for(const p of O)lo=Math.min(lo,W.h(...p));hs.push({i,k,y:B.y[i],H:B.h[i],par,top:B.y[i]+B.h[i]+par,bot:lo-1,O,seed:B.seed[i],wc:new T.Color(0xc0b090),lo,mh:B.mh[i]})}return hs};
 for(let pass=0;pass<2;pass++)for(const id of ids){const g=new T.Group(),hs=mk(id),t=performance.now();r.tile(id,g,{houses:hs});const ms=performance.now()-t;if(pass)out.push([hs.length,Math.round(ms*10)/10,g.children[0]?.geometry.index.count/3,g.children[0]?.geometry.attributes.position.count])}
 const t=performance.now(),F=new r.FarRoofs(new T.Scene());return{sk,poly,bad,out,far:performance.now()-t,blocks:F.g.children.length,inst:F.g.children.reduce((a,m)=>a+m.userData.all,0),roofs:F.g.children.reduce((a,m)=>a+m.userData.n,0)}})));await o.close();
