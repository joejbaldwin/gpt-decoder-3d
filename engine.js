// A small timeline-driven 3D engine: every property of every object is a keyframed
// track, so the whole film is a pure function of time and can run forwards or back.
import * as THREE from './three.module.min.js';

// ---- colour palette: Manim's -------------------------------------------------
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const COL = {
  blue: hex('#58C4DD'), blueB: hex('#9CDCEB'), blueE: hex('#1C758A'), teal: hex('#5CD0B3'), green: hex('#83C167'),
  yellow: hex('#FFFF00'), yellowD: hex('#F4D345'), gold: hex('#F0AC5F'), red: hex('#FC6255'), redB: hex('#FF8080'),
  redE: hex('#CF5044'), purple: hex('#9A72AC'), purpleA: hex('#CAA3E8'), maroon: hex('#C55F73'), pink: hex('#D147BD'),
  orange: hex('#FF862F'), white: [1, 1, 1], greyA: hex('#DDDDDD'), greyB: hex('#BBBBBB'), greyC: hex('#888888'),
};
export const HEADCOL = [COL.blue, COL.teal, COL.green, COL.yellowD, COL.orange, COL.purpleA, COL.maroon, COL.blueB];

// ---- easing: `smooth` is Manim's default rate function ------------------------
const smooth = t => { const s = 1 - t; return t * t * t * (10 * s * s + 5 * s * t + t * t); };
const EASE = { smooth, lin: t => t, in: t => t * t * t, out: t => 1 - (1 - t) ** 3, io: t => t * t * (3 - 2 * t) };

// ---- tracks ------------------------------------------------------------------
const lerp = (a, b, t) => a + (b - a) * t;
function mixv(a, b, t, rot, out) {
  if (typeof a === 'number') return lerp(a, b, t);
  if (rot) {                                         // axis vectors swing instead of shrinking
    const la = Math.hypot(...a), lb = Math.hypot(...b);
    if (la > 1e-6 && lb > 1e-6) {
      const d = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / la / lb;
      if (d < .9999 && d > -.999) {
        const w = Math.acos(d), s = Math.sin(w), p = Math.sin((1 - t) * w) / s / la, q = Math.sin(t * w) / s / lb, l = lerp(la, lb, t);
        for (let i = 0; i < 3; i++) out[i] = (a[i] * p + b[i] * q) * l;
        return out;
      }
    }
  }
  for (let i = 0; i < a.length; i++) out[i] = lerp(a[i], b[i], t);
  return out;
}
class Track {
  constructor(v, rot, name) { this.v = v; this.rot = rot; this.s = []; this.o = Array.isArray(v) ? v.slice() : 0; this.name = name; }
  at(t) {
    const s = this.s; let lo = 0, hi = s.length - 1, k = -1;
    while (lo <= hi) { const m = lo + hi >> 1; if (s[m].t <= t) { k = m; lo = m + 1; } else hi = m - 1; }
    if (k < 0) return this.v;
    const g = s[k];
    if (t >= g.t + g.d) return g.b;
    return mixv(g.a, g.b, g.e((t - g.t) / g.d), this.rot, this.o);
  }
  to(t, d, b, e) {
    const last = this.s[this.s.length - 1];
    if (last && t < last.t - 1e-6) console.warn('track out of order', this.name, t, last.t);
    let a = this.at(t); if (Array.isArray(a)) a = a.slice();
    this.s.push({ t, d, a, b, e: EASE[e] || smooth });
  }
}
class Animated {
  constructor(spec, init) {
    this.tr = {};
    for (const k in spec) { let v = init && k in init ? init[k] : spec[k]; this.tr[k] = new Track(Array.isArray(v) ? v.slice() : v, /^[AB][0-3]$/.test(k), k); }
  }
  to(t, d, props, e) { for (const k in props) { if (!this.tr[k]) throw Error('no prop ' + k); this.tr[k].to(t, d, props[k], e); } }
  g(k, t) { return this.tr[k].at(t); }
}

// ---- timeline authoring --------------------------------------------------------
export const film = {
  now: 0, introAt: 0, stops: [], ids: [], caps: [], shapes: [],
  reset() { this.now = 0; for (const k of ['stops', 'ids', 'caps', 'shapes']) this[k] = []; for (const k in world) world[k] = []; for (const k in cam.tr) cam.tr[k].s.length = 0; },
  // what is on screen, as [name, axes] pairs: read by the shape button
  shape(...rows) { this.shapes.push({ t: this.now, rows }); },
  // the technical name of this phase, shown small in the corner
  cap(name) { this.caps.push({ t: this.now, name }); },
  // play(seconds, [object, props, {d: delay 0-1, l: length 0-1, e: ease}], ...)
  play(dur, ...an) { for (const [o, p, x = {}] of an) { const d = x.d || 0; o.to(this.now + d * dur, (x.l ?? 1 - d) * dur, p, x.e); } this.now += dur; },
  set(...an) { for (const [o, p] of an) o.to(this.now, 0, p); },
  wait(d) { this.now += d; },
  stop(id) { this.stops.push(this.now); this.ids.push(id || ''); this.now += .001; },
};

// ---- glyph atlas -----------------------------------------------------------------
let atlas, tileAtlas;
const GL = '0123456789−+.∞';
function canvasTex(c, filter = true) {
  const t = new THREE.CanvasTexture(c); t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t;
}
export function buildAtlas(texts) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 128); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.lineJoin = 'round';
  g.font = '112px CM'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  [...GL].forEach((ch, i) => { g.fillText(ch, i * 128 + 64, 102); g.strokeText(ch, i * 128 + 64, 102); });
  atlas = canvasTex(c);
  const d = document.createElement('canvas'); d.width = 2048; d.height = 2048;
  const h = d.getContext('2d'); h.fillStyle = '#000'; h.fillRect(0, 0, 2048, 2048); h.fillStyle = '#fff'; h.textAlign = 'center'; h.textBaseline = 'alphabetic';
  texts.forEach((s, i) => {
    const x = (i % 8) * 256 + 128, y = Math.floor(i / 8) * 256 + 128; s = s.trim() || '↵';
    let f = 104; h.font = f + 'px CM'; const w = h.measureText(s).width; if (w > 214) { f *= 214 / w; h.font = f + 'px CM'; }
    if (s === '↵') { h.save(); h.strokeStyle = '#fff'; h.lineWidth = 9; h.lineCap = 'round'; h.lineJoin = 'round'; h.beginPath(); h.moveTo(x + 42, y - 36); h.lineTo(x + 42, y + 14); h.lineTo(x - 42, y + 14); h.moveTo(x - 18, y - 10); h.lineTo(x - 42, y + 14); h.lineTo(x - 18, y + 38); h.stroke(); h.restore(); }
    else h.fillText(s, x, y + f * .3);
  });
  tileAtlas = canvasTex(d);
}

// ---- tensors: instanced number cubes -----------------------------------------------
const TSPEC = {
  O: [0, 0, 0], A0: [1.2, 0, 0], A1: [0, -1.2, 0], A2: [0, 0, -1.2], A3: [0, 0, -76.8], S: [1, 1, 1],
  P: [0, 0, 0], B0: [1.2, 0, 0], B1: [0, -1.2, 0], B2: [0, 0, -1.2], B3: [0, 0, -76.8], Sb: [1, 1, 1],
  m: 0, mw: [0, 0, 1, 0], ml: 0, mr: 0, mh: 0, Arc: [0, 0, 0], k: 0,
  r: 1, rw: [0, 0, 1, 0], rl: 0, rr: 0, F: [0, 0, 0],
  u: 0, uw: [0, 0, 1, 0], ul: 0, ur: 0,
  E: [0, 0, 0], D: [0, 0, 0], a: 0, b: 1, dim: 1, hs: 0, H0: [-9, -9, -9, -9], H1: [9999, 9999, 9999, 9999], hc: [1, 1, 0],
  C: [9999, 9999, 9999, 9999], pal: 1, tint: [1, 1, 1], head: 0, hx: 0, vm: 2.2,
  wp: -1, ww: .08, ws: 0, wl: 0, wd: [0, 0, 1, 0], wc: [1, .78, .3], roll: 0, ry: 0,
};
const TVEC4 = new Set(['mw', 'rw', 'uw', 'H0', 'H1', 'C', 'wd']);
const decl = (spec, vec4) => Object.entries(spec).map(([k, v]) => `uniform ${Array.isArray(v) ? (vec4.has(k) ? 'vec4' : 'vec3') : 'float'} u_${k};`).join('\n');
const COMMON = `
float sm(float t){return t*t*t*(10.+t*(-15.+6.*t));}
float stg(float p,float l,float o){return sm(clamp(p*(1.+l)-o*l,0.,1.));}
float ord(vec4 n,vec4 w,float r,float wr){return clamp(dot(mix(1.-n,n,step(0.,w)),abs(w))+r*wr,0.,1.);}
`;
const TV = `precision highp float;precision highp int;
in vec3 position,normal;in vec2 uv;in vec4 aI;in vec2 aV0,aV1;in float aR;in vec4 aOff;
uniform mat4 viewMatrix,projectionMatrix;uniform vec4 uInv;uniform vec3 uHead[8];uniform int uMode;uniform float uFn,uFf,uOv;uniform bool uUseOv;uniform float uPx;
${decl(TSPEC, TVEC4)}
flat out vec3 vCol;flat out float vVal;flat out vec2 vFs;flat out float vHs;flat out vec3 vGlow;flat out float vTile;flat out float vShade;flat out float vFront;out vec2 vUv;out float vFog;
${COMMON}
void main(){
  vec4 n=aI*uInv;
  float e=stg(u_m,u_ml,ord(n,u_mw,aR,u_mr));
  vec3 p0=u_O+aI.x*u_A0+aI.y*u_A1+aI.z*u_A2+aI.w*u_A3;
  vec3 p1=u_P+aI.x*u_B0+aI.y*u_B1+aI.z*u_B2+aI.w*u_B3;
  vec3 ctr=mix(p0,p1,e)+aOff.xyz*u_k*(1.-e)+u_Arc*sin(3.14159*e);
  vec3 sz=mix(u_S,u_Sb,e);
  float re=stg(u_r,u_rl,ord(n,u_rw,aR,u_rr));
  ctr+=u_F*(1.-re);
  vec4 cl=clamp(u_C-aI,0.,1.);
  float vis=re*cl.x*cl.y*cl.z*cl.w;
  if(u_mh>.5&&e<=0.)vis=0.;
  float eu=stg(u_u,u_ul,ord(n,u_uw,aR,u_ur));
  float v=(aV0.x<-1e8||aV1.x<-1e8)?(eu>.5?aV1.x:aV0.x):mix(aV0.x,aV1.x,eu);
  if(uUseOv)v=uOv;
  float vv=v<-1e8?0.:v;
  ctr+=u_E*vv*.5+u_D*vv;
  vec3 s2=(sz+abs(u_E*vv))*vis;
  vec3 lp=position*s2,nn=normal;
  if(u_roll>0.){float ro=stg(u_roll,u_ul,ord(n,u_uw,aR,u_ur))*1.5707963;float c=cos(ro),s=sin(ro);lp.yz=vec2(c*lp.y-s*lp.z,s*lp.y+c*lp.z);nn.yz=vec2(c*nn.y-s*nn.z,s*nn.y+c*nn.z);}
  if(u_ry!=0.){float c=cos(radians(u_ry)),s=sin(radians(u_ry));lp.xz=vec2(c*lp.x+s*lp.z,c*lp.z-s*lp.x);}
  vec4 mv=viewMatrix*vec4(ctr+lp,1.);
  gl_Position=projectionMatrix*mv;
  if(vis<=0.001)gl_Position=vec4(2.,2.,2.,1.);
  // colour
  float cpx=min(sz.x,min(sz.y,sz.z))/(uPx*length(mv.xyz));
  float t=uMode==1||uMode==2?1.:clamp(mix(mix(aV0.y,aV1.y,eu),abs(vv),uUseOv?1.:smoothstep(2.,7.,cpx))/u_vm,0.,1.);
  vec3 sg=vv>=0.?mix(vec3(.11,.459,.541),vec3(.612,.863,.922),t):mix(vec3(.812,.314,.267),vec3(1.,.5,.5),t);
  vec3 ti=u_tint*mix(.40,1.,t);
  vec3 col=mix(sg,ti,u_pal);
  int hi=int(mod(u_hx<.5?aI.w:(u_hx<1.5?aI.x:aI.z),8.)+.5);
  col=mix(col,uHead[hi]*mix(.5,1.05,t),u_head);
  if(v<-1e8)col=vec3(.42,.17,.16);
  vec4 in4=clamp(aI-u_H0+1.,0.,1.)*clamp(u_H1-aI+1.,0.,1.);
  float in1=in4.x*in4.y*in4.z*in4.w;
  col*=u_b*mix(u_dim,1.,in1);
  vHs=u_hs*in1;
  float wo=ord(n,u_wd,0.,0.);
  float g=exp(-pow((wo-u_wp)/u_ww,2.))*u_ws+u_wl*smoothstep(0.,u_ww,u_wp-wo);
  vGlow=u_wc*g*(.35+.65*fract(aR*7.31));
  vCol=col;vVal=v;vTile=aOff.w;vUv=uv;
  vec3 an=abs(normal);
  vFs=an.z>.5?s2.xy:(an.x>.5?vec2(s2.z,s2.y):vec2(s2.x,s2.z));
  vShade=an.z>.5?1.:(an.x>.5?.8:.9);
  vFront=normal.z>.5?1.:0.;
  float ds=length(mv.xyz);vFog=1.-smoothstep(uFn,uFf,ds)*.985;
}`;
const TF = `precision highp float;precision highp int;
flat in vec3 vCol;flat in float vVal;flat in vec2 vFs;flat in float vHs;flat in vec3 vGlow;flat in float vTile;flat in float vShade;flat in float vFront;in vec2 vUv;in float vFog;
uniform sampler2D uAtlas,uTiles;uniform int uMode;uniform float uTurn;uniform float u_a;uniform vec3 u_hc;
out vec4 o;
float gl(int g,vec2 p,vec2 dx,vec2 dy){if(abs(p.x)>.5||abs(p.y)>.55)return 0.;
  vec2 k=vec2(.875/16.,.875);return textureGrad(uAtlas,vec2((float(g)+.5)/16.,.51)+p*k,dx*k,dy*k).r;}
void main(){
  vec2 f=vUv*vFs;float ms=min(vFs.x,vFs.y);
  float px=max(length(dFdx(f)),length(dFdy(f)));
  float lod=smoothstep(.03,.2,px/ms);
  float rad=.09*ms;vec2 q=abs(f-.5*vFs)-(.5*vFs-rad);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-rad;
  float inside=mix(1.-smoothstep(-px,0.,d),1.,lod);
  float bw=.03*ms;
  float edge=smoothstep(-bw-px,-bw,d)*(1.-lod);
  vec3 c=vCol*mix(.13,.50,lod)*vShade+vCol*.5*edge*vShade;
  c+=u_hc*vHs*(edge*.9+.05+.06*lod);
  // number, set in Computer Modern
  float ink=0.;
  float em=min(vFs.x*.86/2.42,vFs.y*.6);
  vec2 f0=f-.5*vFs;if(vFront>.5&&uTurn>0.){float c0=cos(uTurn),s0=sin(uTurn);f0=vec2(c0*f0.x+s0*f0.y,c0*f0.y-s0*f0.x);}
  vec2 fx=dFdx(f0),fy=dFdy(f0),p=f0/em,dx=fx/em,dy=fy/em;
  if(em>px*1.1&&vFs.x>.35*vFs.y){
    if(uMode==2&&vFront>.5){
      vec2 t=f0/ms*.96;vec2 tx=fx/ms*.96,ty=fy/ms*.96;
      if(max(abs(t.x),abs(t.y))<.49){vec2 b=vec2(mod(vTile,8.)+.5,8.-floor(vTile/8.)-.5);ink=textureGrad(uTiles,(b+t)/8.,tx/8.,ty/8.).r;}
    }else if(uMode==3&&abs(vVal)>=9.995){
      float a=floor(abs(vVal)*100.+.5),x=p.x+1.14;int g=-1;float cx=0.;
      if(x>=0.&&x<2.28){if(x<.5){g=int(mod(floor(a/1000.+.001),10.)+.1);cx=.25;}else if(x<1.){g=int(mod(floor(a/100.+.001),10.)+.1);cx=.75;}else if(x<1.28){g=12;cx=1.14;}else if(x<1.78){g=int(mod(floor(a/10.+.001),10.)+.1);cx=1.53;}else{g=int(mod(a,10.)+.1);cx=2.03;}ink=gl(g,vec2(x-cx,p.y),dx,dy);}
    }else if(uMode>=1&&uMode<3){
      float a=floor(abs(vVal)+.5);int k=a>9999.5?5:a>999.5?4:a>99.5?3:a>9.5?2:1;
      float x=p.x/1.05+.25*float(k);int i=int(floor(x/.5));
      if(i>=0&&i<k){float pw=pow(10.,float(k-1-i));int g=int(mod(floor(a/pw+.001),10.)+.1);ink=gl(g,vec2(x-(float(i)+.5)*.5,p.y/1.05),dx,dy);}
    }else if(vVal<-1e8){
      ink=gl(13,(p-vec2(.28,0.))/1.25,dx,dy)+gl(10,(p+vec2(.62,0.))/1.0,dx,dy);
    }else{
      float a=abs(vVal);float x=p.x+.89;float nn;int g=-1;float cx=0.;bool big=a>=9.995;
      nn=big?floor(a*10.+.5):floor(a*100.+.5);
      int d2=int(mod(floor(nn/100.+.001),10.)+.1),d1=int(mod(floor(nn/10.+.001),10.)+.1),d0=int(mod(nn,10.)+.1);
      if(x>=0.&&x<1.78){
        if(!big){ if(x<.5){g=d2;cx=.25;}else if(x<.78){g=12;cx=.64;}else if(x<1.28){g=d1;cx=1.03;}else{g=d0;cx=1.53;} }
        else { if(x<.5){g=d2;cx=.25;}else if(x<1.){g=d1;cx=.75;}else if(x<1.28){g=12;cx=1.14;}else{g=d0;cx=1.53;} }
        ink=gl(g,vec2(x-cx,p.y),dx,dy);
      }else if(vVal<0.&&nn>.5&&x>-.7&&x<0.){ ink=gl(10,vec2((x+.27)/.72,p.y/.8),dx/.72,dy/.8); }
    }
  }
  float fadeT=smoothstep(1.1,4.,em/px);
  vec3 ic=mix(vCol,vec3(dot(vCol,vec3(.34))),.0)*1.25+.08*vCol;
  c=mix(c,ic*mix(1.,vShade,.5),clamp(ink*1.15,0.,1.)*fadeT);
  c+=vGlow*mix(.30+edge+ink*fadeT*.8,.85,lod);
  o=vec4(c*vFog*inside,u_a);
}`;

const box = (() => { const g = new THREE.BoxGeometry(1, 1, 1); return g; })();
const HU = { value: HEADCOL.map(c => new THREE.Vector3(...c)) };
const shared = { uFn: { value: 50 }, uFf: { value: 300 }, uPx: { value: .001 }, uTime: { value: 0 }, uTurn: { value: 0 } };
export const world = { tensors: [], links: [], labels: [] };

export class Tensor extends Animated {
  // dims: up to 4 sizes. val(i,j,k,l,state) or an array of such functions, one per value state
  constructor(dims, vals, init = {}, opt = {}) {
    super(TSPEC, init);
    while (dims.length < 4) dims = [...dims, 1];
    this.dims = dims; this.opt = opt; this.name = opt.name;
    vals = Array.isArray(vals) ? vals : [vals];
    const N = dims[0] * dims[1] * dims[2] * dims[3], I = new Float32Array(N * 4), R = new Float32Array(N), off = new Float32Array(N * 4);
    const V = vals.map(() => new Float32Array(N * 2));
    let n = 0;
    for (let l = 0; l < dims[3]; l++) for (let k = 0; k < dims[2]; k++) for (let j = 0; j < dims[1]; j++) for (let i = 0; i < dims[0]; i++, n++) {
      I[n * 4] = i; I[n * 4 + 1] = j; I[n * 4 + 2] = k; I[n * 4 + 3] = l;
      R[n] = ((Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1 + 1) % 1;
      vals.forEach((f, s) => { V[s][n * 2] = f(i, j, k, l); });
      if (opt.off) { const o = opt.off(i, j, k, l); off.set(o, n * 4); }
    }
    // brightness for far-away slices thinner than a pixel: average over 8 neighbours in depth
    const ij = dims[0] * dims[1], nk = dims[2] * dims[3];
    for (const v of V) for (let a = 0; a < ij; a++) for (let k = 0; k < nk; k += 8) { let m = 0, c = 0; for (let q = k; q < Math.min(nk, k + 8); q++, c++) m += Math.min(1e3, Math.abs(v[(a + ij * q) * 2])); m /= c; for (let q = k; q < Math.min(nk, k + 8); q++) v[(a + ij * q) * 2 + 1] = m; }
    const g = this.geo = new THREE.InstancedBufferGeometry();
    g.index = box.index; g.setAttribute('position', box.attributes.position); g.setAttribute('normal', box.attributes.normal); g.setAttribute('uv', box.attributes.uv);
    g.instanceCount = N; this.count = N;
    g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 4)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(R, 1)); g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4));
    this.states = V.map(a => new THREE.InstancedBufferAttribute(a, 2)); this.bound = -1; this.bind(0);
    const U = this.U = { uInv: { value: new THREE.Vector4(...dims.map(d => d > 1 ? 1 / (d - 1) : 0)) }, uHead: HU, uMode: { value: opt.mode || 0 }, uAtlas: { value: atlas }, uTiles: { value: tileAtlas }, uFn: shared.uFn, uFf: shared.uFf, uPx: shared.uPx, uTurn: opt.upright ? shared.uTurn : { value: 0 }, uOv: { value: 0 }, uUseOv: { value: false } };
    for (const k in TSPEC) U['u_' + k] = { value: Array.isArray(TSPEC[k]) ? (TVEC4.has(k) ? new THREE.Vector4() : new THREE.Vector3()) : 0 };
    this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: TV, fragmentShader: TF, uniforms: U, transparent: true }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; world.tensors.push(this);
  }
  bind(k) {
    if (k === this.bound) return; this.bound = k;
    this.geo.setAttribute('aV0', this.states[k]); this.geo.setAttribute('aV1', this.states[Math.min(k + 1, this.states.length - 1)]);
  }
  update(t) {
    const a = this.g('a', t), r = this.g('r', t), vis = a > .004 && r > 0;
    this.mesh.visible = vis; if (!vis) return;
    for (const k in TSPEC) { const v = this.tr[k].at(t), u = this.U['u_' + k]; if (typeof v === 'number') u.value = v; else u.value.fromArray(v); }
    const u = this.U.u_u.value, k = Math.min(Math.floor(u), this.states.length - 1); this.bind(k); this.U.u_u.value = u - k;
    if (this.override) { this.U.uUseOv.value = true; this.U.uOv.value = this.override(t); }
    this.mesh.renderOrder = a < .99 ? 10 : 0; this.mesh.material.depthWrite = a > .35;
  }
}

// ---- links: connection lines, streams, curved branches -------------------------------
const LSPEC = {
  O: [0, 0, 0], A0: [1.2, 0, 0], A1: [0, -1.2, 0], A2: [0, 0, -1.2], A3: [0, 0, -76.8],
  P: [0, 0, 0], B0: [1.2, 0, 0], B1: [0, -1.2, 0], B2: [0, 0, -1.2], B3: [0, 0, -76.8],
  Ta: [0, 0, 0], Tb: [0, 0, 0], a: 0, w: 1.2, d: 1, dl: 0, dr: 0, tint: [1, 1, 1], pal: 0, head: 0,
  q: -9, qn: 0, qw: .18, qc: [1, 1, 1], qs: 0, qd: 1, ql: 0, fl: 0, fs: .1, fk: 3, C: [9999, 9999, 9999, 9999],
};
const LVEC4 = new Set(['C']);
const LV = `precision highp float;precision highp int;
in vec3 position;in vec4 aA,aB;in float aW,aOrd,aR;
uniform mat4 viewMatrix,projectionMatrix;uniform float uPx,uFn,uFf;uniform vec3 uHead[8];
${decl(LSPEC, LVEC4)}
out float vT;out float vS;flat out vec3 vCol;flat out float vW;flat out float vD;flat out float vR;flat out float vQ;flat out float vK;out float vFog;
${COMMON}
void main(){
  vec3 a=u_O+aA.x*u_A0+aA.y*u_A1+aA.z*u_A2+aA.w*u_A3,b=u_P+aB.x*u_B0+aB.y*u_B1+aB.z*u_B2+aB.w*u_B3;
  vec3 c1=a+mix((b-a)/3.,u_Ta,step(.001,dot(abs(u_Ta),vec3(1.)))),c2=b+mix((a-b)/3.,u_Tb,step(.001,dot(abs(u_Tb),vec3(1.))));
  float t=position.x,s=1.-t;
  vec3 p=s*s*s*a+3.*s*s*t*c1+3.*s*t*t*c2+t*t*t*b;
  vec3 dp=3.*s*s*(c1-a)+6.*s*t*(c2-c1)+3.*t*t*(b-c2);
  vec4 v=viewMatrix*vec4(p,1.);vec3 dv=(viewMatrix*vec4(dp,0.)).xyz;
  float ds=length(v.xyz);
  vec3 side=normalize(cross(dv,v.xyz)+1e-9);
  float wpx=u_w*(.35+.9*abs(aW));
  v.xyz+=side*position.y*(wpx+1.)*.5*uPx*max(-v.z,.01);
  gl_Position=projectionMatrix*v;
  vec4 cl=clamp(u_C-aA,0.,1.);if(cl.x*cl.y*cl.z*cl.w<=0.)gl_Position=vec4(2.,2.,2.,1.);
  vS=position.y*(wpx+1.)*.5;vT=t;vR=aR;vW=wpx;
  vec3 sg=aW>=0.?vec3(.345,.769,.867):vec3(.988,.384,.333);
  vCol=mix(mix(sg,u_tint,u_pal),uHead[int(mod(aA.w,8.)+.5)],u_head);vK=.18+.82*abs(aW);
  vD=stg(u_d,u_dl,clamp(aOrd*(1.-u_dr)+aR*u_dr,0.,1.));
  vQ=u_q-aOrd*u_qn;
  vFog=1.-smoothstep(uFn,uFf,ds)*.97;
}`;
const LF = `precision highp float;precision highp int;
in float vT;in float vS;flat in vec3 vCol;flat in float vW;flat in float vD;flat in float vR;flat in float vQ;flat in float vK;in float vFog;
uniform float u_a,u_qw,u_qs,u_qd,u_ql,u_fl,u_fs,u_fk,uTime;uniform vec3 u_qc;
out vec4 o;
void main(){
  if(vT>vD||vD<=0.)discard;
  float cov=clamp(vW*.5+.5-abs(vS),0.,1.);
  vec3 c=vCol;float k=u_a*vK;
  float t=u_qd>0.?vT:1.-vT;
  float j=u_qd>0.?vQ-vR*.12:1.-vQ-vR*.12;
  float g=exp(-pow((t-j)/u_qw,2.))*step(-.6,j)*step(j,1.7);
  float lit=smoothstep(0.,u_qw,j-t);
  float gg=clamp((g*u_qs+lit*u_ql)*(.4+.6*fract(vR*5.7)),0.,1.);
  c=mix(c,u_qc*(.6+.5*fract(vR*9.3)),min(1.,gg*1.4));k=mix(k,min(1.,u_a*(.35+1.7*vK)),gg);
  if(u_fl>0.){float f=fract(vT*u_fk+vR*13.7-uTime*u_fs*u_qd);k=min(1.,k+u_a*u_fl*pow(f,10.)*1.6);}
  k*=cov*vFog;o=vec4(c*k,k);
}`;
const strip = n => { const p = []; for (let i = 0; i <= n; i++) p.push(i / n, -1, 0, i / n, 1, 0); const ix = []; for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };
export class Links extends Animated {
  // list: rows of [a0,a1,a2,a3, b0,b1,b2,b3, weight, order]
  constructor(list, init = {}, opt = {}) {
    super(LSPEC, init);
    const n = list.length, A = new Float32Array(n * 4), Bb = new Float32Array(n * 4), W = new Float32Array(n), O = new Float32Array(n), R = new Float32Array(n);
    list.forEach((r, i) => { for (let j = 0; j < 4; j++) { A[i * 4 + j] = r[j]; Bb[i * 4 + j] = r[4 + j]; } W[i] = r[8]; O[i] = r[9] || 0; R[i] = ((Math.sin(i * 78.233 + 1.7) * 43758.5453) % 1 + 1) % 1; });
    const base = strip(opt.seg || 1), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.instanceCount = n;
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(Bb, 4));
    g.setAttribute('aW', new THREE.InstancedBufferAttribute(W, 1)); g.setAttribute('aOrd', new THREE.InstancedBufferAttribute(O, 1)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(R, 1));
    const U = this.U = { uHead: HU, uPx: shared.uPx, uFn: shared.uFn, uFf: shared.uFf, uTime: shared.uTime };
    for (const k in LSPEC) U['u_' + k] = { value: Array.isArray(LSPEC[k]) ? (LVEC4.has(k) ? new THREE.Vector4() : new THREE.Vector3()) : 0 };
    this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: LV, fragmentShader: LF, uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 20; world.links.push(this);
  }
  update(t) {
    const vis = this.g('a', t) > .003 && this.g('d', t) > 0; this.mesh.visible = vis; if (!vis) return;
    for (const k in LSPEC) { const v = this.tr[k].at(t), u = this.U['u_' + k]; if (typeof v === 'number') u.value = v; else u.value.fromArray(v); }
  }
}

// ---- labels: math symbols that always face the viewer -----------------------------------
// markup: letters are italic, `_X` or `_{..}` subscript, `^X` superscript, `"text"` upright
function drawMath(src, color) {
  const F = 120, cv = document.createElement('canvas'), g = cv.getContext('2d');
  const run = []; let i = 0, mode = 0, up = false;
  const push = (ch, m) => run.push([ch, m, up || !/[A-Za-zα-ωℒ]/.test(ch)]);
  while (i < src.length) {
    const c = src[i];
    if (c === '"') { up = !up; i++; continue; }
    if ((c === '_' || c === '^') && !up) { const m = c === '_' ? 1 : 2; if (src[i + 1] === '{') { const e = src.indexOf('}', i); for (const h of src.slice(i + 2, e)) push(h, m); i = e + 1; } else { push(src[i + 1], m); i += 2; } continue; }
    push(c, 0); i++;
  }
  const font = (m, u) => `${u ? '' : 'italic '}${m ? F * .66 : F}px ${u ? 'CM' : 'CMI'}`;
  let w = 0; for (const r of run) { g.font = font(r[1], r[2]); r[3] = w; w += g.measureText(r[0]).width + (r[0] === ' ' ? 0 : 1); }
  cv.width = Math.ceil(w) + 40; cv.height = 220;
  g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  for (const pass of [0, 1]) for (const r of run) {
    g.font = font(r[1], r[2]); const y = 136 + (r[1] === 1 ? 26 : r[1] === 2 ? -50 : 0);
    if (!pass) { g.strokeStyle = '#000'; g.lineWidth = 14; g.strokeText(r[0], 20 + r[3], y); } else { g.fillStyle = color; g.fillText(r[0], 20 + r[3], y); }
  }
  return cv;
}
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(',')})`;
export class Label extends Animated {
  // size: fraction of the smaller viewport side, or world units when opt.world is set
  constructor(text, init = {}, opt = {}) {
    super({ p: [0, 0, 0], a: 0, s: opt.world ? 1 : .05, c: [1, 1, 1], dy: 0 }, init);   // dy: slides down the screen, in its own heights
    this.opt = opt; const cv = opt.glow ? glowCanvas() : opt.arrow ? arrowCanvas() : drawMath(text, css(opt.color || COL.white));
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.NoColorSpace; tx.anisotropy = 4;
    this.asp = cv.width / cv.height;
    this.mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: !!opt.world, depthWrite: false, toneMapped: false, color: opt.glow ? new THREE.Color(...(opt.color || COL.white)) : 0xffffff, blending: opt.glow ? THREE.AdditiveBlending : THREE.NormalBlending }));
    if (opt.anchor) this.mesh.center.set(...opt.anchor);
    this.mesh.renderOrder = opt.glow ? 5 : 30; this.mesh.visible = false; world.labels.push(this);
  }
  update(t, cam) {
    const a = this.g('a', t); this.mesh.visible = a > .004; if (a <= .004) return;
    this.mesh.material.opacity = a; this.mesh.position.fromArray(this.g('p', t));
    let s = this.g('s', t);
    if (!this.opt.world && !this.opt.glow) { const d = this.mesh.position.clone().applyMatrix4(cam.matrixWorldInverse).z; const k = -d * cam.userData.unit; s = Math.max(Math.min(s * k, this.opt.cap || 1e9), (this.opt.min || 0) * (cam.userData.roll > .5 ? .78 : 1) / cam.userData.side * k); }
    if (!this.opt.glow) this.mesh.material.color.setRGB(...this.g('c', t));
    if (this.opt.ranchor) { const k = cam.userData.roll, q = this.opt.anchor, w = this.opt.ranchor, z = -this.mesh.position.clone().applyMatrix4(cam.matrixWorldInverse).z * cam.userData.unit / cam.userData.side, up = (this.opt.stag || 0) * Math.max(0, Math.min(1, (15 - this.opt.cap / z) / 3)); this.mesh.center.set(q[0] + (w[0] - q[0]) * k, q[1] + (w[1] - up - q[1]) * k); }
    if (this.opt.arrow) this.mesh.center.set(.5 - (this.opt.side || 0) * (1 - cam.userData.roll), .5 + this.g('dy', t));   // side: steps clear of the names on upright screens
    const k = this.opt.glow ? 1 : 220 / 120;           // s is the letter height
    this.mesh.scale.set(s * k * this.asp, s * k, 1);
  }
}
// a down arrow whose tail fades out upwards, as if it had just dropped
function arrowCanvas() {
  const c = document.createElement('canvas'); c.width = 130; c.height = 220; const g = c.getContext('2d'), r = g.createLinearGradient(0, 14, 0, 130); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(255,255,255,1)');
  g.lineCap = g.lineJoin = 'round'; g.lineWidth = 13; g.strokeStyle = r; g.beginPath(); g.moveTo(65, 14); g.lineTo(65, 196); g.stroke(); g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(22, 153); g.lineTo(65, 198); g.lineTo(108, 153); g.stroke(); return c;
}
function glowCanvas() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c; }

// ---- words in the scene ---------------------------------------------------------------------
// Text that runs along any direction u. It turns about that axis to face the viewer (or stays in
// the plane given by opt.up), swaps ends when seen from behind, and is written on letter by letter.
// Same markup as drawMath, plus `*bold*`.
const TS = { p: [0, 0, 0], u: [1, 0, 0], s: 1, a: 1, w: 0, F: [0, -.5, 0], lg: 3, c: [1, 1, 1], o: 0 };
const XV = `precision highp float;precision highp int;
in vec2 position;in vec2 uv;in float aN;in float aK;in vec3 aC;
uniform mat4 viewMatrix,projectionMatrix;uniform vec3 uP,uU,uV,uF,uC;uniform float uS,uW,uLg,uX,uR;
out vec2 vUv;out float vA;flat out vec3 vC;
${COMMON}
void main(){float e=stg(uW,uLg,mix(aN,1.-aN,uR));vec3 q=uP+uU*(position.x+uX)*uS+uV*position.y*uS+uF*(1.-e);
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);vUv=uv;vA=smoothstep(0.,.7,e);vC=uC*aC;}`;
const XF = `precision highp float;precision highp int;
in vec2 vUv;in float vA;flat in vec3 vC;uniform sampler2D uT;uniform float uA;out vec4 o;
void main(){vec2 t=texture(uT,vUv).rg;float f=t.r,b=max(f,t.g*.82);o=vec4(vC*f,b)*vA*uA;}`;
const FPX = 110;
function layoutText(src) {
  const run = []; let up = true, bold = false, i = 0;
  const push = (ch, m) => run.push({ ch, m, it: !up && /[A-Za-zα-ωℒη∂]/.test(ch), bold });
  while (i < src.length) {
    const c = src[i];
    if (c === '$') { up = !up; i++; continue; }                       // $...$ is maths
    if (c === '*') { bold = !bold; i++; continue; }
    if ((c === '_' || c === '^') && !up) { const m = c === '_' ? 1 : 2; if (src[i + 1] === '{') { const e = src.indexOf('}', i); for (const h of src.slice(i + 2, e)) push(h, m); i = e + 1; } else { push(src[i + 1], m); i += 2; } continue; }
    push(c, 0); i++;
  }
  return run;
}
export class Text3 extends Animated {
  constructor(text, init = {}, opt = {}) {
    super(TS, init); this.opt = opt;
    const run = layoutText(text), cv = document.createElement('canvas'), g = cv.getContext('2d'), font = r => `${r.it ? 'italic ' : ''}${r.bold ? '700 ' : ''}${r.m ? FPX * .66 : FPX}px ${r.it ? 'CMI' : 'CM'}`;
    let w = 0; for (const r of run) { g.font = font(r); r.x = w; w += g.measureText(r.ch).width + (r.it ? 3 : 0); r.x1 = w; }
    const pad = 26, H = 200, base = 128; cv.width = Math.ceil(w) + 2 * pad; cv.height = H;
    g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, H); g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.fillStyle = '#f00';
    const each = f => { for (const r of run) { g.font = font(r); f(r.ch, pad + r.x, base + (r.m === 1 ? 24 : r.m === 2 ? -46 : 0)); } };
    for (const [lw, c] of [[20, '#050'], [13, '#0c0']]) { g.lineWidth = lw; g.strokeStyle = c; each((...a) => g.strokeText(...a)); }      // dark halo in green, letters in red
    g.globalCompositeOperation = 'lighter'; each((...a) => g.fillText(...a));
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.NoColorSpace; tx.anisotropy = 16;
    const n = run.length, P = [], UV = [], N = [], K = [], C = [], ix = []; this.len = w / FPX;
    run.forEach((r, i) => {
      const x0 = i ? r.x : -pad, x1 = i < n - 1 ? r.x1 : w + pad, c = opt.cols ? opt.cols[Math.min(opt.cols.length - 1, typeof opt.colAt === 'function' ? opt.colAt(i) : i)] : [1, 1, 1];
      for (const [x, y] of [[x0, 0], [x1, 0], [x1, H], [x0, H]]) { P.push(x / FPX, (base - 36 - y) / FPX); UV.push((x + pad) / cv.width, 1 - y / H); N.push(n > 1 ? i / (n - 1) : 0); K.push(i); C.push(...c); }
      ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const geo = new THREE.BufferGeometry(), at = (k, a, m) => geo.setAttribute(k, new THREE.Float32BufferAttribute(a, m)); at('position', P, 2); at('uv', UV, 2); at('aN', N, 1); at('aK', K, 1); at('aC', C, 3); geo.setIndex(ix);
    const v = () => ({ value: new THREE.Vector3() }), f = () => ({ value: 0 });
    const U = this.U = { uT: { value: tx }, uP: v(), uU: v(), uV: v(), uF: v(), uC: v(), uS: f(), uW: f(), uLg: f(), uX: f(), uA: f(), uR: f() };
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.mesh = new THREE.Mesh(geo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: XV, fragmentShader: XF, uniforms: U, transparent: true, depthTest: !!opt.depth, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 31; world.labels.push(this);
  }
  update(t, cam) {
    const a = this.g('a', t), w = this.g('w', t), on = a > .004 && w > 0; this.mesh.visible = on; if (!on) return;
    const e = cam.matrixWorld.elements, right = new THREE.Vector3(e[0], e[1], e[2]), camUp = new THREE.Vector3(e[4], e[5], e[6]), p = new THREE.Vector3(...this.g('p', t)), to = cam.position.clone().sub(p).normalize(), u = new THREE.Vector3(...this.g('u', t)).normalize(), v = new THREE.Vector3();
    let s = this.g('s', t); const dep = -p.clone().applyMatrix4(cam.matrixWorldInverse).z, px = dep * cam.userData.unit / cam.userData.side;
    s = Math.max(s, (this.opt.min ?? 13) * px); if (this.opt.max) s = Math.min(s, this.opt.max * px);
    let flip = u.dot(right) + .3 * u.dot(camUp) < 0;
    if (this.opt.up) { v.fromArray(this.opt.up).normalize(); if (v.dot(camUp) < 0) v.negate(); flip = u.clone().cross(v).dot(to) < 0; if (flip) u.negate(); }
    else { if (flip) u.negate(); v.crossVectors(to, u).normalize(); }
    const an = this.opt.anchor || 0, U = this.U, F = this.g('F', t);
    U.uP.value.copy(p).addScaledVector(v, this.g('o', t) * s); U.uU.value.copy(u); U.uV.value.copy(v); U.uC.value.fromArray(this.g('c', t)); U.uS.value = s; U.uW.value = w; U.uLg.value = this.g('lg', t); U.uA.value = a;
    U.uX.value = -(flip ? 1 - an : an) * this.len || 1e-5;
    if (this.opt.flow) { U.uF.value.fromArray(F); U.uR.value = F[0] * u.x + F[1] * u.y + F[2] * u.z < 0 ? 1 : 0; } else U.uF.value.copy(v).multiplyScalar(F[1] * s);
  }
}
// A curly brace from A to B that bulges towards N, grows from its middle, and carries a label at its tip
const BP = (() => { const q = [], Q = Math.PI / 2; for (let i = 0; i <= 10; i++) { const f = i / 10 * Q; q.push([0, .5 - .5 * Math.cos(f), 1 - .5 * Math.sin(f), .02 + .06 * i / 10]); } for (let i = 0; i <= 10; i++) { const f = i / 10 * Q; q.push([1, -.5 + .5 * Math.sin(f), .5 * Math.cos(f), .08 - .06 * i / 10]); } return [...q.slice(1).reverse().map(r => [-r[0], -r[1], r[2], r[3]]), ...q]; })();
const BV = `precision highp float;in vec4 position;uniform mat4 viewMatrix,projectionMatrix;uniform vec3 uM,uD,uN;uniform float uL,uH,uW;in vec2 aT;
void main(){vec2 q=vec2(position.x*uL+position.y*uH,position.z*uH)+aT*max(position.w*uH,uW);gl_Position=projectionMatrix*viewMatrix*vec4(uM+uD*q.x+uN*q.y,1.);}`;
export class Brace extends Animated {
  constructor(text, init = {}, opt = {}) {
    super({ A: [0, 0, 0], B: [1, 0, 0], N: [0, 1, 0], h: 1, g: 0, a: 1, c: [1, 1, 1] }, init); this.opt = opt;
    const P = [], T = [], ix = [], n = BP.length;
    BP.forEach((r, i) => { const a = BP[Math.max(0, i - 1)], b = BP[Math.min(n - 1, i + 1)], dx = (b[0] - a[0]) * 6 + b[1] - a[1], dy = b[2] - a[2], l = Math.hypot(dx, dy) || 1; for (const e of [-1, 1]) { P.push(...r); T.push(-dy / l * e, dx / l * e); } if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 4)); geo.setAttribute('aT', new THREE.Float32BufferAttribute(T, 2)); geo.setIndex(ix);
    const v = () => ({ value: new THREE.Vector3() }), f = () => ({ value: 0 }); this.U = { uM: v(), uD: v(), uN: v(), uC: v(), uL: f(), uH: f(), uW: f(), uA: f() };
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.mesh = new THREE.Mesh(geo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: BV, fragmentShader: 'precision highp float;uniform vec3 uC;uniform float uA;out vec4 o;void main(){o=vec4(uC*uA,uA);}', uniforms: this.U, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 30; world.labels.push(this);
    if (text) this.label = new Text3(text, { w: 1, s: opt.s || 1 }, { ...opt, up: null, along: opt.along });
  }
  update(t, cam) {
    const a = this.g('a', t), g = this.g('g', t), on = a > .004 && g > .001; this.mesh.visible = on;
    const L = this.label; if (L) { L.tr.a.v = on ? a * Math.min(1, Math.max(0, g * 2 - 1)) : 0; if (!on) L.mesh.visible = false; } if (!on) return;
    const A = new THREE.Vector3(...this.g('A', t)), B = new THREE.Vector3(...this.g('B', t)), M = A.clone().add(B).multiplyScalar(.5), D = B.clone().sub(A), len = D.length() / 2 * g, N0 = new THREE.Vector3(...this.g('N', t)); D.normalize();
    const to = cam.position.clone().sub(M).normalize(), N = new THREE.Vector3().crossVectors(to, D).normalize(); if (N.dot(N0) < 0) N.negate();
    const U = this.U, h = Math.min(this.g('h', t), len / 1.1), px = -M.clone().applyMatrix4(cam.matrixWorldInverse).z * cam.userData.unit / cam.userData.side;
    U.uM.value.copy(M); U.uD.value.copy(D); U.uN.value.copy(N); U.uL.value = len; U.uH.value = h; U.uW.value = .7 * px; U.uA.value = a; U.uC.value.fromArray(this.g('c', t));
    if (L) {
      const e = cam.matrixWorld.elements, r = new THREE.Vector3(e[0], e[1], e[2]), up = new THREE.Vector3(e[4], e[5], e[6]), nx = N.dot(r), ny = N.dot(up), k = Math.hypot(nx, ny) || 1, s = Math.max(this.opt.s || 1, (this.opt.min ?? 13) * px);
      const along = this.opt.along, q = M.clone().addScaledVector(N, h * 1.15 + s * (along ? .62 : .25 + .4 * Math.abs(ny / k)));
      L.opt.anchor = along ? .5 : .5 - .5 * Math.max(-1, Math.min(1, nx / k * 1.3)) * (Math.abs(nx / k) > .5 ? 1 : 0); L.tr.p.v = q.toArray(); L.tr.u.v = along ? D.toArray() : r.toArray(); L.tr.c.v = this.g('c', t); L.tr.s.v = this.opt.s || 1; L.update(t, cam);
    }
  }
}

// ---- camera: aims at a target and keeps a w x h window in view ----------------------------
export const cam = new Animated({ p: [0, 0, 0], az: 0, el: 0, w: 16, h: 10, fn: 1.35, ff: 7, roll: 0, port: [0, 0] }, {});   // port: extra room on upright screens

// ---- stage -----------------------------------------------------------------------------------
export class Stage {
  constructor(canvas) {
    this.cv = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.setClearColor(0x000000, 1);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(32, 1, .3, 4000);
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.o = { az: 0, el: 0, z: 1, vaz: 0, vel: 0 }; this.held = false; this.idle = 0;
    this.input(); this.resize();
  }
  clear() {
    for (const m of [...this.scene.children]) { this.scene.remove(m); m.geometry?.dispose(); const M = m.material; for (const u of Object.values(M.uniforms || {})) if (u.value?.isTexture) u.value.dispose(); M.map?.dispose(); M.dispose(); }
  }
  addAll() { for (const k of ['tensors', 'links', 'labels']) for (const x of world[k]) this.scene.add(x.mesh); this.r.compile(this.scene, this.cam); }
  resize() {
    const w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight; if (!w || !h) return;
    this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.W = w; this.Hh = h;
  }
  input() {
    const o = this.o, pts = new Map(); let pinch = 0; const cv = this.cv;
    cv.addEventListener('pointerdown', e => { this.recenter = false; pts.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch { } this.held = true; o.vaz = o.vel = 0; cv.classList.add('drag'); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    cv.addEventListener('pointermove', e => {
      const l = pts.get(e.pointerId); if (!l) return; const dx = e.clientX - l[0], dy = e.clientY - l[1]; l[0] = e.clientX; l[1] = e.clientY;
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) o.z = Math.min(6, Math.max(.15, o.z * pinch / d)); pinch = d; return; }
      const k = 190 / Math.min(this.W, this.Hh), now = performance.now(), s = Math.max(8, now - (this.tm || 0)) / 1000; this.tm = now;
      o.az -= dx * k; o.el += dy * k; o.vaz = o.vaz * .6 - dx * k / s * .4; o.vel = o.vel * .6 + dy * k / s * .4;    // degrees per second
    });
    const up = e => { pts.delete(e.pointerId); pinch = 0; if (!pts.size) { this.held = false; if (performance.now() - (this.tm || 0) > 80) o.vaz = o.vel = 0; const c = v => Math.max(-140, Math.min(140, v)); o.vaz = c(o.vaz); o.vel = c(o.vel); this.idle = 0; cv.classList.remove('drag'); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); this.recenter = false; o.z = Math.min(6, Math.max(.15, o.z * Math.exp(e.deltaY * .0012))); this.idle = 0; }, { passive: false });
    cv.addEventListener('dblclick', () => this.reset());
  }
  // has the viewer turned or zoomed away from the directed shot?
  get turned() { const o = this.o, a = ((o.az + 180) % 360 + 360) % 360 - 180; return !this.recenter && (Math.abs(a) + Math.abs(o.el) > 5 || Math.abs(Math.log(o.z)) > .05); }
  reset() { this.o.vaz = this.o.vel = 0; this.recenter = true; }
  // t: film time, clock: wall time (streams keep flowing while paused), moving: film is running
  render(t, clock, dt, moving) {
    const o = this.o; this.idle += dt;
    if (!this.held) {
      o.az += o.vaz * dt; o.el += o.vel * dt; const f = Math.exp(-dt * 5); o.vaz *= f; o.vel *= f;
      if ((moving && this.idle > 1.2) || this.recenter) {  // ease back to the directed shot
        const k = Math.exp(-dt * (this.recenter ? 5 : 1.6)); o.az = ((o.az + 180) % 360 + 360) % 360 - 180; o.az *= k; o.el *= k; o.z = Math.exp(Math.log(o.z) * k);
        if (Math.abs(o.az) + Math.abs(o.el) + Math.abs(o.z - 1) < .02) this.recenter = false;
      }
    }
    const c = this.cam, p = cam.g('p', t).slice(), rl = c.aspect > 1 ? cam.g('roll', t) : 0, xk = c.aspect > 1 ? Math.max(0, Math.min(1, (1.55 - c.aspect) / .5)) * (1 - rl) : 1, xp = c.aspect > 1 && cam.g('roll', t) > 0 ? [0, 0] : cam.g('port', t).map(q => q * xk), w0 = cam.g('w', t) + xp[0], h0 = cam.g('h', t) + xp[1], w = w0 + (h0 - w0) * rl, h = h0 + (w0 - h0) * rl, tan = Math.tan(c.fov * Math.PI / 360);
    const dist = Math.max(h / 2 / tan, w / 2 / tan / c.aspect) * o.z;
    let el = cam.g('el', t) + o.el; if (el > 89) { o.el -= el - 89; el = 89; } if (el < -89) { o.el -= el + 89; el = -89; }
    const sway = this.still ? 0 : 1, az = (cam.g('az', t) + o.az + sway * 1.1 * Math.sin(clock * .32)) * Math.PI / 180; el = (el + sway * .6 * Math.sin(clock * .23 + 1)) * Math.PI / 180;
    c.position.set(p[0] + dist * Math.sin(az) * Math.cos(el), p[1] + dist * Math.sin(el), p[2] + dist * Math.cos(az) * Math.cos(el));
    c.near = Math.max(.2, dist * .02); c.far = dist * 12 + 600; c.lookAt(p[0], p[1], p[2]); if (rl) c.rotateZ(rl * Math.PI / 2); c.updateMatrixWorld(); c.setViewOffset(this.W, this.Hh, 0, -this.Hh * .02, this.W, this.Hh);   // leaves air for the caption
    c.userData.unit = 2 * tan * Math.min(1, c.aspect); c.userData.side = Math.min(this.W, this.Hh); c.userData.roll = rl; shared.uTurn.value = rl * Math.PI / 2;
    shared.uFn.value = dist * cam.g('fn', t); shared.uFf.value = dist * cam.g('ff', t);
    shared.uPx.value = 2 * tan / this.Hh * Math.max(1, 1.4 / this.dpr * .8); shared.uTime.value = clock;
    this.scene.children.forEach(m => { m.visible = false; });
    for (const x of world.tensors) x.update(t); for (const x of world.links) x.update(t); for (const x of world.labels) x.update(t, c);
    this.r.render(this.scene, c);
  }
}
