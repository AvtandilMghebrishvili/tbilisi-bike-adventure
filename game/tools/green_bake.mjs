// Photographs every near tree from 25 directions of the upper half sphere for the far version: node tools/green_bake.mjs then green_far.py packs it.
import { open, save } from './lib.mjs'; import fs from 'fs';
const out = process.argv[2] || '/tmp/greenbake'; fs.mkdirSync(out, { recursive: true }); const o = await open('lab.html?m=js/kit.js', 320, 200);
try {
  await o.p.waitForFunction(() => window.ready, null, { timeout: 200000 });
  const r = await o.p.evaluate(async () => {
    const T = await import('./lib/three.module.js'), G = await import('./js/green.js'); await G.loaded; const { SPECIES, FRAME, TALL, GRID, geos, uni, LAYOUT } = G, S = 256, R = new T.WebGLRenderer({ antialias: false }), res = {};
    R.outputColorSpace = T.LinearSRGBColorSpace; const W = LAYOUT.COLS * GRID * S / 2, H = LAYOUT.ROWS * GRID * S / 2; R.setSize(16, 16);
    const VS = `attribute vec4 aX; varying vec4 vX; varying vec2 vL; varying vec3 vN; void main(){ vX=aX; vL=uv; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
    const FS = `precision highp sampler2DArray; varying vec4 vX; varying vec2 vL; varying vec3 vN; uniform sampler2D uLC,uLA; uniform sampler2DArray uBark; uniform float mode; void main(){ vec3 c; if(vX.y>254.5){ if(texture2D(uLA,vL).r<.42) discard; c=texture2D(uLC,vL).rgb*mix(.3,1.08,vX.z/255.)*(.84+.32*fract(vX.w*.0573)); } else c=texture(uBark,vec3(vL,floor(vX.y+.5))).rgb; if(mode<.5) gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.); else gl_FragColor=vec4(normalize(vN)*.5+.5,1.); }`;
    const mat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: T.DoubleSide, uniforms: { uLC: uni.uLC, uLA: uni.uLA, uBark: uni.uBark, mode: { value: 0 } } }), scene = new T.Scene(), m = new T.Mesh(new T.BufferGeometry(), mat); m.frustumCulled = false; scene.add(m);
    const big = 1024, rt = new T.WebGLRenderTarget(big, big), px = new Uint8Array(big * big * 4), f = big / (S / 2), P = S / 2; const C = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }), D = C.map(c => c.getContext('2d').createImageData(W, H));
    SPECIES.forEach((s, i) => { m.geometry = geos[s + 'near']; const Rr = FRAME[i], cam = new T.OrthographicCamera(-Rr, Rr, Rr, -Rr, .1, Rr * 6);
      for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
        const ex = gx / (GRID - 1) * 2 - 1, ey = gy / (GRID - 1) * 2 - 1, d = new T.Vector3((ex + ey) / 2, 0, (ex - ey) / 2); d.y = 1 - Math.abs(d.x) - Math.abs(d.z); d.normalize(); const r = Math.abs(d.y) > .99 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0).cross(d).normalize(), u = d.clone().cross(r), c = new T.Vector3(0, TALL[i] * .5, 0);
        cam.position.copy(c).addScaledVector(d, Rr * 3); cam.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(r, u, d)); cam.updateMatrixWorld();
        const X = (i % LAYOUT.COLS * GRID + gx) * P, Y = ((i / LAYOUT.COLS | 0) * GRID + gy) * P;
        for (const mode of [0, 1]) { mat.uniforms.mode.value = mode; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, big, big, px);
          for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { let a = 0, q = [0, 0, 0]; for (let j = 0; j < f; j++) for (let k = 0; k < f; k++) { const o = 4 * ((big - 1 - (y * f + j)) * big + x * f + k); if (px[o + 3]) { a++; q[0] += px[o]; q[1] += px[o + 1]; q[2] += px[o + 2]; } } const o = 4 * ((Y + y) * W + X + x); const E = D[mode].data; if (a) for (let c = 0; c < 3; c++) E[o + c] = q[c] / a; E[o + 3] = 255; if (!mode) { const A = D[2].data; A[o] = A[o + 1] = A[o + 2] = 255 * a / (f * f); A[o + 3] = 255; } } }
      } });
    C.forEach((c, i) => c.getContext('2d').putImageData(D[i], 0, 0)); return C.map(c => c.toDataURL('image/png')); });
  ['c', 'n', 'a'].forEach((k, i) => save(`${out}/${k}.png`, r[i])); console.log('baked');
} catch (e) { console.log('FAILED', e.message.slice(0, 1500)); } await o.close();
