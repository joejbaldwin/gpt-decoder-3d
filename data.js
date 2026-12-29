// All numbers in the walkthrough. Block 1 is a genuine forward pass at full width
// (384 channels, 6 heads of 64, 1536 hidden units) with random weights, so every
// product and sum on screen adds up. Blocks 2-6 and the gradients are stand-ins.
export function fullData(B) {
  const T = 8, C = 384, H = 6, HS = 64, L = 6, FF = 1536, V = 50257, CTX = 256;

  // tiktoken "gpt2" encoding, four snippets of Shakespeare: 8 inputs, then what follows
  const TOK = [
    [[10248,'Good'],[1755,' night'],[0,'!'],[2142,' Part'],[278,'ing'],[318,' is'],[884,' such'],[6029,' sweet'],[24140,' sorrow'],[13,'.'],[198,'\n'],[32,'A']],
    [[32,'A'],[8223,' horse'],[0,'!'],[257,' a'],[8223,' horse'],[0,'!'],[616,' my'],[13239,' kingdom'],[329,' for'],[257,' a'],[8223,' horse'],[0,'!']],
    [[2061,'What'],[318,' is'],[262,' the'],[1748,' city'],[475,' but'],[262,' the'],[661,' people'],[30,'?'],[198,'\n'],[198,'\n'],[34,'C'],[34100,'itizens']],
    [[2514,'To'],[307,' be'],[11,','],[393,' or'],[407,' not'],[284,' to'],[307,' be'],[11,','],[326,' that'],[318,' is'],[262,' the'],[1808,' question']],
  ];

  let s = 1337;
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let spare = null;
  const gauss = () => {
    if (spare !== null) { const g = spare; spare = null; return g; }
    const r = Math.sqrt(-2 * Math.log(rnd() + 1e-12)), a = 6.283185307 * rnd();
    spare = r * Math.sin(a); return r * Math.cos(a);
  };
  const randn = (n, sd = 1, mu = 0) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = mu + sd * gauss(); return a; };

  // ---- embeddings -------------------------------------------------------------
  const used = [...new Set(TOK.flatMap(r => r.slice(0, 8).map(t => t[0])))];
  const filler = [1, 2, 3, 13, 290, 922, 1204, 3288, 6100, 15496, 27461, 31373, 40000, 50256];
  const ROWS = [...used, ...filler].sort((a, b) => a - b);
  const R = ROWS.length;
  const rowOf = (b, t) => ROWS.indexOf(TOK[b][t][0]);

  const wte = randn(R * C, .85);             // [row][c]
  const wpe = randn(CTX * C, .5);            // [pos][c]
  // learned rows end up with different scales and offsets: gives LayerNorm something to do
  for (let r = 0; r < R; r++) { const k = .55 + 1.5 * rnd(), o = 1.8 * (rnd() - .5); for (let c = 0; c < C; c++) wte[r * C + c] = wte[r * C + c] * k + o; }

  const N = B * T;                                  // vectors are stored [b*T+t][c]
  const tok = new Float32Array(N * C), pos = new Float32Array(N * C);
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
    const r = rowOf(b, t), n = b * T + t;
    tok.set(wte.subarray(r * C, r * C + C), n * C);
    pos.set(wpe.subarray(t * C, t * C + C), n * C);
  }
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const norm = x => {
    const y = new Float32Array(x.length);
    for (let n = 0; n < x.length / C; n++) {
      let m = 0, v = 0;
      for (let c = 0; c < C; c++) m += x[n * C + c]; m /= C;
      for (let c = 0; c < C; c++) v += (x[n * C + c] - m) ** 2; v = Math.sqrt(v / C + 1e-5);
      for (let c = 0; c < C; c++) y[n * C + c] = (x[n * C + c] - m) / v;
    }
    return y;
  };
  // y[n][o] = sum_c x[n][c] w[o][c]
  const linear = (x, w, inp, out) => {
    const n = x.length / inp, y = new Float32Array(n * out);
    for (let i = 0; i < n; i++) for (let o = 0; o < out; o++) {
      let a = 0; const xi = i * inp, wo = o * inp;
      for (let c = 0; c < inp; c++) a += x[xi + c] * w[wo + c];
      y[i * out + o] = a;
    }
    return y;
  };
  const x1 = add(tok, pos);

  // ---- block 1: attention -----------------------------------------------------
  const n1 = norm(x1);
  const wq = randn(C * C, .06), wk = randn(C * C, .06), wv = randn(C * C, .06);   // [h + 64*head][c]
  // make the slot that gets worked through on screen a sizeable one
  { const g = h => { let a = 0; for (let c = 0; c < C; c++) a += n1[c] * wq[h * C + c]; return a; }; let m = 0; for (let h = 1; h < HS; h++) if (Math.abs(g(h) - 1.6) < Math.abs(g(m) - 1.6)) m = h;
    const r = wq.slice(0, C); wq.copyWithin(0, m * C, m * C + C); wq.set(r, m * C); }
  const q = linear(n1, wq, C, C), k = linear(n1, wk, C, C), v = linear(n1, wv, C, C);
  const S = B * H * T * T;                          // [b][head][i][j]
  const sI = (b, h, i, j) => ((b * H + h) * T + i) * T + j;
  const raw = new Float32Array(S), scaled = new Float32Array(S), masked = new Float32Array(S), att = new Float32Array(S);
  const NEG = -1e9;
  const heads = new Float32Array(N * C);     // concatenated head outputs
  for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let i = 0; i < T; i++) {
    let z = 0;
    for (let j = 0; j < T; j++) {
      let a = 0; for (let c = 0; c < HS; c++) a += q[(b * T + i) * C + h * HS + c] * k[(b * T + j) * C + h * HS + c];
      const n = sI(b, h, i, j); raw[n] = a; scaled[n] = a / 8; masked[n] = j > i ? NEG : a / 8;
      if (j <= i) z += Math.exp(a / 8);
    }
    for (let j = 0; j <= i; j++) {
      const w = Math.exp(scaled[sI(b, h, i, j)]) / z; att[sI(b, h, i, j)] = w;
      for (let c = 0; c < HS; c++) heads[(b * T + i) * C + h * HS + c] += w * v[(b * T + j) * C + h * HS + c];
    }
  }
  const wo = randn(C * C, .055);
  const d1 = linear(heads, wo, C, C);
  const x2 = add(x1, d1);

  // ---- block 1: feed-forward --------------------------------------------------
  const n2 = norm(x2);
  const w1 = randn(FF * C, .055), w2 = randn(C * FF, .035);
  const hid = linear(n2, w1, C, FF);
  const act = hid.map(a => Math.max(0, a));
  const d2 = linear(act, w2, FF, C);
  const x3 = add(x2, d2);

  // ---- blocks 2-6, final norm (stand-in deltas) --------------------------------
  const xs = [tok, x1, x2, x3];
  for (let i = 0; i < 2 * (L - 1); i++) xs.push(xs[xs.length - 1].map(a => a + .55 * gauss()));
  const xf = norm(xs[xs.length - 1]);

  // ---- logits at initialisation: 50,257 nearly equal numbers -> loss close to ln(50257) = 10.82
  const VW = 192;                            // vocabulary entries drawn per position
  const SD = .55;
  const logits = randn(N * VW, SD);
  const loss = new Float32Array(N);
  const ptarget = new Float32Array(N);
  const lse = Math.log(V) + SD * SD / 2;
  const TARGET_AT = Array.from({ length: N }, (_, n) => 3 + Math.floor(rnd() * 26));
  for (let n = 0; n < N; n++) { loss[n] = lse - logits[n * VW + TARGET_AT[n]]; ptarget[n] = Math.exp(-loss[n]); }
  const meanLoss = loss.reduce((a, b) => a + b, 0) / N;

  // ---- after training: next-token candidates for row 1, in vocabulary order -------
  // [id, text, logit]; the remaining ~50k entries share the "rest" mass
  const NEXT = [
    { pick: 24140, rows: [[11, ',', 7.4], [290, ' and', 8.3], [1243, ' things', 8.9], [1842, ' love', 9.7], [2356, ' pain', 9.6], [2647, ' music', 8.6], [8716, ' joy', 9.4], [8764, ' poison', 7.8], [10625, ' dreams', 8.8], [24140, ' sorrow', 12.3]] },
    { pick: 13, rows: [[0, '!', 9.3], [11, ',', 10.1], [13, '.', 12.3], [25, ':', 8.4], [26, ';', 8.8], [30, '?', 7.6], [198, '\n', 8.7], [284, ' to', 7.7], [290, ' and', 8.9], [326, ' that', 9.0]] },
  ];
  for (const n of NEXT) {
    n.rows.sort((a, b) => a[0] - b[0]);
    const rest = (V - n.rows.length) * Math.exp(-3.2);
    const z = n.rows.reduce((a, r) => a + Math.exp(r[2]), rest);
    n.p = n.rows.map(r => Math.exp(r[2]) / z);
    n.at = n.rows.findIndex(r => r[0] === n.pick);
  }
  return { B, T, C, H, HS, L, FF, V, CTX, TOK, rnd, gauss, randn, ROWS, R, rowOf, wte, wpe, tok, pos, x1, n1, wq, wk, wv, q, k, v, sI, raw, scaled, masked, att, NEG, heads, wo, d1, x2, n2, w1, w2, hid, act, d2, x3, xs, xf, VW, SD, logits, loss, ptarget, TARGET_AT, meanLoss, NEXT };
}
