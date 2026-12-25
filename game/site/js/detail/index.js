// Extra geometry for near houses. Each module: { name, init(tex), tile(id, group, out) }.
// out = result of Buildings.tile: houses [{i,k,y,H,par,top,bot,E:[{a,b,l,nx,nz,shop}],O,sd,seed,wc,rk,rc,pitched,lo,mh}], signs, walls, segs.
import * as old from './old.js';
import * as grand from './grand.js';
import * as soviet from './soviet.js';
import * as modern from './modern.js';
import * as shops from './shops.js';
import * as roofs from './roofs.js';
export const DETAIL = [old, grand, soviet, modern, shops, roofs];
