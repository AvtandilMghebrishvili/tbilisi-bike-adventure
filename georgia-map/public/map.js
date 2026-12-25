// The 3D map: every municipality is its own piece of relief that can rise. Undigitised land is white plaster, digitised land is in colour.
import * as T from './lib/three.module.js';
import { MapControls } from './lib/MapControls.js';
import { samples, bbox, centre, covered, inside, unitShape } from './geo.js';

const UP = 4.5 / 1000, FLOOR = -4, RED = '#e2001a';

export async function createMap({ canvas, ink, labels, data, places, counts }) {
  const { lon0, lat0, kx, ky, box: B, units } = data, W = B[1] - B[0], H = B[3] - B[2];
  const km = (lon, lat) => [(lon - lon0) * kx, (lat - lat0) * ky], ll = (x, y) => [lon0 + x / kx, lat0 + y / ky];
  const small = Math.min(innerWidth, innerHeight) < 600;
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2)); gl.outputColorSpace = T.LinearSRGBColorSpace;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 2, 4000);
  const loader = new T.TextureLoader(), aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
  const [bin, clay, color] = await Promise.all([
    fetch('/data/mesh.bin?v=2').then(r => { if (!r.ok) throw Error('mesh ' + r.status); return r.arrayBuffer(); }),
    loader.loadAsync('/data/clay.webp'), loader.loadAsync('/data/color.webp')]);
  for (const t of [clay, color]) { t.anisotropy = aniso; t.colorSpace = T.NoColorSpace; }

  const sheet = (w) => { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * H / W); const g = c.getContext('2d'); const t = new T.CanvasTexture(c); t.anisotropy = aniso; return { c, g, t, k: w / W }; };
  const over = sheet(small ? 2048 : 4096), mask = sheet(1024);
  const trace = (s, shape, ctx = s.g) => { ctx.beginPath(); for (const p of shape) for (const r of [p.out, ...p.holes]) { r.forEach(([a, b], i) => { const [x, y] = km(a, b); ctx[i ? 'lineTo' : 'moveTo']((x - B[0]) * s.k, (B[3] - y) * s.k); }); ctx.closePath(); } };

  // ---- pieces
  const shared = { uClay: { value: clay }, uColor: { value: color }, uMask: { value: mask.t }, uOver: { value: over.t }, uAll: { value: 0 } };
  const topV = `varying vec2 vUv; void main(){ vUv=vec2((position.x-(${B[0].toFixed(1)}))/${W.toFixed(1)},(-position.z-(${B[2].toFixed(1)}))/${H.toFixed(1)}); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
  const topF = `uniform sampler2D uClay,uColor,uMask,uOver; uniform float uAll,uHot; varying vec2 vUv;
    void main(){ vec3 k=pow(texture2D(uClay,vUv).rgb,vec3(.55)), c=texture2D(uColor,vUv).rgb; float r=max(texture2D(uMask,vUv).r,uAll);
      vec3 o=mix(k,c,smoothstep(0.,1.,r)); o=mix(o,mix(o,c,.55)*1.05+.02,uHot); vec4 l=texture2D(uOver,vUv); o=mix(o,l.rgb,l.a); gl_FragColor=vec4(o,1.); }`;
  const wallV = `attribute float t; varying float vT; varying vec3 vP; void main(){ vT=t; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`;
  const wallF = `uniform float uHot; varying float vT; varying vec3 vP; void main(){ vec3 n=normalize(cross(dFdx(vP),dFdy(vP))); float s=.86+.14*n.x; vec3 g=mix(vec3(.74,.73,.71),vec3(.93,.925,.91),vT)*s; vec3 r=vec3(.886,0.,.102)*(.62+.38*vT)*s; gl_FragColor=vec4(mix(g,r,uHot),1.); }`;
  const world = new T.Group(); scene.add(world);
  const GW = 1150, GH = 590, hgt = new Float32Array(GW * GH).fill(-1), gs = GW / W;
  const pieces = units.map((u, i) => {
    const q = new Int16Array(bin, u.o, u.nv * 3), io = u.o + u.nv * 6, ix = new Uint16Array(bin.slice(io, io + u.ni * 2)), pos = new Float32Array(u.nv * 3);
    for (let v = 0; v < u.nv; v++) { pos[v * 3] = q[v * 3] / 100; pos[v * 3 + 1] = q[v * 3 + 2] * UP; pos[v * 3 + 2] = -q[v * 3 + 1] / 100; }
    for (let t = 0; t < ix.length; t += 3) { // height grid, for labels and lines
      const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], P = o => [(pos[o] - B[0]) * gs, (pos[o + 2] + B[3]) * gs, pos[o + 1]], A = P(a), Q = P(b), C = P(c), d = (Q[1] - C[1]) * (A[0] - C[0]) + (C[0] - Q[0]) * (A[1] - C[1]);
      if (!d) continue;
      for (let y = Math.max(0, Math.floor(Math.min(A[1], Q[1], C[1]))); y <= Math.min(GH - 1, Math.max(A[1], Q[1], C[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(A[0], Q[0], C[0]))); x <= Math.min(GW - 1, Math.max(A[0], Q[0], C[0])); x++) {
        const m = ((Q[1] - C[1]) * (x - C[0]) + (C[0] - Q[0]) * (y - C[1])) / d, n = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / d;
        if (m > -.02 && n > -.02 && m + n < 1.02) hgt[y * GW + x] = m * A[2] + n * Q[2] + (1 - m - n) * C[2];
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    const wp = [], wt = [];
    for (const [s, n] of u.rings) for (let j = 0; j < n; j++) {
      const a = (s + j) * 3, b = (s + (j + 1) % n) * 3, A = [pos[a], pos[a + 1], pos[a + 2]], C = [pos[b], pos[b + 1], pos[b + 2]], A0 = [A[0], FLOOR, A[2]], C0 = [C[0], FLOOR, C[2]];
      wp.push(...A, ...A0, ...C, ...C, ...A0, ...C0); wt.push(1, 0, 1, 1, 0, 0);
    }
    const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute(wp, 3)); w.setAttribute('t', new T.Float32BufferAttribute(wt, 1));
    const hot = { value: 0 }, group = new T.Group();
    const top = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...shared, uHot: hot }, vertexShader: topV, fragmentShader: topF, side: T.DoubleSide }));
    group.add(top, new T.Mesh(w, new T.ShaderMaterial({ uniforms: { uHot: hot }, vertexShader: wallV, fragmentShader: wallF, side: T.DoubleSide })));
    const still = new T.Mesh(g, top.material); still.matrixAutoUpdate = false;
    world.add(group);
    const [cx, cy] = km(...u.c);
    return { i, group, top, still, hot, cx, cz: -cy, lift: 0, to: 0, big: 1, bigTo: 1, hotTo: 0, towers: null };
  });
  for (let k = 0; k < 5; k++) { const o = hgt.slice(); for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const i = y * GW + x; if (o[i] < 0) hgt[i] = Math.max(o[i - 1], o[i + 1], o[i - GW], o[i + GW]); } } // grow over the edge, so that border lines stay up
  const heightKm = (x, y) => { const c = Math.round((x - B[0]) * gs), r = Math.round((B[3] - y) * gs); if (c < 0 || r < 0 || c >= GW || r >= GH) return 0; return Math.max(0, hgt[r * GW + c]); };

  // ---- soft shadow on the table
  { const s = sheet(1024), pad = 1.25, c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * H / W); const g = c.getContext('2d');
    units.forEach(u => { trace(s, unitShape(u)); s.g.fill(); });
    g.filter = 'blur(16px)'; g.translate(c.width / 2, c.height / 2); g.scale(1 / pad, 1 / pad); g.drawImage(s.c, -c.width / 2, -c.height / 2);
    const m = new T.Mesh(new T.PlaneGeometry(W * pad, H * pad), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: .3, depthWrite: false, color: 0x2a2620 }));
    m.rotation.x = -Math.PI / 2; m.position.set((B[0] + B[1]) / 2 + 3, FLOOR - .3, -(B[2] + B[3]) / 2 + 5); m.renderOrder = -1; scene.add(m); }

  // ---- camera
  const ctl = new MapControls(cam, canvas);
  Object.assign(ctl, { enableDamping: true, dampingFactor: .12, minDistance: 14, maxDistance: 2000, maxPolarAngle: 1.36, zoomToCursor: true, zoomSpeed: 1.6, screenSpacePanning: false });
  let atHome = true, vw = 1, vh = 1, inset = { r: 0, b: 0 }, fly = null, dirty = true, busy = false;
  const mid = [(B[0] + B[1]) / 2 + 2, -(B[2] + B[3]) / 2 - 14];
  const homeDist = () => { const a = (vw - inset.r) / Math.max(1, vh - inset.b), t = Math.tan(16 * Math.PI / 180), v = (vh - inset.b) / vh; return Math.min(1950, Math.max(270 / t / 2 * 1.02 / v, (vw < 760 ? 610 : 680) / (2 * t * a * v))); };
  const place = (x, z, d, tilt = .72, turn = 0) => { const y = d < 250 ? heightKm(x, -z) : 0; return { t: new T.Vector3(x, y, z), p: new T.Vector3(x + Math.sin(turn) * Math.sin(tilt) * d, y + Math.cos(tilt) * d, z + Math.cos(turn) * Math.sin(tilt) * d) }; };
  function go(v, ms = 1100) {
    if (!ms || matchMedia('(prefers-reduced-motion: reduce)').matches) { ctl.target.copy(v.t); cam.position.copy(v.p); ctl.update(); draw(); return; }
    fly = { a: { t: ctl.target.clone(), p: cam.position.clone() }, b: v, s: performance.now(), ms }; draw();
  }
  function resize() {
    vw = innerWidth; vh = innerHeight; gl.setSize(vw, vh, false); cam.aspect = vw / vh;
    cam.setViewOffset(vw, vh, inset.r / 2, inset.b / 2, vw, vh); cam.updateProjectionMatrix();
    const d = Math.min(devicePixelRatio, 2); ink.width = vw * d; ink.height = vh * d; pen.setTransform(d, 0, 0, d, 0, 0); draw();
  }
  const pen = ink.getContext('2d');
  let onView = null; ctl.addEventListener('change', () => { draw(); onView?.(); }); ctl.addEventListener('start', () => { fly = null; atHome = false; });
  addEventListener('resize', resize);

  // ---- picking
  const ray = new T.Raycaster(), v2 = new T.Vector2();
  function pick(px, py) {
    v2.set(px / vw * 2 - 1, 1 - py / vh * 2); ray.setFromCamera(v2, cam);
    // always the ground as it lies: a raised piece must not steal its neighbours' clicks
    const h = ray.intersectObjects(pieces.map(p => p.still), false)[0];
    if (!h) return null;
    return { unit: pieces.findIndex(p => p.still === h.object), ll: ll(h.point.x, -h.point.z) };
  }
  const tmp = new T.Vector3();
  const unitAt = (lon, lat) => units.findIndex(u => { const b = u.bb ??= bbox(unitShape(u)); return lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3] && inside(lon, lat, unitShape(u)); });
  function screen(lon, lat, unit = -1, add = 0) { // → [x,y,visible]
    const [x, y] = km(lon, lat); tmp.set(x, heightKm(x, y) + add, -y);
    if (unit >= 0) { const g = pieces[unit].group; tmp.multiplyScalar(g.scale.x).add(g.position); }
    tmp.project(cam); return [(tmp.x + 1) / 2 * vw, (1 - tmp.y) / 2 * vh, tmp.z < 1];
  }

  // ---- state shown on the map
  let claims = [], level = 'unit', scenery = false, sel = [], parts = null, hoverPlace = null, drawing = null, pins = [], mine = new Set();
  const hatch = (() => { const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d'); g.strokeStyle = 'rgba(226,0,26,.55)'; g.lineWidth = 2.4; for (const o of [-12, 0, 12]) { g.beginPath(); g.moveTo(o - 2, 14); g.lineTo(o + 14, -2); g.stroke(); } return c; })();
  const regionsOf = {}; units.forEach((u, i) => { if (!u.x) (regionsOf[u.r] ??= []).push(i); }); // u.x: merged into a neighbour, the index stays
  function paint() {
    const { g, c, k, t } = over; g.clearRect(0, 0, c.width, c.height); g.lineJoin = 'round';
    const f = c.width / 4096;
    for (const u of units) { trace(over, unitShape(u)); g.strokeStyle = 'rgba(40,36,30,.42)'; g.lineWidth = 1.6 * f; g.stroke(); }
    // region borders: draw every region fat, then clear its inside
    const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const h = s.getContext('2d'); h.lineJoin = 'round';
    for (const ids of Object.values(regionsOf)) {
      h.globalCompositeOperation = 'source-over'; h.clearRect(0, 0, s.width, s.height); h.strokeStyle = 'rgba(30,26,22,.9)'; h.lineWidth = 6 * f;
      for (const i of ids) { trace(over, unitShape(units[i]), h); h.stroke(); }
      h.globalCompositeOperation = 'destination-out'; h.strokeStyle = '#000'; h.lineWidth = 1.5 * f;
      for (const i of ids) { trace(over, unitShape(units[i]), h); h.fill(); h.stroke(); }
      g.globalAlpha = .6; g.drawImage(s, 0, 0); g.globalAlpha = 1;
    }
    const pat = g.createPattern(hatch, 'repeat');
    for (const q of [...claims].sort((a, b) => (a.status === 'live') - (b.status === 'live'))) { // finished places go on top of a reservation around them
      if (q.host && !q.progress) continue; // joined a shared place, nothing built yet
      trace(over, q.shape);
      const live = q.status === 'live', idle = !live && !q.progress;
      if (!live) { // light tint = reserved; hatching covers only the share already done, from the south up
        g.fillStyle = 'rgba(226,0,26,.1)'; g.fill('evenodd');
        if (q.progress) { const lat = samples(q.shape, 40).map(p => p[1]).sort((a, b) => a - b), y = (B[3] - km(q.at[0], lat[Math.min(lat.length - 1, Math.floor(lat.length * q.progress / 100))])[1]) * k; g.save(); g.clip('evenodd'); g.fillStyle = pat; g.fillRect(0, y, c.width, c.height - y); g.restore(); }
      }
      g.setLineDash(idle ? [12 * f, 9 * f] : []); g.strokeStyle = live ? RED : `rgba(226,0,26,${idle ? .65 : .8})`; g.lineWidth = (live ? 5 : idle ? 2.4 : 3.2) * f; g.stroke(); g.setLineDash([]);
    }
    t.needsUpdate = true;
    const m = mask.g; m.globalCompositeOperation = 'source-over'; m.fillStyle = 'rgb(46,46,46)'; m.fillRect(0, 0, mask.c.width, mask.c.height); m.filter = 'blur(1.5px)';
    for (const q of claims) { if (q.host) continue; trace(mask, q.shape); const v = q.status === 'live' ? 255 : Math.round(46 + 1.8 * q.progress); m.fillStyle = `rgb(${v},${v},${v})`; m.fill(); }
    m.filter = 'none'; mask.t.needsUpdate = true;
  }
  // miniature houses: real building counts per km², raised where someone has built
  const boxG = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), boxM = new T.ShaderMaterial({
    vertexShader: `varying vec3 vN; varying float vY; void main(){ vN=normal; vY=position.y; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vN; varying float vY; void main(){ float s=vN.y>.5?1.:(abs(vN.x)>.5?.8:.68); gl_FragColor=vec4(vec3(1.,.985,.96)*s*(.85+.15*vY),1.); }` });
  function towers() {
    for (const p of pieces) if (p.towers) { p.group.remove(p.towers); p.towers.dispose(); p.towers = null; }
    const by = new Map(); let total = 0;
    for (const q of claims) {
      const [a, b, c, d] = bbox(q.shape), [x0, y0] = km(a, b), [x1, y1] = km(c, d), cells = [];
      for (let r = Math.max(0, Math.floor(B[3] - y1)); r <= Math.min(H - 1, B[3] - y0); r++) for (let e = Math.max(0, Math.floor(x0 - B[0])); e <= Math.min(W - 1, x1 - B[0]); e++) {
        const n = counts[r * W + e]; if (n < 40) continue; const x = B[0] + e + .5, y = B[3] - r - .5, [o, l] = ll(x, y); if (inside(o, l, q.shape)) cells.push([n, x, y, o, l]);
      }
      cells.sort((m, n) => n[0] - m[0]); cells.length = Math.min(1200, q.status === 'live' ? cells.length : Math.ceil(cells.length * q.progress / 100));
      for (const [n, x, y, o, l] of cells) { if (total > 14000) break; const u = unitAt(o, l); if (u < 0) continue; if (!by.has(u)) by.set(u, []); const list = by.get(u);
        for (let j = 0; j < 9; j++) { const h = Math.abs(Math.sin(x * 12.99 + y * 78.2 + j * 37.7) * 43758.5) % 1; if (h > .25 + n / 900) continue; total++; list.push([x + (j % 3 - 1) * .33, y + (Math.floor(j / 3) - 1) * .33, .12 + h * .12, .18 + Math.pow(h, 3) * 1.5 + Math.min(n, 1600) / 2600]); } }
    }
    const m = new T.Matrix4();
    for (const [u, list] of by) { const t = new T.InstancedMesh(boxG, boxM, list.length); list.forEach(([x, y, s, h], i) => { m.makeScale(s, h, s).setPosition(x, heightKm(x, y) - .05, -y); t.setMatrixAt(i, m); }); t.frustumCulled = false; pieces[u].towers = t; pieces[u].group.add(t); }
  }

  // ---- labels
  const el = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; labels.append(e); return e; };
  const pool = [];
  const seaLabel = el('sea', 'შავი ზღვა');
  let regionLabels = [];
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  function setLabels() {
    pins.forEach(p => p.e.remove());
    // people who joined a shared place are counted on its own pin instead of stacking theirs over it
    const hostOf = q => q.pinned || q.status === 'live' || mine.has(q.id) ? null : claims.find(k => k.pinned && (inside(...q.at, k.shape) || k.units.length && q.units.join() === k.units.join()));
    const more = new Map(), shown = claims.filter(q => { const h = q.host = hostOf(q); if (h) more.set(h, (more.get(h) ?? 0) + 1); return !h; });
    pins = shown.map(q => {
      const live = q.status === 'live', r = 15, L = 2 * Math.PI * r, v = live ? 100 : q.progress;
      const e = el('pin' + (live ? ' live' : '') + (mine.has(q.id) ? ' mine' : ''), `<svg viewBox="0 0 38 38"><circle cx="19" cy="19" r="${r}"/><circle class="p" cx="19" cy="19" r="${r}" stroke-dasharray="${L * v / 100} ${L}"/>${live ? '<path d="M12.5 19.5l4.5 4.5 8.5-9.5"/>' : ''}</svg><span><b>${esc(q.label)}</b><i>${esc(q.name)}${more.has(q) ? ' +' + more.get(q) : ''}${live ? '' : ' · ' + (q.approx ? '≈' : '') + q.progress + '%'}</i></span>`);
      e.dataset.id = q.id; return { e, q, at: q.at, unit: unitAt(...q.at) };
    });
  }
  let keep = []; // screen boxes of page elements that labels must stay clear of
  function layoutLabels(dist) {
    const taken = [...keep]; const free = (x, y, w, h) => { for (const t of taken) if (x < t[2] && x + w > t[0] && y < t[3] && y + h > t[1]) return false; taken.push([x, y, x + w, y + h]); return true; };
    const show = (e, x, y, on) => { if (on) { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } if (e._on !== on) { e._on = on; e.style.visibility = on ? 'visible' : 'hidden'; } };
    const order = [...pins].sort((a, b) => b.q.pinned - a.q.pinned || (b.q.status === 'live') - (a.q.status === 'live') || (a.q.status === 'live' ? a.q.km2 - b.q.km2 : 0) || b.at[0] - a.at[0]); // a finished town is placed before the municipality around it
    for (const p of order) {
      const [x, y, ok] = screen(...p.at, p.unit, 1.5), wide = p.w ??= p.e.offsetWidth, on = ok && x > -40 && x < vw - inset.r + 40 && y > 40 && y < vh - inset.b;
      let stem = 10, side = '';
      if (on) for (const k of [10, 52, 94, 136]) { stem = k; if (x + wide < vw - inset.r + 10 && free(x - 19, y - k - 38, wide, 42)) { side = 'r'; break; } if (x > wide && free(x - wide + 19, y - k - 38, wide, 42)) { side = 'l'; break; } }
      let mini = false; if (!side) { stem = 10; if (on) for (const k of p.q.status === 'live' ? [10, 40, 70, 100] : [10]) if (free(x - 13, y - 26 - k, 26, 30)) { mini = true; stem = k; break; } }
      p.e.classList.toggle('mini', mini); p.e.classList.toggle('left', side === 'l'); if (p.stem !== stem) { p.stem = stem; p.e.style.setProperty('--stem', stem + 'px'); p.e.style.zIndex = 200 - stem; }
      const px = side === 'l' ? x - wide + 19 : x - 19, py = y - 38 - stem; show(p.e, px, py, !!side || mini);
      p.box = side ? [px, py, px + wide, py + 38] : mini ? [x - 15, y - 28 - stem, x + 15, y - stem + 10] : null;
    }
    for (const r of regionLabels) { const [x, y, ok] = screen(...r.at), on = ok && dist > 190 && level !== 'place' && free(x - r.w / 2, y - 9, r.w, 18); show(r.e, x - r.w / 2, y - 9, on); }
    let used = 0; const max = small ? 26 : 60, far = level === 'region' && dist > 260;
    if (!far) for (const p of places) {
      if (used >= max) break;
      const c = p[5]; if (c === 2 && dist > 520 || c === 1 && dist > 120 || c === 0 && dist > 55) { if (dist > 520 || c <= 1) break; continue; }
      const [x, y, ok] = screen(p[3], p[4]); if (!ok || x < 0 || x > vw - inset.r || y < 60 || y > vh - inset.b) continue;
      if (p.pinned) continue;
      const w = p[0].length * (c === 3 ? 7.6 : 6.6) + 12; if (!free(x - 5, y - 8, w, 16)) continue;
      let e = pool[used]; if (!e) pool.push(e = el('town', '')); if (e._p !== p) { e._p = p; e.textContent = p[0]; e.className = 'town c' + c; }
      show(e, x - 3, y - 9, true); used++;
    }
    for (let i = used; i < pool.length; i++) show(pool[i], 0, 0, false);
    const s = screen(40.55, 42.25); show(seaLabel, s[0] - 40, s[1], dist > 200 && s[0] > 0 && s[0] < vw - inset.r);
  }

  // ---- 2D ink above the relief: selection, parts, drawing
  function path(shape, unit) { pen.beginPath(); for (const p of shape) for (const r of [p.out, ...p.holes]) { r.forEach(([a, b], i) => { const [x, y] = screen(a, b, unit); pen[i ? 'lineTo' : 'moveTo'](x, y); }); pen.closePath(); } }
  function inkPaint() {
    pen.clearRect(0, 0, vw, vh); pen.lineJoin = 'round';
    if (hoverPlace) { path(hoverPlace); pen.fillStyle = 'rgba(226,0,26,.14)'; pen.fill(); pen.strokeStyle = RED; pen.lineWidth = 1.6; pen.stroke(); }
    if (parts) parts.list.forEach((s, i) => { path(s); const on = i === parts.on; pen.fillStyle = on ? 'rgba(226,0,26,.3)' : 'rgba(255,255,255,.28)'; pen.fill(); pen.lineWidth = on ? 3 : 1.6; pen.strokeStyle = on ? RED : '#1a1a1a'; pen.stroke(); });
    else if (sel.length) { path(sel); pen.fillStyle = 'rgba(226,0,26,.12)'; pen.fill(); pen.strokeStyle = RED; pen.lineWidth = 2.4; pen.stroke(); }
    if (parts) parts.list.forEach((s, i) => { const [x, y] = screen(...centre(s)); pen.beginPath(); pen.arc(x, y, 13, 0, 7); pen.fillStyle = i === parts.on ? RED : '#1a1a1a'; pen.fill(); pen.fillStyle = '#fff'; pen.font = '600 14px "Noto Sans Georgian",sans-serif'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(i + 1, x, y + .5); });
    if (drawing?.pts.length) {
      const q = drawing.pts.map(p => screen(...p)); pen.beginPath(); q.forEach(([x, y], i) => pen[i ? 'lineTo' : 'moveTo'](x, y)); if (drawing.cur) pen.lineTo(...screen(...drawing.cur)); if (q.length > 2) { pen.fillStyle = 'rgba(226,0,26,.14)'; pen.fill(); }
      pen.strokeStyle = RED; pen.lineWidth = 2.4; pen.stroke(); q.forEach(([x, y], i) => { pen.beginPath(); pen.arc(x, y, i ? 4 : 7, 0, 7); pen.fillStyle = i ? RED : '#fff'; pen.fill(); pen.stroke(); });
    }
  }

  // ---- frame
  let last = 0, asked = false;
  function draw() { dirty = true; if (!asked) { asked = true; requestAnimationFrame(frame); } }
  function frame(now) {
    asked = false; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; busy = false; dirty = false;
    if (fly) { const k = Math.min(1, (performance.now() - fly.s) / fly.ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; ctl.target.lerpVectors(fly.a.t, fly.b.t, e); const u = fly.sa ??= new T.Spherical().setFromVector3(fly.a.p.clone().sub(fly.a.t)), w = fly.sb ??= new T.Spherical().setFromVector3(fly.b.p.clone().sub(fly.b.t)), turn = Math.atan2(Math.sin(w.theta - u.theta), Math.cos(w.theta - u.theta)); /* swing around, never through, the target */ cam.position.setFromSphericalCoords(u.radius + (w.radius - u.radius) * e, u.phi + (w.phi - u.phi) * e, u.theta + turn * e).add(ctl.target); if (k >= 1) fly = null; busy = true; }
    const t = ctl.target; t.x = Math.max(-300, Math.min(290, t.x)); t.z = Math.max(-170, Math.min(140, t.z)); ctl.update();
    const low = heightKm(cam.position.x, -cam.position.z) + 3; if (cam.position.y < low) { cam.position.y = low; cam.lookAt(ctl.target); }
    const f = 1 - Math.exp(-dt * 11);
    for (const p of pieces) {
      if (Math.abs(p.to - p.lift) + Math.abs(p.bigTo - p.big) * 20 + Math.abs(p.hotTo - p.hot.value) > .004) { p.lift += (p.to - p.lift) * f; p.big += (p.bigTo - p.big) * f; p.hot.value += (p.hotTo - p.hot.value) * f; busy = true; }
      else { p.lift = p.to; p.big = p.bigTo; p.hot.value = p.hotTo; }
      p.group.scale.setScalar(p.big); p.group.position.set(p.cx * (1 - p.big), p.lift, p.cz * (1 - p.big)); p.group.updateMatrixWorld();
    }
    const all = scenery ? 1 : 0; if (Math.abs(all - shared.uAll.value) > .004) { shared.uAll.value += (all - shared.uAll.value) * f; busy = true; } else shared.uAll.value = all;
    gl.render(scene, cam); layoutLabels(cam.position.distanceTo(ctl.target)); inkPaint();
    if (busy || dirty) draw();
  }

  regionLabels = Object.entries(regionsOf).filter(([id]) => id !== 'GE-TB').map(([id, ids]) => { let x = 0, y = 0, a = 0; for (const i of ids) { x += units[i].c[0] * units[i].a; y += units[i].c[1] * units[i].a; a += units[i].a; } const e = el('region', data.regions[id].n.replace(' და ქვემო სვანეთი', '')); return { e, at: [x / a, y / a], w: e.offsetWidth }; });
  resize(); go(place(...mid, homeDist()), 0); paint();

  const dist = () => cam.position.distanceTo(ctl.target);
  return {
    pick, draw, unitAt, pinAt: (x, y) => pins.find(p => p.box && x >= p.box[0] - 3 && x <= p.box[2] + 3 && y >= p.box[1] - 3 && y <= p.box[3] + 3)?.q ?? null,
    setKeep(b) { keep = b; draw(); }, height: (lon, lat) => heightKm(...km(lon, lat)) / UP,
    screenOf: (lon, lat) => screen(lon, lat, unitAt(lon, lat)),
    raise(ids, special = false) { const s = new Set(ids), d = dist(); for (const p of pieces) { const on = s.has(p.i); p.to = on ? (special ? Math.min(11, Math.max(1.6, d * .017)) : Math.min(7, Math.max(1.2, d * .011))) : 0; p.hotTo = on ? 1 : 0; p.group.renderOrder = on ? 1 : 0; } draw(); },
    setClaims(list, own) {
      claims = list; mine = own; const at = new Set(list.map(q => q.label)); places.forEach(p => { p.pinned = at.has(p[0]) && p[5] >= 2; });
      for (const q of claims) q.units = units.map((u, i) => i).filter(i => { const [a, b, c, d] = units[i].bb ??= bbox(unitShape(units[i])), [e, f, g, h] = q.bb; return a < g && c > e && b < h && d > f && covered(unitShape(units[i]), [q.shape], 14) > .5; });
      setLabels(); paint(); towers(); draw();
    },
    setLevel(l) { level = l; draw(); }, setScenery(v) { scenery = v; draw(); },
    select(shape, list = null, on = -1) { sel = shape ?? []; parts = list ? { list, on } : null; draw(); },
    hoverPlace(s) { if (hoverPlace !== s) { hoverPlace = s; draw(); } },
    setDrawing(d) { drawing = d; draw(); },
    setInset(r, b) { if (r === inset.r && b === inset.b) return resize(); inset = { r, b }; resize(); if (atHome) go(place(...mid, homeDist()), 350); },
    fit(shape) { atHome = false; const [a, b, c, d] = bbox(shape), [x0, y0] = km(a, b), [x1, y1] = km(c, d), t = Math.tan(16 * Math.PI / 180), as = (vw - inset.r) / vh, v = Math.max(.35, (vh - inset.b) / vh); go(place((x0 + x1) / 2, -(y0 + y1) / 2, Math.min(homeDist(), Math.max(46, (y1 - y0) * .62 / t / v, (x1 - x0) * .62 / t / as)), .66)); },
    // tilt: 0 = straight down; heading: compass direction the camera faces, 0 = north; both in degrees
    view: () => ({ tilt: ctl.getPolarAngle() * 180 / Math.PI, heading: -ctl.getAzimuthalAngle() * 180 / Math.PI }),
    setView(tilt, heading) { atHome = false; fly = null; const v = place(ctl.target.x, ctl.target.z, dist(), Math.max(.01, Math.min(ctl.maxPolarAngle, tilt * Math.PI / 180)), -heading * Math.PI / 180), y = ctl.target.y - v.t.y; cam.position.copy(v.p); cam.position.y += y; ctl.update(); draw(); },
    onView(f) { onView = f; },
    home() { atHome = true; go(place(...mid, homeDist())); },
    zoom(k) { atHome = false; const v = cam.position.clone().sub(ctl.target).multiplyScalar(k); const l = v.length(); v.setLength(Math.max(ctl.minDistance, Math.min(ctl.maxDistance, l))); go({ t: ctl.target.clone(), p: ctl.target.clone().add(v) }, 300); },
    placing(on) { canvas.style.cursor = on ? 'crosshair' : ''; },
    info: () => ({ calls: gl.info.render.calls, tris: gl.info.render.triangles, dist: dist() }),
  };
}
