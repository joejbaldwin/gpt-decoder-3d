// The walkthrough itself, written like a Manim script: film.play(seconds, [object, props], ...)
import { film, cam, Tensor, Links, Label, Text3, Brace, COL, HEADCOL, buildAtlas } from './engine.js';

export function makeFilm(D) {
  const { B, T, C, H, HS } = D, { play, set, wait, stop } = { play: (...a) => film.play(...a), set: (...a) => film.set(...a), wait: d => film.wait(d), stop: id => film.stop(id) }, cap = a => film.cap(a), shape = (...a) => film.shape(...a), many = B > 1, bOn = (o, d, l) => many ? [on(o, d, l)] : [], bOff = (o, l, d) => many ? [off(o, l, d)] : [];
  buildAtlas(D.TOK.flatMap(r => r.map(t => t[1])));
  const P = 1.2, W4 = [1, 1, 1, 1], ALL0 = [-9, -9, -9, -9], ALL1 = [9999, 9999, 9999, 9999];
  const GRAD = [1, .66, .22];
  const dz = zp => zp > .5 ? zp - .2 : zp;
  // the resident layout everywhere: T runs along x, B goes down in rows, C goes into the page
  const pack = (x, y, z, { tp = P, bp = P, zp = P, gap = 0 } = {}) => ({ O: [x - 3.5 * tp, y, z], A0: [tp, 0, 0], A1: [0, -bp, 0], A2: [0, 0, -zp], A3: [0, 0, -(64 * zp + gap)], S: [1, 1, dz(zp)] });
  const vec = a => (t, b, h, g) => a[(b * T + t) * C + h + HS * g];
  const focus = (o, lo, hi, dim = .22) => { set([o, { H0: lo, H1: hi }]); return [o, { dim, hs: 1 }]; };
  const unfocus = o => [o, { dim: 1, hs: 0 }];
  const L = (s, p, opt = {}) => new Label(s, { p, s: opt.s || .05 }, opt);
  // words in the scene: say() makes text that runs along u, on()/off() write it and fade it, brace() spans two points
  const RX = [1, 0, 0], RZ = [0, 0, -1], RY = [0, 1, 0];
  const say = (s, p, u, size, o = {}) => new Text3(s, { p, u, s: size, c: o.c || COL.white, ...(o.F ? { F: o.F } : {}) }, { ...o, flow: !!o.F });
  const on = (t, d = 0, l) => [t, t instanceof Brace ? { g: 1 } : { w: 1 }, { d, l: l ?? 1 - d, e: t instanceof Brace ? 'smooth' : 'lin' }], off = (t, l = .3, d = 0) => [t, { a: 0 }, { l, d }];
  const brace = (s, A, B, N, h, size, o = {}) => new Brace(s, { A, B, N, h, c: o.c || COL.white }, { ...o, s: size });
  const view = (p, az, el, w, h, x = {}) => [cam, { p, az, el, w, h, port: [0, 0], ...x }];

  // ===================================================== 1. text -> tokens -> ids
  const mc = document.createElement('canvas').getContext('2d');
  const em = .66, words = [];
  const tk = new Tensor([11, B], (t, b) => D.TOK[b][t][0], { ...pack(0, 1.8, 1.5), C: [8, 9, 9, 9], S: [1, 1, 1], head: .85, hx: 1, vm: 1, rw: [.7, .3, 0, 0], rl: 5, uw: [.7, .3, 0, 0], ul: 4 }, { mode: 2, off: (t, b) => [0, 0, 0, b * 12 + t], name: 'tk', upright: true });
  set([cam, { p: [0, many ? 0 : 1.9, 0], az: 0, el: 0, w: 15.5, h: many ? 8.5 : 6 }]);
  for (let b = 0; b < B; b++) {
    mc.font = '100px CM'; const txt = D.TOK[b].slice(0, 8).map(t => t[1].replace('\n', ' ↵ ')), full = mc.measureText(txt.join('')).width / 100 * em; let x = -full / 2;
    txt.forEach((s, t) => {
      const wd = mc.measureText(s).width / 100 * em, lead = s.length - s.trimStart().length ? mc.measureText(' ').width / 100 * em : 0, c = x + lead + (wd - lead - (s.endsWith(' ') ? lead : 0)) / 2; x += wd;
      const l = new Label(`"${s.trim()}"`, { p: [c, 1.8 - 1.2 * b, 0], s: em }, { world: true });
      const k = Math.min(1, 214 / (mc.measureText(s.trim()).width * 1.04)) * .423;
      words.push([l, t, b, k]);
    });
  }
  cap('Tokenization'); shape();
  const wT1 = say('text', [0, 3.35, 0], RX, .8, { anchor: .5, c: COL.greyB });
  play(1.6, ...words.map(([l, t, b]) => [l, { a: 1 }, { d: (b * 8 + t) / 32 * .7, l: .3 }]), on(wT1, .3));
  stop('text');
  // split into tokens
  const wT2 = say('*tokens*', [0, 3.35, 1.5], RX, .95, { anchor: .5, cols: HEADCOL });
  set([tk, { r: 0, a: 1 }]);
  play(2.2, ...words.map(([l, t, b, k]) => [l, { p: [(t - 3.5) * P, 1.8 - P * b, 2.03], s: k }, { d: .04 * t, l: .6 }]), [tk, { r: 1 }, { d: .3 }], off(wT1, .25), on(wT2, .35));
  play(.4, ...words.map(([l]) => [l, { a: 0 }, { e: 'lin' }]));
  stop('tokens');
  // text face rolls over to reveal the token id
  shape(['ids', 'B, T']);
  const yB = 1.8 - P * (B - 1), wT3 = say('token ids', [-4.7, 3.2, 1.5], RX, .85, { up: RY }), bT = brace('$T$ = 8', [-4.7, yB - .85, 1.9], [4.7, yB - .85, 1.9], [0, -1, 0], .55, .62), bB = brace('$B$ = 4', [-4.95, -2.4, 1.9], [-4.95, 2.4, 1.9], [-1, 0, 0], .55, .62);
  play(2.4, [tk, { roll: 1 }], [cam, { p: many ? [-.3, -.35, 0] : [0, 1.5, 0], az: 24, el: 16, w: many ? 16.5 : 14, h: many ? 10.6 : 7 }], [tk, { head: 0 }, { d: .5 }], off(wT2, .3), on(wT3, .35));
  play(.9, on(bT), ...bOn(bB, .2));
  stop('ids');

  // ===================================================== 2. token embedding table
  const TX = -17, r0 = D.rowOf(0, 0), topA = 1.8 + P * r0, topB = P * (D.R - 1) / 2;
  const wild = (sd, sh) => { const a = D.randn(4096, sd); return (i, j, k, l) => a[(i * 31 + j * 97 + k * 13 + l * 61 + sh) & 4095]; };
  const tb = new Tensor([1, D.R, HS, H], [wild(1.2, 5), wild(1.2, 77), wild(1.2, 1234), (i, r, h, g) => D.wte[r * C + h + HS * g], (i, r, h, g) => D.wte[r * C + h + HS * g] - .35 * Math.sin(r * 7 + h * 3 + g)],
    { O: [TX, topB, 0], S: [1, 1, 1], pal: 0, vm: 2.4, rw: [0, .3, .4, 0], rr: .3, rl: 5 }, { name: 'tb' });
  const tbi = new Tensor([1, D.R], (i, r) => D.ROWS[r], { O: [TX, topB, 1.5], vm: 1, tint: COL.greyA, rw: [0, .3, 0, 0], rr: .3, rl: 5 }, { mode: 1, name: 'tbi' });
  const TT = 7, wE = say('*token embedding table*', [TX, TT + 1.5, .4], RZ, 1.9, { up: RY }), wV = say('50257 tokens in the vocabulary', [TX - .9, TT - 13.5, 1.6], RY, .78, { c: COL.greyA });
  // the residual tensor: one value state per point along the stream
  const slot = (t, b) => [(t - 3.5) * P, 1.8 - P * b];
  const x = new Tensor([T, B, HS, H], D.xs.map(vec), { ...pack(0, 1.8, 0), P: pack(0, 1.8, 0).O, mw: many ? [7 / 31, 24 / 31, 0, 0] : [1, 0, 0, 0], ml: T * B - 1, mh: 1, k: 1 }, { name: 'x', off: (t, b) => { const [sx, sy] = slot(t, b), top = t + b === 0 ? topA : topB; return [TX - sx, top - P * D.rowOf(b, t) - sy, 0, 0]; } });
  cap('Token embedding'); shape(['ids', 'B, T'], ['wte', 'vocab_size, C']);
  set([tb, { r: 0, a: 1, O: [TX, TT, 0] }], [tbi, { r: 0, a: 1, O: [TX, TT, 1.5] }]);
  play(2.8, view([-7, 1.2, -4], 37, 14, 34, 20), [tb, { r: 1 }, { l: .7 }], [tbi, { r: 1 }, { l: .6 }], [tb, { u: 3 }, { d: .15, e: 'out' }], off(bT, .2), ...bOff(bB, .2), off(wT3, .2), on(wE, .45));
  play(1.2, on(wV));
  stop('wte');
  // look up the first row
  shape(['wte', 'vocab_size, C'], ['row', 'C']);
  const wL = say(`row ${D.TOK[0][0][0]}`, [TX + .3, 3.05, -1], RZ, 1.15, { c: COL.yellow }), wL2 = say('one vector of numbers for ‘Good’', [-4.4, 2.95, -2.2], RZ, .66);
  set([tk, { H0: [0, 0, 0, 0], H1: [0, 0, 0, 0] }], [tb, { H0: [0, r0, 0, 0], H1: [0, r0, 99, 9] }], [tbi, { H0: [0, r0, 0, 0], H1: [0, r0, 9, 9] }]);
  play(.6, [tk, { hs: 1, dim: .3 }], off(wV, .6));
  play(1.6, [tb, { O: [TX, topA, 0] }], [tbi, { O: [TX, topA, 1.5] }], [wE, { p: [TX, topA + 1.5, .4] }], view([-7, .5, -5], 40, 17, 27, 14));
  play(.8, [tb, { hs: 1, dim: .25 }], [tbi, { hs: 1, dim: .3 }], on(wL));
  set([x, { a: 1 }]);
  play(1.8, [x, { m: .995 / (T * B) }, { e: 'lin' }], on(wL2, .4));
  wait(.5);
  // and every other token, in parallel
  play(1.5, [tb, { O: [TX, topB, 0], hs: 0, dim: .75 }], [tbi, { O: [TX, topB, 1.5], hs: 0, dim: .8 }], [tk, { hs: 0, dim: 1 }], view([-8, 0, -8], 34, 14, 54, 44), off(wL, .4), off(wL2, .4), [wE, { p: [TX, topB + 1.8, .4], s: 3.4 }]);
  play(3, [x, { m: 1 }, { e: 'io' }]);
  stop('lookup');
  shape(['x', 'B, T, C']);
  const wX = say('*token embeddings*', [-4.9, 3.1, .6], RZ, 1.5, { up: RY }), wC = say('$C$ = 384 numbers per token, going back into the page', [5, yB - 1.7, 0], RZ, .8, { c: COL.greyA });
  play(1.8, view([.6, -.6, -4], 33, 21, 26, 17), off(wE, .3), [tb, { a: 0 }, { l: .5 }], [tbi, { a: 0 }, { l: .5 }]);
  set([x, { m: 0, mh: 0, k: 0 }]);
  set([bT, { a: 1, g: 0, A: [-4.7, yB - .95, 1.9], B: [4.7, yB - .95, 1.9] }], [bB, { a: 1, g: 0, A: [-5, -2.4, 1.9], B: [-5, 2.4, 1.9] }]);
  play(1.8, on(wX, 0, .7), on(bT, .1, .5), ...bOn(bB, .2, .5), on(wC, .3));
  stop('emb');
  // the whole depth: 384 channels, squeezed like an accordion
  const bC = brace('384 channels', [5.2, yB - .8, 0], [5.2, yB - .8, -38.4], [0, -1, 0], 1.7, 2.1, { along: 1 });
  play(2.6, [x, pack(0, 1.8, 0, { zp: .1 })], view([-1, 0, -17], 50, 20, 50, 22), off(wC, .25), off(bT, .25), ...bOff(bB, .25), off(wX, .25), on(bC, .5));
  stop('chan');

  // ===================================================== 3. learned position table
  const pb = new Tensor([1, D.CTX, HS, H], [wild(.8, 9), wild(.8, 177), (i, r, h, g) => D.wpe[r * C + h + HS * g], (i, r, h, g) => D.wpe[r * C + h + HS * g] - .3 * Math.sin(r * 5 + h * 2 + g)],
    { O: [TX, 6, 0], pal: 0, vm: 1.4, rw: [0, .3, .4, 0], rr: .3, rl: 5 }, { name: 'pb' });
  const pbi = new Tensor([1, D.CTX], (i, r) => r, { O: [TX, 6, 1.5], vm: 1, tint: COL.teal, rw: [0, .3, 0, 0], rr: .3, rl: 5 }, { mode: 1, name: 'pbi' });
  const ps = new Tensor([T, B, HS, H], vec(D.pos), { O: [TX, 6, 0], A0: [0, -P, 0], A1: [0, 0, 0], tint: COL.teal, vm: 1.4 }, { name: 'ps' });
  const wP1 = say('*position embedding table*', [TX, 7.6, .4], RZ, 1.9, { up: RY, c: [.55, .95, .85] }), wP2 = say('256 positions', [TX - .9, -7.5, 1.6], RY, .8, { c: COL.greyA }), wP3 = say('positions 0 to 7', [-4.8, 8.1, .6], RX, .95, { c: [.55, .95, .85], up: RY });
  cap('Positional embedding'); shape(['x', 'B, T, C'], ['wpe', 'block_size, C']);
  set([pb, { r: 0, a: 1 }], [pbi, { r: 0, a: 1 }]);
  play(2.8, [x, pack(0, 1.8, 0)], view([-7, 1.4, -5], 36, 16, 34, 20), off(bC, .2), [pb, { r: 1 }, { d: .15 }], [pbi, { r: 1 }, { d: .15 }], [pb, { u: 2 }, { d: .3, e: 'out' }], on(wP1, .4), on(wP2, .6));
  stop('wpe');
  set([pb, { H0: [0, 0, 0, 0], H1: [0, 7, 99, 9] }], [pbi, { H0: [0, 0, 0, 0], H1: [0, 7, 9, 9] }]);
  play(.7, [pb, { hs: .8, dim: .3 }], [pbi, { hs: .8, dim: .3 }], off(wP2, 1), off(wP1, 1));
  set([ps, { a: 1 }]); shape(['x', 'B, T, C'], ['pos', 'T, C']);
  play(2.2, [ps, { O: [-4.2, 7, 0], A0: [P, 0, 0] }], view([-4, 2.2, -5], 36, 15, 30, 20), on(wP3, .5));
  stop('pos');
  // one copy per batch row, then add
  shape(['x', 'B, T, C']);
  const PC = [[1, 1, 1], [.55, .95, .85]], wS = say('*token + position embeddings*', [-4.9, 3.1, .6], RZ, 1.35, { up: RY, cols: PC, colAt: i => i > 7 ? 1 : 0 });
  const plus = L('+', [0, 4.4, 1.2], { s: .07 });
  play(1.6, [pb, { a: 0 }, { l: .6 }], [pbi, { a: 0 }, { l: .6 }], view([0, 1.2, -5], 34, 20, 22, 15), off(wP3, .3), [plus, { a: 1 }, { d: .5 }]);
  play(2.2, [ps, { O: [-4.2, 1.8, 0], A1: [0, -P, 0], S: [.9, .9, .9] }], [plus, { a: 0 }, { l: .4 }]);
  set([x, { uw: [0, 0, 1, 0], ul: 5, wd: [0, 0, 1, 0], wc: [.4, .9, .8], ww: .02 }]);
  play(2.2, [x, { u: 1 }, { e: 'io' }], [x, { ws: .8 }, { l: .1 }], [x, { wp: 1.1 }, { e: 'io' }], [ps, { a: 0 }, { d: .1, l: .4 }], on(wS, .3));
  set([x, { ws: 0, wp: -1 }]);
  stop('sum');

  // ===================================================== 4. the residual stream
  const sl = []; for (let t = 0; t < T; t++) for (let c = 0; c < C; c += 6) sl.push([t, 0, c % HS, Math.floor(c / HS), t, 0, c % HS, Math.floor(c / HS), .35, 0]);
  const YB = -170, YT = 330;
  const stL = zp => ({ O: [-4.2, YB, 0], P: [-4.2, YT, 0], A0: [P, 0, 0], B0: [P, 0, 0], A2: [0, 0, -zp], B2: [0, 0, -zp], A3: [0, 0, -64 * zp], B3: [0, 0, -64 * zp] });
  const st = new Links(sl, { ...stL(P), pal: 1, tint: [.42, .62, .85], w: 1, fl: 1, fk: 16, fs: .35, d: 0 }, { seg: 24 });
  cap('Residual stream');
  const SB = [.62, .84, 1], wR = say('*residual stream*', [-6.6, -10.5, 1], RY, 2.6, { c: SB, F: [0, -34, 0], anchor: 0 });
  set([st, { a: .55 }], [wR, { lg: 1.2 }]);
  play(3.2, off(wS, .25), on(wR, .12), [tk, { a: 0 }, { l: .25 }], [st, { d: 1 }, { e: 'io', l: .8 }], [st, { a: .85 }], view([2, 1, -14], 32, 9, 52, 32));
  stop('stream');

  // ===================================================== 5. block 1, pre-norm + self-attention
  const MX = 28;
  const center = a => { const y = new Float32Array(a.length); for (let n = 0; n < B * T; n++) { let m = 0; for (let c = 0; c < C; c++) m += a[n * C + c]; m /= C; for (let c = 0; c < C; c++) y[n * C + c] = a[n * C + c] - m; } return y; };
  const c1 = center(D.x1);
  const xc = new Tensor([T, B, HS, H], [D.x1, c1, D.n1, D.x2, D.n2].map(vec), { ...pack(0, 1.8, 0), uw: [0, 0, 1, 0], ul: .6 }, { name: 'xc' });
  const bl = []; for (let t = 0; t < T; t++) for (let b = 0; b < B; b++) for (let c = 0; c < 96; c += 6) bl.push([t, b, c % HS, Math.floor(c / HS), t, b, c % HS, Math.floor(c / HS), .5, c / 96]);
  const br = new Links(bl, { O: pack(0, 1.8, 0).O, P: pack(MX, 1.8, 0).O, pal: 1, tint: [.6, .8, 1], w: 1, d: 0 }, {});
  set([xc, { a: 1 }], [br, { a: .22 }]);
  // x itself stays in the stream; a copy branches off
  const wB = say('a copy branches off', [6.2, 3.3, .6], RX, 1.55, { c: SB, F: [-14, 0, 0] });
  set([wB, { lg: 1.2 }]);
  play(2.4, [xc, { O: pack(MX, 1.8, 0).O }], [br, { d: 1 }], [x, { b: .55 }, { d: .3 }], off(wR, .5), on(wB, .2), view([16, 1, -10], 30, 14, 52, 30));
  stop('branch');
  // layer norm: every vector is recentred, then rescaled, on its own
  cap('Layer normalization');
  const LNX = MX - 17, lnT = say('*layer norm*', [LNX, 7.4, 3], RZ, 2.7), ln = say('$x$ − $μ$', [LNX, 7.4, -17], RZ, 2.5, { c: COL.greyA }), ln2 = say('( $x$ − $μ$ ) / $σ$', [LNX, 7.4, -17], RZ, 2.5, { c: COL.greyA });
  play(2.2, [xc, { ...pack(MX, 1.8, 0, { tp: 4.4, bp: 40, zp: .4 }), S: [.9, .06, .36], E: [0, 1.05, 0], pal: 0 }], [br, { a: 0 }, { l: .3 }], off(wB, .3), on(lnT, .45), [st, { a: .16 }], [x, { b: .3 }], view([MX + 1, 2.4, -15], 62, 27, 46, 25, { port: [16, 0] }));
  wait(.3);
  play(1.5, [xc, { u: 1 }], on(ln, 0, .5));
  wait(.2);
  play(1.5, [xc, { u: 2 }], off(ln, .3), on(ln2, .3, .5));
  stop('ln');

  // ---- queries, keys, values
  const wallX = X => X - 4.2 - 3.6, HY = 4.2;
  const wall = X => ({ O: [wallX(X), HY, 0], A1: [0, P, 0], A2: [0, 0, -P], A3: [0, 0, -64 * P] });
  const mk = (w, name) => new Tensor([1, HS, HS, H], [(i, h, c, g) => w[h * C + c + HS * g], (i, h, c, g) => w[h * C + c + HS * g] - .06 * Math.sin(h * 11 + c * 5 + g * 3)], { ...wall(MX), pal: 0, vm: .16, rw: [0, .5, .3, 0], rr: .2, rl: 4, F: [-6, 0, 0], wd: [0, 1, 0, 0], ww: .05 }, { name });
  const Wq = mk(D.wq, 'Wq'), Wk = mk(D.wk, 'Wk'), Wv = mk(D.wv, 'Wv');
  const PB = 2.6, plate = X => ({ O: [X - 4.2, HY, 3.8], A0: [P, 0, 0], A1: [0, 0, -PB], A2: [0, P, 0], A3: [0, 64 * P, 0] });
  const mq = (a, X, tint, name) => new Tensor([T, B, HS, H], vec(a), { ...plate(X), tint, vm: 2.2, C: [9, 9, 99, 1], rw: [.1, .05, .85, 0], rl: 14 }, { name });
  const Q = mq(D.q, MX, COL.yellow, 'Q'), K = mq(D.k, MX, COL.teal, 'K'), Vv = mq(D.v, MX, COL.red, 'V');
  const onWall = (m, X, c) => say(m, [wallX(X) + .7, HY + 3.1, -3], RZ, 6.4, { depth: 1, up: RY, c }), underWall = (m, X, c) => say(m, [wallX(X), HY - 1.75, .4], RZ, 1.05, { up: RY, c }), onPlate = (m, X) => say(m, [X, HY + 7.2, 4.7], RX, 7.4, { depth: 1, up: RY, anchor: .5 }), atPlate = (m, X) => say(m, [X, HY + 2.3, 4.7], RX, 2, { depth: 1, up: RY, anchor: .5 });
  const lWq = onWall('$W_Q$', MX, COL.yellow), lWqn = underWall('query weights, learned', MX, COL.yellow);
  cap('Masked self-attention'); shape(['x', 'B, T, C'], ['W_Q', 'hs, C']);
  play(2.2, off(ln2, .2), off(lnT, .2), [xc, { ...pack(MX, 1.8, 0), E: [0, 0, 0], pal: 1 }], view([MX - 1, 5.2, -4], 40, 17, 27, 16));
  set([Wq, { r: 0, a: 1 }]);
  play(1.6, [Wq, { r: 1 }], on(lWq, .3, .5), on(lWqn, .5));
  stop('wq');
  // one slot of the product: row of W_Q times one token vector
  const row1 = (a, b, n) => (i, j, h, g) => a(h + HS * g) * b(h + HS * g);
  const xv0 = c => D.n1[c], w0 = c => D.wq[c];
  const line = (f, init, name) => new Tensor([1, 1, HS, H], f, { S: [1, 1, 1], ...init }, { name });
  const gx = line((i, j, h, g) => xv0(h + HS * g), { O: [MX - 4.2, 1.8, 0] }, 'gx');
  const gw = line((i, j, h, g) => w0(h + HS * g), { O: [wallX(MX), HY, 0], pal: 0, vm: .16 }, 'gw');
  const pr = line(row1(xv0, w0), { O: [MX - 4.2, HY, 0], tint: COL.white, vm: .16, P: [MX - 4.2, HY, 3.8], B2: [0, 0, 0], B3: [0, 0, 0], Sb: [.85, .85, .85], ml: 60, mw: [0, 0, 1 / 6, 5 / 6], rw: [0, 0, 1 / 6, 5 / 6], rl: 40 }, 'pr');
  const part = [0]; for (let c = 0; c < C; c++) part.push(part[c] + xv0(c) * w0(c));
  const ac = new Tensor([1], () => 0, { O: [MX - 4.2, HY, 3.8], tint: COL.yellow, S: [1.02, 1.02, 1.02] }, { name: 'ac' });
  const prog = (tr, l) => t => { const p = tr.at(t); return Math.max(0, Math.min(1, (p * (1 + l) - .6) / l)); };
  { const f = prog(pr.tr.m, 60); ac.override = t => { const v = f(t) * C, i = Math.min(C - 1, Math.floor(v)); return part[i] + (part[i + 1] - part[i]) * Math.min(1, v - i); }; }
  const w14 = say('a row of $W_Q$', [wallX(MX) + .6, HY + 1.3, -2.2], RZ, .72, { c: COL.yellow }), w14b = say('one token', [MX - 4.4, 2.75, -1.4], RZ, .72), w14c = say('dot product', [MX - 4.2, HY - 1.15, 3.8], RX, .7, { anchor: .5, c: COL.yellow });
  shape(['token', 'C'], ['row of W_Q', 'C'], ['result', '']);
  play(.8, off(lWq, 1), off(lWqn, 1), on(w14, .2), on(w14b, .3), focus(xc, [0, 0, 0, 0], [0, 0, 99, 9]), focus(Wq, [0, 0, 0, 0], [0, 0, 99, 9], .3), view([MX - 3.5, 3.4, -1.5], 48, 20, 16, 9));
  set([gx, { a: 1 }], [gw, { a: 1 }]);
  play(1.6, [gx, { O: [MX - 4.2, HY - .26, 0], S: [.9, .48, .9] }], [gw, { O: [MX - 4.2, HY + .26, 0], S: [.9, .48, .9] }]);
  set([pr, { a: 1, r: 0 }]);
  play(1.3, [pr, { r: 1 }], [gx, { a: 0 }, { d: .5 }], [gw, { a: 0 }, { d: .5 }]);
  set([ac, { a: 1 }]);
  play(3.6, [pr, { m: 1 }, { e: 'io' }], [ac, { hs: 1 }, { l: .1 }], on(w14c, .4, .4), view([MX - 3, 3.6, .5], 44, 18, 16, 9.5));
  set([pr, { a: 0 }]);
  stop('dot');
  // the other rows of W_Q: one token's whole query, 64 numbers going up
  const vq = new Tensor([T, 14, 110], (t, h, c) => D.n1[t * C + c] * D.wq[h * C + c], { O: [MX - 4.2, HY, 0], A1: [0, P, 0], S: [.8, .8, .8], P: [MX - 4.2, HY, 3.8], B1: [0, P, 0], B2: [0, 0, 0], Sb: [.8, .8, .8], vm: .16, C: [1, 99, 999, 9], rw: [.15, .7, .15, 0], rl: 4, mw: [.1, .55, .35, 0], ml: 5 }, { name: 'vq' });
  const lQ = onPlate('$Q$', MX), lQn = atPlate('queries', MX), HTop = HY + 63.5 * P, bH = brace('$hs$ = 64 channels, one per row of $W_Q$', [MX - 3.2, HY - .5, 3.8], [MX - 3.2, HTop, 3.8], [1, 0, 0], 2.6, 3.4, { c: COL.yellow }), w15 = say('*one token’s query*', [MX + 2.4, HY + 25, 3.8], RX, 4.6, { c: COL.yellow }), w15b = say('head 1 of 6, so 384 / 6 = 64', [MX + 2.4, HY + 46, 3.8], RX, 3, { c: COL.greyA });
  shape(['token', 'C'], ['W_Q', 'hs, C'], ['q', 'hs']);
  set([vq, { a: 1, r: 0 }], [Q, { a: 1, r: 0, C: [1, 1, 99, 1] }], [Wq, { ws: 0, wp: -.2, wc: [.9, .85, .3] }], [Wq, { wl: 0 }]);
  set([lWq, { a: 0, w: 0, p: [wallX(MX) + .7, HY + 4.5, -15], s: 7.5 }]);
  play(1, off(w14, .5), off(w14b, .5), off(w14c, .5), [Wq, { H1: [0, 99, 99, 9] }], [ac, { hs: 0 }], view([MX, 7.5, -3], 40, 15, 34, 21));
  play(3, [vq, { r: 1 }, { l: .6, e: 'io' }], [vq, { m: 1 }, { d: .15, l: .8, e: 'io' }], [Q, { r: 1 }, { d: .2, e: 'in' }], [Wq, { ws: .5 }, { l: .1 }], [Wq, { wp: 1.3 }, { d: .1, e: 'in' }]);
  play(2.2, [Wq, { hs: 0, b: .3 }], view([MX + 14, HY + 33, -10], 32, 6, 100, 88), on(bH, .35), on(w15, .5), on(w15b, .65)); stop('qcol');
  // the same for every token of the text
  shape(['x', 'B, T, C'], ['W_Q', 'hs, C'], ['Q', 'B, T, hs']);
  const bQ = brace('$T$ = 8 tokens', [MX - 4.8, HY - .8, 4.5], [MX + 4.8, HY - .8, 4.5], [0, -1, 0], .55, .85, { c: COL.yellow }), wUp = say('64 channels going up', [MX + 5.3, HY - .4, 3.9], RY, .95, { c: COL.yellow });
  set([vq, { r: 0, m: 0, C: [9, 99, 999, 9] }], [Wq, { ws: 0, wp: -.2 }], [ac, { a: 0 }], [xc, { H1: [0, 0, 99, 9] }]);
  play(1.8, off(bH, .3), off(w15, .3), off(w15b, .3), view([MX + .5, 7.2, -3], 40, 15, 34, 21), [xc, { H1: [9, 0, 99, 9], hs: 0 }], unfocus(Wq), [Wq, { b: 1 }]);
  play(3.4, [vq, { r: 1 }, { l: .6, e: 'io' }], [vq, { m: 1 }, { d: .15, l: .8, e: 'io' }], [Q, { C: [T, 1, 99, 1] }, { d: .2, e: 'lin' }], [Wq, { ws: .5 }, { l: .1 }], [Wq, { wp: 1.3 }, { d: .1, e: 'in' }], [lWq, { a: 1, w: 1 }, { l: .3 }], on(lQ, .5, .25), on(lQn, .6, .3), on(bQ, .6), on(wUp, .6));
  set([vq, { a: 0 }], [Wq, { ws: 0 }]);
  stop('q');
  // the batch: four texts go through the same W_Q at once. One slab is one text
  const said = D.TOK.map(w => `“${w.slice(0, 8).map(t => t[1].replace('\n', ' ')).join('').trim()}”`), BLU = [.78, .9, 1], far4 = 22, zb = b => 3.8 - far4 * b;
  const cx1 = many ? said.map((w, b) => say(w, [MX - 4.8, HTop + 2.4 + 5.2 * b, zb(b)], RX, 3.5, { c: BLU })) : [], wS1 = say('*one slab = one text*', [MX + 16, HY + 46, zb(3)], RX, 6, { c: COL.yellow }), wS2 = say('four different contexts,', [MX + 16, HY + 36, zb(3)], RX, 4.2), wS3 = say('the same $W_Q$, all at once', [MX + 16, HY + 29, zb(3)], RX, 4.2);
  const bS = many && brace('$B$ = 4', [MX + 5.4, HY - 1, zb(0) + 1], [MX + 5.4, HY - 1, zb(3) - 1], [0, -1, 0], 2.6, 4), bU = many && brace('$hs$ = 64 channels, going up', [MX - 5.4, HY - .5, 4.4], [MX - 5.4, HTop, 4.4], [-1, 0, 0], 2.4, 3.6, { along: 1, c: COL.yellow }), bT4 = many && brace('$T$ = 8', [MX - 4.8, HY - 1.2, 4.4], [MX + 4.8, HY - 1.2, 4.4], [0, -1, 0], 1.6, 3.2);
  if (many) {
    play(3.2, off(bQ, .2), off(wUp, .2), off(lQn, .2), off(lQ, .2), off(lWq, .2), [xc, { H1: [9, 9, 99, 9], b: .5 }], [Wq, { b: .16 }], [Q, { A1: [0, 0, -far4], C: [9, 4, 99, 1] }], view([MX + 14, HY + 43, zb(1.5)], 38, 10, 136, 126, { port: [36, 0] }));
    play(2.8, ...cx1.map((c, b) => on(c, .13 * b, .35)), on(bT4, 0, .4), on(bU, .15, .4), on(bS, .3, .4), on(wS1, .35, .4), on(wS2, .55, .35), on(wS3, .65)); stop('qbatch');
    play(1.4, ...[...cx1, wS1, wS2, wS3, bS, bU, bT4].map(o => off(o, .4)), [Q, { A1: [0, 0, -PB] }], [Wq, { b: 1 }], [xc, { b: 1 }]);
    set([lQ, { a: 1 }], [lQn, { a: 1 }]);
  } else { play(.5, off(bQ, 1), off(wUp, 1), unfocus(xc)); }
  set([xc, { hs: 0, dim: 1 }], [Q, { C: [9, 9, 99, 1] }]);
  // same vectors, two more matrices
  const X2 = MX + 30, X3 = MX + 60;
  const mkx = n => new Tensor([T, B, HS, H], vec(D.n1), { ...pack(MX, 1.8, 0) }, { name: n });
  const xk = mkx('xk'), xvv = mkx('xvv');
  const lWk = onWall('$W_K$', X2, COL.teal), lWv = onWall('$W_V$', X3, COL.redB), _ = set([lWk, { p: [wallX(X2) + .7, HY + 9, -17], s: 10 }], [lWv, { p: [wallX(X3) + .7, HY + 9, -31], s: 11 }]), lK = onPlate('$K$', X2), lV = onPlate('$V$', X3), lKn = atPlate('keys', X2), lVn = atPlate('values', X3);
  set([xk, { a: 1 }], [xvv, { a: 1 }], [Wk, { ...wall(X2), r: 0, a: 1 }], [Wv, { ...wall(X3), r: 0, a: 1 }], [K, plate(X2)], [Vv, plate(X3)], [K, { r: 0, a: 1 }], [Vv, { r: 0, a: 1 }], [Wk, { ws: 0, wp: -.2, wc: [.3, .9, .7] }], [Wv, { ws: 0, wp: -.2, wc: [1, .5, .4] }]);
  shape(['Q', 'B, T, hs'], ['K', 'B, T, hs'], ['V', 'B, T, hs'], ['W_Q, W_K, W_V', 'hs, C']);
  play(2.2, [xk, { O: pack(X2, 1.8, 0).O }], [xvv, { O: pack(X3, 1.8, 0).O }], view([X2 + 3, 12, -6], 39, 13, 88, 44), [Wk, { r: 1 }, { d: .35 }], [Wv, { r: 1 }, { d: .35 }], [lWq, { p: [wallX(MX) + .7, HY + 9, -12], s: 7.6 }], on(lWk, .6), on(lWv, .6));
  play(2.8, ...[[Wk, K, lK, lKn], [Wv, Vv, lV, lVn]].flatMap(([w, p, l, m]) => [[w, { ws: .5 }, { l: .1 }], [w, { wp: 1.3 }, { e: 'in' }], [p, { r: 1 }, { d: .1, e: 'in' }], on(l, .45, .25), on(m, .65)]));
  stop('kv');

  // ---- the attention box: Q is the left wall, K the floor, scores the front face
  const BX = X2, BP = 21, FY = 1.8 - 8.4 - 3.2, HG = 64 * P + 10, bz = 3.4;
  const box = { Q: { O: [BX - 4.2 - 3.4, 1.8, 0], A0: [0, -P, 0], A1: [0, -BP, 0], A2: [0, 0, -P], A3: [0, 0, -HG] }, F: X => ({ O: [X - 4.2, FY, 0], A0: [P, 0, 0], A1: [0, -BP, 0], A2: [0, 0, -P], A3: [0, 0, -HG] }) };
  play(.8, ...[Wq, Wk, Wv, xc, xk, xvv, lWq, lWk, lWv, lQ, lK, lV, lQn, lKn, lVn].map(o => [o, { a: 0 }]));
  const lQ2 = say('*queries*', [BX - 7.6, 2.75, .3], RZ, 1.7, { up: RY, c: COL.yellow }), lK2 = say('*keys*', [BX + 5.3, FY + .4, -9], RZ, 2, { c: COL.teal }), lV2 = say('*values*', [BX + 22.2, FY + .3, .4], RZ, 1.7, { c: COL.redB }), lV3 = say('*values*', [BX + 5.3, FY + .4, -7], RZ, 1.9, { c: COL.redB });
  shape(['Q', 'B, T, hs'], ['K', 'B, T, hs']);
  play(2.6, [Q, box.Q], [K, box.F(BX)], [Vv, { ...box.F(BX + 17), b: .4 }], view([BX + .5, -3.2, -4], 36, 22, 34, 20));
  play(1.1, on(lQ2), on(lK2, .2), [lV2, { a: .5, w: 1 }, { d: .3 }]);
  stop('box');
  // one score: a query row against a key column
  shape(['q', 'hs'], ['k', 'hs'], ['score', '']);
  const I = 4, J = 3, sx = BX - 4.2 + P * J, sy = 1.8 - P * I;
  const qv = h => D.q[I * C + h], kv = h => D.k[J * C + h];
  const l64 = (f, init, name) => new Tensor([1, 1, HS], f, init, { name });
  const gq = l64((i, j, h) => qv(h), { O: [BX - 7.6, sy, 0], tint: COL.yellow }, 'gq'), gk = l64((i, j, h) => kv(h), { O: [sx, FY, 0], tint: COL.teal }, 'gk');
  const ps1 = l64((i, j, h) => qv(h) * kv(h), { O: [sx, sy, 0], tint: COL.white, vm: 3, P: [sx, sy, bz], B2: [0, 0, 0], Sb: [.85, .85, .85], ml: 16, rl: 14 }, 'ps1');
  const part2 = [0]; for (let c = 0; c < HS; c++) part2.push(part2[c] + qv(c) * kv(c));
  const ac2 = new Tensor([1], () => 0, { O: [sx, sy, bz], S: [1.02, 1.02, 1.02], vm: 12 }, { name: 'ac2' });
  { const f = prog(ps1.tr.m, 16); ac2.override = t => { const v = f(t) * HS, i = Math.min(HS - 1, Math.floor(v)); return part2[i] + (part2[i + 1] - part2[i]) * Math.min(1, v - i); }; }
  const w18a = say('one query', [BX - 7.6, sy + .95, .2], RZ, .72, { c: COL.yellow }), w18b = say('one key', [sx + 1.1, FY + .5, 1.2], RZ, 1.05, { c: COL.teal }), w18c = say('how well do they match?', [sx - .95, sy - .25, bz], RX, .75, { anchor: 1 });
  play(.8, off(lQ2, .6), off(lK2, .6), off(lV2, .6), on(w18a, .3), on(w18b, .3), focus(Q, [I, 0, 0, 0], [I, 0, 99, 0], .25), focus(K, [J, 0, 0, 0], [J, 0, 99, 0], .25), [K, { hc: [.45, 1, .85] }], view([BX - .5, -4, -2], 31, 20, 25, 15));
  set([gq, { a: 1 }], [gk, { a: 1 }]);
  play(1.6, [gq, { O: [sx, sy + .26, 0], S: [.9, .48, .9] }], [gk, { O: [sx, sy - .26, 0], S: [.9, .48, .9] }]);
  set([ps1, { a: 1, r: 0 }]);
  play(1.1, [ps1, { r: 1 }], [gq, { a: 0 }, { d: .5 }], [gk, { a: 0 }, { d: .5 }]);
  set([ac2, { a: 1 }]);
  play(2.6, [ps1, { m: 1 }, { e: 'io' }], [ac2, { hs: 1 }, { l: .1 }], on(w18c, .35));
  set([ps1, { a: 0 }]);
  stop('score');
  // all 64 scores
  const S4 = a => (j, i, b, g) => a[D.sI(b, g, i, j)];
  const sc = new Tensor([T, T, B, H], [D.raw, D.scaled, D.masked, D.att].map(S4), { O: [BX - 4.2, 1.8, bz], A0: [P, 0, 0], A1: [0, -P, 0], A2: [0, -BP, 0], A3: [0, 0, -HG], vm: 16, C: [9, 9, 9, 1], rw: [.3, .7, 0, 0], rl: 6, uw: [.3, .7, 0, 0], ul: 3 }, { name: 'sc' });
  const sv = new Tensor([T, T, HS], (j, i, h) => D.q[i * C + h] * D.k[j * C + h], { O: [BX - 4.2, 1.8, 0], S: [.78, .78, .78], P: [BX - 4.2, 1.8, bz], B1: [0, -P, 0], B2: [0, 0, 0], Sb: [.78, .78, .78], vm: 2.4, rw: [.2, .65, .15, 0], rl: 4, mw: [.15, .55, .3, 0], ml: 5 }, { name: 'sv' });
  const GX = BX - 4.8, G = (m, y, h, c, o = {}) => say(m, [GX, y, bz + .5], RX, h, { up: RY, c, ...o });
  const wAS = G('*attention scores*', 2.85, 1.15, COL.white), lS = G('$QK^T$', 4.5, 1.1, COL.greyA), lS2 = G('$QK^T$ / √64', 4.5, 1.1, COL.greyA), wAW = G('*attention weights*', 2.85, 1.15, COL.green), wSM = G('softmax', 4.5, 1.1, COL.greyA), wMK = say('*the future is masked*', [BX - 1.75, 1.95, bz + .75], [1, -1, 0], .84, { up: [1, 1, 0], c: COL.redB });
  shape(['Q', 'B, T, hs'], ['K', 'B, T, hs'], ['QK^T', 'B, T, T']);
  set([sv, { a: 1, r: 0 }], [sc, { a: 1, r: 0 }]);
  play(4.2, off(w18a, .15), off(w18b, .15), off(w18c, .15), on(wAS, .55, .35), unfocus(Q), unfocus(K), [ac2, { hs: 0 }, { l: .2 }], [sv, { r: 1 }, { d: .1, l: .5, e: 'io' }], [sv, { m: 1 }, { d: .25, l: .7, e: 'io' }], [sc, { r: 1 }, { d: .33, l: .62, e: 'io' }], on(lS, .7), view([BX, -2.4, -3], 34, 20, 30, 19));
  set([sv, { a: 0 }], [ac2, { a: 0 }]);
  stop('scores');
  // scale by sqrt(head size)
  play(1.8, [sc, { u: 1, vm: 2.6 }], off(lS, .3), on(lS2, .25, .5), view([BX, -1.2, 0], 22, 13, 24, 17), [Q, { b: .5 }], [K, { b: .5 }]);
  stop('scale');
  // mask the future
  play(2, [sc, { u: 2 }], on(wMK, .3));
  stop('mask');
  // softmax: each row becomes weights that sum to one
  const w22 = say('each row adds up to 1', [BX + 5.4, -2.6, bz], RX, .8, { c: COL.green });
  set([sc, { uw: [0, 1, 0, 0], ul: 3 }]); shape(['weights', 'B, T, T']);
  play(3.4, off(wMK, .2), off(lS2, .2), off(wAS, .2), on(wSM, .15, .3), on(wAW, .4, .3), on(w22, .65), [sc, { u: 3, vm: .8, tint: COL.green }, { e: 'io' }], [sc, { E: [0, 0, 5.5] }, { d: .62, l: .38 }], view([BX + 1.5, -2, 1], 38, 20, 27, 17));
  stop('soft');
  // weights x values
  const w23 = say('weighted sum of the values', [BX + 7.8, 1.8 - P * 4 + 1.05, .4], RZ, 1.05, { c: [1, .85, .83] }), w24 = say('*one head’s output*', [BX + 7.8, 2.8, .3], RZ, 1.35, { up: RY, c: COL.redB });
  shape(['weights', 'B, T, T'], ['V', 'B, T, hs'], ['output', 'B, T, hs']);
  play(1.8, [Q, { a: 0 }, { l: .5 }], [K, { a: 0 }, { l: .5 }], off(w22, .3), off(wSM, .3), off(wAW, .3), [Vv, { ...box.F(BX), b: 1 }, { d: .25 }], on(lV3, .6), view([BX + 1.5, -3.2, -3], 40, 22, 32, 18));
  const OX = BX + 4.2 + 3.6;
  const vr = new Tensor([T, 1, HS], [(j, i, h) => D.v[j * C + h], (j, i, h) => D.v[j * C + h] * D.att[D.sI(0, 0, I, j)]], { O: [BX - 4.2, FY, 0], S: [.9, .9, .9], tint: COL.red, P: [OX, sy, 0], B0: [0, 0, 0], Sb: [.9, .9, .9], mw: [-1, 0, 0, 0], ml: 1.5 }, { name: 'vr' });
  const ho = new Tensor([T, B, HS, H], vec(D.heads), { O: [OX, 1.8, 0], A0: [0, -P, 0], A1: [0, -BP, 0], A2: [0, 0, -P], A3: [0, 0, -HG], tint: COL.redB, vm: 1.8, C: [9, 9, 99, 1], rw: [1, 0, 0, 0], rl: 5 }, { name: 'ho' });
  const o1 = l64((i, j, h) => D.heads[I * C + h], { O: [OX, sy, 0], tint: COL.redB, vm: 1.8, S: [1.01, 1.01, 1.01], rl: 3 }, 'o1');
  play(.6, focus(sc, [0, I, 0, 0], [7, I, 0, 0], .25));
  set([vr, { a: 1 }]);
  play(1.7, [vr, { O: [BX - 4.2, sy, 0] }]);
  play(1.3, [vr, { u: 1 }]);
  set([o1, { a: 1, r: 0 }]);
  play(1.8, [vr, { m: 1 }], [o1, { r: 1 }, { d: .5 }], on(w23, .4));
  set([vr, { a: 0 }]);
  stop('wsum');
  const vl = new Tensor([T, T, HS], [(j, i, h) => D.v[j * C + h], (j, i, h) => D.v[j * C + h] * D.att[D.sI(0, 0, i, j)]], { O: [BX - 4.2, FY, 0], A1: [0, 0, 0], S: [.8, .8, .8], tint: COL.red, P: [OX, 1.8, 0], B0: [0, 0, 0], B1: [0, -P, 0], Sb: [.8, .8, .8], mw: [-.4, .6, 0, 0], ml: 3 }, { name: 'vl' });
  set([vl, { a: 1 }], [ho, { a: 1, r: 0 }]);
  play(1.8, off(w23, .4), unfocus(sc), [vl, { O: [BX - 4.2, 1.8, 0], A1: [0, -P, 0] }]);
  play(1, [vl, { u: 1 }]);
  play(2.4, [vl, { m: 1 }, { e: 'io' }], [ho, { r: 1 }, { d: .3, l: .7, e: 'io' }], on(w24, .4), off(lV3, .1));
  set([vl, { a: 0 }], [o1, { a: 0 }]);
  stop('hout');

  // ---- six heads, side by side in depth; four batch rows, stacked down
  cap('Multi-head attention'); shape(['weights', 'B, nh, T, T'], ['V', 'B, nh, T, hs'], ['output', 'B, nh, T, hs']);
  const hN = Array.from({ length: 6 }, (_, g) => say(`head ${g + 1}`, [BX + 7.8, 4.3, -(64 * .13 + 9) * g - 4], RZ, 2.6, { up: RY, anchor: .5, c: HEADCOL[g].map(v => .4 + .6 * v) })), bR = many && brace('$B$ = 4', [BX - 43, -73.5, 39], [BX - 43, 3, 39], [-1, 0, 0], 3.4, 5), wOne = say('*one text, six heads*', [BX - 8, 8.6, -12], RZ, 3.4, { up: RY }), bRow = brace('$T$ = 8', [BX - 5.2, 1.8 - 7 * P - .5, bz + 3], [BX - 5.2, 2.3, bz + 3], [-1, 0, 0], .8, 1.7), cx2 = many ? said.map((w, b) => say(w, [BX - 11, -3.6 - BP * b, 9], [.7, 0, -.7], 2.7, { anchor: 1, c: BLU, min: 7 })) : [], wL3 = say('*every row is one text*, with its own six heads', [BX - 38, 12, 34], [.7, 0, -.7], 4.2, { c: COL.yellow });
  const zs = .13, gapH = 9, HG2 = 64 * zs + gapH, thin = { A2: [0, 0, -zs], A3: [0, 0, -HG2], S: [1, 1, dz(zs)] };
  const HC = [9, 1, 99, 6];
  play(4.4, [sc, { A3: [0, 0, -HG2], E: [0, 0, 3.2] }, { l: .55 }], [Vv, thin, { l: .55 }], [ho, thin, { l: .55 }], off(w24, .15), ...hN.map((q, g) => on(q, .5 + .06 * g, .15)), [cam, { p: [BX - 1, -3, -33], az: 56, el: 17, w: 106, h: 42 }, { l: .8 }], on(wOne, .6), on(bRow, .65),
    ...[[sc, [9, 9, 1, 6]], [Vv, HC], [ho, HC]].map(([o, c]) => [o, { C: c }, { d: .35, e: 'io' }]), [sc, { head: 1 }, { d: .35 }], [ho, { head: 1 }, { d: .35 }]);
  stop('heads');
  if (many) {
    play(3, view([BX - 29, -2.5 - 1.5 * BP, -11], 47, 13, 190, 116, { port: [56, 0] }), off(wOne, .2), off(bRow, .2), ...[[sc, [9, 9, 4, 6]], [Vv, [9, 4, 99, 6]], [ho, [9, 4, 99, 6]]].map(([o, c]) => [o, { C: c }, { l: .8 }]), ...hN.map(q => [q, { s: 4 }]), ...cx2.map((c, i) => on(c, .25 + .12 * i, .35)), on(bR, .4), on(wL3, .5)); stop('lanes');
    play(.6, ...[...cx2, bR, wL3].map(o => off(o, 1)));
  }
  // concatenate: the six slices of 64 close up into one vector of 384
  const w27 = say('*concatenate*', [BX - 5, 3.1, 0], RZ, 3, { up: RY, cols: HEADCOL, colAt: i => Math.floor(i * 6 / 11) }), l6 = brace('6 × 64 = 384', [BX + 5.2, -2.7, 0], [BX + 5.2, -2.7, -50], [0, -1, 0], 2.2, 2.3, { along: 1 });
  shape(['output', 'B, T, C']);
  play(2.4, off(wOne, .3), off(bRow, .3), ...hN.map(q => off(q, .3)), view([BX, 1, -25], 52, 24, 62, 26), [sc, { a: 0 }, { l: .5 }], [Vv, { a: 0 }, { l: .5 }], [ho, { ...pack(BX, 1.8, 0, { bp: BP, zp: zs, gap: gapH }) }, { d: .2 }]);
  play(1.6, [ho, { A3: [0, 0, -64 * zs] }], on(w27, .1), on(l6, .4));
  stop('cat');
  // output projection: every output channel reads every head
  const pick = (n, m) => Math.floor(D.rnd() * n) % m;
  const net = (nIn, nOut, dIn, dOut, w, sd, dense, near) => {     // sampled edges of fully connected layers, one per (t, b)
    const r = []; for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let e = 0; e < (b ? dense / 5 : dense); e++) {
      let i = pick(1e6, nIn), o = pick(1e6, nOut); if (near && !b && e < near) { i = e % 12; o = Math.floor(e / 12); }
      const v = Math.max(-1, Math.min(1, w[o * nIn + i] / sd / 2.2)); r.push([t, b, i % dIn, Math.floor(i / dIn), t, b, o % dOut, Math.floor(o / dOut), v, 0]);
    } return r;
  };
  const UP = 11, yb = 1.8;
  const pk2 = (y, o) => pack(BX, y, 0, o), lk = (y0, y1, o0, o1) => { const a = pk2(y0, o0), b = pk2(y1, o1); return { O: a.O, A0: a.A0, A1: a.A1, A2: a.A2, A3: a.A3, P: b.O, B0: b.A0, B1: b.A1, B2: b.A2, B3: b.A3 }; };
  const wide = { tp: 3, bp: 30, zp: zs };
  const lwo = new Links(net(C, C, HS, HS, D.wo, .055, 1500), { ...lk(yb + .5, yb + UP - .5, wide, wide), head: 1, w: 1, dr: 1, dl: 1.5, d: 0 });
  const dl = new Tensor([T, B, HS, H], vec(D.d1), { ...pk2(yb + UP, wide), tint: COL.blueB, vm: 2, rw: [0, 0, .5, .5], rl: 2 }, { name: 'dl' });
  const lWo = say('$W_O$', [BX + 11.6, yb + 3.7, -5], RZ, 6, { up: RY }), lWon = say('mixes the heads together', [BX - 11, yb + UP + 1.6, .5], RZ, 2, { c: COL.greyA });
  shape(['heads', 'B, T, C'], ['W_O', 'C, C'], ['result', 'B, T, C']);
  play(1.6, [ho, pk2(yb, wide)], off(l6, .3), off(w27, .3), view([BX, yb + 5.6, -25], 50, 15, 66, 28));
  set([lwo, { a: .32 }], [dl, { a: 1, r: 0 }]);
  play(2.8, [lwo, { d: 1 }, { l: .8, e: 'lin' }], [dl, { r: 1 }, { d: .5 }], on(lWo, .3, .3), on(lWon, .5));
  stop('wo');

  // ---- back to the stream: add
  const zt = .1;
  set([x, { ...pack(0, 1.8, 0, { zp: zt }), b: 1, u: 1, ul: 1, uw: [0, 0, .5, .5] }], [st, stL(zt)]);
  play(.01, [st, { a: .45 }]);
  const plus2 = L('+', [9.4, 0, 1.5], { s: .11 });
  const w29 = say('attention output', [12, 3.1, .4], RZ, 1.25, { up: RY, c: COL.blueB }), w29b = say('$x$ + attention( norm( $x$ ) )', [-4.8, 3.1, .4], RZ, 1.45, { up: RY });
  cap('Residual connection'); shape(['x', 'B, T, C'], ['attention', 'B, T, C']);
  play(1, [lwo, { a: 0 }], [ho, { a: 0 }], off(lWo, .6), off(lWon, .6));
  play(2.4, [dl, pack(16, 1.8, 0, { zp: zt })], view([8, .6, -9], 26, 14, 36, 18), [plus2, { a: 1 }, { d: .7 }], on(w29, .5));
  wait(.3);
  const merge = (d, u, w, f) => {
    set([x, { ws: 0, wp: -.1, ww: .15, wc: [.5, .8, 1], wd: [0, 0, .5, .5] }]);
    play(1.4, [d, { O: [d.g('O', film.now)[0] - 16, d.g('O', film.now)[1], 0], S: [.9, .9, zt * .9] }, { e: 'in' }], [w, { p: [-4, w.g('p', film.now)[1], .4] }, { e: 'in' }], off(w, .25, .7), [plus2, { a: 0 }, { l: .4 }], view([2, d.g('O', film.now)[1] - 1.8, -9], 28, 14, 30, 15));
    set([d, { a: 0 }], [x, { ws: .9 }]);
    play(1.2, [x, { u }], [x, { wp: 1.4 }, { e: 'out' }], on(f, .2));
    set([x, { ws: 0 }]);
  };
  merge(dl, 2, w29, w29b); shape(['x', 'B, T, C']);
  stop('res1');

  // ===================================================== 6. block 1, feed-forward
  const HT = 20, y2 = 1.8 + HT, MZ = { tp: 3.6, bp: 34, zp: P };
  const hiz = zp => zp / 4 > .2 ? P : zp / 2;                                   // hidden pitch
  const hd = new Tensor([T, B, C, 4], [D.hid, D.act].map(a => (t, b, n, g) => a[(b * T + t) * D.FF + n + C * g]), { vm: 2.2, tint: COL.gold, rw: [0, 0, .9, .1], rl: 3, ul: 1, uw: [0, 0, .5, 0], ur: .5 }, { name: 'hd' });
  const dm = new Tensor([T, B, HS, H], vec(D.d2), { tint: COL.blueB, vm: 2, rw: [0, 0, .5, .5], rl: 3 }, { name: 'dm' });
  const mp = (y, o, z = 0) => pack(MX, y, z, o), hp = (y, o, zp, z) => ({ ...mp(y, { ...o, zp }, z), A3: [0, 0, -C * zp] });
  const lay2 = (a, b) => ({ O: a.O, A0: a.A0, A1: a.A1, A2: a.A2, A3: a.A3, P: b.O, B0: b.A0, B1: b.A1, B2: b.A2, B3: b.A3 });
  const GU = 9;
  const shift = (l, dy) => ({ ...l, O: [l.O[0], l.O[1] + dy, l.O[2]] });
  const near = { i: mp(y2, MZ), h: hp(y2 + GU, MZ, P, 0), o: mp(y2 + 2 * GU, MZ) };
  const sq = { ...MZ, zp: zt }, far = { i: mp(y2, sq), h: hp(y2 + GU, sq, zt / 2, 19.2), o: mp(y2 + 2 * GU, sq) };
  const l1 = new Links(net(C, D.FF, HS, C, D.w1, .055, 1900, 168), { ...lay2(shift(near.i, .5), shift(near.h, -.5)), w: 1.5, dl: 1, dr: 1, d: 0 });
  const w2t = net(D.FF, C, C, HS, D.w2, .035, 1900, 168);
  const l2 = new Links(w2t, { ...lay2(shift(near.h, .5), shift(near.o, -.5)), w: 1.5, dl: 1, dr: 1, d: 0 });
  // ride up the stream, branch, normalise
  const e0 = MX - 13.4, w30 = say('*layer norm*, again', [e0, y2 + 1.2, .4], RZ, 1.5, { up: RY }), w31 = say('hidden layer: 4 × wider', [e0, y2 + GU + 1.1, .4], RZ, 1.5, { up: RY, c: COL.gold }), w32 = say('ReLU: negatives become 0', [e0, y2 + GU + 1.1, .4], RZ, 1.25, { up: RY, c: COL.gold });
  const b33 = [[y2, 38.4, 0, '384'], [y2 + GU, 38.4 * 2, 19.2, '1536'], [y2 + 2 * GU, 38.4, 0, '384']].map(([y, d, z, t], i) => brace(t, i ? [MX - 13.6, y + .9, z] : [MX + 13.6, y - .9, z], i ? [MX - 13.6, y + .9, z - d] : [MX + 13.6, y - .9, z - d], [0, i ? 1 : -1, 0], 1.5, 2.3, { c: i === 1 ? COL.gold : COL.white }));
  play(1.8, off(w29b, .4), [x, { O: pack(0, y2, 0).O }], view([4, y2 - 1.8, -10], 30, 12, 40, 22));
  set([xc, { ...pack(0, y2, 0, { zp: zt }), u: 3, a: 1, D: [0, 0, 0] }], [x, { b: .6 }]);
  play(2.4, [xc, near.i], view([MX + 4, y2 + 3, -6], 46, 15, 36, 20));
  set([xc, { ws: .8, wp: -.1, ww: .03, wd: [0, 0, 1, 0], wc: [.7, .8, 1], ul: 4 }]);
  cap('Layer normalization');
  play(2, on(w30), [xc, { u: 4 }, { e: 'io' }], [xc, { wp: 1.2 }, { e: 'io' }]);
  set([xc, { ws: 0, wp: -1 }]);
  stop('ln2');
  cap('Feed forward'); shape(['x', 'B, T, C'], ['W_1', '4C, C'], ['hidden', 'B, T, 4C']);
  set([hd, { ...near.h, a: 1, r: 0 }], [l1, { a: .5 }], [st, { a: .16 }]);
  play(3, [l1, { d: 1 }, { l: .8, e: 'lin' }], [hd, { r: 1 }, { d: .45 }], off(w30, .2), on(w31, .55), view([MX + 6, y2 + 5.2, -5], 52, 12, 30, 18, { port: [6, 0] }));
  stop('hid');
  // ReLU: negatives switch off
  shape(['hidden', 'B, T, 4C']);
  play(1.8, off(w31, .3), on(w32, .3), [hd, { u: 1 }], view([MX + 8, y2 + 7.5, -4], 52, 14, 20, 11, { port: [17, 0] }));
  stop('relu');
  shape(['hidden', 'B, T, 4C'], ['W_2', 'C, 4C'], ['result', 'B, T, C']);
  set([dm, { ...near.o, a: 1, r: 0 }], [l2, { a: .5 }]);
  play(2.8, [xc, far.i], [hd, far.h], [dm, far.o], [l1, lay2(shift(far.i, .5), shift(far.h, -.5))], [l1, { a: .16, w: 1 }], [l2, lay2(shift(far.h, .5), shift(far.o, -.5))], [l2, { a: .16, w: 1 }], view([MX, y2 + GU + .6, -17], 54, 12, 98, 37), off(w32, .2), on(b33[0], .5, .35), on(b33[1], .65));
  play(2.4, [l2, { d: 1 }, { l: .8, e: 'lin' }], [dm, { r: 1 }, { d: .45 }], on(b33[2], .6));
  stop('ffo');
  const w34 = say('feed-forward output', [12, y2 + 1.3, .4], RZ, 1.25, { up: RY, c: COL.blueB }), w34b = say('$x$ + feed-forward( norm( $x$ ) )', [-4.8, y2 + 1.3, .4], RZ, 1.35, { up: RY });
  cap('Residual connection'); shape(['x', 'B, T, C'], ['feed-forward', 'B, T, C']);
  play(1, ...[xc, hd, l1, l2, ...b33].map(o => [o, { a: 0 }]));
  set([plus2, { p: [9.4, HT, 1.5] }], [x, { b: 1 }], [st, { a: .45 }]);
  play(2.2, [dm, pack(16, y2, 0, { zp: zt })], view([8, HT + .6, -9], 26, 14, 36, 18), [plus2, { a: 1 }, { d: .7 }], on(w34, .5));
  merge(dm, 3, w34, w34b); shape(['x', 'B, T, C']);
  stop('res2');

  // ===================================================== 7. blocks 2-6: ride the stream
  const NS = 12, TX2 = 19;
  const tp = new Tensor([T, T, H, D.L], (() => { const m = {}; for (let l = 0; l < 6; l++) for (let h = 0; h < 6; h++) for (let i = 0; i < 8; i++) { const e = Array.from({ length: i + 1 }, () => Math.exp(1.4 * D.gauss())), z = e.reduce((a, b) => a + b); e.forEach((v, j) => { m[[j, i, h, l]] = l ? v / z : D.att[D.sI(0, h, i, j)]; }); } return (j, i, h, l) => m[[j, i, h, l]] ?? 0; })(),
    { O: [TX2 - 4.2, 4.2, -1], A2: [0, 0, -6.4], A3: [0, 2 * HT, 0], S: [1, 1, .6], E: [0, 0, 2], vm: .8, head: 1, hx: 2, wd: [0, 0, 0, 1], ww: .07, wc: [.5, .7, .9] }, { name: 'tp' });
  const tn = new Tensor([T, 3, 48, D.L], () => 1.6 * D.gauss(), { O: [TX2 - 4.2, HT - 6, 0], A1: [0, 6, 0], A2: [0, 0, -.8], A3: [0, 2 * HT, 0], S: [.9, .5, .76], tint: COL.gold, wd: [0, 0, 0, 1], ww: .07, wc: [.6, .5, .3] }, { name: 'tn' });
  const tl = []; for (let l = 0; l < 6; l++) for (let t = 0; t < T; t++) for (let e = 0; e < 130; e++) { const k = e & 1; tl.push([t, k, pick(1e6, 48), l, t, k + 1, pick(1e6, 48), l, D.rnd() * 2 - 1, (2 * l + 1 + .32 + k * .18) / 12]); }
  const tm = new Links(tl, { O: [TX2 - 4.2, HT - 6, 0], P: [TX2 - 4.2, HT - 6, 0], A1: [0, 6, 0], B1: [0, 6, 0], A2: [0, 0, -.8], B2: [0, 0, -.8], A3: [0, 2 * HT, 0], B3: [0, 2 * HT, 0], w: 1, qn: 12, qw: .25, qc: [1, .85, .6] });
  const mkb = o => { const r = []; for (let s = 0; s < NS; s++) for (let t = 0; t < T; t++) for (let c = 0; c < 14; c++) r.push([t, 0, c, s, t, 0, c, s, .45, (s + o) / 12]); return r; };
  const bz2 = { A2: [0, 0, -2.8], B2: [0, 0, -2.8], A3: [0, HT, 0], B3: [0, HT, 0], pal: 1, tint: [.5, .7, .95], w: 1, qn: 12, qw: .2, qc: [.7, .9, 1] };
  const bi = new Links(mkb(-.05), { O: [-4.2, -8, 0], P: [TX2 - 4.2, -6, 0], Ta: [0, 6, 0], Tb: [0, -7, 0], ...bz2 }, { seg: 18 });
  const bo = new Links(mkb(.6), { O: [TX2 - 4.2, 6, 0], P: [-4.2, 9, 0], Ta: [0, 6, 0], Tb: [0, -5, 0], ...bz2 }, { seg: 18 });
  const tl2 = new Tensor([T, 24, NS], () => 1.2 * D.gauss(), { O: [TX2 - 4.2, -6.9, 0], A1: [0, 0, -1.6], A2: [0, HT, 0], S: [1, .5, 1.5], tint: COL.greyA, vm: 2, wd: [0, 0, 1, 0], ww: .07, wc: [.6, .7, .9] }, { name: 'tl' });
  // a name on every part
  const names = [], nm = (txt, p, q, side, color, grp, s = .021, lean = .5, drop = 0) => { const l = new Label(`"${txt}"`, { p, s, c: color }, side ? { anchor: side > 0 ? [0, .5] : [1, .5], ranchor: side > 0 ? [lean, 1] : [lean, drop], min: 11, cap: 5.2 * s / .021 } : { min: 11, cap: 5.2 * s / .021 }); names.push({ l, q, color, grp }); return l; };
  const FX = 30.5, FZ = -40;
  for (let l = 0; l < 6; l++) {
    const g = l ? 'more' : 'one';
    names.push({ l: brace(`Block ${l + 1}`, [-12.4, 40 * l - 8.6, 4], [-12.4, 40 * l + 28.6, 4], [-1, 0, 0], 3.6, 5.4, { min: 12 }), q: 2 * l + 1.75, color: COL.white, grp: 'block' });
    nm('layer norm', [FX + 5, 40 * l - 6.9, FZ], 2 * l - .35, 1, COL.greyB, 'fine'); nm('layer norm', [FX + 5, 40 * l + 13.1, FZ], 2 * l + .65, 1, COL.greyB, 'fine');
    nm('self-attention', [FX, 40 * l + 1, FZ], 2 * l, 1, COL.green, g, .021, .72); nm('feed forward', [FX, 40 * l + 21, FZ], 2 * l + 1, 1, COL.gold, g, .021, .28);
  }
  // foot: tokens and the two tables. head: norm, linear, logits, softmax, probabilities
  const thinA = { A2: [0, 0, -zt], A3: [0, 0, -64 * zt] }, AY = -60, LY = NS * HT + 1.8, HY1 = 268, HY2 = 292;
  const aw = new Tensor([1, 30, HS, H], [(i, r, h, g) => D.wte[r % D.R * C + h + HS * g], (i, r, h, g) => D.wte[r % D.R * C + h + HS * g] - .5 * Math.sin(r * 7 + h * 3 + g)], { O: [-17, -28, 0], A1: [0, -.8, 0], ...thinA, S: [2, .66, dz(zt)], pal: 0, vm: 2.4, wd: [0, 0, 0, 0], ww: .3 }, { name: 'aw' });
  const ap = new Tensor([1, 30, HS, H], [(i, r, h, g) => D.wpe[r * C + h + HS * g], (i, r, h, g) => D.wpe[r * C + h + HS * g] - .4 * Math.sin(r * 5 + h * 2 + g)], { O: [17, -28, 0], A1: [0, -.8, 0], ...thinA, S: [2, .66, dz(zt)], pal: 0, vm: 1.4, wd: [0, 0, 0, 0], ww: .3 }, { name: 'ap' });
  const ax = new Tensor([T, B, HS, H], vec(D.xf), { O: [-4.2, LY, 0], ...thinA, S: [1, 1, dz(zt)], wd: [0, 0, 0, 0], ww: .3 }, { name: 'ax' });
  const hl = new Tensor([T, B, 64], () => .8 * D.gauss(), { O: [-4.2, HY1, 0], A2: [0, 0, -.62], S: [1, 1, .55], pal: 0, vm: 1.4, wd: [0, 0, 0, 0], ww: .3 }, { name: 'hl' });
  const hpb = new Tensor([T, B, 64], () => D.rnd() ** 9, { O: [-4.2, HY2, 0], A2: [0, 0, -.62], S: [1, 1, .55], tint: COL.blue, vm: .7, wd: [0, 0, 0, 0], ww: .3 }, { name: 'hpb' });
  const ax2 = { pal: 1, tint: [.5, .7, .95], w: 1, qn: 12, qw: .22, qc: [.7, .9, 1], q: -5, qs: 1.4 }, il = [], jl = [], ul = [], vl2 = [], wl2 = [];
  for (let t = 0; t < T; t++) for (let e = 0; e < 26; e++) { const k = e & 1; il.push([t, 0, 0, 0, k, 0, pick(1e6, 38), 0, .4, -3 / 12]); }
  for (let t = 0; t < T; t++) for (let e = 0; e < 40; e++) { const k = e & 1, c = pick(1e6, 38); jl.push([k, 0, c, 0, t, 0, c, 0, .45, -1.7 / 12]); }
  for (let t = 0; t < T; t++) for (let e = 0; e < 170; e++) ul.push([t, 0, pick(1e6, 38), 0, t, 0, pick(1e6, 58), 0, D.rnd() * 2 - 1, 12.1 / 12]);
  for (let t = 0; t < T; t++) for (let e = 0; e < 22; e++) { const c = pick(1e6, 58); vl2.push([t, 0, c, 0, t, 0, c, 0, .4, 13.3 / 12]); }
  for (let t = 0; t < T; t++) for (let e = 0; e < 16; e++) wl2.push([t, 0, pick(1e6, 58), 0, 0, 0, 0, 0, .35, 14.5 / 12]);
  const u1 = { A2: [0, 0, -1], B2: [0, 0, -1] }, uh = { ...u1, B2: [0, 0, -.62] }, uv = { A2: [0, 0, -.62], B2: [0, 0, -.62] }, bigL = [0, 319, -18];
  const ai = new Links(il, { O: [-4.2, AY + 3, 0], P: [-17, -52.4, 0], B0: [34, 0, 0], Ta: [0, 3, 0], Tb: [0, -4, 0], ...u1, ...ax2 }, { seg: 14 });
  const aj = new Links(jl, { O: [-17, -27, 0], A0: [34, 0, 0], P: [-4.2, -16, 0], B0: [P, 0, 0], Ta: [0, 6, 0], Tb: [0, -6, 0], ...u1, ...ax2 }, { seg: 14 });
  const hu = new Links(ul, { O: [-4.2, LY + .6, 0], P: [-4.2, HY1 - 4.4, 0], ...uh, ...ax2, pal: 0 });
  const hv = new Links(vl2, { O: [-4.2, HY1 + .6, 0], P: [-4.2, HY2 - 4.4, 0], ...uv, ...ax2 });
  const hw = new Links(wl2, { O: [-4.2, HY2 + .6, 0], P: [bigL[0], bigL[1] - 9, bigL[2]], ...uv, ...ax2, tint: COL.yellowD });
  nm('tokens', [-7, AY, 4], -2.9, -1, COL.white, 'foot'); nm('token embedding table', [-19.5, -40, 4], -2, -1, COL.white, 'foot'); nm('position embedding table', [19.5, -40, FZ], -2, 1, COL.white, 'foot');
  nm('final layer norm', [-12.5, LY + 3, 4], 12.6, -1, COL.white, 'arch'); nm('linear', [13, 253, FZ], 12.7, 1, COL.white, 'arch'); nm('logits', [-12.5, HY1 + 1.2, 4], 13.3, -1, COL.white, 'arch').opt.stag = .62; nm('softmax', [13, 278, FZ], 13.9, 1, COL.white, 'arch'); nm('probabilities', [-12.5, HY2 - 1.8, 4], 14.5, -1, COL.white, 'arch');
  const lRS = say('*residual stream*', [0, 100, 0], RY, 5, { c: SB, anchor: .5, min: 10 }); names.push({ l: lRS, q: 99, color: SB, grp: 'stream' }); set([lRS, { a: 0, w: 1 }]);
  const lossN = nm('loss', [-14.5, bigL[1], -10], 99, -1, COL.yellow, 'loss', .028);
  const lab = (gs, a, x) => names.filter(n => gs.includes(n.grp)).map(n => [n.l, { a }, x || {}]);

  const tower = [tp, tn, tm, bi, bo, tl2], TA = [1, 1, .3, .45, .45, .9], show = (o, f = 1, x = {}) => tower.map((q, i) => [q, { a: o ? TA[i] * f : 0 }, x]);
  const ends = [aw, ap, ax, hl, hpb, ai, aj, hu, hv], EA = [1, 1, 1, 1, 1, .4, .45, .3, .4], showEnds = (o, x = {}) => ends.map((q, i) => [q, { a: o ? EA[i] : 0 }, x]);
  const flow = [bi, bo, tm, ai, aj, hu, hv, hw];
  set([bi, { q: 1.2, qs: 1.1 }], [bo, { q: 1.2, qs: 1.1 }], [tm, { q: 1.2, qs: .8 }], [tp, { ws: .7, wp: -.2 }], [tn, { ws: .5, wp: -.2 }]);
  set([st, { O: [-4.2, -17, 0], P: [-4.2, LY - 4, 0], fk: 8 }]);
  cap('Stacked transformer blocks');
  const wRd = say('the same again, five more times', [-7.6, 2 * HT + 2, 1], RY, 2.5, { c: SB, anchor: .5, F: [0, -30, 0] });
  set([wRd, { lg: 1.2 }]);
  play(2.6, view([12, 2 * HT, -16], 34, 6, 80, 54, { port: [28, 0] }), ...show(1, 1, { d: .4 }), ...lab(['one', 'more', 'fine'], .9, { d: .5 }), off(w34b, .3), on(wRd, .3));
  const yTop = NS * HT + 1.8, ride = (o, q0, q1, dur, e = 'io', yo = 1.8) => { // packet, pulses and values share one clock
    const w = q => (q / 2 - .25) / 5, wn = q => (q / 2 - .75) / 5;
    set([bi, { q: q0 }], [bo, { q: q0 }], [tm, { q: q0 }], [tp, { wp: w(q0) }], [tn, { wp: wn(q0) }]);
    return [[bi, { q: q1 }, { e }], [bo, { q: q1 }, { e }], [tm, { q: q1 }, { e }], [tp, { wp: w(q1) }, { e }], [tn, { wp: wn(q1) }, { e }], ...(o ? [[o, { O: [o.g('O', film.now)[0], yo + HT * q1, 0] }, { e }]] : [])];
  };
  play(11, ...ride(x, 1, 12, 11), [x, { u: 13 }, { e: 'io' }], [wRd, { p: [-7.6, yTop - 20, 1] }, { e: 'io' }], [cam, { p: [12, yTop - 22, -16] }, { e: 'io' }]);
  stop('stack');
  // the whole model in one picture
  const WHOLE = (x = {}) => view([6, 131, -18], 46, 6, 120, 432, { fn: 1.7, ff: 9, roll: 1, port: [0, 120], ...x });
  cap('GPT, a decoder-only transformer'); shape(['ids', 'B, T'], ['x', 'B, T, C'], ['logits', 'B, T, vocab_size']);
  set([tk, { O: [-4.2, AY, 1.5], roll: 0, head: .85, a: 0, dim: 1, hs: 0 }]);
  play(3.4, WHOLE(), off(wRd, .2), [st, { a: .3 }], ...showEnds(1, { d: .3 }), [tk, { a: 1 }, { d: .3 }], ...lab(['fine', 'more'], 0, { l: .3 }), ...lab(['one'], 0, { l: .3 }));
  play(1.6, ...lab(['foot'], .95, { l: .4 }), ...lab(['stream'], .95, { d: .3, l: .4 }), ...lab(['one'], .95, { d: .45, l: .4 }), ...lab(['arch'], .95, { d: .6 }));
  play(2.6, ...names.filter(n => n.grp === 'block').map((n, i) => on(n.l, i * .14, .28)));       // count the blocks off, one brace at a time
  stop('whole');

  // ===================================================== 8. final norm, unembedding, loss
  const LG = LY + 10, vp = .62, LZ = 5;
  const xl = new Tensor([T, B, HS, H], [D.xs[13], D.xf].map(vec), { ...pack(0, LY, 0, { zp: zt }) }, { name: 'xl' });
  const lg = new Tensor([T, B, D.VW], (t, b, v) => D.logits[(b * T + t) * D.VW + v], { ...pack(0, LG, 0, { zp: vp }), S: [1, 1, .5], pal: 0, vm: 1.3, rw: [0, 0, 1, 0], rl: 4, wd: [0, 0, 1, 0] }, { name: 'lg' });
  const un = []; for (let t = 0; t < T; t++) for (let e = 0; e < 1100; e++) un.push([t, 0, pick(1e6, C), 0, t, 3, Math.floor(D.rnd() ** 1.3 * D.VW), 0, D.rnd() * 2 - 1, 0]);
  const lu = new Links(un, { O: [-4.2, LY + .5, 0], P: [-4.2, LG - .5, 0], A2: [0, 0, -zt], B2: [0, 0, -vp], w: 1, dl: 1, dr: 1, d: 0 });
  const wFN = say('*final layer norm*', [-4.9, LY + 1.3, .4], RZ, 2.1, { up: RY }), wLG = say('*logits*:  one score for each of the 50257 tokens', [-4.9, LG + 1.3, -5], RZ, 2.3, { up: RY });
  cap('Layer normalization'); shape(['x', 'B, T, C']);
  set([xl, { a: 1 }], [x, { a: 0 }], [ax, { a: 0 }]);
  play(2.6, view([1, LY + 3.4, -17], 48, 14, 56, 27, { fn: 1.35, roll: 0, port: [0, 0] }), ...show(0, 1, { l: .5 }), ...showEnds(0, { l: .4 }).filter(q => q[0] !== ax), [tk, { a: 0 }, { l: .4 }], ...lab(['block', 'one', 'arch', 'foot', 'stream'], 0, { l: .3 }), [st, { a: .2 }]);
  play(1.4, [xl, { u: 1 }], on(wFN, 0, .7));
  stop('fln');
  cap('Unembedding'); shape(['x', 'B, T, C'], ['W_U', 'vocab_size, C'], ['logits', 'B, T, vocab_size']);
  set([lg, { a: 1, r: 0 }], [lu, { a: .2 }]);
  play(2.8, [lu, { d: 1 }, { l: .8, e: 'lin' }], [lg, { r: 1 }, { d: .4 }], off(wFN, .2), on(wLG, .45));
  stop('logits');
  // the right answers sit in front; each one picks out a single logit
  const w39 = say('the true next token', [-5.1, LG + 2.6, LZ], RX, .6, { anchor: 1 }), w39b = say('its logit', [-5.1, LG + 1.55, LZ], RX, .6, { anchor: 1, c: COL.yellow });
  cap('Training target'); shape(['logits', 'B, T, vocab_size'], ['targets', 'B, T']);
  const ty = new Tensor([T, B], (t, b) => D.TOK[b][t + 1][0], { ...pack(0, LG + 2.6, LZ, { bp: 2.6 }), S: [1, 1, .5], tint: COL.white, vm: 1, rl: 3, rw: [.7, .3, 0, 0], head: .85, hx: 1 }, { mode: 2, off: (t, b) => [0, 0, 0, b * 12 + t + 1], name: 'ty' });
  const at = (t, b) => D.TARGET_AT[b * T + t];
  const tg = new Tensor([T, B], [(t, b) => D.logits[(b * T + t) * D.VW + at(t, b)], (t, b) => D.ptarget[b * T + t], (t, b) => D.loss[b * T + t]], { ...pack(0, LG, 1.5), S: [1.03, 1.03, .7], pal: 1, tint: COL.yellow, vm: 1.4, k: 1, P: [-4.2, LG + 1.55, LZ], B1: [0, -2.6, 0], Sb: [1, 1, .5], ml: 1.2, mw: [.6, .4, 0, 0], ul: 1.5, uw: [.6, .4, 0, 0] }, { name: 'tg', off: (t, b) => [0, 0, -1.5 - vp * at(t, b), 0] });
  play(1.4, [lu, { a: 0 }, { l: .6 }], [xl, { a: 0 }, { l: .6 }], [st, { a: 0 }, { l: .6 }], off(wLG, .3), view([1.5, LG + (many ? -1.4 : 1), -1], 34, 16, many ? 32 : 26, many ? 18 : 13));
  set([ty, { a: 1, r: 0 }], [tg, { a: 0 }]);
  play(1.4, [ty, { r: 1 }], [ty, { F: [0, 0, 0] }], on(w39, .5));
  play(.8, [tg, { a: 1, hs: .7 }], [lg, { b: .35 }]);
  play(2, [tg, { m: 1 }], on(w39b, .5), view([many ? -1.6 : -.6, LG + (many ? -1.6 : 1.4), 2], 26, 12, many ? 27 : 21, many ? 16.5 : 9));
  set([tg, { O: [-4.2, LG + 1.55, LZ], A1: [0, -2.6, 0], S: [1, 1, .5], m: 0, k: 0 }]);
  stop('target');
  // -ln p for each position, then the mean
  const lp1 = say('$p$ = probability given to the right token', [0, LG + 3.75, LZ], RX, .66, { anchor: .5, c: COL.yellow }), lp2 = say('loss = − ln $p$', [0, LG + 3.75, LZ], RX, .85, { anchor: .5, c: COL.yellow });
  cap('Cross-entropy loss'); shape(['targets', 'B, T'], ['loss', 'one number']);
  play(1.6, view([0, LG + (many ? -1 : 1.7), LZ], 12, 6, many ? 18 : 15, many ? 13.5 : 8), [tg, { u: 1 }, { d: .3 }], on(lp1, .3), off(w39, .3), off(w39b, .3), [lg, { b: .15 }]);
  wait(.7);
  play(1.6, [tg, { u: 2, vm: 11 }], off(lp1, .3), on(lp2, .3));
  wait(.4);
  const LC = [0, LG + (many ? -1.8 : 1.2), LZ + 2];
  const glow = new Label('', { p: [0, LC[1], 3.5], s: 9 }, { glow: true, color: COL.yellowD });
  const ls = new Tensor([1], [() => D.meanLoss, () => 1.62], { O: LC, S: [2.4, 2.4, 2.4], tint: COL.yellow, vm: 1 }, { name: 'ls', mode: 3, upright: true });
  const lls = say('*average loss*', [0, LC[1] + 1.95, 6], RX, .9, { anchor: .5, c: COL.yellow });
  set([tg, { P: LC, B0: [0, 0, 0], B1: [0, 0, 0], Sb: [.9, .9, .9], mh: 0, ml: 2 }], [ls, { r: 0, a: 1 }]);
  play(2, [ty, { a: 0 }, { l: .4 }], [tg, { m: 1 }, { e: 'io' }], off(lp2, .3), [ls, { r: 1 }, { d: .55 }], [glow, { a: .5 }, { d: .7 }], on(lls, .55));
  set([tg, { a: 0 }]);
  stop('loss');

  // ===================================================== 9. backpropagation, on the whole architecture
  const gT = say('*← gradient*', [-7.6, 330, 2], RY, 4.2, { c: [1, .74, .32] }), gX = q => [-7.6, HT * q + 3, 2];
  cap('Backpropagation'); shape(['loss', 'one number'], ['∂L/∂w', 'same shape as w']);
  set([lg, { a: 0 }]);
  const q0 = 16.4, wT = q => ((12 - q) / 2 - .25) / 5 - .05, wLq = q => (12.6 - q) / 12 - .02;
  const plane = [[hpb, 14.5], [hl, 13.6], [ax, 12.7], [aw, -1.9], [ap, -1.9]], wP = (q, at) => (at - q) * .6;
  const front = q => [...flow.map(o => [o, { q }]), [tp, { wp: wT(q) - .1 }], [tn, { wp: wT(q) }], [tl2, { wp: wLq(q) - .05 }], ...plane.map(([o, at]) => [o, { wp: wP(q, at) }]), [st, { q: (20 * q + 17) / (LY + 13) }]];
  const arm = () => {                                                 // gradients on: everything the front has passed stays lit
    for (const o of flow) set([o, { qd: -1, qn: 12, qc: GRAD, qs: 1.6, ql: .75, qw: .3 }]);
    set([st, { qd: -1, qc: GRAD, qs: 1.2, ql: .95, qw: .03, fl: 1.2, fs: .8 }], [tp, { wc: GRAD, wd: [0, 0, 0, -1], wl: .55, ws: .8, ww: .05 }], [tn, { wc: GRAD, wd: [0, 0, 0, -1], wl: .6, ws: .8, ww: .05 }], [tl2, { wc: GRAD, wd: [0, 0, -1, 0], wl: .5, ws: .6, ww: .04 }]);
    for (const [o] of plane) set([o, { wc: GRAD, wl: .75, ws: 0 }]);
    set(...front(q0));
  };
  arm();
  const inv = v => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; m * m * (3 - 2 * m) < v ? a = m : b = m; } return a; };
  let qNow = q0;
  const back = (q, dur, ...extra) => {                                // move the gradient front from qNow down to q; names light up as it passes
    const lit = names.filter(n => n.q <= qNow && n.q > q).map(n => { const d = inv((qNow - n.q) / (qNow - q)); return [n.l, { c: GRAD.map(v => Math.min(1, v * 1.15)) }, { d: Math.min(d, .9), l: Math.min(.12, 1 - Math.min(d, .9)) }]; });
    play(dur, ...front(q).map(([o, p]) => [o, p, { e: 'io' }]), [gT, { p: gX(q) }, { e: 'io' }], ...lit, ...extra); qNow = q;
  };
  const near2 = (y, x = {}) => view([5, y, -16], 40, 10, 90, 140, { fn: 1.7, ff: 7, roll: 1, port: [46, 0], ...x });
  set([tk, { O: [-4.2, AY, 1.5], roll: 0, head: .85 }]);
  play(3.6, WHOLE(), [ls, { O: bigL, S: [20, 20, 20], ry: 26 }], [glow, { p: bigL, s: 74 }], [lls, { a: 0 }, { l: .15 }], ...show(1, 1, { d: .25, l: .5 }), ...showEnds(1, { d: .25, l: .5 }), [hw, { a: .45 }, { d: .5 }], [st, { a: .3 }, { d: .25, l: .5 }], [tk, { a: 1 }, { d: .4 }], ...lab(['block', 'one', 'arch', 'foot', 'stream', 'loss'], .95, { d: .65 }));
  stop('bwhole');
  // zoom to the loss, then follow the gradient
  play(2.4, near2(300), ...lab(['more', 'fine'], .9, { d: .5 }), ...lab(['foot'], 0, { l: .3 }));
  play(.5, [ls, { S: [24, 24, 24] }, { e: 'out' }], [glow, { a: .95 }, { e: 'out' }]);
  play(.6, [ls, { S: [20, 20, 20] }], [glow, { a: .4 }]);
  set([gT, { p: gX(q0 - .6) }]); play(.7, on(gT));
  back(12.35, 4.2, [cam, { p: [5, 248, -16] }, { e: 'io' }]);
  stop('b1');
  set([x, { O: [-4.2, LY, 0], a: 0, u: 13, b: 1, wc: GRAD, wd: [0, 0, 0, 0], wl: .75, ws: 0, wp: 2 }]);
  const down = q => [[x, { O: [-4.2, 1.8 + HT * q, 0] }, { e: 'io' }], [cam, { p: [5, HT * q + 4, -16] }, { e: 'io' }]];
  play(.4, [x, { a: 1 }]);
  back(10.8, 3, ...down(10.8));
  stop('b2');
  back(9.7, 2.6, ...down(9.7));
  stop('b3');
  back(1.75, 8, ...down(1.75));
  stop('b4');
  back(-.7, 4, ...down(-.7));
  stop('b5');
  back(-3.6, 3.4, off(gT, .25, .45), ...lab(['foot'], .95, { d: .35, l: .3 }), [x, { a: 0 }, { l: .3 }], [cam, { p: [2, -34, -16], port: [64, 0] }, { e: 'io' }]);
  stop('b6');
  // every weight gets its nudge
  const under = (m, h, c) => say(m, [64, 128, -30], RY, h, { c, anchor: .5 }), w48 = under('every weight now knows its gradient  $∂L$ / $∂w$', 9, [1, .74, .32]), w49 = under('so every weight takes a small step:  $w$ ← $w$ − $η$ $∂L$ / $∂w$', 9, COL.white);
  play(3.6, on(w48, .5), WHOLE(), ...lab(['more', 'fine'], 0, { l: .4 }), [glow, { a: .5 }]);
  stop('gall');
  cap('Gradient descent'); shape(['w', 'any shape'], ['∂L/∂w', 'same shape as w']);
  play(2.8, off(w48, .2), on(w49, .2, .6), [aw, { u: 1 }], [ap, { u: 1 }], ...[tp, tn, tl2, ...plane.map(q => q[0])].map(o => [o, { wl: 0, ws: 0 }]), ...flow.map(o => [o, { ql: 0, qs: 0 }]), [st, { ql: 0, qs: 0 }], ...names.map(n => [n.l, { c: n.color }]));
  stop('step');

  // ===================================================== 10. repeat: the loss falls
  const NQ = 16.6, FQ = -4.4, N = 6;
  set([st, { q: -9, tint: [.42, .62, .85], qd: 1, fl: 1.5, fs: .9 }]);
  for (const o of flow) set([o, { qd: 1, q: FQ, qc: [.7, .9, 1], qs: 1.4, qw: .3 }]);
  cap('Training loop'); shape(['ids', 'B, T'], ['logits', 'B, T, vocab_size'], ['loss', 'one number']);
  const fF = under('*forward →*', 11, SB), fB = under('*← backward*', 11, [1, .74, .32]), w50 = under('again and again, and the loss falls', 9, COL.yellow), at50 = y => [64, y, -30];
  set([fF, { w: 1, a: 0 }], [fB, { w: 1, a: 0 }]);
  play(1, off(w49, .7), [glow, { a: .55 }]);
  // each time the loss drops, an arrow falls away below it, and its glow shrinks a little
  const drop = new Label('', { p: [bigL[0] + 23, bigL[1], bigL[2] + 6], s: .042, c: COL.yellow }, { arrow: true, min: 13, cap: 11, side: 1.1 }), fall = at => { drop.to(at, 0, { dy: -.15 }); drop.to(at, .2, { a: .95 }); drop.to(at, 1.1, { dy: .7 }, 'out'); drop.to(at + .45, .65, { a: 0 }); };
  for (let i = 0; i < N; i++) {
    const d = 1.7 * .82 ** i;
    for (const o of flow) set([o, { qd: 1, q: FQ, qc: [.7, .9, 1] }]); set([st, { qd: 1 }]);
    set([fF, { p: at50(-30) }], [fB, { p: at50(290) }]);
    fall(film.now + .72 * d);
    play(d, [glow, { a: .95 }, { d: .68, l: .1 }], [glow, { a: .5, s: 74 - 5 * i }, { d: .8, l: .2 }], [fF, { a: 1 }, { l: .15 }], [fF, { p: at50(290) }, { e: 'lin' }], [fF, { a: 0 }, { d: .85 }], [st, { tint: [.42, .62, .85] }, { l: .4 }], ...flow.map(o => [o, { q: NQ }, { e: 'lin' }]), [ls, { u: i === N - 1 ? 1 : 1 - .5 ** (i + 1) }, { d: .7, l: .3 }]);
    for (const o of flow) set([o, { qd: -1, q: NQ, qc: GRAD }]); set([st, { qd: -1 }]);
    play(d, [fB, { a: 1 }, { l: .15 }], [fB, { p: at50(-30) }, { e: 'lin' }], [fB, { a: 0 }, { d: .85 }], [st, { tint: GRAD }, { l: .4 }], ...flow.map(o => [o, { q: FQ }, { e: 'lin' }]));
  }
  set([st, { qd: 1 }]); play(1.4, on(w50), [st, { tint: [.42, .62, .85] }]); for (const o of flow) set([o, { qd: 1, qc: [.7, .9, 1], q: FQ }]);
  stop('loop');

  // ===================================================== 11. generation
  const BY = -14;                                                     // input rows sit at the foot of the stream
  const gn = new Tensor([11, B, 48], (t, b, c) => 1.5 * Math.sin(t * 3.1 + b * 1.7 + c * 2.3) + .8 * D.gauss(), { A2: [0, 0, -.8], S: [1, 1, .76], C: [8, 9, 99, 9], vm: 2.2, rl: 2 }, { name: 'gn' });
  const gO = (y, n) => [-(n - 1) / 2 * P, y, 0];
  const PY = NS * HT + 12, lists = [];
  D.NEXT.forEach((nx, s) => {
    const m = nx.rows.length, y0 = PY + (m - 1) / 2 * P;
    const pl = new Tensor([1, m], [(i, r) => nx.rows[r][2], (i, r) => nx.p[r]], { O: [-1, y0, 0], S: [1.5, 1, 1], tint: COL.white, vm: 12, uw: [0, 1, 0, 0], ul: 2, rw: [0, 1, 0, 0], rl: 3, hc: [1, 1, 0] }, { name: 'pl' + s });
    const wl = nx.rows.map((r, i) => new Label(`"${r[1].trim() || '↵'}"`, { p: [-2.4, y0 - P * i, 0], s: .72 }, { world: true, anchor: [1, .5] }));
    const pi = new Tensor([1, m], (i, r) => nx.rows[r][0], { O: [-8.6, y0, 0], S: [1.5, 1, 1], tint: COL.greyC, vm: 1, b: .8 }, { mode: 1, name: 'pi' + s });
    const hy = y0 + 1.05, hd3 = [say('id', [-8.6, hy, 0], RX, .62, { anchor: .5, c: COL.greyC }), say('token', [-2.4, hy, 0], RX, .62, { anchor: 1, c: COL.greyA })], hL = say('logit', [-1.6, hy, 0], RX, .62), hP = say('probability', [-1.6, hy, 0], RX, .62, { c: COL.blue });
    const ry = y0 - 4 * P, big = (m, dy, c, b = .88) => say(m, [1.7, ry - dy, 0], RX, b, { c });
    lists.push({ pl, wl, pi, y0, nx, hd3, hL, hP, w1: [big('*a score for every*', 0, COL.white), big('*possible next token*', 1.2, COL.white)], w2: [big('*probability distribution*', 0, COL.blue), big('over the next token', 1.2, COL.blue)], w3: [big('*sample*', 0, COL.yellow), big('from this distribution', 1.2, COL.yellow)], w4: say('← this one', [.15 + 11 * nx.p[nx.at], y0 - P * nx.at, 0], RX, .72, { c: COL.yellow }) });
  });
  const gen = (s, slow) => {
    const n = 8 + s, { pl, wl, pi, y0, nx, hd3, hL, hP, w1, w2, w3, w4 } = lists[s], k = slow ? 1 : .62;
    // embed and ride up
    set([gn, { O: gO(BY, n), C: [n, 9, 99, 9], a: 0, r: 0, dim: 1, hs: 0, H0: ALL0, H1: ALL1 }]);
    const wTh = say('through the whole stack', [-7.4, BY + 6, 1], RY, 2.1, { c: SB, anchor: .5, F: [0, -26, 0] }), wLt = say('*only the last token matters now*', [(n - 1) / 2 * P - .55, yTop + 1, .6], RZ, 1, { up: RY, c: COL.yellow });
    cap('Autoregressive generation'); shape(['x', 'B, T, C']); set([wTh, { lg: 1.2 }]);
    play(1.2 * k, off(s ? lists[s - 1].wAp : wPr, .5), [gn, { a: 1 }, { l: .1 }], [gn, { r: 1 }]);
    set([st, { a: .5 }]);
    play((slow ? 5 : 2.6), [tk, { a: 0 }, { d: 0, l: .2 }], ...ride(gn, -.6, 12, 5, 'io'), [cam, { p: [4, yTop - 4, -12], az: 32, el: 8, w: 54, h: 48 }, { e: 'io' }], on(wTh, .06, .3), [wTh, { p: [-7.4, yTop - 6, 1] }, { e: 'io' }]);
    // only the last position predicts the next token
    set([gn, { H0: [n - 1, 0, 0, 0], H1: [n - 1, 0, 99, 9] }], [pl, { a: 0, r: 1 }], [pi, { a: 0 }]);
    play(1.2 * k, [gn, { dim: .15, hs: .6 }], view([0, yTop - 1, -4], 24, 10, 26, 15), ...show(0, 1, { l: .6 }), off(wTh, .4), on(wLt, .3));
    if (slow) stop('last');
    cap('Logits'); shape(['logits', 'vocab_size']);
    play(1.6 * k, off(wLt, .3), ...hd3.map(h => on(h, .5)), on(hL, .5), on(w1[0], .4, .4), on(w1[1], .6), [gn, { a: 0 }, { d: .2, l: .5 }], [st, { a: 0 }], view([-.4, PY + .1, 0], 12, 4, 25, 18.6, { port: [6, 0] }), [pl, { a: 1 }, { d: .3 }], [pi, { a: 1 }, { d: .3 }], ...wl.map((l, i) => [l, { a: .9 }, { d: .3 + .04 * i, l: .3 }]));
    if (slow) stop('glogit');
    // softmax
    cap('Softmax'); shape(['probabilities', 'vocab_size']);
    play(1.8 * k, off(hL, .3), on(hP, .3), ...w1.map(w => off(w, .3)), on(w2[0], .4, .4), on(w2[1], .65), [pl, { u: 1, vm: .5, tint: COL.blue }, { l: .8 }], [pl, { E: [11, 0, 0] }, { d: .35, l: .65 }]);
    if (slow) stop('gsoft');
    // sample one
    cap('Sampling');
    set([pl, { H0: [0, 0, 0, 0], H1: [0, 0, 0, 0] }]);
    play(1.7 * k, ...w2.map(w => off(w, .25)), on(w3[0], .2, .25), on(w3[1], .35, .35), on(w4, .75), [pl, { hs: 1, dim: .5 }, { l: .15 }], [pl, { H0: [0, nx.at, 0, 0], H1: [0, nx.at, 0, 0] }, { e: 'out' }], ...wl.map((l, i) => [l, { a: i === nx.at ? 1 : .3 }, { d: .6 }]), [pi, { b: .35 }, { d: .6 }]);
    if (slow) stop('gsamp');
    // append and go again
    cap('Autoregressive generation'); shape(['ids', 'B, T + 1']);
    const tw = new Tensor([1, B], (i, b) => D.TOK[b][n][0], { O: [-3.4, y0 - P * nx.at, 0], A1: [0, 0, -.4], head: .85, hx: 1, tint: COL.yellow, vm: 1, S: [1, 1, 1] }, { mode: 2, off: (i, b) => [0, 0, 0, b * 12 + n], name: 'tw' + s });
    set([tw, { a: 0 }], [tk, { O: [gO(0, n)[0], BY, 1.5], C: [n, 9, 9, 9] }]);
    const end = gO(0, n)[0] + n * P, wAp = say(slow ? '*append, and go again*' : '*append*', [end + .5, BY + 1.2, 1.7], RX, .85, { up: RY, anchor: 1, c: COL.yellow });
    lists[s].wAp = wAp;
    play(.5 * k, [tw, { a: 1 }]);
    play(2.4 * (slow ? 1 : .75), [tw, { O: [end, BY, 1.5], A1: [0, -P, 0] }], [cam, { p: [1, BY - 1.8, 0], az: 18, el: 12, w: 20, h: 13, port: [0, 0] }], ...[pl, pi, ...wl, ...hd3, hP, ...w3, w4].map(o => [o, { a: 0 }, { l: .3 }]), on(wAp, .65), [tk, { a: 1 }, { d: .3 }], [st, { a: .35 }], ...show(1, 1, { d: .6 }));
    play(.6 * k, [tw, { hs: 1 }, { l: .5 }]);
    set([tk, { C: [n + 1, 9, 9, 9] }], [tw, { a: 0 }]);
    play(.7 * k, [tk, { O: [gO(0, n + 1)[0], BY, 1.5] }], [wAp, { p: [end + .5 - P / 2, BY + 1.2, 1.7] }]);
    if (slow) stop('gapp');
  };
  const wPr = say('*the prompt*', [-4.7, BY + 1.2, 1.7], RX, .9, { up: RY });
  cap('Autoregressive generation'); shape(['ids', 'B, T']);
  play(3.2, off(w50, .2), on(wPr, .75), [ls, { a: 0 }, { l: .3 }], [glow, { a: 0 }, { l: .3 }], [hw, { a: 0 }, { l: .3 }], ...showEnds(0, { l: .4 }), ...lab(['block', 'one', 'arch', 'foot', 'stream', 'loss'], 0, { l: .25 }), [st, { a: .35 }], [st, { O: [-4.2, -70, 0], fk: 10 }, { l: .8 }],
    [tk, { O: gO(BY, 8).map((v, i) => i === 2 ? 1.5 : v) }, { l: .8 }], [cam, { p: [0, BY - 1.8, 0], az: 18, el: 12, w: 20, h: 13, fn: 1.35, ff: 7, roll: 0, port: [0, 0] }]);
  stop('prompt');
  gen(0, true); gen(1, false);
  stop('end');
  cap('');
  play(1.6, ...[tk, st, lists[lists.length - 1].wAp, ...tower].map(o => [o, { a: 0 }]), [cam, { az: 0, el: 0 }]);

  // ===================================================== the opening: the whole model, laid out. Written last, because everything
  // in it is built by now; main.js shows this part first, then the film from its start.
  film.introAt = film.now;
  const ALLN = ['block', 'one', 'arch', 'foot', 'stream', 'loss'];
  cap('GPT, a decoder-only transformer'); shape(['ids', 'B, T'], ['x', 'B, T, C'], ['logits', 'B, T, vocab_size']);
  set(WHOLE(), [tk, { O: [-4.2, AY, 1.5], C: [8, 9, 9, 9], roll: 0, head: .85, dim: 1, hs: 0 }], [st, { O: [-4.2, -17, 0], P: [-4.2, LY - 4, 0], fk: 8 }], [ls, { u: 0, O: bigL, S: [20, 20, 20] }], [glow, { p: bigL, s: 74 }], [aw, { u: 0 }], [ap, { u: 0 }], ...flow.map(o => [o, { qd: 1, q: FQ, qc: [.7, .9, 1], qs: 1.4, ql: 0, qw: .3 }]));
  play(3.6, ...flow.map(o => [o, { q: NQ }, { e: 'lin' }]), [tk, { a: 1 }, { l: .3 }], [st, { a: .3 }, { d: .1, l: .4 }], ...show(1, 1, { d: .1, l: .4 }), ...showEnds(1, { d: .15, l: .4 }), [hw, { a: .45 }, { d: .3, l: .3 }], [ls, { a: 1 }, { d: .4, l: .25 }], [glow, { a: .5 }, { d: .4, l: .3 }], ...ALLN.flatMap((g, i) => lab([g], .95, { d: .35 + .06 * i, l: .3 })));
  stop('over');
  // and down to the tokens at its foot, which is where the film starts
  play(3, ...lab(ALLN, 0, { l: .25 }), [st, { a: 0 }, { d: .3, l: .4 }], ...show(0, 1, { d: .3, l: .4 }), ...showEnds(0, { d: .3, l: .4 }), ...[hw, ls, glow].map(o => [o, { a: 0 }, { l: .4 }]), view([0, AY + (many ? -1.8 : .1), 0], 0, 0, 15.5, many ? 8.5 : 6, { fn: 1.35, ff: 7, roll: 0 }));
  play(.6, [tk, { a: 0 }]);
  return film;
}
