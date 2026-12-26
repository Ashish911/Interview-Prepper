/* eslint-disable */
// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// so the next design drop diffs cleanly.
import { EngineLogic as Engine } from './engineLogic'

/*
 * One playable simulation for each Tech Stack idea, from docs/Design's
 * TechScene (t_clos() to t_run()), framed to fit every state it can be in so
 * the camera holds still. Numbers are illustrative.
 */
export abstract class TechSceneLogic<P = any, S = any> extends Engine<P, S> {
state = {};

/* ---------- fit: find how much room a scene needs in every state, and hold the camera still ---------- */
ext(n) {
  const s = n.s || 1, k = n.n == null ? 1 : n.n, B = (a, h, b) => [((a + (b == null ? a : b)) / 2) * 76.2, h + ((a + (b == null ? a : b)) / 2) * 44, ((a + (b == null ? a : b)) / 2) * 44];
  if (n.t === 'users') return k < 1.5 ? [12 * s, 36 * s, 14 * s] : [46 * s, 46 * s, 18 * s];
  if (n.t === 'unit') return B(0.7 * s, 28 * s * Math.max(1, k)); if (n.t === 'cyl') return [49 * s, k * 32 * s + 27 * s, 29 * s]; if (n.t === 'box') return B((n.a || 0.55) * s, (n.h || 30) * s); if (n.t === 'dark') return B(0.66 * s, 14);
  if (n.t === 'tray') return [((n.len || 1.3) + 0.42) * 38.1, 26 + ((n.len || 1.3) + 0.42) * 22, ((n.len || 1.3) + 0.42) * 22]; if (n.t === 'screen') return [28 * s, 76 * s, 16 * s]; if (n.t === 'phone') return [14 * s, 63 * s, 8 * s]; if (n.t === 'doc') return [18 * s, 55 * s, 11 * s];
  if (n.t === 'block') return B(n.q || 0.6, k); if (n.t === 'tok') return [18, 30, 10]; if (n.t === 'slab') return B(n.ax, 0, n.ay).map((v, i) => (i === 2 ? v + (n.h || 10) : v)); if (n.t === 'floor') return B(n.grid[0] * 0.25 + 0.1, 18, n.grid[1] * 0.25 + 0.1); if (n.t === 'grid') { const g = n.gap || 0.5; return B((n.grid[0] * g) / 2 + 0.08, 20, (n.grid[1] * g) / 2 + 0.08); }
  if (n.t === 'none') return [0, 0, 0]; return [30, 34, 20];
}
room(sp) {
  const mini = !!this.props.mini, b = [], xy = (x, y, z) => [(x - y) * 38.1051, (x + y) * 22 - (z || 0)], tops = {};
  sp.nodes.forEach((n) => {
    const p = xy(n.x, n.y, n.z); if (n.t === 'span') { const e = xy(n.x + n.q, n.y); b.push([p[0] - 12, p[1] - 22, e[0] + 12, e[1] + 10]); } const r = this.ext(n); if (n.t !== 'span' && n.t !== 'none') b.push([p[0] - r[0], p[1] - r[1], p[0] + r[0], p[1] + r[2]]); tops[n.id] = [p[0], p[1] - (n.t === 'users' ? 44 : r[1] - (n.t === 'dark' || n.t === 'box' || n.t === 'unit' || n.t === 'block' || n.t === 'cyl' ? r[2] : 0))];
    if (!n.label || mini) return; const g = xy(n.x, n.y, n.t === 'step' ? 0 : n.lz ? (n.z || 0) + n.lz : n.z), pre = { b: [0, 54, 'middle'], bl: [-42, 56, 'middle'], u: [-34, 54, 'middle'], r: [58, -8, 'start'], rt: [62, -46, 'start'], t: [0, -64, 'middle'], tr: [10, -64, 'start'], l: [-58, -4, 'end'], s: [40, 30, 'start'] }, L = Array.isArray(n.lab) ? n.lab : pre[n.lab || { users: 'u', unit: 'bl', cyl: 'rt', dark: 'tr', step: 's' }[n.t] || 'b'], w = Math.max(n.label.length * 9.05, (n.sub || '').length * 7.1), x = g[0] + L[0], l = L[2] === 'start' ? x : L[2] === 'end' ? x - w : x - w / 2; b.push([l, g[1] + L[1] - 13, l + w, g[1] + L[1] + (n.sub ? 22 : 5)]);
  });
  (sp.roads || []).concat(sp.air || []).forEach((r) => r.p.forEach((q) => { const p = xy(q[0], q[1], q[2]); b.push([p[0] - 9, p[1] - 9, p[0] + 9, p[1] + 9]); }));
  (mini ? [] : sp.flags || []).forEach((q) => { const c = q.at ? tops[q.at] : xy(q.p[0], q.p[1], q.p[2]); if (!c) return; const w = q.t.length * 7.7 + 20, x = c[0] + (q.dx || 0), y = c[1] - 8 - (q.up || 0); b.push([x - w / 2, y - 34, x + w / 2, y]); });
  return [Math.min(...b.map((q) => q[0])), Math.min(...b.map((q) => q[1])), Math.max(...b.map((q) => q[2])), Math.max(...b.map((q) => q[3]))];
}
fit(def, id, sp) {
  const M = this.fm || (this.fm = {}), z = {}, mini = !!this.props.mini; if (mini) { const u = this.room(sp), w = u[2] - u[0], h = u[3] - u[1], k = Math.max((w + 10) / 720, (h + 8) / 384); sp.cam = [360 * k - (u[0] + u[2]) / 2 - 170, 192 * k - (u[1] + u[3]) / 2 - 104]; return '0 0 ' + (720 * k).toFixed(0) + ' ' + (384 * k).toFixed(0); } (def.zk || []).forEach((k) => { z[k] = this.s[k]; id += k + this.s[k]; }); if (!M[id]) { M[id] = [def.s, ...(def.x || [])].map((q) => this.room(def.f(Object.assign({}, def.s, q, z), this.ctl(), this.put))).reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[2]), Math.max(a[3], q[3])]); }
  const u = M[id], w = u[2] - u[0], h = u[3] - u[1], k = Math.max(0.86, (w + 38) / 720, (h + 18) / 384), W = 720 * k, H = 384 * k; sp.cam = [W / 2 - (u[0] + u[2]) / 2 - 170, H / 2 - (u[1] + u[3]) / 2 - 104]; return '0 0 ' + W.toFixed(0) + ' ' + H.toFixed(0);
}

renderVals() {
  const all = this.topics(), id = this.props.m || 'clos', def = all[id] || all.clos, mo = Math.round(Number(this.props.moment) || 0), set = this.props.set, key = id + '-' + (set ? 's' + (this.props.tag || '') : mo), pre = (def.tp || [])[mo - 1] || {};
  this.s = Object.assign({}, def.s, set || (mo ? pre : def.s0 || {}), this.state[key]); this.put = (o) => this.setState((q) => ({ [key]: Object.assign({}, q[key], o) }));
  if (this.was !== id) { this.cur = null; this.was = id; }
  const sp = this.same(() => { const q = def.f(this.s, this.ctl(), this.put); q.vb = this.fit(def, id, q); return q; }); this.sync(sp);
  const ins = sp.inset || { vb: '0 0 10 10', cls: 'st-inset is-none', paths: [], texts: [], label: 'No chart' }, mini = !!this.props.mini;
  return Object.assign(this.paint(sp), {
    theme: this.props.theme ?? 'light', accent: this.props.accent ?? 'blue', title: sp.title, reads: sp.reads.map(([a, b, hot]) => ({ k: a, v: b, cls: hot ? 'is-hot' : '' })), caption: sp.cap, desc: sp.title + '. ' + sp.cap,
    full: !mini, mini, ins, vb: '0 0 ' + this.cur.cam[2].toFixed(1) + ' ' + this.cur.cam[3].toFixed(1), ctls: sp.ctl.filter(Boolean).map((c) => Object.assign({ range: false, sw: false, step: false, seg: false, btn: false }, c)), note: sp.note || 'Numbers are illustrative.'
  });
}

nd(t, id, x, y, o) { return Object.assign({ t, id, x, y }, o); }
words(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
/* from a place on the picture to a place on the floor */
g(sx, sy) { const a = (sx - 170) / 38.1051, b = (sy - 104) / 22; return [(a + b) / 2, (b - a) / 2]; }
/* a time line: x0,y0 is where it starts, u is how long one second is */
line(x0, y0, len) { return { p: [[x0, y0], [x0 + len, y0]] }; }

/* ---------- closures: what a callback holds on to ---------- */
t_clos() {
  return { s: { how: 'var', t: 0 }, x: [{ t: 4 }, { how: 'let', t: 4 }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), v = s.how === 'var', run = s.t === 4, made = Math.min(3, s.t), now = Math.min(3, s.t), ys = [-3, 0, 3], X = 3.2, F = 8;
      const cells = v ? [N('box', 'i', X, 0, { a: 0.8, h: 36, f: 1, no: now, label: 'i', sub: 'one for the whole loop', lab: [-6, 62, 'middle'] })] : ys.map((y, k) => N('box', 'i' + k, X, y, { a: 0.62, h: 32, f: k < made || k === s.t ? 1 : 0, ghost: k > s.t, no: k <= s.t ? k : null, label: k === 2 && k <= s.t ? 'i' : '', sub: k === 2 ? 'a new one every turn' : '', lab: [-2, 56, 'middle'] }));
      const fns = ys.map((y, k) => N('doc', 'f' + k, F, y, { s: 1.1, f: run ? 1 : 0, ghost: k >= made, label: k < made || run ? (run ? 'prints ' + (v ? 3 : k) : 'log(i)') : '', sub: k < made || run ? 'callback ' + (k + 1) : '', lab: [28, -14, 'start'] })).filter((_, k) => k < made || run);
      const hold = ys.map((y, k) => ({ y, k })).filter(({ k }) => k < made || run), roads = v ? [...(hold.length ? [{ p: [[X, 0], [5.6, 0]] }] : []), ...hold.map(({ y }) => ({ p: [[5.6, 0], [5.6, y], [F, y]] }))] : hold.map(({ y }) => ({ p: [[X, y], [F, y]] }));
      return { title: v ? 'Three callbacks, one i' : 'Three callbacks, three i’s', cam: [-30, 60], nodes: [N('dark', 'lp', -0.9, 0, { g: 'relay', label: 'The loop', sub: s.t < 3 ? 'turn ' + (s.t + 1) + ' of 3' : 'finished', lab: [-10, 58, 'middle'] }), ...cells, ...fns],
        roads: [{ p: [[-0.9, 0], [X - 0.6, 0]] }, ...roads], flows: run ? hold.map(({ y }) => ({ p: v ? [[X + 0.8, 0], [5.6, 0], [5.6, y], [F - 0.4, y]] : [[X + 0.7, y], [F - 0.4, y]], load: 1 })) : [],
        flags: run ? [] : s.t === 3 ? [{ at: v ? 'i' : 'i2', t: v ? 'i is 3 now' : 'Each kept its own', up: 4 }] : [],
        reads: [['i in the loop', s.t >= 3 ? '3, so it stops' : String(s.t)], ['It prints', run ? (v ? '3 3 3' : '0 1 2') : '…', run && v]],
        cap: run ? (v ? 'All three look at the same i, and by now it’s 3. They hold the variable, not the value it had.' : 'let made a new i on every turn, so each callback still has its own.') : s.t === 3 ? 'The loop is done, but nothing has printed. The callbacks wait until the script has finished.' : 'Each turn makes a callback that will print i later. Follow the line to see which i it holds.',
        ctl: [c.seg('Written with', 'how', [['var', 'var i'], ['let', 'let i']], true), c.btn(run ? 'From the start' : s.t === 3 ? 'Run the callbacks' : 'Next turn', () => put({ t: run ? 0 : s.t + 1 }), true)], note: 'Tap Next turn and watch where each line goes.' };
    } };
}

/* ---------- prototypes: looking a name up ---------- */
t_proto() {
  return { s: { p: 'speak', own: false }, x: [{ p: 'fly', own: true }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), O = [['dog', "name: 'Rex'" + (s.own ? ', speak()' : ''), ['name', ...(s.own ? ['speak'] : [])]], ['animal', 'speak()', ['speak']], ['Object.prototype', 'toString()', ['toString']], ['null', 'the end of every chain', []]], at = O.findIndex((o) => o[2].includes(s.p)), hit = at < 0 ? 3 : at, ys = [4.6, 1.5, -1.6, -4.7], X = 3.1;
      return { title: 'dog.' + s.p, cam: [0, 40], nodes: O.map(([t, sub], i) => N(i === 3 ? 'dark' : 'box', 'o' + i, X, ys[i], i === 3 ? { g: 'lock', s: 1, label: t, sub, lit: at < 0, lab: [54, 4, 'start'] } : { a: 0.78, h: 40, f: i === at ? 1 : 0, ring: false, no: i <= hit ? i + 1 : null, label: t, sub, hot: i === at, lab: [66, 4, 'start'], tap: () => put({ p: O[i][2][O[i][2].length - 1] }) })),
        roads: [{ p: [[X, ys[0]], [X, ys[3]]] }], flows: hit ? [{ p: [[X, ys[0] - 0.8], [X, ys[hit] + 0.8]], load: 1.2, k: at < 0 ? 'is-bad' : '' }] : [], flags: [at < 0 ? { at: 'o3', t: 'Not found: undefined', up: 4 } : { at: 'o' + at, t: 'Found it here', up: 4 }],
        reads: [['Found on', at < 0 ? 'Nothing' : O[at][0], at < 0], ['Objects checked', String(hit + (at < 0 ? 0 : 1))]],
        cap: at < 0 ? 'Not on the dog, not on animal, not on Object.prototype. The chain ends at null, so you get undefined, not an error.' : at === 0 ? (s.p === 'speak' ? 'Now the dog has its own speak, so the search stops there. animal still has the old one.' : 'It’s right there on the dog, so nobody else is asked.') : at === 1 ? 'The dog has no speak of its own, so the engine follows the hidden link up to animal.' : 'Nothing in this program defines toString. Every object gets it from the top of the chain.',
        ctl: [c.seg('Ask the dog for', 'p', [['name', 'name'], ['speak', 'speak'], ['toString', 'toString'], ['fly', 'fly']], true), c.sw('Give the dog its own speak', 'own')], note: 'Tap an object to ask for something it has.' };
    } };
}

/* ---------- debounce and throttle ---------- */
t_rate() {
  return { s: { how: 'none', n: 8, w: 300 }, x: [{ how: 'debounce', n: 10, w: 600 }],
    f: (s, c) => {
      const N = this.nd.bind(this), GAP = 120, T = Array.from({ length: s.n }, (_, i) => i * GAP), end = T[s.n - 1], calls = []; let last = -1e9;
      T.forEach((t, i) => { if (s.how === 'none') calls.push(t); else if (s.how === 'throttle') { if (t - last >= s.w) { calls.push(t); last = t; } } else if (i === s.n - 1 || T[i + 1] - t >= s.w) calls.push(t + s.w); });
      const U = 11.2 / 1800, X = (t) => 0.6 + t * U, ya = -1.7, yb = 1.5, wait = s.how === 'debounce' ? calls.map((t) => t - s.w) : s.how === 'throttle' ? calls : [];
      return { title: s.how === 'none' ? 'Every key asks the server' : s.how === 'debounce' ? 'Wait until it goes quiet' : 'At most once in a while', cam: [34, -30],
        nodes: [N('phone', 'u', -1.3, ya, { s: 1.15, label: 'Keys pressed', lab: [-4, -72, 'middle'] }), ...T.map((t, i) => N('tok', 'k' + i, X(t), ya, { old: s.how !== 'none' && !(s.how === 'throttle' ? calls.includes(t) : i === s.n - 1) })), N('unit', 'srv', -1.3, yb, { n: 1, s: 0.9, f: 0.3, label: 'Search calls', lab: [-6, 50, 'middle'] }), ...calls.map((t, i) => N('block', 'c' + i, X(t), yb, { q: 0.26, n: 34, f: 1, pad: false, from: [X(t), ya, 0] })), ...wait.map((t, i) => N('span', 'w' + i, X(t), ya + 1.35, { q: s.w * U, f: 0.35, pad: false, label: i === wait.length - 1 ? (s.how === 'debounce' ? 'quiet for ' : 'closed for ') + s.w + ' ms' : '', lab: [s.w * U * 38 + 22, s.w * U * 22 + 4, 'start'] }))],
        roads: [this.line(-1.3, ya, 13.2), this.line(-1.3, yb, 13.2)], flows: [],
        reads: [['Keys', String(s.n)], ['Calls', String(calls.length), s.how === 'none' && s.n > 3], ['Results after the last key', s.how === 'none' ? 'at once' : s.how === 'debounce' ? s.w + ' ms' : calls[calls.length - 1] === end ? 'at once' : 'last key missed', s.how === 'throttle' && calls[calls.length - 1] !== end]],
        cap: s.how === 'none' ? s.n + ' keys, ' + calls.length + ' calls, and only the last one matters.' : s.how === 'debounce' ? (s.w <= GAP ? 'Keys come every 120 ms, so a wait this short is over before the next key. It saves nothing.' : 'Every key starts the wait again. Only when typing stops does one call go out. Right for a search box.') : 'The first key gets through, then the door closes for ' + s.w + ' ms. Right for scrolling, where you want steady updates.',
        ctl: [c.seg('Calls', 'how', [['none', 'Every time'], ['debounce', 'Debounce'], ['throttle', 'Throttle']], true), c.range('Keys pressed', 'n', 1, 10, 1), s.how === 'none' ? null : c.range('Wait', 'w', 100, 600, 50, (v) => v + ' ms')], note: 'One key every 120 ms.' };
    } };
}

/* ---------- promises side by side ---------- */
t_par() {
  return { s: { how: 'seq', bad: false, by: 'all' }, x: [{ how: 'par' }, { how: 'par', bad: true }],
    f: (s, c) => {
      const N = this.nd.bind(this), J = [['User', 120], ['Orders', 200], ['Cart', 90]], sq = s.how === 'seq', U = 9.6 / 410, ys = [-3, -0.4, 2.2]; let t = 0;
      const R = J.map(([n, d], i) => { const a = sq ? t : 0, b = a + d; if (sq) t = b; return { n, d, a, b, bad: s.bad && i === 1, skip: sq && s.bad && i === 2 }; }), ok = R.filter((r) => !r.bad).sort((a, b) => a.b - b.b), settle = R.slice().sort((a, b) => a.b - b.b);
      const done = sq ? (s.bad ? R[1].b : R[2].b) : s.by === 'all' ? (s.bad ? R[1].b : 200) : s.by === 'allSettled' ? 200 : s.by === 'race' ? settle[0].b : ok[0].b, fail = s.bad && (sq || s.by === 'all'), X = (v) => 0.4 + v * U;
      const got = fail ? 'Nothing: it rejects' : sq || s.by === 'all' ? 'All three' : s.by === 'allSettled' ? (s.bad ? '2 answers, 1 error' : 'All three') : 'Only the cart';
      return { title: sq ? 'One after another' : 'All at the same time', cam: [18, 2],
        nodes: [...R.map((r, i) => N('span', 'r' + i, X(r.a), ys[i], { q: r.skip ? 0.05 : r.d * U, f: r.bad ? 0 : r.b <= done ? 1 : 0.25, pad: false, dead: r.skip, label: r.skip ? '' : r.n, sub: r.skip ? '' : r.bad ? 'fails after ' + r.d + ' ms' : r.d + ' ms', hot: r.bad, lab: [r.d * U * 38 + 24, r.d * U * 22 + 2, 'start'] })), N('screen', 'pg', X(done) + (sq ? 0.1 : 0.5), 4.6, { s: 1.05, f: fail ? 0 : 1, label: fail ? 'Error page' : 'Page ready', sub: 'after ' + done + ' ms', hot: fail, lab: [-34, 2, 'end'] })],
        roads: ys.map((y) => this.line(-0.4, y, 10.9)), air: [{ p: [[X(done), -4], [X(done), 3.6]], c: 'arc' }], flows: [],
        reads: [['Page after', done + ' ms', sq], ['You get', got, fail]],
        cap: sq ? (s.bad ? 'Orders fails, so the function stops there. The cart is never even asked for.' : 'Each await waits for the one before, and none of them needed to. 120 + 200 + 90.') : s.by === 'all' ? (s.bad ? 'One failure rejects the lot, even though two of them were fine.' : 'All three start together, so you only wait for the slowest one.') : s.by === 'allSettled' ? 'It waits for every one and tells you how each went, so half a dashboard still shows.' : s.by === 'race' ? 'The first one to finish wins, whether it worked or not. That’s how you build a timeout.' : 'The first one that works wins. Good for asking two mirrors at once.',
        ctl: [c.seg('Ask', 'how', [['seq', 'One by one'], ['par', 'All at once']], true), c.sw('Orders fails', 'bad'), sq ? null : c.seg('Wait with', 'by', [['all', 'all'], ['allSettled', 'allSettled'], ['race', 'race'], ['any', 'any']], true)], note: 'Times are made up. The rule is not.' };
    } };
}

/* ---------- one thread, and who does the slow work ---------- */
t_pool() {
  return { s: { job: 'db', n: 400, th: 4, off: false }, x: [{ job: 'cpu' }, { job: 'cpu', off: true }],
    f: (s, c) => {
      const N = this.nd.bind(this), db = s.job === 'db', cr = s.job === 'hash', cpu = s.job === 'cpu', off = cpu && s.off, jobs = Math.max(1, Math.round(s.n / 50)), rounds = Math.ceil(jobs / s.th), wait = db ? 0 : cr ? 0 : off ? 0 : jobs * 200, mine = db ? 50 : cr ? rounds * 100 : off ? 210 : jobs * 200, use = db ? 0.08 + s.n / 1600 : cr ? 0.15 : off ? 0.12 : 1, cols = Math.ceil(s.th / 2);
      const pool = Array.from({ length: s.th }, (_, i) => N('box', 't' + i, 6.4 + Math.floor(i / 2) * 1.15, 1.2 + (i % 2) * 1.15, { a: 0.42, h: 24, f: cr && i < jobs ? 1 : 0, pad: false }));
      return { title: db ? 'Waiting costs nothing' : cr ? 'The pool does the heavy part' : off ? 'A worker does the heavy part' : 'One job, and everyone waits', cam: [-20, 40],
        nodes: [N('users', 'u', 0, 0, { n: 6, label: this.num(s.n) + ' requests', lab: [0, 46, 'middle'] }), N('dark', 'el', 3.4, 0, { g: cpu && !off ? 'lock' : 'relay', s: 1.35, label: 'Event loop', sub: Math.round(use * 100) + '% busy', hot: use >= 1, lab: [-68, 26, 'end'] }),
          N('dark', 'os', 6.8, -3.2, { g: 'fan', lit: db, label: 'Operating system', sub: db ? this.num(s.n) + ' open sockets' : 'network', lab: [50, -8, 'start'] }), ...pool, N('none', 'pl', 6.4 + (cols - 1) * 0.6, 1.8, { pad: false, label: 'Thread pool', sub: 'files, crypto, zlib', lab: [cols * 34 + 16, cols * 14 + 4, 'start'] }), ...(off ? [N('unit', 'wk', 3.4, 4.7, { n: 1, s: 1, f: 1, label: 'Worker thread', lab: [-56, 4, 'end'] })] : [])],
        roads: [{ p: [[0, 0], [3.4, 0]] }, { p: [[3.4, 0], [5, 0], [5, -3.2], [6.8, -3.2]] }, { p: [[5, 0], [5, 1.8], [6, 1.8]] }, ...(off ? [{ p: [[3.4, 0], [3.4, 4.7]] }] : [])],
        flows: [{ p: [[0.9, 0], [2.5, 0]], load: 1 + s.n / 300 }, ...(db ? [{ p: [[4.3, 0], [5, 0], [5, -3.2], [6.1, -3.2]], load: 1.8 }] : cr ? [{ p: [[4.3, 0], [5, 0], [5, 1.8], [5.9, 1.8]], load: 1.8 }] : off ? [{ p: [[3.4, 0.9], [3.4, 4]], load: 1.2 }] : [])],
        flags: cpu && !off ? [{ at: 'el', t: 'Stuck in JSON.parse', up: 4 }] : [],
        reads: [['Everyone else waits', wait ? this.num(wait) + ' ms' : 'no time', wait > 0], [db ? 'A database call' : cr ? 'All the hashes' : 'The big files', this.num(mine) + ' ms']],
        cap: db ? 'All ' + this.num(s.n) + ' are waiting for the database, and none of them holds a thread. The loop only runs when an answer comes back.' : cr ? jobs + ' passwords to hash and ' + s.th + ' threads, so ' + (rounds === 1 ? 'they all run at once' : 'it takes ' + rounds + ' rounds') + '. The loop stays free.' : off ? 'The parsing blocks its own thread now. Everyone else is served as if nothing happened.' : 'Parsing ' + jobs + (jobs === 1 ? ' big file' : ' big files') + ' runs on the only thread there is. Even a health check has to wait.',
        ctl: [c.seg('Each request', 'job', [['db', 'Asks the database'], ['hash', 'Hashes a password'], ['cpu', 'Parses a big file']], true), c.range('Requests', 'n', 50, 800, 50, (v) => this.num(v)), cr ? c.step('Pool threads', 'th', 1, 8, 'a thread') : null, cpu ? c.sw('Move it to a worker', 'off') : null], note: 'One in 50 brings a password or a file. Times are made up.' };
    } };
}

/* ---------- a big file and a small memory ---------- */
t_stream() {
  return { s: { how: 'all', sp: 40, ign: false }, x: [{ how: 'pipe', ign: true }],
    f: (s, c) => {
      const N = this.nd.bind(this), all = s.how === 'all', grow = !all && s.ign, mem = all ? 2048 : grow ? 9999 : 0.128, LIM = 512, dead = all || grow, die = all ? LIM / 500 : LIM / (500 - s.sp), dur = 2048 / s.sp, f = all || grow ? 1 : 0.06;
      return { title: all ? 'The whole file, in memory' : grow ? 'Reading faster than it can send' : 'A little at a time', cam: [-14, 70],
        nodes: [N('cyl', 'fl', 0.2, 0, { n: 2, f: 1, s: 1.05, label: 'Report', sub: '2 GB on disk', lab: [-10, 56, 'middle'] }), N('box', 'm', 4.4, 0, { a: 0.95, h: 92, f, dead: false, ring: dead, label: 'Your Node process', sub: 'may use 512 MB', lab: [-26, 82, 'middle'], no: null }), N('phone', 'u', 9.1, 0, { s: 1.3, f: dead ? 0 : 1, label: 'A slow phone', sub: s.sp + ' MB a second', lab: [-6, 50, 'middle'] })],
        roads: [{ p: [[0.2, 0], [9.1, 0]] }, ...(all ? [] : [{ k: 'later', p: [[4.4, -1.1], [4.4, -3.1], [0.2, -3.1], [0.2, -1]] }])], flows: [{ p: [[1.2, 0], [3.4, 0]], load: dead ? 3.4 : 1 }, ...(dead ? [] : [{ p: [[5.5, 0], [8.6, 0]], load: 1 }]), ...(all || grow ? [] : [{ p: [[4.4, -1.1], [4.4, -3.1], [0.2, -3.1], [0.2, -1]], load: 0.6, k: 'is-ghost' }])],
        flags: [{ at: 'm', t: dead ? 'Out of memory' : 'Holds about 128 KB', up: 4 }, ...(all ? [] : [{ p: [0.2, -3.1, 0], t: grow ? '“Wait” is ignored' : '“Wait, I’m full”', up: 2 }])],
        reads: [['Memory needed', all ? '2 GB' : grow ? 'more and more' : 'about 128 KB', dead], ['The download', dead ? 'crashes after ' + die.toFixed(1) + ' s' : 'takes ' + Math.round(dur) + ' s', dead]],
        cap: all ? 'readFile wants all 2 GB before it sends a single byte. The process may use 512 MB, so it dies, and takes every other request with it.' : grow ? 'write returned false and nobody listened. The disk gives 500 MB a second, the phone takes ' + s.sp + ', and the rest piles up here.' : 'Read a piece, send a piece. When the phone is slow, write says so, and the reading waits for drain. pipeline does this for you.',
        ctl: [c.seg('Send it with', 'how', [['all', 'readFile'], ['pipe', 'A stream']], true), c.range('Phone’s speed', 'sp', 5, 200, 5, (v) => v + ' MB/s'), all ? null : c.sw('Ignore “I’m full”', 'ign')], note: 'The disk reads 500 MB a second here.' };
    } };
}


/* ---------- React: who renders again ---------- */
t_tree() {
  return { s: { at: 'app', memo: false, fn: false }, x: [{ at: 'r1' }, { at: 'chart' }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), T = { app: ['App', 0, 0, null, 0.2], head: ['Header', 3.2, -4.6, 'app', 0.3], list: ['OrderList', 3.2, -1.5, 'app', 1], search: ['Search', 3.2, 1.6, 'app', 0.3], chart: ['Chart', 3.2, 4.7, 'app', 12], r1: ['Row 1', 6.6, -3.2, 'list', 1], r2: ['Row 2', 6.6, -1.5, 'list', 1], r3: ['Row 3', 6.6, 0.2, 'list', 1] };
      const safe = s.memo && !s.fn, hit = {}, go = (k) => { hit[k] = 1; Object.keys(T).forEach((q) => { if (T[q][3] === k && !(safe && (q === 'list' || q === 'chart'))) go(q); }); }; go(s.at);
      const n = Object.keys(hit).length, ms = Object.keys(hit).reduce((a, k) => a + T[k][4], 0), kids = Object.keys(T).filter((k) => T[k][3]), kept = s.at === 'app' && safe;
      return { title: T[s.at][0] + '’s state changed', nodes: Object.keys(T).map((k) => { const [t, x, y, , cost] = T[k], big = k === 'chart', row = k[0] === 'r' && k !== 'r'; return N('box', k, x, y, { a: row ? 0.46 : 0.62, h: big ? 56 : row ? 20 : 26, f: hit[k] ? 1 : 0, ring: s.at === k, label: t, sub: s.at === k ? 'its state changed' : !hit[k] && kept && (k === 'list' || k === 'chart') ? 'same props: skipped' : big ? 'slow: 12 ms' : '', hot: s.at === k, lab: row ? [40, 6, 'start'] : k === 'app' ? [-52, 0, 'end'] : k === 'chart' ? [0, 52, 'middle'] : k === 'search' ? [6, 50, 'middle'] : [4, 50, 'middle'], tap: () => put({ at: k }) }); }),
        roads: [{ p: [[0, 0], [1.6, 0]] }, { p: [[1.6, -4.6], [1.6, 4.7]] }, ...['head', 'list', 'search', 'chart'].map((k) => ({ p: [[1.6, T[k][2]], [3.2, T[k][2]]] })), { p: [[3.2, -1.5], [5, -1.5]] }, { p: [[5, -3.2], [5, 0.2]] }, ...['r1', 'r2', 'r3'].map((k) => ({ p: [[5, T[k][2]], [6.6, T[k][2]]] }))],
        flows: kids.filter((k) => hit[k] && hit[T[k][3]]).map((k) => { const m = T[k][3] === 'app' ? 1.6 : 5, p = T[T[k][3]]; return { p: [[p[1] + 0.6, p[2]], [m, p[2]], [m, T[k][2]], [T[k][1] - 0.5, T[k][2]]], load: 0.7 }; }),
        reads: [['Rendered again', n + ' of 8', n > 5], ['Time', (ms < 1 ? ms.toFixed(1) : Math.round(ms)) + ' ms', ms > 10]],
        cap: s.at === 'app' ? (s.memo && s.fn ? 'memo is on, but App makes a new function on every render, so the props are never the same. It skips nothing.' : safe ? 'memo compares the props. They’re the same, so OrderList and Chart are skipped, and so is everything under them.' : 'App changed, so everything under it renders again, even the slow chart that has nothing new to show.') : n === 1 ? 'Only ' + T[s.at][0] + ' renders. Keep state next to what uses it, and most of the work disappears.' : 'The list and its rows render. Header, Search and Chart don’t even notice.',
        ctl: [c.sw('memo on OrderList and Chart', 'memo'), s.memo ? c.sw('App passes a new function every time', 'fn') : null, c.btn('Change App’s state', () => put({ at: 'app' }))], note: 'Tap any part to change its state. Times are made up.' };
    } };
}

/* ---------- React: keys ---------- */
t_keys() {
  return { s: { by: 'index', add: false }, x: [{ add: true }, { by: 'id', add: true }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), ix = s.by === 'index', D = s.add ? [['p', 'Pay rent'], ['m', 'Buy milk'], ['s', 'Call Sam']] : [['m', 'Buy milk'], ['s', 'Call Sam']], ys = [-3, 0, 3].slice(0, D.length), key = (i) => (ix ? String(i) : D[i][0]);
      const typed = (i) => (ix ? i === 0 : D[i][0] === 'm'), was = ix ? ['0', '1'] : ['m', 's'], made = D.map((_, i) => !was.includes(key(i))), chg = D.map((d, i) => ix && s.add && i < 2);
      return { title: ix ? 'key = the position' : 'key = the item’s own id', nodes: D.flatMap(([id, t], i) => [N('doc', 'd' + id, 0, ys[i], { s: 1.15, f: s.add && id === 'p' ? 1 : 0, from: [0, ys[i] - 1.4, 40], label: t, sub: 'key ' + key(i), lab: [-28, -14, 'end'] }), N('block', 'r' + key(i), 5.6, ys[i], { q: 0.95, n: 20, ratio: 0.62, f: made[i] ? 1 : chg[i] ? 0.5 : 0, pad: false, label: t, sub: typed(i) ? 'typed: “2 litres”' : made[i] ? 'new row' : 'nothing typed', hot: typed(i) && D[i][0] !== 'm', lab: [66, 2, 'start'] })]),
        roads: ys.map((y) => ({ p: [[0, y], [5.6, y]] })), flows: ys.map((y, i) => (made[i] || chg[i] ? { p: [[0.5, y], [4.6, y]], load: 1 } : null)).filter(Boolean),
        flags: s.add ? [ix ? { at: 'r0', t: 'Rent: “2 litres”?', up: 4 } : { at: 'rm', t: 'Moved along with its text', up: 4 }] : [{ at: ix ? 'r0' : 'rm', t: 'You typed “2 litres” here', up: 4 }],
        reads: [['Rows changed', s.add ? (ix ? '2, plus 1 new' : '1 new') : '0', s.add && ix], ['The note is on', !s.add || !ix ? 'Buy milk' : 'Pay rent', s.add && ix]],
        cap: !s.add ? 'Two items, and you’ve typed a note next to Buy milk. Now put a new item at the top.' : ix ? 'React sees keys 0 and 1 again, so it keeps those rows and only swaps the words. What you typed stays in row 0, next to the wrong item.' : 'The id moves with the item, so React moves the whole row, note and all, and makes just one new one.',
        ctl: [c.seg('Key', 'by', [['index', 'Its position'], ['id', 'Its id']], true), c.btn(s.add ? 'Take it out again' : 'Add “Pay rent” at the top', () => put({ add: !s.add }), true)], note: 'Left: your data. Right: the rows React keeps on the page.' };
    } };
}

/* ---------- React: two answers, wrong order ---------- */
t_race() {
  return { s: { a: 800, fix: false }, x: [{ a: 1000 }, { a: 200 }],
    f: (s, c) => {
      const N = this.nd.bind(this), U = 10 / 1100, X = (t) => t * U, start = 200, b = 500, cut = s.fix && s.a > start, late = s.a > b, last = cut || !late ? 'Ben' : 'Ana', end = cut ? b : Math.max(s.a, b);
      return { title: cut ? 'The old request is cancelled' : late ? 'The old answer arrives last' : 'This time you were lucky', nodes: [N('users', 'u', -2.1, 0.5, { n: 1, s: 1.35, label: 'You', sub: 'tap Ana, then Ben', lab: [-6, 34, 'middle'] }),
          N('span', 'a', 0, -1.8, { q: X(cut ? start : s.a), f: cut ? 0 : 0.3, pad: false, label: 'Ana', sub: cut ? 'cancelled' : 'back after ' + s.a + ' ms', hot: !cut && late, lab: [X(cut ? start : s.a) * 38 + 24, X(cut ? start : s.a) * 22 + 2, 'start'] }), N('span', 'b', X(start), 1.4, { q: X(b - start), f: 1, pad: false, label: 'Ben', sub: 'back after ' + (b - start) + ' ms', lab: [X(b - start) * 38 + 24, X(b - start) * 22 + 2, 'start'] }),
          N('screen', 'pg', X(end) + 0.3, 4.4, { s: 1.2, f: last === 'Ben' ? 1 : 0, label: last + '’s page', sub: 'you asked for Ben', hot: last !== 'Ben', lab: [-34, 0, 'end'] })],
        roads: [this.line(-0.6, -1.8, 11), this.line(-0.6, 1.4, 11)], air: [{ p: [[X(end), -3], [X(end), 3.4]], c: 'arc' }], flows: [], flags: cut ? [{ p: [X(start), -1.8, 6], t: 'controller.abort()', up: 6 }] : [],
        reads: [['You asked for', 'Ben'], ['The screen shows', last, last !== 'Ben']],
        cap: cut ? 'Tapping Ben runs the cleanup first, and that cancels Ana’s request. Only one answer can arrive.' : late ? 'Ana’s slow answer lands after Ben’s and overwrites it. The page now shows the wrong person, with no error anywhere.' : 'Ana came back first, so it looks right. Nothing in the code made sure of that.',
        ctl: [c.range('Ana’s answer takes', 'a', 100, 1000, 50, (v) => v + ' ms'), c.sw('Cancel the old request', 'fix')], note: 'You tap Ben 200 ms after Ana.' };
    } };
}

/* ---------- React: where the page is made ---------- */
t_rsc() {
  return { s: { how: 'csr' }, x: [{ how: 'csr' }, { how: 'ssr' }, { how: 'ssg' }, { how: 'rsc' }],
    f: (s, c) => {
      const N = this.nd.bind(this), D = { csr: ['br', 1800, 1900, 320, 'In the browser'], ssr: ['sv', 600, 1500, 320, 'On the server, every visit'], ssg: ['bd', 200, 1100, 320, 'At build time, once'], rsc: ['sv', 500, 800, 90, 'On the server'] }[s.how], [w, see, use, kb] = D, X = 3.6;
      const ch = this.chart('Milliseconds until you can', false), bar = (y, v, t, hot) => ch.rect(hot ? 'bar h' : 'bar', 10, y, Math.max(4, v / 9.5), 26).T(18 + v / 9.5, y + 18, this.num(v), 'k').T(10, y - 7, t, ''); bar(46, see, 'see something', true); bar(100, use, 'click it', false);
      return { title: s.how === 'csr' ? 'An empty page, then JavaScript' : s.how === 'ssr' ? 'Made fresh for every visit' : s.how === 'ssg' ? 'Made before anyone asked' : 'Only the clicky parts are sent', inset: ch,
        nodes: [N('dark', 'bd', -0.6, 0, { g: 'list', lit: w === 'bd', label: 'Build', sub: w === 'bd' ? 'makes the HTML' : 'packs the code', lab: [-10, 58, 'middle'] }), N('unit', 'sv', X, 0, { n: 1, s: 1.2, f: w === 'sv' ? 1 : 0.1, label: 'Server', sub: w === 'sv' ? 'makes the HTML' : 'only sends files', lab: [-30, 60, 'middle'] }), N('cyl', 'db', X, -3.7, { n: 1, s: 0.9, f: s.how === 'csr' ? 0.3 : 0.6, label: 'Data', lab: [52, 0, 'start'] }), N('screen', 'br', 8.2, 0, { s: 1.5, f: w === 'br' ? 1 : 0, label: 'Browser', sub: w === 'br' ? 'makes the HTML' : kb < 100 ? 'little left to do' : 'then adds the clicks', lab: [-8, 48, 'middle'] })],
        roads: [{ p: [[-0.6, 0], [8.2, 0]] }, { p: [[X, -3.7], [X, 0]] }], flows: [...(s.how === 'csr' ? [{ p: [[7.4, 0], [4.4, 0]], load: 1, k: 'is-ghost' }] : []), { p: [[X + 0.9, 0], [7.6, 0]], load: kb / 160 }, ...(s.how !== 'ssg' ? [{ p: [[X, -2.9], [X, -0.8]], load: 0.8 }] : [])],
        reads: [['HTML is made', D[4]], ['JavaScript sent', kb + ' KB', kb > 100]],
        cap: s.how === 'csr' ? 'The first page is empty. It downloads the code, then asks for the data, then draws. Fine behind a login, slow on a landing page.' : s.how === 'ssr' ? 'You see it early, but it still downloads all the code before the buttons work.' : s.how === 'ssg' ? 'Nothing is quicker than a finished file. The price is that it’s only as fresh as the last build.' : 'The server reads the data and sends the result. Only the parts marked use client cost the browser anything.',
        ctl: [c.seg('Render it', 'how', [['csr', 'Client side'], ['ssr', 'Server side'], ['ssg', 'Static'], ['rsc', 'Server Components']], true)], note: 'Numbers are illustrative.' };
    } };
}


/* ---------- Java: inside a HashMap ---------- */
t_hmap() {
  return { s: { n: 10, bad: false, pre: false }, x: [{ n: 48, pre: true }],
    f: (s, c) => {
      const N = this.nd.bind(this); let cap = s.pre ? 64 : 16, re = 0; for (let k = 1; k <= s.n; k++) { while (k > cap * 0.75) { cap *= 2; re++; } if (s.bad && k >= 9 && cap < 64) { cap *= 2; re++; } }
      const H = (i) => { if (s.bad) return 5; let h = Math.imul(i + 3, 2654435761) >>> 0; return (h ^ (h >>> 16)) >>> 0; }, cnt = Array(cap).fill(0); for (let i = 0; i < s.n; i++) cnt[H(i) & (cap - 1)]++;
      const rows = cap / 16, top = Math.max(...cnt), tree = cap >= 64 && top > 8 && (!s.bad || s.pre || s.n > 10), look = tree ? Math.ceil(Math.log2(top + 1)) : top, G = 0.72, at = cnt.indexOf(top);
      const nodes = cnt.map((q, i) => { const x = (i % 16) * G, y = (Math.floor(i / 16) - (rows - 1) / 2) * 1.05, t = tree && i === at; return N('block', 'b' + i, x, y, { q: 0.29, n: 7 + (t ? 40 : Math.min(q, 14) * 11), f: q ? 1 : 0, pad: false, from: [x, y, 0], label: i === at && q > 2 ? (t ? 'A tree of ' + q : q + ' in one bucket') : '', sub: '', lab: [0, -(24 + (t ? 40 : Math.min(q, 14) * 11)), 'middle'] }); });
      return { title: cap + ' buckets, ' + s.n + (s.n === 1 ? ' key' : ' keys'), nodes, roads: [], flows: [],
        reads: [['Steps to find a key', String(look), look > 4], ['Grown', re + (re === 1 ? ' time' : ' times'), re > 1]],
        cap: s.bad ? (tree ? 'Every key says the same number, so they all share one bucket. Past 8, Java turns that list into a tree, so ' + top + ' keys take ' + look + ' steps.' : 'Every key says the same number, so they pile up in one bucket. Your map is now a slow list.') : s.pre && s.n > 12 ? 'You told it how many to expect, so it never had to stop and grow.' : re ? 'More than three quarters full, so it doubled and shared the keys out again. Each one either stays or moves by the old size.' : s.n > 12 ? '' : 'hashCode picks the bucket, equals finds the key inside it. Spread them well and there’s hardly anything to search. The 13th key makes it grow.',
        ctl: [c.range('Keys', 'n', 0, 48, 1), c.sw('hashCode always returns 5', 'bad'), c.sw('Say the size up front', 'pre')], note: 'Taller means more keys in the same bucket.' };
    } };
}

/* ---------- Java: young, old and gone ---------- */
t_gc() {
  return { s: { n: 5, leak: false }, x: [{ n: 24, leak: true }, { n: 0 }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), made = s.n * 8, gcs = Math.floor(made / 24), eden = made - gcs * 24, keep = s.leak ? 8 : 2, OLD = 40; let sur = gcs ? keep : 0, old = Math.max(0, gcs - 1) * keep, major = 0; if (!s.leak) while (old > 12) { old -= 10; major++; } const oom = s.leak && old + sur >= OLD, o = Math.min(OLD, old);
      return { title: oom ? 'OutOfMemoryError' : s.leak ? 'Something still holds on to them' : 'Most objects die young', nodes: [N('floor', 'eden', 0.2, 0, { grid: [6, 4], q: eden, pad: false, label: 'Eden', sub: eden + ' of 24 full', lab: [-34, 74, 'middle'] }), N('floor', 'sur', 4.3, 0, { grid: [2, 4], q: sur, pad: false, label: 'Survivor', sub: 'lived through one', lab: [-26, 60, 'middle'] }), N('floor', 'old', 8.6, 0, { grid: [8, 5], q: o, pad: false, ring: false, label: 'Old generation', sub: o + ' of ' + OLD + ' full', hot: oom || o > 28, lab: [-30, 88, 'middle'] }), ...(s.leak ? [N('dark', 'root', 6.4, -4, { g: 'lock', label: 'static Map', sub: 'never lets go', lab: [52, 0, 'start'] })] : [])],
        roads: [{ p: [[1.8, 0], [3.7, 0]] }, { p: [[4.9, 0], [6.5, 0]] }, ...(s.leak ? [{ k: 'later', p: [[6.4, -4], [8.6, -4], [8.6, -1.4]] }] : [])], flows: gcs && !oom ? [{ p: [[1.8, 0], [3.7, 0]], load: s.leak ? 2.4 : 0.8 }, ...(gcs > 1 ? [{ p: [[4.9, 0], [6.5, 0]], load: s.leak ? 2.4 : 0.6 }] : [])] : [],
        flags: oom ? [{ at: 'old', t: 'No room left', up: 14 }] : eden === 0 && gcs ? [{ at: 'eden', t: 'Just swept: ' + (24 - keep) + ' gone', up: 4 }] : [],
        reads: [['Objects made', this.num(made)], ['Minor sweeps', String(gcs)], ['Major sweeps', String(major)]],
        cap: oom ? 'The collector can’t free what a static map still points to. It isn’t broken: as far as it knows, you want all of these.' : s.leak ? 'Every sweep, more objects survive, because the map still points at them. Watch the old generation: it only ever goes up.' : gcs === 0 ? 'New objects go into Eden. When its 24 places are taken, the collector sweeps it.' : 'Of 24 objects, only ' + keep + ' were still in use, so only ' + keep + ' had to be moved. That’s why sweeping Eden is cheap, however full it was.',
        ctl: [c.btn('Make 8 objects', () => put({ n: Math.min(24, s.n + 1) }), true), c.range('So far', 'n', 0, 24, 1, (v) => String(v * 8)), c.sw('Keep them in a static map', 'leak')], note: 'A tiny heap, so you can watch it fill.' };
    } };
}

/* ---------- Java: two threads, one number ---------- */
t_lost() {
  return { s: { how: 'none', t: 0 }, x: [{ how: 'lock', t: 2 }, { how: 'cas', t: 4 }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), M = { none: [[5, null, null, 'Two threads both want to add one. It starts at 5.'], [5, 5, null, 'A reads 5.'], [5, 5, 5, 'B reads 5 too, because A hasn’t written yet.'], [6, 6, 5, 'A writes 6.'], [6, 6, 6, 'B adds one to its old 5 and writes 6 as well. One of the two is lost.']], lock: [[5, null, null, 'This time there’s a lock, and only one thread can hold it.'], [5, 5, null, 'A takes the lock and reads 5.'], [5, 5, null, 'B wants in, but has to wait at the door.'], [6, 6, null, 'A writes 6 and lets go of the lock.'], [7, 6, 7, 'Now B reads 6 and writes 7. Both counted.']], cas: [[5, null, null, 'No lock. Each write says what it expects to find.'], [5, 5, null, 'A reads 5.'], [5, 5, 5, 'B reads 5 too.'], [6, 6, 5, 'A says: if it’s still 5, make it 6. It was, so it works.'], [7, 6, 7, 'B says: if it’s still 5… it isn’t. So B reads again, gets 6, and makes it 7.']] }[s.how], [v, a, b, cap] = M[s.t], end = s.t === 4, bad = s.how === 'none' && end, X = 4.2;
      const th = (id, y, val, t, act) => N('unit', id, 0, y, { n: 1, s: 1.15, f: act ? 1 : 0.1, no: val, label: t, sub: val == null ? (s.how === 'lock' && id === 'b' && s.t === 2 ? 'waiting' : '') : 'has ' + val, hot: s.how === 'lock' && id === 'b' && s.t === 2, lab: [-56, 4, 'end'] });
      return { title: s.how === 'none' ? 'count++ is three steps' : s.how === 'lock' ? 'One at a time' : 'Check, then swap', nodes: [th('a', -2.6, a, 'Thread A', s.t === 1 || s.t === 3), th('b', 2.6, b, 'Thread B', (s.t === 2 && s.how !== 'lock') || s.t === 4), N('cyl', 'v', 7.8, 0, { n: 2, f: v === 5 ? 0.4 : v === 6 ? 0.7 : 1, s: 1.1, no: v, label: 'count', sub: 'shared', hot: bad, lab: [60, -20, 'start'] }), ...(s.how === 'lock' ? [N('dark', 'k', X + 0.6, 0, { g: 'lock', s: 1.05, label: s.t === 0 || (s.t === 3) ? 'Lock: free' : 'Lock: ' + (s.t < 3 ? 'A has it' : 'B had it'), lab: [6, 56, 'middle'] })] : [])],
        roads: [{ p: [[0, -2.6], [3, -2.6], [3, 0], [7.8, 0]] }, { p: [[0, 2.6], [3, 2.6], [3, 0]] }], flows: s.t === 1 ? [{ p: [[6.7, 0], [3, 0], [3, -2.6], [0.9, -2.6]], load: 1 }] : s.t === 3 ? [{ p: [[0.9, -2.6], [3, -2.6], [3, 0], [6.7, 0]], load: 1 }] : s.t === 2 && s.how !== 'lock' ? [{ p: [[6.7, 0], [3, 0], [3, 2.6], [0.9, 2.6]], load: 1 }] : s.t === 4 ? [{ p: [[0.9, 2.6], [3, 2.6], [3, 0], [6.7, 0]], load: 1, k: bad ? 'is-bad' : '' }] : [],
        flags: bad ? [{ at: 'v', t: 'Should be 7', up: 4 }] : [], reads: [['count', String(v), bad], ['After two adds it should be', '7']], cap,
        ctl: [c.seg('Protect it with', 'how', [['none', 'Nothing'], ['lock', 'A lock'], ['cas', 'Compare and swap']], true), c.btn(end ? 'From the start' : 'Next moment', () => put({ t: end ? 0 : s.t + 1 }), true)], note: 'Moment ' + (s.t + 1) + ' of 5.' };
    } };
}

/* ---------- Java: deadlock ---------- */
t_dead() {
  return { s: { t: 2, ord: false }, x: [{ t: 2 }, { t: 3, ord: true }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), T = s.t, o = s.ord, A = T === 0 ? null : o ? (T < 3 ? 1 : 2) : 1, B = T === 0 ? null : o ? (T === 1 ? null : T === 2 ? 1 : 2) : 2, stuck = !o && T >= 2, own = (v) => (v ? 'held by ' + v : 'free');
      return { title: stuck ? 'Neither can move' : o ? 'Everyone takes A first' : 'Two transfers, two locks', nodes: [N('unit', 't1', 0, -2.6, { n: 1, s: 1.15, f: stuck ? 0 : 0.8, dead: false, ring: stuck, no: 1, label: 'Transfer 1', sub: o ? 'A, then B' : 'A, then B', lab: [-58, 4, 'end'] }), N('unit', 't2', 0, 3.4, { n: 1, s: 1.15, f: stuck ? 0 : 0.8, ring: stuck, no: 2, label: 'Transfer 2', sub: o ? 'A, then B' : 'B, then A', hot: !o, lab: [-10, 60, 'middle'] }), N('dark', 'a', 6, -2.6, { g: 'lock', s: 1.15, lit: !!A, label: 'Lock A', sub: own(A), lab: [56, 0, 'start'] }), N('dark', 'b', 6, 3.4, { g: 'lock', s: 1.15, lit: !!B, label: 'Lock B', sub: own(B), lab: [56, 0, 'start'] })],
        roads: [{ p: [[0, -2.6], [6, -2.6]] }, { p: [[0, 3.4], [6, 3.4]] }, { k: 'later', p: [[0, -2.6], [0, 0], [6, 0], [6, 3.4]] }, { k: 'later', p: [[0, 3.4], [0, 0.8], [6, 0.8], [6, -2.6]] }],
        flows: T === 0 ? [] : o ? (T === 1 ? [{ p: [[0.9, -2.6], [5.2, -2.6]], load: 1 }] : T === 2 ? [{ p: [[0, -1.8], [0, 0], [6, 0], [6, 2.6]], load: 1 }] : [{ p: [[0, 2.6], [0, 0.8], [6, 0.8], [6, -1.8]], load: 1 }]) : T === 1 ? [{ p: [[0.9, -2.6], [5.2, -2.6]], load: 1 }, { p: [[0.9, 3.4], [5.2, 3.4]], load: 1 }] : [{ p: [[0, -1.8], [0, 0], [6, 0], [6, 2.6]], load: 0.7, k: 'is-bad' }, { p: [[0, 2.6], [0, 0.8], [6, 0.8], [6, -1.8]], load: 0.7, k: 'is-bad' }],
        reads: [['Finished', o && T === 3 ? '1, and 2 is running' : stuck ? '0, for ever' : '0', stuck]],
        cap: T === 0 ? 'Both transfers need both locks. The order they take them in is all that matters.' : o ? (T === 1 ? 'Transfer 1 gets A. Transfer 2 wants A as well, so it waits, holding nothing.' : T === 2 ? 'Transfer 1 takes B too, does its work, and gives both back.' : 'Now Transfer 2 gets its turn. It waited for a moment, not for ever.') : T === 1 ? 'Each one takes the lock it wants first. So far, so good.' : 'Transfer 1 holds A and wants B. Transfer 2 holds B and wants A. They’ll wait for each other until you restart the app.',
        ctl: [c.sw('Always take the locks in the same order', 'ord', { t: 0 }), c.btn(T >= (o ? 3 : 2) ? 'From the start' : 'Next moment', () => put({ t: T >= (o ? 3 : 2) ? 0 : T + 1 }), true)], note: 'Dashed is the second lock each one needs.' };
    } };
}

/* ---------- Java: platform and virtual threads ---------- */
t_vt() {
  return { s: { n: 2000, v: false, cpu: false }, x: [{ n: 10000, v: true }],
    f: (s, c) => {
      const N = this.nd.bind(this), W = 100, P = 200, core = 8, rounds = Math.ceil(s.n / P), tm = s.cpu ? Math.ceil(s.n / core) * 10 : s.v ? W : rounds * W, wait = !s.cpu && !s.v ? Math.max(0, s.n - P) : 0, mb = s.v ? Math.max(1, Math.round(s.n * 0.002)) : P, sec = (q) => (q < 1000 ? q + ' ms' : (q / 1000).toFixed(q < 10000 ? 1 : 0) + ' s');
      return { title: s.v ? 'A thread for every task' : '200 threads to share', nodes: [N('users', 'u', 0, 0, { n: 6, label: this.num(s.n) + ' tasks', sub: wait ? this.num(wait) + ' in line' : 'nobody in line', hot: wait > 0, lab: [-6, 46, 'middle'] }), N('grid', 'th', 4.4, 0, { grid: [10, 8], gap: 0.34, pad: false, show: 1, n: s.v ? 80 : 40, q: s.cpu ? 4 : s.v ? Math.max(1, Math.round((s.n / 10000) * 80)) : Math.min(40, Math.round((s.n / P) * 40)), label: s.v ? 'Virtual threads' : 'Platform threads', sub: s.v ? this.num(s.n) + ', a few KB each' : '200, about 1 MB each', lab: [-60, 80, 'middle'] }),
          ...(s.v ? [N('tray', 'co', 4.4, -3.6, { len: 1.5, cells: 8, q: s.cpu ? 8 : 3, pad: false, label: '8 carrier threads', sub: s.cpu ? 'all busy' : 'free again while a task waits', lab: [70, 2, 'start'] })] : []), s.cpu ? N('box', 'cpu', 9.4, 0, { a: 0.7, h: 34, f: 1, label: '8 cores', sub: 'flat out', hot: true, lab: [-4, 58, 'middle'] }) : N('cyl', 'db', 9.4, 0, { n: 1, f: 0.5, label: 'Database', sub: 'answers in 100 ms', lab: [-6, 54, 'middle'] })],
        roads: [{ p: [[0, 0], [2.6, 0]] }, { p: [[6.2, 0], [9.4, 0]] }, ...(s.v ? [{ k: 'later', p: [[4.4, -3], [4.4, -1.5]] }] : [])], flows: [{ p: [[1, 0], [2.6, 0]], load: 2 }, { p: [[6.2, 0], [8.4, 0]], load: s.v && !s.cpu ? 3 : 1.4 }],
        reads: [['All done in', sec(tm), wait > 0 || s.cpu], ['Memory for stacks', mb + ' MB']],
        cap: s.cpu ? 'This is real work, not waiting. There are 8 cores, so more threads of either kind won’t make it any faster.' : s.v ? 'When a task waits, its virtual thread is put to one side and the carrier takes another. So ' + this.num(s.n) + ' can wait at the same time.' : wait ? 'Each thread just sits and waits for the database. All 200 are taken, so ' + this.num(wait) + ' tasks haven’t even started.' : 'There’s a thread for every task, so it’s fine. Turn up the number.',
        ctl: [c.range('Tasks at once', 'n', 100, 10000, 100, (v) => this.num(v)), c.sw('Virtual threads', 'v'), c.sw('Work instead of waiting', 'cpu')], note: 'Each task waits 100 ms, or works for 10 ms. Numbers are illustrative.' };
    } };
}

/* ---------- streams: pulled one by one ---------- */
t_pipe() {
  return { s: { how: 'lazy', k: 3, sort: false }, x: [{ k: 3 }, { how: 'list', sort: true }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), D = [[0, 1200], [1, 400], [1, 1500], [1, 90], [0, 2000], [1, 3000], [1, 700], [0, 50]], lazy = s.how === 'lazy', k = lazy ? Math.min(s.k, 3) : 8, seen = lazy ? (s.sort ? 8 : k) : 8, paid = D.slice(0, k).filter((d) => d[0]).length, chk = lazy ? k + paid : 8 + D.filter((d) => d[0]).length, found = lazy ? k >= 3 : true, X = [0, 3.6, 6.4, 9.2], mid = D.filter((d) => d[0]).length;
      return { title: lazy ? 'One order at a time' : 'The whole list, step by step', nodes: [N('tray', 'src', X[0], 0, { len: 1.6, cells: 8, q: lazy && !s.sort ? 8 - k : 0, pad: false, label: '8 orders', sub: lazy && !s.sort ? (8 - k) + (k < 3 ? ' to go' : ' never looked at') : 'all 8 read', lab: [-50, 60, 'middle'] }), N('dark', 'f1', X[1], 0, { g: 'filter', s: 1.05, label: 'isPaid', sub: (lazy ? k : 8) + ' checked', lab: [-14, 58, 'middle'] }), N('dark', 'f2', X[2], 0, { g: 'filter', s: 1.05, label: 'over 1000', sub: (lazy ? paid : mid) + ' checked', lab: [-14, 58, 'middle'] }), N('box', 'end', X[3], 0, { a: 0.62, h: 30, f: found ? 1 : 0, no: found ? '#3' : null, label: 'findFirst', sub: found ? 'order 3, 1500' : 'still looking', lab: [-6, 58, 'middle'] }),
          ...(!lazy ? [N('tray', 'm1', (X[1] + X[2]) / 2, -2.6, { len: 1.1, cells: 5, q: mid, pad: false, label: 'A new list', sub: mid + ' orders', lab: [20, -40, 'start'] }), N('tray', 'm2', (X[2] + X[3]) / 2, -2.6, { len: 0.8, cells: 3, q: 2, pad: false, label: 'And another', sub: '2 orders', lab: [40, -16, 'start'] })] : []), ...(lazy && s.sort ? [N('dark', 'so', 1.9, -2.9, { g: 'list', label: 'sorted()', sub: 'has to see all 8 first', hot: true, lab: [50, 0, 'start'] })] : [])],
        roads: [{ p: [[X[0], 0], [X[3], 0]] }, ...(!lazy ? [{ k: 'later', p: [[(X[1] + X[2]) / 2, 0], [(X[1] + X[2]) / 2, -2.2]] }, { k: 'later', p: [[(X[2] + X[3]) / 2, 0], [(X[2] + X[3]) / 2, -2.2]] }] : []), ...(lazy && s.sort ? [{ k: 'later', p: [[1.9, -2.3], [1.9, 0]] }] : [])], flows: [{ p: [[1.7, 0], [2.9, 0]], load: lazy ? 1 : 4 }, { p: [[4.3, 0], [5.7, 0]], load: lazy ? 0.8 : 3 }, ...(found ? [{ p: [[7.1, 0], [8.4, 0]], load: 0.8 }] : [])],
        reads: [['Orders read', String(seen), seen === 8], ['Checks made', String(chk)], ['Found', found ? 'Order 3' : 'not yet']],
        cap: !lazy ? 'filter, filter, first: each step finishes the whole list before the next begins, and builds a new list on the way. That’s how arrays in JavaScript do it.' : s.sort ? 'sorted can’t hand anything on until it has seen the last one, so all 8 are read, even for the first match.' : found ? 'Order 3 passes both checks, so findFirst says stop. The other five are never touched.' : 'findFirst asks for one, so one order walks through the checks. ' + (D[k - 1] && D[k - 1][0] ? 'Paid, but too small.' : 'Not paid, so it goes no further.'),
        ctl: [c.seg('How', 'how', [['lazy', 'A stream'], ['list', 'Lists']], true), lazy ? c.btn(k < 3 ? 'Pull the next one' : 'From the start', () => put({ k: k < 3 ? k + 1 : 1 }), true) : null, lazy ? c.sw('Add sorted()', 'sort') : null], note: '' || 'Looking for the first paid order over 1000.' };
    } };
}


/* ---------- Spring: who goes through the proxy ---------- */
t_proxy() {
  return { s: { how: 'this', bad: false }, x: [{ how: 'this', bad: true }, { how: 'bean', bad: true }],
    f: (s, c) => {
      const N = this.nd.bind(this), self = s.how === 'this', X = [0, 3.2, 6.4], P = 7.2;
      const nodes = [N('unit', 'c', X[0], 0, { n: 1, s: 0.95, f: 0.3, label: 'Controller', sub: 'importAll()', lab: [-14, 52, 'middle'] }), N('dark', 'p1', X[1], 0, { g: 'relay', s: 1.05, label: 'Proxy', sub: 'no @Transactional here', lab: [-10, 56, 'middle'] }), N('unit', 'all', X[2], 0, { n: 1, s: 1.15, f: 0.6, label: 'importAll', sub: 'loops over 5 orders', lab: [-22, 60, 'middle'] }),
        N('unit', 'one', self ? X[2] : X[2], -4.6, { n: 1, s: 1.15, f: self ? 0 : 1, ring: self, label: 'importOne', sub: self ? '@Transactional, ignored' : '@Transactional', hot: self, lab: [74, -10, 'start'] }), ...(self ? [] : [N('dark', 'p2', X[2], -2.3, { g: 'key', s: 0.95, lit: true, label: 'Its proxy', sub: 'begins, then commits', lab: [52, 0, 'start'] })]), N('cyl', 'db', 11.2, -1.4, { n: 2, f: s.bad ? (self ? 0.9 : 0.8) : 1, s: 0.95, label: 'Orders', sub: s.bad ? (self ? '4 whole, 1 half' : '4 whole') : '5 whole', hot: self && s.bad, lab: [-10, 50, 'middle'] })];
      return { title: self ? 'this.importOne()' : 'importer.importOne()', nodes, roads: [{ p: [[X[0], 0], [X[2], 0]] }, { p: [[X[2], 0], [X[2], -4.6]] }, { p: [[X[2], -4.6], [11.2, -4.6], [11.2, -1.4]] }],
        flows: [{ p: [[0.8, 0], [2.5, 0]], load: 0.8 }, { p: [[3.9, 0], [5.6, 0]], load: 0.8 }, { p: self ? [[X[2], -0.9], [X[2], -3.8]] : [[X[2], -3], [X[2], -3.9]], load: 2, k: self ? 'is-bad' : '' }, { p: [[7.3, -4.6], [11.2, -4.6], [11.2, -2.4]], load: 1 }],
        flags: self ? [{ p: [X[2], -2.3, 0], t: 'No proxy on this road', up: 4 }] : [],
        reads: [['Transactions', self ? '0' : '5', self], ['If order 3 fails', self ? 'half of it stays' : 'only that one goes', self]],
        cap: self ? (s.bad ? 'Order 3 was saved, its lines weren’t, and nothing undid it. There was no transaction to roll back.' : 'this is the plain object, not the bean. The call never meets a proxy, so nobody sees the annotation.') : s.bad ? 'Order 3 rolls back in its own transaction. The other four are already safe.' : 'The method moved to its own bean, so the call has to pass that bean’s proxy. It begins before and commits after.',
        ctl: [c.seg('Call it with', 'how', [['this', 'this.importOne()'], ['bean', 'another bean']], true), c.sw('Order 3 fails halfway', 'bad')], note: 'The same trap waits for @Async, @Cacheable and @PreAuthorize.' };
    } };
}

/* ---------- Spring: a request on its way in ---------- */
t_web() {
  return { s: { q: 'ok' }, x: [{ q: 'ok' }, { q: '404' }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), S = [['fil', 'Security filters', 'who are you?', 'dark', 'filter'], ['dis', 'DispatcherServlet', 'which method?', 'dark', 'split'], ['ctl', 'Controller', '@Valid checks the body', 'unit'], ['srv', 'Service', 'the rules', 'unit'], ['db', 'Repository', 'the rows', 'cyl']], R = { ok: [4, '201 Created', 'Through every check, saved, and back out with the address of the new order.'], '401': [0, '401 Unauthorized', 'No token, so the filters turn it away. Spring MVC never hears about it.'], '403': [0, '403 Forbidden', 'We know who you are, and you’re not allowed. That’s the last filter’s job.'], '400': [2, '400 Bad Request', 'The controller’s arguments are checked before your code runs. An empty order gets no further.'], '404': [4, '404 Not Found', 'The row isn’t there, so the service throws. One @RestControllerAdvice turns that into an answer.'] }[s.q], [stop, code, cap] = R, ok = s.q === 'ok', G = 2.45;
      return { title: ok ? 'All the way in' : 'Stopped at the ' + ['filters', 'dispatcher', 'controller', 'service', 'repository'][stop], nodes: [N('screen', 'u', -G, 0, { s: 1, f: 1, label: 'Client', lab: [-4, 36, 'middle'] }), ...S.map(([id, t, sub, k, g], i) => N(k, id, i * G, 0, Object.assign({ label: t, sub: i <= stop ? sub : 'never reached', lab: [k === 'cyl' ? 54 : 50, k === 'cyl' ? -22 : -20, 'start'], lit: i === stop && !ok, ring: i === stop && !ok && k !== 'dark', f: i <= stop ? (i === stop ? 1 : 0.5) : 0 }, k === 'dark' ? { g, s: 1 } : k === 'unit' ? { n: 1, s: 1 } : { n: 1, s: 0.9 })))],
        roads: [{ p: [[-G, 0], [4 * G, 0]] }, { k: 'later', p: [[stop * G, 0.9], [stop * G, 2.1], [-G, 2.1], [-G, 0.5]] }], flows: [{ p: [[-G + 0.4, 0], [Math.max(-0.7, stop * G - 0.8), 0]], load: 1 }, { p: [[stop * G, 0.9], [stop * G, 2.1], [-G, 2.1], [-G, 0.5]], load: 0.6, k: ok ? '' : 'is-bad' }],
        flags: [{ p: [stop ? (stop * G - G) / 2 : 0.5, 2.1, 0], t: code, up: 0 }], reads: [['Answer', code, !ok], ['Your code ran', stop > 2 ? 'yes' : 'no']], cap,
        ctl: [c.seg('Send', 'q', [['ok', 'A good order'], ['401', 'No token'], ['403', 'Wrong role'], ['400', 'An empty order'], ['404', 'An unknown id']], true)], note: 'The dashed road is the answer on its way back.' };
    } };
}

/* ---------- JPA: N+1 ---------- */
t_n1() {
  return { s: { how: 'lazy', n: 100 }, x: [{ how: 'lazy' }],
    f: (s, c) => {
      const N = this.nd.bind(this), B = 50, q = s.how === 'lazy' ? 1 + s.n : s.how === 'batch' ? 1 + Math.ceil(s.n / B) : 1, ms = s.how === 'lazy' ? q * 2 : s.how === 'batch' ? q * 3 : 6;
      return { title: q === 1 ? 'One query' : q + ' queries', nodes: [N('unit', 'app', 0, 0, { n: 1, s: 1.25, f: 0.4, label: 'Your app', sub: 'shows ' + s.n + (s.n === 1 ? ' order' : ' orders'), lab: [-20, 62, 'middle'] }), N('floor', 'q', 4.8, 0, { grid: [8, 13], q, pad: false, label: 'Trips to the database', sub: s.how === 'lazy' ? '1 for the list, ' + s.n + ' for the names' : s.how === 'batch' ? '1 for the list, ' + (q - 1) + (q > 2 ? ' for the names' : ' for the names') : 'orders and names together', hot: q > 10, lab: [-62, 118, 'end'] }), N('cyl', 'db', 10, 0, { n: 2, f: Math.min(1, 0.15 + q / 100), s: 1.1, label: 'Database', sub: q > 50 ? 'answering tiny questions' : '', lab: [-6, 58, 'middle'] })],
        roads: [{ p: [[0, 0], [2.7, 0]] }, { p: [[6.9, 0], [10, 0]] }], flows: [{ p: [[0.9, 0], [2.7, 0]], load: Math.min(4, 0.7 + q / 18) }, { p: [[6.9, 0], [8.8, 0]], load: Math.min(4, 0.7 + q / 18) }], flags: [],
        reads: [['Queries', String(q), q > 10], ['Database time', ms + ' ms', ms > 60]],
        cap: s.how === 'lazy' ? 'One query for the orders. Then the page asks each order for its customer’s name, and every one of those is a new trip.' : s.how === 'batch' ? 'Still lazy, but Hibernate asks for up to 50 customers at a time, with WHERE id IN (…).' : 'Ask for both in the same question. Best when you know the screen needs them.',
        ctl: [c.seg('Customers come', 'how', [['lazy', 'One by one'], ['batch', '50 at a time'], ['join', 'JOIN FETCH']], true), c.range('Orders on the page', 'n', 1, 100, 1)], note: 'Each cube is one query. 2 ms a trip here.' };
    } };
}

/* ---------- Spring: propagation ---------- */
t_tx() {
  return { s: { how: 'req', bad: true, cat: true, out: false }, x: [{ how: 'new' }],
    f: (s, c) => {
      const N = this.nd.bind(this), nw = s.how === 'new', ns = s.how === 'nes', thrown = s.bad && !s.cat, outFail = thrown || s.out; let ord = !outFail, aud = !s.bad; if (s.how === 'req') { if (s.bad) ord = false; aud = ord && !s.bad; } if (ns) aud = aud && ord;
      const trap = s.how === 'req' && s.bad && s.cat && !s.out, X = 4.4;
      return { title: nw ? 'Two separate transactions' : ns ? 'One, with a savepoint' : 'One transaction for both', nodes: [N('slab', 'z1', nw ? 1.4 : 2.9, 0, { ax: nw ? 1.5 : 3.1, ay: 1.5, lit: !nw || ord, label: 'Transaction 1', lab: [nw ? -44 : -76, nw ? 84 : 116, 'middle'] }), ...(nw || ns ? [N('slab', 'z2', X + 0.2, 0, { ax: 1.25, ay: ns ? 1.1 : 1.5, h: 10, lit: nw && aud, label: nw ? 'Transaction 2' : 'Savepoint', lab: [nw ? -34 : 78, nw ? 78 : 26, nw ? 'middle' : 'start'] })] : []),
          N('unit', 'o', 1.2, 0, { n: 1, s: 1.15, f: s.out ? 0 : 0.8, dead: s.out, pad: false, label: 'placeOrder', sub: s.out ? 'fails at the end' : s.bad && s.cat ? 'catches it' : '', hot: s.out, lab: [-60, -24, 'end'] }), N('unit', 'a', X + 0.2, 0, { n: 1, s: 1.05, f: s.bad ? 0 : 0.8, dead: s.bad, pad: false, label: 'writeAudit', sub: s.bad ? 'throws' : '', hot: s.bad, lab: [52, -26, 'start'] }), N('doc', 'ro', 9.4, 1.5, { s: 1.35, f: ord ? 1 : 0, ghost: !ord, label: 'Order', sub: ord ? 'saved' : 'gone', hot: !ord, lab: [32, -16, 'start'] }), N('doc', 'ra', 9.4, -2, { s: 1.35, f: aud ? 1 : 0, label: 'Audit note', sub: aud ? 'saved' : 'gone', hot: !aud, lab: [32, -16, 'start'] })],
        roads: [{ p: [[1.2, 0], [X, 0]] }, { p: [[X + 0.2, 0], [7.4, 0]] }, { p: [[7.4, -2], [7.4, 1.5]] }, { p: [[7.4, -2], [9.4, -2]] }, { p: [[7.4, 1.5], [9.4, 1.5]] }], flows: [...(ord ? [{ p: [[7.4, 0], [7.4, 1.5], [9, 1.5]], load: 1 }] : []), ...(aud ? [{ p: [[7.4, 0], [7.4, -2], [9, -2]], load: 1 }] : [])],
        flags: trap ? [{ at: 'o', t: 'UnexpectedRollbackException', up: 4 }] : [], reads: [['Order', ord ? 'saved' : 'lost', !ord], ['Audit note', aud ? 'saved' : 'lost', !aud], ['Connections', nw ? '2 at once' : '1', nw]],
        cap: trap ? 'You caught the error and carried on, but they share one transaction, and it was already marked to roll back. The commit fails anyway.' : s.how === 'req' ? (ord ? 'They share one transaction, so they’re saved together.' : 'They share one transaction, so they’re lost together.') : nw ? (aud && !ord ? 'The audit note has its own transaction, so it survives when the order doesn’t. This is what it’s for.' : ord && !aud ? 'Only the note is undone. The order never felt it.' : ord ? 'Two transactions, two commits. It also needs two connections at the same moment, so don’t use it everywhere.' : 'Nobody caught the error, so it went on to fail the order as well.') : ord && !aud ? 'Roll back to the savepoint, and carry on. The order is still fine.' : ord ? 'A savepoint costs little, and it only matters when something fails.' : 'The savepoint is inside the big one. When that goes, everything in it goes.',
        ctl: [c.seg('writeAudit is', 'how', [['req', 'REQUIRED'], ['new', 'REQUIRES_NEW'], ['nes', 'NESTED']], true), c.sw('It throws', 'bad'), s.bad ? c.sw('placeOrder catches it', 'cat') : null, c.sw('placeOrder fails later', 'out')], note: 'placeOrder calls writeAudit, on another bean.' };
    } };
}


/* ---------- Docker: the layer cache ---------- */
t_layer() {
  return { s: { ch: 'code', good: false, two: false }, x: [{ two: true, good: true }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), L = s.good ? [['FROM node', 'base', 6], ['COPY package.json', 'pkg', 1], ['RUN npm ci', '', 48], ['COPY . .', 'code', 1], ['RUN npm run build', '', 20]] : [['FROM node', 'base', 6], ['COPY . .', 'code', 1], ['RUN npm ci', '', 48], ['RUN npm run build', '', 20]], at = s.ch === 'none' ? 99 : L.findIndex((l) => l[1] === (s.ch === 'pkg' && !s.good ? 'code' : s.ch)), sec = L.reduce((a, l, i) => a + (i >= at ? l[2] : 0), 0), H = 28, n = L.length;
      const nodes = L.map(([t, id, w], i) => N('block', t, 1.6, 0, { z: i * (H + 7), q: 1.15, n: H, f: i >= at ? 1 : 0, pad: false, up: i * 3, label: t, sub: i >= at ? (w > 1 ? w + ' s' : 'about 1 s') : 'from the cache', hot: i === at, lab: [96, 0, 'start'], lz: i * 0 + 10, tap: id ? () => put({ ch: id }) : undefined }));
      const two = s.two ? [N('block', 'f1', 9.2, 0, { z: 0, q: 0.9, n: 20, f: 0, pad: false, label: 'node, small', lab: [76, 0, 'start'], lz: 8 }), N('block', 'f2', 9.2, 0, { z: 26, q: 0.9, n: 20, f: sec ? 1 : 0, pad: false, up: 3, label: 'what you built', lab: [76, 0, 'start'], lz: 8, from: [1.6, 0, 130] })] : [];
      return { title: s.ch === 'none' ? 'Nothing changed' : at === 0 ? 'A new base image' : s.ch === 'code' ? 'You changed one line of code' : 'You added a library', nodes: [...nodes, ...two], roads: s.two ? [{ p: [[3, 0], [8.2, 0]] }] : [], flows: s.two && sec ? [{ p: [[3, 0], [8.2, 0]], load: 0.8 }] : [],
        reads: [['This build', sec ? sec + ' s' : 'under 1 s', sec > 40], ['Steps repeated', Math.max(0, n - Math.min(at, n)) + ' of ' + n], ['Image you ship', s.two ? 'about 180 MB' : 'about 1.2 GB', !s.two]],
        cap: s.ch === 'none' ? 'Every layer is the same as last time, so Docker does nothing at all.' : at === 0 ? 'Everything stands on this one, so everything is built again. That’s fair, and it doesn’t happen often.' : s.ch === 'code' ? (s.good ? 'The libraries sit below your code, so npm ci is skipped. Only the last two steps run.' : 'Your code is copied before npm ci, so one changed line throws away the libraries too, and they’re all fetched again.') : s.good ? 'The list of libraries changed, so this time npm ci really has to run.' : 'It’s all in one COPY, so Docker can’t tell a new library from a new comma.',
        ctl: [c.seg('What changed', 'ch', [['code', 'My code'], ['pkg', 'A library'], ['base', 'The base image'], ['none', 'Nothing']], true), c.sw('Copy package.json first', 'good'), c.sw('Second stage for the result', 'two')], note: 'Blue is built again. A layer that changes takes everything above it along. Times are illustrative.' };
    } };
}

/* ---------- Docker: what localhost means ---------- */
t_net() {
  return { s: { ad: 'local', port: 'all', net: true }, x: [{ net: false }],
    f: (s, c) => {
      const N = this.nd.bind(this), ok = s.ad === 'db' && s.net, me = s.port !== 'none', out = s.port === 'all', A = [4.6, 0], D = [9.4, 0];
      return { title: ok ? 'db is a name Docker knows' : s.ad === 'local' ? 'localhost is the container itself' : 'Two networks, no road between them', zones: [{ b: s.net ? [2.5, -2.1, 11.9, 2.45] : [2.5, -2.1, 6.7, 2.45], at: [s.net ? 7.1 : 4.6, 3.1], a: 'middle', t: s.net ? 'network: shop' : 'network: a' }, ...(s.net ? [] : [{ b: [7.4, -2.1, 11.9, 2.45], at: [9.6, 3.1], a: 'middle', t: 'network: b' }])],
        nodes: [N('screen', 'me', -0.6, 0, { s: 1.15, f: me ? 1 : 0, label: 'Your laptop', sub: me ? 'localhost:8080 works' : 'can’t get in', hot: !me, lab: [-12, 42, 'middle'] }), N('users', 'x', 1.6, -4.4, { n: 3, s: 0.9, dim: !out, label: 'Strangers', sub: out ? 'can reach it too' : 'can’t reach it', hot: out, lab: [54, -8, 'start'] }), N('box', 'api', A[0], A[1], { a: 0.85, h: 44, f: ok ? 0.6 : 0.2, label: 'api', sub: 'port 8080', lab: [-34, 72, 'middle'] }), N('cyl', 'db', D[0], D[1], { n: 2, s: 1, f: ok ? 0.8 : 0.3, label: 'db', sub: 'port 5432', lab: [0, 56, 'middle'] })],
        roads: [{ p: [[-0.6, 0], A], k: me ? undefined : 'later' }, { p: [[1.6, -4.4], [1.6, 0]], k: out ? undefined : 'later' }, ...(s.net ? [{ p: [A, D] }] : [])],
        air: s.ad === 'local' ? [{ p: Array.from({ length: 13 }, (_, k) => { const t = (k / 12) * Math.PI; return [A[0] + Math.cos(t) * 0.6, A[1] - Math.cos(t) * 0.6, 44 + Math.sin(t) * 40]; }), c: 'arc' }] : [], flows: [...(me ? [{ p: [[0, 0], [3.7, 0]], load: 1 }] : []), ...(out ? [{ p: [[1.6, -3.6], [1.6, 0], [3.7, 0]], load: 0.7, k: 'is-ghost' }] : []), ...(ok ? [{ p: [[5.5, 0], [8.4, 0]], load: 1.2 }] : [])],
        flags: s.ad === 'local' ? [{ at: 'api', t: 'Connection refused', up: 36 }] : !s.net ? [{ at: 'api', t: 'Unknown host: db', up: 4 }] : [],
        reads: [['api finds the database', ok ? 'yes' : 'no', !ok], ['Open to the world', out ? 'yes' : 'no', out]],
        cap: s.ad === 'local' ? 'Inside a container, localhost means that container. api is asking itself for a database, and it hasn’t got one.' : !s.net ? 'Names only work between containers on the same network. Put them both on shop.' : out ? 'api finds db by name. But -p 8080:8080 opens the port to everyone who can reach this machine, not only to you.' : me ? 'api finds db by name, and only this machine can open the page.' : 'api finds db by name. Nothing is published, so the only way in is from another container.',
        ctl: [c.seg('api connects to', 'ad', [['local', 'localhost:5432'], ['db', 'db:5432']], true), c.seg('Publish', 'port', [['none', 'Nothing'], ['me', '127.0.0.1:8080'], ['all', '8080']], true), c.sw('Same network', 'net')], note: 'The dashed road is closed.' };
    } };
}

/* ---------- Kubernetes: what you asked for, and what there is ---------- */
t_pods() {
  return { s: { want: 4, kill: 0, down: false, more: false }, x: [{ want: 9 }, { want: 9, down: true }], zk: ['more'],
    f: (s, c, put) => {
      const N = this.nd.bind(this), up = [0, 1, 2, ...(s.more ? [3] : [])], live = up.filter((i) => !(s.down && i === 1)), CAP = 3, room = live.length * CAP, run = Math.min(s.want, room), pend = s.want - run, X = 3.7, G = 2.75, pos = (i) => X + i * G, cy = 0.9;
      const slot = []; for (let k = 0; k < CAP; k++) live.forEach((i) => slot.push([i, k])); const base = s.kill * 1, pods = Array.from({ length: s.want }, (_, i) => { const r = i < run ? slot[i] : null, x = r ? pos(r[0]) : -0.7 + (i - run) * 0.85, y = r ? cy + (r[1] - 1) * 1.05 : 2.5, id = 'p' + (r ? r[0] + '-' + r[1] : 'w' + (i - run)) + (s.gone && s.gone.k === (r ? r[0] + '-' + r[1] : '') ? '-' + s.gone.n : ''); return N('box', id, x, y, { a: 0.36, h: 24, f: r ? 1 : 0, ghost: !r, pad: false, from: [0.4, -2.2, 60], tap: r ? () => put({ kill: s.kill + 1, gone: { k: r[0] + '-' + r[1], n: s.kill + 1 } }) : undefined }); });
      return { title: pend ? pend + ' waiting for a place' : run + ' asked for, ' + run + ' running', nodes: [N('dark', 'cp', 0.4, -2.2, { g: 'tree', s: 1.15, lit: true, label: 'Control plane', sub: 'wants ' + s.want, lab: [-20, 62, 'middle'] }), ...up.map((i) => N('slab', 'n' + i, pos(i), cy, { ax: 1.02, ay: 1.72, h: 12, dead: s.down && i === 1, label: 'Node ' + (i + 1), sub: s.down && i === 1 ? 'lost' : 'room for ' + CAP, hot: s.down && i === 1, lab: [-46, 86, 'middle'] })), ...pods, ...(pend ? [N('none', 'pd', -0.7 + (pend - 1) * 0.42, 2.5, { pad: false, label: 'Pending', sub: 'nowhere to run', hot: true, lab: [-34, 48, 'middle'] })] : [])],
        roads: [{ p: [[0.4, -2.2], [pos(up.length - 1), -2.2]] }, ...up.map((i) => ({ p: [[pos(i), -2.2], [pos(i), cy - 1.7]], k: s.down && i === 1 ? 'later' : undefined }))], flows: live.map((i) => ({ p: [[1.2, -2.2], [pos(i), -2.2], [pos(i), cy - 1.8]], load: 0.35, k: 'is-ghost' })),
        reads: [['You asked for', String(s.want)], ['Running', String(run), pend > 0], ['Replaced so far', String(s.kill)]],
        cap: pend ? (s.more ? 'Even with a fourth node there isn’t room for them all.' : 'The nodes are full, so ' + (pend === 1 ? 'one pod waits' : pend + ' pods wait') + '. More pods don’t help now. You need another node.') : s.down ? 'A whole node went away. After a few minutes its pods are started again on the ones that are left, and nobody has to be woken up.' : s.kill ? 'You removed one, and a new one took its place. You never said “start a pod”. You said how many there should be.' : 'You say how many you want. Kubernetes keeps comparing that with what’s there, and closes the gap.',
        ctl: [c.step('Pods you want', 'want', 1, 9, 'a pod'), c.sw('Lose node 2', 'down'), c.sw('Add a node', 'more')], note: 'Tap a pod to kill it, and see what happens.' };
    } };
}

/* ---------- Kubernetes: more visitors, more pods ---------- */
t_hpa() {
  return { s: { rps: 600, req: true, ex: false }, x: [{ rps: 2400 }],
    f: (s, c) => {
      const N = this.nd.bind(this), PER = 100, want = s.req ? this.clamp(Math.ceil(s.rps / (PER * 0.7)), 3, 20) : 3, cpu = s.rps / (want * PER), db = want * 10, LIM = 100, over = cpu > 1, late = db > LIM;
      return { title: s.req ? want + (want === 20 ? ' pods, and that’s the limit' : ' pods') : 'Three pods, whatever happens', nodes: [N('users', 'u', 0, 0, { n: 6, label: this.num(s.rps), sub: 'requests a second', lab: [-4, 46, 'middle'] }), N('grid', 'pods', 4.8, 0, { grid: [5, 4], gap: 0.72, ch: 20, pad: false, show: 1, n: want, q: want, label: want + ' of 20 pods', sub: Math.round(cpu * 100) + '% of the CPU they asked for', hot: over, lab: [-72, 92, 'middle'] }), N('dark', 'hpa', 4.8, -4.2, { g: s.req ? 'search' : 'lock', s: 1.1, lit: s.req, label: 'Autoscaler', sub: s.req ? 'aims for 70%' : 'can’t work out a %', hot: !s.req, lab: [54, 0, 'start'] }), N('cyl', 'db', 10, 0, { n: 2, s: 1.05, f: Math.min(1, db / LIM), ring: late, label: 'Database', sub: db + ' of ' + LIM + ' connections', hot: late, lab: [-10, 58, 'middle'] })],
        roads: [{ p: [[0, 0], [2.9, 0]] }, { p: [[6.7, 0], [10, 0]] }, { k: 'later', p: [[4.8, -3.6], [4.8, -1.6]] }], flows: [{ p: [[1, 0], [2.9, 0]], load: 0.6 + s.rps / 600 }, { p: [[6.7, 0], [8.8, 0]], load: 0.6 + Math.min(s.rps, want * PER) / 700 }],
        flags: late ? [{ at: 'db', t: 'Too many connections', up: 4 }] : over && !late ? [{ p: [4.8, 0, 34], t: 'Slow for everyone', up: 44 }] : [],
        reads: [['CPU per pod', Math.round(cpu * 100) + '%', over], ['Database connections', String(db), late]],
        cap: !s.req ? 'No CPU request on the container, so “70% of what it asked for” means nothing. The autoscaler is there, and never does a thing.' : late ? 'The pods scaled fine. But each one opens 10 connections, and the database only takes ' + LIM + '. You moved the problem, you didn’t solve it.' : over ? 'Twenty is as far as it may go.' : want === 3 ? 'Never fewer than three, so losing one doesn’t hurt.' : 'Visitors go up, the CPU goes past 70%, and pods are added until it’s back.',
        ctl: [c.range('Requests a second', 'rps', 50, 2400, 50, (v) => this.num(v)), c.sw('CPU request is set', 'req')], note: 'One pod can handle 100 requests a second here.' };
    } };
}

/* ---------- AWS: what it costs when nobody comes ---------- */
t_bill() {
  const V = [0, 0.1, 1, 5, 10, 20, 40];
  return { s: { how: 'less', v: 1, nat: false, dev: false }, x: [{ how: 'cont', nat: true, v: 6 }],
    f: (s, c) => {
      const N = this.nd.bind(this), m = V[s.v], less = s.how === 'less', cont = s.how === 'cont', T = Math.max(1, Math.ceil(m / 20)), I = less ? [['Requests', Math.max(0, m - 1) * 0.2 + m * 1.0 + m * 0.7], ['Domain', 0.5]] : cont ? [['Load balancer', 16], [T > 1 ? T + ' containers' : 'Container', 9 * T], ['Database', 14], ['Address', 3.6 * T], ['Domain', 0.5]] : [['One server', 10], ['Address', 3.6], ['Domain', 0.5]]; if (s.nat) I.push(['NAT gateway', 33]);
      const idle = (less ? 0.5 : cont ? 16 + 9 + 14 + 3.6 + 0.5 : 14.1) + (s.nat ? 33 : 0), sum = I.reduce((a, q) => a + q[1], 0), K = 2.3, usd = (q) => (q > 0 && q < 1 ? '$' + q.toFixed(2) : '$' + Math.round(q)); let z = 0;
      const st = I.map(([t, v], i) => { const h = Math.max(4, v * K), n = N('block', 'b' + t.replace(/^\d+ /, '').replace(/s$/, ''), 5.6, 0, { z, q: 1.05, n: h, f: t === 'NAT gateway' || (i === 0 && !s.nat) ? 1 : 0, pad: false, up: i * 3, label: v * K >= 8 ? t + ', ' + usd(v) : '', hot: t === 'NAT gateway', lab: [90, 5 - h / 2, 'start'], lz: 0.001 }); z += h + 2; return n; });
      const full = !less && !cont && m > 20;
      return { title: less ? 'Pay for each request' : cont ? 'Pay for each hour' : 'Pay for one machine', nodes: [N('users', 'u', 0, 0, { n: Math.max(1, Math.min(6, s.v + 0)), s: 1.05, dim: !m, label: m ? (m < 1 ? '100,000' : m + ' million') : 'Nobody', sub: 'requests a month', lab: [-6, 46, 'middle'] }), ...st, ...(full ? [N('dark', 'full', 2.8, 0, { g: 'lock', label: 'Full', lab: [0, 52, 'middle'] })] : [])], roads: [{ p: [[0, 0], [4.5, 0]] }], flows: m ? [{ p: [[1, 0], [4.4, 0]], load: 0.4 + s.v * 0.5 }] : [], flags: [],
        reads: [['This month', 'about ' + usd(sum), sum > 60], ['If nobody comes', 'about ' + usd(idle), idle > 30]],
        cap: s.nat ? 'A NAT gateway costs about $33 a month just to exist, and tutorials like to make three. Look for it first when a bill surprises you.' : less ? (m === 0 ? 'Nobody came, so you pay for the domain name and nothing else.' : m > 20 ? 'At this many requests, paying for each one stops being the cheap option. Compare it with containers.' : 'Nothing runs until someone asks. For a side project it’s almost free.') : cont ? (m === 0 ? 'Nobody came, and it costs just as much. The load balancer and the database bill by the hour.' : 'Your Spring Boot app as it is. The price hardly moves, busy or quiet.') : full ? 'One machine has an end. After this you need a bigger one, or another shape.' : 'The cheapest thing that’s always on. If it breaks at night, you’re the one who gets up.',
        ctl: [c.seg('Build it as', 'how', [['less', 'Serverless'], ['cont', 'Containers'], ['one', 'One server']], true), c.range('Requests a month', 'v', 0, 6, 1, (v) => (V[v] ? (V[v] < 1 ? '100k' : V[v] + 'M') : 'none')), c.sw('Add a NAT gateway', 'nat')], note: 'Rough prices from your lesson, us-east-1, December 2026. Check the calculator before you build.' };
    } };
}

/* ---------- Google Cloud: scale to zero ---------- */
t_run() {
  return { s: { n: 0, min: 0, sql: false, lb: false }, x: [{ n: 800, sql: true, lb: true }],
    f: (s, c) => {
      const N = this.nd.bind(this), C = 80, need = Math.ceil(s.n / C), run = Math.min(10, Math.max(need, s.min)), idle = Math.max(0, s.min - need), cost = s.min * 15 + (s.sql ? 9 : 0) + (s.lb ? 18 : 0), cold = s.min === 0;
      return { title: run === 0 ? 'Nothing is running' : run + (run === 1 ? ' instance' : ' instances'), nodes: [N('users', 'u', 0, 0, { n: s.n ? Math.min(6, 1 + Math.floor(s.n / 140)) : 1, dim: !s.n, label: s.n ? this.num(s.n) + ' at once' : 'Nobody', lab: [-4, 46, 'middle'] }), ...(s.lb ? [N('dark', 'lb', 2.7, 0, { g: 'split', lit: true, label: 'Load balancer', sub: '~$18 a month', hot: true, lab: [-34, 56, 'middle'] })] : []), N('grid', 'run', 6.7, 0, { grid: [5, 2], gap: 0.86, ch: 24, pad: false, show: 1, n: run, q: Math.max(0, run - idle), label: 'Cloud Run', sub: run ? (idle ? idle + ' kept warm for nobody' : 'up to ' + C + ' requests each') : 'scaled to zero', hot: idle > 0, lab: [-50, 84, 'middle'] }), ...(s.sql ? [N('cyl', 'db', 11.2, 0, { n: 1, s: 1.05, f: 1, label: 'Cloud SQL', sub: '~$9, day and night', hot: true, lab: [-6, 56, 'middle'] })] : [N('box', 'fs', 11.2, 0, { a: 0.62, h: 28, f: s.n ? 0.6 : 0, label: 'Firestore', sub: 'free every day', lab: [-6, 56, 'middle'] })])],
        roads: [{ p: [[0, 0], [11.2, 0]] }], flows: s.n ? [{ p: [[1, 0], [s.lb ? 2 : 4.6, 0]], load: 0.7 + s.n / 300 }, ...(s.lb ? [{ p: [[3.4, 0], [4.6, 0]], load: 2 }] : []), { p: [[8.8, 0], [10.3, 0]], load: 0.7 + s.n / 400 }] : [], flags: !s.n && cold ? [{ p: [6.7, 0, 10], t: 'First visitor waits a few seconds', up: 4 }] : [],
        reads: [['A month', cost ? 'about $' + cost : 'about $0', cost > 20], ['After a quiet hour', cold ? 'cold start' : 'answers at once']],
        cap: cost === 0 ? (s.n ? 'Instances appear as people arrive, and the free tier covers a small app.' : 'Nobody’s there, so nothing runs and nothing is billed. The price is that the first visitor has to wait for it to start.') : s.min && !s.sql && !s.lb ? 'No more cold starts, but you now pay for an instance that mostly sits there.' : 'Cloud Run itself is hardly ever the cost. It’s what you put around it, and that runs all night.',
        ctl: [c.range('People at once', 'n', 0, 800, 20), c.step('Kept warm', 'min', 0, 3, 'an instance'), c.sw('Cloud SQL', 'sql'), c.sw('Load balancer', 'lb')], note: 'Rough monthly prices from your lesson. Check the calculator before you build.' };
    } };
}

topics() { return this.all || (this.all = { clos: this.t_clos(), proto: this.t_proto(), rate: this.t_rate(), par: this.t_par(), pool: this.t_pool(), stream: this.t_stream(), tree: this.t_tree(), keys: this.t_keys(), race: this.t_race(), rsc: this.t_rsc(), hmap: this.t_hmap(), gc: this.t_gc(), lost: this.t_lost(), dead: this.t_dead(), vt: this.t_vt(), pipe: this.t_pipe(), proxy: this.t_proxy(), web: this.t_web(), n1: this.t_n1(), tx: this.t_tx(), layer: this.t_layer(), net: this.t_net(), pods: this.t_pods(), hpa: this.t_hpa(), bill: this.t_bill(), run: this.t_run() }); }
}
