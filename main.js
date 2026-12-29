import { Stage, film, world } from './engine.js';
import { makeFilm } from './film.js';
import { makeToy } from './toy.js';
import { fullData } from './data.js';
import { toyData } from './toydata.js';

const $ = id => document.getElementById(id);
async function start() {
  await Promise.all(['100px CM', '700 100px CM', 'italic 100px CMI'].map(f => document.fonts.load(f, 'Wx1'))).catch(() => { });
  let stage;
  try { stage = new Stage($('c')); } catch { document.body.classList.remove('busy'); $('msg').hidden = false; return; }
  // four versions of the same film: toy or full size, one text or a batch of four
  const mode = { size: 'toy', batch: false }; try { const m = JSON.parse(localStorage.getItem('gpt3d')); if (m) { mode.size = m.size === 'full' ? 'full' : 'toy'; mode.batch = !!m.batch; } } catch { }
  let stops, ids, END, INTRO;
  const ft = t => t < INTRO ? film.introAt + t : Math.min(t - INTRO, film.introAt - .0001);
  // the timeline: one dot per key stage, evenly spaced. A dot starts its stage from the beginning
  const STAGES = [['overview', 'over'], ['tokens', 'text'], ['embeddings', 'wte'], ['residual', 'stream'], ['attention', 'ln'], ['heads', 'heads'], ['feed forward', 'ln2'], ['blocks', 'stack'], ['loss', 'fln'], ['backprop', 'bwhole'], ['training', 'step'], ['generation', 'prompt']];
  let marks = [];
  const layTime = () => { marks = STAGES.map(([, id]) => { const i = ids.indexOf(id); return { from: i ? stops[i - 1] + .002 : 0, to: stops[i] }; }); };
  const dots = STAGES.map(([name], k) => { const b = document.createElement('button'); b.innerHTML = `<i></i><span>${name}</span>`; b.setAttribute('aria-label', `Go to ${name}`); b.onclick = () => { if (!scrubbed) go(marks[k].from, marks[k].to); }; $('time').append(b); return b; });
  const timeline = t => {
    let k = 0; while (k + 1 < marks.length && marks[k + 1].from <= t) k++;
    const end = marks[k + 1]?.from ?? END, w = k + Math.min(1, (t - marks[k].from) / (end - marks[k].from)) * (k + 1 < marks.length ? 1 : .5), f = (w / (marks.length - .5)).toFixed(4);
    if (dots._f !== f) $('fill').style.transform = `scaleX(${dots._f = f})`;
    if (dots._k !== k) { dots.forEach((b, i) => { b.className = i < k ? 'past' : i === k ? 'now' : ''; if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); dots._k = k; }
  };
  const build = () => {
    stage.clear(); film.reset(); const B = mode.batch ? 4 : 1;
    if (mode.size === 'toy') makeToy(toyData(B)); else makeFilm(fullData(B));
    stage.addAll(); END = film.now; INTRO = END - film.introAt;
    // the opening is written at the end of the film but shown first
    const o = film.stops.map((s, i) => [s >= film.introAt ? s - film.introAt : s + INTRO, film.ids[i]]).sort((a, b) => a[0] - b[0]); stops = o.map(q => q[0]); ids = o.map(q => q[1]); layTime();
    $('toy').setAttribute('aria-pressed', mode.size === 'toy'); $('full').setAttribute('aria-pressed', mode.size === 'full'); $('one').setAttribute('aria-pressed', !mode.batch); $('many').setAttribute('aria-pressed', mode.batch);
  };
  build(); document.body.classList.remove('busy');
  let t = 0, goal = 0, playing = false, hold = 0, last = performance.now(), slow = 0;

  const show = () => { const p = $('play'); p.classList.toggle('on', playing); p.title = playing ? 'Pause (space)' : 'Play (space)'; p.setAttribute('aria-label', playing ? 'Pause' : 'Play'); };
  const used = () => document.body.classList.remove('hint'); document.body.classList.add('hint');
  const next = () => { used(); playing = false; show(); const at = goal > t ? goal : t; const i = stops.findIndex(s => s > at + .01); if (i < 0) { t = 0; goal = stops[0]; } else goal = stops[i]; };
  const prev = () => { used(); playing = false; show(); const at = goal < t ? goal : t; const p = stops.filter(s => s < at - .05); goal = p.length ? p[p.length - 1] : stops[0]; };
  const toggle = () => { used(); playing = !playing; if (!playing) goal = t; hold = 0; show(); };
  $('next').onclick = next; $('prev').onclick = prev; $('play').onclick = toggle;
  // a mouse click should not leave the button holding the keyboard, or space would press it again
  addEventListener('click', e => { if (e.detail) e.target.closest('button')?.blur(); });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const key = e.key.toLowerCase();
    if (key === 'r') stage.reset(); else if (key === 'f') wide(); else if (key === 'home') go(marks[0].from, marks[0].to); else
    if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') prev();
    else if (e.key === ' ' && e.target.tagName !== 'BUTTON') toggle(); else return; e.preventDefault();
  });
  addEventListener('resize', () => stage.resize()); new ResizeObserver(() => stage.resize()).observe($('c'));
  stage.still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  goal = stops[0];
  // switching version keeps you on the same step, or on the closest one before it
  const ORDER = 'over text tokens ids wte lookup emb chan wpe pos sum stream branch ln wq dot qcol q qbatch kv box score scores scale mask soft wsum hout heads lanes cat wo res1 ln2 hid relu ffo res2 stack whole fln logits target loss bwhole b1 b2 b3 b4 b5 b6 gall step loop prompt last glogit gsoft gsamp gapp end'.split(' ');
  let busy = false;
  const change = to => {
    if (busy || (to.size ?? mode.size) === mode.size && (to.batch ?? mode.batch) === mode.batch) return;
    const i = stops.findIndex(s => s >= Math.max(t, goal) - .01), id = ids[i < 0 ? stops.length - 1 : i]; busy = true; $('c').style.opacity = 0; document.body.classList.add('busy');
    setTimeout(() => {
      Object.assign(mode, to); build(); document.body.classList.remove('busy'); try { localStorage.setItem('gpt3d', JSON.stringify(mode)); } catch { } let k = ORDER.indexOf(id), j = -1; while (k >= 0 && (j = ids.indexOf(ORDER[k])) < 0) k--;
      t = goal = stops[Math.max(0, j)]; playing = false; show(); last = performance.now(); el._h = null; sh._k = null; busy = false; $('c').style.opacity = 1;
    }, 260);
  };
  // cut to another moment behind a short fade, and play from there to the next stop
  const go = (from, to) => { if (busy) return; used(); busy = true; $('c').style.opacity = 0; setTimeout(() => { t = from; goal = to; hold = 0; stage.reset(); last = performance.now(); busy = false; $('c').style.opacity = 1; }, 260); };
  // the section's name replays it
  $('phase').onclick = () => { const f = ft(t), caps = film.caps; let k = 0; while (k + 1 < caps.length && caps[k + 1].t <= f) k++; const s = caps[k].t, from = s >= film.introAt ? s - film.introAt : s + INTRO; go(from, stops.find(q => q > from + .01) ?? stops[0]); };
  $('reset').onclick = () => stage.reset();
  const wide = () => { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch(() => { }); } catch { } };
  $('full-s').hidden = !document.fullscreenEnabled; $('full-s').onclick = wide;
  document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement, b = $('full-s'); b.classList.toggle('on', on); b.title = on ? 'Exit full screen (F)' : 'Full screen (F)'; b.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen'); });
  // drag along the timeline to scrub
  let grab = null, scrubbed = false; const bar = $('time');
  const timeAt = x => { const r = $('line').getBoundingClientRect(), v = clamp((x - r.left) / r.width) * (marks.length - .5), k = Math.min(marks.length - 1, Math.floor(v)), a = marks[k].from, b = marks[k + 1]?.from ?? END; return Math.min(END - .01, a + (v - k) * (k + 1 < marks.length ? 1 : 2) * (b - a)); };
  bar.addEventListener('pointerdown', e => { if (e.button || busy) return; grab = { x: e.clientX, id: e.pointerId, playing }; scrubbed = false; });
  bar.addEventListener('pointermove', e => {
    if (!grab || e.pointerId !== grab.id) return; if (!scrubbed && Math.abs(e.clientX - grab.x) < 5) return;
    if (!scrubbed) { scrubbed = true; used(); playing = false; try { bar.setPointerCapture(e.pointerId); } catch { } } t = goal = timeAt(e.clientX);
  });
  const drop = e => { if (!grab || e.pointerId !== grab.id) return; if (scrubbed) { document.activeElement?.blur(); playing = grab.playing; hold = 0; show(); setTimeout(() => { scrubbed = false; }); } grab = null; };
  bar.addEventListener('pointerup', drop); bar.addEventListener('pointercancel', drop); addEventListener('pointerup', drop);
  // while it plays and the mouse rests, the controls step aside
  let calm = performance.now(); for (const n of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(n, () => { calm = performance.now(); }, { passive: true });
  // which buttons make sense right now
  const flag = {}, put = (k, v, f) => { if (flag[k] !== v) f(flag[k] = v); };
  const controls = now => {
    put('turned', stage.turned, v => $('reset').classList.toggle('on', v));
    put('first', t <= stops[0] + .01 && goal <= stops[0] + .01, v => $('prev').setAttribute('aria-disabled', v));
    put('end', t >= stops[stops.length - 1] - .01, v => { const b = $('next'); b.classList.toggle('end', v); b.title = v ? 'Start again (→)' : 'Next (→)'; b.setAttribute('aria-label', v ? 'Start again' : 'Next step'); });
    put('quiet', playing && now - calm > 3000 && $('info').hidden && !document.querySelector('button:focus-visible'), v => document.body.classList.toggle('quiet', v));
  };
  $('toy').onclick = () => change({ size: 'toy' }); $('full').onclick = () => change({ size: 'full' }); $('one').onclick = () => change({ batch: false }); $('many').onclick = () => change({ batch: true });
  const why = o => { $('info').hidden = !o; $('why').setAttribute('aria-expanded', o); };
  $('why').onclick = () => why($('info').hidden); addEventListener('pointerdown', e => { if (!e.target.closest('#info,#why')) why(false); }); addEventListener('keydown', e => { if (e.key === 'Escape') why(false); });
  // shapes of what is on screen, by the usual variable names
  const sh = $('shapes'); let shapes = false;
  $('shape').onclick = () => { shapes = !shapes; $('shape').setAttribute('aria-pressed', shapes); sh.hidden = !shapes; $('shape').textContent = shapes ? 'hide shapes' : 'show shapes'; };
  const shapeAt = t => {
    if (!shapes) return; let k = 0; while (k + 1 < film.shapes.length && film.shapes[k + 1].t <= t) k++; if (sh._k === k) return; sh._k = k;
    const rows = film.shapes[k]?.rows || [], sub = s => s.replace(/_(\w+)/g, '<sub>$1</sub>').replace(/\^(\w+)/g, '<sup>$1</sup>'), dims = s => mode.batch ? s : s.replace(/^B(, )?/, ''), txt = rows.map(r => r[1]).join(' ');
    const key = [['C', 'n_embd'], ['nh', 'n_head'], ['hs', 'C / nh'], ['vocab_size', ''], ['block_size', 'longest T']].filter(([a, b]) => b && new RegExp('\\b' + a + '\\b').test(txt));
    sh.innerHTML = rows.map(([n, d]) => `<div><i>${sub(n)}</i><span>${d === '' || dims(d) === '' ? 'one number' : /number|shape/.test(d) ? d : `(${dims(d)})`}</span></div>`).join('') + (key.length ? `<small>${key.map(([a, b]) => `${a} = ${b}`).join('<br>')}</small>` : '');
  };

  // the phase name is a function of film time too: the old one fades out, then the new one fades in
  const el = $('phase'), clamp = v => Math.max(0, Math.min(1, v));
  const caption = t => {
    const caps = film.caps; let k = 0; while (k + 1 < caps.length && caps[k + 1].t <= t) k++;
    const dt = t - caps[k].t, old = caps[k - 1]?.name || '', h = dt > .3 || k === 0 ? caps[k].name : old, o = dt > .3 ? clamp((dt - .3) / .5) : k ? clamp(1 - dt / .3) : 0;
    if (el._h !== h) el.textContent = el._h = h; if (el._o !== o) el.style.opacity = el._o = o;
  };

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; let moving = false;
    if (playing) {
      if (hold > 0) hold -= dt; else {
        const t0 = t; t += dt; moving = true;
        const s = stops.find(s => s > t0 && s <= t); if (s) { t = s + .0005; hold = .9; }
        if (t >= END) { t = 0; }
      }
      goal = t;
    } else if (goal > t) {                       // step forward; hurry when several steps are queued
      const ahead = stops.filter(s => s > t + .01 && s < goal - .01).length; t = Math.min(goal, t + dt * (ahead ? 5 + 4 * ahead : 1)); moving = true;
    } else if (goal < t) { t = Math.max(goal, t - dt * Math.max(3, (t - goal) * 2.2)); moving = true; }
    const f = ft(t); stage.render(f, now / 1000, dt, moving); caption(f); shapeAt(f); timeline(t); controls(now);
    // stay smooth on slow GPUs: trade resolution for frame rate
    slow = dt > .03 ? slow + 1 : Math.max(0, slow - .5); if (slow > 40 && stage.dpr > .8) { stage.dpr = Math.max(.75, stage.dpr * .8); stage.resize(); slow = 0; }
    if (!window.__manual) requestAnimationFrame(frame);
  }
  window.__film = { film, stage, world, get stops() { return stops; }, get END() { return END; }, get ids() { return ids; }, ft, mode: m => { Object.assign(mode, m); build(); }, at: (x, clock = 3) => { const f = ft(x); stage.render(f, clock, .016, false); caption(f); shapeAt(f); timeline(x); } };
  requestAnimationFrame(frame);
}
start();
