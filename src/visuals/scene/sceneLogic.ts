/* eslint-disable */
// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// so the next design drop diffs cleanly.
import { EngineLogic as Engine } from './engineLogic'

/*
 * The other four Scaling Topics' scenes, from docs/Design's Scene (A() to D()):
 * a starting set of settings for each Step, and how to draw them.
 */
export abstract class SceneLogic<P = any, S = any> extends Engine<P, S> {
state = {};
/* ---------- geometry: x is the request path, y is side by side, z is up ---------- */
K = (() => {
  const U = 44, C = U * 0.8660254, S = U * 0.5, o = [170, 104];
  const P = (x, y, z) => [o[0] + (x - y) * C, o[1] + (x + y) * S - (z || 0)];
  const f = (n) => n.toFixed(1), pl = (a) => 'M' + a.map((p) => f(p[0]) + ' ' + f(p[1])).join(' L'), p = (c, d) => ({ c: 'p ' + c, d });
  const box = (x, y, z, ax, ay, h) => {
    const at = (i, j, k) => P(x + i * ax, y + j * ay, z + k), s = (A, B, lo, hi) => pl([at(...A, lo), at(...B, lo), at(...B, hi), at(...A, hi)]) + 'Z';
    return { l: (lo, hi) => s([-1, 1], [1, 1], lo, hi), r: (lo, hi) => s([1, 1], [1, -1], lo, hi), t: pl([at(-1, 1, h), at(1, 1, h), at(1, -1, h), at(-1, -1, h)]) + 'Z',
      v: (m, e, t) => pl([at(-1 + 2 * m, 1, t), at(-1 + 2 * e, 1, t)]) };
  };
  const dia = (x, y, a, b) => { b = b == null ? a : b; return pl([P(x - a, y + b), P(x + a, y + b), P(x + a, y - b), P(x - a, y - b)]) + 'Z'; };
  const solid = (b, h, fl, ex) => {
    const r = [p('ml', b.l(0, h)), p('mr', b.r(0, h))]; if (fl > 0.01) r.push(p('ol', b.l(0, h * Math.min(1, fl))), p('or', b.r(0, h * Math.min(1, fl))));
    return r.concat([p('eg', b.l(0, h)), p('eg', b.r(0, h)), p(fl > 0.97 ? 'ot' : 'mt', b.t)], ex || []);
  };
  const cube = (x, y, z, a, h) => { const b = box(x, y, z, a, a, h); return [p('ql', b.l(0, h)), p('qr', b.r(0, h)), p('qt', b.t)]; };
  const cyl = (x, y, z, n, fl, k, D0) => {
    const [cx, cy] = P(x, y, z), rx = 47 * k, ry = 27.1 * k, D = (D0 || 32) * k, yt = cy - n * D, A = f(rx) + ' ' + f(ry), arc = (q) => 'M' + f(cx - rx) + ' ' + f(q) + ' A' + A + ' 0 0 0 ' + f(cx + rx) + ' ' + f(q);
    const wall = (q) => arc(cy) + ' L' + f(cx + rx) + ' ' + f(q) + ' A' + A + ' 0 0 1 ' + f(cx - rx) + ' ' + f(q) + 'Z', r = [p('ml', wall(yt))], w = 9 * k;
    if (fl > 0.01) r.push(p('ol', wall(cy - n * D * Math.min(1, fl))));
    r.push({ c: 'shade', d: 'M' + f(cx + w) + ' ' + f(yt + ry * 0.98) + ' L' + f(cx + w) + ' ' + f(cy + ry * 0.98) + ' A' + A + ' 0 0 0 ' + f(cx + rx) + ' ' + f(cy) + ' L' + f(cx + rx) + ' ' + f(yt) + ' A' + A + ' 0 0 1 ' + f(cx + w) + ' ' + f(yt + ry * 0.98) + 'Z' }, p('eg', wall(yt)));
    for (let i = 1; i < n - 0.05; i++) r.push(p('eg', arc(cy - i * D)));
    r.push(p(fl > 0.985 ? 'ot' : 'mt', 'M' + f(cx - rx) + ' ' + f(yt) + ' a' + A + ' 0 1 0 ' + f(2 * rx) + ' 0 a' + A + ' 0 1 0 ' + f(-2 * rx) + ' 0Z')); return r;
  };
  const pawn = (sx, sy, k, c) => { const w = 10 * k; return [p('pawn ' + (c || ''), 'M' + f(sx - w) + ' ' + f(sy) + ' C' + f(sx - w) + ' ' + f(sy - 24 * k) + ' ' + f(sx + w) + ' ' + f(sy - 24 * k) + ' ' + f(sx + w) + ' ' + f(sy) + ' A' + f(w) + ' ' + f(5.4 * k) + ' 0 0 1 ' + f(sx - w) + ' ' + f(sy) + 'Z'), p('pawn ' + (c || ''), 'M' + f(sx - 7.6 * k) + ' ' + f(sy - 25 * k) + 'a' + f(7.6 * k) + ' ' + f(7.6 * k) + ' 0 1 0 ' + f(15.2 * k) + ' 0a' + f(7.6 * k) + ' ' + f(7.6 * k) + ' 0 1 0 ' + f(-15.2 * k) + ' 0Z')]; };
  return { P, f, pl, p, box, dia, solid, cube, cyl, pawn, o };
})();

/* ---------- drawing ---------- */
glyph(kind, x, y, z) {
  const { P, p, pl } = this.K, T = (a, b) => P(x + a, y + b, z), L = (...q) => p('lg', q.map((s) => pl(s.map((v) => T(v[0], v[1])))).join(' '));
  if (kind === 'split') return [L([[-0.38, 0], [-0.05, 0], [0.32, -0.33]], [[-0.05, 0], [0.36, 0]], [[-0.05, 0], [0.32, 0.33]])];
  if (kind === 'merge') return [L([[-0.34, -0.33], [0.05, 0], [0.38, 0]], [[-0.36, 0], [0.05, 0]], [[-0.34, 0.33], [0.05, 0]])];
  if (kind === 'fan') return [L([[0, 0], [0.36, -0.36]], [[0, 0], [0.4, 0]], [[0, 0], [0.36, 0.36]], [[0, 0], [-0.36, 0.36]], [[0, 0], [-0.36, -0.36]])];
  if (kind === 'clock') { const r = 0.38, c = Array.from({ length: 25 }, (_, i) => [r * Math.cos((i * Math.PI) / 12), r * Math.sin((i * Math.PI) / 12)]); return [L(c, [[0, -0.22], [0, 0], [0.2, 0.06]])]; }
  if (kind === 'list') return [L([[-0.36, -0.26], [0.36, -0.26]], [[-0.36, 0], [0.36, 0]], [[-0.36, 0.26], [0.36, 0.26]])];
  if (kind === 'relay') return [L([[-0.36, 0], [0.32, 0]], [[0.08, -0.24], [0.34, 0], [0.08, 0.24]])];
  if (kind === 'filter') return [L([[-0.36, -0.34], [0, -0.06], [0.36, -0.34]], [[-0.36, 0.1], [0, 0.36], [0.36, 0.1]])];
  return [];
}
body(n, v) {
  const { P, f, p, pl, box, solid, cube, cyl, pawn } = this.K, [x, y, z, fl, nn, s, q] = v, H = 28, dead = n.dead;
  const dash = (b, h) => [p('dd', b.l(0, h)), p('dd', b.r(0, h)), p('dd', b.t)], cross = (h) => { const T = (a, b) => P(x + a, y + b, z + h); return p('dx', pl([T(-0.28, 0), T(0.28, 0)]) + ' ' + pl([T(0, -0.28), T(0, 0.28)])); };
  if (n.t === 'users') {
    const o = P(x, y, z), k = s, pos = [[17, 9], [-9, 9], [-35, 9], [4, -11], [-22, -11], [30, -11]], one = [[0, 6]], sp = nn < 1.5 ? one : pos, r = [];
    return { p: sp.map((a, i) => [a, i]).filter(([, i]) => i < Math.round(nn)).sort((a, b) => a[0][1] - b[0][1]).flatMap(([a, i]) => pawn(o[0] + a[0] * k, o[1] + a[1] * k, k, n.hi && i < n.hi ? 'is-hi' : n.dim ? 'is-dim' : '')).concat(r), h: 44 * s };
  }
  if (n.t === 'unit') {
    const a = 0.66 * s, h = H * s, out = [], tall = Math.ceil(nn - 0.05);
    for (let k = 0; k < tall; k++) {
      const part = Math.min(1, nn - k), b = box(x, y, z + k * h + (1 - part) * 30, a, a, h);
      if (dead || n.ghost) { out.push(...dash(b, h)); continue; }
      out.push(...solid(b, h, this.clamp(fl * nn - k, 0, 1), [p('vent', b.v(0.14, 0.5, h * 0.36)), p('vent', b.v(0.14, 0.5, h * 0.64)), p('vent', b.v(0.76, 0.86, h * 0.5))]));
    }
    if (dead) out.push(cross(h * tall)); return { p: out, h: h * Math.max(1, nn) };
  }
  if (n.t === 'cyl') return { p: dead ? cyl(x, y, z, nn, 0, s).map((q2) => (q2.c === 'shade' ? q2 : { ...q2, c: 'p dd' })).concat(cross(nn * 32 * s)) : cyl(x, y, z, nn, fl, s), h: nn * 32 * s, w: 47 * s };
  if (n.t === 'box') { const a = (n.a || 0.55) * s, h = (n.h || 30) * s, b = box(x, y, z, a, a, h); return { p: dead || n.ghost ? dash(b, h).concat(dead ? cross(h) : []) : solid(b, h, fl), h }; }
  if (n.t === 'dark') { const a = 0.62 * s, h = 14, b = box(x, y, z, a, a, h); return { p: dead ? dash(b, h).concat(cross(h)) : [p('ll', b.l(0, h)), p('lr', b.r(0, h)), p('lt', b.t), ...this.glyph(n.g, x, y, z + h)], h }; }
  if (n.t === 'bucket') {
    const [cx, cy] = P(x, y, z), a = 30 * s, b = 42 * s, h = 46 * s, e = 0.577, w = (r, yy) => f(cx - r) + ' ' + f(yy), l = h * fl, rl = a + (b - a) * fl;
    const side = 'M' + w(b, cy - h) + ' L' + w(a, cy) + ' A' + f(a) + ' ' + f(a * e) + ' 0 0 0 ' + f(cx + a) + ' ' + f(cy) + ' L' + f(cx + b) + ' ' + f(cy - h);
    return { p: [p('ml', side + ' A' + f(b) + ' ' + f(b * e) + ' 0 0 1 ' + w(b, cy - h) + 'Z'), ...(fl > 0.02 ? [p('ol', 'M' + w(rl, cy - l) + ' L' + w(a, cy) + ' A' + f(a) + ' ' + f(a * e) + ' 0 0 0 ' + f(cx + a) + ' ' + f(cy) + ' L' + f(cx + rl) + ' ' + f(cy - l) + ' A' + f(rl) + ' ' + f(rl * e) + ' 0 0 1 ' + w(rl, cy - l) + 'Z')] : []), p('eg', side), p('mt', 'M' + w(b, cy - h) + ' a' + f(b) + ' ' + f(b * e) + ' 0 1 0 ' + f(2 * b) + ' 0 a' + f(b) + ' ' + f(b * e) + ' 0 1 0 ' + f(-2 * b) + ' 0Z')], h };
  }
  if (n.t === 'tray') {
    const len = n.len || 1.3, c = n.cells || 6, h = 9, b = box(x, y, z, len, 0.42, h), out = [p('ml', b.l(0, h)), p('mr', b.r(0, h)), p('mt', b.t)], w = (2 * len) / c;
    for (let i = 1; i < c; i++) out.push(p('cell', pl([P(x - len + i * w, y + 0.42, z + h), P(x - len + i * w, y - 0.42, z + h)])));
    if (n.marks) return { p: out, h };
    for (let i = c - 1; i >= 0; i--) { const o = this.clamp(q - i, 0, 1); if (o > 0.4) { const cc = cube(x + len - (i + 0.5) * w, y, z + h, Math.min(0.19, w * 0.36), 13); if (n.bad && i === 0) cc.forEach((k) => { k.c += ' is-bad'; }); out.unshift(); out.push(...cc); } }
    return { p: out, h: h + (q > 0 ? 13 : 0) };
  }
  if (n.t === 'screen') { const a = 0.62 * s, b = box(x, y, z, 0.09, a, 62 * s), T = (k, t) => P(x + 0.09, y + k * a, z + t * 62 * s); return { p: [...solid(b, 62 * s, 0), ...(fl > 0.5 ? [p('or', pl([T(0.8, 0.14), T(-0.8, 0.14), T(-0.8, 0.86), T(0.8, 0.86)]) + 'Z')] : []), p('eg', pl([T(0.8, 0.14), T(-0.8, 0.14), T(-0.8, 0.86), T(0.8, 0.86)]) + 'Z')], h: 62 * s }; }
  if (n.t === 'tok') { const c = cube(x, y, z, 0.24 * s, 19 * s); if (n.old) c.forEach((k) => { k.c += ' is-old'; }); return { p: c, h: 19 * s }; }
  if (n.t === 'step') { const b = box(x, y, 0, n.ax || 0.95, n.ay || 0.95, nn), a = nn; return { p: n.ghost ? dash(b, a) : solid(b, a, fl), h: a }; }
  if (n.t === 'floor') {
    const [gx, gy] = n.grid, b = box(x, y, 0, gx * 0.25 + 0.1, gy * 0.25 + 0.1, 8), out = [p('ml', b.l(0, 8)), p('mr', b.r(0, 8)), p('mt', b.t)], tot = Math.round(q);
    for (let i = 0; i < gx; i++) for (let j = 0; j < gy; j++) if (i * gy + j < tot) out.push(...cube(x + (i - (gx - 1) / 2) * 0.5, y + (j - (gy - 1) / 2) * 0.5, 8, 0.15, 10));
    return { p: out, h: 18 };
  }
  return { p: [], h: 0 };
}

renderVals() {
  const T = this.topics()[this.props.topic] || this.topics().stateless, k = this.clamp(Math.round(Number(this.props.step) || 1), 1, T.length), id = (this.props.topic || 'stateless') + k + (this.props.tag || ''), def = T[k - 1];
  this.s = Object.assign({}, def.s, this.props.init || {}, this.state[id]); this.put = (o) => this.setState((q) => ({ [id]: Object.assign({}, q[id], o) }));
  const sp = this.same(() => def.f(this.s, this.ctl(), this.put)); this.sync(sp);
  const ins = sp.inset || { vb: '0 0 10 10', cls: 'st-inset is-none', paths: [], texts: [], label: 'No chart' };
  return Object.assign(this.paint(sp), {
    theme: this.props.theme ?? 'light', accent: this.props.accent ?? 'blue', title: sp.title, reads: sp.reads.map(([a, b, hot]) => ({ k: a, v: b, cls: hot ? 'is-hot' : '' })), caption: sp.cap, desc: sp.title + '. ' + sp.cap,
    ins, ctls: sp.ctl.map((c) => Object.assign({ range: false, sw: false, step: false, seg: false, btn: false }, c)), note: sp.note || 'Numbers are illustrative.'
  });
}

/* ---------- topic 2: Stateless Services ---------- */
fleet(n, o) {
  o = o || {}; const y = this.rows(n, o.gap), x = o.x || 6.4, nodes = [], into = [], out = [], ends = o.ends || 9.9;
  if (!o.noLb) nodes.push({ id: 'lb', t: 'dark', g: 'split', x: 3.2, y: 0, label: 'Load balancer', sub: o.lbSub || '' });
  for (let i = 0; i < n; i++) nodes.push({ id: 'app' + i, t: 'unit', x, y: y[i], no: i + 1, f: o.f ? o.f(i) : 0, dead: o.dead && o.dead(i), ring: o.ring && o.ring(i), tap: o.tap ? () => o.tap(i) : undefined, ...(i === n - 1 ? { label: o.name || 'App × ' + n, sub: o.sub || '', lab: [4, 58, 'middle'] } : {}) });
  for (let i = 0; i < n; i++) { into.push([[0.7, 0], [4.9, 0], [4.9, y[i]], [x, y[i]]]); out.push([[x, y[i]], [x + 1.65, y[i]], [x + 1.65, 0], [ends, 0]]); }
  return { nodes, y, into, out };
}
A() {
  const user = { id: 'users', t: 'users', x: 0, y: 0, n: 1, s: 1.25, label: 'User' }, redis = (o) => ({ id: 'store', t: 'box', x: 9.9, y: 0, a: 0.72, h: 24, label: 'Redis', lab: [66, -20, 'start'], ...o });
  return [
    { s: { n: 3, to: 1 }, f: (s, c, put) => {
      const to = Math.min(s.to, s.n - 1), F = this.fleet(s.n, { f: (i) => (i === to ? 0.5 : 0), ring: (i) => i === to, tap: (i) => put({ to: i }), sub: 'no state inside' });
      return { title: 'Stateless app tier', nodes: [user, ...F.nodes, redis({ sub: 'holds the session' }), { id: 'sess', t: 'tok', x: 9.9, y: 0, z: 24 }], roads: [...F.into, ...F.out].map((p) => ({ p })), flows: [{ p: F.into[to], load: 1.4 }, { p: F.out[to], load: 1.4 }],
        reads: [['Answered by', 'App ' + (to + 1), true], ['Your cart', '3 items'], ['Instances', String(s.n)]],
        cap: 'App ' + (to + 1) + ' loads the session from Redis and answers. Send it to any other instance and your cart is the same.',
        ctl: [c.seg('Send the request to', 'to', Array.from({ length: s.n }, (_, i) => [i, 'App ' + (i + 1)]), true), c.step('Instances', 'n', 2, 4, 'an instance')] };
    } },
    { s: { n: 2, req: 2 }, f: (s, c, put) => {
      const at = (s.req - 1) % s.n, ok = at === 0, F = this.fleet(s.n, { f: (i) => (i === at ? 0.5 : 0), ring: (i) => i === at, sub: 'own memory each' }), X = (n) => 14 + ((n - 1) / 3) * 200, Y = (v) => 124 - v * 100;
      const ch = this.chart('Chance of a logout').axes().line('ln h', [1, 2, 3, 4].map((n) => [X(n), Y(1 - 1 / n)])).dot(X(s.n), Y(1 - 1 / s.n), true).T(10, 142, '1 instance').T(222, 142, '4', '', 'end');
      return { title: 'Session in memory', nodes: [user, ...F.nodes, { id: 'sess', t: 'tok', x: 6.4, y: F.y[0], z: 28 }], roads: F.into.map((p) => ({ p })), flows: [{ p: F.into[at], load: 1.4 }],
        flags: [{ at: ok ? 'sess' : 'app' + at, t: ok ? 'Welcome back' : 'Who are you?', dx: ok ? 0 : -24 }], inset: ch,
        reads: [['Request', '#' + s.req], ['Served by', 'App ' + (at + 1)], ['Result', ok ? 'Logged in' : 'Logged out', !ok]],
        cap: s.n === 1 ? 'With one instance it always works. The bug only appears when you add a second.' : ok ? 'App 1 holds the session in its own memory, so this request works. Send another.' : 'App ' + (at + 1) + ' has never seen this session. To the user it looks like a random logout.',
        ctl: [c.btn('Send the next request', () => put({ req: s.req + 1 }), true), c.step('Instances', 'n', 1, 4, 'an instance')] };
    } },
    { s: { m: 'redis', req: 2 }, f: (s, c, put) => {
      const n = 2, at = (s.req - 1) % n, mem = s.m === 'mem', jwt = s.m === 'jwt', ok = !mem || at === 0, F = this.fleet(n, { f: (i) => (i === at ? 0.5 : 0), ring: (i) => i === at, sub: jwt ? 'share one key' : mem ? 'own memory each' : 'no state inside' });
      const tok = jwt ? { x: 1.15, y: 0, z: 0 } : mem ? { x: 6.4, y: F.y[0], z: 28 } : { x: 9.9, y: 0, z: 24 };
      return { title: 'Move sessions out', nodes: [user, ...F.nodes, ...(s.m === 'redis' ? [redis({ sub: 'one shared copy' })] : []), { id: 'sess', t: 'tok', ...tok, up: jwt ? 0.4 : 0 }],
        roads: [...F.into, ...(s.m === 'redis' ? F.out : [])].map((p) => ({ p })), flows: [{ p: F.into[at], load: 1.4 }, ...(s.m === 'redis' ? [{ p: F.out[at], load: 1.4 }] : [])],
        flags: ok ? [] : [{ at: 'app' + at, t: 'Who are you?' }],
        reads: [['Session lives in', mem ? 'App 1' : jwt ? 'The token' : 'Redis'], ['Served by', 'App ' + (at + 1)], ['Result', ok ? 'Logged in' : 'Logged out', !ok]],
        cap: mem ? (ok ? 'Works, because this request reached App 1. Send another.' : 'Still broken. The session is stuck inside App 1.') : jwt ? 'The user carries a signed token. Any instance can check it with the shared key, so there is no session to look up.' : 'Every instance reads the same session from Redis, so it no longer matters which one answers.',
        ctl: [c.seg('Where the session lives', 'm', [['mem', 'In memory'], ['redis', 'Redis'], ['jwt', 'JWT']]), c.btn('Send the next request', () => put({ req: s.req + 1 }))] };
    } },
    { s: { w: 'cart', out: false }, f: (s, c) => {
      const n = 3, F = this.fleet(n, { sub: s.out ? 'nothing to lose' : 'state inside', f: (i) => (!s.out && (i === 0 || s.w === 'cache') ? 0.4 : 0) }), W = { cart: ['DB or Redis', 'keyed by user ID'], file: ['S3', 'presigned URLs'], cache: ['Shared cache', 'Redis'] }[s.w];
      const st = s.w === 'file' ? { id: 's3', t: 'bucket', x: 9.9, y: 0, label: W[0], sub: s.out ? W[1] : 'empty', lab: [52, -30, 'start'] } : redis({ label: W[0], sub: s.out ? W[1] : 'empty' });
      const z = s.w === 'file' ? 38 : 24, toks = s.w === 'cache' ? [0, 1, 2].map((i) => (s.out ? (i ? null : { id: 'k0', t: 'tok', x: 9.9, y: 0, z }) : { id: 'k' + i, t: 'tok', x: 6.4, y: F.y[i], z: 28, old: i === 1 })).filter(Boolean) : [{ id: 'k0', t: 'tok', x: s.out ? 9.9 : 6.4, y: s.out ? 0 : F.y[0], z: s.out ? z : 28 }];
      return { title: 'Hidden state', nodes: [{ ...user, n: 3, s: 1, label: 'Users' }, ...F.nodes, st, ...toks], roads: [...F.into, ...F.out].map((p) => ({ p })), flows: F.into.map((p) => ({ p, load: 0.6 })).concat(s.out ? F.out.map((p) => ({ p, load: 0.6 })) : []),
        flags: !s.out && s.w === 'cache' ? [{ at: 'k1', t: 'Stale' }] : [],
        reads: [['Seen by', s.out ? '3 of 3' : s.w === 'cache' ? 'Own copy' : '1 of 3', !s.out], ['If App 1 goes', s.out ? 'Safe' : 'Lost', !s.out], ['Copies', s.w === 'cache' && !s.out ? '3' : '1']],
        cap: s.w === 'cart' ? (s.out ? 'The cart is keyed by user ID in a shared store. It is there on every request.' : 'The cart sits in App 1. On the next request it seems to vanish.') : s.w === 'file' ? (s.out ? 'Files go straight to S3 with a presigned URL. Every instance, and the browser, can reach them.' : 'The upload is on App 1’s disk. The other instances answer “not found”.') : s.out ? 'One shared cache: one copy to refresh, and every instance gets the hits.' : 'Three caches, three versions of the truth, and each one misses more often.',
        ctl: [c.seg('What the instance is holding', 'w', [['cart', 'Carts'], ['file', 'Files'], ['cache', 'Caches']]), c.sw('Move it out of the instance', 'out')] };
    } },
    { s: { w: 'job', fix: false, n: 3 }, f: (s, c) => {
      const y = this.rows(s.n, 1.6), job = s.w === 'job';
      if (job) {
        const apps = y.map((v, i) => ({ id: 'app' + i, t: 'unit', x: 4.6, y: v, no: i + 1, f: !s.fix || i === 0 ? 0.6 : 0, ...(i === s.n - 1 ? { label: 'App × ' + s.n, sub: s.fix ? 'one of them runs it' : 'each runs the job' } : {}) })), got = s.fix ? 1 : s.n, road = y.map((v) => [[4.6, v], [6.4, v], [6.4, 0], [8.4, 0]]);
        return { title: 'A scheduled job, times ' + s.n, cam: [0, -16], nodes: [...(s.fix ? [{ id: 'clock', t: 'dark', g: 'clock', x: 1.4, y: 0, label: 'One scheduler', sub: 'or a ShedLock lock', lab: [-6, -64, 'middle'] }] : []), ...apps, ...(s.fix ? [] : y.map((v, i) => ({ id: 'ck' + i, t: 'dark', g: 'clock', x: 4.6, y: v, z: 28, s: 0.7, pad: false, up: 0.2 })).map((q) => q)), { id: 'inbox', t: 'tray', x: 9.6, y: 0, len: 1.15, cells: 4, q: got, label: 'Customer inbox', sub: got + (got > 1 ? ' copies of one report' : ' report'), lab: [30, 52, 'middle'], hot: got > 1 }],
          roads: [...(s.fix ? [{ p: [[1.4, 0], [3.1, 0], [3.1, y[0]], [4.6, y[0]]] }] : []), ...road.map((p) => ({ p }))], flows: (s.fix ? [road[0]] : road).map((p) => ({ p, load: 0.8 })).concat(s.fix ? [{ p: [[1.4, 0], [3.1, 0], [3.1, y[0]], [4.6, y[0]]], load: 0.8 }] : []),
          reads: [['Instances', String(s.n)], ['Reports sent', String(got), got > 1], ['Should be', '1']], cap: s.fix ? 'One scheduler, or one instance holding the lock, runs the job. The customer gets one report.' : 'Every instance has its own scheduler, so the customer gets ' + s.n + ' copies of the same report.',
          ctl: [c.seg('What breaks', 'w', [['job', 'Scheduled job'], ['ws', 'WebSockets']]), c.sw('Use one scheduler or a lock', 'fix'), c.step('Instances', 'n', 2, 4, 'an instance')] };
      }
      const got = s.fix ? s.n : 1;
      return { title: 'Messages across instances', nodes: [...y.map((v, i) => ({ id: 'u' + i, t: 'users', x: 1.6, y: v, n: 1, s: 1.05, pad: false, hi: s.fix || i === 0 ? 1 : 0, ...(i === s.n - 1 ? { label: 'Connected users', sub: 'one socket each', lab: [-24, 34, 'middle'] } : {}) })), ...y.map((v, i) => ({ id: 'app' + i, t: 'unit', x: 5.2, y: v, no: i + 1, f: s.fix || i === 0 ? 0.6 : 0 })), ...(s.fix ? [{ id: 'bus', t: 'dark', g: 'fan', x: 9, y: 0, label: 'Pub/sub', sub: 'Redis or API Gateway', lab: [58, -10, 'start'] }] : [])],
        roads: [...y.map((v) => ({ p: [[1.6, v], [5.2, v]] })), ...(s.fix ? y.map((v) => ({ p: [[5.2, v], [7, v], [7, 0], [9, 0]] })) : [])], flows: y.filter((_, i) => s.fix || i === 0).map((v) => ({ p: [[5.2, v], [1.6, v]], load: 0.9 })).concat(s.fix ? y.map((v, i) => ({ p: i ? [[9, 0], [7, 0], [7, v], [5.2, v]] : [[5.2, v], [7, v], [7, 0], [9, 0]], load: 0.7 })) : []),
        flags: [{ at: 'app0', t: 'New message' }], reads: [['Connected', String(s.n)], ['Got the message', got + ' of ' + s.n, got < s.n], ['Fan out', s.fix ? 'On' : 'Off']], cap: s.fix ? 'App 1 publishes once. Every node hears it and delivers to the users connected to it.' : 'The message arrived at App 1, so only the user connected to App 1 sees it.',
        ctl: [c.seg('What breaks', 'w', [['job', 'Scheduled job'], ['ws', 'WebSockets']]), c.sw('Fan out through pub/sub', 'fix'), c.step('Instances', 'n', 2, 4, 'an instance')] };
    } },
    { s: { st: true, down: false, n: 2 }, f: (s, c) => {
      const T = 1.17, base = s.st ? [0.92, 0.25, 0, 0] : Array(4).fill(T / s.n), up = s.n - 1, L = base.slice(0, s.n).map((v, i) => (s.down ? (i === 0 ? 0 : T / up) : v)), F = this.fleet(s.n, { f: (i) => L[i], dead: (i) => s.down && i === 0, lbSub: s.st ? 'same user, same box' : 'takes turns', sub: 'sessions in memory' });
      const live = L.filter((_, i) => !(s.down && i === 0)), hi = Math.max(...live), lo = Math.min(...live);
      return { title: 'Sticky sessions', nodes: [{ ...user, n: 6, s: 1, label: 'Users' }, ...F.nodes, ...(s.down ? [] : [{ id: 'sess', t: 'tok', x: 6.4, y: F.y[0], z: 28 }])], roads: F.into.filter((_, i) => !(s.down && i === 0)).map((p) => ({ p })), flows: F.into.map((p, i) => ({ p, load: L[i] * 2.4 })).filter((w, i) => L[i] > 0.02), queues: [{ id: 'lbq', x: 2.3, y: 0, q: s.st && !s.down ? 2 : 0 }],
        inset: this.bars('Load on each instance', L.map((v, i) => ({ v, l: s.down && i === 0 ? 'down' : this.pc(v), t: 'App ' + (i + 1), hot: v > 0.8 }))),
        reads: [['Busiest', this.pc(hi), hi > 0.8], ['Quietest', this.pc(lo)], ['Users see', s.down ? 'Logged out' : s.st ? 'Logged in' : 'Random logouts', s.down || !s.st]],
        cap: s.down ? 'App 1 died and took every session on it. Those users are logged out.' : !s.st ? 'Without affinity the load is even, but the session is still trapped in App 1.' : s.n > 2 ? 'The new instance sits idle: existing users are pinned to App 1, so autoscaling cannot help them.' : 'Affinity keeps users on App 1. They stay logged in, and App 1 runs hot while App 2 idles.',
        ctl: [c.sw('Sticky sessions', 'st'), c.step('Instances', 'n', 2, 4, 'an instance'), c.btn(s.down ? 'Bring App 1 back' : 'Take App 1 down', () => this.put({ down: !s.down }))] };
    } }
  ];
}

/* ---------- topic 3: Scaling the Database ---------- */
B() {
  const app = (o) => ({ id: 'app', t: 'unit', x: 2.2, y: 0, n: 2, f: 0.25, label: 'App', sub: '', ...o }), cyl = (id, x, y, o) => ({ id, t: 'cyl', x, y, ...o });
  const stairs = (names, on, pawn, tap, o) => { const n = names.length, gap = n > 5 ? 1.34 : 1.9, y0 = n > 5 ? 4.7 : 4.4, a = gap / 2 - 0.02; return [...names.map((t, i) => ({ id: 'st' + i, t: 'step', x: 3.4, y: y0 - i * gap, n: 12 + i * (n > 5 ? 11 : 15), ax: 0.9, ay: a, f: on(i) ? 1 : 0, ghost: o && o.ghost && o.ghost(i), no: i + 1, tap: tap ? () => tap(i) : undefined, label: t, sub: o && o.sub ? o.sub(i) : '', hot: on(i) && i === pawn, lab: [n > 5 ? 70 : 80, n > 5 ? 21 : 15, 'start'] })), { id: 'me', t: 'users', x: 3.4, y: y0 - pawn * gap, z: 12 + pawn * (n > 5 ? 11 : 15), n: 1, s: 1.1, pad: false, up: 0.6 }]; };
  return [
    { s: { load: 0, skip: false }, f: (s, c, put) => {
      const L = ['50/s', '500/s', '2,000/s', '10,000/s', '50,000/s'], N = ['Stateless + managed DB', 'Fix the queries', 'Cache reads', 'Read replicas', 'Shard'], me = s.skip ? 4 : s.load, over = me - s.load;
      return { title: 'The scaling ladder', cam: [-28, 22], nodes: stairs(N, (i) => (s.skip ? i === 4 : i <= s.load), me, null, { ghost: (i) => s.skip && i < 4 && i > s.load, sub: (i) => (i === s.load && !s.skip ? 'you are here' : i === me && s.skip && over ? 'not needed yet' : '') }), roads: [],
        reads: [['Load', L[s.load]], ['Step you need', s.load + 1 + ' of 5'], ['Steps skipped', String(Math.max(0, over)), over > 0]],
        cap: s.skip && over > 0 ? 'Sharding at ' + L[s.load].replace('/s', ' requests a second') + '. You take on the hardest step to solve a problem you do not have.' : s.load === 0 ? 'At 50 requests a second you need stateless instances and a managed database. Nothing more.' : s.load === 4 ? 'Now the bottleneck forces it. Every cheaper step has been used up.' : 'Measurements show the last step is not enough, so take one more. Only one.',
        ctl: [c.range('Load', 'load', 0, 4, 1, (v) => L[v]), c.btn(s.skip ? 'Climb one step at a time' : 'Shard on day one', () => put({ skip: !s.skip }))] };
    } },
    { s: { p: 0 }, f: (s, c, put) => {
      const N = [['Fix the queries', 'Low', 'Slow queries', 'An index or a removed N+1 often buys 10x for free.'], ['Pool connections', 'Low', 'Connection limits', 'Postgres connections are expensive, so share a few real ones.'], ['Cache reads', 'Medium', 'Repeat reads', 'Hot rows are answered before they reach the database.'], ['Add read replicas', 'Medium', 'Read load', 'Copies answer the reads, with a little lag.'], ['Scale up the primary', 'Medium', 'Write load', 'Writes still go to one node, so make that node bigger.'], ['Partition by function', 'High', 'Shared box', 'Orders, users and catalogue each get their own database.'], ['Shard', 'Highest', 'Write ceiling', 'One table across many databases. It is the last step because it is the hardest to undo.']], a = N[s.p];
      return { title: 'Cheapest first', cam: [-28, 26], nodes: stairs(N.map((q) => q[0]), (i) => i <= s.p, s.p, (i) => put({ p: i })), roads: [], reads: [['Step', s.p + 1 + ' of 7'], ['Effort', a[1], s.p > 4], ['Fixes', a[2]]], cap: a[0] + '. ' + a[3], note: 'Click a step on the stairs, or use the buttons.', ctl: [c.seg('Technique', 'p', N.map((_, i) => [i, String(i + 1)]), true)] };
    } },
    { s: { idx: false, n1: false, key: false }, f: (s, c) => {
      const f = (s.idx ? 4 : 1) * (s.n1 ? 2 : 1) * (s.idx && s.key ? 1.25 : 1), r = 0.95 / f, rows = !s.idx ? 1000000 : s.key ? 20 : 100020, all = s.idx && s.n1 && s.key;
      return { title: 'Fix the queries first', nodes: [app({ x: 1.8, label: 'App', sub: 'asks for page 5,001' }), cyl('db', 8.8, 0, { n: 2, s: 1.15, f: r, label: 'Database', sub: this.pc(r) + ' busy', hot: r > 0.8, lab: [72, -56, 'start'], ring: r > 0.8 })], roads: [{ p: [[1.8, 0], [8.8, 0]] }], flows: [{ p: [[2.5, 0], [7.5 - this.queue(r) * 0.3, 0]], load: s.n1 ? 0.8 : 3 }], queues: [{ id: 'dbq', x: 7.55, y: 0, q: this.queue(r) }],
        inset: this.bars('Database busy', [{ v: 0.95, l: '95%', t: 'before' }, { v: r, l: this.pc(r), t: 'now', hot: true }]), reads: [['Database', this.pc(r), r > 0.8], ['Queries a page', s.n1 ? '2' : '101', !s.n1], ['Rows read', this.num(rows), rows > 1000]],
        cap: all ? 'All three together: about 10x less work, on the same database.' : s.key && !s.idx ? 'Keyset pagination needs an index to jump to. Add the index as well.' : f === 1 ? 'Each page runs 101 queries and scans the whole table. Fix one thing at a time.' : 'Down to ' + this.pc(r) + ' without buying anything. Keep going.',
        ctl: [c.sw('Add the missing index', 'idx'), c.sw('Remove the N+1', 'n1'), c.sw('Keyset, not OFFSET', 'key')] };
    } },
    { s: { n: 10, each: 50, pool: false }, f: (s, c) => {
      const tot = s.n * s.each, lim = 400, bad = !s.pool && tot > lim, got = s.pool ? 20 : Math.min(tot, lim), ys = this.rows(5, 1.55), at = Array.from({ length: s.n }, (_, i) => [i < 5 ? 2.7 : 0.7, ys[i % 5]]), hub = s.pool ? [6.1, 0] : [9.6, 0], r = s.pool ? 0.45 : tot / lim;
      return { title: 'Pool connections', cam: [22, 12], nodes: [...at.map(([x, y], i) => ({ id: 'a' + i, t: 'unit', x, y, f: 0.2, pad: false, ...(i === Math.min(4, s.n - 1) ? { label: 'App × ' + s.n, sub: s.each + ' connections each', lab: [-6, 50, 'middle'] } : {}) })), ...(s.pool ? [{ id: 'pool', t: 'dark', g: 'merge', x: 6.1, y: 0, s: 1.15, label: 'RDS Proxy or PgBouncer', sub: 'shares a few real ones', lab: [-10, -70, 'start'] }] : []), cyl('db', 9.6, 0, { n: 2, f: this.clamp(r, 0, 1), label: 'Postgres', sub: bad ? 'full' : 'calm', hot: bad, ring: bad })],
        roads: [...at.flatMap(([x, y]) => [-0.3, 0, 0.3].map((d) => ({ k: 'wire' + (bad ? ' is-on' : ''), p: [[x + 0.6, y + d], [hub[0] - (s.pool ? 0.6 : 0.5), hub[1] + d * 1.4 + y * 0.06]] }))), ...(s.pool ? [{ p: [[6.1, 0], [9.6, 0]] }] : [])], flows: s.pool ? [{ p: [[6.8, 0], [8.5, 0]], load: 1.6 }] : [],
        reads: [['Opened by apps', this.num(tot), bad], ['Reach Postgres', String(got)], ['Postgres limit', '400']],
        cap: s.pool ? this.num(tot) + ' app connections share 20 real ones. Postgres stays calm however many instances you add.' : bad ? s.n + ' × ' + s.each + ' = ' + this.num(tot) + ' connections, and this database stops at 400. New requests are refused.' : s.n + ' × ' + s.each + ' = ' + this.num(tot) + '. It fits for now, but every instance you add brings ' + s.each + ' more.',
        ctl: [c.range('Instances', 'n', 2, 10, 1), c.range('Each opens', 'each', 10, 50, 10), c.sw('Put a pooler in front', 'pool')] };
    } },
    { s: { cache: false, rep: 1, v: 1, rv: 1 }, f: (s, c, put) => {
      const rr = s.cache ? 0.18 : 0.9, p = 0.95 * (0.1 + (s.rep ? 0 : rr)), q = s.rep ? (0.95 * rr) / s.rep : 0, late = s.rep > 0 && s.v !== s.rv, ry = Array.from({ length: s.rep }, (_, i) => 0.1 - i * (s.rep > 2 ? 1.85 : 2.2));
      return { title: 'Read replicas', cam: s.rep > 2 ? [-64, -16] : s.rep === 2 ? [-34, -20] : [-6, -22], nodes: [app({ x: 1.6, sub: 'mostly reads' }), ...(s.cache ? [{ id: 'cache', t: 'box', x: 4.4, y: 0.6, f: 0.8, label: 'Cache', sub: '80% of reads stop here', lab: [-26, 50, 'middle'] }] : []), cyl('pri', 9, 2.5, { s: 0.95, f: p, no: 'v' + s.v, label: 'Primary', sub: this.pc(p) + ' busy', hot: p > 0.8, lab: [56, -8, 'start'] }), ...ry.map((y, i) => cyl('rep' + i, 9, y, { s: 0.8, f: q, no: 'v' + s.rv, label: 'Replica ' + (i + 1), sub: this.pc(q) + ' busy', hot: q > 0.8, lab: [48, -8, 'start'] }))],
        roads: [{ p: [[1.6, 0.6], [6.8, 0.6], [6.8, 2.5], [9, 2.5]] }, ...ry.map((y) => ({ p: [[1.6, 0.6], [6.8, 0.6], [6.8, y], [9, y]] })), ...ry.map((y) => ({ k: 'later', p: [[9, 2.5], [9, y]] }))], flows: [{ p: [[2.3, 0.6], [6.8, 0.6], [6.8, 2.5], [8, 2.5]], load: s.rep ? 0.5 : rr * 2.4 }, ...ry.map((y) => ({ p: [[s.cache ? 5 : 2.3, 0.6], [6.8, 0.6], [6.8, y], [8.2, y]], load: Math.max(0.4, (rr * 2.2) / s.rep) }))],
        flags: late ? [{ at: 'rep0', t: 'Still v' + s.rv }] : [], reads: [['Primary', this.pc(p), p > 0.8], ['You saved', 'v' + s.v], ['Replica returns', s.rep ? 'v' + s.rv : 'None', late]],
        cap: late ? 'You saved v' + s.v + ', but the copy has not arrived yet. A read from the replica returns the old value.' : !s.rep ? (s.cache ? 'The cache takes most reads. The primary still serves the misses and every write.' : 'One database takes every read and every write.') : 'Reads go to ' + (s.rep > 1 ? s.rep + ' replicas' : 'the replica') + ', and the primary keeps the writes. Now save something and read it back.',
        ctl: [c.btn(late ? 'Let the replica catch up' : 'Save v' + (s.v + 1), () => (late ? put({ rv: s.v }) : put({ v: s.v + 1, rv: s.rep ? s.rv : s.v + 1 })), true), c.step('Replicas', 'rep', 0, 3, 'a replica'), c.sw('Cache hot reads first', 'cache')] };
    } },
    { s: { ryw: false, size: 1, split: false }, f: (s, c) => {
      const w = 0.95 / s.size, parts = s.split ? [['Orders', 0.5], ['Users', 0.3], ['Catalogue', 0.2]] : [['Primary', 1]], ys = s.split ? [2.6, 0.2, -2.2] : [1.9], big = w * parts[0][1];
      return { title: 'Read your own writes', cam: [-6, -16], nodes: [{ id: 'users', t: 'users', x: 0, y: 0.6, n: 1, s: 1.25, label: 'You', sub: 'just saved v2' }, app({ x: 3, y: 0.6 }), ...parts.map(([t, k], i) => cyl(i ? 'part' + i : 'pri', 9, ys[i], { n: s.size, s: 0.86, f: w * k, no: i === 0 ? 'v2' : undefined, label: t, sub: this.pc(w * k) + ' busy', hot: w * k > 0.8, lab: [50, -8, 'start'] })), ...(s.split ? [] : [cyl('rep0', 9, -1.3, { s: 0.8, f: 0.3, no: 'v1', label: 'Replica', sub: 'a moment behind', lab: [48, -8, 'start'] })])],
        roads: [{ p: [[0.7, 0.6], [3, 0.6]] }, ...ys.map((y) => ({ p: [[3, 0.6], [6.4, 0.6], [6.4, y], [9, y]] })), ...(s.split ? [] : [{ p: [[3, 0.6], [6.4, 0.6], [6.4, -1.3], [9, -1.3]] }, { k: 'later', p: [[9, 1.9], [9, -1.3]] }])], flows: [{ p: [[0.7, 0.6], [2.3, 0.6]], load: 1 }, { p: [[3.7, 0.6], [6.4, 0.6], [6.4, s.ryw || s.split ? ys[0] : -1.3], [8, s.ryw || s.split ? ys[0] : -1.3]], load: 1.4 }],
        reads: [['Your read goes to', s.ryw || s.split ? parts[0][0] : 'Replica'], ['You see', s.ryw || s.split ? 'v2' : 'v1', !(s.ryw || s.split)], ['Busiest primary', this.pc(big), big > 0.8]],
        cap: s.split ? 'Each service gets its own database. One busy table no longer slows down the other two.' : s.size > 1 ? 'A bigger primary buys room for writes: ' + this.pc(w) + ' busy now. It is still one node, with a ceiling.' : s.ryw ? 'Your own reads go to the primary, so you see what you saved. Everyone else can use the replica.' : 'You saved v2, then read from the replica and got v1. It looks like your save was lost.',
        ctl: [c.sw('Send my own reads to the primary', 'ryw'), c.step('Primary size', 'size', 1, 3, 'a size'), c.sw('Split by function', 'split')] };
    } },
    { s: { key: 'hash', ask: 'write', four: false }, f: (s, c) => {
      const h = s.key === 'hash', n = s.four ? 4 : 3, ys = this.rows(n, n > 3 ? 2 : 2.35).reverse(), last = n === 4 ? 3 : 2, load = h ? Array(n).fill(1.35 / n) : Array.from({ length: n }, (_, i) => (i === last ? 0.95 : 0.12)), one = h ? 1 : last;
      const ask = s.ask === 'write' ? (h ? ys.map((_, i) => i) : [last]) : s.ask === 'user' ? (h ? [one] : ys.map((_, i) => i)) : h ? ys.map((_, i) => i) : [0], N = h ? ys.map((_, i) => 'Shard ' + i) : ['Jan–Apr', 'May–Aug', 'Sep–Dec', 'Next year'];
      return { title: 'Choosing a shard key', cam: [n > 3 ? -42 : -14, n > 3 ? -25 : -18], nodes: [app({ x: 1.6 }), { id: 'key', t: 'dark', g: 'split', x: 4.9, y: 0, label: h ? 'hash(user_id) % ' + n : 'by date', sub: '', lab: [34, -62, 'middle'] }, ...ys.map((y, i) => cyl('sh' + i, 9.2, y, { s: 0.82, f: load[i], label: N[i], sub: this.pc(load[i]) + ' busy', hot: load[i] > 0.8, lit: ask.includes(i), lab: [50, -8, 'start'] }))],
        roads: [{ p: [[1.6, 0], [4.9, 0]] }, ...ys.map((y) => ({ p: [[4.9, 0], [6.8, 0], [6.8, y], [9.2, y]] }))], flows: [{ p: [[2.3, 0], [4.9, 0]], load: 1.6 }, ...ask.map((i) => ({ p: [[4.9, 0], [6.8, 0], [6.8, ys[i]], [8.3, ys[i]]], load: 1.8 / ask.length }))],
        reads: [['Shards asked', ask.length + ' of ' + n, s.ask !== 'write' && ask.length > 1], ['Busiest shard', this.pc(Math.max(...load)), !h], ['Keys moved', s.four ? (h ? '75%' : '0%') : '–', s.four && h]],
        cap: s.four ? (h ? 'Going from % 3 to % 4 moves about 75% of the keys. Consistent hashing would move about 25%.' : 'The new shard simply takes the next months. Old rows stay where they are.') : h ? { write: 'The hash spreads new writes evenly, so no shard runs hot.', user: 'The hash points straight at one shard. One question, one answer.', range: 'A date range has no single home, so every shard has to answer.' }[s.ask] : { write: 'Every new write is dated today, so it all lands on the latest shard.', user: 'One customer’s history is spread across the year, so every shard has to answer.', range: 'January to April sits on one shard, so the scan stays there.' }[s.ask],
        ctl: [c.seg('Shard key', 'key', [['hash', 'Hash'], ['range', 'Range']], true), c.seg('Ask for', 'ask', [['write', 'Writes'], ['user', 'One user'], ['range', 'A date range']], true), c.sw('Add a fourth shard', 'four')] };
    } },
    { s: { m: 'dir', at: 0, down: false, away: false }, f: (s, c, put) => {
      if (s.m === 'dir') {
        const ys = this.rows(3, 2.3).reverse();
        return { title: 'Directory key', cam: [-14, -18], nodes: [app({ x: 1.4 }), { id: 'key', t: 'dark', g: 'list', x: 4.8, y: 0, s: 1.15, dead: s.down, label: 'Lookup table', sub: s.down ? 'down' : 'tenant B → shard ' + s.at, hot: s.down, lab: [4, -66, 'middle'] }, ...ys.map((y, i) => cyl('sh' + i, 9.2, y, { s: 0.84, f: s.down ? 0 : i === s.at ? 0.55 : 0.3, label: 'Shard ' + i, sub: i === s.at ? 'tenant B' : '', lab: [50, -8, 'start'] })), { id: 'ten', t: 'tok', x: 9.2, y: ys[s.at], z: 28, s: 1.05 }],
          roads: [{ p: [[1.4, 0], [4.8, 0]] }, ...ys.map((y) => ({ p: [[4.8, 0], [6.8, 0], [6.8, y], [9.2, y]] }))], flows: s.down ? [] : [{ p: [[2.1, 0], [4.8, 0]], load: 1.4 }, { p: [[4.8, 0], [6.8, 0], [6.8, ys[s.at]], [8.3, ys[s.at]]], load: 1.4 }], queues: [{ id: 'dq', x: 3.9, y: 0, q: s.down ? 5 : 0 }],
          reads: [['Tenant B is on', 'Shard ' + s.at], ['To move a tenant', 'Edit a row'], ['Requests', s.down ? 'Stuck' : 'Routed', s.down]], cap: s.down ? 'Every shard is healthy, but nothing knows where to go. The lookup is now a dependency.' : 'Move one tenant to its own shard by copying its rows and changing one entry in the table.',
          ctl: [c.seg('Shard key', 'm', [['dir', 'Directory'], ['geo', 'Geographic']]), c.btn('Move tenant B', () => put({ at: (s.at + 1) % 3 })), c.sw('Lookup goes down', 'down')] };
      }
      const a = s.away;
      return { title: 'Geographic key', cam: [4, -10], zones: [{ b: [-1.2, -3.9, 10.2, -0.7], t: 'eu-west', at: [9.95, -3.6], a: 'end' }, { b: [-1.2, 0.5, 9.8, 3.3], t: 'ap-southeast-2', at: [10.0, 0.75], a: 'start' }], nodes: [{ id: 'users', t: 'users', x: a ? 1.9 : 0.6, y: a ? 1.5 : -2.4, n: 1, hi: 1, s: 1.2, pad: false, label: 'EU user', sub: a ? 'travelling' : '', lab: a ? [34, -30, 'start'] : [-24, -34, 'end'] }, { id: 'au', t: 'users', x: -0.1, y: 2.2, n: 1, s: 1.2, pad: false, label: 'AU user', lab: [-4, 26, 'middle'] }, cyl('eu', 8.2, -2.4, { s: 0.84, f: 0.5, pad: false, label: 'EU shard', lab: [44, -30, 'start'] }), cyl('aus', 8.2, 2, { s: 0.84, f: 0.5, pad: false, label: 'AU shard', lab: [-52, 14, 'end'] }), { id: 'ten', t: 'tok', x: 8.2, y: -2.4, z: 28 }],
        roads: [{ p: a ? [[2.3, 1.5], [5, 1.5], [5, -2.4], [8.2, -2.4]] : [[1, -2.4], [8.2, -2.4]] }, { p: [[0.3, 2.2], [8.2, 2.2]] }], flows: [{ p: a ? [[2.3, 1.5], [5, 1.5], [5, -2.4], [7.3, -2.4]] : [[1, -2.4], [7.3, -2.4]], load: 1, slow: a }, { p: [[0.3, 2.2], [7.3, 2.2]], load: 1 }],
        reads: [['EU data stays in', 'The EU'], ['EU user’s trip', a ? 'Across the world' : 'Short', a]], cap: a ? 'The data still lives in the EU, so every request from Australia makes the long trip.' : 'Each user’s data stays in their Region. That meets residency rules and keeps the trip short.',
        ctl: [c.seg('Shard key', 'm', [['dir', 'Directory'], ['geo', 'Geographic']]), c.sw('The EU user travels to Australia', 'away')] };
    } },
    { s: { hot: 60, fix: 'none' }, f: (s, c) => {
      const h = s.hot / 100, T = 1.3, more = s.fix === 'more', own = s.fix === 'own', n = more ? 5 : own ? 4 : 3, cold = (1 - h) * T, base = cold / (own ? 3 : n), L = Array(n).fill(base);
      if (s.fix === 'none' || more) L[1] += h * T; if (s.fix === 'split') L.forEach((_, i) => { L[i] += (h * T) / 3; }); if (s.fix === 'cache') L[1] += h * T * 0.1; if (own) L[3] = (h * T) / 1.4;
      const ys = this.rows(n, n > 4 ? 1.62 : n > 3 ? 2 : 2.35).reverse(), sc = n > 4 ? 0.64 : n > 3 ? 0.78 : 0.84, hi = Math.max(...L), hx = L.indexOf(hi), toks = s.fix === 'split' ? [0, 1, 2] : own ? [3] : [1];
      return { title: 'Hot key', cam: [n > 3 ? -44 : -14, n > 3 ? -24 : -18], nodes: [app({ x: 1.4 }), ...(s.fix === 'cache' ? [{ id: 'cache', t: 'box', x: 4.8, y: 0, f: 0.9, label: 'Cache', sub: 'takes the hot reads', lab: [0, -58, 'middle'] }] : [{ id: 'key', t: 'dark', g: 'split', x: 4.8, y: 0, label: s.fix === 'split' ? 'post:123#0 to #9' : 'post:123', sub: '', lab: [0, -58, 'middle'] }]), ...ys.map((y, i) => cyl('sh' + i, 9.2, y, { s: own && i === 3 ? 0.95 : sc, f: L[i], label: own && i === 3 ? 'Own shard' : 'Shard ' + i, sub: this.pc(L[i]) + ' busy', hot: L[i] > 0.8, lit: L[i] > 0.8, lab: [n > 4 ? 40 : 50, -8, 'start'] })), ...toks.map((i, k) => ({ id: 'hk' + k, t: 'tok', x: 9.2, y: ys[i], z: 32 * (own ? 0.95 : sc), s: toks.length > 1 ? 0.7 : 1, from: [9.2, ys[1] || 0, 60] }))],
        roads: [{ p: [[1.4, 0], [4.8, 0]] }, ...ys.map((y) => ({ p: [[4.8, 0], [6.8, 0], [6.8, y], [9.2, y]] }))], flows: [{ p: [[2.1, 0], [4.8, 0]], load: 2 }, ...ys.map((y, i) => ({ p: [[4.8, 0], [6.8, 0], [6.8, y], [8.4, y]], load: Math.max(0.35, Math.min(2.4, L[i] * 1.8)) }))],
        reads: [['Busiest shard', this.pc(hi), hi > 0.8], ['Quietest shard', this.pc(Math.min(...L))], ['The key lives on', toks.length > 1 ? '3 shards' : '1 shard']],
        cap: { none: hi > 0.8 ? 'One viral post overloads shard 1 while the others sit idle.' : 'Traffic is still spread out. Push the post towards viral.', split: 'Ten smaller keys land on different shards, so the load spreads. Reads now have to add the pieces back up.', cache: 'The cache answers nine reads in ten, so shard 1 only sees the rest.', own: 'The viral post gets a bigger shard to itself and stops hurting its neighbours.', more: 'Five shards, same key. It still maps to one of them, so nothing changed for shard 1.' }[s.fix],
        ctl: [c.range('Traffic on one post', 'hot', 10, 80, 5, (v) => v + '%'), c.seg('Fix', 'fix', [['none', 'None'], ['split', 'Split the key'], ['cache', 'Cache it'], ['own', 'Own shard'], ['more', 'More shards']])] };
    } }
  ];
}

/* ---------- topic 4: Caching and Async Work ---------- */
C() {
  const app = (o) => ({ id: 'app', t: 'unit', x: 1.6, y: 0, n: 1, f: 0.3, label: 'App', ...o }), cyl = (id, x, y, o) => ({ id, t: 'cyl', x, y, ...o }), cache = (o) => ({ id: 'cache', t: 'box', x: 5.7, y: 0, a: 0.62, h: 34, label: 'Cache', lab: [-34, 50, 'middle'], ...o });
  const cube3 = (n) => this.rows(n, 2.1);
  return [
    { s: { hit: 90, m: 'aside' }, f: (s, c) => {
      const h = s.hit / 100, miss = 1 - h, x = 1 / miss, w = s.m === 'thr' || s.m === 'beh', r = w ? 0.45 : 0.95 * miss, side = [[1.6, 0], [1.6, -2.3], [9.9, -2.3], [9.9, 0]], X = (v) => 14 + v * 204, Y = (v) => 124 - (Math.min(v, 20) / 20) * 92;
      const ch = this.chart('Reads cut by').axes().curve('ln k', (v) => [X(v), Y(1 / (1 - v))], 0, 0.95).dot(X(Math.min(h, 0.95)), Y(Math.min(x, 20)), true).T(X(0.86), 40, '20x at 95%', '', 'end').T(10, 142, '0% hits').T(222, 142, '100%', '', 'end');
      return { title: 'A cache trades freshness', cam: [0, 4], nodes: [app({ sub: '' }), cache({ f: h, sub: this.pc(h) + ' of reads end here' }), cyl('db', 9.9, 0, { n: 2, f: r, label: 'Database', sub: s.m === 'beh' ? 'written later' : this.pc(r) + ' busy', hot: r > 0.8, lab: [-62, 20, 'end'] })],
        roads: [{ p: [[1.6, 0], [5.7, 0]] }, ...(s.m === 'aside' ? [{ p: side }] : [{ k: s.m === 'beh' ? 'later' : undefined, p: [[5.7, 0], [9.9, 0]] }])], flows: [{ p: [[2.3, 0], [5, 0]], load: 2.4 }, ...(s.m === 'beh' ? [{ p: [[6.4, 0], [8.8, 0]], load: 0.5, slow: true }] : [{ p: s.m === 'aside' ? side.slice(0, 3).concat([[9.9, -0.9]]) : [[6.4, 0], [8.8, 0]], load: w ? 2.4 : Math.max(0.15, miss * 2.4) }])],
        inset: ch, reads: [['Hit rate', s.hit + '%'], ['Reach the database', s.hit === 0 ? 'All' : s.hit % 10 === 0 && [50, 80, 90].includes(s.hit) ? '1 in ' + Math.round(x) : 100 - s.hit + ' in 100', s.hit < 50], ['Database reads', s.hit === 0 ? 'Not cut' : 'Cut ' + (x < 9.95 ? Math.round(x * 10) / 10 : Math.round(x)) + 'x']],
        cap: { aside: 'The app checks the cache first and loads from the database on a miss. The default for read-heavy data.', read: 'The cache itself loads from the database on a miss, so the app only talks to the cache.', thr: 'Every write goes to the cache and the database together. Reads stay fresh, and writes get slower.', beh: 'Writes reach the database later. If the cache dies before it flushes, they are gone.' }[s.m],
        ctl: [c.range('Hit rate', 'hit', 0, 99, 1, (v) => v + '%'), c.seg('Strategy', 'm', [['aside', 'Cache-aside'], ['read', 'Read-through'], ['thr', 'Write-through'], ['beh', 'Write-behind']])] };
    } },
    { s: { at: 4, cold: false }, f: (s, c, put) => {
      const N = [['Browser', 'closest to the user'], ['CDN', 'edge'], ['Gateway', 'or proxy'], ['In-process', 'Caffeine'], ['Redis', 'distributed'], ['Buffer pool', 'in the database']], at = s.cold ? 5 : s.at, X = (i) => i * 2.02, up = [4, -64, 'start'], dn = [-30, 50, 'middle'];
      const T = ['screen', 'box', 'dark', 'unit', 'box', 'cyl'], node = (i) => ({ id: 'l' + i, t: T[i], x: X(i), y: 0, g: 'merge', s: i === 5 ? 0.85 : 0.9, a: 0.62, h: 30, f: s.cold ? (i === 5 ? 1 : 0) : i === at ? 1 : 0, ring: i === at, ghost: s.cold && i < 5 && T[i] === 'box', label: N[i][0], sub: N[i][1], hot: i === at, lab: i === 0 ? [-20, -98, 'middle'] : i === 4 ? [12, -76, 'start'] : i === 5 ? [46, -22, 'start'] : i % 2 ? dn : up, tap: () => put({ at: i, cold: false }) });
      return { title: 'Layers of cache', cam: [-40, 12], nodes: N.map((_, i) => node(i)), roads: [{ p: [[0, 0], [X(5), 0]] }], flows: [{ p: [[0.3, 0], [X(at) - (at ? 0.75 : 0), 0]], load: s.cold ? 5 : 1.6 }], queues: [{ id: 'cq', x: X(5) - 0.95, y: 0, q: s.cold ? 4 : 0 }],
        reads: [['Answered by', N[at][0], s.cold], ['Layers asked', at + 1 + ' of 6'], ['Database', at === 5 ? 'Doing the work' : 'Not touched', s.cold]], cap: s.cold ? 'Every layer is empty at once, so every request falls through to the database together.' : at === 0 ? 'The browser already has it. Nothing leaves the device.' : at === 5 ? 'Nothing above had it. Even here the database tries its own memory before the disk.' : N[at][0] + ' answers, so nothing behind it is asked. The further out you answer, the less work is left.',
        note: 'Click any layer, or use the buttons.', ctl: [c.seg('Found in layer', 'at', N.map((_, i) => [i, String(i + 1)]), true), c.sw('Empty every cache at once', 'cold', { at: 5 })] };
    } },
    { s: { w: 'st', fix: false }, f: (s, c) => {
      const W = { st: { t: 'Stampede', a: ['1,000', '1'], sw: 'Let one request load it', k: 'Expired', cap: ['A hot key expires, and 1,000 requests go to the database together.', 'One request loads the key. The other 999 wait a moment and share the answer.'] }, pe: { t: 'Penetration', a: ['All of them', 'None'], sw: 'Check a Bloom filter first', k: 'Never existed', cap: ['Requests for IDs that do not exist always miss, so every one reaches the database.', 'The filter knows the ID cannot exist and answers straight away. Caching “not found” briefly also works.'] }, av: { t: 'Avalanche', a: ['A wall', 'A trickle'], sw: 'Add jitter to the TTLs', k: 'All expire at once', cap: ['Keys loaded together expire together, and the database takes the whole reload at once.', 'Random jitter spreads the expiry times, so the reloads arrive a few at a time.'] }, ra: { t: 'Invalidation race', a: ['v1', 'v2'], sw: 'Use a short TTL', k: 'Old value', cap: ['A slow read put the old value back after the update. The cache now says v1 until someone notices.', 'The old value expires within seconds, and the next read loads v2. Versioned keys or CDC also work.'] } }, w = W[s.w], i = s.fix ? 1 : 0, bad = !s.fix, race = s.w === 'ra', r = race ? 0.35 : bad ? 1 : s.w === 'av' ? 0.35 : 0.08;
      const filt = s.w === 'pe' && s.fix, stop = s.w === 'st' && s.fix; let ch;
      if (s.w === 'av') { ch = this.chart('Keys expiring over time'); (s.fix ? [3, 4, 3, 5, 4, 3, 4, 3, 4, 3] : [0, 0, 0, 0, 36, 0, 0, 0, 0, 0]).forEach((v, k) => v && ch.rect('bar h', 14 + k * 20.6, 124 - v * 2.5, 13, v * 2.5)); ch.A('ax', 'M6 124H222').T(10, 142, 'now').T(222, 142, 'later', '', 'end'); }
      return { title: w.t, cam: [4, -8], nodes: [{ id: 'users', t: 'users', x: 0, y: 0, n: race ? 3 : 6, label: 'Requests' }, ...(filt ? [{ id: 'bloom', t: 'dark', g: 'filter', x: 3, y: 0, label: 'Bloom filter', sub: '“not in the set”', lab: [8, -62, 'start'] }] : []), cache({ x: 6, f: race ? 0.7 : s.w === 'st' && s.fix ? 0.9 : 0.12, no: race ? (s.fix ? 'v2' : 'v1') : undefined, hot: bad, sub: race ? (s.fix ? 'fresh again' : 'stale') : s.fix ? 'holding' : w.k.toLowerCase(), lab: [-40, 52, 'middle'] }), cyl('db', 10, 0, { n: 2, f: r, no: race ? 'v2' : undefined, ring: r > 0.9, label: 'Database', sub: race ? 'has v2' : r > 0.9 ? 'overwhelmed' : 'calm', hot: r > 0.9 })],
        roads: [{ p: [[0.7, 0], [10, 0]] }], flows: [{ p: [[0.7, 0], [filt ? 2.3 : stop ? 3.6 : 5.3, 0]], load: race ? 1 : 4 }, ...(filt ? [] : [{ p: [[6.7, 0], [bad && !race ? 7.2 : 8.9, 0]], load: race ? 0.8 : bad ? 4 : s.w === 'av' ? 1 : 0.3 }])], queues: [{ id: 'dbq', x: 8.8, y: 0, q: bad && !race ? 6 : 0 }, { id: 'cwq', x: 5, y: 0, q: stop ? 4 : 0 }], inset: ch,
        reads: race ? [['Cache says', w.a[i], bad], ['Database says', 'v2'], ['Users see', s.fix ? 'The truth' : 'Old data', bad]] : [['The key', s.fix && s.w === 'av' ? 'Spread out' : w.k], ['Reach the database', w.a[i], bad]], cap: w.cap[i],
        ctl: [c.seg('Failure', 'w', [['st', 'Stampede'], ['pe', 'Penetration'], ['av', 'Avalanche'], ['ra', 'Race']]), c.sw(w.sw, 'fix')] };
    } },
    { s: { q: false, jobs: 4 }, f: (s, c) => {
      const d = 0.3 * s.jobs, r = s.q ? 0.3 * Math.min(s.jobs, 2) : d, back = s.q ? Math.max(0, s.jobs - 2) * 60 : 0, rep = s.q ? '40 ms' : d >= 1 ? 'Timing out' : Math.round(2 / (1 - d) * 10) / 10 + ' s', bad = !s.q && d > 0.5;
      const X = (v) => 14 + v * 204, Y = (v) => 124 - v * 14, P = (t) => 1 + (s.jobs - 1) * Math.exp(-Math.pow((t - 0.32) / 0.11, 2)), ch = this.chart('Work reaching the database').axes().curve('ln', (t) => [X(t), Y(P(t))], 0, 1);
      if (s.q) ch.line('ln h', [[X(0), Y(1)], [X(0.2), Y(1)], [X(0.24), Y(Math.min(2, s.jobs))], [X(0.36 + 0.11 * Math.max(0, s.jobs - 2)), Y(Math.min(2, s.jobs))], [X(0.42 + 0.11 * Math.max(0, s.jobs - 2)), Y(1)], [X(1), Y(1)]]).T(222, 142, 'steady drain', 'h', 'end'); else ch.curve('ln h', (t) => [X(t), Y(P(t))], 0, 1).T(222, 142, 'the whole spike', 'h', 'end'); ch.T(10, 142, 'time');
      return { title: 'Off the request path', cam: [-34, -20], nodes: [{ id: 'users', t: 'users', x: 0, y: 0, n: s.jobs, label: 'Users', sub: '“make me a PDF”' }, { id: 'app', t: 'unit', x: 3, y: 0, n: 1, f: s.q ? 0.15 : d, label: 'API', sub: s.q ? 'replies at once' : 'doing the work', hot: bad, lab: [14, -76, 'start'] }, ...(s.q ? [{ id: 'q', t: 'tray', x: 6.1, y: 0, len: 1.5, cells: 6, q: Math.min(6, back / 40 + 1), label: 'Queue', sub: back ? back + ' waiting' : 'empty', lab: [-40, 56, 'middle'] }, { id: 'work', t: 'unit', x: 9, y: 0, n: 1, f: 0.7, label: 'Worker', sub: 'steady pace', lab: [14, -76, 'start'] }] : []), cyl('db', 11.9, 0, { s: 0.95, f: r, label: 'Database', sub: this.pc(r) + ' busy', hot: r > 0.8, lab: [54, -26, 'start'] })],
        roads: [{ p: [[0.7, 0], [11.9, 0]] }], flows: s.q ? [{ p: [[0.7, 0], [2.3, 0]], load: s.jobs * 0.7 }, { p: [[3.7, 0], [4.6, 0]], load: 3 }, { p: [[7.6, 0], [8.3, 0]], load: 2.5 }, { p: [[9.7, 0], [10.9, 0]], load: 1.8 }] : [{ p: [[0.7, 0], [2.3 - this.queue(d) * 0.18, 0]], load: s.jobs * 0.6 }, { p: [[3.7, 0], [10.9, 0]], load: s.jobs * 0.55 }], queues: [{ id: 'uq', x: 2.05, y: 0, q: s.q ? 0 : Math.min(4, this.queue(d)) }],
        inset: ch, reads: [['User waits', rep, bad], ['Backlog', s.q ? (back ? back + ' jobs' : 'Empty') : '–'], ['Database', this.pc(r), r > 0.8]],
        cap: s.q ? (back ? 'The spike became a backlog. The API still answers in 40 ms, and the worker drains it at a rate the database can take.' : 'Jobs are done as fast as they arrive, and nobody waits for them.') : d >= 1 ? 'The API makes the PDF while the user waits. In a spike everything waits, then times out.' : 'The API does the slow work itself, so the user waits for all of it.',
        ctl: [c.range('Jobs arriving', 'jobs', 1, 6, 1, (v) => v + '×'), c.sw('Hand the work to a queue', 'q')] };
    } },
    { s: { m: 'sqs', n: 3, back: false }, f: (s, c, put) => {
      const n = s.n, key = (i) => [0, 1, 0, 2, 0, 1][i % 6], cnt = [0, 0, 0]; if (s.m === 'sqs') for (let i = 0; i < n; i++) cnt[i % 3]++; if (s.m === 'sns') cnt.fill(n); if (s.m === 'log') { cnt[0] = n; cnt[1] = Math.max(0, n - 1); cnt[2] = s.back ? 0 : n; } if (s.m === 'mq') for (let i = 0; i < n; i++) cnt[key(i)]++;
      const ys = cube3(3).reverse(), last = n ? (s.m === 'sqs' ? [(n - 1) % 3] : s.m === 'mq' ? [key(n - 1)] : [0, 1, 2]) : [], hub = { sqs: { t: 'tray', len: 1.2, cells: 5, q: 2, label: 'SQS', sub: 'a queue' }, sns: { t: 'dark', g: 'fan', s: 1.15, label: 'SNS, EventBridge', sub: 'pub/sub' }, log: { t: 'tray', len: 1.7, cells: 8, q: Math.min(8, n), label: 'Kafka, Kinesis', sub: 'a log that keeps everything' }, mq: { t: 'dark', g: 'split', s: 1.15, label: 'RabbitMQ', sub: 'routes by key' } }[s.m], W = s.m === 'mq' ? ['Orders', 'Refunds', 'Others'] : ['Consumer A', 'Consumer B', 'Consumer C'];
      return { title: { sqs: 'One message, one consumer', sns: 'One message, every subscriber', log: 'Everyone reads at their own pace', mq: 'The broker picks the route' }[s.m], cam: [-42, -8], nodes: [app({ x: 0.8, label: 'Producer', sub: n + ' sent' }), { id: 'hub' + s.m, x: 5, y: 0, lab: [6, -60, 'start'], ...hub }, ...ys.map((y, i) => ({ id: 'c' + i, t: 'unit', x: 9.4, y, f: last.includes(i) && !(s.m === 'log' && s.back && i !== 2) ? 0.7 : 0.1, no: cnt[i], label: W[i], sub: s.m === 'log' ? 'at offset ' + cnt[i] : 'got ' + cnt[i], hot: s.m === 'log' && s.back && i === 2, lab: [58, -6, 'start'] }))],
        roads: [{ p: [[0.8, 0], [5, 0]] }, ...ys.map((y) => ({ p: [[5, 0], [7.4, 0], [7.4, y], [9.4, y]] }))], flows: [{ p: [[1.5, 0], [s.m === 'log' ? 3.3 : 3.9, 0]], load: 1.4 }, ...last.map((i) => ({ p: [[s.m === 'log' ? 6.7 : 6.2, 0], [7.4, 0], [7.4, ys[i]], [8.7, ys[i]]], load: 1.2 }))],
        reads: [['Sent', String(n)], [W[0], String(cnt[0])], [W[1], String(cnt[1])], [W[2], String(cnt[2]), s.back && s.m === 'log']],
        cap: { sqs: 'Each message goes to one consumer, so three consumers share the work. FIFO queues also keep the order.', sns: 'Every subscriber gets its own copy: email, billing and analytics all hear about the same event.', log: s.back ? 'Consumer C went back to the start and will read everything again. The log never threw it away.' : 'Messages stay in the log. Each consumer tracks its own offset, and order holds inside a partition.', mq: 'The broker looks at each message and routes it: orders to one queue, refunds to another.' }[s.m],
        ctl: [c.seg('Tool', 'm', [['sqs', 'SQS'], ['sns', 'SNS'], ['log', 'Kafka'], ['mq', 'RabbitMQ']]), c.btn('Send a message', () => put({ n: n >= 9 ? 0 : n + 1 }), true), ...(s.m === 'log' ? [c.btn(s.back ? 'Let C catch up' : 'Rewind C', () => put({ back: !s.back }))] : [])] };
    } },
    { s: { n: 2, check: false }, f: (s, c, put) => {
      const paid = s.check ? 1 : s.n, bad = paid > 1;
      return { title: 'At-least-once delivery', cam: [4, 0], nodes: [{ id: 'q', t: 'tray', x: 1.6, y: 0, len: 1.3, cells: 4, q: Math.min(4, s.n), label: 'Queue', sub: 'msg 42, sent ' + (s.n === 1 ? 'once' : s.n + ' times'), lab: [-30, 60, 'middle'] }, { id: 'work', t: 'unit', x: 5.6, y: 0, f: 0.4, label: 'Worker', sub: s.check ? 'checks the ID first' : 'charges the card', lab: [-34, 58, 'middle'] }, cyl('db', 9.8, 0, { n: 2, f: 0.3, label: 'Database', sub: s.check ? 'remembers ID 42' : 'no record of IDs' }), ...(s.check ? [{ id: 'seen', t: 'tok', x: 9.8, y: 0, z: 64 }] : [])],
        roads: [{ p: [[1.6, 0], [9.8, 0]] }], flows: [{ p: [[2.9, 0], [4.9, 0]], load: 0.7 * s.n }, { p: [[6.3, 0], [8.7, 0]], load: 0.7 * paid }], flags: s.n > 1 ? [{ at: 'work', t: s.check ? 'Seen 42: skip' : 'Charging again', dx: -30 }] : [],
        inset: this.bars('Message 42', [{ v: s.n, l: String(s.n), t: 'delivered' }, { v: paid, l: String(paid), t: 'charged', hot: true }], 4.6), reads: [['Delivered', s.n + '×'], ['Card charged', paid + '×', bad], ['Should be', '1×']],
        cap: s.n === 1 ? 'One delivery, one charge. Now deliver it again, as most queues sometimes will.' : s.check ? 'The worker finds ID 42 in the processed table and skips it. The repeat does no harm.' : 'Same message, ' + s.n + ' deliveries, ' + s.n + ' charges. The queue did nothing wrong; the consumer did.',
        ctl: [c.btn(s.n >= 4 ? 'Start again' : 'Deliver it again', () => put({ n: s.n >= 4 ? 1 : s.n + 1 }), true), c.sw('Check processed IDs', 'check')] };
    } },
    { s: { c: 4, dlq: false }, f: (s, c) => {
      const stuck = !s.dlq, r = stuck ? 0.04 : 0.14 * s.c, over = r > 0.98, rate = stuck ? 0 : Math.min(s.c, 7) * 20, w = Math.ceil(s.c / 3.4);
      return { title: 'Backpressure and a DLQ', cam: [0, 4], nodes: [{ id: 'q', t: 'tray', x: 1.7, y: 0, len: 1.7, cells: 6, q: 6, bad: stuck, label: 'Queue', sub: stuck ? 'blocked at the front' : 'draining', hot: stuck, lab: [-34, 62, 'middle'] }, { id: 'work', t: 'unit', x: 6, y: 0, n: w, f: stuck ? 0 : 0.7, label: 'Workers', sub: s.c + ' at a time', lab: [-34, 58, 'middle'] }, cyl('db', 10.2, 0, { n: 2, f: this.clamp(r, 0, 1), ring: over, label: 'Database', sub: over ? 'overloaded' : this.pc(r) + ' busy', hot: over }), ...(s.dlq ? [{ id: 'dlq', t: 'tray', x: 6, y: -3.2, len: 0.9, cells: 3, q: 1, bad: true, label: 'Dead-letter queue', sub: 'parked, alert sent', lab: [44, -10, 'start'] }] : [])],
        roads: [{ p: [[1.7, 0], [10.2, 0]] }, ...(s.dlq ? [{ k: 'later', p: [[6, -0.8], [6, -2.7]] }] : [])], flows: stuck ? [] : [{ p: [[3.5, 0], [5.2, 0]], load: s.c * 0.6 }, { p: [[6.7, 0], [9 - (over ? 1 : 0), 0]], load: s.c * 0.5 }], queues: [{ id: 'dbq', x: 8.95, y: 0, q: over ? 4 : 0 }], flags: stuck ? [{ p: [3.1, 0, 26], t: 'Bad message' }] : [],
        reads: [['Database', over ? 'Over' : this.pc(r), over], ['Drained a minute', String(rate), stuck], ['Bad message', s.dlq ? 'Parked' : 'Blocking', stuck]],
        cap: stuck ? 'One message fails every time it is tried, and everything behind it waits.' : over ? 'Too many workers pull at once, and the backlog floods the database. Pull more slowly.' : 'The bad message is parked in the DLQ. The workers drain the backlog at a rate the database can take.',
        ctl: [c.range('Workers pulling at once', 'c', 1, 10, 1), c.sw('Send bad messages to a DLQ', 'dlq')] };
    } },
    { s: { m: 'two', crash: false }, f: (s, c) => {
      const box = s.m === 'box', lost = !box && s.crash;
      return { title: 'The outbox pattern', cam: [-36, box ? -14 : -22], nodes: [{ id: 'app', t: 'unit', x: 1, y: 0, f: 0.4, dead: s.crash, label: 'App', sub: s.crash ? 'crashed' : '', hot: s.crash }, cyl('db', 5, 0, { n: 2, s: 1, f: 0.3, label: 'Database', sub: box ? 'order + event, one transaction' : 'order', lab: [-26, 66, 'middle'] }), { id: 'row', t: 'tok', x: 4.72, y: 0.28, z: 64, s: 0.85 }, ...(box ? [{ id: 'evt', t: 'tok', x: 5.28, y: -0.28, z: 64, s: 0.85, up: 0.01 }, { id: 'relay', t: 'dark', g: 'relay', x: 8.4, y: 0, label: 'Relay', sub: 'or CDC', lab: [-6, 46, 'middle'] }] : []), { id: 'bus', t: 'dark', g: 'fan', x: 11.6, y: 0, s: 1.1, label: 'Event bus', sub: lost ? 'heard nothing' : 'OrderPlaced', hot: lost, lab: box ? [16, -62, 'start'] : [-54, 24, 'end'] }],
        roads: [{ p: [[1, 0], [5, 0]] }, ...(box ? [{ p: [[5, 0], [11.6, 0]] }] : [{ k: lost ? 'off' : undefined, p: [[1, 0], [1, -2.4], [11.6, -2.4], [11.6, 0]] }])], flows: [...(s.crash ? [] : [{ p: [[1.7, 0], [3.9, 0]], load: 1 }]), ...(box ? [{ p: [[6.1, 0], [7.7, 0]], load: 1 }, { p: [[9.1, 0], [10.8, 0]], load: 1 }] : lost ? [] : [{ p: [[1, -0.7], [1, -2.4], [11.6, -2.4], [11.6, -0.7]], load: 0.7 }])], flags: s.crash ? [{ at: 'app', t: 'Crashed after saving' }] : [],
        reads: [['Order saved', 'Yes'], ['Event published', lost ? 'Never' : box && s.crash ? 'Yes, by the relay' : 'Yes', lost]],
        cap: lost ? 'The order is saved, but the event was never sent. No email, no invoice, and nothing knows it is missing.' : !box ? 'The app saves the order, then publishes the event. It works until the app stops between the two.' : s.crash ? 'The app is down, but the event is already in the database. The relay publishes it anyway.' : 'The order and its event commit together. The relay reads the outbox table and publishes.',
        ctl: [c.seg('How you publish', 'm', [['two', 'Save, then publish'], ['box', 'Outbox table']]), c.sw('Crash right after saving', 'crash')] };
    } }
  ];
}

/* ---------- topic 5: Autoscaling and Capacity Planning ---------- */
dayLoad(t) { const r = (a, b) => this.clamp((t - a) / (b - a), 0, 1), k = (v) => v * v * (3 - 2 * v); return 0.8 + 2.4 * k(r(7.2, 9)) * (1 - k(r(17.5, 20))) + 1.7 * Math.exp(-Math.pow((t - 13) / 0.7, 2)); }
hourLoad(t) { const r = this.clamp((t - 9) / 2, 0, 1), d = this.clamp((t - 40) / 4, 0, 1); return 1.3 + 2.9 * r * (1 - d) + (t > 13 && t < 39 ? 0.62 * Math.sin(t * 1.05) : 0) + (t > 46 ? 0.25 * Math.sin(t * 1.3) : 0); }
hourFleet(cool) {
  const out = []; let n = 2, ch = 0, last = -99; for (let t = 0; t <= 60; t++) { const want = this.clamp(Math.ceil(this.hourLoad(t) / 0.85), 2, 6); if (want > n) { n = want; ch++; last = t; } else if (want < n && (!cool || (t - last >= 8 && this.hourLoad(t - 4) / 0.85 < n - 0.4 && t > 43))) { n = cool ? n - 1 : want; ch++; last = cool ? t - 4 : t; } out.push({ n, ch }); } return out;
}
D() {
  const users = (n, o) => ({ id: 'users', t: 'users', x: 0, y: 0, n, label: 'Users', ...o }), cyl = (id, x, y, o) => ({ id, t: 'cyl', x, y, ...o });
  return [
    { s: { L: 5, sl: true, fast: true, tier: true }, f: (s, c) => {
      const need = s.L, ok = s.sl && s.fast && s.tier, live = !s.fast ? Math.min(need, 2) : need, per = !s.fast ? s.L * 0.5 / live : 0.5, F = this.fleet(need, { gap: 1.35, ends: 9.9, f: (i) => (!s.tier ? 0.18 : !s.sl ? (i === 0 ? 0.98 : i === 1 ? 0.6 : 0.03) : per), sub: !s.fast && need > 2 ? need - 2 + ' still starting' : '' }), db = !s.tier ? 1 : 0.12 * s.L;
      F.nodes.forEach((q) => { const i = q.id.startsWith('app') ? +q.id.slice(3) : -1; if (i >= live) q.ghost = true; }); const cpu = !s.tier ? 0.18 : !s.sl ? 0.98 : per;
      return { title: 'When autoscaling works', cam: [-10, need > 5 ? -14 : -4], nodes: [users(Math.min(6, s.L), { sub: s.L + '× load' }), ...F.nodes, cyl('db', 9.9, 0, { n: 2, f: db, label: 'Database', sub: this.pc(db) + ' busy', hot: db > 0.9, ring: !s.tier })], roads: [...F.into, ...F.out].filter((_, i) => i % need < live).map((p) => ({ p })), flows: F.into.concat(F.out).filter((_, i) => i % need < live).map((p) => ({ p, load: 0.7 })), queues: [{ id: 'lq', x: 2.3, y: 0, q: !s.fast ? this.queue(Math.min(per, 1.1)) * 0.6 : 0 }, { id: 'dbq', x: 8.8, y: 0, q: !s.tier ? 3 : 0 }], flags: !s.tier ? [{ at: 'db', t: 'Bottleneck' }] : [],
        reads: [['Load', s.L + '×'], ['Instances', live < need ? live + ' of ' + need : String(need), live < need], ['Busiest CPU', this.pc(Math.min(1, cpu)), cpu > 0.9]],
        cap: ok ? 'All three hold, so capacity follows load and every instance stays near 50%.' : !s.tier ? 'More app servers arrive, and nothing gets faster. The database was the problem.' : !s.sl ? 'New instances join, but existing users are tied to App 1, so the new ones sit idle.' : 'The load is here now, and the new instances are still booting. They arrive too late to help.',
        ctl: [c.range('Load', 'L', 2, 6, 1, (v) => v + '×'), c.sw('Stateless', 'sl'), c.sw('Starts fast', 'fast'), c.sw('This tier is the bottleneck', 'tier')] };
    } },
    { s: { t: 9, m: 'target' }, f: (s, c) => {
      const L = (t) => this.dayLoad(this.clamp(t, 0, 24)), up = (v) => this.clamp(Math.ceil(v / 0.88), 2, 6), cap = { target: (t) => up(L(t - 0.35)), step: (t) => { const v = L(t - 0.15); return v > 3.6 ? 6 : v > 1.5 ? 4 : 2; }, sched: (t) => (t >= 7 && t < 20 ? 3 : 2), pred: (t) => Math.max(up(L(t + 0.7)), up(L(t))), queue: (t) => up(L(t - 0.2)) }[s.m], n = cap(s.t), q = s.m === 'queue', use = L(s.t) / n / 1.7, X = (t) => 12 + (t / 24) * 288, Y = (v) => 126 - v * 15.5, hh = String(Math.floor(s.t)).padStart(2, '0') + ':' + (s.t % 1 ? '30' : '00');
      const st = []; for (let t = 0; t <= 24.001; t += 0.1) { const v = cap(t); if (st.length && st[st.length - 1][1] !== v) st.push([t, st[st.length - 1][1]]); st.push([t, v]); }
      const ch = this.chart('', true).T(10, 14, q ? 'Queue depth' : 'Load', 'h').T(q ? 88 : 42, 14, q ? 'against workers, one day' : 'against instances, one day', 'k').axes().curve('ln h', (t) => [X(t), Y(L(t))], 0, 24, 96).line('ln k', st.map(([t, v]) => [X(t), Y(v)])).A('cur', 'M' + X(s.t).toFixed(1) + ' 24V128').dot(X(s.t), Y(L(s.t)), true).T(10, 144, '00:00').T(302, 144, '24:00', '', 'end');
      const F = this.fleet(n, { x: 7.6, gap: 1.35, ends: 10.6, f: () => this.clamp(use, 0, 1), name: q ? 'Workers × ' + n : 'App × ' + n }); F.nodes = F.nodes.map((k) => (k.id === 'lb' ? (q ? { id: 'q', t: 'tray', x: 3.4, y: 0, len: 1.2, cells: 5, q: Math.min(5, L(s.t)), label: 'Queue', sub: '', lab: [8, -52, 'start'] } : k) : k));
      return { title: { target: 'Target tracking', step: 'Step scaling', sched: 'Scheduled scaling', pred: 'Predictive scaling', queue: 'Queue-based scaling' }[s.m], cam: [n > 5 ? 34 : 24, n > 5 ? -26 : -12], nodes: [users(this.clamp(Math.round(L(s.t) * 1.2), 1, 6)), ...F.nodes], roads: this.rows(n, 1.35).map((y) => ({ p: [[0.7, 0], [6, 0], [6, y], [7.6, y]] })), flows: this.rows(n, 1.35).map((y) => ({ p: [[0.7, 0], [6, 0], [6, y], [7.6, y]], load: Math.max(0.3, L(s.t) / n) })), inset: ch,
        reads: [['Time', hh], [q ? 'Workers' : 'Instances', String(n)], ['CPU each', this.pc(Math.min(1, use)), use > 0.88]],
        cap: { target: 'Keeps a metric near a target, such as CPU at 50% or 1,000 requests per target. Right for most web tiers.', step: 'Jumps by a set number at each threshold, so a sudden spike gets a big response at once.', sched: s.t > 11.9 && s.t < 14.1 ? 'The schedule knows about 8 am. It does not know about the lunchtime spike.' : 'Adds capacity at known times, like 8 am on weekdays, before anyone arrives.', pred: 'Forecasts from past days and adds capacity early, which helps when warm-up is slow.', queue: 'Divides the queue depth by what one worker can clear. Right for background jobs, not web traffic.' }[s.m],
        ctl: [c.range('Time of day', 't', 0, 24, 0.5, () => hh), c.seg('Policy', 'm', [['target', 'Target'], ['step', 'Step'], ['sched', 'Scheduled'], ['pred', 'Predictive'], ['queue', 'Queue']])] };
    } },
    { s: { t: 24, cool: true }, f: (s, c) => {
      const all = this.hourFleet(s.cool), now = all[s.t], n = now.n, was = all[Math.max(0, s.t - 3)].n, warm = Math.max(0, n - was), L = this.hourLoad(s.t), use = L / Math.max(1, n - warm) / 1.7, X = (t) => 12 + (t / 60) * 288, Y = (v) => 126 - v * 15.5, st = []; all.forEach((q, t) => { if (t && all[t - 1].n !== q.n) st.push([t, all[t - 1].n]); st.push([t, q.n]); });
      const ch = this.chart('', true).T(10, 14, 'Load', 'h').T(42, 14, 'against instances, one hour', 'k').axes().curve('ln h', (t) => [X(t), Y(this.hourLoad(t))], 0, 60, 120).line('ln k', st.map(([t, v]) => [X(t), Y(v)])).A('cur', 'M' + X(s.t).toFixed(1) + ' 24V128').dot(X(s.t), Y(L), true).T(10, 144, '0 min').T(302, 144, '60 min', '', 'end');
      const xs = [5.2, 7, 8.8], az = [-1.4, 1.4], place = (i) => [xs[Math.floor(i / 2)], az[i % 2]];
      return { title: 'Out fast, in slowly', cam: [34, -8], zones: [{ b: [4.2, -2.5, 9.9, -0.35], t: 'zone a', at: [10.05, -2.1], a: 'start' }, { b: [4.2, 0.35, 9.9, 2.5], t: 'zone b', at: [10.05, 0.8], a: 'start' }], nodes: [users(this.clamp(Math.round(L * 1.2), 1, 6)), { id: 'lb', t: 'dark', g: 'split', x: 2.6, y: 0, label: 'Load balancer', lab: [6, -56, 'start'] }, ...Array.from({ length: n }, (_, i) => ({ id: 'app' + i, t: 'unit', x: place(i)[0], y: place(i)[1], pad: false, ghost: i >= n - warm, f: this.clamp(use, 0, 1) }))],
        roads: [{ p: [[0.7, 0], [2.6, 0]] }, ...az.map((y) => ({ p: [[2.6, 0], [3.7, 0], [3.7, y], [4.6, y]] }))], flows: [{ p: [[0.7, 0], [2.6, 0]], load: L * 0.6 }, ...az.map((y) => ({ p: [[2.6, 0], [3.7, 0], [3.7, y], [4.6, y]], load: L * 0.5 }))], flags: warm ? [{ at: 'app' + (n - 1), t: 'Warming up' }] : [], inset: ch,
        reads: [['Instances', warm ? n - warm + ' + ' + warm : String(n)], ['Size changes', String(now.ch), now.ch > 10], ['By the end', String(all[60].ch), all[60].ch > 10]],
        cap: s.cool ? (warm ? 'New instances were added at once, but the JVM still has to warm up and the pools have to fill.' : s.t < 10 ? 'Quiet, with a minimum of two: one in each zone.' : s.t < 44 ? 'The load wobbles and the fleet holds steady. That is the cooldown working.' : 'Load dropped, and instances leave one at a time in case it comes back.') : 'Without a cooldown the fleet chases every wobble. It adds and removes instances all hour, which is flapping.',
        ctl: [c.range('Minute', 't', 0, 60, 1), c.sw('Cooldown before scaling in', 'cool')] };
    } },
    { s: { lam: 2000, w: 150 }, f: (s, c) => {
      const L = (s.lam * s.w) / 1000, ch = this.chart(''); ch.texts.length = 0; ch.label = 'Little’s law: L equals lambda times W'; ch.T(6, 52, 'L = λ × W', 'big').T(6, 88, this.num(L) + ' = ' + this.num(s.lam), 'big2').T(6, 110, '  × ' + (s.w / 1000).toFixed(2) + ' s', 'big2');
      return { title: 'Little’s law', cam: [10, 4], nodes: [users(this.clamp(Math.round(s.lam / 650), 1, 6), { sub: this.num(s.lam) + ' a second' }), { id: 'floor', t: 'floor', x: 5.9, y: -0.4, grid: [10, 8], q: L / 25, label: 'Requests in flight', sub: 'one cube is 25 requests', lab: [128, 64, 'start'] }], roads: [{ p: [[0.7, 0], [3.4, 0]] }, { p: [[8.4, 0], [10.8, 0]] }], flows: [{ p: [[0.7, 0], [3.4, 0]], load: s.lam / 800 }, { p: [[8.5, 0], [10.8, 0]], load: s.lam / 800 }], inset: ch,
        reads: [['λ arrival rate', this.num(s.lam) + '/s'], ['W time inside', s.w + ' ms'], ['L in flight', this.num(L), true]], cap: L === 300 ? '2,000 a second, each staying 150 ms, means 300 inside at any moment. Slow each one down and watch the floor fill.' : s.w > 250 ? 'Slower requests stay longer, so more of them are inside at once. That is how a slow query fills a server.' : this.num(s.lam) + ' a second × ' + s.w + ' ms = ' + this.num(L) + ' inside at any moment.',
        ctl: [c.range('λ, requests a second', 'lam', 100, 5000, 100, (v) => this.num(v)), c.range('W, time each', 'w', 50, 400, 10, (v) => v + ' ms')] };
    } },
    { s: { n: 9, per: 50, lost: false }, f: (s, c) => {
      const L = 300, need = Math.ceil(L / s.per), cnt = [0, 1, 2].map((z) => Math.floor((s.n + 2 - z) / 3)), left = s.n - cnt[0], alive = s.lost ? left : s.n, use = L / (alive * s.per), after = L / (left * s.per), ys = [-2.5, 0, 2.5], nodes = [];
      cnt.forEach((k, z) => { for (let i = 0; i < k; i++) nodes.push({ id: 'z' + z + 'i' + i, t: 'unit', x: 4.3 + i * 1.55, y: ys[z], pad: false, dead: s.lost && z === 0, f: this.clamp(use, 0, 1) }); });
      return { title: 'Sizing a fleet', cam: [14, -14], zones: ys.map((y, z) => ({ b: [3.3, y - 1.02, 9.9, y + 1.02], t: 'zone ' + 'abc'[z], at: [10.05, y + 0.45], a: 'start', dead: s.lost && z === 0 })), nodes: [users(6, { x: -0.6, sub: '300 in flight' }), ...nodes], roads: ys.filter((_, z) => !(s.lost && z === 0)).map((y) => ({ p: [[0.1, 0], [2.4, 0], [2.4, y], [3.6, y]] })), flows: ys.filter((_, z) => !(s.lost && z === 0)).map((y) => ({ p: [[0.1, 0], [2.4, 0], [2.4, y], [3.6, y]], load: 1.2 })),
        reads: [['Bare minimum', String(need)], ['CPU each', use > 1 ? 'Over' : this.pc(use), use > 0.95], ['If a zone fails', after > 1.001 ? 'Not enough' : this.pc(after), after > 1.001]],
        cap: s.lost ? (use > 1.001 ? alive + ' instances left, and you need ' + need + '. The rest are now overloaded too.' : alive + ' left, and ' + need + ' is what you need. You lost a zone and stayed up.') : s.n < need ? 'Too few even on a good day: 300 in flight needs ' + need + ' instances at ' + s.per + ' each.' : s.n === need ? need + ' is the bare minimum: 100% busy, with nothing to spare.' : after > 1.001 ? this.pc(use) + ' busy is comfortable, but losing a zone leaves ' + left + ', and you need ' + need + '.' : s.n + ' runs at ' + this.pc(use) + ', and losing a zone still leaves ' + left + '. That is the size to run.',
        ctl: [c.range('Instances', 'n', 3, 12, 1), c.range('Each handles', 'per', 25, 100, 25), c.sw('Lose a zone', 'lost')] };
    } },
    { s: { day: 1, peak: 3, p: 3 }, f: (s, c, put) => {
      const D = [100000, 1000000, 10000000, 100000000, 1000000000], Dn = ['100k', '1M', '10M', '100M', '1B'], avg = D[s.day] / 86400, r = (v) => (v < 10 ? String(Math.round(v * 10) / 10) : v < 1000 ? String(Math.round(v)) : this.num(Math.round(v / 100) * 100)), N = [['Memory', '~100 ns', 20, '1 second'], ['SSD', '100 µs', 56, '17 minutes'], ['Same Region', 'under 1 ms', 74, 'Under 3 hours'], ['Melbourne to US East', '200 ms', 104, '23 days']];
      return { title: 'Numbers worth knowing', cam: [-34, 30], nodes: N.map((q, i) => ({ id: 'n' + i, t: 'step', x: 3.4, y: 4 - i * 2.35, n: q[2], ax: 0.8, ay: 0.8, f: i === s.p ? 1 : 0, label: q[0], sub: q[1], hot: i === s.p, tap: () => put({ p: i }), lab: [70, 6, 'start'] })), roads: [],
        reads: [['Average', r(avg) + '/s'], ['Peak', r(avg * s.peak) + '/s', true], ['If memory took 1 s', N[s.p][3]]], cap: Dn[s.day] + ' requests a day ÷ 86,400 seconds is about ' + r(avg) + ' a second. ' + (s.p ? 'If a memory read took one second, ' + ['', 'an SSD read would take 17 minutes.', 'a trip inside one Region would take up to 3 hours.', 'Melbourne to US East would take 23 days.'][s.p] : 'A memory read is the yardstick for the rest.'), note: 'Heights are on a log scale. Click a tower to compare it.',
        ctl: [c.range('Requests a day', 'day', 0, 4, 1, (v) => Dn[v]), c.seg('Peak is', 'peak', [[2, '2×'], [3, '3×'], [5, '5×']], true), c.seg('Tower', 'p', N.map((q, i) => [i, ['Memory', 'SSD', 'Region', 'US East'][i]]))] };
    } },
    { s: { i: 0 }, f: (s, c, put) => {
      const i = s.i, r = i >= 3 ? 0.27 : 0.95, N = ['Ask for the numbers', 'Estimate out loud', 'Find the bottleneck', 'Climb one step', 'State the trade-offs'], ch = this.chart('Your answer so far'), ys = this.rows(3, 1.45), g = i < 1; N.forEach((t, k) => ch.T(10, 40 + k * 21, (k < i ? '✓ ' : k + 1 + ' ') + t, k === i ? 'now' : k < i ? 'done' : ''));
      const R = [[['Daily users', '1M'], ['Reads to writes', '9 to 1'], ['Target p99', '300 ms']], [['Average', '116/s'], ['Peak at 5×', '580/s', true], ['In flight', '87']], [['App tier', '58%'], ['Database', '95%', true]], [['Trigger', 'DB over 70%'], ['Fix', 'Cache reads'], ['Database', '27%']], [['Reads may be', 'Stale'], ['Cost', '+1 cache'], ['You now need', 'Expiry rules']]][i];
      return { title: 'How would you scale this?', cam: [-4, 0], nodes: [users(6), { id: 'lb', t: 'dark', g: 'split', x: 3, y: 0, dead: false, label: g ? '' : 'Load balancer', lab: [8, -58, 'start'], ...(g ? { t: 'box', a: 0.62, h: 14, ghost: true } : {}) }, ...ys.map((y, k) => ({ id: 'app' + k, t: 'unit', x: 6, y, ghost: g, f: g ? 0 : 0.58, ...(k === 2 ? { label: g ? '' : 'App × 3', lab: [4, 58, 'middle'] } : {}) })), ...(i >= 3 ? [{ id: 'cache', t: 'box', x: 8.1, y: -2.7, a: 0.6, h: 32, f: 0.8, label: 'Cache', sub: '80% of reads', ring: i === 3, lab: [54, -14, 'start'] }] : []), g ? { id: 'db', t: 'box', x: 10, y: 0, a: 0.8, h: 40, ghost: true } : cyl('db', 10, 0, { n: 2, f: r, ring: i === 2, label: 'Database', sub: this.pc(r) + ' busy', hot: r > 0.8 })],
        roads: g ? [] : [...ys.map((y) => ({ p: [[0.7, 0], [4.6, 0], [4.6, y], [6, y]] })), ...ys.map((y) => ({ p: [[6, y], [7.5, y], [7.5, 0], [10, 0]] })), ...(i >= 3 ? [{ p: [[7.5, 0], [7.5, -2.7], [8.1, -2.7]] }] : [])], flows: g ? [] : [...ys.map((y) => ({ p: [[0.7, 0], [4.6, 0], [4.6, y], [6, y]], load: 1 })), ...ys.map((y) => ({ p: [[6, y], [7.5, y], [7.5, 0], [8.9 - (i < 3 ? 1.2 : 0), 0]], load: i >= 3 ? 0.3 : 1 }))], queues: [{ id: 'dbq', x: 8.8, y: 0, q: i < 1 || i >= 3 ? 0 : 4 }], flags: i === 2 ? [{ at: 'db', t: 'Bottleneck' }] : [],
        inset: ch, reads: R, cap: ['Do not draw anything yet. Ask who uses it, how often, how much data there is and how fast it has to be.', '1M users × 10 requests ÷ 86,400 seconds is about 116 a second. Take 5× for the peak, and 150 ms each is 87 in flight.', 'Three app servers are fine at 58%. The database is at 95%, so that is the only thing worth fixing.', 'Nine requests in ten are reads, and a cache can answer most of them. Say what triggers the step, then take only that one.', 'Say what it costs: slightly stale reads, one more thing to run, and a plan for invalidation.'][i],
        ctl: [...(i ? [c.btn('Back', () => put({ i: i - 1 }))] : []), c.btn(i < 4 ? 'Next: ' + N[i + 1].toLowerCase() : 'Start again', () => put({ i: i < 4 ? i + 1 : 0 }), true)] };
    } }
  ];
}

topics() { return this.all || (this.all = { stateless: this.A(), database: this.B(), caching: this.C(), autoscaling: this.D() }); }
}
