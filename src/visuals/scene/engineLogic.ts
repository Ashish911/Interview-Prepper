/* eslint-disable */
// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// so the next design drop diffs cleanly.
import { Component } from 'react'

/*
 * The drawing engine every scene shares, from docs/Design's Engine class:
 * what stands where, the ground and its roads, motion, the traffic along the
 * roads and where every label goes. A scene describes what it shows as a plain
 * spec; every object, road and label keeps its identity from one spec to the
 * next, so it eases to its new place instead of popping. The accent always
 * means load.
 */
export abstract class EngineLogic<P = any, S = any> extends Component<P, S> {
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
  const many = (cells, a, h, z, k) => { if (!cells.length) return []; const L = [], R = [], T = []; cells.forEach(([x, y]) => { const b = box(x, y, z, a, a, h); L.push(b.l(0, h)); R.push(b.r(0, h)); T.push(b.t); }); return [p((k ? 'ql' : 'gl0') , L.join('')), p((k ? 'qr' : 'gr0'), R.join('')), p((k ? 'qt' : 'gt0'), T.join(''))]; };
  return { P, f, pl, p, box, dia, solid, cube, cyl, pawn, o, many };
})();

clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
pc(r) { return Math.round(this.clamp(r, 0, 1) * 100) + '%'; }
queue(r) { return r < 0.7 ? 0 : r < 0.8 ? 1 : r < 0.9 ? 2 : r < 1 ? 4 : 6; }
num(n) { return Math.round(n).toLocaleString('en-US'); }
rows(n, gap) { return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (gap || 1.6)); }

/* ---------- controls bound to the current step's own state ---------- */
ctl() {
  const s = this.s, set = this.put, C = this, pct = (v, a, b) => (((v - a) / (b - a)) * 100).toFixed(1) + '%';
  return {
    range: (t, k, lo, hi, st, fmt) => ({ range: true, t, lo, hi, st, v: s[k], pct: pct(s[k], lo, hi), out: fmt ? fmt(s[k]) : String(s[k]), set: (e) => set({ [k]: Number(e.target.value) }) }),
    sw: (t, k, also) => ({ sw: true, t, on: !!s[k], tap: () => set({ [k]: !s[k], ...(also || {}) }) }),
    step: (t, k, lo, hi, one) => ({ step: true, t, out: String(s[k]), less: () => set({ [k]: C.clamp(s[k] - 1, lo, hi) }), more: () => set({ [k]: C.clamp(s[k] + 1, lo, hi) }), lo: s[k] <= lo, hi: s[k] >= hi, la: 'Remove ' + one, lb: 'Add ' + one }),
    seg: (t, k, opts, show) => ({ seg: true, t: show ? t : '', al: t, items: opts.map(([v, l]) => ({ t: l, on: s[k] === v, pick: () => set({ [k]: v }) })) }),
    btn: (t, fn, main) => ({ btn: true, t, tap: fn, cls: main ? 'bt is-main' : 'bt' })
  };
}

/* ---------- small charts in the corner ---------- */
chart(title, wide) {
  const { f, pl } = this.K, p = [], t = [], o = { vb: wide ? '0 0 310 150' : '0 0 230 146', cls: 'st-inset' + (wide ? ' is-wide' : ''), label: title, paths: p, texts: t };
  o.T = (x, y, s, c, a) => { t.push({ x: f(x), y: f(y), t: s, c: 'it ' + (c || ''), a: a || 'start' }); return o; };
  o.A = (c, d) => { p.push({ c: 'p ' + c, d }); return o; };
  o.dot = (x, y, hot) => { p.push({ c: hot ? 'dot h' : 'dot', d: 'M' + f(x - 5.5) + ' ' + f(y) + 'a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0Z' }); return o; };
  o.line = (c, pts) => o.A(c, pl(pts));
  o.curve = (c, fn, a, b, n) => o.A(c, pl(Array.from({ length: (n || 40) + 1 }, (_, i) => fn(a + ((b - a) * i) / (n || 40)))));
  o.rect = (c, x, y, w, h) => { p.push({ c, d: 'M' + f(x) + ' ' + f(y) + 'h' + f(w) + 'v' + f(h) + 'h' + f(-w) + 'Z' }); return o; };
  o.axes = () => o.A('ax', wide ? 'M10 28V128H302' : 'M10 28V126H222');
  o.T(10, 14, title, 'k'); return o;
}
bars(title, list, max) {
  const o = this.chart(title), w = Math.min(44, 200 / list.length - 12), g = 212 / list.length;
  list.forEach((b, i) => { const h = Math.max(2, (this.clamp(b.v / (max || 1), 0, 1.02)) * 84), x = 10 + i * g; o.rect(b.hot ? 'bar h' : 'bar', x, 124 - h, w, h); o.T(x + w / 2, 118 - h, b.l, b.hot ? 'h' : 'k', 'middle'); o.T(x + w / 2, 141, b.t, '', 'middle'); });
  return o.A('ax', 'M6 124H222');
}

/* ---------- what stands where: half-sizes on the ground, so roads, doors and traffic know where an object begins ---------- */
foot(n) {
  const s = n.s == null ? 1 : n.s, g = n.gap || 0.5;
  if (n.t === 'users') { const a = (n.n == null ? 1 : n.n) < 1.5 ? 0.34 * s : 0.66 * s; return { a, b: a, soft: true }; }
  if (n.t === 'unit') return { a: 0.66 * s, b: 0.66 * s, wall: 28 * s };
  if (n.t === 'cyl') return { a: 0.872 * s, b: 0.872 * s, round: true, wall: 32 * s * (n.n == null ? 1 : n.n) };
  if (n.t === 'bucket') return { a: 0.6 * s, b: 0.6 * s, round: true };
  if (n.t === 'box') return { a: (n.a || 0.55) * s, b: (n.a || 0.55) * s, wall: (n.h || 30) * s };
  if (n.t === 'dark') return { a: 0.62 * s, b: 0.62 * s, wall: 14, ink: true };
  if (n.t === 'block') return { a: n.q || 0.6, b: (n.q || 0.6) * (n.ratio || 1), wall: n.n, ink: n.ink };
  if (n.t === 'tray') return { a: n.len || 1.3, b: 0.42 };
  if (n.t === 'step') return { a: n.ax || 0.95, b: n.ay || 0.95, wall: n.n };
  if (n.t === 'floor') return { a: n.grid[0] * 0.25 + 0.1, b: n.grid[1] * 0.25 + 0.1 };
  if (n.t === 'grid') return { a: (n.grid[0] * g) / 2 + 0.08, b: (n.grid[1] * g) / 2 + 0.08 };
  if (n.t === 'screen') return { a: 0.09, b: 0.62 * s }; if (n.t === 'phone') return { a: 0.06, b: 0.3 * s }; if (n.t === 'doc') return { a: 0.06, b: 0.4 * s };
  if (n.t === 'wall') return { a: 0.09, b: n.a || 0.8 };
  return null;
}
tall(n) { const s = n.s == null ? 1 : n.s, k = n.n == null ? 1 : n.n; return { users: 30, unit: 28 * s * Math.max(1, k), cyl: 32 * s * k, box: (n.h || 30) * s, dark: 14, bucket: 46 * s, block: k, step: k, tray: 9, floor: 8, grid: 15, screen: 62 * s, phone: 56 * s, doc: 46 * s, wall: n.h || 66 }[n.t] || 0; }

/* ---------- paths: corners are rounded on the ground plane, then everything is tilted together ---------- */
bend(pts, R) {
  const q = [], n3 = (v) => +v.toFixed(3); pts.forEach((p) => { const l = q[q.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1], ((p[2] || 0) - (l[2] || 0)) / 40) > 0.012) q.push(p); });
  if (q.length < 2) return { d: '', s: q.length ? [q[0], q[0]] : [], c: [0, 0], len: 0 };
  const s = [q[0]]; let d = 'M' + n3(q[0][0]) + ' ' + n3(q[0][1]);
  for (let i = 1; i < q.length - 1; i++) {
    const [a, b, c] = [q[i - 1], q[i], q[i + 1]], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1e-6, u = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1], v = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2], dot = u[0] * v[0] + u[1] * v[1], z = b[2] || 0;
    const r = Math.min(R, l1 * (i === 1 ? 0.92 : 0.5), l2 * (i === q.length - 2 ? 0.92 : 0.5));
    if (dot > 0.995 || dot < -0.98 || r < 0.02) { s.push(b); d += 'L' + n3(b[0]) + ' ' + n3(b[1]); continue; }
    const p0 = [b[0] - u[0] * r, b[1] - u[1] * r], p1 = [b[0] + v[0] * r, b[1] + v[1] * r]; d += 'L' + n3(p0[0]) + ' ' + n3(p0[1]);
    if (Math.abs(dot) < 0.02) { d += 'A' + n3(r) + ' ' + n3(r) + ' 0 0 ' + (u[0] * v[1] - u[1] * v[0] > 0 ? 1 : 0) + ' ' + n3(p1[0]) + ' ' + n3(p1[1]); const o = [p0[0] + v[0] * r, p0[1] + v[1] * r]; for (let k = 0; k <= 5; k++) { const t = (k * Math.PI) / 10; s.push([o[0] + (u[0] * Math.sin(t) - v[0] * Math.cos(t)) * r, o[1] + (u[1] * Math.sin(t) - v[1] * Math.cos(t)) * r, z]); } }
    else { d += 'Q' + n3(b[0]) + ' ' + n3(b[1]) + ' ' + n3(p1[0]) + ' ' + n3(p1[1]); for (let k = 0; k <= 5; k++) { const t = k / 5; s.push([(1 - t) * (1 - t) * p0[0] + 2 * t * (1 - t) * b[0] + t * t * p1[0], (1 - t) * (1 - t) * p0[1] + 2 * t * (1 - t) * b[1] + t * t * p1[1], z]); } }
  }
  const e = q[q.length - 1]; s.push(e); d += 'L' + n3(e[0]) + ' ' + n3(e[1]);
  const c = [0]; for (let i = 1; i < s.length; i++) { const x = s[i][0] - s[i - 1][0], y = s[i][1] - s[i - 1][1]; c.push(c[i - 1] + Math.hypot((x - y) * 38.105, (x + y) * 22 - ((s[i][2] || 0) - (s[i - 1][2] || 0)))); }
  return { d, s, c, len: c[c.length - 1] };
}
along(b, at) { let i = 1; const { s, c } = b; while (i < c.length - 1 && c[i] < at) i++; const u = this.clamp((at - c[i - 1]) / Math.max(1e-6, c[i] - c[i - 1]), 0, 1), p = s[i - 1], q = s[i]; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, (p[2] || 0) + ((q[2] || 0) - (p[2] || 0)) * u]; }
part(b, t) { const n = b.len * t, o = []; b.s.forEach((p, i) => { if (b.c[i] < n) o.push(p); }); o.push(this.along(b, n)); return 'M' + o.map((p) => p[0].toFixed(3) + ' ' + p[1].toFixed(3)).join('L'); }
tile(x, y, a, b, r) { const n = (v) => v.toFixed(3); r = Math.min(r, a, b); return 'M' + n(x - a + r) + ' ' + n(y - b) + 'H' + n(x + a - r) + 'A' + n(r) + ' ' + n(r) + ' 0 0 1 ' + n(x + a) + ' ' + n(y - b + r) + 'V' + n(y + b - r) + 'A' + n(r) + ' ' + n(r) + ' 0 0 1 ' + n(x + a - r) + ' ' + n(y + b) + 'H' + n(x - a + r) + 'A' + n(r) + ' ' + n(r) + ' 0 0 1 ' + n(x - a) + ' ' + n(y + b - r) + 'V' + n(y - b + r) + 'A' + n(r) + ' ' + n(r) + ' 0 0 1 ' + n(x - a + r) + ' ' + n(y - b) + 'Z'; }

/* ---------- joints: every road and every flow is carried on to the middle of the object it was drawn towards ---------- */
dock(e, u, sp) {
  const line = (sp.queues || []).find((q) => { const k = Math.max(1, q.q + 1), dx = -(q.dx == null ? 1 : q.dx) * 0.3, dy = -(q.dy || 0) * 0.3; for (let i = 0; i <= k; i++) if (Math.hypot(e[0] - q.x - dx * i, e[1] - q.y - dy * i) < 0.24) return q.q > 0.05; return false; }); if (line) return { id: 'q:' + line.id, n: { t: 'queue' }, p: e.slice(), rim: -0.3 };
  let best = null, at = 1e9;
  sp.nodes.forEach((n) => {
    if (n.t === 'span') { const m = 0.12; if (e[0] >= n.x - m && e[0] <= n.x + n.q + m && Math.abs(e[1] - n.y) <= 0.42 && at > 0) { best = { id: n.id, n, p: e.slice(), rim: 0 }; at = 0; } return; }
    const f = this.foot(n); if (!f || (n.z || 0) > 6 || n.t === 'tok') return;
    const x = n.x - e[0], y = n.y - e[1], go = x * u[0] + y * u[1], lat = Math.abs(x * u[1] - y * u[0]), hu = Math.abs(u[0]) * f.a + Math.abs(u[1]) * f.b, hl = Math.abs(u[1]) * f.a + Math.abs(u[0]) * f.b;
    if (lat > hl - (f.soft ? 0 : 0.04) || go < -hu + 0.02 || go - hu > (f.soft ? 0.95 : 1.02)) return;
    const gap = Math.max(0, go - hu); if (gap < at) { at = gap; const m = Math.max(0, go), half = f.round ? Math.sqrt(Math.max(0.01, f.a * f.a - lat * lat)) : hu; best = { id: n.id, n, p: [e[0] + u[0] * m, e[1] + u[1] * m, ...e.slice(2)], rim: Math.max(0, half - Math.max(0, -go)) }; }
  });
  return best;
}
joined(p, sp, road) {
  const q = p.map((v) => v.slice()), N = q.length, dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l < 0.01 ? null : [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  let i = 1; while (i < N - 1 && !dir(q[i], q[0])) i++; const u = dir(q[i], q[0]); let A = u && this.dock(q[0], u, sp);
  let j = N - 2; while (j > 0 && !dir(q[j], q[N - 1])) j--; const w = dir(q[j], q[N - 1]); let B = w && this.dock(q[N - 1], w, sp);
  if (A && B && A.id === B.id) { A = null; B = null; }
  if (A) { for (let k = 0; k < i; k++) q[k] = A.p.slice(); } if (B) { for (let k = N - 1; k > j; k--) q[k] = B.p.slice(); }
  // a road's round end stays tucked under a thin object
  if (road) { if (A && A.rim >= 0 && A.rim < 0.24 && A.n.t !== 'span') { const k = 0.25 - A.rim; for (let m = 0; m < i; m++) q[m] = [q[m][0] - u[0] * k, q[m][1] - u[1] * k, ...q[m].slice(2)]; } if (B && B.rim >= 0 && B.rim < 0.24 && B.n.t !== 'span') { const k = 0.25 - B.rim; for (let m = N - 1; m > j; m--) q[m] = [q[m][0] - w[0] * k, q[m][1] - w[1] * k, ...q[m].slice(2)]; } }
  return { p: q, a: A, b: B };
}
shift(p, d) {
  const q = p.filter((v, i) => !i || Math.hypot(v[0] - p[i - 1][0], v[1] - p[i - 1][1]) > 0.012), n = q.map((v, i) => { if (!i) return null; const l = Math.hypot(v[0] - q[i - 1][0], v[1] - q[i - 1][1]); return [(v[1] - q[i - 1][1]) / l, -(v[0] - q[i - 1][0]) / l]; });
  return q.map((v, i) => { const a = n[i] || n[i + 1], b = n[i + 1] || n[i], k = d / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [v[0] + (a[0] + b[0]) * k, v[1] + (a[1] + b[1]) * k, v[2] || 0]; });
}
wire(sp) {
  if (sp.net) return sp.net;
  const segs = (p) => p.slice(1).map((b, i) => [p[i], b]).filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.1);
  const lap = ([a, b], [c, d]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = Math.hypot(d[0] - c[0], d[1] - c[1]), w = [(d[0] - c[0]) / m, (d[1] - c[1]) / m], dot = u[0] * w[0] + u[1] * w[1]; if (Math.abs(dot) < 0.99) return 0; if (Math.abs((c[0] - a[0]) * u[1] - (c[1] - a[1]) * u[0]) > 0.09) return 0; const s = (c[0] - a[0]) * u[0] + (c[1] - a[1]) * u[1], t = (d[0] - a[0]) * u[0] + (d[1] - a[1]) * u[1], o = Math.min(l, Math.max(s, t)) - Math.max(0, Math.min(s, t)); return o > 0.25 ? o * Math.sign(dot) : 0; };
  const seen = {}, key = (c, j, i, k) => { const b = c + (k || '') + '|' + (j.a ? j.a.id : '~' + j.p[0].slice(0, 2).map((v) => Math.round(v * 2)).join()) + '>' + (j.b ? j.b.id : '~' + j.p[j.p.length - 1].slice(0, 2).map((v) => Math.round(v * 2)).join()), m = (seen[b] = (seen[b] || 0) + 1); return b + (m > 1 ? '#' + m : ''); };
  const roads = (sp.roads || []).map((r, i) => { const j = this.joined(r.p, sp, !r.k); return { key: key('r:', j, i, r.k), k: r.k, p: j.p, a: j.a, b: j.b, w: 1 }; });
  const flows = (sp.flows || []).map((w, i) => { const j = this.joined(w.p, sp); return { key: key('f:', j, i, w.k), k: w.k, p: j.p, a: j.a, b: j.b, load: w.load || 1, slow: w.slow, z: j.p.some((q) => q[2]) }; });
  // requests that meet head-on each keep to their own side, on a wider road
  flows.forEach((f, i) => flows.forEach((g, j) => { if (j <= i || f.z || g.z) return; if (segs(f.p).some((s) => segs(g.p).some((t) => lap(s, t) < 0))) f.two = g.two = true; }));
  roads.forEach((r) => { if (!r.k && flows.some((f) => f.two && segs(f.p).some((s) => segs(r.p).some((t) => lap(s, t))))) r.w = 2; });
  roads.forEach((r) => { if (r.w !== 2) return; const cut = (d, i, j) => { if (!d || d.rim < 0 || d.rim > 0.24 || d.n.t === 'span') return; const p = r.p[i], q = r.p[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > 0.4) r.p[i] = [p[0] + ((q[0] - p[0]) / l) * 0.1, p[1] + ((q[1] - p[1]) / l) * 0.1, p[2] || 0]; }; cut(r.a, 0, 1); cut(r.b, r.p.length - 1, r.p.length - 2); });
  flows.forEach((f) => { if (f.two) f.p = this.shift(f.p, 0.155); });
  // a door wherever a road leaves through a wall you can see
  const doors = {}; roads.forEach((r) => { if (r.k) return; segs(r.p).forEach(([a, b]) => sp.nodes.forEach((n) => { const f = this.foot(n); if (!f || !f.wall || f.wall < 13 || n.dead || n.ghost || (n.z || 0) > 6 || n.door === false || Math.min(f.a, f.b) < 0.33) return; const D = (side, off) => { const l = doors[n.id] || (doors[n.id] = []); if (!l.some((q) => q.side === side && Math.abs(q.off - off) < 0.12)) l.push({ side, off, w: r.w, key: r.key }); };
    if (Math.abs(a[1] - b[1]) < 0.02 && Math.abs(a[1] - n.y) < f.b - 0.12 && Math.min(a[0], b[0]) < n.x + f.a - 0.02 && Math.max(a[0], b[0]) > n.x + f.a + 0.12) D('r', a[1] - n.y);
    if (Math.abs(a[0] - b[0]) < 0.02 && Math.abs(a[0] - n.x) < f.a - 0.12 && Math.min(a[1], b[1]) < n.y + f.b - 0.02 && Math.max(a[1], b[1]) > n.y + f.b + 0.12) D('l', a[0] - n.x); })); });
  const kind = {}; sp.nodes.forEach((q) => { kind[q.id] = q.t === 'dark' ? q.g : q.t; }); return (sp.net = { roads, flows, doors, segs, kind });
}
door(n, v, q) {
  const { P, pl, p } = this.K, f = this.foot(n), s = n.s ? v[5] / n.s : 1, w = q.w === 2 ? 0.25 : 0.155, h = Math.min(9.5, (f.wall || 0) * 0.55), [x, y, z] = v;
  if (f.round) { const r = f.a * s, t0 = q.side === 'r' ? Math.asin(this.clamp(q.off / r, -0.9, 0.9)) : Math.PI / 2 - Math.asin(this.clamp(q.off / r, -0.9, 0.9)), e = w / r, A = [-1, -0.5, 0, 0.5, 1].map((k) => t0 + k * e); return p('door', pl(A.map((t) => P(x + r * Math.cos(t), y + r * Math.sin(t), z)).concat(A.reverse().map((t) => P(x + r * Math.cos(t), y + r * Math.sin(t), z + h)))) + 'Z'); }
  const T = q.side === 'r' ? (k, u) => P(x + f.a * s, y + q.off + k * w, z + u) : (k, u) => P(x + q.off + k * w, y + f.b * s, z + u); return p('door' + (f.ink ? ' is-ink' : ''), pl([T(-1, 0), T(1, 0), T(1, h), T(-1, h)]) + 'Z');
}

/* ---------- motion: every object, road and label keeps its identity between steps ---------- */
goals(sp) {
  const g = {}, L = this.wire(sp); g.cam = [170 + (sp.cam ? sp.cam[0] : 0), 104 + (sp.cam ? sp.cam[1] : 0), ...(sp.vb ? sp.vb.split(' ').slice(2).map(Number) : [])];
  sp.nodes.forEach((n) => { g['n:' + n.id] = [n.x, n.y, n.z || 0, this.clamp(n.f || 0, 0, 1), n.n == null ? 1 : n.n, n.s || 1, n.q || 0, 1]; });
  (sp.queues || []).forEach((q) => { g['q:' + q.id] = [q.q]; });
  L.roads.forEach((r) => { g[r.key] = r.p.flatMap((p) => [p[0], p[1], p[2] || 0]).concat(r.w, 1); }); L.flows.forEach((r) => { g[r.key] = r.p.flatMap((p) => [p[0], p[1], p[2] || 0]).concat(1, 1); });
  return g;
}
// the picture is only worked out again when something you can change has changed, not on every frame
same(make) { const o = this.ck, p = this.props; if (o && this.cur && o.st === this.state && Object.keys(p).length === Object.keys(o.pr).length && Object.keys(p).every((k) => p[k] === o.pr[k])) return o.sp; const sp = make(); this.ck = { st: this.state, pr: p, sp }; return sp; }
sync(sp) {
  if (this.now === sp && this.goal) return; const fresh = !this.cur; this.now = sp; this.meta = this.meta || {}; const g = this.goals(sp), L = sp.net;
  sp.nodes.forEach((n) => { this.meta['n:' + n.id] = n; }); (sp.queues || []).forEach((q) => { this.meta['q:' + q.id] = q; }); L.roads.forEach((r) => { this.meta[r.key] = r; });
  if (fresh) { this.cur = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.slice()])); this.vel = {}; }
  const cur = this.cur;
  for (const k in g) {
    if (cur[k] && cur[k].length === g[k].length) continue;
    const v = g[k].slice();
    if (cur[k]) { const m = (cur[k].length - 2) / 3, n = (v.length - 2) / 3, at = (i) => cur[k].slice(i * 3, i * 3 + 3); for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * (m - 1), a = at(Math.floor(t)), b = at(Math.ceil(t)), u = t % 1; [0, 1, 2].forEach((c) => { v[i * 3 + c] = a[c] + (b[c] - a[c]) * u; }); } v[v.length - 1] = cur[k][cur[k].length - 1]; }
    else if (k[0] === 'n') { const m = this.meta[k]; if (m.from) { v[0] = m.from[0]; v[1] = m.from[1]; v[2] = m.from[2] || 0; } else v[2] += m.t === 'tok' ? 26 : 30; v[7] = 0; }
    else if (k[0] === 'q') v[0] = 0; else if (k[0] === 'r') v[v.length - 1] = 0;
    cur[k] = v; this.vel[k] = null;
  }
  for (const k in cur) if (!g[k]) { const v = cur[k].slice(), c = k[0]; if (c === 'f' || c === 'l') { delete cur[k]; continue; } const e = c === 'n' ? 7 : c === 'q' ? 0 : v.length - 1; v[e] = 0; g[k] = v; if (cur[k][e] < 0.02) { delete cur[k]; delete g[k]; } }
  this.goal = g; this.route(L, fresh);
}
far() { for (const k in this.goal) { const c = this.cur[k], g = this.goal[k], w = this.vel[k]; if (c) for (let i = 0; i < g.length; i++) { const px = k[0] === 'l' || k[0] === 'c' || (i === 2 && k[0] !== 'q') || Math.abs(g[i]) > 20; if (Math.abs(c[i] - g[i]) > (px ? 0.25 : 0.004) || (w && Math.abs(w[i]) > (px ? 4 : 0.06))) return true; } } return false; }
// a critically damped spring: starts gently, never overshoots, and carries its speed when you change your mind
ease(dt) { const W = 10.5; for (const k in this.goal) { const g = this.goal[k], c = this.cur[k] || (this.cur[k] = g.slice()), w = this.vel[k] || (this.vel[k] = g.map(() => 0)), e = Math.exp(-W * dt); for (let i = 0; i < g.length; i++) { const x = c[i] - g[i], t = (w[i] + W * x) * dt; w[i] = (w[i] - W * t) * e; c[i] = g[i] + (x + t) * e; } } }
snap() { for (const k in this.goal) this.cur[k] = this.goal[k].slice(); this.vel = {}; for (const k in this.goal) { const g = this.goal[k], c = k[0], e = c === 'n' ? 7 : c === 'q' ? 0 : g.length - 1; if (c !== 'c' && c !== 'l' && g[e] < 0.02 && !(this.now.queues || []).some((q) => 'q:' + q.id === k)) { delete this.cur[k]; delete this.goal[k]; } } }
quiet() { return !!this.props.still || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
componentDidMount() { this.mounted = true; this.fitText(); this.watch(); this.settle(); }
// the type gets bigger in a narrow frame, so the labels are placed again for that size
fitText() { if (!this.now || this.now.placed || this.props.mini || this.tierOf() === (this.tier || 0)) return; this.now.tags2 = null; Object.keys(this.cur).forEach((k) => { if (k[0] === 'l') { delete this.cur[k]; delete this.goal[k]; } }); this.forceUpdate(); }
componentWillUnmount() { this.mounted = false; cancelAnimationFrame(this.raf); this.raf = 0; if (this.io) this.io.disconnect(); if (this.ro) this.ro.disconnect(); }
componentDidUpdate() { this.settle(); }
watch() { if (this.quiet() || typeof IntersectionObserver === 'undefined' || !this.under) return; this.seen = false; this.io = new IntersectionObserver((l) => { this.seen = l[l.length - 1].isIntersecting; this.settle(); }); this.io.observe(this.under.ownerSVGElement); if (typeof ResizeObserver !== 'undefined') { this.ro = new ResizeObserver(() => { if (this.mounted) this.fitText(); }); this.ro.observe(this.under.ownerSVGElement); } }
settle() {
  if (!this.mounted || this.raf) return; const calm = this.quiet();
  if (calm) { if (this.far()) { this.snap(); this.forceUpdate(); } else this.show(); return; }
  if (!this.far() && (this.seen === false || !this.busy())) { this.show(); return; }
  let last = 0; const tick = (t) => {
    this.raf = 0; if (!this.mounted) return; const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016, move = this.far(); last = t;
    if (move) { this.ease(dt); if (!this.far()) this.snap(); this.forceUpdate(); }
    this.drive(dt); this.show(); if (move || (this.seen !== false && this.busy())) this.raf = requestAnimationFrame(tick);
  };
  this.raf = requestAnimationFrame(tick);
}

/* ---------- traffic: each request is followed from where it starts to where it ends, at one speed ---------- */
busy() { const T = this.tr; return !!T && (T.pk.length > 0 || T.fl.size > 0); }
route(L, fresh) {
  const T = this.tr || (this.tr = { t: 0, ev: 0, fl: new Map(), pk: [], out: [], slot: {}, head: {}, a: 1 }), old = T.fl, V = 78, fl = new Map();
  L.flows.forEach((f) => { const o = old.get(f.key), k2 = this.clamp(Math.round(f.load * 2), 1, 9), b = this.bend(f.p, 0.42); if (b.len < 14) return; const n = Object.assign(o || { credit: null, next: null, wait: [] }, { key: f.key, k: f.k, v: f.slow ? 46 : V, P: 4.87 / k2, rate: k2 / 4.87, from: f.a ? f.a.id : '~' + f.p[0].slice(0, 2).map((v) => Math.round(v * 3)).join(), to: f.b ? f.b.id : '~' + f.p[f.p.length - 1].slice(0, 2).map((v) => Math.round(v * 3)).join(), in: f.a ? f.a.rim * 44 : 0, end: f.b ? f.b.rim * 44 : 0, g: f, up: false, fed: 0 }); this.lay(n, b); fl.set(f.key, n); });
  const all = [...fl.values()], mark = new Set(), spread = (f) => { all.forEach((g) => { if (g.from === f.to && !mark.has(g)) { mark.add(g); g.up = true; spread(g); } }); };
  all.filter((f) => !all.some((g) => g !== f && g.to === f.from)).forEach((f) => { mark.add(f); }); [...mark].forEach(spread); all.forEach((f) => { if (!mark.has(f)) { mark.add(f); f.up = false; spread(f); } });
  // requests in and requests out balance at every object: a balancer deals them out in turn, a topic copies them
  const by = {}; all.forEach((f) => { (by[f.from] = by[f.from] || []).push(f); });
  Object.values(by).forEach((l) => { const fed = l.filter((f) => f.up), own = l.filter((f) => !f.up); own.forEach((f, i) => { f.ph = i / own.length; }); if (!fed.length) return; const rin = all.filter((f) => f.to === fed[0].from && f !== fed[0]).reduce((a, f) => a + f.rate, 0) || fed[0].rate, sum = fed.reduce((a, f) => a + f.rate, 0) / rin, at = L.kind[fed[0].from] || '', deal = at === 'split' || at === 'tray' || at === 'users', copy = at === 'fan', fix = deal || (!copy && fed.length > 1 && sum > 0.7 && sum < 1.6) ? 1 / sum : 1;
    fed.forEach((f, i) => { let r = (f.rate / rin) * fix; if (Math.abs(r - 1) < 0.25 && !(deal && fed.length > 1)) r = 1; f.copy = copy; if (r > 1.4) r = Math.min(4, Math.round(r)); f.ratio = r; if (f.credit == null) f.credit = r < 1 ? (fed.length - 1 - i) / fed.length : 0; }); });
  const to = {}; all.filter((f) => !f.up).forEach((f) => { (to[f.to] = to[f.to] || []).push(f); }); Object.values(to).forEach((l) => l.forEach((f, i) => { if ((by[f.from] || []).filter((g) => !g.up).length < 2) f.ph = i / l.length; f.next = f.next == null ? T.t + f.ph * f.P : Math.min(f.next, T.t + f.P); }));
  // which flows share their first or last stretch of road
  const tail = (a, b, rev) => { const p = rev ? a.b.s.slice().reverse() : a.b.s, q = rev ? b.b.s.slice().reverse() : b.b.s; if (Math.hypot(p[0][0] - q[0][0], p[0][1] - q[0][1]) > 0.1) return false; const g = (o, l) => { const i = rev ? o.b.len - l : l, z = this.along(o.b, i); return z; }, m = Math.max(rev ? Math.max(a.end, b.end) : Math.max(a.in, b.in), 0) + 4, u = g(a, m), w = g(b, m); return Math.hypot(u[0] - w[0], u[1] - w[1]) < 0.12; };
  all.forEach((f) => { f.heads = all.filter((g) => g === f || tail(f, g, false)); f.tails = all.filter((g) => g === f || tail(f, g, true)); });
  const keep = all.filter((f) => old.has(f.key)).length; T.fl = fl;
  T.pk.filter((p) => !fl.has(p.f.key)).forEach((p) => { p.bye = 1; T.out.push(p); }); T.pk = T.pk.filter((p) => fl.has(p.f.key)); T.pk.forEach((p) => { p.f = fl.get(p.f.key); });
  if (fresh || keep < all.length / 2) { T.pk = []; if (fresh) T.out = []; all.forEach((f) => { f.wait = []; f.next = T.t + (f.ph || 0) * f.P; }); T.slot = {}; T.head = {}; for (let i = 0; i < 320; i++) this.drive(0.05); T.out = T.out.filter((p) => p.bye > 0.99); if (!fresh) T.a = 0; }
}
lay(f, b) { if (f.b && Math.abs(f.b.len - b.len) > 0.5) { const k = b.len / f.b.len; this.tr.pk.forEach((p) => { if (p.f.key === f.key) p.s *= k; }); } f.b = b; }
drive(dt) {
  const T = this.tr; if (!T) return; T.t += dt; T.a = Math.min(1, T.a + dt * 3);
  T.out.forEach((p) => { p.bye -= dt * 5; p.s += p.f.v * dt; }); T.out = T.out.filter((p) => p.bye > 0);
  T.fl.forEach((f) => { if (!f.up && f.next != null) while (f.next <= T.t) { f.wait.push(++T.ev); f.next += f.P; } });
  T.pk = T.pk.filter((p) => { p.s += p.f.v * dt; if (p.s < p.f.b.len) return true; const e = ++T.ev; T.fl.forEach((g) => { if (g.up && g.from === p.f.to) { g.credit = (g.credit || 0) + (g.ratio || 1); while (g.credit > 0.999) { g.credit -= 1; g.wait.push(g.copy ? e : ++T.ev); } } }); return false; });
  T.fl.forEach((f) => { if (!f.wait.length) return; if (f.wait.length > 4) f.wait.splice(0, f.wait.length - 4); const e = f.wait[0], at = T.t + f.b.len / f.v, GAP = 34 / f.v;
    if (f.heads.some((g) => { const h = T.head[g.key]; return h && h.e !== e && T.t - h.t < GAP; }) || f.heads.some((g) => g === f && T.head[g.key] && T.t - T.head[g.key].t < GAP)) return;
    if (f.tails.some((g) => (T.slot[g.key] || []).some((q) => Math.abs(q - at) < GAP * 0.92))) return;
    f.wait.shift(); T.head[f.key] = { t: T.t, e }; T.slot[f.key] = (T.slot[f.key] || []).filter((q) => q > T.t - 1).concat(at); T.pk.push({ f, s: 0, id: ++T.ev }); });
}
// where a request is right now, how big it looks as it goes through a door, and whether something stands in front of it
spot(p) {
  const f = p.f, b = f.b, q = this.along(b, this.clamp(p.s, 0, b.len)), sm = (v) => { v = this.clamp(v, 0, 1); return v * v * (3 - 2 * v); }, k = Math.min(sm((p.s - f.in + 3) / 13), sm((b.len - f.end + 5 - p.s) / 13)); if (k < 0.02) return null;
  const c = this.K.P(q[0], q[1], q[2]), hid = this.now.nodes.some((n) => { const t = this.foot(n); if (!t || n.t === 'users' || n.t === 'slab') return false; const h = (this.tall(n) + 14) / 44, z = (n.z || 0) / 44, X = n.x - z, Y = n.y - z; return q[0] < n.x + t.a - 0.02 && q[1] < n.y + t.b - 0.02 && q[0] > X - t.a - h - 0.2 && q[1] > Y - t.b - h - 0.2; });
  return { id: p.id, x: c[0], y: c[1], k, o: (p.bye == null ? 1 : Math.max(0, p.bye)) * this.tr.a, c: 'pk' + (f.k ? ' ' + f.k : ''), over: !hid, z: q[0] + q[1] };
}
show() {
  const T = this.tr, U = this.under, O = this.over; if (!T || !U || !O) return;
  const L = T.pk.concat(T.out).map((p) => this.spot(p)).filter(Boolean).sort((a, b) => a.z - b.z), M = U.pool || (U.pool = new Map()), live = new Set();
  [[U, L.filter((q) => !q.over)], [O, L.filter((q) => q.over)]].forEach(([g, l]) => {
    const sig = l.map((q) => q.id).join(); l.forEach((q) => { let e = M.get(q.id); if (!e) { e = (U.free || (U.free = [])).pop() || this.parcel(); M.set(q.id, e); } live.add(q.id); if (g.sig !== sig || e.parentNode !== g) g.appendChild(e); if (e.cl !== q.c) e.setAttribute('class', (e.cl = q.c)); e.setAttribute('transform', 'translate(' + q.x.toFixed(2) + ' ' + q.y.toFixed(2) + ') scale(' + q.k.toFixed(3) + ')'); const o = q.o > 0.99 ? '' : q.o.toFixed(2); if (e.op !== o) { e.op = o; if (o) e.setAttribute('opacity', o); else e.removeAttribute('opacity'); } }); g.sig = sig;
  });
  M.forEach((e, id) => { if (!live.has(id)) { e.remove(); M.delete(id); U.free = U.free || []; U.free.push(e); } });
}
parcel() { const N = 'http://www.w3.org/2000/svg', g = document.createElementNS(N, 'g'); [['p qt', 'M0 -14L8.4 -9L0 -4L-8.4 -9Z'], ['p ql', 'M-8.4 -9L0 -4L0 5L-8.4 0Z'], ['p qr', 'M8.4 -9L0 -4L0 5L8.4 0Z']].forEach(([c, d]) => { const e = document.createElementNS(N, 'path'); e.setAttribute('class', c); e.setAttribute('d', d); g.appendChild(e); }); return g; }
onUnder = (e) => { this.under = e; if (e) { e.pool = new Map(); e.sig = null; e.textContent = ''; } };
onOver = (e) => { this.over = e; if (e) { e.sig = null; e.textContent = ''; } };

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
  if (kind === 'key') { const r = 0.17, c = Array.from({ length: 17 }, (_, i) => [-0.22 + r * Math.cos((i * Math.PI) / 8), r * Math.sin((i * Math.PI) / 8)]); return [L(c, [[-0.05, 0], [0.4, 0], [0.4, 0.17]], [[0.24, 0], [0.24, 0.14]])]; }
  if (kind === 'lock') { const c = Array.from({ length: 9 }, (_, i) => [-0.04 - 0.24 * Math.sin((i * Math.PI) / 8), 0.2 * Math.cos((i * Math.PI) / 8)]); return [L([[-0.04, -0.3], [0.36, -0.3], [0.36, 0.3], [-0.04, 0.3], [-0.04, -0.3]], c)]; }
  if (kind === 'check') return [L([[-0.1, 0.3], [0.26, 0.12], [-0.22, -0.34]])];
  if (kind === 'search') { const c = Array.from({ length: 17 }, (_, i) => [-0.08 + 0.24 * Math.cos((i * Math.PI) / 8), -0.04 + 0.24 * Math.sin((i * Math.PI) / 8)]); return [L(c, [[0.1, 0.13], [0.36, 0.38]])]; }
  if (kind === 'tree') return [L([[-0.36, 0], [0, 0]], [[0, -0.32], [0, 0.32]], [[0, -0.32], [0.36, -0.32]], [[0, 0], [0.36, 0]], [[0, 0.32], [0.36, 0.32]])];
  return [];
}
body(n, v) {
  const { P, f, p, pl, box, solid, cube, cyl, pawn, many } = this.K, [x, y, z, fl, nn, s, q] = v, H = 28, dead = n.dead;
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
  if (n.t === 'block') { const b = box(x, y, z, q, q * (n.ratio || 1), nn); return { p: dead || n.ghost ? dash(b, nn).concat(dead ? cross(nn) : []) : n.ink ? [p('ll', b.l(0, nn)), p('lr', b.r(0, nn)), p('lt', b.t), ...this.glyph(n.g, x, y, z + nn)] : solid(b, nn, fl), h: nn }; }
  if (n.t === 'span') { const b = box(x + q / 2, y, z, q / 2, 0.3, 13); return { p: solid(b, 13, fl), h: 13 }; }
  if (n.t === 'slab') { const h = n.h || 10, b = box(x, y, -h, n.ax, n.ay, h); return { p: [p(n.lit ? 'ol' : 'sl', b.l(0, h)), p(n.lit ? 'or' : 'sr', b.r(0, h)), p(dead ? 'so' : 'su', b.t)], h: 0 }; }
  if (n.t === 'grid') {
    const [gx, gy] = n.grid, g = n.gap || 0.5, a = g * 0.26, ch = n.ch || 8, ax = (gx * g) / 2 + 0.08, ay = (gy * g) / 2 + 0.08, b = box(x, y, z, ax, ay, 7), hot = [], cold = [], tot = n.show == null ? gx * gy : Math.round(nn), hs = Math.round(q);
    for (let i = 0; i < gx * gy; i++) { const c = n.byRow ? [i % gx, Math.floor(i / gx)] : [Math.floor(i / gy), i % gy], at = [x + (c[0] - (gx - 1) / 2) * g, y + (c[1] - (gy - 1) / 2) * g]; if (n.pick ? n.pick.includes(i) : i < hs) hot.push(at); else if (i < tot) cold.push(at); }
    return { p: [p('ml', b.l(0, 7)), p('mr', b.r(0, 7)), p('mt', b.t), ...many(cold, a, ch, z + 7, 0), ...many(hot, a, n.pick ? ch + 5 : ch, z + 7, 1)], h: 7 + ch };
  }
  if (n.t === 'wall') {
    const a = n.a || 0.8, h = n.h || 66, d = 0.34, dh = 42, b = box(x, y, z, 0.09, a, h), T = (yy, zz) => P(x + 0.09, y + yy, z + zz), open = fl > 0.5, C2 = (yy, zz) => P(x - 0.09, y + yy, z + zz);
    const face = pl([T(a, 0), T(a, h), T(-a, h), T(-a, 0)]) + 'Z ' + pl([T(d, 0), T(d, dh), T(-d, dh), T(-d, 0)]) + 'Z', r = [p('ml', b.l(0, h)), p('mr wl', face), p('eg', pl([T(-d, 0), C2(-d, 0), C2(-d, dh), T(-d, dh)])), p('mt', b.t)];
    if (!open) { r.push(p('ll', pl([T(d, 0), T(d, dh), T(-d, dh), T(-d, 0)]) + 'Z')); const m = (yy, zz) => T(yy, 20 + zz); r.push(p('lg', pl([m(0.13, -7), m(0.13, 4), m(-0.13, 4), m(-0.13, -7)]) + 'Z ' + pl([m(0.08, 4), m(0.07, 10), m(-0.07, 10), m(-0.08, 4)]))); }
    if (n.lb) r.push(...[]); return { p: r, h };
  }
  if (n.t === 'bridge') { const L = n.len || 1.5, a = n.a || 0.42, an = fl * 1.15, c = Math.cos(an) * L, s2 = Math.sin(an) * L * 44, Q = (k, yy, u) => P(x + k * c, y + yy, z + k * s2 + (u || 0)); return { p: [p(fl > 0.3 ? 'or' : 'mr', pl([Q(0, a, -5), Q(1, a, -5), Q(1, a), Q(0, a)]) + 'Z'), p('mr', pl([Q(1, a, -5), Q(1, -a, -5), Q(1, -a), Q(1, a)]) + 'Z'), p(fl > 0.3 ? 'ot' : 'mt', pl([Q(0, a), Q(1, a), Q(1, -a), Q(0, -a)]) + 'Z'), p('eg', [0.25, 0.5, 0.75].map((k) => pl([Q(k, a), Q(k, -a)])).join(' '))], h: s2 / 2 }; }
  if (n.t === 'phone' || n.t === 'doc') { const ph = n.t === 'phone', a = (ph ? 0.3 : 0.4) * s, h = (ph ? 56 : 46) * s, b = box(x, y, z, 0.06, a, h), T = (k, t) => P(x + 0.06, y + k * a, z + t * h), r = [...solid(b, h, 0)]; if (ph) r.push(p(fl > 0.5 ? 'sc1' : 'sc0', pl([T(0.78, 0.13), T(-0.78, 0.13), T(-0.78, 0.9), T(0.78, 0.9)]) + 'Z')); else { if (fl > 0.5) r.push(p('ol', pl([T(1, 0), T(-1, 0), T(-1, 1), T(1, 1)]) + 'Z'), p('eg', b.r(0, h))); r.push(p('vent', [0.78, 0.6, 0.42, 0.24].map((t, i) => pl([T(0.7, t), T(i === 3 ? 0 : -0.7, t)])).join(' '))); } return { p: r, h }; }
  return { p: [], h: 0 };
}
/* ---------- labels: each one starts where it was drawn, then steps aside for objects, roads and other labels ---------- */
tierOf() { const e = this.under && this.under.ownerSVGElement, w = e ? e.getBoundingClientRect().width : 0; return !w ? this.tier || 0 : w <= 472 ? 2 : w <= 552 ? 1 : 0; }
shapeOf(n) {
  const q = this.foot(n), X = (x, y, z) => [(x - y) * 38.105, (x + y) * 22 - (z || 0)], z = n.z || 0; if (n.t === 'span') return [X(n.x - 0.1, n.y + 0.35), X(n.x + n.q + 0.1, n.y + 0.35), X(n.x + n.q + 0.1, n.y - 0.35), X(n.x + n.q + 0.1, n.y - 0.35, 13), X(n.x - 0.1, n.y - 0.35, 13), X(n.x - 0.1, n.y + 0.35, 13)];
  if (!q || n.t === 'slab') return null; let { a, b } = q; const h = this.tall(n);
  if (n.t === 'users') { const c = X(n.x, n.y, z), s = n.s || 1, one = (n.n == null ? 1 : n.n) < 1.5, l = (one ? 11 : 46) * s, r = (one ? 11 : 40) * s, u = (one ? 32 : 45) * s, d = (one ? 12 : 15) * s; return [[c[0] - l, c[1] + d], [c[0] + r, c[1] + d], [c[0] + r, c[1] - u], [c[0] - l, c[1] - u]]; }
  if (q.round) { const c = X(n.x, n.y, z), rx = a * 53.9, ry = a * 31.1, o = []; for (let i = 0; i <= 8; i++) { const t = (i * Math.PI) / 8; o.push([c[0] + rx * Math.cos(t), c[1] + ry * Math.sin(t)]); } for (let i = 0; i <= 8; i++) { const t = Math.PI + (i * Math.PI) / 8; o.push([c[0] + rx * Math.cos(t), c[1] - h + ry * Math.sin(t)]); } return o; }
  return [X(n.x - a, n.y + b, z), X(n.x + a, n.y + b, z), X(n.x + a, n.y - b, z), X(n.x + a, n.y - b, z + h), X(n.x - a, n.y - b, z + h), X(n.x - a, n.y + b, z + h)];
}
steps() { if (this.stp) return this.stp; const o = []; [0, 6, -6, 12, -12, 18, -18, 26, -26, 36, -36, 48, -48, 64, -64, 84, -84].forEach((dx) => [0, 5, -5, 10, -10, 16, -16, 24, -24, 34, -34].forEach((dy) => { if (dx || dy) o.push([dx, dy, Math.hypot(dx, dy * 1.2) * 0.1]); })); return (this.stp = o.sort((a, b) => a[2] - b[2])); }
place(sp, L) {
  if (sp.tags2) return sp.tags2; const T = (sp.tags2 = {}), mini = !!this.props.mini || !!sp.placed, tier = (this.tier = this.tierOf()), cw = [9.05, 10.9, 13.9][tier], sw = [7.1, 8.6, 10.6][tier], up = [13, 15, 19][tier], lh = [17, 20, 23][tier];
  const cam = this.goal.cam, vb = (sp.vb || this.vbNow || '0 0 720 384').split(' ').map(Number), win = [vb[0] - cam[0] + 3, vb[1] - cam[1] + 4, vb[0] + vb[2] - cam[0] - 3, vb[1] + vb[3] - cam[1] - 2], X = (x, y, z) => [(x - y) * 38.105, (x + y) * 22 - (z || 0)];
  const pre = { b: [0, 54, 'middle'], bl: [-42, 56, 'middle'], u: [-34, 54, 'middle'], r: [58, -8, 'start'], rt: [62, -46, 'start'], t: [0, -64, 'middle'], tr: [10, -64, 'start'], l: [-58, -4, 'end'] };
  const polys = [], segs = [], rects = [], bb = (q) => [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))];
  if (!mini) {
    sp.nodes.forEach((n) => { const q = this.shapeOf(n); if (q) polys.push({ q, b: bb(q), id: n.id, w: 1 }); const f = this.foot(n), pad = n.pad !== false && !n.ghost && !(n.z > 6) && { users: 1, unit: 1, cyl: 1, box: 1, dark: 1, bucket: 1 }[n.t]; if (pad && f) { const m = n.t === 'users' ? ((n.n == null ? 1 : n.n) < 1.5 ? 0.62 : 0.98) : f.a + 0.17, k = n.t === 'users' ? 0.14 : 0, c = X(n.x, n.y), d = f.round ? null : [X(n.x - m, n.y + m - k), X(n.x - m + k, n.y + m), X(n.x + m - k, n.y + m), X(n.x + m, n.y + m - k), X(n.x + m, n.y - m + k), X(n.x + m - k, n.y - m), X(n.x - m + k, n.y - m), X(n.x - m, n.y - m + k)], o = d || Array.from({ length: 16 }, (_, i) => [c[0] + m * 53.9 * Math.cos((i * Math.PI) / 8), c[1] + m * 31.1 * Math.sin((i * Math.PI) / 8)]); const z = o.map((p) => [p[0], p[1] + 4]); polys.push({ q: d ? z : z, b: bb(z), id: n.id, w: 0.5 }); }
      if (n.t === 'slab') { const h = n.h || 10, c = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => X(n.x + u * n.ax, n.y + v * n.ay)); c.forEach((a, i) => segs.push([a, c[(i + 1) % 4], 2, 0.45])); [[c[0], c[1]], [c[1], c[2]]].forEach(([a, b]) => segs.push([[a[0], a[1] + h], [b[0], b[1] + h], 2, 0.45], [[a[0], a[1] + h / 2], [b[0], b[1] + h / 2], h / 2, 0.45])); } });
    (sp.queues || []).forEach((q) => { const k = Math.min(6, q.q); if (k > 0.5) { const a = X(q.x, q.y), b = X(q.x - (k - 1) * 0.3 * (q.dx == null ? 1 : q.dx), q.y - (k - 1) * 0.3 * (q.dy || 0)); rects.push({ r: [Math.min(a[0], b[0]) - 9, Math.min(a[1], b[1]) - 15, Math.max(a[0], b[0]) + 9, Math.max(a[1], b[1]) + 6], w: 0.8 }); } });
    L.roads.forEach((r) => r.p.slice(1).forEach((b, i) => { const a = r.p[i], u = X(...a), v = X(...b); segs.push([u, v, r.k ? 4 : r.w === 2 ? 13 : 10, r.k ? 0.25 : 0.42]); }));
    (sp.air || []).forEach((r) => r.p.slice(1).forEach((b, i) => segs.push([X(...r.p[i]), X(...b), 3, 0.3])));
    (sp.zones || []).forEach((z) => { const q = X(z.at[0], z.at[1]), w = z.t.length * cw; rects.push({ r: [z.a === 'end' ? q[0] - w : z.a === 'middle' ? q[0] - w / 2 : q[0], q[1] - up, z.a === 'end' ? q[0] : z.a === 'middle' ? q[0] + w / 2 : q[0] + w, q[1] + 5], w: 1.4 }); const c = [[z.b[0], z.b[1]], [z.b[2], z.b[1]], [z.b[2], z.b[3]], [z.b[0], z.b[3]]].map((q2) => X(...q2)); c.forEach((a, i) => segs.push([a, c[(i + 1) % 4], 1.5, 0.3])); });
  }
  const inside = (q, x, y) => { let s = 0; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const a = q[i], b = q[j]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) s = !s; } return !!s; };
  const near = ([a, b, w], x, y) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, t = this.clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l, 0, 1); return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y) < w; };
  // how much of a box of text sits on something else, 0 to 1
  const soft = [], cost = (r, top) => {
    let c = 0; const lim = (top == null ? 9 : top); const P2 = polys.filter((p) => p.b[0] < r[2] && p.b[2] > r[0] && p.b[1] < r[3] && p.b[3] > r[1]), S2 = segs.filter((s) => Math.min(s[0][0], s[1][0]) - s[2] < r[2] && Math.max(s[0][0], s[1][0]) + s[2] > r[0] && Math.min(s[0][1], s[1][1]) - s[2] < r[3] && Math.max(s[0][1], s[1][1]) + s[2] > r[1]);
    if (P2.length || S2.length) { const nx = Math.max(4, Math.round((r[2] - r[0]) / 8)), ny = Math.max(3, Math.round((r[3] - r[1]) / 7)), stop = lim * (nx + 1) * (ny + 1); for (let i = 0; i <= nx && c < stop; i++) for (let j = 0; j <= ny; j++) { const x = r[0] + ((r[2] - r[0]) * i) / nx, y = r[1] + ((r[3] - r[1]) * j) / ny; const hit = P2.reduce((m, p) => (p.w > m && inside(p.q, x, y) ? p.w : m), 0); if (hit) c += hit; else { const s = S2.find((q) => near(q, x, y)); if (s) c += s[3]; } } c /= (nx + 1) * (ny + 1); }
    rects.forEach((q) => { const w = Math.min(r[2], q.r[2]) - Math.max(r[0], q.r[0]), h = Math.min(r[3], q.r[3]) - Math.max(r[1], q.r[1]); if (w > 0 && h > 0) c += q.w * (0.15 + (w * h) / ((r[2] - r[0]) * (r[3] - r[1]))); });
    soft.forEach((q) => { const w = Math.min(r[2], q[2]) - Math.max(r[0], q[0]), h = Math.min(r[3], q[3]) - Math.max(r[1], q[1]); if (w > 0 && h > 0) c += 0.12 + (0.6 * w * h) / ((r[2] - r[0]) * (r[3] - r[1])); });
    const out = Math.max(0, win[0] - r[0]) + Math.max(0, r[2] - win[2]) + Math.max(0, win[1] - r[1]) + Math.max(0, r[3] - win[3]); return c + out * 0.09;
  };
  const fz = [1, 1.14, 1.43][tier], tops = {}; sp.nodes.forEach((n) => { const h = n.t === 'users' ? ((n.n == null ? 1 : n.n) < 1.5 ? 34 : 44) * (n.s || 1) : n.t === 'slab' ? 0 : this.tall(n); tops[n.id] = X(n.x, n.y, (n.z || 0) + h); });
  const lay = (n) => { const step = n.t === 'step', A = Array.isArray(n.lab) ? n.lab : { ...pre, s: step ? [46, 30, 'start'] : [40, 30, 'start'] }[n.lab || { users: 'u', unit: 'bl', cyl: 'rt', dark: 'tr', step: 's' }[n.t] || 'b'], H = n.lh || lh, w = Math.max(n.label.length * cw, (n.sub || '').length * sw), g = X(n.x, n.y, step ? 0 : (n.z || 0) + (n.lz || 0)); return { step, A, H, rect: (dx, dy, a) => { const x = g[0] + dx, l = a === 'start' ? x : a === 'end' ? x - w : x - w / 2; return [l - 6, g[1] + dy - up, l + w + 6, g[1] + dy + (n.sub ? H + 5 : 5)]; } }; };
  if (!mini && (sp.flags || []).length) sp.nodes.forEach((n) => { if (n.label) { const q = lay(n); soft.push(q.rect(q.A[0], q.A[1], q.A[2])); } });
  if (!mini) (sp.flags || []).forEach((q, i) => { const c = q.at ? tops[q.at] : X(q.p[0], q.p[1], q.p[2]); if (!c) return; const w = (q.t.length * 7.7 + 20) * fz, h = 26 * fz, D = { dx: q.dx || 0, up: q.up || 0 }; let best = null; const keep = polys.filter((p) => p.id === q.at); keep.forEach((p) => polys.splice(polys.indexOf(p), 1)); const lim = Math.max(0, w / 2 - 13);
    [0, 8, 16, 26, 38].forEach((u) => [0, -0.35, 0.35, -0.7, 0.7, -1, 1].forEach((k) => { const dx = D.dx + k * lim, y = c[1] - 8 - D.up - u, r = [c[0] + dx - w / 2, y - 8 - h, c[0] + dx + w / 2, y - 8], w0 = u * 0.4 + Math.abs(k) * lim * 0.12; if (best && w0 > best.v) return; const v = cost(r, best ? (best.v - w0) / 100 : null) * 100 + w0; if (Math.abs(dx) <= lim + Math.abs(D.dx) && (!best || v < best.v - 0.01)) best = { v, dx, up: D.up + u, r }; }));
    polys.push(...keep); T['!' + i] = best; rects.push({ r: best.r, w: 1.6 }); if (best.up > 14 && q.at) rects.push({ r: [c[0] - 3, best.r[3], c[0] + 3, c[1]], w: 0.8 }); });
  soft.length = 0; sp.nodes.filter((n) => n.label).sort((a, b) => (Array.isArray(a.lab) ? 0 : 1) - (Array.isArray(b.lab) ? 0 : 1)).forEach((n) => {
    const { step, A, H, rect } = lay(n), O = { dx: A[0], dy: A[1], a: A[2], lh: H, z0: step }; if (mini) { T[n.id] = O; return; }
    let best = { v: cost(rect(A[0], A[1], A[2])) * 100, ...O };
    if (best.v > 0.6) {
      const t = (dx, dy, a, base) => { if (base > best.v - 0.3) return; const v = cost(rect(dx, dy, a), (best.v - 0.3 - base) / 100) * 100 + base; if (v < best.v - 0.3) best = { v, dx, dy, a, lh: H, z0: step }; };
      this.steps().forEach(([dx, dy, d]) => t(A[0] + dx, A[1] + dy, A[2], d));
      if (best.v > 6) { const f = this.foot(n) || { a: 0.4, b: 0.4 }, h = this.tall(n), wx = (f.a + f.b) * 38.1, by = (f.a + f.b) * 22; [[0, by + 18, 'middle'], [-wx * 0.5, by * 0.5 + 24, 'end'], [wx * 0.5, by * 0.5 + 24, 'start'], [wx + 8, -h * 0.4, 'start'], [-wx - 8, -h * 0.4, 'end'], [0, -h - by - (n.sub ? H : 0) - 10, 'middle'], [wx * 0.5, -h - by * 0.5 - (n.sub ? H : 0) - 6, 'start'], [-wx * 0.5, -h - by * 0.5 - (n.sub ? H : 0) - 6, 'end']].forEach(([x, y, a]) => [0, 8, -8, 18, -18].forEach((d) => t(x, y + d, a, 3 + Math.abs(d) * 0.2 + Math.hypot(x - A[0], y - A[1]) * 0.03))); }
    }
    T[n.id] = best; rects.push({ r: rect(best.dx, best.dy, best.a), w: 2 });
  });
  Object.keys(T).forEach((k) => { if (k[0] === '!') return; this.goal['l:' + k] = [T[k].dx, T[k].dy]; const c = this.cur['l:' + k]; if (!c || (this.side && this.side[k] !== T[k].a)) { this.cur['l:' + k] = [T[k].dx, T[k].dy]; this.vel['l:' + k] = null; } (this.side = this.side || {})[k] = T[k].a; });
  return T;
}

paint(sp) {
  const { P, f, pl, p, cube, o } = this.K, cur = this.cur, mini = !!this.props.mini, clamp = this.clamp; o[0] = cur.cam[0]; o[1] = cur.cam[1];
  const ground = [], items = [], labels = [], flags = [], L = this.wire(sp), G = (c, d, a) => ground.push({ c: 'p ' + c, d, o: a == null ? 1 : a });
  const flat = (x, y, a, b, r) => { const q = []; r = Math.min(r, a, b); [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].forEach(([u, v, w]) => { for (let i = 0; i <= 4; i++) { const t = ((w + i * 22.5) * Math.PI) / 180; q.push(P(x + u * (a - r) + r * Math.cos(t), y + v * (b - r) + r * Math.sin(t))); } }); return pl(q) + 'Z'; };
  (sp.zones || []).forEach((z) => { G('zone' + (z.dead ? ' is-off' : ''), flat((z.b[0] + z.b[2]) / 2, (z.b[1] + z.b[3]) / 2, (z.b[2] - z.b[0]) / 2, (z.b[3] - z.b[1]) / 2, 0.3)); const q = P(z.at[0], z.at[1]); labels.push({ x: f(q[0]), y: f(q[1]), y2: 0, a: z.a || 'start', t: z.t, s: '', sc: 'sb' }); });
  (sp.base || []).forEach((b) => G(b.c, typeof b.d === 'function' ? b.d(this.K) : b.d));
  const air = (sp.air || []).map((l) => ({ c: 'p ' + (l.c || 'arc'), d: pl(l.p.map((q) => P(q[0], q[1], q[2] || 0))) }));
  const ns = Object.keys(cur).filter((k) => k[0] === 'n').map((k) => ({ k, n: this.meta[k], v: cur[k], live: sp.nodes.includes(this.meta[k]) }));
  ns.filter(({ n }) => n.t === 'slab').sort((a, b) => a.v[0] + a.v[1] - b.v[0] - b.v[1]).forEach(({ n, v }) => this.body(n, v).p.forEach((q) => G(q.c.slice(2), q.d, v[7])));
  // the ground: pads and roads are one raised track, so nothing has to be lined up by eye
  const pads = [], plate = [], glow = [], lit = [], way = { 1: [], 2: [] }, thin = [], hot = [], flush = [], PADS = { users: 1, unit: 1, cyl: 1, box: 1, dark: 1, bucket: 1 }, M = 0.17;
  ns.forEach(({ n, v }) => { const q = this.foot(n); if (!q) return; const s = (n.s ? v[5] / n.s : 1) * v[7], e = v[7]; if (v[7] < 0.03) return;
    const shape = (m) => { if (n.t === 'users') { const u = (v[4] < 1.5 ? 0.62 : 0.98) * e + m; return this.tile(v[0], v[1], u, u, 0.3 + m); } const a = (n.rs && m > 0.05 ? n.rs * 1.1 : q.a + M) * s + m, b = (n.rs && m > 0.05 ? n.rs * 1.1 : q.b + M) * s + m; return q.round ? this.tile(v[0], v[1], a, b, 9) : this.tile(v[0], v[1], a, b, 0.2 + m); };
    const has = n.pad !== false && !n.ghost && PADS[n.t]; if (has && !q.round && n.t !== 'users' && v[7] > 0.98) flush.push([v[0], v[1], (q.a + M) * s, (q.b + M) * s]); if (has) (n.lit ? lit : []).push(shape(-0.035)); if (has) pads.push(shape(0)); if (n.ring) (has ? plate : glow).push(shape(0.1)); });
  // neighbours whose pads touch stand on one platform, with no notch between them
  flush.forEach((a, i) => flush.forEach((q, j) => { if (j <= i) return; const dx = Math.abs(a[0] - q[0]), dy = Math.abs(a[1] - q[1]); if (dx < 0.03 && dy < a[3] + q[3] + 0.03) pads.push(this.tile(a[0], (a[1] + q[1]) / 2, Math.min(a[2], q[2]), dy / 2, 0)); else if (dy < 0.03 && dx < a[2] + q[2] + 0.03) pads.push(this.tile((a[0] + q[0]) / 2, a[1], dx / 2, Math.min(a[3], q[3]), 0)); }));
  Object.keys(cur).forEach((k) => { if (k[0] !== 'r') return; const v = cur[k], m = this.meta[k], pts = [], t = v[v.length - 1]; for (let i = 0; i < v.length - 2; i += 3) pts.push([v[i], v[i + 1], v[i + 2]]); const b = this.bend(pts, 0.42); if (t < 0.02 || b.len < 2) return; const d = t > 0.985 ? b.d : this.part(b, t); if (!m.k) { const w = v[v.length - 2]; if (w > 1.02 && w < 1.98) (way[w.toFixed(2)] = way[w.toFixed(2)] || []).push(d); else way[w > 1.5 ? 2 : 1].push(d); } else if (m.k.startsWith('hotr')) hot.push({ c: 'tk-on' + m.k.slice(4), d }); else { const flatten = m.k.startsWith('wire') || pts.some((q) => q[2]), n = b.len * t; thin.push({ c: m.k, d, z: flatten ? pl(b.s.filter((q, i) => b.c[i] < n).concat([this.along(b, n)]).map((q) => P(q[0], q[1], q[2]))) : '' }); } });
  const trk = [], T = (z) => 'translate(' + (z / 44).toFixed(4) + ' ' + (z / 44).toFixed(4) + ')', E = 0.034, put2 = (c, d, w, z) => d && trk.push({ c: 'p ' + c, d, w, t: T(z) }), W = (k) => (0.37 + (Number(k) - 1) * 0.2), wk = Object.keys(way).filter((k) => way[k].length);
  thin.forEach((r) => { if (r.z) G('wr ' + r.c, r.z); else put2('dash ' + r.c, r.d, 0.075, 0); });
  put2('tk-g', plate.join(''), 0, 4); put2('tk-h', glow.join(''), 0.085, 0);
  const pd = pads.join(''); [4, 2, 0].forEach((z) => { if (z === 0) [4, 2].forEach((q) => { wk.forEach((k) => put2('tk-s', way[k].join(''), W(k), q)); put2('tk-sp', pd, 0, q); }); wk.forEach((k) => put2('tk-e', way[k].join(''), W(k) + 2 * E, z)); put2('tk-ep', pd, 2 * E, z); });
  wk.forEach((k) => put2('tk-t', way[k].join(''), W(k), 0)); put2('tk-tp', pd, 0, 0); hot.forEach((r) => put2(r.c, r.d, 0.25, 0)); if (way[2].length) put2('tk-m', way[2].join(''), 0.028, 0); put2('tk-l', lit.join(''), 0.05, 0);
  // the traffic follows the same rounded paths, also while they move
  L.flows.forEach((w) => { const n = this.tr && this.tr.fl.get(w.key), v = cur[w.key]; if (!n || !v) return; const pts = []; for (let i = 0; i < v.length - 2; i += 3) pts.push([v[i], v[i + 1], v[i + 2]]); this.lay(n, this.bend(pts, 0.42)); });
  const put = (key, paths, a, x) => items.push(Object.assign({ key, cls: '', tap: undefined, en: undefined, kd: undefined, ti: undefined, rl: undefined, al: undefined, o: a, paths, no: '', noc: '', nt: '' }, x));
  const top = {}, tags = this.place(sp, L);
  ns.forEach(({ k, n, v, live }) => {
    const slab = n.t === 'slab', b = this.body(n, v), c = P(v[0], v[1], v[2] + b.h), lay = n.t === 'unit' || n.t === 'step' || n.t === 'box' || n.t === 'block', full = v[3] > 0.97, num = n.no != null && v[7] > 0.7 && !n.dead;
    if (live && L.doors[n.id] && v[2] - (n.z || 0) < 2) L.doors[n.id].forEach((q) => { const r = cur[q.key]; if (r && r[r.length - 1] > 0.6) b.p.push(this.door(n, v, q)); });
    top[k.slice(2)] = n.t === 'users' && v[4] < 1.5 ? [c[0], c[1] + 10 * v[5]] : c; if (!slab) put(v[0] + v[1] + (n.t === 'tok' ? 0.35 : 0) + v[2] * 0.0005 + (n.up || 0), b.p, v[7] * (n.o == null ? 1 : n.o), { en: n.over, cls: (n.tap ? 'tapme' : '') + (n.old ? ' is-old' : '') + (n.cls ? ' ' + n.cls : ''), tap: n.tap, kd: n.tap && live ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); n.tap(); } } : undefined, ti: n.tap && live ? 0 : undefined, rl: n.tap && live ? 'button' : undefined, al: n.tap && live ? n.al || [n.label, n.no].filter((q) => q != null).join(' ') || undefined : undefined, no: num ? String(n.no) : '', noc: 'no' + (full ? ' is-full' : '') + (String(n.no).length > 2 ? ' is-sm' : ''), nt: lay ? 'matrix(0.866 0.5 -0.866 0.5 ' + f(c[0]) + ' ' + f(c[1]) + ')' : 'translate(' + f(c[0]) + ' ' + f(c[1]) + ')' });
    if (!live || !n.label) return; const q = tags[n.id]; if (!q) return; const w = cur['l:' + n.id] || [q.dx, q.dy], g = P(v[0], v[1], q.z0 ? 0 : v[2] + (n.lz || 0));
    labels.push({ x: f(g[0] + w[0]), y: f(g[1] + w[1]), y2: f(g[1] + w[1] + q.lh), a: q.a, t: n.label, s: n.sub || '', sc: n.hot ? 'sb is-hot' : 'sb', o: clamp(v[7] * 2 - 1, 0, 1).toFixed(2) });
  });
  (sp.queues || []).concat(Object.keys(cur).filter((k) => k[0] === 'q' && !(sp.queues || []).some((q) => 'q:' + q.id === k)).map((k) => this.meta[k])).forEach((q) => { const v = cur['q:' + q.id]; if (!v) return; for (let i = 5; i >= 0; i--) { const a = clamp(v[0] - i, 0, 1), x = q.x - i * 0.3 * (q.dx == null ? 1 : q.dx), y = q.y - i * 0.3 * (q.dy || 0); if (a > 0.02) put(x + y - 0.2, cube(x, y, 0, 0.115, 10), a); } });
  items.sort((a, b) => a.key - b.key);
  (sp.flags || []).forEach((q, i) => { const c = q.at ? top[q.at] : P(q.p[0], q.p[1], q.p[2]); if (!c) return; const t = (tags['!' + i] || { dx: q.dx || 0, up: q.up || 0 }), z = [1, 1.14, 1.43][this.tier || 0], w = (q.t.length * 7.7 + 20) * z, h = 26 * z, x = c[0] + t.dx, y = c[1] - 8 - t.up, px = clamp(c[0], x - w / 2 + 13, x + w / 2 - 13), sx = clamp(c[0] - px, -10, 10); if (t.up > 14 && q.at) flags.push({ t: '', x: 0, y: 0, d: 'M' + f(c[0] - 0.8) + ' ' + f(y - 4) + 'V' + f(c[1] - 3) + 'h1.6V' + f(y - 4) + 'Z' }); flags.push({ t: q.t, x: f(x), y: f(y - 8 - h / 2 + 5 * z), d: 'M' + f(x - w / 2) + ' ' + f(y - 8 - h) + 'h' + f(w) + 'v' + f(h) + 'H' + f(px + 6) + 'l' + f(sx - 6) + ' 7l' + f(-6 - sx) + ' -7H' + f(x - w / 2) + 'Z' }); });
  return { ground, trk, gm: 'matrix(38.105 22 -38.105 22 ' + f(o[0]) + ' ' + f(o[1]) + ')', items, labels: mini ? [] : labels, flags: mini ? [] : flags, air, top, under: this.onUnder, over: this.onOver };
}
}
