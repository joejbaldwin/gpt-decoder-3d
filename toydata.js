// The toy preset: a complete GPT small enough to show every number it has.
// 8-word vocabulary, 5 tokens per text, 6 channels, 2 heads of 3, 24 hidden units, 2 blocks.
// Nothing here is a stand-in: the forward pass, the gradients, the training and the
// predictions are all computed below, in the browser, from a fixed random seed.
export const WORDS = ['our', 'parting', 'night', 'is', 'such', 'sweet', 'sorrow', '.'];
const T = 5, C = 6, H = 2, HS = 3, L = 2, FF = 24, V = 8, CTX = 8;
const STORY = 'our parting is such sweet sorrow . our night is sweet . our parting is our sorrow . such is our night .'.split(' ').map(w => WORDS.indexOf(w));
// five words in, and the words that follow them
const TEXTS = ['our parting is such sweet sorrow . our', 'sorrow . our night is sweet . our', 'parting is our sorrow . such is our', 'such is our night . our parting is'].map(s => s.split(' ').map(w => WORDS.indexOf(w)));

export function toyData(B, seed = 18) {
  let s = seed, spare = null;
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const gauss = () => { if (spare !== null) { const g = spare; spare = null; return g; } const r = Math.sqrt(-2 * Math.log(rnd() + 1e-12)), a = 6.283185307 * rnd(); spare = r * Math.sin(a); return r * Math.cos(a); };
  const randn = (n, sd) => Float64Array.from({ length: n }, () => sd * gauss());

  // ---- the parameters. A matrix [out][in] is stored row by row; each row makes one output channel
  const init = () => {
    const p = { wte: randn(V * C, .8), wpe: randn(CTX * C, .45), wu: randn(V * C, .45) };
    for (let l = 0; l < L; l++) Object.assign(p, { ['wq' + l]: randn(C * C, .6), ['wk' + l]: randn(C * C, .6), ['wv' + l]: randn(C * C, .5), ['wo' + l]: randn(C * C, .4), ['w1' + l]: randn(FF * C, .45), ['w2' + l]: randn(C * FF, .2) });
    return p;
  };
  // y[n][o] = sum_i w[o][i] x[n][i]; bw() adds the gradient of w and returns the gradient of x
  const mul = (x, w, inp, out) => { const n = x.length / inp, y = new Float64Array(n * out); for (let a = 0; a < n; a++) for (let o = 0; o < out; o++) { let v = 0; for (let i = 0; i < inp; i++) v += w[o * inp + i] * x[a * inp + i]; y[a * out + o] = v; } return y; };
  const bw = (x, w, g, gw, inp, out) => { const n = x.length / inp, gx = new Float64Array(x.length); for (let a = 0; a < n; a++) for (let o = 0; o < out; o++) { const e = g[a * out + o]; if (e) for (let i = 0; i < inp; i++) { gw[o * inp + i] += e * x[a * inp + i]; gx[a * inp + i] += e * w[o * inp + i]; } } return gx; };
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const norm = x => { const y = new Float64Array(x.length), mu = [], sd = []; for (let n = 0; n < x.length / C; n++) { let m = 0, v = 0; for (let c = 0; c < C; c++) m += x[n * C + c] / C; for (let c = 0; c < C; c++) v += (x[n * C + c] - m) ** 2 / C; v = Math.sqrt(v + 1e-5); mu.push(m); sd.push(v); for (let c = 0; c < C; c++) y[n * C + c] = (x[n * C + c] - m) / v; } return { y, mu, sd }; };
  const bnorm = ({ y, sd }, g) => { const o = new Float64Array(g.length); for (let n = 0; n < g.length / C; n++) { let m = 0, d = 0; for (let c = 0; c < C; c++) { m += g[n * C + c] / C; d += g[n * C + c] * y[n * C + c] / C; } for (let c = 0; c < C; c++) o[n * C + c] = (g[n * C + c] - m - y[n * C + c] * d) / sd[n]; } return o; };

  // texts: rows of word ids, all the same length; targets: the word after each of them
  const forward = (p, texts, targets) => {
    const nb = texts.length, nt = texts[0].length, N = nb * nt, f = { nb, nt, blocks: [] };
    f.tok = new Float64Array(N * C); f.pos = new Float64Array(N * C);
    texts.forEach((r, b) => r.forEach((id, t) => { for (let c = 0; c < C; c++) { f.tok[(b * nt + t) * C + c] = p.wte[id * C + c]; f.pos[(b * nt + t) * C + c] = p.wpe[t * C + c]; } }));
    let x = add(f.tok, f.pos); f.xs = [f.tok, x];
    for (let l = 0; l < L; l++) {
      const k = { x, n1: norm(x) }, n = k.n1.y; k.q = mul(n, p['wq' + l], C, C); k.k = mul(n, p['wk' + l], C, C); k.v = mul(n, p['wv' + l], C, C);
      const S = nb * H * nt * nt; k.raw = new Float64Array(S); k.scaled = new Float64Array(S); k.masked = new Float64Array(S); k.att = new Float64Array(S); k.heads = new Float64Array(N * C);
      for (let b = 0; b < nb; b++) for (let h = 0; h < H; h++) for (let i = 0; i < nt; i++) {
        const at = ((b * H + h) * nt + i) * nt; let z = 0;
        for (let j = 0; j < nt; j++) { let a = 0; for (let c = 0; c < HS; c++) a += k.q[(b * nt + i) * C + h * HS + c] * k.k[(b * nt + j) * C + h * HS + c]; k.raw[at + j] = a; k.scaled[at + j] = a / Math.sqrt(HS); k.masked[at + j] = j > i ? -1e9 : a / Math.sqrt(HS); if (j <= i) z += Math.exp(a / Math.sqrt(HS)); }
        for (let j = 0; j <= i; j++) { const w = k.att[at + j] = Math.exp(k.scaled[at + j]) / z; for (let c = 0; c < HS; c++) k.heads[(b * nt + i) * C + h * HS + c] += w * k.v[(b * nt + j) * C + h * HS + c]; }
      }
      k.d1 = mul(k.heads, p['wo' + l], C, C); k.x2 = add(x, k.d1); k.n2 = norm(k.x2); k.hid = mul(k.n2.y, p['w1' + l], C, FF); k.act = k.hid.map(a => Math.max(0, a)); k.d2 = mul(k.act, p['w2' + l], FF, C);
      x = add(k.x2, k.d2); f.xs.push(k.x2, x); f.blocks.push(k);
    }
    f.xf = norm(x); f.logits = mul(f.xf.y, p.wu, C, V); f.probs = new Float64Array(N * V); f.loss = new Float64Array(N); f.ptarget = new Float64Array(N);
    for (let n = 0; n < N; n++) { let z = 0; for (let v = 0; v < V; v++) z += Math.exp(f.logits[n * V + v]); for (let v = 0; v < V; v++) f.probs[n * V + v] = Math.exp(f.logits[n * V + v]) / z; if (targets) { f.ptarget[n] = f.probs[n * V + targets[Math.floor(n / nt)][n % nt]]; f.loss[n] = -Math.log(f.ptarget[n]); } }
    f.mean = f.loss.reduce((a, b) => a + b, 0) / N; return f;
  };
  const backward = (p, f, texts, targets) => {
    const { nb, nt } = f, N = nb * nt, g = {}; for (const k in p) g[k] = new Float64Array(p[k].length);
    const e = f.probs.map((v, i) => { const n = Math.floor(i / V); return (v - (targets[Math.floor(n / nt)][n % nt] === i % V ? 1 : 0)) / N; });
    let gx = bnorm(f.xf, bw(f.xf.y, p.wu, e, g.wu, C, V));
    for (let l = L - 1; l >= 0; l--) {
      const k = f.blocks[l];
      const ga = bw(k.act, p['w2' + l], gx, g['w2' + l], FF, C).map((v, i) => k.hid[i] > 0 ? v : 0);
      gx = add(gx, bnorm(k.n2, bw(k.n2.y, p['w1' + l], ga, g['w1' + l], C, FF)));
      const gh = bw(k.heads, p['wo' + l], gx, g['wo' + l], C, C), gq = new Float64Array(N * C), gk = new Float64Array(N * C), gv = new Float64Array(N * C);
      for (let b = 0; b < nb; b++) for (let h = 0; h < H; h++) for (let i = 0; i < nt; i++) {
        const at = ((b * H + h) * nt + i) * nt, da = []; let m = 0;
        for (let j = 0; j <= i; j++) { let d = 0; for (let c = 0; c < HS; c++) { const q = gh[(b * nt + i) * C + h * HS + c]; d += q * k.v[(b * nt + j) * C + h * HS + c]; gv[(b * nt + j) * C + h * HS + c] += k.att[at + j] * q; } da.push(d); m += d * k.att[at + j]; }
        for (let j = 0; j <= i; j++) { const ds = k.att[at + j] * (da[j] - m) / Math.sqrt(HS); for (let c = 0; c < HS; c++) { gq[(b * nt + i) * C + h * HS + c] += ds * k.k[(b * nt + j) * C + h * HS + c]; gk[(b * nt + j) * C + h * HS + c] += ds * k.q[(b * nt + i) * C + h * HS + c]; } }
      }
      gx = add(gx, bnorm(k.n1, add(add(bw(k.n1.y, p['wq' + l], gq, g['wq' + l], C, C), bw(k.n1.y, p['wk' + l], gk, g['wk' + l], C, C)), bw(k.n1.y, p['wv' + l], gv, g['wv' + l], C, C))));
    }
    texts.forEach((r, b) => r.forEach((id, t) => { for (let c = 0; c < C; c++) { const v = gx[(b * nt + t) * C + c]; g.wte[id * C + c] += v; g.wpe[t * C + c] += v; } }));
    return g;
  };

  // ---- one training step on the texts on screen
  const texts = TEXTS.slice(0, B), inp = texts.map(r => r.slice(0, T)), tgt = texts.map(r => r.slice(1, T + 1)), LR = .5;
  const p0 = init(), f = forward(p0, inp, tgt), grad = backward(p0, f, inp, tgt);
  const step = (p, g, lr) => { const o = {}; for (const k in p) o[k] = p[k].map((v, i) => v - lr * g[k][i]); return o; };
  const p1 = step(p0, grad, LR);
  // ---- train for real: random five- to seven-word windows of the story, B at a time
  const MARKS = [10, 40, 120, 300, 700], marks = [{ p: p0, loss: f.mean }, { p: p1, loss: forward(p1, inp, tgt).mean }];
  for (let i = 1, p = p1; i <= MARKS[4]; i++) {
    const w = Array.from({ length: B }, () => { const o = Math.floor(rnd() * STORY.length); return Array.from({ length: 8 }, (_, j) => STORY[(o + j) % STORY.length]); }), x = w.map(r => r.slice(0, 7)), y = w.map(r => r.slice(1));
    p = step(p, backward(p, forward(p, x, y), x, y), i < 500 ? .3 : .1);
    if (MARKS.includes(i)) marks.push({ p, loss: forward(p, inp, tgt).mean });
  }
  const pT = marks[marks.length - 1].p, gens = [5, 6].map(n => forward(pT, texts.map(r => r.slice(0, n))));
  const nParams = Object.values(p0).reduce((a, m) => a + m.length, 0);
  return { nParams, B, T, C, H, HS, L, FF, V, CTX, LR, WORDS, TEXTS: texts, STORY, rnd, gauss, randn, forward, backward, step, inp, tgt, p0, p1, f, grad, marks, MARKS, gens };
}
