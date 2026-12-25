import * as T from '../lib/three.module.js';
import { W } from './world.js';
// Hours of the day. Sun (or moon): height and compass bearing in degrees, colour, strength. sk = light of the whole sky on level ground, on the same scale as si.
// amb = share of it that reaches the ground, hemi = [sky side, ground side, strength] of the light thrown back by walls and lamps, exp = exposure,
// air = [haze, extra mist near the river, its height in metres], can = how much deep streets lose of the sky, wet = sheen on level ground.
export const HOURS = [
  { id: 'sunrise', ka: 'მზის ამოსვლა', en: 'Sunrise', el: 5, az: 100, sun: 0xffa866, si: 3.9, top: 0x4d78b0, hor: 0xf3c9a2, amb: 1, night: .25, exp: 1.35, sk: 0.62, hemi: [0xffd9b8, 0xb99a80, 0.09], air: [1.5, 16, 15], can: .75, wet: .15, key: .13, tint: [1.04, 1, .95] },
  { id: 'morning', ka: 'დილა', en: 'Morning', el: 27, az: 125, sun: 0xffeed6, si: 5.8, top: 0x3a76c4, hor: 0xc3d6e8, amb: 1, night: 0, exp: 1.3, sk: 0.78, hemi: [0xe2ecff, 0xb9b8b6, 0.13], air: [1.05, 3, 18], can: .72, wet: 0, key: .17 },
  { id: 'midday', ka: 'შუადღე', en: 'Midday', el: 58, az: 185, sun: 0xfff8ee, si: 5.7, top: 0x2f70c8, hor: 0xbcd3ea, amb: 1, night: 0, exp: 1.12, sk: 0.95, hemi: [0xe4eeff, 0xbebdba, 0.14], air: [.8, 0, 20], can: .72, wet: 0, key: .19 },
  { id: 'afternoon', ka: 'ნაშუადღევი', en: 'Afternoon', el: 34, az: 238, sun: 0xfff0db, si: 5.9, top: 0x3876c2, hor: 0xc8d6e2, amb: 1, night: 0, exp: 1.32, sk: 0.86, hemi: [0xe2ecff, 0xbcbab6, 0.13], air: [1, 0, 20], can: .72, wet: 0, key: .17 },
  { id: 'late', ka: 'ოქროს საათი', en: 'Late sun', el: 12, az: 284, sun: 0xffa24e, si: 6.4, top: 0x47739f, hor: 0xf1d2a8, amb: 1, night: .12, exp: 1.35, sk: 0.56, hemi: [0xffe0b8, 0xc8a27c, 0.20], air: [1.25, 2, 18], can: .66, wet: 0, key: .15, tint: [1.07, 1, .88] },
  { id: 'dusk', ka: 'შებინდება', en: 'Dusk', el: 1.5, az: 278, sun: 0xff8450, si: 0.55, top: 0x27406f, hor: 0xd99a8a, amb: 1, night: .75, exp: 1.5, sk: 0.3, hemi: [0xffcfa8, 0xc98f62, 0.06], air: [1.2, 3, 16], can: .6, wet: .5, key: .09 },
  { id: 'night', ka: 'ღამე', en: 'Night', el: 42, az: 150, sun: 0x9db9f0, si: .1, top: 0x0b1838, hor: 0x2c3252, amb: 1, night: 1, exp: 2.2, sk: .085, hemi: [0xffd8b4, 0xd8a880, .035], air: [1.1, 2, 16], can: .3, wet: 1, key: .036 },
];
// What tools/light_sky.py measured in each photographed sky: sun height, sun bearing (0..1 across the picture), brightest value, light on level ground, horizon away from and towards the sun
const PHOTO = {
  sunrise: { el: 6.11, u: .60022, top: 6.925, e: 2.31, away: [1.05, 1.02, .98], near: [4.4, 2.9, 1.45] }, morning: { el: 28.26, u: .59729, top: 2.7867, e: .65, away: [.31, .41, .55], near: [1.25, 1.38, 1.48] },
  midday: { el: 47.68, u: .59534, top: 3.0781, e: 1.326, away: [.33, .37, .45], near: [.74, .83, .95] }, afternoon: { el: 43.02, u: .60046, top: 3.3051, e: 1.373, away: [.375, .43, .5], near: [.82, .78, .74] },
  late: { el: 7.6, u: .60779, top: 7.2052, e: 2.53, away: [.9, .89, .88], near: [2.3, 1.45, .8] }, dusk: { el: 2.42, u: .59949, top: 5.5182, e: 2.286, away: [.38, .55, .9], near: [2.35, 1.32, .98] }, night: { el: 60.69, u: .60022, top: 1.2379, e: .647, away: [.6, .52, .62], near: [.62, .56, .68] },
};
const CLOCK = { sunrise: 6.4, morning: 9, midday: 13, afternoon: 16, late: 18.6, dusk: 20, night: 22.5 };     // when each of them is, on a clock
export const clockOf = id => CLOCK[id] ?? 16;
/* Any time of the day (0..24) as one more hour: everything in the table is mixed between the two hours on either side. The sky keeps both photographs and fades from one to the other.
   At dusk and before sunrise the lamp of the scene changes from sun to moon while it gives next to no light. */
const by = id => HOURS.find(h => h.id === id), DAWN = { ...by('dusk'), id: 'sunrise', el: .4, az: 92, hor: 0xd9a08a, si: .3, night: .8 }, DOWN = { ...by('dusk'), el: -1.5, az: 281, si: .02, night: .9, exp: 1.8, sk: .16 }, EARLY = { ...DAWN, el: -2, az: 89, si: .02, night: .9, exp: 1.9, sk: .14 }, MOON = { ...by('night'), si: .02 };
const KEYS = [[0, by('night')], [4.6, MOON], [5.2, EARLY], [5.7, DAWN], [CLOCK.sunrise, by('sunrise')], [CLOCK.morning, by('morning')], [CLOCK.midday, by('midday')], [CLOCK.afternoon, by('afternoon')], [CLOCK.late, by('late')], [CLOCK.dusk, by('dusk')], [20.7, DOWN], [21.3, MOON], [CLOCK.night, by('night')], [24, by('night')]];
const mixC = (a, b, t) => { const c = new T.Color(a).lerp(new T.Color(b), t); return c; }, lin = (a, b, t) => a + (b - a) * t;
export function timeOf(t) {
  t = Math.min(23.99, Math.max(0, t)); let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++; const [t0, A] = KEYS[i], [t1, B] = KEYS[i + 1], k = (t - t0) / (t1 - t0), jump = (A.id === 'night') !== (B.id === 'night') && (A === MOON || B === MOON), n = k < .5 ? A : B, h = { id: n.id, ka: n.ka, en: n.en, clock: t };
  for (const q of ['si', 'amb', 'night', 'exp', 'sk', 'can', 'wet', 'key']) h[q] = lin(A[q], B[q], k); for (const q of ['el', 'az']) h[q] = jump ? n[q] : lin(A[q], B[q], k); for (const q of ['top', 'hor']) h[q] = mixC(A[q], B[q], k); h.sun = jump ? new T.Color(n.sun) : mixC(A.sun, B.sun, k);
  h.hemi = [mixC(A.hemi[0], B.hemi[0], k), mixC(A.hemi[1], B.hemi[1], k), lin(A.hemi[2], B.hemi[2], k)]; h.air = A.air.map((v, j) => lin(v, B.air[j], k)); const one = [1, 1, 1], ta = A.tint || one, tb = B.tint || one; h.tint = ta.map((v, j) => lin(v, tb[j], k)); if (h.night < .004) h.night = 0; if (h.night > .996) h.night = 1;
  h.two = [A.id, B.id, k]; return h;
}
export const shared = { uNight: { value: 0 }, uTime: { value: 0 }, uFlags: { value: null }, uFlagBox: { value: new T.Vector4() }, uWind: { value: 1 }, uDither: { value: 0 } };     // uDither: add to gl_FragCoord.xy in any see-through pattern, then the steady picture melts it into a true fade

/* ---------- what every lit material in the game gets: sun shadows in four rings, air, and the share of direct light for post.js ----------
   The chunks of three.js are changed here once, before any material is compiled, so nobody else has to know about it. */
const V4 = n => Array.from({ length: n }, () => { const v = new T.Vector4(); v.clone = () => v; return v; });     // three.js copies uniforms for every material; these stay one and the same
export const csm = V4(6);    // 0-3: middle x, y, half width, lamp height of each ring in the sun's own axes; 4: texel, noise, widest blur, rings; 5: cloud shadow, cloud offset x, y, time
export const air = V4(5);    // 0: horizon away from the sun + haze; 1: horizon towards it + mist; 2: sun direction + mist height; 3: sun glow + river level; 4: x = alpha carries the direct share, y = wet, z = on, w = eye high over the city (0..1)
export const lamp = V4(4);    // light of the city at night (glow.js): 0: corner x, z and size of the picture, strength (0 by day); 1: bicycle lamp x, y, z, strength; 2: its direction; 3: height up to which street light reaches, how fast it fades above, mirror strength
export const lampPic = [null];    // that picture: r, g, b = light on the ground, a = height of the ground
const add = { uCsm: { value: csm }, uAir: { value: air }, uLamp: { value: lamp }, uLampPic: { value: lampPic } };
for (const k in T.ShaderLib) Object.assign(T.ShaderLib[k].uniforms, add); Object.assign(T.UniformsLib.fog, { uAir: add.uAir }); Object.assign(T.UniformsLib.lights, { uCsm: add.uCsm, uLamp: add.uLamp, uLampPic: add.uLampPic });
export const HAZE = `
  vec3 hazeColor(vec3 v){ vec2 a=normalize(v.xz+1e-5), s=normalize(uAir[2].xz+1e-5); float c=.5+.5*dot(a,s), m=max(dot(v,uAir[2].xyz),0.); c*=c; return mix(uAir[0].rgb,uAir[1].rgb,c*c)+uAir[3].rgb*(pow(m,8.)*.35+pow(m,64.)); }
  // How much of the air between the eye and a point d metres along v is seen: even haze plus mist that thins with height
  float airAmount(float y,vec3 v,float d,float k){ float H=uAir[2].w, a=max(y-uAir[3].w,-H), b=max(a+v.y*d,-H), l=b-a, m=abs(l)<.01*H?exp(-a/H):(exp(-a/H)-exp(-b/H))*H/l; float t=k*d*(uAir[0].w+uAir[1].w*m); return 1.-exp(-t*mix(.55+.45*min(t,1.),.03+.95*min(t,1.6),uAir[4].w)); }`;
const C = T.ShaderChunk, sub = (k, a, b) => { if (!C[k].includes(a)) console.warn('light: three.js chunk changed', k); C[k] = C[k].replace(a, b); };
C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vAir;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\n vAir=mvPosition.xyz;\n#endif';
C.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor; varying vec3 vAir; uniform vec4 uAir[5];
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear,fogFar;
  #endif
  ${HAZE}
#endif`;
C.fog_fragment = `#ifdef USE_FOG
  #ifdef FOG_EXP2
  { float ad=length(vAir); vec3 av=(vAir/max(ad,1e-3))*mat3(viewMatrix), hz=uAir[4].z>.5?hazeColor(av):fogColor; float af=uAir[4].z>.5?airAmount(cameraPosition.y,av,ad,fogDensity):1.-exp(-fogDensity*fogDensity*ad*ad);
    #ifdef TONE_MAPPING
      hz=linearToOutputTexel(vec4(toneMapping(hz),1.)).rgb;
    #elif defined(OPAQUE)
      gl_FragColor.a=mix(gl_FragColor.a,1.,af);
    #endif
    gl_FragColor.rgb=mix(gl_FragColor.rgb,hz,af); }
  #else
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,-vAir.z));
  #endif
#endif`;
// Opaque things write how much of their light comes straight from the sun or from themselves into alpha; post.js darkens only the rest
// A broken normal somewhere must not become a black hole that the later passes spread over its neighbours
C.opaque_fragment = `if(!(dot(abs(outgoingLight),vec3(1.))<1e6)) outgoingLight=dot(abs(diffuseColor.rgb),vec3(1.))<9.?diffuseColor.rgb*.25:vec3(.04); outgoingLight=clamp(outgoingLight,0.,80.);
` + C.opaque_fragment + `
#ifdef OPAQUE
  #if !defined(TONE_MAPPING) && (defined(STANDARD)||defined(LAMBERT)||defined(PHONG)) && defined(USE_FOG)
    if(uAir[4].x>.5){ const vec3 lw=vec3(.2126,.7152,.0722); float dl=dot(reflectedLight.directDiffuse+reflectedLight.directSpecular+totalEmissiveRadiance,lw), il=dot(reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular,lw); gl_FragColor.a=dl+il<1e6?clamp(dl/max(dl+il,1e-5),0.,1.):0.; }     // the sum of something broken is broken too, and the comparison is false then
  #endif
#endif`;
sub('lights_physical_fragment', 'material.roughness = max( roughnessFactor, 0.045 );', `material.roughness = max( roughnessFactor, 0.045 );
#ifdef USE_FOG
  { float up=smoothstep(.93,.995,dot(normal,viewMatrix[1].xyz))*uAir[4].y; material.roughness=mix(material.roughness,material.roughness*.42,up); material.diffuseContribution*=1.-.3*up; }
#endif`);
C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('#ifdef USE_SHADOWMAP', '#ifdef USE_SHADOWMAP\n vec3 csN=vec3(0.,0.,1.);\n uniform vec4 uCsm[6];') + `
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0
  float csHash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float csNoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(csHash(i),csHash(i+vec2(1,0)),f.x),mix(csHash(i+vec2(0,1)),csHash(i+1.),f.x),f.y); }
  #ifdef SHADOWMAP_TYPE_PCF
  float csRing(sampler2DShadow m,int i,vec3 P,float ph){
    vec4 c=uCsm[i]; float w=2.*c.z, tx=w*uCsm[4].x, R=w*1.5+1600.; vec3 N=csN; float sl=sqrt(max(0.,1.-N.z*N.z));
    P+=N*tx*(.6+1.6*sl); float z=(c.w-P.z)/R-tx*(.6+min(2.,sl/max(N.z,.25)))/R;
    z=min(z,.99999); vec2 q=vec2(i==1||i==3?.5:0.,i>1?.5:0.), lo=q+uCsm[4].x*1.5, hi=q+.5-uCsm[4].x*1.5; vec2 uv=q+((P.xy-c.xy)/w+.5)*.5; float k=.5/w;
    // What stands far above the ground throws a softer edge: ask four times whether the thing in the way is more than a few metres off
    float r=max(.018,tx*1.1), big=min(max(uCsm[4].z,r),i==0?.3:1e3); if(big>r*1.2){ float f=0.; for(int j=0;j<4;j++){ float a=1.5708*float(j)+ph; f+=textureLod(m,vec3(clamp(uv+vec2(cos(a),sin(a))*big*k,lo,hi),z-5./R),0.); } r=mix(big,r,f*.25); if(f>3.9) r=max(tx*1.1,.03); }
    float s=0.; for(int j=0;j<10;j++){ float a=2.39996*float(j)+ph; s+=textureLod(m,vec3(clamp(uv+vec2(cos(a),sin(a))*sqrt((float(j)+.5)*.1)*r*k,lo,hi),z),0.); } return s*.1; }
  float sunShadow(sampler2DShadow m,vec3 P){
    float ph=.6+uCsm[4].y*6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy+uCsm[5].w,vec2(.06711056,.00583715)))), s=1., t=0.; int n=int(uCsm[4].w), k=4;
    for(int i=0;i<4;i++){ if(i>=n) break; vec2 d=abs(P.xy-uCsm[i].xy)/uCsm[i].z; float e=max(d.x,d.y); if(e<.96){ k=i; t=smoothstep(.86,.96,e); break; } }
    if(k<4){ s=0.; for(int j=0;j<2;j++){ float w=j==0?1.-t:t; if(w>0.) s+=w*(k+j<n?csRing(m,k+j,P,ph):1.); } }
    if(uCsm[5].x>0.){ vec2 q=(P.xy+uCsm[5].yz)/900.; float c=csNoise(q)*.55+csNoise(q*2.3+7.)*.28+csNoise(q*5.1)*.17; s*=1.-uCsm[5].x*smoothstep(.54,.86,c); }
    return s; }
  #else
  float sunShadow(sampler2D m,vec3 P){ return 1.; }
  #endif
#endif`;
sub('lights_fragment_begin', 'IncidentLight directLight;', `IncidentLight directLight;
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0
  { vec3 a=dFdx(vDirectionalShadowCoord[0].xyz), b=dFdy(vDirectionalShadowCoord[0].xyz), n=cross(a,b); float l=length(n); csN=l>1e-12?n/l:vec3(0.,0.,1.); if(csN.z<0.) csN=-csN; }
#endif`);
const old = 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )';
sub('lights_fragment_begin', old, 'sunShadow( directionalShadowMap[ i ], vDirectionalShadowCoord[ i ].xyz )'); sub('shadowmask_pars_fragment', old.replaceAll('directionalLightShadow.', 'directionalLight.'), 'sunShadow( directionalShadowMap[ i ], vDirectionalShadowCoord[ i ].xyz )');
// Lamps and shop windows light whatever stands near them, and damp asphalt and the river mirror them in long streaks
C.lights_pars_begin += `
#if defined(USE_FOG) && defined(FOG_EXP2)
  uniform vec4 uLamp[4]; uniform highp sampler2D uLampPic[1];
  vec4 lampAt(vec2 p){ vec2 u=(p-uLamp[0].xy)/uLamp[0].z; vec4 t=textureLod(uLampPic[0],u,0.); u=abs(u-.5); t.rgb*=smoothstep(.5,.43,max(u.x,u.y))/(1.+.42*max(t.r,max(t.g,t.b))); return t; }     // where many lamps meet the eye gives in: no white junctions
  vec3 lampLight(vec3 p,vec3 n){ vec4 t=lampAt(p.xz+n.xz*1.3); float h=p.y-t.a; vec3 e=t.rgb*exp(-max(h-uLamp[3].x,0.)*uLamp[3].y-max(-h-uLamp[3].w,0.)*.5)*(n.y>0.?mix(.62,1.,n.y):mix(.62,.34,-n.y))*uLamp[0].w;
    if(uLamp[1].w>0.){ vec3 l=uLamp[1].xyz-p; float d=length(l); if(d<45.){ l/=d; float c=dot(-l,uLamp[2].xyz); e+=vec3(1.,.82,.58)*uLamp[1].w*(smoothstep(.90,.985,c)+.22*smoothstep(.45,.93,c))*max(dot(n,l),.0)*(1.+1.6*max(n.y,0.))/(1.+.55*d+.05*d*d)*smoothstep(45.,25.,d); } }
    return e; }
  vec3 lampMirror(vec3 p,vec3 v,vec3 n){ vec3 r=reflect(v,n); r.y=max(abs(r.y),.03); vec3 a=lampAt(p.xz+r.xz*min(5./r.y,60.)).rgb; float l=max(a.r,max(a.g,a.b)); return a*l/(l+.8)*smoothstep(.62,.30,a.b/max(l,1e-4))*uLamp[3].z*uLamp[0].w; }     // only warm lamps: the pale strips of shops far ahead made hard white patches at our feet
#endif`;
C.lights_fragment_begin += `
#if defined(USE_FOG) && defined(FOG_EXP2) && defined(RE_IndirectDiffuse)
  if(uLamp[0].w>0.){ vec3 lv=vAir*mat3(viewMatrix), lp=cameraPosition+lv, ln=normalize(geometryNormal*mat3(viewMatrix)); irradiance+=lampLight(lp,ln);
   
    #if defined(RE_IndirectSpecular) && defined(STANDARD)
      float lw=smoothstep(.75,.97,ln.y)*max(uAir[4].y*smoothstep(.95,.5,material.roughness),smoothstep(.2,.08,material.roughness)); if(lw>.01) radiance+=lampMirror(lp,normalize(lv),normalize(mix(ln,vec3(0.,1.,0.),.8)))*lw*1.6;
    #endif
  }
#endif`;
/* The tone curve, used by post.js and, when there is no post, by the materials themselves: AgX (Troy Sobotka, MIT/public) with a firmer middle, so blacks are black and greys stay grey */
export const CURVE = `vec3 filmic(vec3 c){
  const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104),
    B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  c=A*max(c,0.); c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.); vec3 x2=c*c,x4=x2*x2; c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
  c=pow(max(c,0.),vec3(1.27)); c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.96); c=B*c; return pow(clamp(c,0.,1.),vec3(2.2)); }`;
sub('tonemapping_pars_fragment', 'vec3 CustomToneMapping( vec3 color ) { return color; }', CURVE + '\nvec3 CustomToneMapping(vec3 color){ return filmic(color*toneMappingExposure); }');

/* One lamp, one shadow picture with four rings side by side (2 x 2). Far rings are drawn again only now and then. */
class Rings extends new T.DirectionalLight().shadow.constructor {
  constructor(r) { super(); this.r = r; this.due = [0, 1, 2, 3]; this._frameExtents.set(2, 2); this.cams = [0, 1, 2, 3].map(() => new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); this.fr = this.cams.map(() => new T.Frustum()); this.m = new T.Matrix4(); this.vp = [new T.Vector4(0, 0, 1, 1), new T.Vector4(1, 0, 1, 1), new T.Vector4(0, 1, 1, 1), new T.Vector4(1, 1, 1, 1)]; this.sc = new T.Vector4(); }
  make(n) { if (this.map && this.mapSize.x === n) return; this.mapSize.set(n, n); this.map?.depthTexture?.dispose(); this.map?.dispose(); const t = this.map = new T.WebGLRenderTarget(n * 2, n * 2, { format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), d = t.depthTexture = new T.DepthTexture(n * 2, n * 2, T.UnsignedIntType); d.format = T.DepthFormat; d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; t.scissorTest = true; t.scissor.set(0, 0, 1, 1); this.fresh = true; }
  getViewportCount() { return this.due.length; }
  getViewport(f) { return this.vp[this.due[f]]; }
  getCamera(f) { return this.cams[this.due[f]]; }
  // three.js asks for this right before it draws a ring, with the picture bound: wipe that quarter only
  getFrustum(f) { const v = this.getViewport(f), n = this.mapSize.x, s = this.r.state; s.setScissorTest(true); s.scissor(this.sc.set(v.x * n, v.y * n, n, n)); this.r.clear(true, true, false); return this.fr[this.due[f]]; }
  updateMatrices() { }
}

const sees = h => h.night >= 1 ? 1 : h.night > .5 ? .85 : 1.5;
export class Sky {
  constructor(renderer, scene, big) {
    this.r = renderer; this.scene = scene; this.dir = new T.Vector3(0, 1, 0); scene.userData.sky = this; renderer.toneMapping = T.CustomToneMapping;
    this.u = { top: { value: new T.Color() }, hor: { value: new T.Color() }, sunc: { value: new T.Color() }, sun: { value: new T.Vector3() }, night: shared.uNight, clouds: { value: null }, time: shared.uTime, uAir: add.uAir, photo: { value: null }, has: { value: 0 }, map: { value: new T.Vector4() }, k: { value: 1 }, disc: { value: 1 }, seen: { value: 1 }, photo2: { value: null }, map2: { value: new T.Vector4() }, k2: { value: 1 }, mix2: { value: 0 } };
    const mk = env => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { ...this.u, disc: { value: env ? 0 : 1 } },
      vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 d; uniform vec3 top,hor,sunc,sun; uniform vec4 map,map2,uAir[5]; uniform float night,time,has,k,k2,mix2,disc,seen; uniform sampler2D photo,photo2; ${HAZE}
        float h1(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
        float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(vec3(i,1.)),h1(vec3(i+vec2(1,0),1.)),f.x),mix(h1(vec3(i+vec2(0,1),1.)),h1(vec3(i+1.,1.)),f.x),f.y); }
        vec3 pic(sampler2D p,vec4 map,float k,vec3 v,float el){ float e=el<map.x?el*map.y/map.x:map.y+(el-map.x)*(1.5708-map.y)/(1.5708-map.x); vec2 uv=vec2(atan(v.x,-v.z)/6.2831853+map.z,e/1.5707963);
            vec2 gx=dFdx(uv),gy=dFdy(uv); gx.x-=floor(gx.x+.5); gy.x-=floor(gy.x+.5); return pow(textureGrad(p,uv,gx,gy).rgb,vec3(2.2))*map.w*k; }
        void main(){ vec3 v=normalize(d); float y=max(v.y,0.), m=max(dot(v,sun),0.), el=asin(clamp(v.y,0.,1.));
          vec3 c=mix(top,hor,pow(1.-y,3.2)); 
          // The photograph, turned and stretched a little so that its sun stands where ours does
          if(has>0.){ vec3 q=pic(photo,map,k,v,el); if(mix2>0.) q=mix(q,pic(photo2,map2,k2,v,el),mix2); c=mix(c,q,has); }
          c=mix(c,hazeColor(vec3(v.x,0.,v.z)),exp(-el*22.)*.92);
          c+=uAir[3].rgb*(pow(m,40.)*.35+pow(m,400.)*1.6)*(1.-night*.6);
          if(disc>.5){
            if(night<.95) c+=sunc*smoothstep(.999955,.99998,m)*90.;
            else { vec3 mx=normalize(cross(vec3(0,1,0),sun)),my=cross(sun,mx); vec2 p=vec2(dot(v,mx),dot(v,my))/.0095; float r=length(p); if(m>.9 && r<1.15){ float a=smoothstep(1.03,.97,r); float s=.62+.38*smoothstep(.25,.7,n1(p*2.3+4.)*.65+n1(p*6.+1.)*.35); c=mix(c,sunc*7.*s*sqrt(max(0.,1.-r*r*.55)),a); } }
            if(night>.5){ vec3 q=v*230.,g=floor(q); float s=h1(g); if(s>.988){ vec3 o=vec3(h1(g+7.),h1(g+13.),h1(g+29.))*.6+.2; float l=length(q-g-o), b=pow(h1(g+51.),5.)*2.2+.12; vec3 tint=mix(vec3(1.,.8,.62),vec3(.72,.83,1.),h1(g+3.)); c+=tint*b*exp(-l*l*22.)*smoothstep(.06,.5,v.y)*(night-.5)*.32*(.85+.15*sin(time*4.+s*900.))*(1.-smoothstep(.9,1.,m)); } }
          } else { c/=seen; c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.74); // light from the walls and the ground all round greys the blue of real shade a little; seen only by reflections: street lamps along the horizon of a night
            float w=smoothstep(.13,.02,abs(v.y-.1)); c+=vec3(1.,.55,.22)*night*night*w*pow(.5+.5*sin(atan(v.z,v.x)*9.),6.)*.5; }
          gl_FragColor=vec4(min(c,vec3(200.)),1.);
#include <tonemapping_fragment>

          #include <colorspace_fragment>
        }` });
    this.mesh = new T.Mesh(new T.IcosahedronGeometry(10, 4), mk(false)); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10; scene.add(this.mesh);
    this.env = new T.Scene(); this.env.add(new T.Mesh(this.mesh.geometry, mk(true)));
    const under = new T.Mesh(new T.SphereGeometry(9, 24, 8, 0, 6.2832, 1.5808, 1.56), this.under = new T.MeshBasicMaterial({ color: 0x55524c, fog: false, side: T.BackSide })); this.env.add(under);
    this.pm = new T.PMREMGenerator(renderer);
    const L = this.light = new T.DirectionalLight(0xffffff, 3); L.castShadow = true; L.shadow = new Rings(renderer); L.shadow.make(big ? 2048 : 1024); scene.add(L, L.target);
    this.hemi = new T.HemisphereLight(0xffffff, 0x8a7f70, .2); scene.add(this.hemi);
    scene.fog = new T.FogExp2(0xffffff, .0002); air[4].set(0, 0, 1, 0); csm[4].set(1 / (2 * L.shadow.mapSize.x), 0, .16, 4);
    this.rot = new T.Matrix4(); this.base = new T.Vector3(); this.c = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: 0, h: 0, age: 99 })); this.n = 0; this.p = new T.Vector3(); this.high = 0; this.photos = {}; this.ready = Promise.resolve();
  }
  // Pictures come over the net once; the first is asked for at once, the others when their hour is chosen (main.js waits for them); the tools fetch all
  photo(id) { return this.photos[id] ||= (async () => { const b = await (await fetch(`tex/sky-${id}.webp`)).blob(), im = await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new T.Texture(im); t.flipY = false; t.wrapS = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; })().catch(() => { delete this.photos[id]; return null; }); }
  set(h) {
    const D = Math.PI / 180, el = h.el * D, az = h.az * D, u = this.u, [ia, ib, m] = h.two || [h.id, h.id, 0], P = PHOTO[ia], P2 = PHOTO[ib]; this.hour = h;
    this.dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); u.sun.value.copy(this.dir);
    const c = new T.Color(h.sun), seen = h.two ? lin(sees(by(ia)), sees(by(ib)), m) : sees(h), k = h.sk / P.e * seen, k2 = h.sk / P2.e * seen;     // seen straight on the sky is a little brighter than the light it gives, as in a photograph exposed for the street; at dusk darker, or it would drown the lamps
    u.top.value.set(h.top).multiplyScalar(h.sk * seen * .9); u.hor.value.set(h.hor).multiplyScalar(h.sk * seen * .8); u.sunc.value.copy(c); u.k.value = k; u.seen.value = seen; { const e = Math.max(el, .02); u.map.value.set(e, P.el * D, P.u - h.az / 360, P.top); u.map2.value.set(e, P2.el * D, P2.u - h.az / 360, P2.top); } u.k2.value = k2; u.mix2.value = 0;
    this.light.color.copy(c); this.light.intensity = h.si; this.hemi.color.set(h.hemi[0]); this.hemi.groundColor.set(h.hemi[1]); this.hemi.intensity = h.hemi[2] * Math.PI;
    this.airs = [P.away.map((v, i) => lin(v * k, P2.away[i] * k2, m)), P.near.map((v, i) => lin(v * k, P2.near[i] * k2, m)), h.air]; this.tint(); air[2].set(this.dir.x, this.dir.y, this.dir.z, h.air[2]); const g = h.night > .9 ? lin(h.si * .085, .5, (h.night - .9) * 10) : h.si * .085; air[3].set(c.r * g, c.g * g, c.b * g, air[3].w); air[4].y = h.wet;
    shared.uNight.value = h.night; this.scene.fog.color.setRGB(air[0].x, air[0].y, air[0].z); this.r.toneMappingExposure = h.exp;
    // The ground as the sky's lower half: part lit, part shaded
    const e = Math.max(0, h.si * Math.sin(el) * .5); this.under.color.setRGB((e * c.r + h.sk * .8) * .054, (e * c.g + h.sk * .82) * .053, (e * c.b + h.sk * .9) * .052); if (h.night > .5) this.under.color.add(new T.Color(.02, .012, .006).multiplyScalar(h.night));
    this.rot.lookAt(el < .03 ? new T.Vector3(this.dir.x, .03, this.dir.z).normalize() : this.dir, new T.Vector3(), Math.abs(this.dir.y) > .99 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)).invert(); for (const q of this.c) q.age = 1e9;
    if (h.two) { // on the clock: whatever picture is here is shown, the missing one is sent for and fades in with the next step
      const a = this.photos[ia]?.t, b = this.photos[ib]?.t; if (a || b) { u.has.value = 1; u.photo.value = a || b; u.photo2.value = b || a; u.mix2.value = a && b ? m : 0; if (!a) { u.map.value.copy(u.map2.value); u.k.value = k2; } } else u.has.value = 0;
      for (const id of [ia, ib]) if (!this.photos[id]) this.photo(id).then(t => { if (t) { this.photos[id].t = t; if (this.hour === h) this.set(h); } }); this.ready = Promise.all([ia, ib].map(id => this.photos[id])); this.stale = 1; if (!h.quick) this.light_env(); return;
    }
    u.has.value = 0; const got = this.photos[h.id]?.t; const use = t => { if (t && this.hour === h) { u.photo.value = t; u.has.value = 1; } this.light_env(); };
    if (got) use(got); else { this.light_env(); this.ready = this.photo(h.id).then(t => { if (t) this.photos[h.id].t = t; if (this.hour === h) use(t); }); }
    if (!this.later && /[?&]still/.test(location.search)) this.later = setTimeout(() => HOURS.forEach(o => this.photo(o.id).then(t => { if (t) this.photos[o.id].t = t; })));
  }
  light_env() { this.stale = 0; const old = this.rt, r = this.r, tm = r.toneMapping; const f = air[4].x; air[4].x = 0; this.rt = this.pm.fromScene(this.env, 0, .1, 50); air[4].x = f; r.toneMapping = tm; this.scene.environment = this.rt.texture; this.scene.environmentIntensity = this.hour.amb; old?.dispose(); }
  set shadowSize(n) { this.light.shadow.make(n); csm[4].x = 1 / (2 * n); for (const q of this.c) q.age = 1e9; }
  // Shadows follow the eye; from high up they widen to take in whole districts. post.js calls fit() with the camera right before drawing.
  // Seen from high up, distance is blue: the grey of the lowest air stays below the eye
  tint() { const [a, b, q] = this.airs, h = this.hour, k = (h.night ? .3 * Math.min(1, (1 - h.night) * 4) : .3 + .7 * Math.min(1, Math.max(0, (h.el - 14) / 8))) * Math.min(1, Math.max(0, (this.high - 60) / 700)); air[0].set(a[0] * (1 - .34 * k), a[1] * (1 - .06 * k), a[2] * (1 + .26 * k), q[0]); air[1].set(b[0] * (1 - .42 * k), b[1] * (1 - .2 * k), b[2] * (1 + .06 * k), q[1]); }
  follow(p, high) { this.p.copy(p); this.high = high; if (this.airs) this.tint(); const up = air[4].w = Math.min(1, Math.max(0, (high - 60) / 700)); if (this.hour) this.hemi.intensity = this.hour.hemi[2] * Math.PI * (1 + .7 * up * (1 - this.hour.night)) * (1 + .7 * this.hour.night * Math.min(1, Math.max(0, (high - 20) / 150)));     // the glow of lamps belongs to the streets, not to roofs seen from above; by day so many lit roofs and slopes throw light into the shade that from high up it is never black
    this.fit(null); }
  fit(cam) {
    const S = this.light.shadow, n = S.mapSize.x, v = Sky.v ||= new T.Vector3(), f = Sky.f ||= new T.Vector3(), fly = this.high > 30, q = Math.pow(1.25, Math.round(Math.log(Math.max(20, cam ? cam.position.distanceTo(this.p) + this.high * .3 : this.high)) / Math.log(1.25)));
    const half = fly ? [q * .7, q * 1.9, q * 5, Math.min(9000, q * 13)] : [15, 70, 340, 1700]; if (cam) { cam.getWorldDirection(f); f.y = 0; f.normalize(); } else f.set(0, 0, 0);
    // Numbers near the eye stay small, so a graphics card keeps millimetres
    v.copy(this.p).applyMatrix4(this.rot); this.base.set(Math.round(v.x / 512) * 512, Math.round(v.y / 512) * 512, Math.round(v.z / 512) * 512);
    S.matrix.makeTranslation(-this.base.x, -this.base.y, -this.base.z).multiply(this.rot); const go = cam && this.r.shadowMap.autoUpdate; if (cam) S.due.length = 0; this.n++;     // the game may skip shadows on some frames: then nothing moves
    for (let i = 0; i < 4 && go; i++) {
      const c = this.c[i], h = half[i], tx = 2 * h / n; v.copy(this.p).addScaledVector(f, h * (fly ? .25 : .62)).applyMatrix4(this.rot); const far = Math.hypot(v.x - c.x, v.y - c.y) / h, every = [1, 2, 9, 40][i];
      if (++c.age < 1e8 && c.h === h && (i ? c.age < every && far < .12 : false)) continue; if (i > 1 && c.age < 1e8 && c.h === h && S.due.some(d => d > 0) && far < .3) continue;     // at most one of the outer rings a frame
      c.age = 0; c.h = h; c.x = Math.round(v.x / tx) * tx; c.y = Math.round(v.y / tx) * tx; c.z = Math.round(v.z / 8) * 8 + h + 1550; S.due.push(i);
      const k = S.cams[i]; k.left = k.bottom = -h; k.right = k.top = h; k.near = 0; k.far = 3 * h + 1600; /* land far down the light lies deep below the lamp */ k.updateProjectionMatrix(); k.matrixAutoUpdate = false; k.matrixWorldAutoUpdate = false;
      k.matrixWorldInverse.makeTranslation(-c.x, -c.y, -c.z).multiply(this.rot); k.matrixWorld.copy(k.matrixWorldInverse).invert(); k.matrix.copy(k.matrixWorld); S.fr[i].setFromProjectionMatrix(S.m.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse));
    }
    for (let i = 0; i < 4; i++) { const c = this.c[i]; csm[i].set(c.x - this.base.x, c.y - this.base.y, c.h || 1, c.z - this.base.z); }
    const cloud = this.hour ? Math.min(1, Math.max(0, (this.high - 60) / 300)) * (1 - this.hour.night) * .2 : 0; csm[5].set(cloud, this.base.x % 921600, this.base.y % 921600, csm[5].w);
    this.light.position.copy(this.dir).multiplyScalar(10); this.light.target.position.set(0, 0, 0); this.light.target.updateMatrixWorld();
    if (W.city?.river && this.n % 90 === 1) { let b = 1e12, y = 0; for (const r of W.city.river) { const d = (r[0] - this.p.x) ** 2 + (r[1] - this.p.z) ** 2; if (d < b) { b = d; y = W.h(r[0], r[1]); } } if (b < 1e12) air[3].w = this.river === undefined ? this.river = y : this.river += (y - this.river) * .3; }
  }
}
