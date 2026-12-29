// The toy preset: the same film as film.js, told with a GPT so small that every matrix fits on screen.
// Every matrix product is drawn as a room: the input lies on the floor, the weights stand on the left
// wall, and the result appears on the back wall, where a row of weights meets a column of the floor.
import { film, cam, Tensor, Links, Label, Text3, Brace, COL, HEADCOL, buildAtlas } from './engine.js';

export function makeToy(D) {
  const { B, T, C, H, HS, L, FF, V, CTX, f, WORDS } = D, play = (...a) => film.play(...a), set = (...a) => film.set(...a), wait = d => film.wait(d), stop = id => film.stop(id), cap = a => film.cap(a), shape = (...a) => film.shape(...a);
  const many = B > 1, b0 = f.blocks[0], P = 1.2, X0 = -(T - 1) / 2 * P, GRAD = [1, .66, .22], SB = [.62, .84, 1], PT = [.55, .95, .85];
  const W8 = n => WORDS[n], pickB = (a, b) => many ? b : a;
  buildAtlas([...Array.from({ length: 48 }, (_, i) => D.TEXTS[Math.floor(i / 12)]?.[i % 12] ?? 7).map(W8), ...WORDS]);
  const RX = [1, 0, 0], RZ = [0, 0, -1], RY = [0, 1, 0];
  const say = (s, p, u, size, o = {}) => new Text3(s, { p, u, s: size, c: o.c || COL.white, ...(o.F ? { F: o.F } : {}) }, { ...o, flow: !!o.F });
  const on = (t, d = 0, l) => [t, t instanceof Brace ? { g: 1 } : { w: 1 }, { d, l: l ?? 1 - d, e: t instanceof Brace ? 'smooth' : 'lin' }], off = (t, l = .3, d = 0) => [t, { a: 0 }, { l, d }];
  const brace = (s, A, Bb, N, h, size, o = {}) => new Brace(s, { A, B: Bb, N, h, c: o.c || COL.white }, { ...o, s: size });
  const view = (p, az, el, w, h, x = {}) => [cam, { p, az, el, w, h, port: [0, 0], ...x }];
  const focus = (o, lo, hi, dim = .22) => { set([o, { H0: lo, H1: hi }]); return [o, { dim, hs: 1 }]; }, unfocus = o => [o, { dim: 1, hs: 0 }];
  // a sheet: tokens across, channels into the page, one sheet per text going down
  const sheet = (x, y, { tp = P, bp = SP, zp = P, z = 0 } = {}) => ({ O: [x - (T - 1) / 2 * tp, y, z], A0: [tp, 0, 0], A1: [0, -bp, 0], A2: [0, 0, -zp] });
  const vec = (a, n = C, nt = T) => (t, b, c) => a[(b * nt + t) * n + c], q1 = a => (t, b, c, h) => a[(b * T + t) * C + h * HS + c];
  const SP = 4.9, Y0 = (B - 1) * SP / 2, YI = (B - 1) * P / 2;

  // ===================================================== 1. text -> tokens -> ids
  const mc = document.createElement('canvas').getContext('2d'), em = .66, words = [];
  const wid = (t, b) => D.TEXTS[b][t], tk = new Tensor([CTX, B], (t, b) => D.TEXTS[b][t], { ...sheet(0, YI, { bp: P, z: 1.5 }), C: [T, 9, 9, 9], head: .85, hx: 1, vm: 1, rw: [.7, .3, 0, 0], rl: 5, uw: [.7, .3, 0, 0], ul: 4 }, { mode: 2, off: (t, b) => [0, 0, 0, b * 12 + t], name: 'tk', upright: true });
  set([cam, { p: [0, .5, 0], az: 0, el: 0, w: 12, h: pickB(4.6, 8.2) }]);
  for (let b = 0; b < B; b++) {
    mc.font = '100px CM'; const row = D.TEXTS[b].slice(0, T).map(W8), sp = mc.measureText(' ').width / 100 * em, wd = row.map(s => mc.measureText(s).width / 100 * em); let x = -(wd.reduce((a, c) => a + c) + sp * (T - 1)) / 2;
    row.forEach((s, t) => { const l = new Label(`"${s}"`, { p: [x + wd[t] / 2, YI - P * b, 0], s: em }, { world: true }); x += wd[t] + sp; words.push([l, t, b]); });
  }
  cap('Tokenization'); shape();
  const wT1 = say('text', [0, YI + 1.5, 0], RX, .7, { anchor: .5, c: COL.greyB });
  play(1.6, ...words.map(([l, t, b]) => [l, { a: 1 }, { d: (b * T + t) / (B * T) * .7, l: .3 }]), on(wT1, .3)); stop('text');
  const wT2 = say('*tokens*', [0, YI + 1.5, 1.5], RX, .85, { anchor: .5, cols: HEADCOL });
  set([tk, { r: 0, a: 1 }]);
  play(2.2, ...words.map(([l, t, b]) => [l, { p: [X0 + t * P, YI - P * b, 2.03], s: .423 }, { d: .04 * t, l: .6 }]), [tk, { r: 1 }, { d: .3 }], off(wT1, .25), on(wT2, .35));
  play(.4, ...words.map(([l]) => [l, { a: 0 }, { e: 'lin' }])); stop('tokens');
  shape(['ids', 'B, T']);
  const yb = YI - (B - 1) * P, wT3 = say('token ids', [X0 - .5, YI + 1.3, 1.5], RX, .75, { up: RY }), bT = brace('$T$ = 5', [X0 - .5, yb - .85, 1.9], [-X0 + .5, yb - .85, 1.9], [0, -1, 0], .5, .56), bB = many && brace('$B$ = 4 texts', [X0 - .85, yb - .5, 1.9], [X0 - .85, YI + .5, 1.9], [-1, 0, 0], .5, .56);
  play(2.4, [tk, { roll: 1 }], [cam, { p: [pickB(0, -.8), pickB(-.3, -.2), 0], az: 24, el: 16, w: pickB(11, 14), h: pickB(7, 10.6) }], [tk, { head: 0 }, { d: .5 }], off(wT2, .3), on(wT3, .35));
  const idt = new Tensor([T, B], (t, b) => D.inp[b][t], { ...sheet(0, YI, { bp: P, z: 1.5 }), vm: 1, tint: COL.white }, { mode: 1, name: 'idt' });
  set([tk, { a: 0 }], [idt, { a: 1 }]);
  play(.9, on(bT), ...(many ? [on(bB, .2)] : [])); stop('ids');

  // ===================================================== 2. the two learned tables
  const TX = -10.5, top = 7 * P / 2, side = o => ({ O: [TX, top, 0], A1: [0, -P, 0], A2: [0, 0, -P], ...o });
  const wild = (sd, sh) => { const a = D.randn(997, sd); return (i, j, k) => a[(i * 31 + j * 97 + k * 13 + sh) % 997]; };
  const table = (w, name) => new Tensor([1, 8, C], [wild(1.2, 5), wild(1.2, 77), wild(1.2, 123), (i, r, c) => w[r * C + c]], side({ pal: 0, vm: 1.6, rw: [0, .3, .4, 0], rr: .3, rl: 5 }), { name });
  const tb = table(D.p0.wte, 'tb'), tbi = new Tensor([1, V], (i, r) => r, { O: [TX, top, 1.6], vm: 1, tint: COL.greyA, rw: [0, .3, 0, 0], rl: 5 }, { mode: 1, name: 'tbi' });
  const tbw = WORDS.map((w, r) => say(w, [TX - .85, top - P * r - .1, 1.9], RX, .62, { anchor: 1, c: COL.greyA }));
  const wE = say('*token embedding table*', [TX, top + 1.25, .4], RZ, .92, { up: RY }), wE2 = say('6 numbers per word', [TX, -top - 1.2, .4], RZ, .62, { up: RY, c: COL.greyA });
  const x = new Tensor([T, B, C], f.xs.map(a => vec(a)), { ...sheet(0, Y0), P: sheet(0, Y0).O, B0: [P, 0, 0], B1: [0, -SP, 0], B2: [0, 0, -P], mw: many ? [4 / 19, 15 / 19, 0, 0] : [1, 0, 0, 0], ml: T * B - 1, mh: 1, k: 1 }, { name: 'x', off: (t, b) => [TX - (X0 + t * P), top - P * D.inp[b][t] - (Y0 - SP * b), 0, 0] });
  const id0 = D.inp[0][0], room = pickB([-5.2, .3, -2], [-4.4, -.4, -2]);
  cap('Token embedding'); shape(['ids', 'B, T'], ['wte', 'vocab_size, C']);
  set([tb, { r: 0, a: 1 }], [tbi, { r: 0, a: 1 }]);
  play(2.8, view(room, 38, 17, pickB(21, 26), pickB(13.4, 23)), [idt, { O: sheet(0, Y0, { z: 1.6 }).O, A1: [0, -SP, 0] }], [tb, { r: 1 }, { l: .7 }], [tbi, { r: 1 }, { l: .6 }], [tb, { u: 3 }, { d: .15, e: 'out' }], off(bT, .2), ...(many ? [off(bB, .2)] : []), off(wT3, .2), on(wE, .45), on(wE2, .6), ...tbw.map((w, r) => on(w, .3 + .05 * r, .3)));
  stop('wte');
  const wLt = D.inp[0].map(id => say(`the row for ‘${W8(id)}’`, [TX, top - P * id - .2, -5 * P - 2.2], RZ, .7, { up: RY, c: COL.yellow })), wL = wLt[0], wL2 = say('a copy for each token', [X0 - .5, Y0 - 1.35, 2.2], RX, .6, { up: RY });
  shape(['wte', 'vocab_size, C'], ['row', 'C']);
  set([idt, { H0: [0, 0, 0, 0], H1: [0, 0, 0, 0] }], [tb, { H0: [0, id0, 0, 0], H1: [0, id0, 9, 9] }], [tbi, { H0: [0, id0, 0, 0], H1: [0, id0, 9, 9] }]);
  play(1, [idt, { hs: 1, dim: .3 }], [tb, { hs: 1, dim: .25 }], [tbi, { hs: 1, dim: .3 }], on(wL, .2), off(wE2, .3));
  set([x, { a: 1 }]);
  play(1.8, [x, { m: .995 / (T * B) }, { e: 'lin' }]);
  if (many) {                                                         // the other 19 tokens at once
    play(.8, [tb, { hs: 0, dim: .75 }], [tbi, { hs: 0, dim: .8 }], [idt, { hs: 0, dim: 1 }], off(wL, .5));
    play(2.6, [x, { m: 1 }, { e: 'io' }]);
  } else {
    for (let t = 1; t < T; t++) {                                     // then the next token lights up its own row, and so on to the last
      const r = D.inp[0][t];
      play(.25, off(wLt[t - 1], 1)); set([idt, { H0: [t, 0, 0, 0], H1: [t, 0, 0, 0] }], ...[tb, tbi].map(o => [o, { H0: [0, r, 0, 0], H1: [0, r, 9, 9] }]));
      play(1.05, on(wLt[t], 0, .3), [x, { m: t === T - 1 ? 1 : .998 * (t + 1) / T }, { d: .15, e: 'lin' }]);
    }
    play(.9, off(wLt[T - 1], .4), [tb, { hs: 0, dim: .75 }], [tbi, { hs: 0, dim: .8 }], [idt, { hs: 0, dim: 1 }], on(wL2, .2));
  }
  stop('lookup');
  const yl = Y0 - (B - 1) * SP, wX = say('*token embeddings*', [X0 - .5, Y0 + 1, .4], RZ, .95, { up: RY }), bC = brace('$C$ = 6 channels', [-X0 + .95, yl - .5, .4], [-X0 + .95, yl - .5, -5 * P - .5], [0, -1, 0], .6, .66, { along: 1 });
  shape(['x', 'B, T, C']);
  play(1.8, view(pickB([.4, -.6, -2.4], [-.8, -.4, -2.4]), 34, 27, pickB(13.5, 26), pickB(9.6, 23.5)), off(wE, .3), ...(many ? [] : [off(wL2, .3)]), ...tbw.map(w => off(w, .3)), [tb, { a: 0 }, { l: .5 }], [tbi, { a: 0 }, { l: .5 }]);
  set([x, { m: 0, mh: 0, k: 0 }], [bT, { a: 1, g: 0, A: [X0 - .5, yl - .85, 2], B: [-X0 + .5, yl - .85, 2] }], ...(many ? [[bB, { a: 1, g: 0, A: [X0 - 1, yl - .5, 2], B: [X0 - 1, Y0 + .5, 2] }]] : []));
  play(1.8, on(wX, 0, .7), on(bT, .1, .5), ...(many ? [on(bB, .2, .5)] : []), on(bC, .3)); stop('emb');

  const pb = table(D.p0.wpe, 'pb'), pbi = new Tensor([1, CTX], (i, r) => r, { O: [TX, top, 1.6], vm: 1, tint: COL.teal, rw: [0, .3, 0, 0], rl: 5 }, { mode: 1, name: 'pbi' });
  const ps = new Tensor([T, B, C], vec(f.pos), { O: [TX, top, 0], A0: [0, -P, 0], A1: [0, 0, 0], A2: [0, 0, -P], tint: COL.teal, vm: 1.2 }, { name: 'ps' });
  const wP1 = say('*position embedding table*', [TX, top + 1.25, .4], RZ, .9, { up: RY, c: PT }), wP2 = say('one row per position', [TX, -top - 1.2, .4], RZ, .62, { up: RY, c: COL.greyA }), wP3 = say('positions 0 to 4', [X0 - .5, Y0 + 3.9, .5], RX, .66, { c: PT, up: RY });
  cap('Positional embedding'); shape(['x', 'B, T, C'], ['wpe', 'block_size, C']);
  set([pb, { r: 0, a: 1 }], [pbi, { r: 0, a: 1 }]);
  play(2.6, view(room, 38, 17, pickB(21, 26), pickB(13.4, 23)), off(bC, .2), off(bT, .2), ...(many ? [off(bB, .2)] : []), off(wX, .2), [pb, { r: 1 }, { d: .15 }], [pbi, { r: 1 }, { d: .15 }], [pb, { u: 3 }, { d: .3, e: 'out' }], on(wP1, .4), on(wP2, .6)); stop('wpe');
  set(...[pb, pbi].map(o => [o, { H0: [0, 0, 0, 0], H1: [0, T - 1, 9, 9] }]), [ps, { a: 1 }]);
  shape(['x', 'B, T, C'], ['pos', 'T, C']);
  play(.7, ...[pb, pbi].map(o => [o, { hs: .8, dim: .3 }]), off(wP2, 1), off(wP1, 1));
  play(2.2, [ps, { O: [X0, Y0 + 2.8, 0], A0: [P, 0, 0] }], view([-3.4, pickB(1, .8), -2], 38, 20, pickB(20, 28), pickB(12, 26)), on(wP3, .5)); stop('pos');
  const wS = say('*token + position*', [X0 - .5, Y0 + 1, .4], RZ, .95, { up: RY, cols: [[1, 1, 1], PT], colAt: i => i > 5 ? 1 : 0 });
  shape(['x', 'B, T, C']);
  play(1.4, [pb, { a: 0 }, { l: .6 }], [pbi, { a: 0 }, { l: .6 }], view(pickB([.4, 0, -2.4], [-.2, 0, -2.4]), 34, 27, pickB(13, 25), pickB(9, 22.5)), off(wP3, .3));
  play(2, [ps, { O: [X0, Y0, 0], A1: [0, -SP, 0], S: [.9, .9, .9] }]);
  set([x, { uw: [0, 0, 1, 0], ul: 3, wd: [0, 0, 1, 0], wc: [.4, .9, .8], ww: .06 }]);
  play(2, [x, { u: 1 }, { e: 'io' }], [x, { ws: .8 }, { l: .1 }], [x, { wp: 1.2 }, { e: 'io' }], [ps, { a: 0 }, { d: .1, l: .4 }], on(wS, .3));
  set([x, { ws: 0, wp: -1 }]); stop('sum');

  // ===================================================== 3. the residual stream
  const sl = []; for (let t = 0; t < T; t++) for (let c = 0; c < C; c++) for (let e = 0; e < 3; e++) sl.push([t, 0, c, e, t, 0, c, e, .35, 0]);
  const stL = (y0, y1, zp = P) => ({ O: [X0 - .25, y0, .25], P: [X0 - .25, y1, .25], A0: [P, 0, 0], B0: [P, 0, 0], A2: [0, 0, -zp], B2: [0, 0, -zp], A3: [.25, 0, -.2], B3: [.25, 0, -.2] });
  const st = new Links(sl, { ...stL(-60, 90), pal: 1, tint: [.42, .62, .85], w: 1, fl: 1, fk: 9, fs: .35, d: 0 }, { seg: 24 });
  cap('Residual stream');
  const wR = say('*residual stream*', [X0 - 1.6, Y0 - pickB(5, 8.6), 1], RY, pickB(1.15, 1.5), { c: SB, F: [0, -18, 0] });
  set([st, { a: .55 }], [wR, { lg: 1.2 }]);
  play(3, off(wS, .25), on(wR, .12), [idt, { a: 0 }, { l: .25 }], [st, { d: 1 }, { e: 'io', l: .8 }], [st, { a: .85 }], view([0, pickB(.6, 0), -3], 32, pickB(12, 20), pickB(18, 28), pickB(12, 23))); stop('stream');

  // ===================================================== 4. block 1: layer norm
  const MX = 16, n1 = b0.n1, cen = a => a.x.map((v, i) => v - a.n1.mu[Math.floor(i / C)]);
  const xc = new Tensor([T, B, C], [b0.x, cen(b0), n1.y, b0.x2, b0.n2.y].map(a => vec(a)), { ...sheet(0, Y0), uw: [0, 0, 1, 0], ul: .6 }, { name: 'xc' });
  const bl = []; for (let t = 0; t < T; t++) for (let b = 0; b < B; b++) for (let c = 0; c < C; c++) bl.push([t, b, c, 0, t, b, c, 0, .5, c / C]);
  const br = new Links(bl, { ...sheet(0, Y0), P: sheet(MX, Y0).O, B0: [P, 0, 0], B1: [0, -SP, 0], B2: [0, 0, -P], pal: 1, tint: [.6, .8, 1], w: 1, d: 0 }, {});
  set([xc, { a: 1 }], [br, { a: .4 }]);
  const wB = say('a copy branches off', [4.2, Y0 + 1, .6], RX, .95, { c: SB, F: [-9, 0, 0] }); set([wB, { lg: 1.2 }]);
  play(2.2, [xc, { O: sheet(MX, Y0).O }], [br, { d: 1 }], [x, { b: .55 }, { d: .3 }], off(wR, .5), on(wB, .2), view([8, 0, -3], 26, 18, pickB(30, 32), pickB(12, 24))); stop('branch');
  cap('Layer normalization');
  const LB = 7, YN = 0, solo = (...o) => many ? o.map(q => [q, { C: [9, 1, 99, 9] }]) : [], all4 = o => [o, { C: [9, 4, 99, 9] }], lnp = sheet(MX, YN, { tp: 2, bp: LB }), LX = MX - 5.2, lnT = say('*layer norm*', [LX, YN + 2.1, .5], RZ, 1.05, { up: RY }), ln = say('$x$ − $μ$', [LX, YN + .7, .5], RZ, .9, { up: RY, c: COL.greyA }), ln2 = say('( $x$ − $μ$ ) / $σ$', [LX, YN + .7, .5], RZ, .9, { up: RY, c: COL.greyA }), ln3 = say('each token on its own', [MX - 5, YN - 1.6, 1], RX, .55, { up: RY, c: COL.greyA });
  play(2, ...solo(xc), [xc, { ...lnp, S: [.95, .12, .95], E: [0, .9, 0], pal: 0 }], [br, { a: 0 }, { l: .3 }], off(wB, .3), on(lnT, .45), on(ln3, .5), [st, { a: .16 }], [x, { b: .3 }], view([MX - .3, 0, -3], 46, 25, 17, 10.6, { port: [2, 0] }));
  play(1.5, [xc, { u: 1 }], on(ln, 0, .5)); wait(.2);
  play(1.5, [xc, { u: 2 }], off(ln, .3), on(ln2, .3, .5)); stop('ln');

  // ===================================================== 5. queries, keys, values: three rooms
  const LP = 9.4, TZ = Math.tan(36 * Math.PI / 180), wx = X => X - 4.4, yw = 1.6 + (HS - 1) * P, ZB = -(C - 1) * P - 2, ZO = X => -(X - MX) * TZ, fl = X => sheet(X, 0, { bp: LP, z: ZO(X) });
  const wall = X => ({ O: [wx(X), yw, ZO(X)], A1: [0, -P, 0], A2: [0, 0, -P], A3: [0, -LP, 0] }), backW = X => ({ O: [X + X0, yw, ZB + ZO(X)], A0: [P, 0, 0], A1: [0, -LP, 0], A2: [0, -P, 0], A3: [0, -HS * P, 0] });
  const mk = (w, name) => new Tensor([1, HS, C, B], (i, h, c) => w[h * C + c], { ...wall(MX), pal: 0, vm: 1.2, rw: [0, .5, .3, 0], rl: 3, C: [9, 9, 9, 1], F: [-4, 0, 0], wd: [0, 1, 0, 0], ww: .12 }, { name });
  const Wq = mk(D.p0.wq0, 'Wq'), Wk = mk(D.p0.wk0, 'Wk'), Wv = mk(D.p0.wv0, 'Wv');
  const mq = (a, X, tint, name) => new Tensor([T, B, HS, H], q1(a), { ...backW(X), tint, vm: 2.4, C: [9, 1, 9, 1], rw: [.25, 0, .75, 0], rl: 3 }, { name });
  const Q = mq(b0.q, MX, COL.yellow, 'Q'), K = mq(b0.k, MX, COL.teal, 'K'), Vv = mq(b0.v, MX, COL.red, 'V');
  const onW = (m, X, c) => say(m, [wx(X), yw + 1.05, .3 + ZO(X)], RZ, 1.5, { up: RY, c }), onB = (m, X, c) => say(m, [X + X0 - .5, yw + 1.05, ZB + ZO(X)], RX, 1.2, { up: RY, c }), onF = X => say('normalized $x$', [X + X0 - .5, -1.25, .5], RX, .62, { up: RY, c: COL.greyA });
  const lWq = onW('$W_Q$', MX, COL.yellow), lWqn = say('query weights of head 1, learned', [wx(MX), .3, .4], RZ, .5, { up: RY, c: COL.yellow }), lX = onF(MX), RV = (X, x = {}) => view([X - .5, 1.1, -4], 36, 24, 18, 12, x);
  cap('Masked self-attention'); shape(['x', 'B, T, C'], ['W_Q', 'hs, C']);
  play(2.2, off(ln2, .2), off(lnT, .2), off(ln3, .2), [xc, { ...fl(MX), S: [1, 1, 1], E: [0, 0, 0], pal: 1 }], RV(MX), on(lX, .6));
  set([Wq, { r: 0, a: 1 }]);
  play(1.6, [Wq, { r: 1 }], ...(many ? [[st, { a: .05 }], [x, { b: .12 }]] : []), on(lWq, .3, .5), on(lWqn, .5)); stop('wq');
  // one slot of the product: a row of W_Q times one token
  const line = (g, init, name, n = C) => new Tensor([1, 1, n], g, { A2: [0, 0, -P], ...init }, { name });
  const prog = (tr, l) => t => { const p = tr.at(t); return Math.max(0, Math.min(1, (p * (1 + l) - .6) / l)); };
  const dot = (a, wa, n, at, back, tintA, palB, name) => {                      // two vectors slide together, multiply, and pour into one number
    const ga = line((i, j, c) => a(c), { ...tintA }, name + 'a', n), gb = line((i, j, c) => wa(c), { ...palB }, name + 'b', n), pr = line((i, j, c) => a(c) * wa(c), { O: at, tint: COL.white, vm: 1.5, P: back, B2: [0, 0, 0], Sb: [.85, .85, .85], ml: 3, rl: 2 }, name + 'p', n);
    const part = [0]; for (let c = 0; c < n; c++) part.push(part[c] + a(c) * wa(c));
    const ac = new Tensor([1], () => 0, { O: back, tint: COL.yellow, S: [1.03, 1.03, 1.03] }, { name: name + 's' }), g = prog(pr.tr.m, 3); ac.override = t => { const v = g(t) * n, i = Math.min(n - 1, Math.floor(v)); return part[i] + (part[i + 1] - part[i]) * Math.min(1, v - i); };
    return { ga, gb, pr, ac };
  };
  const d1 = dot(c => n1.y[c], c => D.p0.wq0[c], C, [MX + X0, yw, 0], [MX + X0, yw, ZB], { O: [MX + X0, 0, 0] }, { O: [wx(MX), yw, 0], pal: 0, vm: 1.2 }, 'd1');
  const w14 = say('a row of $W_Q$', [wx(MX), yw + 1, .3], RZ, .72, { up: RY, c: COL.yellow }), w14b = say('one token', [MX + X0 - .5, -1.25, .5], RX, .72, { up: RY }), w14d = say('multiply', [MX + X0, yw + .95, .3], RZ, .6, { up: RY }), w14c = say('add up = dot product', [MX + X0 - .5, yw + 1, ZB], RX, .72, { up: RY, c: COL.yellow });
  shape(['token', 'C'], ['row of W_Q', 'C'], ['result', '']);
  play(.9, off(lWq, 1), off(lWqn, 1), off(lX, 1), on(w14, .2), on(w14b, .3), focus(xc, [0, 0, 0, 0], [0, 0, 99, 9]), focus(Wq, [0, 0, 0, 0], [0, 0, 99, 0], .3));
  set([d1.ga, { a: 1 }], [d1.gb, { a: 1 }]);
  play(1.6, [d1.ga, { O: [MX + X0, yw - .26, 0], S: [.9, .48, .9] }], [d1.gb, { O: [MX + X0, yw + .26, 0], S: [.9, .48, .9] }]);
  set([d1.pr, { a: 1, r: 0 }]); play(1.2, [d1.pr, { r: 1 }], on(w14d, 0, .5), [d1.ga, { a: 0 }, { d: .5 }], [d1.gb, { a: 0 }, { d: .5 }]); wait(.4);
  set([d1.ac, { a: 1 }]); play(3, [d1.pr, { m: 1 }, { e: 'io' }], off(w14d, .3), [d1.ac, { hs: 1 }, { l: .1 }], on(w14c, .4, .4)); set([d1.pr, { a: 0 }]); stop('dot');
  // the other rows of W_Q give the rest of this token's query
  const w15 = say('one token’s query', [MX + X0 - .5, yw + 1, ZB], RX, .72, { up: RY, c: COL.yellow }), bH = brace('$hs$ = 3', [MX + X0 + .75, yw - 2 * P - .5, ZB], [MX + X0 + .75, yw + .5, ZB], [1, 0, 0], .4, .55, { c: COL.yellow });
  shape(['token', 'C'], ['W_Q', 'hs, C'], ['q', 'hs']);
  set([Q, { a: 1, r: 1, C: [1, 1, 1, 1] }]);
  play(1.6, off(w14, .3), off(w14c, .3), on(w15, .4), [Wq, { H1: [0, HS - 1, 99, 0] }, { l: .6 }], [Q, { C: [1, 1, HS, 1] }, { e: 'lin' }], on(bH, .5)); stop('qcol');
  // and every token at once
  const lQ = onB('$Q$ = queries', MX, COL.yellow), bQ = brace('$T$ = 5 tokens', [MX + X0 - .5, yw - 2 * P - .85, ZB + .5], [MX - X0 + .5, yw - 2 * P - .85, ZB + .5], [0, -1, 0], .4, .55, { c: COL.yellow });
  shape(['x', 'B, T, C'], ['W_Q', 'hs, C'], ['Q', 'B, T, hs']);
  set([d1.ac, { a: 0 }], [lWq, { a: 1, w: 0 }], [Wq, { ws: 0, wp: -.2, wc: [.9, .85, .3] }]);
  play(2.6, off(w14b, .3), off(w15, .3), unfocus(xc), unfocus(Wq), [Wq, { ws: .5 }, { l: .1 }], [Wq, { wp: 1.3 }], [Q, { C: [T, 1, HS, 1] }, { e: 'lin' }], [bH, { A: [MX - X0 + .75, yw - 2 * P - .5, ZB], B: [MX - X0 + .75, yw + .5, ZB] }], on(lWq, .3, .4), on(lQ, .4, .4), on(bQ, .6)); set([Wq, { ws: 0 }]); stop('q');
  // batch: the same weights, four separate texts
  const ctx = (X, dx, y0, lp, s, z) => D.inp.map((r, b) => say(`“${r.map(W8).join(' ')}”`, [X + dx, y0 - lp * b, z], RX, s, { anchor: 1, c: [.78, .9, 1], min: 9 }));
  const cx1 = many ? ctx(MX, -6.4, 1.8, LP, 1.35, 1) : [], bB1 = many && brace('$B$ = 4', [MX - 19.2, -3 * LP - 1, 1], [MX - 19.2, yw + 1, 1], [-1, 0, 0], 1.2, 1.9), wB1 = many && say('*one slab = one text*', [MX + 6.2, 2.6, 0], RX, 1.45, { c: COL.yellow }), wB3 = many && say('four different contexts', [MX + 6.2, .6, 0], RX, 1.05), wB2 = many && say('the same $W_Q$ for all four', [MX + 6.2, -1.2, 0], RX, 1.05, { c: COL.greyA });
  if (many) {
    shape(['x', 'B, T, C'], ['W_Q', 'hs, C'], ['Q', 'B, T, hs']);
    play(3.2, view([MX - 1, -1.5 * LP + 1.8, -3], 26, 15, 52, 44, { port: [18, 0] }), off(bQ, .2), off(bH, .2), [xc, { C: [9, 9, 99, 9] }, { d: .1, l: .7 }], [Q, { C: [9, 4, 9, 1] }, { d: .1, l: .7 }], [Wq, { C: [9, 9, 99, 4] }, { d: .1, l: .7 }], ...cx1.map((c, i) => on(c, .25 + .12 * i, .3)), on(bB1, .5));
    play(1.8, on(wB1, 0, .4), on(wB3, .3, .4), on(wB2, .55, .4)); stop('qbatch');
    play(1, [xc, { C: [9, 1, 99, 9] }], [Q, { C: [9, 1, 9, 1] }], [Wq, { C: [9, 9, 99, 1] }], ...[...cx1, bB1, wB1, wB2, wB3].map(o => off(o, .5)));
  }
  // same vectors, two more matrices
  const RXX = 13, X2 = MX + RXX, X3 = X2 + RXX, mkx = n => new Tensor([T, B, C], vec(n1.y), { ...fl(MX) }, { name: n }), xk = mkx('xk'), xvv = mkx('xvv'); set(...solo(xk, xvv));
  const lWk = onW('$W_K$', X2, COL.teal), lWv = onW('$W_V$', X3, COL.redB), lK = onB('$K$ = keys', X2, COL.teal), lV = onB('$V$ = values', X3, COL.redB);
  set([xk, { a: 1 }], [xvv, { a: 1 }], [Wk, { ...wall(X2), r: 0, a: 1, ws: 0, wp: -.2, wc: [.3, .9, .7] }], [Wv, { ...wall(X3), r: 0, a: 1, ws: 0, wp: -.2, wc: [1, .5, .4] }], [K, { ...backW(X2), r: 0, a: 1 }], [Vv, { ...backW(X3), r: 0, a: 1 }]);
  shape(['Q', 'B, T, hs'], ['K', 'B, T, hs'], ['V', 'B, T, hs'], ['W_Q, W_K, W_V', 'hs, C']);
  play(2.4, ...(many ? [] : [off(bQ, .2), off(bH, .2)]), [xk, { O: fl(X2).O }], [xvv, { O: fl(X3).O }], view([X2 - .8, 1, -4 + ZO(X2)], 38, 21, 47, 13.5, { port: [2, 0] }), [Wk, { r: 1 }, { d: .35 }], [Wv, { r: 1 }, { d: .35 }], on(lWk, .6), on(lWv, .6));
  play(2.4, ...[[Wk, K, lK], [Wv, Vv, lV]].flatMap(([w, p, l]) => [[w, { ws: .5 }, { l: .1 }], [w, { wp: 1.3 }], [p, { r: 1 }], on(l, .45, .4)])); stop('kv');

  // ===================================================== 6. the attention room: Q on the wall, K on the floor, scores at the back
  const BX = X2, yq = 1.6 + (T - 1) * P, ZS = -(HS - 1) * P - 2, HX = 14, LA = 11.4, AH = [HX, 0, -HX * TZ];
  const qW = { O: [wx(BX), yq, 0], A0: [0, -P, 0], A1: [0, -LA, 0], A2: [0, 0, -P], A3: AH }, kF = X => ({ O: [X + X0, 0, 0], A0: [P, 0, 0], A1: [0, -LA, 0], A2: [0, 0, -P], A3: AH });
  const RA = (x = {}, w = 18, h = 13.4) => view([BX - .2, 2.7, -2], 35, 21, w, h, x), t1 = many && say(`text 1 of 4`, [BX + X0 - .5, -2.2, .6], RX, .6, { up: RY, c: [.78, .9, 1] });
  play(.8, ...[Wq, Wk, Wv, xc, xk, xvv, lWq, lWk, lWv, lQ, lK, lV].map(o => [o, { a: 0 }]));
  const lQ2 = say('*queries*', [wx(BX), yq + 1, .5], RZ, .95, { up: RY, c: COL.yellow }), lK2 = say('*keys*', [BX - X0 + .95, -.3, .5], RZ, .95, { c: COL.teal }), lV3 = say('*values*', [BX - X0 + .95, -.3, .5], RZ, .95, { c: COL.redB });
  const row0 = D.inp[0], qn = row0.map((w, i) => say(W8(w), [wx(BX), yq - P * i - .1, .95], [-1, 0, 0], .55, { c: COL.yellow, anchor: 0 })), kn = row0.map((w, j) => say(W8(w), [BX + X0 + P * j, -.95, .55], RX, .4, { anchor: .5, c: COL.teal }));
  shape(['Q', 'B, T, hs'], ['K', 'B, T, hs']);
  play(2.6, [Q, qW], [K, kF(BX)], [Vv, { a: 0 }, { l: .3 }], RA()); play(1.2, ...(many ? [on(t1, .3)] : []), on(lQ2), on(lK2, .2), ...[...qn, ...kn].map((w, i) => on(w, .05 * i, .4))); stop('box');
  const I = 4, J = 1, sx = BX + X0 + P * J, sy = yq - P * I, qv = c => b0.q[I * C + c], kv = c => b0.k[J * C + c];
  const d2 = dot(qv, kv, HS, [sx, sy, 0], [sx, sy, ZS], { O: [wx(BX), sy, 0], tint: COL.yellow }, { O: [sx, 0, 0], tint: COL.teal }, 'd2');
  const w18 = say(`how well does ‘${W8(row0[I])}’ match ‘${W8(row0[J])}’?`, [BX + X0 - .5, sy + 1.1, ZS], RX, .6, { up: RY });
  shape(['q', 'hs'], ['k', 'hs'], ['score', '']);
  play(.8, off(lQ2, .6), off(lK2, .6), focus(Q, [I, 0, 0, 0], [I, 0, 99, 0], .25), focus(K, [J, 0, 0, 0], [J, 0, 99, 0], .25), [K, { hc: [.45, 1, .85] }], ...qn.map((w, i) => [w, { a: i === I ? 1 : .3 }]), ...kn.map((w, i) => [w, { a: i === J ? 1 : .3 }]));
  set([d2.ga, { a: 1 }], [d2.gb, { a: 1 }]); play(1.6, [d2.ga, { O: [sx, sy + .26, 0], S: [.9, .48, .9] }], [d2.gb, { O: [sx, sy - .26, 0], S: [.9, .48, .9] }]);
  set([d2.pr, { a: 1, r: 0 }]); play(1.1, [d2.pr, { r: 1 }], [d2.ga, { a: 0 }, { d: .5 }], [d2.gb, { a: 0 }, { d: .5 }]); wait(.3);
  set([d2.ac, { a: 1 }]); play(2.4, [d2.pr, { m: 1 }, { e: 'io' }], [d2.ac, { hs: 1 }, { l: .1 }], on(w18, .35)); set([d2.pr, { a: 0 }]); stop('score');
  // all 25 scores
  const sI = (b, h, i, j) => ((b * H + h) * T + i) * T + j, S4 = a => (j, i, b, h) => a[sI(b, h, i, j)];
  const sc = new Tensor([T, T, B, H], [b0.raw, b0.scaled, b0.masked, b0.att].map(S4), { O: [BX + X0, yq, ZS], A0: [P, 0, 0], A1: [0, -P, 0], A2: [0, -LA, 0], A3: AH, vm: 8, C: [9, 9, 1, 1], rw: [.3, .7, 0, 0], rl: 4, uw: [.3, .7, 0, 0], ul: 3 }, { name: 'sc' });
  const G = (m, dy, h, c) => say(m, [BX + X0 - .5, yq + dy, ZS + .5], RX, h, { up: RY, c }), wAS = G('*attention scores*', 1.05, .82, COL.white), lS = G('$QK^T$', 2.2, .82, COL.greyA), lS2 = G('$QK^T$ / √3', 2.2, .82, COL.greyA), wAW = G('*attention weights*', 1.05, .82, COL.green), wSM = G('softmax', 2.2, .82, COL.greyA), wMK = say('*future words*', [BX - X0 + 1, yq - .5 * P, ZS], RX, .72, { c: COL.redB }), wMK2 = say('are masked', [BX - X0 + 1, yq - 1.35 * P, ZS], RX, .72, { c: COL.redB });
  shape(['Q', 'B, T, hs'], ['K', 'B, T, hs'], ['QK^T', 'B, T, T']);
  set([sc, { a: 1, r: 0 }]);
  play(3, off(w18, .15), view([BX - .1, 3.2, -2.4], 33, 19, 17.5, 14.2), on(wAS, .45, .35), unfocus(Q), unfocus(K), [d2.ac, { hs: 0 }, { l: .2 }], [sc, { r: 1 }, { e: 'io' }], on(lS, .6), ...[...qn, ...kn].map(w => [w, { a: 1 }])); set([d2.ac, { a: 0 }]); stop('scores');
  play(1.8, [sc, { u: 1, vm: 4 }], off(lS, .3), on(lS2, .25, .5), view([BX - .1, 3.3, -3], 24, 14, 17, 14)); stop('scale');
  play(2, [sc, { u: 2 }], on(wMK, .3), on(wMK2, .5, .4), view([BX + 1.1, 3.3, -3], 24, 14, 19.5, 14)); stop('mask');
  const w22 = say('each row adds up to 1', [BX - X0 + 1, yq - 2 * P, ZS], RX, .6, { c: COL.green });
  set([sc, { uw: [0, 1, 0, 0], ul: 2 }]); shape(['weights', 'B, T, T']);
  play(3.2, off(wMK, .2), off(wMK2, .2), off(lS2, .2), off(wAS, .2), on(wSM, .15, .3), on(wAW, .4, .3), on(w22, .65), [sc, { u: 3, vm: .8, tint: COL.green }, { e: 'io' }], [sc, { E: [0, 0, 1.6] }, { d: .62, l: .38 }], view([BX + 1.1, 3.3, -3], 28, 16, 19.5, 14)); stop('soft');
  // weights x values: V takes the floor, the answer appears on the wall
  const oW = { O: [wx(BX), yq, 0], A0: [0, -P, 0], A1: [0, -LA, 0], A2: [0, 0, -P], A3: AH };
  const ho = new Tensor([T, B, HS, H], q1(b0.heads), { ...oW, tint: COL.redB, vm: 1.8, C: [9, 1, 9, 1], rw: [1, 0, 0, 0], rl: 3 }, { name: 'ho' });
  const w23 = say('weighted sum', [wx(BX), sy + .95, .5], RZ, .6, { up: RY, c: [1, .85, .83] }), w24 = say('*one head’s output*', [wx(BX), yq + 1, .5], RZ, .9, { up: RY, c: COL.redB });
  const vr = new Tensor([T, 1, HS], [(j, i, c) => b0.v[j * C + c], (j, i, c) => b0.v[j * C + c] * b0.att[sI(0, 0, I, j)]], { O: [BX + X0, 0, 0], A2: [0, 0, -P], S: [.95, .95, .95], tint: COL.red, P: [wx(BX), sy, 0], B0: [0, 0, 0], B2: [0, 0, -P], Sb: [.9, .9, .9], mw: [-1, 0, 0, 0], ml: 1.5 }, { name: 'vr' });
  shape(['weights', 'B, T, T'], ['V', 'B, T, hs'], ['output', 'B, T, hs']);
  set([Vv, { ...kF(BX + 9), a: 0 }]);
  play(1.8, [Q, { a: 0 }, { l: .5 }], [K, { a: 0 }, { l: .5 }], ...[w22, wSM, wAW].map(o => off(o, .3)), ...kn.map(w => [w, { c: COL.redB }]), ...qn.map(w => [w, { c: COL.white }]), [Vv, { O: kF(BX).O, a: 1 }, { d: .25 }], on(lV3, .6), RA());
  play(.6, focus(sc, [0, I, 0, 0], [7, I, 0, 0], .25), ...qn.map((w, i) => [w, { a: i === I ? 1 : .25 }])); set([vr, { a: 1 }]);
  play(1.6, [vr, { O: [BX + X0, sy, 0] }]); play(1.3, [vr, { u: 1 }]);
  set([ho, { a: 1, r: 1, H0: [I, 0, 0, 0], H1: [I, 0, 9, 9], dim: 0, C: [0, 0, 0, 0] }]);
  const o1 = new Tensor([1, 1, HS], (i, j, c) => b0.heads[I * C + c], { O: [wx(BX), sy, 0], A2: [0, 0, -P], tint: COL.redB, vm: 1.8, S: [1.01, 1.01, 1.01] }, { name: 'o1' });
  set([o1, { a: 1, r: 0 }]); play(1.8, [vr, { m: 1 }], [o1, { r: 1 }, { d: .5 }], on(w23, .4)); set([vr, { a: 0 }]); stop('wsum');
  set([ho, { dim: 1, C: [9, 1, 9, 1], r: 0 }]);
  play(2.6, off(w23, .3), unfocus(sc), ...qn.map(w => [w, { a: 1 }]), [ho, { r: 1 }, { e: 'io' }], on(w24, .4), off(lV3, .2)); set([o1, { a: 0 }]); stop('hout');

  // ===================================================== 7. two heads, then four texts
  cap('Multi-head attention'); shape(['weights', 'B, nh, T, T'], ['V', 'B, nh, T, hs'], ['output', 'B, nh, T, hs']);
  const hN = [0, 1].map(g => say(`*head ${g + 1}*`, [BX + HX * g + X0 - .5, yq + 1.4, ZS + AH[2] * g], RX, 1.25, { up: RY, c: HEADCOL[g] })), wH = say('its own $W_Q$, $W_K$, $W_V$, so it can look for something else', [BX - 3, -2.4, 1], [HX, 0, AH[2]], .8, { c: COL.greyA });
  play(3, off(w24, .2), ...[...qn, ...kn].map(w => off(w, .2)), view([BX + HX / 2 - .6, 2.4, -2 + AH[2] / 2], 35, 17, 34, 14.6), ...(many ? [off(t1, .2)] : []), [sc, { head: 1, C: [9, 9, 1, 2] }, { d: .2 }], [ho, { head: 1, C: [9, 1, 9, 2] }, { d: .2 }], [Vv, { C: [9, 1, 9, 2] }, { d: .2 }], on(hN[0], .4, .3), on(hN[1], .55, .3), on(wH, .6)); stop('heads');
  const cx2 = many ? ctx(BX, -6.6, 3.4, LA, 1.7, 1) : [], bB2 = many && brace('$B$ = 4', [BX - 22.4, -3 * LA - 1, 1], [BX - 22.4, yq + 1, 1], [-1, 0, 0], 1.5, 2.3), wL3 = many && [say('*every row is one text*', [BX + HX + 7, 4, AH[2]], RX, 1.7, { c: COL.yellow }), say('texts never mix', [BX + HX + 7, 1.6, AH[2]], RX, 1.25)];
  if (many) {
    play(3, view([BX + 6.4, -1.5 * LA + 3, AH[2] / 2 - 2], 34, 13, 78, 54, { port: [30, 0] }), off(wH, .3), [sc, { C: [9, 9, 4, 2] }, { d: .1, l: .7 }], [ho, { C: [9, 4, 9, 2] }, { d: .1, l: .7 }], [Vv, { C: [9, 4, 9, 2] }, { d: .1, l: .7 }], ...hN.map((h, g) => [h, { s: 2.1, p: [BX + HX * g + X0 - .5, yq + 1.6, ZS + AH[2] * g] }]), ...cx2.map((c, i) => on(c, .25 + .12 * i, .3)), on(bB2, .4));
    play(1.6, on(wL3[0], 0, .5), on(wL3[1], .4)); stop('lanes');
  }
  // concatenate
  const w27 = say('*concatenate*', [BX + X0 - .5, 2.1, .4], RZ, .95, { up: RY, cols: [HEADCOL[0], HEADCOL[1]], colAt: i => i > 5 ? 1 : 0 }), l6 = brace('2 × 3 = 6', [BX - X0 + .95, .5, .4], [BX - X0 + .95, .5, -5 * P - .5], [0, -1, 0], .6, .75, { along: 1 });
  const cat = (y, o = {}, gap = 0) => ({ ...sheet(BX, y, o), A3: [0, 0, -HS * P - gap] });
  shape(['output', 'B, T, C']);
  play(2.6, off(wH, .2), ...hN.map(h => off(h, .2)), ...(many ? [...cx2, bB2, ...wL3].map(o => off(o, .2)) : []), view([BX + .4, .4, -3.4], 38, 27, 15, 10), ...solo(ho), [sc, { a: 0 }, { l: .5 }], [Vv, { a: 0 }, { l: .5 }], [ho, cat(1, { bp: LP }, 2.4), { d: .15 }]);
  play(1.4, [ho, { A3: [0, 0, -HS * P] }], on(w27, .1), on(l6, .4)); stop('cat');
  // W_O: every output channel reads every channel of every head. Every line is one weight
  const net = (w, nIn, nOut, zi) => { const m = Math.max(...w.map(Math.abs)), r = []; for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let o = 0; o < nOut; o++) for (let i = 0; i < nIn; i++) r.push([t, b, i, 0, t, b, o, 0, w[o * nIn + i] / m, zi ? i / nIn : 0]); return r; };
  const LW = 18, wide = { tp: 2.3, bp: LW }, lk = (a, b, up = .5) => ({ O: [a.O[0], a.O[1] + up, a.O[2]], A0: a.A0, A1: a.A1, A2: a.A2, P: [b.O[0], b.O[1] - up, b.O[2]], B0: b.A0, B1: b.A1, B2: b.A2 });
  const lwo = new Links(net(D.p0.wo0, C, C), { C: [9, 1, 99, 9], ...lk(sheet(BX, 0, wide), sheet(BX, 6.5, wide)), w: 2.2, dr: 1, dl: 1.5, d: 0 }), dl = new Tensor([T, B, C], vec(b0.d1), { ...sheet(BX, 6.5, wide), C: [9, 1, 99, 9], tint: COL.blueB, vm: 1.6, rw: [0, 0, 1, 0], rl: 2 }, { name: 'dl' });
  const lWo = say('$W_O$', [BX + 5.6, 2.9, -2], RX, 1.6, { up: RY }), lWon = say('mixes the two heads: 6 × 6 lines, one per weight', [BX - 5.2, 7.7, .4], RZ, .66, { up: RY, c: COL.greyA });
  shape(['heads', 'B, T, C'], ['W_O', 'C, C'], ['result', 'B, T, C']);
  play(1.6, [ho, cat(0, wide)], off(l6, .3), off(w27, .3), view([BX + 1, 2.9, -3], 44, 17, 21, 13.6));
  set([lwo, { a: .75 }], [dl, { a: 1, r: 0 }]);
  play(2.8, [lwo, { d: 1 }, { l: .8, e: 'lin' }], [dl, { r: 1 }, { d: .5 }], on(lWo, .3, .3), on(lWon, .5)); stop('wo');
  // back to the stream: add
  const plus = new Label('+', { p: [4.7, Y0, 0], s: .11 }), w29 = say('attention output', [6.6, Y0 + 1, .4], RZ, .8, { up: RY, c: COL.blueB }), w29b = say('$x$ + attention( norm( $x$ ) )', [X0 - .5, Y0 + 1, .4], RZ, .8, { up: RY });
  const RES = [[4.4, 0, -3], 28, 22, pickB(20, 30), pickB(10, 23)];
  cap('Residual connection'); shape(['x', 'B, T, C'], ['attention', 'B, T, C']);
  play(.8, [lwo, { a: 0 }], [ho, { a: 0 }], off(lWo, .6), off(lWon, .6)); set([st, { a: .45 }]);
  play(2.4, [x, { b: 1 }], all4(dl), [dl, sheet(9, Y0)], view(...RES), [plus, { a: 1 }, { d: .7 }], on(w29, .5));
  const merge = (d, u, w, g) => {
    set([x, { ws: 0, wp: -.1, ww: .2, wc: [.5, .8, 1], wd: [0, 0, 1, 0] }]);
    play(1.4, [d, { O: [X0, Y0, 0], S: [.9, .9, .9] }, { e: 'in' }], [w, { p: [X0, Y0 + 1, .4] }, { e: 'in' }], off(w, .25, .7), [plus, { a: 0 }, { l: .4 }], view(pickB([.6, -.2, -2.6], [0, 0, -2.6]), 32, 25, pickB(13.5, 25), pickB(9, 22.5)));
    set([d, { a: 0 }], [x, { ws: .9 }]); play(1.2, [x, { u }], [x, { wp: 1.4 }, { e: 'out' }], on(g, .2)); set([x, { ws: 0 }]);
  };
  merge(dl, 2, w29, w29b); shape(['x', 'B, T, C']); stop('res1');

  // ===================================================== 8. feed-forward
  const zh = .8, FX = MX + 2, LF2 = 24, fw = { tp: 2.5, bp: LF2 }, near = { i: sheet(FX, 0, fw), h: sheet(FX, 7, { ...fw, zp: zh, z: (23 * zh - 5 * P) / 2 }), o: sheet(FX, 14, fw) };
  const hd = new Tensor([T, B, FF], [b0.hid, b0.act].map(a => vec(a, FF)), { ...near.h, S: [1, 1, zh * .86], vm: 1.8, C: [9, 1, 99, 9], tint: COL.gold, rw: [0, 0, 1, 0], rl: 3, ul: 1, uw: [0, 0, 1, 0] }, { name: 'hd' }), dm = new Tensor([T, B, C], vec(b0.d2), { ...near.o, C: [9, 1, 99, 9], tint: COL.blueB, vm: 1.6, rw: [0, 0, 1, 0], rl: 3 }, { name: 'dm' });
  const l1 = new Links(net(D.p0.w10, C, FF), { ...lk(near.i, near.h), w: 1.5, C: [9, 1, 99, 9], dl: 1, dr: 1, d: 0 }), l2 = new Links(net(D.p0.w20, FF, C), { ...lk(near.h, near.o), w: 1.5, C: [9, 1, 99, 9], dl: 1, dr: 1, d: 0 });
  const e0 = FX - 6.1, w30 = say('*layer norm*, again', [e0, 1, .4], RZ, .95, { up: RY }), w31 = say('hidden layer: 4 × 6 = 24 wide', [e0, 8, near.h.O[2]], RZ, .95, { up: RY, c: COL.gold }), w32 = say('ReLU: negatives become 0', [e0, 8, near.h.O[2]], RZ, .95, { up: RY, c: COL.gold }), w33 = say('back to 6', [e0, 15.1, .4], RZ, .95, { up: RY, c: COL.blueB }), w33b = say('every line is one weight, shared by all tokens', [FX - 5.6, -1.7, 1], RX, .5, { c: COL.greyA });
  set([xc, { ...sheet(0, Y0), C: [9, 1, 99, 9], u: 3, a: 1 }], [x, { b: .6 }]);
  cap('Layer normalization'); shape(['x', 'B, T, C']);
  play(2.4, off(w29b, .3), [xc, near.i], view([FX, -.2, -3], 46, 22, 18, 10.4), [st, { a: .16 }]);
  set([xc, { ws: .8, wp: -.1, ww: .1, wd: [0, 0, 1, 0], wc: [.7, .8, 1], ul: 3 }]);
  play(1.8, on(w30), [xc, { u: 4 }, { e: 'io' }], [xc, { wp: 1.2 }, { e: 'io' }]); set([xc, { ws: 0, wp: -1 }]); stop('ln2');
  cap('Feed forward'); shape(['x', 'B, T, C'], ['W_1', '4C, C'], ['hidden', 'B, T, 4C']);
  set([hd, { a: 1, r: 0 }], [l1, { a: .45 }]);
  play(3, [l1, { d: 1 }, { l: .8, e: 'lin' }], [hd, { r: 1 }, { d: .45 }], off(w30, .2), on(w31, .55), view([FX + .5, 2.9, -3], 52, 20, 28, 15.4, { port: [2, 0] }), on(w33b, .5)); stop('hid');
  shape(['hidden', 'B, T, 4C']);
  play(1.8, off(w31, .3), on(w32, .3), [hd, { u: 1 }], [l1, { a: .15 }], off(w33b, .3), view([FX + .5, 5.6, -2], 52, 26, 27, 13, { port: [3, 0] })); stop('relu');
  shape(['hidden', 'B, T, 4C'], ['W_2', 'C, 4C'], ['result', 'B, T, C']);
  set([dm, { a: 1, r: 0 }], [l2, { a: .45 }]);
  play(3, [l2, { d: 1 }, { l: .8, e: 'lin' }], [dm, { r: 1 }, { d: .45 }], [l1, { a: .3 }], off(w32, .3), on(w33, .55), view([FX, 6.6, -3], 50, 17, 30, 22)); stop('ffo');
  const w34 = say('feed-forward output', [6.6, Y0 + 1, .4], RZ, .8, { up: RY, c: COL.blueB }), w34b = say('$x$ + feed-forward( norm( $x$ ) )', [X0 - .5, Y0 + 1, .4], RZ, .74, { up: RY });
  cap('Residual connection'); shape(['x', 'B, T, C'], ['feed-forward', 'B, T, C']);
  play(.8, ...[xc, hd, l1, l2, w33].map(o => [o, { a: 0 }])); set([x, { b: 1 }], [st, { a: .45 }]);
  play(2.2, all4(dm), [dm, sheet(9, Y0)], view(...RES), [plus, { a: 1 }, { d: .7 }], on(w34, .5));
  merge(dm, 3, w34, w34b); shape(['x', 'B, T, C']); stop('res2');

  // ===================================================== 9. the whole model, standing in one tower, with every weight it has
  const TB = 200, Y = y => TB + y, SX = 12.5, bq = 1.1, e = (B - 1) * bq, HT = Math.max(15.4 + 2 * e, 13 + 3 * e), TOP = 2 * L * HT, XB = 25.5;
  const tw = (x, y, o = {}) => sheet(x, Y(y), { bp: bq, ...o }), S9 = { S: [.95, .95, .95] }, thin = { rw: [0, 0, 1, 0] };
  const Yn = [], sheets = [], boards = [], links = [], names = [];
  const nm = (txt, x, y, side, color, grp, s = .023) => { const l = new Label(txt[0] === '$' ? txt.slice(1) : `"${txt}"`, { p: [x, Y(y), .6], s, c: color }, side ? { anchor: side > 0 ? [0, .5] : [1, .5], ranchor: side > 0 ? [.5, 1] : [.5, 0], min: 11, cap: 1.9 * s / .023 } : { min: 11, cap: 1.9 * s / .023 }); names.push({ l, y, color, grp }); return l; };
  const GM = k => D.grad[k].reduce((a, v) => Math.max(a, Math.abs(v)), 0) || 1;
  const board = (key, nx, ny, x, y, idx, u, name, color) => {          // a matrix facing the viewer; its values step through training
    const st = [D.marks[0].p, D.grad, ...D.marks.slice(1).map(m => m.p)].map(p => (i, j) => p[key][idx(i, j)]);
    const w = new Tensor([nx, ny], st, { O: [x, Y(y), 0], A0: [u, 0, 0], A1: [0, -u, 0], S: [u * .9, u * .9, .4], pal: 0, vm: 1.2, uw: [.4, .4, 0, 0], ur: .2, ul: .6 }, { name: key, upright: true });
    boards.push({ w, y: y - (ny - 1) * u / 2, vg: GM(key) * .6 }); nm('$' + name, x - u * .5 - .5, y - (ny - 1) * u / 2, -1, color, 'w', .026); return w;
  };
  const lkT = (list, a, b, o = {}) => { const l = new Links(list, { O: a.O, A0: a.A0, A1: a.A1, A2: a.A2, P: b.O, B0: b.A0, B1: b.A1, B2: b.A2, pal: 1, tint: [.5, .7, .95], w: 1, qn: 12, qw: .2, qc: [.7, .9, 1], C: [9, 1, 99, 9], ...o }, { seg: o.Ta ? 18 : 1 }); links.push([l, o.al ?? .4]); return l; };
  const up = (p, dy) => ({ ...p, O: [p.O[0], p.O[1] + dy, p.O[2]] }), ordY = y => y / HT / 12, zq = .5;
  const col = (n, y, w = .4) => { const r = []; for (let t = 0; t < T; t++) for (let c = 0; c < n; c++) r.push([t, 0, c, 0, t, 0, c, 0, w, ordY(y)]); return r; };
  const mesh = (w, nI, nO, y) => { const m = Math.max(...w.map(Math.abs)), r = []; for (let t = 0; t < T; t++) for (let o = 0; o < nO; o++) for (let i = 0; i < nI; i++) r.push([t, 0, i, 0, t, 0, o, 0, w[o * nI + i] / m, ordY(y)]); return r; };
  for (let l = 0; l < L; l++) {
    const k = f.blocks[l], y0 = l * 2 * HT, y1 = y0 + HT, a1 = y0 + 2 + e, aB = a1 + 2.6, aT = aB + 3.8, dT = aT + 3 + e, n2T = y1 + 2 + e, hT = n2T + 3.6 + e, oT = hT + 3.6 + e, aw = .95;
    const s1 = tw(SX, a1), s2 = tw(SX, dT), s3 = tw(SX, n2T), s4 = tw(SX, hT, { zp: zq }), s5 = tw(SX, oT);
    const add = (d, v, p, x = {}) => { const o = new Tensor(d, v, { ...p, ...S9, ...x }, { name: 'tw' }); sheets.push(o); return o; };
    add([T, B, C], vec(k.n1.y), s1); add([T, B, C], vec(k.d1), s2, { tint: COL.blueB, vm: 1.6 }); add([T, B, C], vec(k.n2.y), s3); add([T, B, FF], vec(k.act, FF), s4, { S: [.95, .95, zq * .86], tint: COL.gold, vm: 1.8 }); add([T, B, C], vec(k.d2), s5, { tint: COL.blueB, vm: 1.6 });
    const at0 = SX - 5.3; add([T, T, B, H], (j, i, b, h) => k.att[sI(b, h, i, j)], { O: [at0, Y(aT), -.6], A0: [aw, 0, 0], A1: [0, -aw, 0], A2: [0, 0, -1.7], A3: [6.4, 0, 0] }, { S: [.88, .88, .5], head: 1, vm: .8 });
    const toA = []; for (let t = 0; t < T; t++) for (let h = 0; h < H; h++) for (let c = 0; c < HS; c++) toA.push([t, 0, h * HS + c, 0, t, 0, 0, h, .4, ordY(a1)]);
    const gA = y => ({ O: [at0, Y(y), -.6], A0: [aw, 0, 0], A1: [0, 0, 0], A2: [0, 0, 0] });
    const la = lkT(toA, up(s1, .6), gA(aB - .6)); la.to(0, 0, { B3: [6.4, 0, 0] });
    const lb = lkT(toA.map(r => [r[0], 0, 0, r[7], r[0], 0, r[2], 0, .4, ordY(aT)]), gA(aT + .6), up(s2, -e - .6)); lb.to(0, 0, { A3: [6.4, 0, 0], C: [9, 1, 99, 9] });
    lkT(mesh(D.p0['w1' + l], C, FF, n2T), up(s3, .6), up(s4, -e - .6), { pal: 0, w: 1.1, qc: [1, .85, .6] }); lkT(mesh(D.p0['w2' + l], FF, C, hT), up(s4, .6), up(s5, -e - .6), { pal: 0, w: 1.1, qc: [1, .85, .6] });
    for (const [yb, inn, out, ye] of [[y0, a1 - e, dT, y1], [y1, n2T - e, oT, y1 + HT]]) {
      lkT(col(C, yb - 1.5), tw(0, yb - 3), up(tw(SX, inn), -.6), { Ta: [0, 3, 0], Tb: [0, -3, 0] }); lkT(col(C, out), up(tw(SX, out), .6), tw(0, ye - .5), { Ta: [0, 3, 0], Tb: [0, -3, 0] });
    }
    const sq = (i, j) => j * C + i, u = .8;
    board('wq' + l, C, C, XB, y0 + 5, sq, u, 'W_Q', COL.yellow); board('wk' + l, C, C, XB, y0 + 11.6, sq, u, 'W_K', COL.teal); board('wv' + l, C, C, XB + 8.8, y0 + 5, sq, u, 'W_V', COL.redB); board('wo' + l, C, C, XB + 8.8, y0 + 11.6, sq, u, 'W_O', COL.white);
    board('w1' + l, FF, C, XB, y1 + 5, (i, j) => i * C + j, .52, 'W_1', COL.gold); board('w2' + l, FF, C, XB, y1 + 11, (i, j) => j * FF + i, .52, 'W_2', COL.gold);
    const bb = brace(`Block ${l + 1}`, [-5, Y(y0 - 1), 1], [-5, Y(y0 + 2 * HT - 2.5), 1], [-1, 0, 0], 1.3, 2.2, { min: 12 }); names.push({ l: bb, y: y0 + HT, color: COL.white, grp: 'block' });
    nm('layer norm', SX + 4.4, a1 - e / 2, 1, COL.greyB, 'fine', .02); nm('self-attention', SX + 6.6, (aB + aT) / 2, 1, COL.green, 'one'); nm('layer norm', SX + 4.4, n2T - e / 2, 1, COL.greyB, 'fine', .02); nm('feed forward', SX + 6.6, hT - e / 2, 1, COL.gold, 'one');
  }
  // foot and head
  const FT = -15, tA = -4.4, u8 = .8, xT = TOP + 2 + e, lT = xT + 5.4 + e, pT = lT + 4.4 + e, LO = [0, Y(pT + 8), 0];
  const hsh = (v, n, y, x = {}) => { const o = new Tensor([T, B, n], v, { ...tw(0, y), ...S9, ...x }, { name: 'hs' }); return o; };
  const xl = hsh([vec(f.xs[5]), vec(f.xf.y)], C, xT, { C: [9, 1, 99, 9] }), lg = hsh([vec(f.logits, V), vec(f.probs, V)], V, lT, { pal: 0, vm: 2, C: [9, 1, 99, 9], rw: [0, 0, 1, 0], rl: 2, ul: 1, uw: [0, 0, 1, 0] }), pr = hsh(vec(f.probs, V), V, pT, { tint: COL.blue, vm: .6 });
  const tkT = new Tensor([CTX, B], wid, { ...tw(0, FT, { z: 1.2 }), C: [T, 9, 9, 9], head: .85, hx: 1, vm: 1 }, { mode: 2, off: (t, b) => [0, 0, 0, b * 12 + t], name: 'tkT', upright: true });
  const row = (i, r) => r * C + i; board('wte', C, V, -9.6, tA, row, u8, '"token table"', COL.white); board('wpe', C, CTX, 5.6, tA, row, u8, '"position table"', PT); board('wu', C, V, XB, TOP + 7.4, row, u8, 'W_U', COL.white);
  for (const o of [names[names.length - 2], names[names.length - 3]]) Object.assign(o, { grp: 'foot' }); names[names.length - 2].l.opt.anchor = [0, .5]; names[names.length - 2].l.opt.ranchor = [.5, 1]; names[names.length - 2].l.to(0, 0, { p: [10.6, Y(tA - 2.8), .6] });
  const tab = (x, y) => ({ O: [x, Y(y), 0], A0: [0, 0, 0], A1: [0, 0, 0], A2: [u8, 0, 0] });
  for (const [x, k] of [[-9.6, 0], [5.6, 1]]) { lkT(col(C, FT, .35).filter(r => (r[2] + r[0] + k) % 2), { ...tw(0, FT + .6), A2: [0, 0, 0] }, tab(x, tA - 7 * u8 - .6), { Ta: [0, 2, 0], Tb: [0, -2, 0] }); lkT(col(C, tA, .35), tab(x, tA + .6), tw(0, -.5), { Ta: [0, 2, 0], Tb: [0, -2, 0] }); }
  const lu = lkT(mesh(D.p0.wu, C, V, xT), up(tw(0, xT), .6), up(tw(0, lT), -.6), { pal: 0, w: 2, dr: 1, dl: 1 }); links.pop();
  const lu2 = lkT(mesh(D.p0.wu, C, V, xT), up(tw(0, xT), .6), up(tw(0, lT), -e - .6), { pal: 0, w: 1.1 });
  lkT(col(V, lT), up(tw(0, lT), .6), up(tw(0, pT), -e - .6)); lkT(col(V, pT).map(r => [...r.slice(0, 4), 0, 0, 0, 0, .35, r[9]]), up(tw(0, pT), .6), { O: [LO[0], LO[1] - 2, LO[2] - 2], A0: [0, 0, 0], A1: [0, 0, 0], A2: [0, 0, 0] }, { tint: COL.yellowD });
  nm('tokens', -X0 + 1.2, FT - e / 2, 1, COL.white, 'foot'); nm('final norm', X0 - 2.6, xT - e / 2, -1, COL.white, 'arch'); nm('logits', -X0 + 1.4, lT - e / 2, 1, COL.white, 'arch'); nm('probabilities', X0 - 2.6, pT - e / 2, -1, COL.blue, 'arch'); nm('loss', 2.6, pT + 8, 1, COL.yellow, 'loss', .03);
  const lRS = say('*residual stream*', [0, Y(HT * 1), 1], RY, 2, { c: SB, anchor: .5, min: 10 }); names.push({ l: lRS, y: 1e3, color: SB, grp: 'stream' }); set([lRS, { a: 0, w: 1 }]);
  const lab = (gs, a, x) => names.filter(n => gs.includes(n.grp)).map(n => [n.l, { a }, x || {}]), LAB = ['w', 'one', 'fine', 'foot', 'arch', 'loss', 'stream', 'block'];
  const tower = (o, x = {}) => [...sheets.map(s => [s, { a: o ? 1 : 0 }, x]), ...boards.map(b => [b.w, { a: o ? 1 : 0 }, x]), ...links.map(([l, al]) => [l, { a: o * al }, x])];
  const sweep = q => links.map(([l]) => [l, { q }, { e: 'lin' }]);

  // ride through block 2
  cap('Stacked transformer blocks'); shape(['x', 'B, T, C']);
  const nearT = (y, w = 50, h = 32, x = {}) => view([15, Y(y), -2], 24, 9, w, h, x);
  set([st, { O: [X0 - .25, -200, .25] }], ...links.map(([l]) => [l, { q: 1.5, qs: 1.3 }]));
  play(3.4, [x, { ...tw(0, 2 * HT + e / 2 + .4) }], [st, { P: [X0 - .25, Y(TOP + .4), .25] }], off(w34b, .2), nearT(2 * HT), ...tower(1, { d: .35, l: .6 }));
  const wRd = say('the same again, with its own weights', [-4.4, Y(3 * HT), 1], RY, 1.1, { c: SB, anchor: .5 });
  set([st, { O: [X0 - .25, Y(-1), .25], fk: 4 }]);
  play(1.4, on(wRd), ...lab(['w', 'one'], .95)); 
  play(7, [x, { O: [X0, Y(TOP + e / 2 + .4), 0] }, { e: 'io' }], [x, { u: 5 }, { e: 'io' }], [cam, { p: [15, Y(TOP - 6), -2] }, { e: 'io' }], [wRd, { p: [-4.4, Y(TOP - 6), 1] }, { e: 'io' }], ...links.map(([l]) => [l, { q: 4.1 }, { e: 'io' }])); stop('stack');
  // everything at once
  const LEN = pT + 15 - (FT - e - 2), MID = (pT + 15 + FT - e - 2) / 2, WHOLE = (x = {}) => view([15.2, Y(MID), -1], 20, 5, 64, LEN, { fn: 1.7, ff: 9, roll: 1, port: [14, 30], ...x });
  const ls = new Tensor([1], D.marks.map(m => () => m.loss), { O: LO, S: [2.8, 2.8, 2.8], tint: COL.yellow, vm: 1 }, { name: 'ls', mode: 3, upright: true }), glow = new Label('', { p: LO, s: 11 }, { glow: true, color: COL.yellowD });
  const gone = [x, xl];
  cap('GPT, a decoder-only transformer'); shape(['ids', 'B, T'], ['x', 'B, T, C'], ['logits', 'B, T, vocab_size']);
  set([lg, { C: [9, 9, 99, 9] }], [xl, { C: [9, 9, 99, 9], u: 1 }]);
  play(3.4, WHOLE(), off(wRd, .2), [x, { a: 0 }, { l: .4 }], [st, { a: .35 }], ...[tkT, xl, lg, pr].map(o => [o, { a: 1 }, { d: .3 }]));
  play(1.6, ...lab(['foot'], .95, { l: .4 }), ...lab(['stream', 'arch'], .95, { d: .4, l: .4 }));
  play(1.4, ...names.filter(n => n.grp === 'block').map((n, i) => on(n.l, i * .35, .5))); stop('whole');

  // ===================================================== 10. final norm, unembedding, loss
  cap('Layer normalization'); shape(['x', 'B, T, C']);
  const allOff = (l = .3) => [...tower(0, { l }), ...lab(LAB, 0, { l }), [st, { a: .12 }, { l }]], fz = T4 => view([T4 ? 1 : 0, 0, 0], 0, 0, 1, 1);
  const wFN = say('*final layer norm*', [X0 - .5, Y(xT + 1), .4], RZ, .85, { up: RY }), wLG = say('*logits*: a score for each of the 8 words', [X0 - .5, Y(lT + 1), .4], RZ, .72, { up: RY }), t2 = many && say('text 1 of 4', [X0 - .5, Y(xT - 1.3), .6], RX, .6, { up: RY, c: [.78, .9, 1] });
  play(2.6, ...allOff(), [tkT, { a: 0 }, { l: .3 }], [lg, { a: 0 }, { l: .3 }], [pr, { a: 0 }, { l: .3 }], ...(many ? [[xl, { C: [9, 1, 99, 9] }]] : []), view([.4, Y(xT + 1.4), -3], 38, 24, 16, 11, { fn: 1.35, ff: 7, roll: 0 }));
  set([xl, { u: 0 }]); play(1.6, [xl, { u: 1 }], on(wFN, 0, .6), ...(many ? [on(t2, .3)] : [])); stop('fln');
  cap('Unembedding'); shape(['x', 'B, T, C'], ['W_U', 'vocab_size, C'], ['logits', 'B, T, vocab_size']);
  const wd = WORDS.map((w, v) => say(w, [-X0 + 1, Y(lT) - .2, -P * v], RX, .62, { c: COL.greyA })), wU = say('$W_U$', [-X0 + 2.4, Y((xT + lT - e) / 2 - .4), -1], RX, 1.1, { up: RY });
  set([lg, { a: 1, r: 0, u: 0, C: [9, 1, 99, 9] }], [lu, { a: .7, d: 0 }]);
  play(2.8, view([1, Y((xT + lT) / 2 + pickB(.2, -.3)), -3.6], 40, 20, 19, pickB(14, 17)), [lu, { d: 1 }, { l: .8, e: 'lin' }], [lg, { r: 1 }, { d: .4 }], off(wFN, .2), on(wLG, .45), on(wU, .3), ...wd.map((w, v) => on(w, .5 + .04 * v, .2))); stop('logits');
  // softmax, and the probability of the right word
  const at = (t, b) => D.tgt[b][t], SM = 'softmax: 8 scores become 8 probabilities', wSm = say(SM, [X0 - .5, Y(lT + 1), .4], RZ, .64, { up: RY, c: COL.blue }), zT = 2.4, LS = 2.7;
  const ty = new Tensor([T, B], (t, b) => D.tgt[b][t], { O: [X0, Y(lT + 1.3), zT], A1: [0, -LS, 0], C: [9, 1, 9, 9], head: .85, hx: 1, vm: 1, rl: 3, rw: [.7, .3, 0, 0], S: [1, 1, .5] }, { mode: 2, off: (t, b) => [0, 0, 0, 48 + at(t, b)], name: 'ty' });
  const tg = new Tensor([T, B], [(t, b) => f.ptarget[b * T + t], (t, b) => f.loss[b * T + t]], { O: [X0, Y(lT), 0], A1: [0, 0, 0], S: [1.03, 1.03, 1.03], C: [9, 1, 9, 9], tint: COL.yellow, vm: .8, k: 1, P: [X0, Y(lT + .1), zT], B0: [P, 0, 0], B1: [0, -LS, 0], Sb: [1, 1, .5], ml: 1.2, mw: [.6, .4, 0, 0], ul: 1.5, uw: [.6, .4, 0, 0] }, { name: 'tg', off: (t, b) => [0, 0, -P * at(t, b), 0] });
  const wN = say('the true next word', [X0 - .8, Y(lT + 1.1), zT], RX, .5, { anchor: 1 }), wN2 = say('its probability', [X0 - .8, Y(lT - .1), zT], RX, .5, { anchor: 1, c: COL.yellow });
  cap('Softmax'); shape(['probabilities', 'B, T, vocab_size']);
  play(1.6, [lu, { a: 0 }, { l: .5 }], [xl, { a: 0 }, { l: .5 }], off(wU, .3), ...(many ? [off(t2, .3)] : []), off(wLG, .3), view([.6, Y(lT - .2), -3], 38, 30, 17, 11), on(wSm, .4)); 
  play(1.8, [lg, { u: 1, pal: 1, tint: COL.blue, vm: .5 }]); wait(.4);
  cap('Training target'); shape(['probabilities', 'B, T, vocab_size'], ['targets', 'B, T']);
  set([ty, { a: 1, r: 0 }]); play(1.8, off(wSm, .2), [ty, { r: 1 }], view([-.6, Y(lT), -1], 28, 22, 17.5, 10.6), on(wN, .5));
  play(.8, [tg, { a: 1, hs: .8 }], [lg, { b: .4 }]); play(1.8, [tg, { m: 1 }], on(wN2, .5)); 
  set([tg, { O: [X0, Y(lT + .1), zT], A1: [0, -LS, 0], S: [1, 1, .5], m: 0, k: 0 }]); stop('target');
  const LM = [0, Y(lT + .7 - (B - 1) * LS / 2), zT], lp2 = say('loss = − ln $p$', [0, Y(lT + 2.6), zT], RX, .8, { anchor: .5, c: COL.yellow }), lls = say(`*average of the ${T * B} losses*`, [0, LM[1] + 2.1, 5], RX, .72, { anchor: .5, c: COL.yellow });
  cap('Cross-entropy loss'); shape(['targets', 'B, T'], ['loss', 'one number']);
  play(2, view([0, LM[1] + .4, zT], 12, 6, pickB(12.5, 18), pickB(7.6, 14.5)), [lg, { a: 0 }, { l: .5 }], ...wd.map(w => off(w, .3)), off(wN, .3), off(wN2, .3), ...(many ? [[ty, { C: [9, 4, 9, 9] }, { d: .3 }], [tg, { C: [9, 4, 9, 9], hs: 0 }, { d: .3 }]] : [[tg, { hs: 0 }]])); 
  play(1.6, [tg, { u: 1, vm: 5 }], on(lp2, 0, .6)); wait(.4);
  set([tg, { P: LM, B0: [0, 0, 0], B1: [0, 0, 0], Sb: [.9, .9, .9], ml: 2 }], [ls, { O: LM, S: [2, 2, 2], r: 0, a: 1 }], [glow, { p: LM, s: 8 }]);
  play(2, [ty, { a: 0 }, { l: .4 }], [tg, { m: 1 }, { e: 'io' }], off(lp2, .3), [ls, { r: 1 }, { d: .55 }], [glow, { a: .5 }, { d: .7 }], on(lls, .55)); set([tg, { a: 0 }]); stop('loss');

  // ===================================================== 11. backpropagation: real gradients, down the whole tower
  const hot = GRAD.map(v => Math.min(1, v * 1.15)), LG = ['w', 'one', 'foot', 'arch', 'block', 'loss'], gT = say('*← gradient*', [-3.1, Y(pT + 6), 1.5], RY, 1.7, { c: hot }), qY = y => y / HT;
  cap('Backpropagation'); shape(['loss', 'one number'], ['∂L/∂w', 'same shape as w']);
  for (const o of [lg, xl]) set([o, { C: [9, 9, 99, 9], b: 1, u: o === lg ? 0 : 1 }]); set([lg, { pal: 0, vm: 2 }], ...links.map(([l]) => [l, { qd: -1, q: qY(pT + 9), qc: GRAD, qs: 1.6, ql: .8, qw: .3 }]), [st, { qd: -1, q: 2.2, qc: GRAD, ql: .9, qs: 1, qw: .04 }]);
  play(3.4, WHOLE(), off(lls, .15), [ls, { O: LO, S: [2.8, 2.8, 2.8] }], [glow, { p: LO, s: 11 }], ...tower(1, { d: .25, l: .5 }), ...[tkT, xl, lg, pr].map(o => [o, { a: 1 }, { d: .3 }]), [st, { a: .35 }], ...lab([...LG, 'stream'], .95, { d: .55 })); stop('bwhole');
  let yN = pT + 9; const inv = v => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; m * m * (3 - 2 * m) < v ? a = m : b = m; } return a; };
  const NW = [50, 34], back = (y, dur, aim, ...ex) => {
    const hit = v => Math.min(.86, inv((yN - v) / (yN - y))), cross = v => v <= yN && v > y;
    play(dur, ...links.map(([l]) => [l, { q: qY(y) }, { e: 'io' }]), [st, { q: 1 - (TOP - y) / (TOP + 1) + (y > TOP ? .1 : 0) }, { e: 'io' }], [gT, { p: [-3.1, Y(y - 1.5), 1.5] }, { e: 'io' }],
      ...boards.filter(b => cross(b.y)).flatMap(b => [[b.w, { u: 1, pal: 1, tint: GRAD, vm: b.vg }, { d: hit(b.y), l: .14 }]]), ...names.filter(n => cross(n.y)).map(n => [n.l, { c: hot }, { d: hit(n.y), l: .1 }]), ...(aim ? [[cam, { p: [14, Y(aim), -2] }, { e: 'io' }]] : []), ...ex); yN = y;
  };
  play(2.4, view([14, Y(pT - 1), -2], 22, 7, NW[0], NW[1], { fn: 1.5, ff: 8, roll: 1, port: [16, 0] }), on(gT, .5));
  back(lT + 1, 2.4); stop('b1');
  back(TOP + .5, 2.6, TOP); stop('b2');
  back(3 * HT + 1, 3, 3.4 * HT); stop('b3'); back(2 * HT, 3, 2.6 * HT); stop('b4'); back(.5, 5, .8 * HT); stop('b5'); back(FT - 3, 3, -3, off(gT, .25, .5)); stop('b6');
  const sideT = (m, x, h, c) => say(m, [x, Y(MID), .5], RY, h, { c, anchor: .5, min: 12 }), XT = -17, w48 = sideT(`every one of the ${D.nParams} weights now has a gradient`, XT, 2.4, hot);
  const W2 = () => WHOLE({ p: [12.2, Y(MID), -1], w: 72 });
  play(3.2, W2(), on(w48, .5)); stop('gall');
  cap('Gradient descent'); shape(['w', 'any shape'], ['∂L/∂w', 'same shape as w']);
  const cool = names.map(n => [n.l, { c: n.color }]), wUp = (k, x) => boards.map(b => [b.w, { u: k, pal: 0, vm: 1.2 }, x || {}]);
  // one matrix up close: old weights - step x gradient = new weights, all 36 numbers
  const EY = -90, eq = (v, X, o) => new Tensor([C, C], (i, j) => v[j * C + i], { O: [X - 2.5 * P, Y(EY + 2.5 * P), 0], rw: [.3, .7, 0, 0], rl: 2, vm: 1.2, ...o }, { name: 'eq' }), GAP = 10.4, gq = D.grad.wq0, e1 = eq(D.p0.wq0, -GAP, { pal: 0 }), e2 = eq(gq, 0, { tint: GRAD, vm: GM('wq0') * .6 }), e3 = eq(D.p1.wq0, GAP, { pal: 0 });
  const eT = (m, X, y, h, c) => say(m, [X, Y(EY + y), .6], RX, h, { anchor: .5, c }), eqs = [eT('$W_Q$ now', -GAP, 4.4, .95, COL.yellow), eT('−', -GAP / 2 - .75, -.35, 1.1), eT(`${D.LR}`, -GAP / 2 + .55, -.3, .8), eT('its gradient', 0, 4.4, .95, hot), eT('=', GAP / 2, -.35, 1.1), eT('$W_Q$ after one step', GAP, 4.4, .95, COL.yellow), eT(`step size $η$ = ${D.LR}`, 0, -5.4, .8, COL.greyA)];
  play(3, off(w48, .2), ...allOff(), ...[tkT, xl, lg, pr, ls, glow].map(o => [o, { a: 0 }, { l: .3 }]), view([0, Y(EY - .2), 0], 7, 7, 34, 14, { fn: 1.35, ff: 7, roll: 0 })); set([e1, { a: 1, r: 0 }], [e2, { a: 1, r: 0 }], [e3, { a: 1, r: 0 }]);
  play(1.4, [e1, { r: 1 }], on(eqs[0], .2)); play(1.4, on(eqs[1], 0, .3), on(eqs[2], .15, .3), [e2, { r: 1 }, { d: .2 }], on(eqs[3], .4), on(eqs[6], .5)); play(1.6, on(eqs[4], 0, .3), [e3, { r: 1 }, { d: .15 }], on(eqs[5], .4)); stop('step');
  set(...cool, ...links.map(([l]) => [l, { ql: 0, qs: 0 }]), [st, { ql: 0, qs: 0 }], ...wUp(2));

  // ===================================================== 12. train: every number on screen is the real model after that many steps
  cap('Training loop'); shape(['ids', 'B, T'], ['logits', 'B, T, vocab_size'], ['loss', 'one number']);
  const N = [1, ...D.MARKS], qT = qY(pT + 10), qB = qY(FT - 3), cnt = N.map(n => new Label(`"${n} step${n > 1 ? 's' : ''}"`, { p: [-9.6, LO[1], 0], s: .034, c: COL.yellow }, { anchor: [.6, .5], ranchor: [.75, 0], min: 12, cap: 3 })), fF = sideT('*forward →*', XT, 2.8, SB), fB = sideT('*← backward*', XT, 2.8, hot);
  const lossL = names.find(n => n.grp === 'loss').l;
  set([fF, { w: 1, a: 0 }], [fB, { w: 1, a: 0 }], [ls, { S: [4.6, 4.6, 4.6] }], [glow, { s: 15 }], [lossL, { p: [3.7, LO[1], .6] }]); play(3, W2(), ...[e1, e2, e3].map(o => [o, { a: 0 }, { l: .3 }]), ...eqs.map(o => off(o, .25)), ...tower(1, { d: .3, l: .5 }), ...[tkT, xl, lg, pr, ls].map(o => [o, { a: 1 }, { d: .3 }]), [glow, { a: .55 }, { d: .3 }], [st, { a: .35 }], ...lab([...LG, 'stream'], .95, { d: .55 }));
  // each time the loss drops, an arrow falls from the step count towards it, and its glow shrinks a little
  const drop = new Label('', { p: [-6.1, LO[1], 1], s: .036, c: COL.yellow }, { arrow: true, min: 13, cap: 2.2, side: 4.7 }), fall = at => { drop.to(at, 0, { dy: -.3 }); drop.to(at, .22, { a: .95 }); drop.to(at, 1.15, { dy: .3 }, 'out'); drop.to(at + .5, .65, { a: 0 }); };
  N.forEach((n, i) => {
    const d = 1.8 * .86 ** i, k = i + 1;
    set(...links.map(([l]) => [l, { qd: 1, q: qB, qc: [.7, .9, 1], qs: 1.4 }]), [st, { qd: 1 }], [fF, { p: [XT, Y(FT + 8), .5] }]);
    fall(film.now + .7 * d);
    play(d, [glow, { a: .95 }, { d: .68, l: .1 }], [glow, { a: .55, s: 15 - 1.2 * k }, { d: .8, l: .2 }], [fF, { a: 1 }, { l: .15 }], [fF, { p: [XT, Y(pT - 6), .5] }, { e: 'lin' }], [fF, { a: 0 }, { d: .85 }], ...sweep(qT), ...(i ? [[cnt[i - 1], { a: 0 }, { d: .6, l: .1 }]] : []), [cnt[i], { a: 1 }, { d: .72, l: .15 }], [ls, { u: k }, { d: .7, l: .3 }]);
    if (i === N.length - 1) return;
    set(...links.map(([l]) => [l, { qd: -1, q: qT, qc: GRAD }]), [st, { qd: -1 }], [fB, { p: [XT, Y(pT - 6), .5] }]);
    play(d, [fB, { a: 1 }, { l: .15 }], [fB, { p: [XT, Y(FT + 8), .5] }, { e: 'lin' }], [fB, { a: 0 }, { d: .85 }], ...sweep(qB), ...wUp(k + 2, { d: .2, l: .8 }));
  });
  const w50 = sideT(`real training: the loss falls from ${D.marks[0].loss.toFixed(2)} to ${D.marks[D.marks.length - 1].loss.toFixed(2)}`, XT, 2.6, COL.yellow); set([st, { qd: 1 }]); play(1.4, on(w50)); stop('loop');

  // ===================================================== 13. generation with the trained toy
  const gO = n => X0 - (n - 5) / 2 * P, story = [...D.inp[0]], GT = new Tensor([CTX, 1], t => D.TEXTS[0][t], { O: [gO(5), Y(FT), 1.2], C: [5, 9, 9, 9], head: .85, hx: 1, vm: 1 }, { mode: 2, off: t => [0, 0, 0, 48 + D.TEXTS[0][t]], name: 'GT' }), wPr = say('*the prompt*', [X0 - .5, Y(FT + 1.1), 1.7], RX, .8, { up: RY }), FV = (n = 5) => view([0, Y(FT + .4), 0], 18, 12, 15 + n - 5, 9.4, { fn: 1.35, ff: 7, roll: 0 });
  cap('Autoregressive generation'); shape(['ids', 'T']);
  play(3, ...allOff(), off(w50, .2), ...[ls, glow, cnt[N.length - 1], xl, lg, pr, tkT].map(o => [o, { a: 0 }, { l: .3 }]), FV(), [GT, { a: 1 }, { d: .3 }], on(wPr, .6)); set([st, { a: 0 }]); stop('prompt');
  const PY = TOP + 10;
  let prev = wPr;
  D.gens.forEach((g, s) => {
    const n = 5 + s, slow = !s, k = slow ? 1 : .62, nt = n, last = (nt - 1), lz = v => g.logits[last * V + v], pz = v => g.probs[last * V + v], pick = D.TEXTS[0][n], y0 = PY + 3.5 * P, ox = gO(n);
    const gx = new Tensor([n, 1, C], [...g.xs, g.xf.y].map(a => (t, b, c) => a[t * C + c]), { O: [ox, Y(FT + 1), 0], r: 0 }, { name: 'gx' + s });
    const wTh = say('through the whole trained model', [ox - 1.6, Y(0), 1], RY, 1, { c: SB, anchor: .5 }), wLt = say('*only the last token matters now*', [-ox - .5, Y(TOP + 1.6), .6], RZ, .62, { up: RY, c: COL.yellow });
    shape(['x', 'T, C']);
    set([gx, { a: 1 }], ...links.map(([l]) => [l, { qd: 1, q: qB, qc: [.7, .9, 1], qs: 1.4 }]));
    play(1.2 * k, off(prev, .4), [gx, { r: 1 }], view([5, Y(-4), -2], 26, 10, 34, 25), ...tower(1, { d: .4 }), [st, { a: .4 }]);
    play(slow ? 6 : 3, [gx, { O: [ox, Y(TOP + .5), 0] }, { e: 'io' }], [gx, { u: 5 }, { e: 'io' }], [GT, { a: 0 }, { l: .2 }], [cam, { p: [5, Y(TOP - 2), -2] }, { e: 'io' }], on(wTh, .05, .25), [wTh, { p: [ox - 1.6, Y(TOP - 4), 1] }, { e: 'io' }], ...links.map(([l]) => [l, { q: 4.2 }, { e: 'io' }]));
    set([gx, { H0: [last, 0, 0, 0], H1: [last, 0, 99, 9] }]);
    play(1.4 * k, ...tower(0, { l: .5 }), [st, { a: 0 }, { l: .5 }], off(wTh, .3), [gx, { u: 6 }], [gx, { dim: .2, hs: .6 }], on(wLt, .3), view([.4, Y(TOP + .4), -3], 34, 25, 14 + s, 9)); if (slow) stop('last');
    // eight scores, eight probabilities, one sample
    const pl = new Tensor([1, V], [(i, v) => lz(v), (i, v) => pz(v)], { O: [-1, Y(y0), 0], S: [1.5, 1, 1], tint: COL.white, vm: 5, uw: [0, 1, 0, 0], ul: 2 }, { name: 'pl' + s }), wl = WORDS.map((w, v) => new Label(`"${w}"`, { p: [-2.4, Y(y0 - P * v), 0], s: .72 }, { world: true, anchor: [1, .5] }));
    const big = (m, dy, c) => say(m, [2.2, Y(y0 - 3.2 * P - dy), 0], RX, .84, { c }), hL = say('logit', [-1.7, Y(y0 + 1.05), 0], RX, .62), hP = say('probability', [-1.7, Y(y0 + 1.05), 0], RX, .62, { c: COL.blue }), w1 = [big('*a score for every*', 0, COL.white), big('*possible next word*', 1.2, COL.white)], w3 = [big('*sample*', 0, COL.yellow), big('from this distribution', 1.2, COL.yellow)], w4 = say('← this one', [.15 + 7 * pz(pick), Y(y0 - P * pick - .2), 0], RX, .72, { c: COL.yellow });
    cap('Logits'); shape(['logits', 'vocab_size']);
    play(1.6 * k, off(wLt, .3), [gx, { a: 0 }, { l: .5 }], view([1.4, Y(PY + .3), 0], 12, 4, 17, 12.6, { port: [4, 0] }), [pl, { a: 1 }, { d: .3 }], ...wl.map((l, i) => [l, { a: .9 }, { d: .3 + .05 * i, l: .3 }]), on(hL, .5), on(w1[0], .4, .4), on(w1[1], .6)); if (slow) stop('glogit');
    cap('Softmax'); shape(['probabilities', 'vocab_size']);
    play(1.8 * k, off(hL, .3), on(hP, .3), ...w1.map(w => off(w, .3)), [pl, { u: 1, vm: .5, tint: COL.blue }, { l: .8 }], [pl, { E: [7, 0, 0] }, { d: .35, l: .65 }]); if (slow) stop('gsoft');
    cap('Sampling'); set([pl, { H0: [0, 0, 0, 0], H1: [0, 0, 0, 0] }]);
    play(1.7 * k, on(w3[0], .2, .25), on(w3[1], .35, .35), on(w4, .75), [pl, { hs: 1, dim: .5 }, { l: .15 }], [pl, { H0: [0, pick, 0, 0], H1: [0, pick, 0, 0] }, { e: 'out' }], ...wl.map((l, i) => [l, { a: i === pick ? 1 : .3 }, { d: .6 }])); if (slow) stop('gsamp');
    cap('Autoregressive generation'); shape(['ids', 'T + 1']);
    const end = ox + n * P, tN = new Tensor([1], () => pick, { O: [-3.4, Y(y0 - P * pick), 0], head: 0, tint: COL.yellow, vm: 1 }, { mode: 2, off: () => [0, 0, 0, 48 + pick], name: 'tN' + s }), wAp = say(slow ? '*append, and go again*' : '*append*', [end + .5, Y(FT + 1.1), 1.7], RX, .75, { up: RY, anchor: 1, c: COL.yellow });
    set([GT, { O: [ox, Y(FT), 1.2], C: [n, 9, 9, 9] }]);
    play(.5 * k, [tN, { a: 1 }]);
    play(2.4 * k, [tN, { O: [end, Y(FT), 1.2] }], FV(n + 1), ...[pl, ...wl, hP, ...w3, w4].map(o => [o, { a: 0 }, { l: .3 }]), on(wAp, .65), [GT, { a: 1 }, { d: .3 }]);
    set([GT, { C: [n + 1, 9, 9, 9] }], [tN, { a: 0 }]);
    play(.7 * k, [GT, { O: [gO(n + 1), Y(FT), 1.2] }], [wAp, { p: [end + .5 - P / 2, Y(FT + 1.1), 1.7] }]); prev = wAp; if (slow) stop('gapp');
  });
  stop('end'); cap('');
  play(1.6, [GT, { a: 0 }], [prev, { a: 0 }]);

  // ===================================================== the opening: the whole model, laid out. Written last, because everything
  // in it is built by now; main.js shows this part first, then the film from its start.
  film.introAt = film.now;
  cap('GPT, a decoder-only transformer'); shape(['ids', 'B, T'], ['x', 'B, T, C'], ['logits', 'B, T, vocab_size']);
  set(WHOLE(), ...wUp(0), [xl, { u: 1, b: 1, C: [9, 9, 99, 9] }], [lg, { u: 0, b: 1, pal: 0, vm: 2, C: [9, 9, 99, 9] }], [ls, { u: 0, S: [2.8, 2.8, 2.8] }], [glow, { s: 11 }], [lossL, { p: [2.6, LO[1], .6] }], ...links.map(([l]) => [l, { qd: 1, q: qB, qc: [.7, .9, 1], qs: 1.4 }]));
  const ALLN = [...LG, 'stream'];
  play(3.6, ...sweep(qT), [tkT, { a: 1 }, { l: .3 }], [st, { a: .35 }, { d: .1, l: .4 }], ...tower(1, { d: .1, l: .4 }), ...[xl, lg, pr].map((o, i) => [o, { a: 1 }, { d: .2 + .05 * i, l: .35 }]), [ls, { a: 1 }, { d: .4, l: .25 }], [glow, { a: .55 }, { d: .4, l: .3 }], ...ALLN.flatMap((g, i) => lab([g], .95, { d: .35 + .05 * i, l: .3 })));
  stop('over');
  // and down to the tokens at its foot, which is where the film starts
  play(3, ...lab(ALLN, 0, { l: .25 }), [st, { a: 0 }, { d: .3, l: .4 }], ...tower(0, { d: .3, l: .4 }), ...[xl, lg, pr, ls, glow].map(o => [o, { a: 0 }, { l: .4 }]), view([0, Y(FT) - YI + .5, 0], 0, 0, 12, pickB(4.6, 8.2), { fn: 1.35, ff: 7, roll: 0 }));
  play(.6, [tkT, { a: 0 }]);
  return film;
}
