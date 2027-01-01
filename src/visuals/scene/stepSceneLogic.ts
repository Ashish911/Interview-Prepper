/* eslint-disable */
// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// so the next design drop diffs cleanly.
import { codeLines } from '../../views/CodeSample'
import { EngineLogic as Engine } from './engineLogic'

/*
 * Any Step, drawn from its data, from docs/Design's StepScene: a request and
 * the parts it touches (nodes), lists (items, layers), a comparison (versus),
 * amounts (bars), time (lane), a cache choosing what to throw out (evict), the
 * event loop (loop), and code to walk through and fill in. Where each part goes,
 * what it looks like and where its name fits are all worked out from the data,
 * never hand-placed.
 */
export abstract class StepSceneLogic<P = any, S = any> extends Engine<P, S> {
state = {};
componentWillUnmount() { this.mounted = false; clearTimeout(this.tm); cancelAnimationFrame(this.raf); this.raf = 0; if (this.io) this.io.disconnect(); if (this.ro) this.ro.disconnect(); }

/* ---------- what a thing looks like, worked out from its name ---------- */
rules() {
  return this.rl || (this.rl = [
    [/load balancer|\balb\b|\bnlb\b|balancer|splitter|distrib/, 'dark split'], [/breaker/, 'bridge'],
    [/api gateway|gateway|router|routing|ingress|proxy|envoy|mesh|sidecar|\brelay\b|debezium|bouncer/, 'dark relay'],
    [/\bdns\b|route 53|resolver|registry|discovery|shard map|directory|consul|eureka|zookeeper|etcd|coordinator|controller/, 'dark tree'],
    [/\bcdn\b|edge|cloudfront|\bpops?\b|region|zones?\b|sydney|ireland|oregon|singapore/, 'dark fan'],
    [/limiter|\bwaf\b|filter|firewall|guard|shedd|bloom/, 'dark filter'],
    [/auth|jwks|\bkms\b|vault|secret|token|\bidp\b|identity|\bkeys?\b|certificate|permission|privilege|password|passkey|\bmfa\b|\bjwt\b|encrypt|cipher|sign(ed|ature|ing)|policy|\bpdp\b|\bpep\b/, 'dark key'],
    [/\blocks?\b|lease|deny|protect|security/, 'dark lock'],
    [/scheduler|cron|timer|clock|\btime|timeout|latency|\bttls?\b|expir|delay|duration|deadline|p9\d|slow/, 'dark clock'],
    [/queue|kafka|\bsqs\b|\bsns\b|kinesis|topic|stream|\bdlq\b|rabbit|partition \d|pub\/?sub|bus\b|eventbridge|outbox|broker|buffer|\bwal\b|binlog|inbox|backlog|messages?\b|events?\b|in order|ordering/, 'tray'],
    [/cache|redis|memcached|caffeine|\bl1\b|\bl2\b|valkey/, 'box'],
    [/database|\bdbs?\b|postgres|mysql|\brds\b|dynamo|cassandra|\bstore|replica|primary|shard|\bs3\b|bucket|warehouse|table|elastic|opensearch|ledger|storage|metadata|segments|history|leader|follower|\bcopy\b|copies|mongo|\brow\b|\bsql\b|inventory db|backup|snapshot|data\b/, 'cyl'],
    [/search|query|queries|index|\bscan|lookup|sampl|trace|find/, 'dark search'],
    [/browser|\bpage\b|dashboard|screen|\btv\b|web app|monitor|metric|alert|grafana|\bui\b/, 'screen'],
    [/phone|mobile|device|\brider|courier|\bapns?\b|\bfcm\b|\bsms\b|push/, 'phone'],
    [/users|clients|viewers|shoppers|customers|attackers|traffic|crowd|stampede|\bteams?\b|people|herd|spike|surge|fans/, 'users 5'],
    [/user|client|viewer|shopper|customer|attacker|sender|author|visitor|person|player|guest|buyer|alice|bob|\bana\b|\bben\b|editor|admin|trader|human|partner|driver/, 'users 1'],
    [/images?|\bfiles?|html|manifest|\bdocs?\b|report|document|invoice|photo|video|\bjs\b|json|chunk|object|schema|contract|field|payload|code|version|header|\burl|log\b|logs\b|record|draft|template|yaml|postmortem/, 'doc'],
    [/test|verify|valid|check|safe|green|approve/, 'dark check'], [/retry|retries|replay|rollback|restore|failover|redirect|forward|reroute/, 'dark relay'],
    [/split|branch|canary|variant|fan.?out|broadcast/, 'dark split'], [/merge|join|aggregate|combine|quorum/, 'dark merge'],
    [/app\b|server|service|svc|instance|pod|node|target|worker|lambda|function|consumer|producer|container|\bvms?\b|monolith|api\b|origin|backend|host|cluster|fleet|compute|machine|cpu/, 'unit']
  ]);
}
look(name, sub, plain) {
  const m = this.lk || (this.lk = {}), key = name + '|' + (sub || '') + plain; if (m[key]) return m[key];
  const a = name.toLowerCase(), b = (sub || '').toLowerCase(), R = this.rules(), tech = [[/cassandra|postgres|mysql|dynamo|\bs3\b|\brds\b|mongo|spanner/, 'cyl'], [/redis|memcached/, 'box'], [/kafka|\bsqs\b|\bsns\b|kinesis/, 'tray']], hit = (plain ? null : tech.find(([r]) => r.test(b))) || R.find(([r]) => r.test(a)) || R.find(([r]) => r.test(b)), [t, g] = (hit ? hit[1] : plain || 'unit').split(' ');
  return (m[key] = t === 'dark' ? { t, g } : t === 'users' ? { t, n: Number(g) } : t === 'cyl' ? { t, n: /primary|database|ledger|warehouse|leader/.test(a) ? 2 : 1, s: 0.9 } : t === 'tray' ? { t, len: 1, cells: 5, q: 3 } : t === 'bridge' ? { t, len: 1.1, f: 0.5 } : t === 'unit' && /cluster|fleet|monolith|\d+ pods|origin/.test(a) ? { t, n: 2 } : { t });
}
/* rough outline of a drawn thing, in screen units from its ground point: half width, up, down */
rim(n) {
  const s = n.s || 1, k = n.n == null ? 1 : n.n, B = (a, h) => [a * 76.2, h + a * 44, a * 44];
  if (n.t === 'users') return k < 1.5 ? [12 * s, 36 * s, 14 * s] : [46 * s, 46 * s, 18 * s];
  if (n.t === 'unit') return B(0.66 * s, 28 * s * k); if (n.t === 'cyl') return [47 * s, k * 32 * s + 27 * s, 27 * s];
  if (n.t === 'box') return B((n.a || 0.55) * s, (n.h || 30) * s); if (n.t === 'dark') return B(0.62 * s, 14);
  if (n.t === 'tray') return [((n.len || 1.3) + 0.42) * 38.1, 40, ((n.len || 1.3) + 0.42) * 22]; if (n.t === 'bridge') return [58, 48, 24];
  if (n.t === 'screen') return [28 * s, 76 * s, 16 * s]; if (n.t === 'phone') return [14 * s, 63 * s, 8 * s]; if (n.t === 'doc') return [18 * s, 55 * s, 11 * s];
  if (n.t === 'block') return B(n.q || 0.6, k); return [40, 40, 24];
}
xy(x, y, z) { return [(x - y) * 38.1051, (x + y) * 22 - (z || 0)]; }
hit(a, b) { const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return w > 0 && h > 0 ? w * h : 0; }
lbox(p, L, name, sub, F) { const w = Math.max(name.length * F[0], (sub || '').length * F[1]), x = p[0] + L[0], y = p[1] + L[1], l = L[2] === 'start' ? x : L[2] === 'end' ? x - w : x - w / 2; return [l - 3, y - F[2], l + w + 3, y + (sub ? 22 : 5)]; }
walk(p, t) { const s = p.map((q) => this.xy(q[0], q[1], q[2])), d = s.slice(1).map((q, i) => Math.hypot(q[0] - s[i][0], q[1] - s[i][1])), T = d.reduce((a, b) => a + b, 0) * t; let c = 0; for (let i = 0; i < d.length; i++) { if (c + d[i] >= T - 0.01) { const k = d[i] ? (T - c) / d[i] : 0; return [0, 1, 2].map((j) => (p[i][j] || 0) + ((p[i + 1][j] || 0) - (p[i][j] || 0)) * k); } c += d[i]; } return p[p.length - 1]; }

/* ---------- a request and the parts it touches ---------- */
plan(v) {
  const nar = this.nar, memo = this.pm || (this.pm = new Map()), mk = nar ? 'n' : 'w', was = memo.get(v); if (was && was[mk]) return was[mk];
  const N = v.nodes, A = v.arrows, n = N.length, ix = Object.fromEntries(N.map((q, i) => [q.id, i])), E = [], rank = Array(n).fill(null), nb = (i) => E.filter((e) => e.includes(i));
  A.forEach((a) => { const i = Math.min(ix[a.from], ix[a.to]), j = Math.max(ix[a.from], ix[a.to]); if (i !== j && !E.some((e) => e[0] === i && e[1] === j)) E.push([i, j]); });
  if (!E.length) N.forEach((_, i) => { rank[i] = i; });
  else {
    const first = N.findIndex((_, i) => nb(i).length); rank[first] = 0;
    for (let go = 0; go < 4; go++) for (let j = 0; j < n; j++) if (rank[j] == null) { const pre = E.filter((e) => e[1] === j && rank[e[0]] != null).map((e) => rank[e[0]]); if (pre.length) rank[j] = Math.min(...pre) + 1; else if (go) { const suc = E.filter((e) => e[0] === j && rank[e[1]] != null).map((e) => rank[e[1]]); if (suc.length) rank[j] = Math.min(...suc) - 1; } }
    for (let j = 0; j < n; j++) if (rank[j] == null) { const stem = (q) => q.name.toLowerCase().replace(/[\d\W_]+|\b[a-z]\b/g, ''), p = j > 0 ? rank[j - 1] : null, q = N.slice(j + 1).findIndex((_, k) => rank[j + 1 + k] != null), nx = q < 0 ? null : rank[j + 1 + q]; rank[j] = p != null && stem(N[j]) === stem(N[j - 1]) ? p : nx != null ? (p === nx ? nx : p == null ? nx : Math.max(nx, p)) : p != null ? p + 1 : 0; }
    const lo = Math.min(...rank); rank.forEach((r, i) => { rank[i] = r - lo; });
  }
  const R = Math.max(...rank) + 1, col = Array.from({ length: R }, () => []); rank.forEach((r, i) => col[r].push(i)); const W = Math.max(...col.map((c) => c.length));
  const dy = W < 2 ? 0 : W === 2 ? 3.1 : W === 3 ? 2.5 : 2.05, room = 11.4 - (W - 1) * dy, dx = R < 2 ? 0 : this.clamp(room / (R - 1), 2.75, 5.2), at = N.map((_, i) => { const c = col[rank[i]]; return [rank[i] * dx, (c.indexOf(i) - (c.length - 1) / 2) * dy]; });
  const sz = n <= 3 ? 1.2 : W > 3 || n > 4 ? 1 : 1.1, body = N.map((q, i) => { const k = this.look(q.name, q.sub); return Object.assign({}, k, { s: (k.s || 1) * sz * (k.t === 'users' && k.n < 2 ? 1.25 : 1), x: at[i][0], y: at[i][1] }); });
  /* roads: go straight if we can, else turn in the gap between two rows of parts */
  const near = (p, skip) => { let c = 0; for (let t = 0; t <= 1.001; t += 0.04) { const q = this.walk(p, t); at.forEach((a, i) => { if (!skip.includes(i) && Math.abs(a[0] - q[0]) < 0.85 && Math.abs(a[1] - q[1]) < 0.85) c++; }); } return c; };
  const road = (i, j) => { const a = at[i], b = at[j], o = [], ty = ((W - 1) / 2) * dy; if (a[1] === b[1] || a[0] === b[0]) o.push([a, b]); else { const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]); for (let m = hi - dx / 2; m > lo; m -= dx) o.push([a, [m, a[1]], [m, b[1]], b]); } if (a[0] === b[0]) o.push([a, [a[0] + 1.5, a[1]], [a[0] + 1.5, b[1]], b], [a, [a[0] - 1.5, a[1]], [a[0] - 1.5, b[1]], b]); [ty + 1.6, -ty - 1.6].forEach((y) => o.push([a, [a[0], y], [b[0], y], b])); return o.map((p, k) => [near(p, [i, j]) * 10 + k, p]).sort((x, y) => x[0] - y[0])[0][1]; };
  const seen = {}, path = A.map((a) => { const i = ix[a.from], j = ix[a.to]; if (i === j) { const b = this.rim(body[i]), h = b[1] + 4 + (N[i].holds ? 34 : 0), [x, y] = at[i], r = 0.55; return Array.from({ length: 13 }, (_, k) => { const t = (k / 12) * Math.PI; return [x + Math.cos(t) * r, y - Math.cos(t) * r, h + Math.sin(t) * 30 - 6]; }); } const lo = Math.min(i, j), hi = Math.max(i, j), k = lo + '-' + hi, p = seen[k] || (seen[k] = road(lo, hi)); return i === lo ? p : p.slice().reverse(); });
  /* number markers: clear of the parts and of each other */
  const rims = body.map((b, i) => { const r = this.rim(b), p = this.xy(b.x, b.y); return [p[0] - r[0], p[1] - r[1] - (N[i].holds ? 30 : 0), p[0] + r[0], p[1] + r[2]]; }), marks = [], chip = N.map((q, i) => { if (!q.holds) return null; const p = this.xy(body[i].x, body[i].y), w = String(q.holds).length * 8.1 + 16, y = p[1] - this.rim(body[i])[1]; return [p[0] - w / 2, y - 36, p[0] + w / 2, y - 2]; }).filter(Boolean);
  const self = A.map((a) => a.from === a.to), others = (k, q) => path.some((p, m) => m !== k && !self[m] && !(new Set([A[m].from, A[m].to, A[k].from, A[k].to]).size === 2) && Array.from({ length: 26 }, (_, u) => this.walk(p, u / 25)).some((w) => { const s = this.xy(...w), z = this.xy(...q); return Math.hypot(s[0] - z[0], s[1] - z[1]) < 12; }));
  A.map((_, k) => k).sort((x, y) => (self[y] ? 1 : 0) - (self[x] ? 1 : 0) || x - y).forEach((k) => { const c = (self[k] ? [0.5] : [0.5, 0.42, 0.58, 0.35, 0.65, 0.28, 0.72, 0.8, 0.2]).map((t, o) => { const q = this.walk(path[k], t), s = this.xy(...q), b = [s[0] - 13, s[1] - 13, s[0] + 13, s[1] + 13]; return [o * 0.6 + rims.reduce((m, r) => m + this.hit(b, r) / 14, 0) + marks.reduce((m, z) => m + this.hit(b, z.b) * 4, 0) + chip.reduce((m, z) => m + this.hit(b, z) / 3, 0) + (!self[k] && others(k, q) ? 22 : 0), { q, b }]; }).sort((x, y) => x[0] - y[0])[0][1]; marks[k] = c; });
  /* names: try a few places round each part and keep the clearest */
  const F = nar ? [13.9, 0, 18] : [9.05, 7.1, 13], dots = path.filter((_, k) => !self[k]).flatMap((p) => Array.from({ length: 21 }, (_, u) => this.xy(...this.walk(p, u / 20)))), all = rims.concat(marks.map((m) => m.b)), ext = [Math.min(...all.map((b) => b[0])), Math.min(...all.map((b) => b[1])), Math.max(...all.map((b) => b[2])), Math.max(...all.map((b) => b[3]))], cx = (ext[0] + ext[2]) / 2, cy = (ext[1] + ext[3]) / 2, win = [cx - 352, cy - 186, cx + 352, cy + 186];
  const skirt = (b) => { const r = this.rim(b), f = this.foot(b), m = b.t === 'users' ? ((b.n == null ? 1 : b.n) < 1.5 ? 0.6 : 0.95) : f && { unit: 1, cyl: 1, box: 1, dark: 1, bucket: 1 }[b.t] ? f.a + 0.17 : 0; return m ? [Math.max(r[0], m * (f.round ? 53.9 : 76.2)), r[1], Math.max(r[2], m * (f.round ? 31.1 : 44) + 5)] : r; }, opts = body.map((b, i) => { const r = skirt(b), two = N[i].sub && !nar, up = r[1] + (N[i].holds ? 32 : 0); return [[-r[0] * 0.35, r[2] + 16, 'middle'], [0, r[2] + 20, 'middle'], [r[0] + 9, two ? -4 : 4, 'start'], [-r[0] - 9, two ? -4 : 4, 'end'], [r[0] * 0.8 + 8, -r[1] * 0.62, 'start'], [-r[0] * 0.8 - 8, -r[1] * 0.62, 'end'], [0, -up - (two ? 25 : 9), 'middle'], [-r[0] * 0.4, r[2] + 12, 'end'], [r[0] * 0.3, r[2] + 14, 'start'], [-20, r[2] + 34, 'middle'], [20, r[2] + 34, 'middle'], [r[0] + 9, 22, 'start'], [-r[0] - 9, 22, 'end']]; });
  const pick = Array(n).fill(null), LB = (i, L) => this.lbox(this.xy(body[i].x, body[i].y), L, N[i].name, nar ? '' : N[i].sub, F);
  for (let go = 0; go < 4; go++) for (let i = 0; i < n; i++) pick[i] = opts[i].map((L, o) => { const b = LB(i, L); let c = o * 5; rims.forEach((r, j) => { c += this.hit(b, r) * (j === i ? 0.35 : 0.9); }); body.forEach((q, j) => { const k = skirt(q), p = this.xy(q.x, q.y), m = (b[1] + b[3]) / 2 - p[1], w = k[0] * (1 - Math.min(1, Math.abs(m) / (k[2] + 9))); if (Math.min(b[2], p[0] + w) > Math.max(b[0], p[0] - w)) c += (Math.min(b[2], p[0] + w) - Math.max(b[0], p[0] - w)) * 1.3; }); chip.forEach((r) => { c += this.hit(b, r) * 1.6; }); marks.forEach((m) => { c += this.hit(b, m.b) * 1.2; }); pick.forEach((q, j) => { if (q && j !== i) c += this.hit(b, LB(j, q)) * 2.2; }); dots.forEach((d) => { if (d[0] > b[0] - 4 && d[0] < b[2] + 4 && d[1] > b[1] - 5 && d[1] < b[3] + 5) c += 9; }); c += (Math.max(0, win[0] - b[0]) + Math.max(0, b[2] - win[2]) + Math.max(0, win[1] - b[1]) + Math.max(0, b[3] - win[3])) * 14; return [c, L]; }).sort((x, y) => x[0] - y[0])[0][1];
  const lab = pick.map((L, i) => LB(i, L)), tot = all.concat(lab), X0 = Math.min(...tot.map((b) => b[0])), X1 = Math.max(...tot.map((b) => b[2])), Y0 = Math.min(...tot.map((b) => b[1])), Y1 = Math.max(...tot.map((b) => b[3])), cam = [360 - (X0 + X1) / 2 - 170, 196 - (Y0 + Y1) / 2 - 104], zk = Math.max(1, (X1 - X0 + 20) / 720, (Y1 - Y0 + 14) / 384), vb = zk > 1 ? [360 - 360 * zk, 194 - 192 * zk, 720 * zk, 384 * zk].map((q) => q.toFixed(0)).join(' ') : '0 0 720 384';
  const out = { vb, chip, ix, body, path, marks, pick, lab, rims, cam, self, off: [cam[0] + 170, cam[1] + 104] }; memo.set(v, Object.assign(memo.get(v) || {}, { [mk]: out })); return out;
}
/* a flag that stays on the picture and off the names */
tag(L, q, t, c, wide) {
  const s = this.xy(...q), x = s[0] + L.off[0], y = s[1] + L.off[1], w = Math.min(700, t.length * (this.nar ? 11.4 : 7.9) + 24), h = this.nar ? 34 : 27, at = (b) => [b[0] + L.off[0], b[1] + L.off[1], b[2] + L.off[0], b[3] + L.off[1]], bs = L.lab.concat(L.chip).map(at), rs = L.rims.map(at); let best = null;
  [20, 32, 46, 62, 80, 100, 122, 144, -42, -58, -76, -96, -118].forEach((u, i) => [0, 0.2, -0.2, 0.36, -0.36, 0.5, -0.5, 0.66, -0.66].map((k) => k * w).forEach((d, k) => { const cx = this.clamp(x + d, w / 2 + 4, 716 - w / 2), b = u < 0 ? [cx - w / 2, y - u, cx + w / 2, y - u + h] : [cx - w / 2, y - u - h, cx + w / 2, y - u], cst = i * 5 + k * 3 + bs.reduce((m, r) => m + this.hit([b[0] - 3, b[1] - 4, b[2] + 3, b[3] + 4], r), 0) * 5 + (() => { const px = this.clamp(x, cx - w / 2 + 12, cx + w / 2 - 12), T = [Math.min(x, px) - 5, u < 0 ? y + 12 : b[3], Math.max(x, px) + 5, u < 0 ? b[1] : y - 12]; return bs.reduce((m, r) => m + this.hit(T, r), 0) * 4; })() + rs.reduce((m, r) => m + this.hit(b, [r[0] + 8, r[1] + 6, r[2] - 8, r[3] - 8]), 0) * 0.045 + Math.max(0, 6 - b[1]) * 30 + Math.max(0, b[3] - 384) * 30; if (!best || cst < best[0]) best = [cst, cx - x, u]; }));
  return { p: q, dx: best[1], up: best[2], w, h, t, c };
}
k_nodes(v, s, c, put) {
  const L = this.plan(v), A = v.arrows, N = v.nodes, hop = s.hop == null ? -1 : s.hop, on = A[hop], off = s.off, cut = (a) => off && (a.from === off || a.to === off), lost = A.map((a, i) => (cut(a) ? i + 1 : 0)).filter(Boolean), nm = (id) => N[L.ix[id]].name, only = {};
  A.forEach((a, i) => { if (!L.self[i]) { const k = [a.from, a.to].sort().join('>'); only[k] = (only[k] == null ? true : only[k]) && !!a.later; } });
  const nodes = N.map((q, i) => { const b = L.body[i], idle = on && q.id !== on.from && q.id !== on.to, dead = off === q.id, live = on && (q.id === on.from || q.id === on.to); return Object.assign({ id: q.id, f: q.tone === 'muted' ? 0 : b.t === 'users' ? 0 : live ? (b.f || 0.75) : b.f || 0.32, label: q.name, sub: dead ? 'switched off' : this.nar ? '' : q.sub || '', hot: dead, lab: L.pick[i], pad: b.t === 'tray' ? false : undefined }, b, dead && !/unit|cyl|box|dark/.test(b.t) ? { t: 'block', q: 0.55, n: 24, ratio: 1 } : null, { dead, ring: q.tone === 'rose' && !off && !on && b.t !== 'tray', rs: b.t === 'users' && b.n < 2 ? 0.62 : undefined, lit: live, cls: idle ? 'dm' : '', tap: () => put({ off: dead ? null : q.id, hop: null }), al: (dead ? 'Switch on ' : 'Switch off ') + q.name }); });
  const roads = [], flows = [], air = [], done = {};
  A.forEach((a, i) => {
    const p = L.path[i], bad = a.tone === 'rose', act = hop === i, k = [a.from, a.to].sort().join('>');
    if (L.self[i]) air.push({ p, c: 'loop' + (act ? ' is-on' : '') + (on && !act ? ' dm' : '') });
    else { if (!done[k]) { done[k] = 1; roads.push({ p, k: only[k] ? 'later' : cut(a) ? 'later' : undefined }); } if (act) roads.push({ p, k: bad ? 'hotr is-bad' : 'hotr' }); }
    if (!cut(a) && (!on || act)) flows.push({ p: L.self[i] ? p : [this.walk(p, 0.12), ...p.slice(1, -1), this.walk(p, 0.88)], load: act ? 1.7 : a.later ? 0.35 : 0.75, k: bad ? (act ? 'is-pale' : 'is-bad') : a.later && !act ? 'is-ghost' : '' });
  });
  const st = on ? on.tone : null;
  return { title: v.title, vb: L.vb, cam: L.cam, nodes, roads, flows, air, marks: A.map((a, i) => ({ q: L.marks[i].q, t: i + 1, c: 'mk' + (hop === i ? ' is-on' : a.tone === 'rose' ? ' is-bad' : '') + ((on && hop !== i) || cut(a) ? ' dm' : ''), pick: () => put({ hop: hop === i ? null : i, off: null }) })), chips: N.filter((q) => q.holds && off !== q.id).map((q) => ({ id: q.id, t: q.holds, c: 'cp' + (q.tone === 'rose' ? ' is-bad' : '') + (on && q.id !== on.from && q.id !== on.to ? ' dm' : '') })),
    tags: on && on.label ? [this.tag(L, L.marks[hop].q, on.label, st === 'rose' ? 'is-bad' : st === 'green' ? 'is-good' : '')] : [],
    reads: on ? [['Message', (hop + 1) + ' of ' + A.length]] : lost.length ? [['Stopped', lost.length + ' of ' + A.length, true]] : [],
    cap: off ? (lost.length ? 'Without ' + nm(off) + ', ' + (lost.length === A.length ? (A.length === 1 ? 'the message has' : 'none of the messages have') : lost.length === 1 ? 'message ' + lost[0] + ' has' : 'messages ' + this.list(lost) + ' have') + ' nowhere to go. Tap it again to switch it back on.' : 'Nothing here talks to ' + nm(off) + ', so every message still gets through.') : v.caption,
    hops: A.map((a, i) => ({ n: i + 1, a: nm(a.from), b: a.from === a.to ? '' : nm(a.to), t: a.label, on: hop === i, cls: 'hp' + (a.tone === 'rose' ? ' is-bad' : '') + (cut(a) ? ' is-cut' : ''), later: !!a.later, pick: () => put({ hop: hop === i ? null : i, off: null }) })),
    ctl: A.length > 1 ? [c.btn(this.play ? 'Stop' : 'Play it through', () => this.run(A.length, put), true)] : [], note: [A.some((a) => a.tone === 'rose') ? 'Black is where it goes wrong.' : '', A.some((a) => a.later) ? 'Dashed happens later.' : '', 'Tap any part to switch it off.'].filter(Boolean).join(' ') };
}
list(a) { return a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
run(n, put, from) {
  clearTimeout(this.tm); if (this.play && from == null) { this.play = false; put({ hop: null }); return; }
  this.play = true; const i = from || 0; if (i >= n) { this.play = false; put({ hop: null, off: null }); return; }
  put({ hop: i, off: null }); this.tm = setTimeout(() => { if (this.mounted && this.play) this.run(n, put, i + 1); }, 1900);
}

/* ---------- lists: the thing on the left, its words on the right ---------- */
seed(t) { let h = 7; for (const q of t) h = (h * 31 + q.charCodeAt(0)) >>> 0; return h; }
mix(a, t) { const o = a.slice(); let h = this.seed(t); for (let i = o.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; }
view(bs, pad) { const p = pad == null ? 10 : pad, x0 = Math.min(...bs.map((b) => b[0])) - p, y0 = Math.min(...bs.map((b) => b[1])) - p, x1 = Math.max(...bs.map((b) => b[2])) + p, y1 = Math.max(...bs.map((b) => b[3])) + p; return [x0, y0, x1 - x0, y1 - y0].map((n) => n.toFixed(0)).join(' '); }
quiz(s, put, ids, ok, first) {
  const got = s.got || {}, bad = s.bad || {}, left = first.filter((i) => !got[i]), now = left[0];
  return { got, bad, now, done: !left.length, n: Object.keys(got).length, clean: Object.keys(got).filter((i) => !bad[i]).length, say: (x) => put(ok(now, x) ? { got: { ...got, [now]: 1 }, said: null } : { bad: { ...bad, [now]: 1 }, said: x }) };
}
k_items(v, s, c, put) {
  const I = v.items, n = I.length, kinds = [...new Set(I.map((q) => q.mark).filter(Boolean))], full = I.every((q) => q.mark), group = full && kinds.length > 1 && kinds.length <= 3 && kinds.length < n, sort = full && kinds.length > 1 && kinds.length <= 5 && n > 2, tell = I.some((q) => q.detail || q.mark), test = !!s.test, Q = this.quiz(s, put, I.map((q) => q.id), (id, x) => I.find((q) => q.id === id).mark === x, this.mix(I.map((q) => q.id), v.title)), sorting = test && sort, open = (q) => !test || !!Q.got[q.id];
  const two = n > 3, base = I.map((q, i) => (group ? null : two ? [(i % 2) * 2.15, Math.floor(i / 2) * 2.15] : [i * 2.05 - (i === 1 && n === 3 ? 0 : 0), 0])), zone = [];
  if (group) { let x = 0; kinds.forEach((k) => { const g = I.map((q, i) => i).filter((i) => I[i].mark === k), h = g.length; g.forEach((i, j) => { base[i] = [x, (j - (h - 1) / 2) * 1.75]; }); zone.push({ k, x, h, y1: ((h - 1) / 2) * 1.75 + 0.95 }); x += 2.75; }); }
  const wait = group ? [(kinds.length - 1) * 1.37 + 1.3, Math.max(...zone.map((z) => z.y1)) + 2] : null;
  const parts = [], nodes = [], chips = [], bs = [];
  I.forEach((q, i) => {
    const k = Object.assign({}, this.look(q.name, q.detail, 'block')), cur = sorting && Q.now === q.id, sel = cur || (!sorting && s.on === q.id), here = !group || !sorting || Q.got[q.id] || cur, [x, y] = group && sorting && !Q.got[q.id] ? wait : base[i], up = sel ? 20 : 0, dim = q.dim || (!sel && !test && s.on), pick = () => put(sorting ? {} : test ? { got: { ...Q.got, [q.id]: 1 }, on: q.id } : { on: s.on === q.id ? null : q.id });
    if (!here) return; const sz = { block: 1, users: k.n < 2 ? 1.05 : 0.72, unit: 0.72, cyl: 0.76, dark: 0.82, box: 0.8, screen: 0.72, phone: 0.8, doc: 0.92, tray: 1, bridge: 1 }[k.t] || 0.8; if (k.t === 'tray') Object.assign(k, { len: 0.62, cells: 4, q: 3 }); if (k.t === 'bridge') k.len = 0.8;
    const top = Object.assign({ id: q.id, x: x - (k.t === 'bridge' ? 0.4 : 0), y, z: 13 + up, pad: false, up: 0.02, from: [x, y, 70] }, k, k.t === 'block' ? { q: 0.36, n: 24, f: sel ? 1 : 0 } : { s: (k.s || 1) * sz, f: sel ? 1 : k.f || 0.3 }, { cls: dim ? 'dm' : '', tap: pick, al: q.name });
    nodes.push({ t: 'block', id: 'p:' + q.id, x, y, q: 0.74, n: 12, z: up, f: sel ? 1 : 0, pad: false, no: null, cls: dim ? 'dm' : '', tap: pick, up: -0.02, from: [x, y, 40] }, top);
    chips.push({ id: 'p:' + q.id, t: String(q.holds && String(q.holds).length < 3 ? q.holds : i + 1), c: 'nb' + (sel ? ' is-on' : '') + (dim ? ' dm' : ''), face: true });
  });
  I.forEach((q, i) => { const p = this.xy(...base[i]); bs.push([p[0] - 58, p[1] - 88, p[0] + 58, p[1] + 36]); }); if (group) { zone.forEach((z) => { const p = this.xy(z.x + 0.62, z.y1 + 0.74); bs.push([p[0] - z.k.length * 13.4 - 4, p[1] - 16, p[0], p[1] + 8]); }); if (sorting) { const p = this.xy(...wait); bs.push([p[0] - 58, p[1] - 90, p[0] + 58, p[1] + 36]); } }
  const say = I.find((q) => q.id === Q.now), one = I.find((q) => q.id === s.on);
  return { title: v.title, split: true, vb: this.view(bs), cam: [-170, -104], nodes, roads: [], flows: [], chips, zones: group ? zone.map((z) => ({ b: [z.x - 1.02, -z.y1, z.x + 1.02, z.y1], at: [z.x + 0.62, z.y1 + 0.74], a: 'end', t: z.k })) : [], reads: test ? [[sort ? 'Right first time' : 'Recalled', (sort ? Q.clean : Q.n) + ' of ' + n]] : [],
    rows: I.map((q, i) => { const o = open(q), hide = !tell && !o; return { n: q.holds && String(q.holds).length < 3 ? String(q.holds) : i + 1, t: hide ? 'What is number ' + (i + 1) + '?' : q.name, s: o ? q.detail || '' : tell ? (sorting ? '' : 'Tap to check') : '', m: o ? q.mark || '' : '', mc: 'vd' + (q.markTone === 'rose' ? ' is-bad' : q.markTone === 'green' ? ' is-good' : ''), cls: 'rw-b' + (q.dim ? ' is-dim' : '') + (sorting && Q.now === q.id ? ' is-now' : ''), on: sorting ? Q.now === q.id : s.on === q.id, pick: () => { if (!sorting) put(test ? { got: { ...Q.got, [q.id]: 1 }, on: q.id } : { on: s.on === q.id ? null : q.id }); } }; }),
    cap: sorting && !Q.done ? (s.said ? 'Not “' + s.said + '”. Have another go: ' + say.name + '?' : say.name + ': where does it belong?') : test && !sort && Q.n < n ? 'Say it out loud first, then tap to check yourself.' : v.caption,
    ctl: [...(sorting && !Q.done ? [{ seg: true, t: '', al: 'Your answer', items: this.mix(kinds, v.title + 'k').map((k) => ({ t: k, on: false, pick: () => Q.say(k) })) }] : []), c.btn(test ? 'Show everything' : sort ? 'Sort them yourself' : 'Test yourself', () => put({ test: !test, got: {}, bad: {}, said: null, on: null }), !test)], note: '' };
}
k_layers(v, s, c, put) {
  const Y = v.layers, n = Y.length, test = !!s.test, got = s.got || {}, any = Y.some((q) => q.note), foc = Y.find((q) => q.focus), on = s.on || (test ? null : foc && foc.id), h = n > 5 ? 17 : 22, gap = n > 5 ? 6 : 8;
  const nodes = Y.map((q, i) => { const sel = on === q.id, a = 0.42 + (q.size == null ? 1 : q.size) * 0.98; return { t: 'block', id: q.id, x: sel ? 0.62 : 0, y: sel ? -0.62 : 0, z: i * (h + gap), q: a, n: h, f: sel ? 1 : 0, pad: false, up: i * 3, ghost: q.dim && !sel, cls: on && !sel && s.on ? 'dm' : '', tap: () => put({ on: s.on === q.id ? null : q.id, got: { ...got, [q.id]: 1 } }), al: q.name, from: [0, 0, i * (h + gap) + 60] }; });
  const tot = (n - 1) * (h + gap) + h;
  return { title: v.title, split: true, vb: this.view([[-112, -tot - 62, 160, 66]], 8), cam: [-170, -104], nodes, roads: [], flows: [], chips: Y.map((q, i) => ({ id: q.id, t: String(n - i), c: 'nb' + (on === q.id ? ' is-on' : ''), face: true })), reads: test ? [['Recalled', Object.keys(got).length + ' of ' + n]] : [],
    rows: Y.map((q, i) => ({ q, i })).reverse().map(({ q, i }) => { const o = !test || got[q.id]; return { n: n - i, t: any || o ? q.name : 'What sits here?', s: o ? q.note || '' : 'Tap to check', m: '', mc: '', cls: 'rw-b' + (q.dim ? ' is-dim' : ''), on: on === q.id, pick: () => put({ on: s.on === q.id ? null : q.id, got: { ...got, [q.id]: 1 } }) }; }),
    cap: test && Object.keys(got).length < n ? 'From memory: what does each layer do? Tap to check yourself.' : v.caption, ctl: [c.btn(test ? 'Show everything' : 'Test yourself', () => put({ test: !test, got: {}, on: null }), !test)], note: '' };
}
k_versus(v, s, c, put) {
  const R = v.rows, n = R.length, S = v.sides, wins = R.filter((r) => r.win != null), sort = wins.length > 1, test = !!s.test, Q = this.quiz(s, put, R.map((r) => r.id), (id, x) => R.find((r) => r.id === id).win === x, this.mix(wins.map((r) => r.id), v.title)), sorting = test && sort, on = sorting ? Q.now : s.on, D = 1.22, H = n > 4 ? 22 : 26, nodes = [], bs = [];
  [0, 1].forEach((k) => { const x = k ? D : -D, y = -x; R.forEach((r, i) => { const lv = n - 1 - i, known = !sorting || Q.got[r.id] || r.win == null, w = known && r.win === k, l = known && r.win === 1 - k, sel = on === r.id, over = on && lv > n - 1 - R.findIndex((q) => q.id === on); nodes.push({ t: 'block', id: k + r.id, x, y, z: lv * (H + 2) + (over ? 16 : sel ? 8 : 0), q: w ? 0.92 : l ? 0.5 : 0.7, n: H, f: w ? 1 : 0, pad: false, up: lv * 3 + k * 0.1, cls: on && !sel ? 'dm' : '', tap: () => put(sorting ? {} : { on: s.on === r.id ? null : r.id, got: { ...(s.got || {}), [r.id]: 1 } }), al: r.label + ': ' + S[k].name, from: [x, y, lv * (H + 2) + 60] }); }); const p = this.xy(x, y); bs.push([p[0] - 78, p[1] - n * (H + 2) - 96, p[0] + 78, p[1] + 92]); });
  const row = R.find((r) => r.id === Q.now);
  nodes.push(...[0, 1].map((k) => { const [a, b] = this.wrap(S[k].name, 11); return { t: 'none', id: 'nm' + k, x: k ? D : -D, y: k ? -D : D, pad: false, label: a, sub: b, lab: [0, 66, 'middle'], lh: 24 }; }));
  return { title: v.title, split: true, wide: true, vb: this.view(bs, 6), cam: [-170, -104], nodes, roads: [], flows: [], chips: [0, 1].filter((k) => S[k].holds).map((k) => ({ id: k + R[0].id, t: S[k].holds, c: 'cp' })), reads: sorting ? [['Right first time', Q.clean + ' of ' + wins.length]] : [],
    table: { a: S[0].name, b: S[1].name, rows: R.map((r) => { const o = !sorting || Q.got[r.id] || r.win == null, hid = test && !sort && !(s.got || {})[r.id]; return { t: r.label, a: hid ? 'Tap to check' : r.values[0], b: hid ? '' : r.values[1], ca: 'vc' + (o && r.win === 0 ? ' is-win' : ''), cb: 'vc' + (o && r.win === 1 ? ' is-win' : ''), on: on === r.id, cls: 'vr' + (sorting && Q.now === r.id ? ' is-now' : ''), pick: () => { if (!sorting) put({ on: s.on === r.id ? null : r.id, got: { ...(s.got || {}), [r.id]: 1 } }); } }; }) },
    cap: sorting && !Q.done ? (s.said != null ? 'Not ' + S[s.said].name + ' this time. Look at the two answers again.' : row.label + ': which side comes out ahead?') : v.caption,
    ctl: [...(sorting && !Q.done ? [{ seg: true, t: '', al: 'Your answer', items: [0, 1].map((k) => ({ t: S[k].name, on: false, pick: () => Q.say(k) })) }] : []), c.btn(test ? 'Show everything' : sort ? 'Pick the winners yourself' : 'Test yourself', () => put({ test: !test, got: {}, bad: {}, said: null, on: null }), !test)], note: wins.length && !test ? 'Blue is the side that wins that row.' : '' };
}
wrap(t, w) { const o = ['']; t.split(' ').flatMap((q) => (q.length > 13 && /[a-z][A-Z]/.test(q) ? (([a, ...r]) => [a, r.join('')])(q.split(/(?=[A-Z])/)).filter(Boolean) : [q])).forEach((q) => { const l = o[o.length - 1]; if (l && (l + ' ' + q).length > w && o.length < 2) o.push(q); else o[o.length - 1] = l ? l + ' ' + q : q; }); if (o.length < 2) o.push(''); return o; }

/* ---------- amounts ---------- */
unitOf(l) { const u = (l.match(/(ns|µs|μs|us|ms|KB|MB|GB|TB|PB|k\/s|M\/s|\/s|QPS|rps|min|days?|s|h|%|×|x)(?![A-Za-z])/g) || []).pop() || ''; return /^(ns|µs|μs|us|ms|s|min|h|days?)$/.test(u) ? 'time' : /B$/.test(u) ? 'bytes' : /\/s|QPS|rps/.test(u) ? 'rate' : u; }
k_bars(v, s, c, put) {
  const B = v.bars, n = B.length, lg = v.scale === 'log', vs = B.map((b) => b.value), hi = Math.max(...vs), pos = vs.filter((x) => x > 0), lo = Math.min(...pos), H = 176, ht = (x) => (x <= 0 ? 3 : lg ? 26 + ((Math.log10(x) - Math.log10(lo)) / Math.max(0.3, Math.log10(hi) - Math.log10(lo))) * (H - 26) : Math.max(4, (x / hi) * H)), gap = Math.min(3.9, 14.6 / n), q = Math.min(0.78, gap * 0.27), X = (i) => ((i - (n - 1) / 2) * gap) / 2, same = new Set(B.map((b) => this.unitOf(b.label))).size === 1, on = B.findIndex((b) => b.id === s.on), hot = Math.max(B.findIndex((b) => b.tone === 'rose'), -1), hot2 = hot >= 0 ? hot : B.findIndex((b) => b.tone === 'orange');
  const ratio = (a, b) => { const r = a / b; return r >= 100 ? this.num(r) + '×' : r >= 10 ? Math.round(r) + '×' : r >= 1 ? r.toFixed(1).replace(/\.0$/, '') + '×' : r >= 0.1 ? Math.round(r * 100) + '%' : r >= 0.001 ? (r * 100).toFixed(1).replace(/\.0$/, '') + '%' : '1/' + this.num(1 / r); }, ok = same && on >= 0 && B[on].value > 0;
  const W = Math.max(9, Math.floor((gap * 38.1) / (this.nar ? 14 : 9.2)));
  return { title: v.title, cam: [190, 154], nodes: B.map((b, i) => { const [l1, l2] = this.wrap(b.name, W); return { t: 'block', id: b.id, x: X(i), y: -X(i), q, n: ht(b.value), f: on === i || (on < 0 && hot2 === i) ? 1 : 0, pad: false, label: l1, sub: l2, lab: [0, q * 44 + 22, 'middle'], tap: () => put({ on: s.on === b.id ? null : b.id }), al: b.name + ', ' + b.label, cls: '' }; }),
    base: [{ c: 'gnd', d: (K) => { const a = K.P(X(0), -X(0)), z = K.P(X(n - 1), -X(n - 1)); return 'M' + K.f(a[0] - 60) + ' ' + K.f(a[1]) + 'H' + K.f(z[0] + 60); } }], roads: [], flows: [],
    air: on >= 0 ? [{ c: 'ceil', p: [[X(0) - gap * 0.45, -X(0) + gap * 0.45, ht(B[on].value)], [X(n - 1) + gap * 0.45, -X(n - 1) - gap * 0.45, ht(B[on].value)]] }] : [],
    chips: B.map((b, i) => ({ id: b.id, t: ok && on !== i ? ratio(b.value, B[on].value) : b.label, c: 'cp' + (on === i ? ' is-on' : '') })), reads: on >= 0 ? [[B[on].name, B[on].label, true]] : [],
    hopsB: B.map((b, i) => ({ t: b.name, on: on === i, pick: () => put({ on: s.on === b.id ? null : b.id }) })),
    cap: v.caption, ctl: [{ seg: true, t: same ? 'Compare with' : 'Look at', al: 'Pick a bar', items: B.map((b) => ({ t: b.name, on: s.on === b.id, pick: () => put({ on: s.on === b.id ? null : b.id }) })) }], note: lg ? 'Log scale, so the small bars can still be read.' : '' };
}

/* ---------- time ---------- */
k_lane(v, s, c, put) {
  const E = v.events, G = v.ranges || [], T = 13.2, nar = this.nar, t = s.t == null ? 100 : s.t, now = t / 100, X = (a) => a * T, last = E.filter((e) => e.at <= now + 0.001).pop(), F = nar ? [13.9, 0, 18] : [9.05, 7.1, 13], inR = G.filter((g) => now >= g.from && now < g.to), put2 = (o) => put(o), done = [];
  const off = [90, 52], memo = this.lm || (this.lm = new Map()), mk = v.title + (nar ? 'n' : ''); let P = memo.get(mk);
  if (!P) {
    const posts = E.map((e) => this.xy(X(e.at), 0)), trk = Array.from({ length: 41 }, (_, i) => this.xy(X(i / 40), 0)), items = E.map((e, i) => ({ p: posts[i], n: e.label, s: nar ? '' : e.detail, o: [[22, -38, 'start'], [22, -22, 'start'], [-22, 32, 'end'], [-22, 46, 'end'], [26, -56, 'start'], [-30, 60, 'end'], [14, -72, 'start'], [-38, 24, 'end']] })).concat(G.map((g) => ({ p: this.xy(X((g.from + g.to) / 2), 0), n: g.label, s: '', o: [[-34, 40, 'end'], [34, -30, 'start'], [-30, 58, 'end'], [36, -48, 'start'], [-50, 24, 'end'], [-20, 78, 'end']] })));
    const pk = items.map(() => null); for (let go = 0; go < 4; go++) items.forEach((q, i) => { pk[i] = q.o.map((L, k) => { const b = this.lbox(q.p, L, q.n, q.s, F); let w = k * 6; posts.forEach((z) => { w += this.hit(b, [z[0] - 17, z[1] - 40, z[0] + 17, z[1] + 10]) * 1.2; }); items.forEach((z, j) => { if (j !== i && pk[j]) w += this.hit(b, this.lbox(z.p, pk[j], z.n, z.s, F)) * 3; }); trk.forEach((z) => { w += this.hit(b, [z[0] - 13, z[1] - 9, z[0] + 13, z[1] + 9]) * 0.35; }); w += (Math.max(0, 6 - b[0] - off[0]) + Math.max(0, b[2] + off[0] - 714) + Math.max(0, 5 - b[1] - off[1]) + Math.max(0, b[3] + off[1] - 380)) * 16; return [w, L]; }).sort((a, b) => a[0] - b[0])[0][1]; });
    memo.set(mk, (P = pk));
  }
  const at = (a) => ({ x: X(a), y: 0 });
  return { title: v.title, cam: [off[0] - 170, off[1] - 104], base: [{ c: 'trk', d: (K) => K.box(T / 2, 0, -8, T / 2 + 0.35, 0.3, 8).t }, { c: 'trs', d: (K) => K.box(T / 2, 0, -8, T / 2 + 0.35, 0.3, 8).l(0, 8) }, { c: 'trs2', d: (K) => K.box(T / 2, 0, -8, T / 2 + 0.35, 0.3, 8).r(0, 8) }, ...G.map((g) => ({ c: 'rng' + (inR.includes(g) ? ' is-on' : ''), d: (K) => K.box(X((g.from + g.to) / 2), 0, 0, Math.max(0.15, (X(g.to) - X(g.from)) / 2), 0.3, 0.1).t }))],
    nodes: [...E.map((e, i) => ({ t: 'block', id: e.id, ...at(e.at), q: 0.2, n: 28, f: e.at <= now + 0.001 ? 1 : 0, pad: false, label: e.label, sub: nar ? '' : e.detail || '', lab: P[i], cls: e.tone === 'rose' ? 'is-ink' : '', tap: () => put({ t: Math.round(e.at * 100) }), al: e.label })), ...G.map((g, i) => ({ t: 'none', id: 'r' + g.id, ...at((g.from + g.to) / 2), pad: false, label: g.label, sub: '', lab: P[E.length + i], it: true })), ...(t < 100 ? [{ t: 'tok', id: 'cursor', x: X(now), y: 0, z: 34, s: 1.25, up: 1, pad: false }] : [])], roads: [], flows: [],
    reads: t < 100 ? [['Now', last ? last.label : v.ends ? v.ends[0] : 'Before it starts', true]] : [], cap: t < 100 && inR.length ? 'Inside “' + this.list(inR.map((g) => g.label)) + '”.' + (last && last.detail ? ' ' + last.label + ': ' + last.detail + '.' : '') : t < 100 && last && last.detail ? last.label + ': ' + last.detail + '.' : v.caption,
    ctl: [{ range: true, t: v.ends ? v.ends[0] : 'Start', lo: 0, hi: 100, st: 1, v: t, pct: t + '%', out: v.ends ? v.ends[1] : 'End', set: (e) => put({ t: Number(e.target.value) }) }, c.btn('Next moment', () => { const n = E.find((e) => Math.round(e.at * 100) > (t >= 100 ? -1 : t)); put({ t: n ? Math.round(n.at * 100) : 100 }); }, true)], note: E.some((e) => e.tone === 'rose') ? 'Drag through time. Black is where it goes wrong.' : 'Drag through time.' };
}

/* ---------- a cache deciding what to throw out ---------- */
k_evict(v, s, c, put) {
  const S = v.slots, n = S.length, inn = v.incoming, X = (i) => 2.7 + i * 1.75, mid = X(0) + ((n - 1) * 1.75) / 2, go = !!s.go, E = v.ends, id = (q) => 'k' + q.key, side = [X(0) - 2.15, X(n - 1) + 2.15];
  let row = S, wait = null, gone = null, cap = v.caption, act = null, why = '', say = '';
  if (v.leaving) { const out = v.leaving, full = S.every(Boolean), fresh = full && S.find((q) => q.tone === 'orange'); why = out.reason; act = go ? 'Go back' : 'Let it happen'; if (go) gone = out; else if (fresh && S.filter((q) => q.tone === 'orange').length === 1) { row = [...S.filter((q) => q !== fresh), out]; wait = fresh; cap = 'The cache is full and ' + fresh.key + ' needs a place. Which one goes?'; } else if (full) { row = [...S.slice(1), out]; wait = S[0]; cap = out.key + ' has been useful for a long time. Watch what happens to it.'; } else { row = S.map((q) => q || out); cap = 'Watch ' + out.key + '. Nobody needs its place.'; } }
  else if (inn && E) { act = go ? 'Go back' : 'Let ' + inn.key + ' in'; why = 'thrown out'; if (go) { gone = S[n - 1]; row = /least|victim/.test(E[1]) ? [...S.slice(0, -1), inn] : [inn, ...S.slice(0, -1)]; } else wait = inn; }
  else if (inn) { const k = s.pk; say = 'You choose: tap the one to throw out.'; if (k != null) { gone = S[k]; row = S.map((q, i) => (i === k ? inn : q)); why = 'thrown out'; cap = 'You threw out ' + gone.key + '. A cache needs a rule for that choice, and the rule is its eviction policy.'; act = 'Go back'; } else wait = inn; }
  else if (E && s.ord) { row = s.ord.map((k) => S.find((q) => q.key === k)); cap = 'You read ' + row[0].key + ', so it moves to the front. ' + row[n - 1].key + ' is now next to go.'; act = 'Start again'; }
  if (!v.leaving && !inn && E) say = 'Tap an entry to read it.';
  const tap = (q, i) => (inn && !E ? () => put({ pk: s.pk == null ? i : null }) : !v.leaving && !inn && E ? () => put({ ord: [q.key, ...row.filter((z) => z !== q).map((z) => z.key)] }) : undefined), F = (q) => q === wait || q.tone === 'orange' || (q === inn) || (s.ord ? q === row[0] : q.tone === 'green');
  const box = (q, x, z, o) => Object.assign({ t: 'box', id: id(q), x, y: 0, z, a: 0.52, h: 34, up: 7, pad: false, f: F(q) ? 1 : 0, no: q.key, label: s.ord ? (q === row[0] ? 'just read' : '') : q.meta || '', lab: [0, 66, 'middle'], cls: q.tone === 'muted' ? 'dm' : '', al: 'Entry ' + q.key }, o);
  const cam = [360 - this.xy(mid, 0)[0] - 170, 196 - this.xy(mid, 0)[1] - 104];
  return { title: v.policy, cam, nodes: [{ t: 'tray', id: 'shelf', x: mid, y: 0, len: (n * 1.75) / 2, cells: n, marks: true, pad: false, q: 0 }, ...row.map((q, i) => q && box(q, X(i), 9, { tap: tap(q, i) })).filter(Boolean), ...(wait ? [box(wait, side[0], 22, { label: 'coming in', lab: [-16, 62, 'middle'] })] : []), ...(gone ? [box(gone, side[1], 0, { f: 0 })] : []), ...(E ? [0, 1].map((k) => ({ t: 'none', id: 'e' + k, x: X(k * (n - 1)), y: 0, pad: false, label: E[k], sub: k && !gone ? 'goes first' : '', lab: [k ? 50 : 34, k ? (gone ? -62 : -42) : -66, 'start'] })) : [])],
    roads: [{ p: [[X(0) - 2.9, 0], [X(n - 1) + 2.9, 0]] }], flows: [], tags: gone ? [{ at: id(gone), p: null, dx: 30, up: 8, w: why.length * 7.9 + 24, h: 27, t: why, c: 'is-bad' }] : [], chips: [], reads: [], cap,
    ctl: act ? [c.btn(act, () => put(s.ord ? { ord: null } : inn && !E ? { pk: null } : { go: !go }), !go && !s.ord && s.pk == null)] : [], note: say };
}

/* ---------- the event loop: one thread, two queues, one console ---------- */
k_loop(v, s, c, put) {
  const F = v.frames, n = F.length, i = this.clamp(s.at == null ? v.at || 0 : s.at, 0, n - 1), q = F[i], N = (t, id, x, y, o) => Object.assign({ t, id, x, y }, o), S = q.stack, nar = this.nar, H = 25, micro = q.phase === 'microtasks', draw = q.phase === 'render', go = (k) => (e) => { put({ at: k }); };
  const W = q.webApis || [], M = q.microtasks || [], T = q.tasks || [], idle = !S.length, sx = 3.15, sy = 1.44, hx = 2.06, hy = -3.97, lx = 4.56, ly = -1.34, tx = 5.6, mx = 7.55, short = (t) => (nar && t.length > 12 ? t.slice(0, 11) + '…' : t);
  const nodes = [N('slab', 'pad', sx, sy, { ax: 1.2, ay: 1.2, label: 'Call stack', sub: idle ? 'empty' : '', lab: [-20, 74, 'middle'] }), ...S.map((t, k) => N('block', 'k' + k + t, sx, sy, { z: k * (H + 3), q: 0.92, n: H, f: k === S.length - 1 ? 1 : 0, pad: false, up: k * 3 + 1, label: short(t), lab: [-82, 2, 'end'], lz: 0.001 + (k + 1) * 2, from: [sx, sy, 130] })),
    N('dark', 'el', lx, ly, { g: 'relay', s: 1.05, lit: idle, label: 'Event loop', lab: [-22, 58, 'middle'] }),
    N('dark', 'host', hx, hy, { g: 'clock', s: 1.1, lit: W.length > 0, label: 'Browser or Node', sub: nar ? '' : W.length ? 'timing this for you' : 'nothing pending', lab: [58, -16, 'start'] }),
    N('tray', 'tq', tx, hy, { len: 1.35, cells: 4, q: T.length, pad: false, label: 'Tasks', sub: nar ? '' : 'one per lap', lab: [68, 8, 'start'] }), N('tray', 'mq', mx, ly, { len: 1.35, cells: 4, q: M.length, pad: false, label: 'Microtasks', sub: nar ? '' : 'drained first', lab: [68, 8, 'start'] }),
    N('screen', 'pg', -2.1, 0.55, { s: 0.85, f: draw ? 1 : 0, label: 'Page', sub: nar ? '' : draw ? 'drawing now' : 'waits its turn', lab: [2, 36, 'middle'] })];
  const fl = [], from = q.from;
  if (from === 'host') fl.push({ p: [[sx, 0.3], [sx, hy], [2.8, hy]], load: 1.6 }); if (from === 'tq') fl.push({ p: [[tx, -3.4], [tx, ly], [lx, ly], [lx, sy], [4.2, sy]], load: 1.3 }); if (from === 'mq') fl.push({ p: [[6, ly], [lx, ly], [lx, sy], [4.2, sy]], load: 1.3 }); if (from === 'due') fl.push({ p: [[2.8, hy], [3.9, hy]], load: 3 }); if (from === 'pm') fl.push({ p: [[4.3, sy], [mx, sy], [mx, -0.8]], load: 1.3 });
  const chip = (id, L) => (L.length ? [{ id, t: L.length > 2 ? L.length + ' waiting' : L.join(', '), c: 'cp' + ((id === 'mq' && micro) || from === id ? ' is-on' : '') }] : []);
  const src = { lang: 'javascript', src: v.program.join('\n') };
  return { title: v.title || 'One thread, two queues', vb: this.props.mini ? '140 6 520 312' : nar ? '14 -20 690 334' : '0 4 720 312', cam: [0, 0], nodes: this.props.mini ? nodes.filter((z) => z.id !== 'pg') : nodes, roads: [{ p: [[sx, sy], [sx, hy], [hx, hy]] }, { p: [[hx, hy], [tx, hy], [tx, ly], [lx, ly]] }, { p: [[mx, ly], [lx, ly], [lx, sy], [sx, sy]] }, { p: [[lx, sy], [mx, sy], [mx, ly]] }], flows: fl,
    chips: [...chip('host', W), ...chip('tq', T), ...chip('mq', M)], reads: [['Right now', draw ? 'The page draws' : idle ? 'Stack is empty' : micro ? 'A microtask' : S[0] === 'script' ? 'The script' : 'A task']],
    code: this.code(src, { on: q.line ? [q.line] : [], pick: v.program.map((_, l) => { const k = F.findIndex((z) => z.line === l + 1); return k < 0 ? undefined : go(k); }) }), res: q.console.length ? q.console.map((t, k) => ({ t, c: k === q.console.length - 1 && q.console.length > ((F[i - 1] || { console: [] }).console.length) ? 'ro is-new' : 'ro' })) : [{ t: 'Nothing yet', c: 'ro is-no' }],
    cap: q.caption, ctl: [{ range: true, t: 'Moment', lo: 0, hi: n - 1, st: 1, v: i, pct: ((i / Math.max(1, n - 1)) * 100).toFixed(1) + '%', out: i + 1 + ' of ' + n, set: (e) => put({ at: Number(e.target.value) }) }, c.btn(i < n - 1 ? 'Next moment' : 'From the start', () => put({ at: i < n - 1 ? i + 1 : 0 }), true)], note: '' };
}

/* ---------- code ---------- */
code(v, o) {
  o = o || {}; const P = (t, c, x) => Object.assign({ t, c, s: true, b: false, pick: undefined, al: undefined }, x), runs = codeLines(v.src, v.lang);
  return v.src.replace(/\n+$/, '').split('\n').map((s, i) => {
    let p = (runs[i] || [{ t: ' ', c: '' }]).map((q) => P(q.t, q.c));
    if (o.hide && o.hide[i]) p = p.map((q) => (q.c === 'cc' ? P(q.t.match(/^\s*/)[0] + '?', 'cq', { s: false, b: true, pick: (e) => { e.stopPropagation(); o.hide[i](e); }, al: 'Show the answer for line ' + (i + 1) }) : q));
    if (o.gaps) o.gaps.filter((g) => g[0] === i).sort((x, y) => y[1] - x[1]).forEach((g) => { let at = 0; const out = [], A = g[1], Z = g[1] + g[2].length; p.forEach((q) => { const b0 = at, b1 = at + q.t.length; at = b1; if (b1 <= A || b0 >= Z || q.b) { out.push(q); return; } if (b0 < A) out.push(P(q.t.slice(0, A - b0), q.c)); if (b0 <= A) out.push(P(g.got ? g[2] : '\u00a0'.repeat(Math.max(3, g[2].length)), 'gp' + (g.got ? ' is-in' : g.on ? ' is-now' : ''), { s: false, b: true, pick: g.pick, al: g.got ? g[2] : 'Gap ' + g.n })); if (b1 > Z) out.push(P(q.t.slice(Z - b0), q.c)); }); p = out; });
    const on = o.on ? o.on.includes(i + 1) : this.state.ln === i; return { n: i + 1, p, on, cls: 'cl' + (on ? ' is-on' : '') + (o.pick && !o.pick[i] ? ' is-still' : ''), pick: o.pick ? o.pick[i] : () => this.setState({ ln: this.state.ln === i ? null : i }) };
  });
}
/* keep the lines being talked about in view */
seek(e) { const st = e && e.currentTarget && e.currentTarget.closest && e.currentTarget.closest('.st'); if (st) setTimeout(() => { const b = st.querySelector('.cx'), l = b && b.querySelectorAll('.cl.is-on'); if (l && l.length) { const q = b.getBoundingClientRect(), a = l[0].getBoundingClientRect(), z = l[l.length - 1].getBoundingClientRect(); if (a.top < q.top + 6 || z.bottom > q.bottom - 6) b.scrollTop += a.top - q.top - Math.max(12, (b.clientHeight - (z.bottom - a.top)) / 2); } }, 60); }
LANG = { java: 'Java', sql: 'SQL', yaml: 'YAML', yml: 'YAML', js: 'JavaScript', javascript: 'JavaScript', jsx: 'React', tsx: 'React and TypeScript', ts: 'TypeScript', typescript: 'TypeScript', http: 'HTTP', json: 'JSON', bash: 'Shell', sh: 'Shell', shell: 'Shell', redis: 'Redis', text: 'Notes', graphql: 'GraphQL', proto: 'Protobuf', protobuf: 'Protobuf', lua: 'Lua', python: 'Python', dockerfile: 'Dockerfile', hcl: 'Terraform', properties: 'Properties' };
/* code you play: walk through it, then fill the gaps from memory */
player(v, sid) {
  const s = this.s, put = this.put, W = v.w, G = v.g || [], fill = s.mode === 'fill', n = W.length, at = this.clamp(s.at || 0, 0, n - 1), go = (k) => (e) => { put({ at: k }); this.seek(e); }, none = { stops: false, bank: false, btn: false, wide: false }, tot = v.src.split('\n').length;
  const md = G.length ? [['walk', 'Walk through it'], ['fill', 'Fill the gaps']].map(([k, t]) => ({ t, on: fill === (k === 'fill'), pick: () => put(k === 'fill' ? { mode: 'fill', got: [], miss: {}, cur: null, said: null } : { mode: 'walk' }) })) : [];
  if (!fill) {
    const hide = {}, pick = Array(tot).fill(null), outs = W.some((w) => w[2].length), res = [];
    W.forEach((w, j) => w[0].forEach((l) => { if (pick[l - 1] == null || Math.abs(j - at) < Math.abs(pick[l - 1] - at)) pick[l - 1] = j; }));
    W.forEach((w, j) => { if (w[2].length && j > at) w[0].forEach((l) => { if (!W.some((q, x) => x <= at && q[2].length && q[0].includes(l))) hide[l - 1] = go(j); }); if (j <= at) w[2].forEach((t) => res.push({ t, c: j === at ? 'ro is-new' : 'ro' })); });
    return { modes: md, lines: this.code(v, { on: W[at][0], hide, pick: pick.map((j) => (j == null ? undefined : go(j))) }), resOn: outs, res: res.length ? res : [{ t: 'Nothing yet', c: 'ro is-no' }], caption: W[at][1], play: [{ ...none, stops: true, items: W.map((w, j) => ({ t: j + 1, on: j === at, c: 'ws' + (j < at ? ' is-past' : ''), al: 'Stop ' + (j + 1) + ' of ' + n, pick: go(j) })) }, { ...none, btn: true, t: 'Back', off: at === 0, cls: 'bt', tap: go(at - 1) }, at < n - 1 ? { ...none, btn: true, t: 'Next', off: false, cls: 'bt is-main', tap: go(at + 1) } : G.length ? { ...none, btn: true, t: 'Now fill the gaps', off: false, cls: 'bt is-main', tap: md[1].pick } : { ...none, btn: true, t: 'From the top', off: false, cls: 'bt', tap: go(0) }] };
  }
  const got = s.got || [], miss = s.miss || {}, left = G.map((_, i) => i).filter((i) => !got.includes(i)), cur = left.includes(s.cur) ? s.cur : left[0], done = !left.length, clean = G.filter((_, i) => !miss[i]).length, order = this.mix(G.map((_, i) => i), sid + 'g');
  const gaps = G.map((g, i) => Object.assign([g[0], g[1], g[2]], { n: i + 1, got: got.includes(i), on: i === cur, pick: (e) => { e.stopPropagation(); if (!got.includes(i)) put({ cur: i, said: null }); } }));
  return { modes: md, lines: this.code(v, { gaps, on: done || cur == null ? [] : [G[cur][0] + 1], pick: Array(tot).fill(undefined) }), resOn: false, res: [], caption: done ? (clean === G.length ? 'All of them, first time. Now say out loud what each line does.' : 'All in place, ' + clean + ' of ' + G.length + ' first time. Try it once more.') : s.said ? '“' + s.said + '” doesn’t go there. Think about what line ' + (G[cur][0] + 1) + ' has to do.' : 'What belongs in the blue gap? Pick a piece below.',
    play: [done ? { ...none, btn: true, t: 'Do it again', off: false, cls: 'bt', tap: md[1].pick } : { ...none, bank: true, items: order.map((i) => ({ t: G[i][2], off: got.includes(i), pick: (e) => { put(G[i][2] === G[cur][2] ? { got: got.concat(cur), said: null, cur: null } : { miss: { ...miss, [cur]: 1 }, said: G[i][2] }); this.seek(e); } })) }] };
}

renderVals() {
  const v = this.props.v && this.props.v.k ? this.props.v : this.demo, k = v.k, sid = String(this.props.sid || 's'), mini = !!this.props.mini, isCode = k === 'code';
  this.nar = !mini && typeof window !== 'undefined' && window.innerWidth < 760;
  if (this.sid !== sid) { clearTimeout(this.tm); this.play = false; if (this.kind !== k) { this.cur = isCode ? {} : null; this.goal = {}; this.tr = this.now = this.ck = null; } this.sid = sid; this.kind = k; }
  this.s = this.state[sid] || {}; this.put = (o) => this.setState((q) => ({ [sid]: Object.assign({}, q[sid], o) }));
  const base = { theme: this.props.theme ?? 'light', accent: this.props.accent ?? 'blue', full: !mini, mini, isCode, isScene: !isCode };
  if (isCode) return Object.assign(base, this.none, { cxOn: true, cxc: 'cx' + (v.w && v.src.split('\n').length < 12 && Math.max(...v.src.split('\n').map((q) => q.length)) < 64 ? ' is-big' : ''), isCd: v.w ? 'is-cd' : '', title: this.LANG[(v.lang || '').toLowerCase()] || v.lang || 'Code', lines: v.w ? [] : this.code(v), caption: 'Tap a line to mark it while you talk it through.', copyOn: true, copy: () => { try { navigator.clipboard.writeText(v.src).then(() => this.setState({ cp: sid }), () => {}); } catch (e) {} }, copyT: this.state.cp === sid ? 'Copied' : 'Copy', reads: [], note: '' }, v.w ? this.player(v, sid) : {});
  const sp = this.same(() => Object.assign(this['k_' + k](v, this.s, this.ctl(), this.put), { placed: true })); this.sync(sp);
  const r = this.paint(sp), { P, f } = this.K, top = r.top, cur = this.cur, lift = sp.split ? 1.45 : this.nar ? 1.45 : 1;
  const chips = mini ? [] : (sp.chips || []).map((q) => { const w = cur['n:' + q.id], m = this.meta['n:' + q.id]; if (!w || !top[q.id]) return null; const len = q.t.length * 8.1 * lift + 14; if (q.face) { const a = P(w[0], w[1] + m.q, w[2] + m.n / 2); return { x: f(a[0]), y: f(a[1] + 0.5), d: 'M' + f(a[0] - 11 * lift) + ' ' + f(a[1] - 10.5 * lift) + 'h' + f(22 * lift) + 'v' + f(21 * lift) + 'h' + f(-22 * lift) + 'Z', t: q.t, c: q.c }; } const c = P(w[0], w[1], w[2]), y = c[1] - this.rim({ ...m, q: w[6], n: w[4], s: w[5] })[1] - 6 - 12 * lift; return { x: f(c[0]), y: f(y + 0.5), d: 'M' + f(c[0] - len / 2) + ' ' + f(y - 11.5 * lift) + 'h' + f(len) + 'v' + f(23 * lift) + 'h' + f(-len / 2 + 5) + 'l-5 5l-5 -5h' + f(-len / 2 + 5) + 'Z', t: q.t, c: q.c }; }).filter(Boolean);
  const marks = mini ? [] : (sp.marks || []).map((q) => { const c = P(q.q[0], q.q[1], q.q[2]); return { x: f(c[0]), y: f(c[1] + 0.5), d: 'M' + f(c[0] - 11 * lift) + ' ' + f(c[1] - 11 * lift) + 'h' + f(22 * lift) + 'v' + f(22 * lift) + 'h' + f(-22 * lift) + 'Z', t: String(q.t), c: q.c, tap: q.pick }; });
  const tags = mini ? [] : (sp.tags || []).map((q) => { const c = q.at ? top[q.at] : P(q.p[0], q.p[1], q.p[2]); if (!c) return null; const cx = c[0] + q.dx, below = q.up < 0, y = below ? c[1] - q.up : c[1] - q.up - q.h, px = this.clamp(c[0], cx - q.w / 2 + 12, cx + q.w / 2 - 12), L = cx - q.w / 2, R = cx + q.w / 2; return { t: q.t, c: 'tg ' + q.c, x: f(cx), y: f(y + q.h / 2 + 0.5), d: below ? 'M' + f(L) + ' ' + f(y) + 'H' + f(px - 6) + 'L' + f(c[0]) + ' ' + f(c[1] + 13) + 'L' + f(px + 6) + ' ' + f(y) + 'H' + f(R) + 'v' + q.h + 'H' + f(L) + 'Z' : 'M' + f(L) + ' ' + f(y) + 'H' + f(R) + 'v' + q.h + 'H' + f(px + 6) + 'L' + f(c[0]) + ' ' + f(c[1] - (q.at ? 4 : 13)) + 'L' + f(px - 6) + ' ' + f(y + q.h) + 'H' + f(L) + 'Z' }; }).filter(Boolean);
  let vb = sp.vb || '0 0 720 384'; if (mini && k === 'nodes') { const L = this.plan(v); vb = this.view(L.rims.map((b) => [b[0] + L.off[0], b[1] + L.off[1], b[2] + L.off[0], b[3] + L.off[1]]), 12); }
  return Object.assign(base, this.none, r, {
    title: sp.title || '', reads: sp.reads.map(([a, b, hot]) => ({ k: a, v: b, cls: hot ? 'is-hot' : '' })), caption: sp.cap, desc: (sp.title || '') + '. ' + v.caption, vb, chips, marks, tags, note: sp.note || '',
    cls: 'st-scene' + (sp.split ? ' is-split' : '') + (sp.wide ? ' is-wide' : ''), rowsOn: !!sp.rows, rows: (sp.rows || []).map((w) => Object.assign({}, w, { mc: w.m ? w.mc : 'is-none', sc: w.s ? '' : 'is-none' })), cc: 'st-ctl' + ((sp.hops || []).length || sp.ctl.some(Boolean) ? '' : ' is-none'), nc: 'st-note' + (sp.note ? '' : ' is-none'), cxOn: !!sp.code, cxc: 'cx is-mini', lines: sp.code || [], resOn: !!sp.res, res: sp.res || [], resT: 'Console', isCd: sp.code ? 'is-lp' : '', tabOn: !!sp.table, ta: sp.table ? sp.table.a : '', tb: sp.table ? sp.table.b : '', trs: sp.table ? sp.table.rows : [], hopsOn: !!sp.hops, hops: sp.hops || [],
    ctls: sp.ctl.filter(Boolean).map((c) => Object.assign({ range: false, sw: false, step: false, seg: false, btn: false }, c))
  });
}
none = { cxOn: false, cxc: 'cx', isCd: '', resOn: false, res: [], resT: 'Result', modes: [], play: [], copyOn: false, cc: 'st-ctl is-none', nc: 'st-note is-none', lines: [], rowsOn: false, rows: [], tabOn: false, trs: [], ta: '', tb: '', hopsOn: false, hops: [], ctls: [], ground: [], trk: [], gm: "", under: undefined, over: undefined, items: [], labels: [], air: [], chips: [], marks: [], tags: [], cls: '', vb: '0 0 10 10', desc: '', copy: undefined, copyT: 'Copy' };
demo = {};
}
