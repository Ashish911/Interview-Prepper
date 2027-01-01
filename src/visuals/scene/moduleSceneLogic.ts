/* eslint-disable */
// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// so the next design drop diffs cleanly.
import { EngineLogic as Engine } from './engineLogic'

/*
 * One playable simulation for each System Design Module, from docs/Design's
 * ModuleScene (m_lb() to m_iv(), and m_scale() for the Scaling card): its
 * starting settings, the settings each Topic opens it in (`tp`), and how to draw
 * them. Numbers are illustrative.
 */
export abstract class ModuleSceneLogic<P = any, S = any> extends Engine<P, S> {
state = {};

renderVals() {
  const all = this.topics(), id = this.props.m || 'lb', def = all[id] || all.lb, mo = Math.round(Number(this.props.moment) || 0), set = this.props.set, key = id + '-' + (set ? 's' + (this.props.tag || '') : mo), pre = (def.tp || [])[mo - 1] || {};
  this.s = Object.assign({}, def.s, set || (mo ? pre : def.s0 || {}), this.state[key]); this.put = (o) => this.setState((q) => ({ [key]: Object.assign({}, q[key], o) }));
  if (this.was !== id) { this.cur = null; this.was = id; }
  const sp = this.same(() => def.f(this.s, this.ctl(), this.put)); this.sync(sp);
  const ins = sp.inset || { vb: '0 0 10 10', cls: 'st-inset is-none', paths: [], texts: [], label: 'No chart' }, mini = !!this.props.mini;
  return Object.assign(this.paint(sp), {
    theme: this.props.theme ?? 'light', accent: this.props.accent ?? 'blue', title: sp.title, reads: sp.reads.map(([a, b, hot]) => ({ k: a, v: b, cls: hot ? 'is-hot' : '' })), caption: sp.cap, desc: sp.title + '. ' + sp.cap,
    full: !mini, mini, ins, ctls: sp.ctl.filter(Boolean).map((c) => Object.assign({ range: false, sw: false, step: false, seg: false, btn: false }, c)), note: sp.note || 'Numbers are illustrative.'
  });
}

words(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
nd(t, id, x, y, o) { return Object.assign({ t, id, x, y }, o); }

/* ---------- 02 Load Balancing ---------- */
m_lb() {
  return { s: { how: 'turns', l7: false, slow: false, dead: false, hc: true },
    tp: [{ dead: true }, { l7: true }, { slow: true }, { dead: true, hc: false }],
    f: (s, c) => {
      const N = this.nd.bind(this), ys = s.l7 ? [-3.5, -1.98, -0.46, 1.9, 3.42] : this.rows(5, 1.55), D = 3.1, cap = [1, 1, s.slow ? 0.5 : 1, 1, 1], use = [0, 1, 2, 3, 4].filter((i) => !(s.dead && s.hc && i === 1)), pools = s.l7 ? [[use.filter((i) => i < 3), 0.56], [use.filter((i) => i > 2), 0.44]] : [[use, 1]], h = [0.25, 0.15, 0.2, 0.23, 0.17], load = [0, 0, 0, 0, 0];
      pools.forEach(([p, part]) => { const w = p.map((i) => (s.how === 'turns' ? 1 : s.how === 'busy' ? (s.dead && i === 1 ? 1 : cap[i]) : h[i])), sum = w.reduce((a, b) => a + b, 0); p.forEach((i, k) => { load[i] = (D * part * w[k]) / sum; }); });
      const ut = load.map((l, i) => l / cap[i]), lost = s.dead && !s.hc ? load[1] / D : 0, over = ut.reduce((a, u, i) => a + (s.dead && i === 1 ? 0 : Math.max(0, load[i] - cap[i])), 0) / D, bad = lost + over, top = Math.max(...ut.filter((_, i) => !(s.dead && i === 1)));
      const srv = ys.map((y, i) => { const d = s.dead && i === 1, hot = !d && ut[i] > 1; return N('unit', 's' + i, 7, y, { n: 1, s: 1.1, f: d ? 0 : ut[i], dead: d, no: d ? null : Math.round(ut[i] * 100) + '%', hot, ring: hot, label: d ? 'Down' : i === 2 && s.slow ? 'Slow server' : s.l7 && i === 2 ? '/api' : s.l7 && i === 4 ? '/images' : '', sub: d && !s.hc ? 'still sent requests' : i === 2 && s.slow ? 'half the speed' : s.l7 && (i === 2 || i === 4) && !d ? (i === 2 ? 'three servers' : 'two servers') : '', lab: [56, 2, 'start'] }); });
      return { title: 'The front door', cam: [6, 8],
        
        nodes: [N('users', 'u', 0.2, 0, { n: 6, label: 'Users' }), N('dark', 'lb', 3.1, 0, { g: s.l7 ? 'filter' : 'split', s: 1.15, label: 'Load balancer', sub: s.l7 ? 'reads the path' : 'sees IP and port only', lab: [-4, -60, 'start'] }), ...srv],
        roads: [{ p: [[0.2, 0], [3.1, 0]] }, { p: [[3.1, 0], [5.2, 0]] }, { p: [[5.2, ys[0]], [5.2, ys[4]]] }, ...ys.map((y) => ({ p: [[5.2, y], [7, y]] }))],
        flows: [{ p: [[1.2, 0], [2.4, 0]], load: 4 }, ...ys.map((y, i) => (load[i] ? { p: [[3.8, 0], [5.2, 0], [5.2, y], [6.3, y]], load: 0.35 + load[i] * 1.5 } : null)).filter(Boolean)],
        reads: [['Busiest server', Math.round(top * 100) + '%', top > 1], ['Requests failing', this.pc(bad), bad > 0.004], ['Servers in use', use.length + ' of 5']],
        cap: lost ? 'With no health checks, the balancer keeps sending ' + this.pc(lost) + ' of requests to a server that is down.' : over > 0.004 ? (s.how === 'turns' ? 'Taking turns ignores speed, so the slow server gets a full share and falls behind. Try “Least busy”.' : 'Hashing by key ignores load. It keeps each user on one server, and that can overload it.') : s.dead ? 'The health check failed, so the balancer stopped using that server. The others carry a bit more and nobody notices.' : s.l7 ? 'Layer 7 opens the request, so /api and /images can go to different servers.' : s.slow ? 'Least busy gives the slow server less work, so every server is equally busy.' : 'Users see one address. Behind it, five servers share the work and any of them can answer.',
        ctl: [c.seg('Share by', 'how', [['turns', 'Taking turns'], ['busy', 'Least busy'], ['hash', 'Key hash']], true), c.sw('Route by path', 'l7'), c.sw('One slow server', 'slow'), c.sw('One server down', 'dead'), s.dead ? c.sw('Health checks', 'hc') : null] };
    } };
}

/* ---------- 03 Databases ---------- */
m_db() {
  return { s: { how: 'scan', w: false, wait: false },
    tp: [{ how: 'shard' }, { how: 'index' }, { how: 'copy', w: true }, { how: 'shard', w: false }, { how: 'copy', w: true, wait: true }, { how: 'shard', w: true }],
    f: (s, c) => {
      const N = this.nd.bind(this), sh = s.how === 'shard', cp = s.how === 'copy', ix = s.how === 'index', G = [3, 6], g = (id, x, y, o) => N('grid', id, x, y, { grid: G, gap: 0.5, pad: false, ...o }), row = 8;
      const at = sh ? [[7.3, -3.1], [7.3, 0.4], [7.3, 3.9]] : cp ? [[3.6, 2.3], [5.1, 2.3], [6.6, 2.3]] : [[5.4, 0.2], [6.9, 0.2], [8.4, 0.2]];
      const pick = (k) => (s.w ? (sh ? (k < 2 ? [row] : []) : k === 1 ? [row] : []) : s.how === 'scan' ? null : k === 1 ? [row] : []);
      const names = ['A to H', 'I to P', 'Q to Z'], T = at.map(([x, y], k) => g('t' + k, x, y, { pick: pick(k) || undefined, q: s.how === 'scan' && !s.w ? 18 : 0, label: sh ? 'Shard ' + (k + 1) : cp && k === 1 ? 'Primary' : !cp && !sh && k === 1 ? 'orders' : '', sub: sh ? names[k] : cp && k === 1 ? 'takes the writes' : !cp && !sh && k === 1 ? '1 million rows' : '', lab: sh ? [62, 14, 'start'] : cp ? [-32, 74, 'end'] : [70, 82, 'start'] }));
      const R = cp ? [0, 1, 2].flatMap((k) => [g('r' + k, 5.4 + k * 1.5, -2.3, { pick: s.w && s.wait && k === 1 ? [row] : [], from: [4.4 + k * 1.5, 1], label: k === 1 ? 'Replica' : '', sub: k === 1 ? 'answers reads' : '', lab: [14, 86, 'start'] })]) : [];
      const src = [cp ? 0.2 : 1, sh ? 0.4 : cp ? 2.3 : 0.2], ty = src[1], bus = 5.2;
      const roads = sh ? [{ p: [[src[0], ty], [bus, ty]] }, { p: [[bus, at[0][1]], [bus, at[2][1]]] }, ...at.map(([x, y]) => ({ p: [[bus, y], [x, y]] }))] : cp ? [{ p: [[src[0], ty], [3.6, ty]] }, { p: [[src[0], ty], [1.4, ty], [1.4, -2.3], [5.4, -2.3]] }, { k: 'later', p: [[5.8, 0.7], [5.8, -0.7]] }] : [{ p: [[src[0], ty], [5.4, ty]] }];
      const hit = sh ? at[1] : null, flows = sh ? (s.w ? [{ p: [[1.7, ty], [bus, ty], [bus, at[0][1]], [6.3, at[0][1]]], load: 1 }, { p: [[1.7, ty], [6.3, ty]], load: 1 }] : [{ p: [[1.7, ty], [6.3, hit[1]]], load: 1.4 }]) : cp ? (s.w ? [{ p: [[0.9, ty], [2.7, ty]], load: 1.6 }, { p: [[0.9, ty], [1.4, ty], [1.4, -2.3], [4.5, -2.3]], load: 0.8, k: 'is-ghost' }] : [{ p: [[0.9, ty], [1.4, ty], [1.4, -2.3], [4.5, -2.3]], load: 1.6 }]) : [{ p: [[1.7, ty], [ix ? 2.7 : 4.4, ty]], load: 1.2 }, ...(ix ? [{ p: [[3.8, ty], [4.4, ty]], load: 3 }] : [])];
      const read = s.w ? null : s.how === 'scan' ? ['1,000,000', '420 ms'] : ix ? ['1', '2 ms'] : cp ? ['1', '2 ms'] : ['1', '2 ms'], flag = s.w ? (cp ? (s.wait ? [] : [{ at: 'r1', t: 'Not here yet', up: 2 }]) : sh ? [{ at: 't0', t: 'Commit 1', up: 2 }, { at: 't1', t: 'Commit 2', up: 2 }] : [{ at: 't1', t: 'New row', up: 6 }]) : ix ? [{ at: 't1', t: 'Found', up: 6 }] : [];
      return { title: sh ? 'One table, split three ways' : cp ? 'One table, copied' : ix ? 'Straight to the row' : 'One table, every row read', cam: sh ? [-6, -2] : cp ? [62, 18] : [-14, 14],
        nodes: [N('unit', 'app', src[0], src[1], { n: 1, s: 1.1, f: 0.2, label: 'App', sub: s.w ? 'saves an order' : 'wants one order' }), ...(ix ? [N('dark', 'ix', 3.2, ty, { g: 'tree', label: 'Index', sub: 'knows where it is', lab: [4, -52, 'start'] })] : []), ...T, ...R], roads, flows, flags: flag,
        reads: s.w ? [['Copies to write', sh ? '2 shards' : cp ? (s.wait ? '2, waited' : '1 now, 1 later') : '1'], ['Save takes', cp && s.wait ? '6 ms' : sh ? '9 ms' : '3 ms'], ['A read right now', cp && !s.wait ? 'May be old' : sh ? 'May see half' : 'Correct', (cp && !s.wait) || sh]] : [['Rows read', read[0], s.how === 'scan'], ['Answer in', read[1], s.how === 'scan'], ['Room to grow', sh ? 'Reads and writes' : cp ? 'Reads' : 'A bigger box']],
        cap: s.w ? (cp ? (s.wait ? 'Waiting for every copy means nobody reads an old value, but every save is slower.' : 'The save is done before the copy arrives. Read the replica now and your new order is missing.') : sh ? 'An order and its stock live on different shards, so one save is now two commits. Either one can fail alone.' : 'One table on one machine: one commit, and every read after it is correct.') : sh ? 'Each shard holds a third of the rows, so writes spread out too. The key you split by decides everything.' : cp ? 'Replicas are full copies that answer reads. Writes still go to the one primary.' : ix ? 'The index is a sorted map to the rows. Three quick steps and one row, not a million.' : 'With no index, the database checks every row to find one order. Every blue block is a row it had to read.',
        ctl: [c.seg('The table', 'how', [['scan', 'As it is'], ['index', 'Add an index'], ['copy', 'Copy it'], ['shard', 'Split it']], true), c.sw('Save a new order', 'w'), s.w && cp ? c.sw('Wait for every copy', 'wait') : null] };
    } };
}

/* ---------- 04 Caching ---------- */
m_cache() {
  const KEYS = 'ABCDEFG', size = 4;
  const run = (log, pol) => { let c = [], hits = 0, last = null, out = null; const n = {}; [...log].forEach((k) => { n[k] = (n[k] || 0) + 1; out = null; if (c.includes(k)) { hits++; last = 'hit'; if (pol === 'lru') c = c.filter((x) => x !== k).concat(k); } else { last = 'miss'; if (c.length >= size) { let i = 0; if (pol === 'lfu') { c.forEach((x, j) => { if (n[x] < n[c[i]]) i = j; }); } out = c[i]; c = c.filter((_, j) => j !== i); } c = c.concat(k); } }); return { c, hits, last, out, n }; };
  return { s: { log: 'ABCDA', pol: 'lru', old: false, boom: false },
    tp: [{ log: 'ABA' }, { log: 'ABCB', old: false }, { log: 'ABCDAE' }, { log: 'ABCB', old: true }, { log: 'AAAAA', boom: true }, null, { log: 'ABCDA', boom: true }, null, null, null],
    f: (s, c, put) => {
      const N = this.nd.bind(this), r = run(s.log, s.pol), k = s.log[s.log.length - 1], miss = r.last === 'miss' && !s.boom, X = (i) => 2.75 + i * 1.12, keep = s.boom ? [] : r.c, db = s.boom ? 1 : miss ? 0.35 : 0.12;
      const box = keep.map((q, i) => N('box', 'k' + q, X(i), 0, { a: 0.44, h: 30, z: 9, up: 2.6, f: q === k ? 1 : 0, no: q, pad: false, from: [9.5, 0, 40] }));
      const ask = (q) => put({ log: (s.log + q).slice(-24), boom: false, old: q === 'B' ? s.old : false });
      return { title: s.boom ? 'The cache is empty' : 'Four places, seven keys', cam: [8, 14],
        nodes: [N('users', 'u', -0.3, 0, { n: s.boom ? 6 : 3, label: s.boom ? '1,000 requests' : 'Asks for ' + k, lab: [-20, 54, 'middle'] }), N('tray', 'shelf', 4.43, 0, { len: 2.4, cells: 4, marks: true, label: 'Cache', sub: s.pol === 'lru' ? 'oldest use on the left' : s.pol === 'fifo' ? 'first in on the left' : 'fewest uses goes first', lab: [-86, 74, 'middle'] }), ...box, N('cyl', 'db', 9.5, 0, { n: 2, f: db, label: 'Database', sub: s.boom ? 'overwhelmed' : miss ? 'asked once' : 'not asked', hot: db > 0.8, ring: db > 0.8 })],
        roads: [{ p: [[-0.3, 0], [9.5, 0]] }], flows: [{ p: [[0.7, 0], [1.9, 0]], load: s.boom ? 6 : 2 }, ...(miss || s.boom ? [{ p: [[7.1, 0], [8.4, 0]], load: s.boom ? 6 : 1.4 }] : [])],
        flags: s.boom ? [] : [{ at: 'k' + k, t: r.last === 'hit' ? (s.old && k === 'B' ? 'Hit, but old' : 'Hit') : 'Fetched', up: 2 }],
        reads: [['Last request', s.boom ? 'Miss' : r.last === 'hit' ? 'Hit' : 'Miss', miss || s.boom], ['Hit rate', s.boom ? '0%' : this.pc(r.hits / s.log.length)], ['Thrown out', r.out && !s.boom ? r.out : '–']],
        cap: s.boom ? 'Everything expired at once, so 1,000 requests reach the database together. This is a stampede.' : s.old ? (k === 'B' ? 'B changed in the database, but the cache still has the old B. Fast and wrong. Delete the key when you write.' : 'B has changed in the database. Ask for B to see what the cache gives you.') : r.out ? 'The cache was full, so ' + (s.pol === 'lru' ? r.out + ', the one unused for longest,' : s.pol === 'fifo' ? r.out + ', the first one in,' : r.out + ', the one asked for least,') + ' made room for ' + k + '.' : r.last === 'hit' ? k + ' was already in the cache. The database was not asked.' : k + ' was not in the cache, so it came from the database and a copy stayed behind.',
        note: 'You are the traffic. Pick keys and watch what stays.',
        ctl: [{ seg: true, t: 'Ask for', al: 'Ask for a key', items: [...KEYS].map((q) => ({ t: q, on: q === k && !s.boom, pick: () => ask(q) })) }, c.seg('Throw out', 'pol', [['lru', 'Least recent'], ['fifo', 'First in'], ['lfu', 'Least used']], true), c.btn('Expire everything', () => put({ boom: true, old: false })), c.sw('B changes in the database', 'old', { boom: false })] };
    } };
}

/* ---------- 05 CDN ---------- */
land() {
  if (this.landD) return this.landD; const R = ['006207e0010f000', 'ffffffff8f40000', '1ffe2201bffffff', '08fe7004bffff88', '007f780ffffffc0', '007fe003fdfff80', '007fc005fdfff40', '003f80070fffd80', '001e000fffffc00', '001c001ffe7fc00', '0004001ff733000', '0001001ffc23200', '0000f00ffc12200', '00007c00fc02400', '00007e00f801dc0', '00007f00f800460', '00007f00f800180', '00003e00f4003e0', '00003c00f4007e0', '00003c0060007f0', '000030000000060', '000020000000020', '000020000000000'], out = [];
  R.forEach((h, j) => [...h].forEach((d, i) => { const b = parseInt(d, 16); for (let q = 0; q < 4; q++) if (b & (8 >> q)) out.push([((i * 4 + q) * 6 + 3) / 32, (75 - (74 - j * 5.5)) / 21.4]); }));
  return (this.landD = out);
}
geo(lon, lat) { return [(lon + 180) / 32, (75 - lat) / 21.4]; }
m_cdn() {
  const CITY = [['Melbourne', 145, -38, 16300], ['Tokyo', 140, 36, 10900], ['Mumbai', 73, 19, 12900], ['London', 0, 51, 5900], ['São Paulo', -46, -23, 7650]];
  return { s: { to: 0, edge: false, clean: true, atk: false }, s0: { edge: false },
    tp: [{ edge: true }, { edge: true, clean: false }, null, { edge: true, atk: true }],
    f: (s, c) => {
      const N = this.nd.bind(this), at = CITY.map((q) => this.geo(q[1], q[2])), O = this.geo(-77, 39), me = CITY[s.to], M = at[s.to], rtt = Math.round((me[3] / 100) * 1.25), hit = s.edge ? (s.clean ? 0.95 : 0.4) : 0, wait = Math.round(s.edge ? 30 + (1 - hit) * rtt : rtt * 3), tr = s.atk ? (s.edge ? 0.12 : 1) : s.edge ? 0.12 + (1 - hit) * 0.5 : 0.5;
      const arc = (a, b, up) => Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.sin(t * Math.PI) * up + 6]; }), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), up = (i) => 34 + dist(at[i], O) * 11, live = s.atk ? [0, 1, 2, 3, 4] : [s.to], E = (i) => [at[i][0] - 0.35, at[i][1] - 0.35];
      return { title: s.edge ? 'Answered close by' : 'Every request crosses the world', cam: [84, -90], base: [{ c: 'land', d: (K) => this.landP || (this.landP = this.land().map(([x, y]) => { const q = K.P(x, y); return 'M' + K.f(q[0] - 3.3) + ' ' + K.f(q[1]) + 'l3.3 -1.95 3.3 1.95 -3.3 1.95Z'; }).join('')) }],
        nodes: [N('cyl', 'o', O[0], O[1], { n: 1, s: 0.62, f: this.clamp(tr, 0, 1), hot: tr > 0.8, label: 'Your server', sub: tr > 0.8 ? 'overwhelmed' : 'US East', lab: [-34, -22, 'end'], pad: false }), ...at.map(([x, y], i) => N('users', 'c' + i, x + 0.12, y + 0.12, { n: 1, s: 0.72, pad: false, dim: !s.atk && i !== s.to, label: i === s.to && !s.atk ? me[0] : '', lab: [me[0] === 'São Paulo' ? -2 : 6, 24, 'middle'] })), ...(s.edge ? CITY.map((_, i) => N('dark', 'e' + i, E(i)[0], E(i)[1], { g: '', s: 0.42, pad: false, up: -0.2, lit: i === s.to })) : [])],
        air: live.flatMap((i) => (s.edge ? (hit < 0.9 && !s.atk ? [{ p: arc(E(i), O, up(i)), c: 'arc is-old' }] : []) : [{ p: arc(at[i], O, up(i)) }])),
        flows: live.flatMap((i, w) => (s.edge ? (hit < 0.9 && !s.atk ? [{ p: arc(E(i), O, up(i)), load: 0.7 }] : []) : [{ p: arc(at[i], O, up(i)), load: s.atk ? 1.6 : 1 }])), roads: [],
        flags: s.edge ? (s.atk ? live.map((i) => ({ at: 'e' + i, t: 'Blocked', up: 14 })) : [{ at: 'e' + s.to, t: 'Edge cache', up: 16 }]) : [],
        reads: [['First byte', this.num(wait) + ' ms', wait > 250], ['Reach your server', s.atk && s.edge ? '1%' : this.pc(1 - hit), 1 - hit > 0.5 && !(s.atk && s.edge)], ['Distance', s.edge ? 'A few km' : this.num(me[3]) + ' km']],
        cap: s.atk ? (s.edge ? 'The attack stops at the nearest edge in every city. Your server never sees it.' : 'An attack from five cities lands on one server.') : !s.edge ? me[0] + ' to US East is about ' + rtt + ' ms there and back, and a new HTTPS connection needs about three trips.' : s.clean ? 'The page is answered from an edge a few kilometres away. Only 5 in 100 requests still go home.' : 'Links with ?utm_source= tags count as different pages, so the edge keeps missing and asking home.',
        note: 'Travel times use the speed of light in fibre, plus a quarter for real cable routes.',
        ctl: [c.seg('User in', 'to', CITY.map((q, i) => [i, q[0]])), c.sw('Serve from the edge', 'edge'), s.edge && !s.atk ? c.sw('Ignore tracking tags', 'clean') : null, c.sw('Attack from everywhere', 'atk')] };
    } };
}

/* ---------- 06 CAP theorem ---------- */
m_cap() {
  return { s: { cut: false, side: 'ap', all: true }, s0: { cut: true },
    tp: [{ cut: true, side: 'cp' }, { cut: true, side: 'ap' }, { cut: false, all: true }, { cut: true, side: 'ap' }],
    f: (s, c) => {
      const N = this.nd.bind(this), gap = s.cut ? 1.25 : 0, bx = 7 + gap, by = -0.4 - gap * 0.35, L = [2.7, 0.4], old = s.cut || !s.all, no = s.cut && s.side === 'cp';
      const cyl = (id, x, y, v, o) => N('cyl', id, x, y, { n: 1.35, s: 0.82, f: v === 2 ? 0.999 : 0, no: 'x=' + v, pad: false, ...o });
      return { title: s.cut ? 'The network is cut' : 'Three copies of x', cam: [4, 12],
        nodes: [N('slab', 'l', L[0], L[1], { ax: 2.15, ay: 1.6, h: 14, label: 'Sydney', lab: [-108, 62, 'middle'] }), N('slab', 'r', bx, by, { ax: 1.5, ay: 1.6, h: 14, label: 'Singapore', lab: [-74, 62, 'middle'] }),
          N('users', 'w', 0.9, 1.35, { n: 1, s: 1.1, pad: false, label: 'Saves x = 2', lab: [-24, 34, 'end'] }), cyl('a', 2.4, -0.3, 2), cyl('b', 3.9, 0.9, 2), cyl('c', bx - 0.35, by + 0.35, old ? 1 : 2), N('users', 'q', bx + 0.95, by - 0.95, { n: 1, s: 1.1, pad: false, label: 'Asks for x', lab: [22, 2, 'start'] })],
        roads: [{ p: [[2.4, -0.3], [bx - 0.35, by + 0.35]], k: s.cut ? 'off' : undefined }, { p: [[2.4, -0.3], [3.9, 0.9]] }], flows: [{ p: [[1.1, 1.1], [2.1, 0.1]], load: 1.6 }, { p: [[2.7, 0], [3.6, 0.7]], load: 1 }, ...(s.cut ? [] : [{ p: [[3.1, -0.3], [bx - 1, by + 0.25]], load: 1 }])],
        flags: [{ at: 'q', t: no ? 'Error: try later' : old ? 'x = 1' : 'x = 2', dx: 22, up: 2 }, ...(s.cut ? [{ p: [5.45, 0.2, 6], t: 'No connection', dx: 6, up: 30 }] : [])],
        reads: [['Singapore answers', no ? 'No' : 'Yes', no], ['The answer is', no ? '–' : old ? 'Old' : 'Correct', old && !no], ['Each save waits', s.cut ? '2 ms' : s.all ? '95 ms' : '2 ms', !s.cut && s.all]],
        cap: s.cut ? (no ? 'Singapore cannot know if x changed, so it refuses. Never wrong, but not available. Right for money.' : 'Singapore answers with the last value it has. Always available, but x = 1 is out of date. Right for likes and carts.') : s.all ? 'No cut today, but there is still a price: every save waits for Singapore before it says “done”.' : 'Saves are fast because they do not wait. Singapore catches up a moment later, so a read there can be old.',
        ctl: [c.sw('Cut the network', 'cut'), s.cut ? c.seg('Singapore should', 'side', [['cp', 'Refuse to answer'], ['ap', 'Answer anyway']], true) : c.seg('A save should', 'all', [[true, 'Wait for every copy'], [false, 'Not wait']], true)] };
    } };
}

/* ---------- 07 Monolith vs Microservices ---------- */
m_mono() {
  const P = [['Email', 0, 2], ['Search', 1, 2], ['Payments', 1, 1], ['Stock', 0, 1], ['Users', 1, 0], ['Orders', 0, 0]];
  return { s: { out: 0, die: false, one: false },
    tp: [{ out: 0 }, { out: 6 }, { out: 3, one: true }, { out: 2 }],
    f: (s, c) => {
      const N = this.nd.bind(this), ys = [-3.7, -2.25, -0.8, 0.65, 2.1, 3.55], home = (q) => [2.95 + q[1] * 1.26, -1.26 + q[2] * 1.26], left = 6 - s.out, bx = s.one ? 7.1 : 8, ix = s.one ? 5.75 : 6.6, pay = 2, payOut = s.out > pay, down = s.die ? (payOut ? (s.one ? 6 : 1) : left) : 0, hops = s.out === 0 ? 0 : s.out >= 6 ? 5 : s.out, each = s.die && !payOut;
      const parts = P.map((q, i) => { const o = i < s.out, [x, y] = o ? [bx, ys[i]] : home(q), d = s.die && (i === pay || (!payOut && !o) || (s.one && payOut)); return N('block', 'p' + i, x, y, { q: o ? 0.48 : 0.63, n: o ? 28 : 46, f: 0, dead: d, pad: false, label: o ? q[0] : '', sub: o && d ? 'down' : '', hot: d, lab: [s.one ? 42 : 66, s.one ? 8 : 2, 'start'] }); });
      const dbs = s.one || !s.out ? [] : P.slice(0, s.out).map((_, i) => N('cyl', 'd' + i, 9.15, ys[i], { n: 1, s: 0.36, f: 0.3, pad: false, from: [6, 0] }));
      return { title: s.out === 0 ? 'One app, six parts' : s.out === 6 ? 'Six services' : 'Moving out, one at a time', cam: [22, 2],
        nodes: [N('users', 'u', -1.8, 0, { n: 3, label: 'Users', lab: [-22, 50, 'middle'] }), N('dark', 'r', 0.35, 0, { g: s.out ? 'split' : 'relay', s: 0.8, label: s.out ? 'Router' : '', lab: [-8, -36, 'middle'] }), ...parts, ...dbs, ...(left ? [] : []), N('cyl', 'db', s.one ? 10.5 : 2.95, s.one ? -1 : 3.2, { n: 1.4, s: 0.72, f: s.one ? 0.8 : 0.4, pad: false, label: s.one ? 'One shared database' : left ? 'Its database' : 'Retired', lab: s.one ? [-6, 48, 'middle'] : [-40, 14, 'end'], hot: s.one, ghost: !left })],
        roads: [{ p: [[-1.8, 0], [0.35, 0]] }, ...(left ? [{ p: [[0.35, 0], [2.95, 0]] }] : []), ...P.slice(0, s.out).map((_, i) => ({ p: [[0.35, 0], [0.35, -4.6], [ix, -4.6], [ix, ys[i]], [bx, ys[i]]] })), ...(left && !s.one ? [{ p: [[2.95, s.out < 1 ? 1.26 : s.out < 4 ? 0 : -1.26], [2.95, 3.2]] }] : []), ...(s.one ? P.slice(0, s.out).map((_, i) => ({ p: [[bx, ys[i]], [9.35, ys[i]], [9.35, -1], [10.5, -1]] })) : dbs.map((_, i) => ({ p: [[8, ys[i]], [9.15, ys[i]]] })))],
        flows: [{ p: [[-1.8, 0], [0.35, 0]], load: 2 }, ...(left ? [{ p: [[0.35, 0], [2.95, 0]], load: (2 * left) / 6 }] : []), ...P.slice(0, s.out).map((_, i) => ({ p: [[0.35, 0], [0.35, -4.6], [ix, -4.6], [ix, ys[i]], [bx, ys[i]]], load: 2 / 6 })), ...(s.one ? P.slice(0, s.out).map((_, i) => ({ p: [[bx, ys[i]], [9.35, ys[i]], [9.35, -1], [10.5, -1]], load: 2 / 6 })) : [])],
        reads: [['Goes live alone', s.one ? 'Nothing' : s.out ? s.out + ' of 6 parts' : 'Nothing', s.one && s.out > 0], ['Network calls an order', String(hops), hops > 3], s.die ? ['Down with payments', down === 6 ? 'Everything' : down === 1 ? 'Payments only' : down + ' parts', down > 1] : ['Uptime of one order', (Math.pow(0.999, hops + 1) * 100).toFixed(1) + '%']],
        cap: s.one && s.out ? 'Separate apps on one shared database still have to change together. You pay for services and get none of the freedom.' : s.die ? (payOut ? 'Payments has its own process, so only payments is down. Orders still need a plan for that, like a queue.' : 'Payments shares a process with the rest, so a crash there takes down every part still in the app.') : s.out === 0 ? 'One deploy, one log, and calls between parts are just function calls. Most teams should start here.' : s.out === 6 ? 'Every part can go live alone. The price is ' + hops + ' network calls for one order, and each one can fail.' : 'The router sends ' + this.words(P.slice(0, s.out).map((q) => q[0].toLowerCase())) + ' to ' + (s.out > 1 ? 'new services' : 'a new service') + '. Everything else stays where it is, and you can stop at any point.',
        note: 'Uptime assumes each part is up 99.9% of the time.',
        ctl: [c.range('Parts moved out', 'out', 0, 6, 1), c.sw('Payments crashes', 'die'), s.out ? c.sw('Keep one shared database', 'one') : null] };
    } };
}

/* ---------- 08 Service Discovery ---------- */
m_disc() {
  return { s: { up: [1, 1, 1, 0, 0, 0], reg: [1, 1, 1, 0, 0, 0], who: 'own', old: false, seen: [1, 1, 1, 0, 0, 0] }, s0: {},
    tp: [{ who: 'own' }, { up: [1, 0, 1, 0, 0, 0], reg: [1, 1, 1, 0, 0, 0] }, { who: 'lb', up: [1, 1, 1, 1, 0, 0], reg: [1, 1, 1, 1, 0, 0] }, { old: true, up: [1, 0, 0, 1, 1, 0], reg: [1, 0, 0, 1, 1, 0] }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), ys = this.rows(6, 1.32), know = s.old ? s.seen : s.reg, used = [0, 1, 2, 3, 4, 5].filter((i) => know[i]), bad = used.filter((i) => !s.up[i]), run = s.up.reduce((a, b) => a + b, 0), fail = used.length ? bad.length / used.length : 1, stale = s.reg.some((q, i) => q !== s.up[i]);
      const flip = (i) => put({ up: s.up.map((q, k) => (k === i ? (q ? 0 : 1) : q)) }), tidy = () => put({ reg: s.up.slice() }), from = s.who === 'lb' ? [3.6, 0.3] : [0.4, 0.3];
      return { title: 'Who is alive right now?', cam: [4, 22],
        nodes: [N('unit', 'app', 0.4, 0.3, { n: 1, s: 1.1, f: 0.3, label: 'Checkout', sub: s.old ? 'using an old list' : s.who === 'lb' ? 'knows one address' : 'reads the list itself', hot: s.old }), ...(s.who === 'lb' ? [N('dark', 'lb', 3.6, 0.3, { g: 'split', label: 'Balancer', sub: 'reads the list', lab: [-34, 46, 'middle'] })] : []),
          N('grid', 'reg', 3.7, -3.5, { grid: [6, 1], gap: 0.62, pad: false, ch: 12, pick: [0, 1, 2, 3, 4, 5].filter((i) => s.reg[i]), label: 'Registry', sub: stale ? 'out of date' : 'up to date', hot: stale, lab: [34, -58, 'start'] }),
          ...ys.map((y, i) => N('unit', 'i' + i, 7.3, y, { n: 1, s: 0.94, f: s.up[i] ? 0.45 : 0, ghost: !s.up[i], no: s.up[i] ? i + 1 : null, tap: () => flip(i), pad: false, ring: !s.up[i] && know[i], label: !s.up[i] && know[i] ? 'Gone' : '', sub: !s.up[i] && know[i] ? 'still being called' : '', lab: [48, 4, 'start'] }))],
        roads: [{ k: 'later', p: [[from[0], -0.4], [from[0], -3.5], [2, -3.5]] }, { k: 'later', p: [[5.5, -3.5], [7.3, -3.5]] }, { p: [[0.4, 0.3], [5.6, 0.3]] }, { p: [[5.6, ys[0]], [5.6, ys[5]]] }, ...ys.map((y) => ({ p: [[5.6, y], [7.3, y]] }))],
        flows: used.map((i) => ({ p: [[1.2, 0.3], [5.6, 0.3], [5.6, ys[i]], [6.6, ys[i]]], load: 0.55 })),
        reads: [['Running', String(run)], ['On the caller’s list', String(used.length)], ['Calls that fail', this.pc(fail), fail > 0]],
        cap: !run ? 'Nothing is running, so there is nothing to find. Click a dashed bay to start an instance.' : s.old && bad.length ? 'The registry is right, but Checkout saved the DNS answer. It keeps calling ' + bad.length + ' addresses that no longer exist.' : bad.length ? 'An instance died without saying goodbye. Until a health check removes it, ' + this.pc(fail) + ' of calls fail.' : stale ? 'A new instance is running, but nobody knows its address yet, so it gets no work.' : s.who === 'lb' ? 'Checkout knows one address. The balancer keeps the list, so callers stay simple.' : 'Checkout reads the list and picks an instance itself. One hop fewer, but every caller needs that code.',
        note: 'Click a numbered instance to stop it, or a dashed bay to start one.',
        ctl: [c.seg('Who picks', 'who', [['own', 'The caller'], ['lb', 'A load balancer']], true), c.btn('Run the health check', tidy), c.sw('Caller keeps an old DNS answer', 'old')] };
    } };
}

/* ---------- 09 API Communication ---------- */
m_api() {
  const S = { rest: ['REST', 3, 48], gql: ['GraphQL', 1, 12], grpc: ['gRPC', 1, 4] };
  return { s: { how: 'rest', rtt: 120, n1: false },
    tp: [{ how: 'rest' }, { how: 'grpc', rtt: 5 }, { how: 'gql', n1: true }, { how: 'rest', rtt: 280 }],
    f: (s, c) => {
      const N = this.nd.bind(this), T = (k) => S[k][1] * s.rtt + S[k][2] * 0.8 + 20 + (k === 'gql' && s.n1 ? 180 : 0), a = S[s.how], t = T(s.how), kb = a[2], need = s.how === 'grpc' ? 4 : 12, lanes = s.how === 'rest' ? [-1.5, 0, 1.5] : [0], q = s.how === 'gql' && s.n1 ? 21 : 3, names = ['/user/42', '/user/42/posts', '/user/42/friends'];
      return { title: a[0] + (s.how === 'rest' ? ': three trips' : s.how === 'gql' ? ': one trip, exact fields' : ': one trip, tiny messages'), cam: [-18, -6],
        nodes: [s.how === 'grpc' ? N('unit', 'cl2', 0.6, 0, { n: 1, s: 1.1, f: 0.2, label: 'Another service', sub: 'browsers need a proxy' }) : N('phone', 'cl', 0.4, 0, { s: 1.5, f: 1, pad: false, label: 'Profile screen', sub: 'name, posts, friends', lab: [-26, 44, 'middle'] }),
          N('step', 'kb1', 3.6, 4.3, { n: need * 1.7, ax: 0.42, ay: 0.42, f: 1, label: need + ' KB used', lab: [-36, 6, 'end'] }), ...(kb > need ? [N('step', 'kb2', 4.65, 4.3, { n: (kb - need) * 1.7, ax: 0.42, ay: 0.42, f: 0, label: kb - need + ' KB thrown away', lab: [40, 4, 'start'], hot: true })] : []),
          ...(s.how === 'grpc' ? [] : []), N('unit', 'srv', 7.7, 0, { n: 2, s: 1.15, f: s.n1 && s.how === 'gql' ? 0.9 : 0.35, label: 'API', lab: [-8, 56, 'end'] }), N('cyl', 'db', 10.1, 0, { n: 1.6, s: 0.86, f: q > 3 ? 0.95 : 0.2, label: q + ' queries', sub: q > 3 ? 'one per post' : 'loaded together', hot: q > 3, ring: q > 3, lab: [50, -30, 'start'] })],
        roads: [...lanes.map((y) => ({ p: s.how === 'rest' && y ? [[0.4, 0], [2.1, 0], [2.1, y], [6.1, y], [6.1, 0], [7.7, 0]] : [[0.4, 0], [7.7, 0]] })), { p: [[7.7, 0], [10.1, 0]] }],
        flows: [...lanes.map((y) => ({ p: s.how === 'rest' && y ? [[7.7, 0], [6.1, 0], [6.1, y], [2.1, y], [2.1, 0], [0.4, 0]] : [[7.7, 0], [0.4, 0]], load: s.how === 'grpc' ? 3 : 1.1, slow: s.rtt > 180 })), { p: [[7.7, 0], [10.1, 0]], load: q > 3 ? 7 : 1.5 }],
        flags: s.how === 'rest' ? lanes.map((y, i) => ({ p: [4.3, y, 4], t: names[i], up: -2, dx: 0 })) : [],
        inset: null, reads: [['Screen ready in', this.num(t) + ' ms', t > 400], ['Round trips', String(a[1]), a[1] > 1], ['Downloaded', kb + ' KB']],
        cap: s.how === 'rest' ? 'Three resources, three round trips, and each one returns every field. At ' + s.rtt + ' ms a trip, the waiting adds up. Easy to cache, though.' : s.how === 'gql' ? (s.n1 ? 'One request for the phone, but the server now runs one query for each of 20 posts. DataLoader groups them.' : 'The phone asks for exactly the fields it shows, in one trip. The server does the joining.') : 'Small binary messages over one open connection. Fast between services, but a browser cannot call it directly.',
        ctl: [c.seg('Style', 'how', [['rest', 'REST'], ['gql', 'GraphQL'], ['grpc', 'gRPC']]), c.range('Round trip', 'rtt', 5, 300, 5, (v) => v + ' ms'), s.how === 'gql' ? c.sw('Load posts one by one', 'n1') : null] };
    } };
}

/* ---------- 10 Message Queues ---------- */
m_queue() {
  return { s: { into: 20, w: 1, bad: false, dlq: true, crash: false },
    tp: [{ into: 20, w: 1 }, { into: 10, w: 2, crash: true }, { into: 10, w: 2, bad: true, dlq: false }],
    f: (s, c) => {
      const N = this.nd.bind(this), stuck = s.bad && !s.dlq, eff = stuck ? Math.max(0, s.w - 1) * 5 : s.w * 5, grow = Math.max(0, s.into - eff), back = grow * 10, cells = s.into === 0 && !s.bad ? 0 : Math.min(14, grow ? 3 + grow * 0.75 : 1.4), ys = this.rows(s.w, s.w > 2 ? 1.3 : 1.5), end = 6.2, wx = 8.6, drain = back && eff ? back / eff : 0;
      return { title: grow ? 'The queue takes the spike' : 'The queue keeps up', cam: [-6, s.w > 2 ? -10 : 2],
        nodes: [N('unit', 'p', -0.2, 0, { n: 1, s: 1.05, f: s.into / 22, label: 'Shop', sub: this.num(s.into * 1000) + ' a minute' }), N('tray', 'q', 3.7, 0, { len: 2.5, cells: 14, q: cells, bad: s.bad && !s.dlq, label: 'Queue', sub: back ? this.num(back * 1000) + ' waiting after 10 min' : 'almost empty', hot: back > 0, lab: [-54, 58, 'middle'] }), ...ys.map((y, i) => N('unit', 'w' + i, wx, y, { n: 1, s: 0.94, f: stuck && i === 0 ? 0 : s.into ? Math.min(1, s.into / Math.max(1, s.w * 5)) : 0, dead: s.crash && i === 0, pad: false, ring: stuck && i === 0, label: i === s.w - 1 ? s.w + (s.w > 1 ? ' workers' : ' worker') : s.crash && i === 0 ? 'Crashed' : '', sub: i === s.w - 1 ? '5,000 a minute each' : '', lab: i === s.w - 1 ? [-36, 48, 'middle'] : [46, 0, 'start'] })),
          ...(s.bad && s.dlq ? [N('tray', 'dlq', 5.4, -3.3, { len: 1.0, cells: 4, q: 1, bad: true, label: 'Dead-letter queue', sub: 'kept for a person to look at', lab: [14, -34, 'start'] })] : [])],
        roads: [{ p: [[-0.2, 0], [1.2, 0]] }, { p: [[end, 0], [7.1, 0]] }, ...(s.w > 1 ? [{ p: [[7.1, ys[0]], [7.1, ys[s.w - 1]]] }] : []), ...ys.map((y) => ({ p: [[7.1, y], [wx, y]] })), ...(s.bad && s.dlq ? [{ k: 'later', p: [[5.9, -0.5], [5.9, -2.9]] }] : [])],
        flows: [...(s.into ? [{ p: [[0.5, 0], [1.2, 0]], load: 2 + s.into / 4 }] : []), ...(s.into ? ys.filter((_, i) => !(stuck && i === 0) && !(s.crash && i === 0)).map((y) => ({ p: [[end, 0], [7.1, 0], [7.1, y], [wx - 0.7, y]], load: 1.2 })) : []), ...(s.crash ? [{ p: [[wx - 0.6, ys[0]], [7.1, ys[0]], [7.1, 0], [end, 0]], load: 0.8, k: 'is-ghost' }] : [])],
        flags: s.crash ? [{ at: 'w0', t: 'Message goes back', up: 4 }] : stuck ? [{ at: 'w0', t: 'Fails, tries again, fails', up: 6 }] : [],
        reads: [['Waiting', this.num(back * 1000), back > 0], ['Cleared after the spike', drain ? Math.ceil(drain) + ' min' : '0 min'], ['Orders lost', '0']],
        cap: stuck ? 'One message fails every time, so a worker is busy with it for ever. After 5 tries it should move aside.' : s.crash ? 'The worker died before it said “done”, so the message comes back. Another worker may do the same work twice. Make that safe.' : s.bad ? 'After 5 failed tries, the bad message moves to a side queue. The rest carry on, and an alarm tells you.' : grow ? this.num(s.into * 1000) + ' orders come in each minute and ' + this.num(eff * 1000) + ' get done. The rest wait safely, and shoppers see no error.' : 'The workers keep up, so orders hardly wait. The queue is still there for the next spike.',
        ctl: [c.range('Orders a minute', 'into', 0, 20, 1, (v) => v + 'k'), c.step('Workers', 'w', 1, 4, 'a worker'), c.sw('A worker crashes', 'crash', { bad: false }), c.sw('One bad message', 'bad', { crash: false }), s.bad ? c.sw('Move it aside after 5 tries', 'dlq') : null] };
    } };
}

/* ---------- 11 Events and Pub/Sub ---------- */
m_pubsub() {
  const A = [['Email', 118, -88, 120], ['Stock', 214, -30, 80], ['Loyalty', 208, 46, 150], ['Fraud', 104, 96, 90], ['Analytics', -22, 112, 60], ['Search', -4, -112, 70]];
  return { s: { on: [1, 1, 1, 1, 0, 0], ev: true, down: false, thin: false }, s0: {},
    tp: [{ ev: true, on: [1, 1, 1, 1, 1, 1] }, { ev: true, thin: true }, { ev: true, down: true }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), C0 = [4.35, -0.15], pos = A.map(([, dx, dy]) => { const u = (dx * 1.02) / 38.1, v = (dy * 1.02) / 22; return [C0[0] + (u + v) / 2, C0[1] + (v - u) / 2]; }), O = [0.45, 1.15], on = [0, 1, 2, 3, 4, 5].filter((i) => s.on[i]), n = on.length, lost = s.down && s.on[2], wait = s.ev ? 8 : lost ? 3000 : on.reduce((a, i) => a + A[i][3], 0), flip = (i) => put({ on: s.on.map((q, k) => (k === i ? 1 - q : q)) });
      const from = s.ev ? C0 : O, way = (i) => { const p = pos[i], d = Math.hypot(p[0] - from[0], p[1] - from[1]), k = (d - 0.75) / d; return [from[0] + (p[0] - from[0]) * k, from[1] + (p[1] - from[1]) * k]; };
      return { title: s.ev ? 'Say it once' : 'Tell everyone yourself', cam: [22, 26],
        nodes: [N('unit', 'o', O[0], O[1], { n: 1, s: 1.15, f: s.ev ? (s.thin ? 0.75 : 0.15) : 0.25 + n * 0.12, label: 'Orders', sub: s.ev ? 'knows one topic' : 'knows ' + n + ' services', hot: !s.ev && n > 3, lab: [-38, 54, 'middle'] }), ...(s.ev ? [N('dark', 'hub', C0[0], C0[1], { g: 'fan', s: 1.25, label: 'OrderPlaced', lab: [-58, -28, 'end'] })] : []),
          ...pos.map(([x, y], i) => { const dn = s.down && i === 2; return N('unit', 's' + i, x, y, { n: 1, s: 0.86, f: s.on[i] && !dn ? 0.4 : 0, ghost: !s.on[i], dead: dn && !!s.on[i], pad: false, tap: () => flip(i), label: A[i][0], sub: !s.on[i] ? 'not listening' : dn ? (s.ev ? 'its copy is waiting' : 'down') : '', hot: dn && !!s.on[i], lab: i === 4 ? [-42, 14, 'end'] : i === 5 ? [-40, -10, 'end'] : [44, 4, 'start'] }); })],
        roads: [...(s.ev ? [{ p: [O, C0] }] : []), ...on.map((i) => ({ p: [from, pos[i]] }))],
        flows: [...(s.ev ? [{ p: [[O[0] + 0.7, O[1] - 0.23], [C0[0] - 0.7, C0[1] + 0.23]], load: 1.2 }] : []), ...on.filter((i) => !(s.down && i === 2)).map((i) => ({ p: [from, way(i)], load: 1 })), ...(s.ev && s.thin ? on.map((i) => ({ p: [way(i), from], load: 0.7, k: 'is-ghost' })) : [])],
        queues: s.ev && lost ? [{ id: 'lq', x: way(2)[0] - 0.05, y: way(2)[1] + 0.02, q: 4, dx: 0.8, dy: -0.7 }] : [],
        reads: [['Checkout waits', wait >= 1000 ? '3 s, then fails' : wait + ' ms', wait > 300], ['Services Orders calls', s.ev ? '1 topic' : String(n), !s.ev && n > 3], ['Order placed', !s.ev && lost ? 'No' : 'Yes', !s.ev && lost]],
        cap: !s.ev ? (lost ? 'Loyalty points are down, so the whole order fails. The shop loses a sale over points.' : 'Orders calls each service and waits for every answer. Add another one and somebody has to change Orders.') : lost ? 'Loyalty is down, so its copy waits in its own queue. The order went through and points arrive later.' : s.thin ? 'The event holds only an ID, so every listener calls Orders back for the details. Small events, chatty system.' : 'Orders says “an order was placed” once. ' + n + ' services each get a copy, and Orders does not know who they are.',
        note: 'Click a service to make it listen or stop listening.',
        ctl: [c.seg('Orders', 'ev', [[false, 'Calls each service'], [true, 'Publishes an event']]), c.sw('Loyalty is down', 'down'), s.ev ? c.sw('Event carries only an ID', 'thin') : null] };
    } };
}

/* ---------- 12 Batch and Stream Processing ---------- */
m_batch() {
  const EV = [3, 5, 4, 6, 8, 7, 5, 9, 6, 4, 7, 5], LATE = { 4: [3, 2], 8: [2, 4] };
  return { s: { how: 'stream', w: 3, wait: 0 },
    tp: [{ how: 'batch' }, { how: 'stream', w: 3, wait: 0 }, { how: 'both', w: 3, wait: 0 }],
    f: (s, c) => {
      const N = this.nd.bind(this), gap = 0.84, X = (m) => 0.35 + m * gap, y0 = -0.5, w = s.how === 'batch' ? 12 : s.w, wins = Array.from({ length: 12 / w }, (_, i) => [i * w, (i + 1) * w]);
      const got = wins.map(([a, b]) => { let all = 0, miss = 0; for (let m = a; m < b; m++) { all += EV[m]; const L = LATE[m]; if (L && s.how !== 'batch' && m + L[1] >= b + s.wait) miss += L[0]; } return [all - miss, miss]; }), missed = got.reduce((a, q) => a + q[1], 0), H = 7.2;
      const late = (m) => { const i = wins.findIndex(([a, b]) => m >= a && m < b), L = LATE[m]; return L && s.how !== 'batch' && m + L[1] >= wins[i][1] + s.wait; };
      return { title: s.how === 'batch' ? 'One answer, tomorrow' : 'An answer every ' + (w === 1 ? 'minute' : w + ' minutes'), cam: [6, 18],
        zones: wins.map(([a, b]) => ({ b: [X(a) - gap / 2 + 0.05, y0 - 0.62, X(b - 1) + gap / 2 - 0.05, y0 + 1.95], at: [0, 0], t: '' })),
        nodes: [...EV.map((n, m) => N('step', 'm' + m, X(m), y0, { ax: 0.31, ay: 0.36, n: (n - (LATE[m] ? LATE[m][0] : 0)) * H, f: 1 })), ...Object.keys(LATE).map(Number).map((m) => N('block', 'l' + m, X(m), y0, { q: 0.31, ratio: 1.16, n: LATE[m][0] * H, z: (EV[m] - LATE[m][0]) * H, f: 0, ghost: late(m), pad: false, up: 0.2 })),
          ...wins.map(([a, b], i) => N('box', 'r' + i, (X(a) + X(b - 1)) / 2, y0 + 1.42, { a: 0.4, h: 12, f: 0, no: String(got[i][0]), pad: false, hot: got[i][1] > 0, ring: got[i][1] > 0, label: i === wins.length - 1 && s.how !== 'batch' ? 'Orders counted' : '', lab: [-44, 34, 'middle'] })),
          ...(s.how === 'both' ? [N('cyl', 'fix', 0.9, 4.3, { n: 1, s: 0.8, f: 0.6, label: 'Nightly batch', sub: 'recounts, and corrects ' + missed, lab: [46, 6, 'start'] })] : [])],
        roads: s.how === 'both' ? [{ k: 'later', p: [[0.9, 3.6], [0.9, 1.6]] }] : [],
        flags: Object.keys(LATE).map(Number).filter(late).map((m) => ({ at: 'l' + m, t: LATE[m][0] + ' came ' + LATE[m][1] + ' min late', up: 4 })),
        reads: [['Newest answer is', s.how === 'batch' ? 'From last night' : s.w + s.wait + ' min old', s.how === 'batch'], ['Late orders missed', s.how === 'both' ? '0 by morning' : String(missed), missed > 0 && s.how !== 'both'], ['Answers', s.how === 'batch' ? '1' : String(wins.length)]],
        cap: s.how === 'batch' ? 'Wait for the whole day, then count once. Every late order is included, but nobody sees a number until morning.' : s.how === 'both' ? 'The stream gives a quick count now and the nightly batch corrects it. Two code paths have to agree.' : missed ? missed + ' orders came from phones that were offline. Their window had already closed, so the count is wrong.' : s.wait ? 'Waiting ' + s.wait + ' more minutes lets the late orders in. The count is right, and a little older.' : 'With windows this long, the late orders still arrive in time.',
        note: 'Each column is one minute of orders. The white tops arrived late.',
        ctl: [c.seg('Process it', 'how', [['batch', 'Once a day'], ['stream', 'As it arrives'], ['both', 'Both']]), s.how === 'batch' ? null : c.seg('Window', 'w', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [6, '6 min']], true), s.how === 'batch' ? null : c.range('Wait for late orders', 'wait', 0, 4, 1, (v) => v + ' min')] };
    } };
}

/* ---------- 13 Real-Time Updates ---------- */
m_rt() {
  const M = { poll: ['Ask every 5 s', 2500], long: ['Ask and wait', 150], sse: ['Server sends', 60], ws: ['Both ways', 60] };
  return { s: { how: 'poll', n: 10, two: false, bus: false },
    tp: [{ how: 'poll' }, { how: 'ws', two: true, bus: false }, { how: 'ws', n: 100, two: true, bus: true }],
    f: (s, c) => {
      const N = this.nd.bind(this), ys = this.rows(5, 1.5), open = s.how === 'sse' || s.how === 'ws', up = 2, per = s.how === 'poll' ? 12 : s.how === 'long' ? up + 2 : 0, rq = per * s.n * 1000, waste = s.how === 'poll' ? 10 / 12 : s.how === 'long' ? 0.5 : 0, cut = s.two && !s.bus, g = s.two ? [[4.3, -1.6], [4.3, 1.9]] : [[4.3, 0]], gw = (i) => (s.two ? (i < 3 ? 0 : 1) : 0), miss = cut ? [3, 4] : [], way = (i) => { const [x, y] = g[gw(i)], o = (s.two ? (i < 3 ? i - 1 : i - 3.5) : i - 2) * 0.27; return [[x, y + o], [x + 0.95, y + o], [6.35, ys[i]], [8, ys[i]]]; };
      return { title: open ? 'The server speaks first' : 'Anything new? Anything new?', cam: [2, 22],
        nodes: [N('unit', 'app', s.two && s.bus ? -0.9 : 0.2, 0, { n: 1, s: 1.1, f: 0.2, label: 'Chat service', sub: 'has a new message', lab: [-34, 52, 'middle'] }), ...g.map(([x, y], i) => N('unit', 'g' + i, x, y, { n: 1, s: 1.05, f: this.clamp((open ? 0.1 : 0) + (rq / 60) / 20000 + s.n / 400, 0, 1), label: s.two ? 'Gateway ' + (i + 1) : 'Gateway', lab: i ? [-40, 34, 'end'] : [-4, -60, 'middle'] })),
          ...ys.map((y, i) => N('phone', 'p' + i, 8, y, { s: 1.12, f: open && !miss.includes(i) ? 1 : 0, pad: false, label: miss.includes(i) && i === 3 ? 'Never told' : i === 0 ? s.n * 1000 >= 1000 ? this.num(s.n * 1000) + ' people' : '' : '', sub: '', hot: miss.includes(i), lab: i === 0 ? [16, -72, 'middle'] : [30, -4, 'start'] })), ...(s.two && s.bus ? [N('dark', 'bus', 2.2, 0.15, { g: 'fan', s: 0.95, label: 'Backplane', sub: 'tells every gateway', lab: [2, -52, 'middle'] })] : [])],
        roads: [...(s.two && s.bus ? [{ p: [[-0.9, 0], [2.2, 0]] }, ...g.map((q) => ({ p: [[2.2, 0], [3.1, 0], [3.1, q[1]], q] }))] : s.two ? [{ p: [[0.2, 0], [2.2, 0], [2.2, g[0][1]], g[0]] }] : [{ p: [[0.2, 0], [4.3, 0]] }]), ...ys.map((y, i) => ({ k: open ? 'wire is-on' : 'wire', p: way(i) }))],
        flows: [...(s.two && s.bus ? [{ p: [[-0.9, 0], [2.2, 0]], load: 1.5 }, ...g.map((q) => ({ p: [[2.2, 0], [3.1, 0], [3.1, q[1]], q], load: 1.5 }))] : [{ p: s.two ? [[0.2, 0], [2.2, 0], [2.2, g[0][1]], g[0]] : [[0.2, 0], g[0]], load: 1 }]), ...ys.flatMap((y, i) => { return miss.includes(i) ? [] : [{ p: way(i), load: open ? 0.6 : 0.8, k: open || (s.how === 'long' && i % 2) || i === 1 ? '' : 'is-ghost' }, ...(s.how === 'ws' ? [{ p: way(i).reverse(), load: 0.4 }] : open ? [] : [{ p: way(i).reverse(), load: 0.9, k: 'is-ghost' }])]; })],
        reads: [['You see it after', M[s.how][1] >= 1000 ? '2.5 s' : M[s.how][1] + ' ms', M[s.how][1] > 1000], ['Requests a minute', this.num(rq), rq > 100000], ['Came back empty', this.pc(waste), waste > 0.6]],
        cap: cut ? 'The message reached Gateway 1. People connected to Gateway 2 never hear about it. The gateways need a shared channel.' : s.two && s.bus ? 'The service publishes once. Every gateway hears it and passes it to the people it holds.' : s.how === 'poll' ? 'Every phone asks every 5 seconds, and 5 out of 6 answers are “nothing new”. Simple, slow and wasteful.' : s.how === 'long' ? 'The server holds each question until there is news. Quick, but every waiting phone ties up a request.' : s.how === 'sse' ? 'One open line to each phone, and only the server talks. Good for scores, prices and AI answers.' : 'One open line, and both sides can talk. Right for chat and games, and each line must be kept alive.',
        note: 'Assumes 2 new messages a minute for each person.',
        ctl: [c.seg('How', 'how', [['poll', 'Polling'], ['long', 'Long polling'], ['sse', 'SSE'], ['ws', 'WebSocket']]), c.range('People', 'n', 1, 100, 1, (v) => v + 'k'), open ? c.sw('Two gateways', 'two') : null, open && s.two ? c.sw('Share a backplane', 'bus') : null] };
    } };
}

/* ---------- 14 Serverless ---------- */
m_less() {
  return { s: { rps: 2000, ms: 200, jump: false, db: false }, s0: {},
    tp: [{ rps: 0 }, { rps: 5000, ms: 200, jump: true }, { rps: 4750, ms: 200 }, { rps: 3000, ms: 200, db: true }],
    f: (s, c) => {
      const N = this.nd.bind(this), need = (s.rps * s.ms) / 1000, on = Math.min(1000, need), thr = need > 1000 ? 1 - 1000 / need : 0, cells = Math.round(on / 20), flood = s.db && on > 400, lam = (s.rps * s.ms) / 9000, con = 26 + Math.ceil(s.rps / 1600) * 18, ch = this.chart('Cost a month'), top = 150;
      const fy = (v) => 126 - Math.min(96, (v / top) * 96), fx = (r) => 10 + (r / 6000) * 212;
      ch.axes().curve('ln h', (r) => [fx(r), fy((r * s.ms) / 9000)], 0, Math.min(6000, (150 * 9000) / s.ms), 30).line('ln k', Array.from({ length: 61 }, (_, i) => [fx(i * 100), fy(26 + Math.ceil((i * 100) / 1600) * 18)])).dot(fx(s.rps), fy(lam), true).dot(fx(s.rps), fy(con)).T(222, 141, 'requests a second', '', 'end').T(14, fy(44) - 13, 'containers', 'k').T(fx(1500), 120, 'Lambda', 'h');
      return { title: s.rps ? 'One request, one environment' : 'Nothing running, nothing to pay', cam: [s.db ? -10 : 26, 2],
        nodes: [N('users', 'u', -0.6, 0, { n: s.rps ? Math.min(6, 1 + Math.ceil(s.rps / 1200)) : 0, label: 'Requests', lab: [-24, 50, 'middle'] }), N('dark', 'gw', 1.7, 0, { g: 'split', s: 0.9, label: 'API Gateway', lab: [-4, -44, 'middle'] }), N('grid', 'env', 5.4, 0, { grid: [10, 5], gap: 0.52, ch: 14, show: 1, n: s.jump ? Math.max(cells, 0.6) : 0.6, q: s.jump ? 0 : cells, pad: false, label: this.num(on) + ' environments', sub: s.jump ? 'all starting cold' : 'one block is 20', hot: s.jump || thr > 0, lab: [62, -66, 'start'] }), ...(s.db ? [N('cyl', 'db', 9.7, 0, { n: 1.6, s: 0.85, f: Math.min(1, on / 400), label: 'Database', sub: flood ? 'takes 400 at most' : this.num(on) + ' connections', hot: flood, ring: flood, lab: [54, -18, 'start'] })] : [])],
        roads: [{ p: [[-0.6, 0], [2.7, 0]] }, ...(s.db ? [{ p: [[8, 0], [9.7, 0]] }] : [])], flows: [...(s.rps ? [{ p: [[0.4, 0], [2.6, 0]], load: 0.6 + s.rps / 1200 }] : []), ...(s.db && on ? [{ p: [[8.1, 0], [8.8, 0]], load: 1 + on / 150 }] : [])],
        inset: ch, reads: [['Running at once', this.num(on), on >= 1000], ['Turned away', this.pc(thr), thr > 0], ['Slowest 1%', !s.rps ? '–' : s.jump ? '6 s' : s.ms * 3 + ' ms', s.jump]],
        cap: !s.rps ? 'No requests, so no environments and no bill. Move the slider and they appear.' : thr ? this.num(s.rps) + ' a second × ' + s.ms + ' ms needs ' + this.num(need) + ' at once. The account stops at 1,000, so the rest get a 429.' : s.jump ? 'Every one of these is new, so each must download code and start up first. With Java and Spring that takes seconds.' : flood ? 'Each environment opens its own connection: ' + this.num(on) + ' of them, and this database stops at 400. Put a proxy in between.' : lam > con ? 'At this steady load, containers now cost less. Lambda wins when traffic is low or spiky.' : this.num(s.rps) + ' a second × ' + s.ms + ' ms = ' + this.num(need) + ' running at once. You pay only while they run.',
        note: 'The 1,000 limit is the default for one AWS account in one Region. Costs are relative, not a quote.',
        ctl: [c.range('Requests a second', 'rps', 0, 6000, 250, (v) => this.num(v)), c.range('Each takes', 'ms', 50, 400, 50, (v) => v + ' ms'), c.sw('Traffic jumps from zero', 'jump'), c.sw('Each one opens a connection', 'db')] };
    } };
}

/* ---------- 15 Failover and Redundancy ---------- */
m_fail() {
  const S = { back: ['Backup', '12 h', '6 h', '+5%'], pilot: ['Pilot light', '45 min', '5 min', '+20%'], warm: ['Warm standby', '5 min', '30 s', '+50%'], act: ['Active–active', '~0', '~0', '+100%'] };
  return { s: { st: 'warm', down: false, split: false, q: false },
    tp: [{ st: 'act', down: true }, { st: 'warm', split: true }, { st: 'pilot', down: true }, { st: 'back', down: true }],
    f: (s, c) => {
      const N = this.nd.bind(this), a = S[s.st], act = s.st === 'act', brain = s.split && !s.q && !act, A = [2.6, 2.4], B = [7.5, -2.5], ys = [-1.15, 0, 1.15], live = (n) => ys.map((d, i) => [d, i]).filter(([, i]) => i < n), appB = s.down ? 3 : act ? 3 : s.st === 'warm' ? 1 : 0, dbB = s.st !== 'back' || s.down, rev = s.down ? 1 : 0;
      const site = (id, p, name, dead, apps, db, sub, hot) => [N('slab', 'z' + id, p[0] + 0.55, p[1], { ax: 1.95, ay: 1.85, h: 12, dead, lit: hot, label: name, sub, hot, lab: [-58, 76, 'end'] }), ...ys.map((d, i) => N('unit', id + i, p[0] - 0.35, p[1] + d, { n: 1, s: 0.78, pad: false, dead: dead, ghost: !dead && i >= apps, f: !dead && i < apps ? (act && !s.down ? 0.4 : s.down && id === 'b' ? 0.8 : id === 'a' ? 0.7 : 0.1) : 0 })), ...(db ? [N('cyl', 'd' + id, p[0] + 1.6, p[1], { n: 1.3, s: 0.78, pad: false, dead: dead, f: !dead ? 0.55 : 0 })] : [])];
      const R = [3.2, -1.35], TA = 3.2, TB = 6.38, toA = (d) => [R, [TA, A[1] + d], [A[0] - 0.35, A[1] + d]], toB = (d) => (d > 1 ? [R, [B[0] - 0.35, B[1] + d]] : [R, [TB, R[1]], [TB, B[1] + d], [B[0] - 0.35, B[1] + d]]), onB = appB ? live(appB) : [[1.15, 2]], ra = !s.down || brain, rb = act || s.down || brain;
      return { title: a[0], cam: [18, 24],
        nodes: [N('users', 'u', 0.2, -1.35, { n: 4, label: 'Users', lab: [-24, 50, 'middle'] }), N('dark', 'dns', R[0], R[1], { g: 'split', s: 0.92, label: 'DNS', sub: s.down ? 'points to B' : act || brain ? 'sends to both' : 'points to A', lab: [2, -56, 'middle'] }), ...site('a', A, 'Region A', s.down, 3, true, s.down ? 'down' : brain ? '“I am the primary”' : 'primary', brain || s.down), ...site('b', B, 'Region B', false, appB, dbB, brain ? '“I am the primary”' : s.down ? 'took over after ' + a[1] : { back: 'only a backup file', pilot: 'data copied, servers off', warm: 'small but running', act: 'half the traffic' }[s.st], brain), ...(s.st === 'back' && !s.down ? [N('box', 'file', B[0] + 1.6, B[1], { a: 0.4, h: 16, f: 0.6, pad: false })] : [])],
        roads: [{ p: [[0.2, -1.35], R] }, ...(ra ? live(3).map(([d]) => ({ p: toA(d) })) : [{ p: toA(-1.15), k: 'off' }]), ...(rb ? onB.map(([d]) => ({ p: toB(d) })) : [{ p: toB(1.15), k: 'off' }]), { k: s.split || s.down ? 'off' : 'later', p: [[A[0] + 1.6, A[1]], [5.7, A[1]], [5.7, -0.28], [B[0] + 1.6, -0.28], [B[0] + 1.6, B[1]]] }],
        flows: [{ p: [[0.2, -1.35], R], load: 2.5 }, ...(ra ? live(3).map(([d]) => ({ p: toA(d), load: rb ? 0.42 : 0.84 })) : []), ...(rb ? onB.map(([d]) => ({ p: toB(d), load: (ra ? 1.25 : 2.5) / onB.length })) : [])],
        flags: brain ? [{ p: [7.4, -0.28, 0], t: 'Two primaries', up: 4 }] : s.split ? [{ p: [7.4, -0.28, 0], t: act ? 'Link lost' : 'B stays out: no majority', up: 4 }] : [],
        reads: [['Back online in', a[1], s.st === 'back'], ['Data you can lose', a[2], s.st === 'back'], ['Extra cost', a[3], act]],
        cap: brain ? 'The link broke. Each side thinks the other died, so both accept writes and your data now has two versions.' : s.split ? (act ? 'Both sides already take writes, so they need rules to merge the changes when the link returns.' : 'A side can only lead with a majority of votes. Region B has none, so it waits. One primary, one truth.') : s.down ? { back: 'You rebuild Region B from last night’s backup. Cheap, slow, and only works if you have practised it.', pilot: 'The data was already there. The servers still have to start, and that is the wait.', warm: 'A small copy was already running. It grows to full size and takes the traffic.', act: 'Region B was already serving half the users. It takes the rest, and most people notice nothing.' }[s.st] : 'Region A does the work. How much of it you keep ready in Region B decides how fast you come back.',
        note: 'Times are typical ranges, not promises. Two sites that are each up 99% are both down 0.01% of the time.',
        ctl: [c.seg('Region B is', 'st', [['back', 'Backup'], ['pilot', 'Pilot light'], ['warm', 'Warm standby'], ['act', 'Active–active']]), c.sw('Region A goes down', 'down', { split: false }), c.sw('The link between them breaks', 'split', { down: false }), s.split && !act ? c.sw('Need a majority to lead', 'q') : null] };
    } };
}

/* ---------- 16 Rate Limiting ---------- */
m_rate() {
  const LIM = 10, sim = (log, how) => { let t = 0, tok = LIM, ok = [], no = 0, lastNo = 0; log.forEach((e) => { if (e[0] === 'w') { t += e[1]; tok = Math.min(LIM, tok + e[1]); lastNo = 0; } else { lastNo = 0; for (let i = 0; i < e[1]; i++) { let y; if (how === 'token') { y = tok >= 1; if (y) tok--; } else if (how === 'fixed') y = ok.filter((q) => Math.floor(q / 10) === Math.floor(t / 10)).length < LIM; else y = ok.filter((q) => q > t - 10).length < LIM; if (y) ok.push(t); else { no++; lastNo++; } } } }); const win = how === 'fixed' ? ok.filter((q) => Math.floor(q / 10) === Math.floor(t / 10)).length : ok.filter((q) => q > t - 10).length; return { t, tok, ok, no, lastNo, win, two: ok.filter((q) => q > t - 2).length }; };
  return { s: { log: [['s', 6]], how: 'token', srv: 1, share: false },
    tp: [{ log: [['w', 9], ['s', 10], ['w', 1], ['s', 10]], how: 'fixed' }, { log: [['s', 10]], srv: 3, how: 'token' }, { log: [['s', 14]], how: 'token' }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), r = sim(s.log, s.how), many = s.srv === 3, leak = many && !s.share, left = s.how === 'token' ? r.tok : LIM - r.win, open = left >= 1, add = (e) => put({ log: s.log.concat([e]).slice(-40) }), burst = s.how === 'fixed' && r.two > LIM, wait = s.how === 'token' ? 1 : s.how === 'fixed' ? 10 - (r.t % 10) : Math.max(1, 10 - (r.t - Math.min(...r.ok.filter((q) => q > r.t - 10), r.t)));
      return { title: { token: 'Token bucket', fixed: 'Fixed window', slide: 'Sliding window' }[s.how], cam: [40, 24],
        nodes: [N('users', 'u', -0.3, 0, { n: 1, s: 1.35, label: 'One client', lab: [-26, 4, 'end'] }), N('wall', 'gate', 3.5, 0, { a: 0.95, h: 72, f: open ? 1 : 0, label: open ? 'Open' : 'Closed: 429', hot: !open, lab: [6, -106, 'middle'] }), N('unit', 'api', 7.4, 0, { n: 2, s: 1.15, f: Math.min(1, (r.two * (leak ? 3 : 1)) / 20), label: 'API', sub: burst || leak ? 'more than you allowed' : 'protected', hot: burst || leak, lab: [66, -20, 'start'] }),
          ...(s.how === 'token' ? [N('bucket', 'b', 4.5, 3.2, { s: 1.15, f: r.tok / LIM, label: Math.floor(r.tok) + ' of 10 tokens', sub: '1 comes back each second', lab: [0, 40, 'middle'] })] : [N('grid', 'w', 4.5, 3.1, { grid: [5, 2], gap: 0.62, ch: 14, q: r.win, pad: false, label: r.win + ' of 10 used', sub: s.how === 'fixed' ? 'resets in ' + (10 - (r.t % 10)) + ' s' : 'in the last 10 seconds', lab: [-6, 62, 'middle'] })]),
          ...(r.lastNo ? [N('grid', 'no', 1.0, 2.3, { grid: [3, 5], gap: 0.34, ch: 8, show: 1, n: Math.min(15, r.lastNo), pad: false, label: r.lastNo + ' refused', lab: [-52, 24, 'end'], hot: true })] : []),
          ...(many ? [N('dark', 'g2', 3.5, -2.1, { g: 'filter', s: 0.7, pad: false, label: 'Server 2', lab: [24, 18, 'start'] }), N('dark', 'g3', 3.5, -3.7, { g: 'filter', s: 0.7, pad: false, label: 'Server 3', lab: [30, 2, 'start'] })] : [])],
        roads: [{ p: [[-0.3, 0], [7.4, 0]] }, { k: s.share || !many ? 'later' : 'wire', p: s.how === 'token' ? [[3.5, 0.9], [3.5, 3.2], [4.5, 3.2]] : [[3.5, 0.9], [3.5, 3.1]] }, ...(many ? [-2.1, -3.7].flatMap((y) => [{ p: [[-0.3, 0], [1.3, 0], [1.3, y], [3.5, y]] }, { p: [[3.5, y], [5.9, y], [5.9, 0], [7.4, 0]], k: leak || open ? undefined : 'off' }, ...(s.share ? [{ k: 'later', p: [[3.5, y], [3.5, y + 0.85], [4.7, y + 0.85], [4.7, 3.1]] }] : [])]) : [])],
        flows: [{ p: [[-0.3, 0], [3.5, 0]], load: many ? 1 : 1.6 }, ...(open ? [{ p: [[3.5, 0], [7.4, 0]], load: many ? 1 : 1.5 }] : []), ...(many ? [-2.1, -3.7].flatMap((y) => [{ p: [[-0.3, 0], [1.3, 0], [1.3, y], [3.5, y]], load: 1 }, ...(leak || open ? [{ p: [[3.5, y], [5.9, y], [5.9, 0], [7.4, 0]], load: 1 }] : [])]) : [])],
        flags: burst ? [{ at: 'api', t: r.two + ' in 2 seconds', up: 4 }] : [],
        reads: [['Clock', r.t + ' s'], ['Passed', String(r.ok.length * (leak ? 3 : 1)), burst || leak], open ? ['Refused', String(r.no)] : ['Try again in', wait + ' s', true]],
        cap: leak ? 'Three servers each count to 10 on their own, so this client really gets 30. The count has to live in one place.' : burst ? 'Ten just before the reset and ten just after: ' + r.two + ' requests in 2 seconds, and the rule was never broken.' : many && s.share ? 'All three servers check one shared counter in Redis, so the limit is 10 again, wherever the request lands.' : !open ? 'Out of ' + (s.how === 'token' ? 'tokens' : 'room') + '. A good refusal says when to come back: Retry-After: ' + wait + '.' : s.how === 'token' ? 'Each request spends a token. A full bucket allows a quick burst, then you get one request a second.' : s.how === 'fixed' ? 'Count to ten, then start again at zero every 10 seconds. Simple, but look at what happens around the reset.' : 'It always looks back over the last 10 seconds, so there is no reset to abuse.',
        note: 'The limit is 10 requests in 10 seconds. You are the client.',
        ctl: [c.btn('Send 1', () => add(['s', 1]), true), c.btn('Send 10', () => add(['s', 10]), true), c.btn('Wait 1 s', () => add(['w', 1])), c.btn('Start over', () => put({ log: [] })), c.seg('Rule', 'how', [['token', 'Token bucket'], ['fixed', 'Fixed window'], ['slide', 'Sliding window']]), c.sw('Three servers', 'srv').tap ? Object.assign(c.sw('Three servers', 'srv'), { on: many, tap: () => put({ srv: many ? 1 : 3 }) }) : null, many ? c.sw('Share one counter', 'share') : null] };
    } };
}

/* ---------- 17 Timeouts and Retries ---------- */
m_retry() {
  const L = [0.2, 1, 3, 10, 30];
  return { s: { lat: 4, to: 0, re: 0, br: false },
    tp: [{ lat: 4, to: 0 }, { lat: 3, to: 2, re: 3 }, { lat: 4, to: 2, re: 3, br: true }],
    f: (s, c) => {
      const N = this.nd.bind(this), lat = L[s.lat], fails = s.to > 0 && lat > s.to, open = s.br && lat >= 3, tries = open ? 0 : fails ? 1 + s.re : 1, each = s.to ? Math.min(lat, s.to) : lat, held = open ? 2 : Math.min(200, Math.round(20 * each * Math.max(1, tries))), full = held >= 200, load = open ? 0.12 : Math.min(1, (lat > 1 ? 0.62 : 0.3) * (fails ? 1 + s.re * 0.35 : 1));
      return { title: open ? 'The bridge is up' : full ? 'Slow is worse than down' : 'Waiting for payments', cam: [14, 4],
        nodes: [N('users', 'u', -0.5, 0, { n: 6, label: 'Shoppers', lab: [-24, 50, 'middle'] }), N('grid', 'th', 3.4, 0, { grid: [10, 5], gap: 0.4, ch: 10, q: held / 4, pad: false, label: 'Checkout', sub: held + ' of 200 threads waiting', hot: full, lab: [-60, 78, 'middle'] }), N('bridge', 'br', 5.9, 0, { len: 1.7, f: open ? 1 : 0, label: open ? 'Circuit open' : '', lab: [70, -92, 'start'] }), N('unit', 'pay', 8.9, 0, { n: 2, s: 1.1, f: load, label: 'Payments', sub: open ? 'getting better' : lat >= 1 ? 'answers in ' + lat + ' s' : 'answers in 200 ms', hot: lat >= 3 && !open, ring: load > 0.9, lab: [66, -14, 'start'] })],
        roads: [{ p: [[-0.5, 0], [1.3, 0]] }, { p: [[5.5, 0], [5.9, 0]] }, { p: [[7.6, 0], [8.9, 0]] }], flows: [{ p: [[0.5, 0], [1.3, 0]], load: 4 }, ...(open ? [] : [{ p: [[5.9, 0], [8, 0]], load: 0.8 + tries * 0.9, slow: lat > 1 }])],
        flags: full ? [{ at: 'th', t: 'Whole site stuck', up: 14 }] : open ? [{ at: 'th', t: 'Plan B: take payment later', up: 14 }] : [],
        reads: [['A shopper waits', open ? '1 ms' : fails ? s.to * tries + ' s, then fails' : lat < 1 ? '200 ms' : lat + ' s', !open && lat > 1], ['Threads stuck', held + ' of 200', full], ['Calls to payments', open ? 'Almost none' : tries > 1 ? '×' + tries : 'Normal', tries > 1 && !open]],
        cap: open ? 'Payments kept failing, so the breaker lifts. Checkout answers at once with a plan B, and payments gets time to recover.' : full ? (tries > 1 ? 'Each shopper now holds a thread for ' + tries + ' tries. The retries that should help have filled the pool.' : 'Payments is slow, not down, so every thread sits and waits. Soon even the pages that never use payments stop.') : fails ? (tries > 1 ? tries + ' tries each means ' + tries + ' times the load on a service that is already struggling.' : 'Give up after ' + s.to + ' s and the thread is free again. The order fails, but the shop stays open.') : lat > 1 ? 'It copes for now. Drag payments slower and watch the threads fill up.' : 'Payments answers in 200 ms, so a handful of threads is enough for everyone.',
        note: 'Assumes 20 checkouts a second and a pool of 200 threads. One block is 4 threads.',
        ctl: [c.range('Payments answers in', 'lat', 0, 4, 1, (v) => (L[v] < 1 ? '200 ms' : L[v] + ' s')), c.seg('Give up after', 'to', [[0, 'Never'], [2, '2 s'], [5, '5 s']], true), s.to ? c.step('Retries', 're', 0, 3, 'a retry') : null, c.sw('Circuit breaker', 'br')] };
    } };
}

/* ---------- 18 Observability ---------- */
m_obs() {
  return { s: { v: 'trace', slow: 3600, pick: 4 },
    tp: [{ v: 'logs' }, { v: 'metrics' }, { v: 'trace' }, { v: 'metrics', slow: 3600, slo: true }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), q = s.slow, tot = 400 + q, bad = tot > 1000, burn = bad ? 14.4 : 1, T = s.v === 'trace', M = s.v === 'metrics';
      const sp = [['Checkout page', 0, tot, ''], ['Payment service', 90, tot - 160, ''], ['Fraud check', 160, tot - 260, ''], ['Read the account', 190, 60, ''], ['Search past orders', 250, q + 20, 'full table scan']], k = 8.6 / 4400;
      const nodes = T ? sp.map(([t, a, l, sub], i) => N('span', 'sp' + i, 0.4 + a * k, -2.0 + i * 0.95, { q: Math.max(0.14, l * k), f: i === 4 ? 1 : 0, pad: false, tap: () => put({ pick: i }), label: t, sub: '', hot: i === 4, lab: [-24, 12, 'end'] }))
        : M ? Array.from({ length: 12 }, (_, i) => { const on = i >= 7, v = on ? 34 + (tot / 4400) * 120 : 30 + ((i * 7) % 5) * 3; return N('step', 'mm' + i, 0.5 + i * 0.82, 0, { ax: 0.3, ay: 0.42, n: v, f: on && bad ? 1 : 0, label: i === 0 ? '13:30' : i === 7 ? '14:05 deploy' : i === 11 ? '14:25' : '', lab: [-26, 24, 'end'] }); })
        : [['INFO', 'cart loaded'], ['INFO', 'fraud check started'], [bad ? 'WARN' : 'INFO', bad ? 'query took ' + (q / 1000).toFixed(1) + ' s, scanned 2,000,000 rows' : 'query took ' + q + ' ms'], ['INFO', 'fraud check passed'], ['INFO', 'order placed']].map(([l, t], i) => N('doc', 'lg' + i, 2.1 + i * 1.5, 1.5, { s: 1.45, f: i === 2 && bad ? 1 : 0, pad: false, label: i === 2 ? l + '  ' + t : '', sub: i === 2 ? 'trace 7f3a' : '', hot: i === 2, lab: [-236, 106, 'start'] })).concat([N('grid', 'all', 4.6, -2.2, { grid: [18, 6], gap: 0.42, ch: 8, pick: [15, 34, 52, 71, 93], pad: false, label: '48,000 lines in that minute', sub: '5 carry this trace ID', lab: [36, -76, 'start'] })]);
      const ins = M ? this.bars('Error budget spent in 1 h', [{ v: 0.07, l: '0.14%', t: 'normal' }, { v: bad ? 1 : 0.07, l: bad ? '2%' : '0.14%', t: 'now', hot: true }]) : null, pk = sp[s.pick] || sp[4];
      return { title: T ? 'Where did the time go?' : M ? 'Something is wrong' : 'What exactly happened?', cam: T ? [62, 34] : M ? [4, 30] : [2, 6], nodes, roads: [], flows: [], inset: ins,
        base: T ? [{ c: 'cur', d: (K) => [0, 1000, 2000, 3000, 4000].map((ms) => K.pl([K.P(0.4 + ms * k, -2.6), K.P(0.4 + ms * k, 2.5)])).join(' ') }] : [], air: M ? [{ c: 'cur', p: [[0, 0.5, 60], [9.8, 0.5, 60]] }] : [],
        flags: T ? [{ p: [q > 1500 ? 0.4 + (250 + q / 2) * k : 1.75 + (270 + q) * k, 1.8, q > 1500 ? 14 : 0], t: (q / 1000).toFixed(1) + ' s here', up: 0 }] : M && bad ? [{ at: 'mm9', t: 'Alert: checkout is slow', up: 4 }] : [],
        reads: T ? [['Checkout took', (tot / 1000).toFixed(1) + ' s', bad], [pk[0], pk[2] >= 1000 ? (pk[2] / 1000).toFixed(1) + ' s' : pk[2] + ' ms'], ['Steps recorded', '5']] : M ? [['Average', '240 ms'], ['Slowest 1%', (tot / 1000).toFixed(1) + ' s', bad], ['Budget burning', burn + '×', bad]] : [['Lines for this request', '5'], ['Lines in that minute', '48,000'], ['Found by', 'trace 7f3a']],
        cap: T ? (bad ? 'One slow request, laid out in time. The page, payments and fraud are all just waiting for one query.' : 'Every step is short now. Drag the slider and see which bar grows.') : M ? (bad ? 'The average looks fine, but 1 shopper in 100 waits ' + (tot / 1000).toFixed(1) + ' s. The metric tells you that something broke, and when.' : 'All bars are under the line, so nobody gets woken up.') : bad ? 'The trace ID picks 5 lines out of 48,000, and one says why: the new query reads two million rows.' : 'Every line carries the same trace ID, so you can follow one request through every service.',
        note: 'The same incident, seen three ways. The dashed line in Metrics is the 1 second target.',
        ctl: [c.seg('Look at', 'v', [['metrics', 'Metrics'], ['trace', 'Trace'], ['logs', 'Logs']]), c.range('The slow query', 'slow', 0, 4000, 200, (v) => (v / 1000).toFixed(1) + ' s')] };
    } };
}

/* ---------- 19 Authentication ---------- */
m_authn() {
  return { s: { how: 'pw', atk: 'leak', short: false },
    tp: [{ how: 'otp', atk: 'leak' }, { how: 'otp', atk: 'cookie' }, { how: 'otp', atk: 'phish' }, null],
    f: (s, c) => {
      const N = this.nd.bind(this), gates = s.how === 'pw' ? ['Password'] : s.how === 'otp' ? ['Password', 'Code'] : ['Passkey'], X = s.how === 'otp' ? [3.3, 5.5] : [4.4], cookie = s.atk === 'cookie';
      const beat = gates.map((g) => (cookie ? false : g === 'Password' ? true : g === 'Code' ? s.atk === 'phish' : false)), stop = cookie ? -1 : beat.indexOf(false), inn = cookie ? !s.short : stop < 0, ax = cookie ? (s.short ? 6.9 : 8) : inn ? 8 : X[stop] - 0.75, Y = -1.05, A = 1.35;
      return { title: 'Who is really at the door?', cam: [42, 8],
        nodes: [N('users', 'me', 0.2, Y, { n: 1, s: 1.35, label: 'You', lab: [-26, 6, 'end'], pad: false }), N('users', 'bad', 0.2, A, { n: 1, s: 1.35, hi: 1, label: 'Attacker', sub: { leak: 'has your password', phish: 'runs a fake login page', cookie: 'stole your session' }[s.atk], lab: [-26, 6, 'end'], pad: false }),
          ...gates.flatMap((g, i) => [N('wall', 'g' + i, X[i], Y, { a: 1.1, h: 74, f: 1, label: g, lab: [30, -92, 'middle'] }), N('wall', 'h' + i, X[i], A, { a: 1.1, h: 74, f: beat[i] ? 1 : 0, up: 0.01 })]),
          N('unit', 'app', 8.9, 0.15, { n: 2, s: 1.25, f: inn ? 0.999 : 0.12, label: 'Your account', sub: inn ? 'someone else is in' : 'safe', hot: inn, ring: inn, lab: [70, -18, 'start'] }), ...(cookie && s.short ? [N('dark', 'chk', 7.1, 3.1, { g: 'lock', s: 0.8, label: 'Session ended', lab: [30, 20, 'start'] })] : [])],
        roads: [{ p: [[0.2, Y], [7.1, Y], [7.1, -0.2], [8.9, -0.2]] }, ...(cookie ? [] : [{ p: inn ? [[0.2, A], [7.1, A], [7.1, 0.5], [8.9, 0.5]] : [[0.2, A], [X[stop], A]] }]), ...(cookie ? [{ p: [[0.2, A], [1.7, A], [1.7, 3.1], [s.short ? 7.1 : 8.9, 3.1], ...(s.short ? [] : [[8.9, 0.15]])] }] : [])],
        flows: [{ p: [[0.2, Y], [7.1, Y], [7.1, -0.2], [8.9, -0.2]], load: 1 }, { p: cookie ? [[0.2, A], [1.7, A], [1.7, 3.1], [s.short ? 7.1 : 8.9, 3.1], ...(s.short ? [] : [[8.9, 0.15]])] : inn ? [[0.2, A], [7.1, A], [7.1, 0.5], [8.9, 0.5]] : [[0.2, A], [X[stop], A]], load: 1 }],
        flags: [stop >= 0 ? { at: 'h' + stop, t: 'Stopped here', up: 2 } : inn ? { at: 'app', t: 'Attacker is in', up: 2 } : { at: 'chk', t: 'Stopped here', up: 2 }],
        reads: [['You', 'In'], ['Attacker', inn ? 'In' : 'Stopped', inn], ['What you type', s.how === 'pw' ? 'A password' : s.how === 'otp' ? 'Password + code' : 'Nothing']],
        cap: cookie ? (s.short ? 'Short sessions that the server can end turn a stolen one into a few useful minutes, not weeks.' : 'A stolen session walks around every login check, because the login already happened. MFA does not help here.') : s.how === 'pk' ? (s.atk === 'phish' ? 'A passkey only answers the real website’s address, so the fake page gets nothing it can use.' : 'There is no password to steal. The site keeps only a public key, and that is useless to a thief.') : s.how === 'otp' ? (s.atk === 'phish' ? 'You type both into the fake page, and it passes them on within seconds. Codes can be phished too.' : 'The password alone is not enough now. The attacker does not have your phone.') : s.atk === 'leak' ? 'One leaked password, often from another site, and the attacker is you.' : 'The fake page looks right, you type your password, and the attacker uses it at once.',
        ctl: [c.seg('You log in with', 'how', [['pw', 'Password'], ['otp', 'Password + code'], ['pk', 'Passkey']], true), c.seg('The attack', 'atk', [['leak', 'Leaked password'], ['phish', 'Fake login page'], ['cookie', 'Stolen session']], true), cookie ? c.sw('Short sessions you can end', 'short') : null] };
    } };
}

/* ---------- 20 Authorization ---------- */
m_authz() {
  const D = [[41, 'yours', 0], [42, 'a teammate’s', 0], [57, 'their order', 1], [58, 'their order', 1]];
  return { s: { id: 0, act: 'read', role: 'viewer', chk: true },
    tp: [{ id: 1, act: 'delete', role: 'viewer' }, { id: 1, act: 'read', role: 'editor' }, { id: 2, act: 'read', chk: false }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), d = D[s.id], ten = d[2] === 0, own = s.id === 0, can = s.act === 'read' || s.role === 'editor', ok = !s.chk || (ten && can), should = ten && can, leak = ok && !should, P = [[6.6, 1.5], [8.2, 1.5], [6.9, -3.0], [8.5, -3.0]], to = P[s.id];
      return { title: 'GET /orders/' + d[0], cam: [-16, 3],
        nodes: [N('users', 'me', 0, 0, { n: 1, s: 1.5, label: 'You, at Acme', sub: 'logged in as ' + s.role, lab: [-26, 48, 'middle'] }), N('dark', 'pdp', 3.2, 0, { g: s.chk ? 'lock' : '', s: 1.2, label: s.chk ? 'The check' : 'No check', sub: s.chk ? 'who, what, which, when' : 'only “are you logged in?”', hot: !s.chk, lab: [6, -70, 'middle'] }),
          N('slab', 'ta', 7.4, 1.5, { ax: 1.75, ay: 1.05, h: 12, label: 'Acme', sub: 'your company', lab: [-70, 62, 'end'] }), N('slab', 'tb', 7.7, -3.0, { ax: 1.75, ay: 1.05, h: 12, lit: leak && !ten, label: 'Globex', sub: 'another company', lab: [62, 62, 'start'] }),
          ...D.map(([n, t], i) => N('box', 'o' + i, P[i][0], P[i][1], { a: 0.5, h: 28, f: i === s.id && ok ? 1 : 0, no: String(n), pad: false, tap: () => put({ id: i }), hot: i === s.id }))],
        roads: [{ p: [[0, 0], [3.2, 0]] }, { p: [[3.2, 0], [5.2, 0], [5.2, to[1]], [to[0] - 0.4, to[1]]], k: ok ? undefined : 'off' }], flows: [{ p: [[0.7, 0], [2.5, 0]], load: 1.4 }, ...(ok ? [{ p: [[3.9, 0], [5.2, 0], [5.2, to[1]], [to[0] - 0.6, to[1]]], load: 0.9 }] : [])],
        flags: [ok ? { at: 'o' + s.id, t: leak ? '200 OK. It should not be.' : '200 OK', up: 2 } : { at: 'pdp', t: ten ? '403 Forbidden' : '404 Not found', dx: 70, up: -16 }],
        reads: [['Same company?', s.chk ? (ten ? 'Yes' : 'No') : 'Not asked', s.chk ? !ten : true], ['Role allows it?', s.chk ? (can ? 'Yes' : 'No') : 'Not asked', s.chk ? !can : true], ['Result', ok ? 'Allowed' : 'Blocked', leak]],
        cap: leak ? (ten ? 'The button was hidden, but the server never checked the role. Anyone who sends the request can do it.' : 'You changed 41 to ' + d[0] + ' in the address and got another company’s order. This bug is called IDOR, and it is everywhere.') : !ok ? (ten ? 'You are allowed to see it, but a viewer may not delete. The server says no, not only the button.' : 'The order exists, but not for you. Saying “not found” does not even admit that.') : 'You are logged in, it is your company’s order, and your role covers this. All parts of the question say yes.',
        note: 'Click any order to ask for it. You belong to Acme.',
        ctl: [c.seg('Your role', 'role', [['viewer', 'Viewer'], ['editor', 'Editor']], true), c.seg('You try to', 'act', [['read', 'Read'], ['delete', 'Delete']], true), c.sw('Check every order', 'chk')] };
    } };
}

/* ---------- 21 Encryption and Secrets ---------- */
m_enc() {
  return { s: { k: 2, thief: true, rot: 0 },
    tp: [{ k: 0, thief: true }, { k: 2, thief: true }, { k: 1, thief: true }, { k: 2, thief: false, rot: 1 }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), can = s.thief ? (s.k === 2 ? 0 : 1) : 0, D = [6.3, 0.6], wrap = s.k === 2;
      return { title: s.k === 0 ? 'Written in the open' : s.k === 1 ? 'Locked, with the key beside it' : 'A key locked by a key', cam: [14, 22],
        nodes: [N('slab', 'disk', D[0] + 0.3, D[1], { ax: 2.5, ay: 1.7, h: 14, lit: can > 0, label: 'Your storage', sub: s.thief ? 'copied by a thief' : 'on disk', hot: s.thief, lab: [170, 14, 'start'] }), N('block', 'data', D[0] - 0.7, D[1], { q: 0.92, n: 62, ink: s.k > 0, g: 'lock', f: can ? 0.999 : 0, no: s.k ? null : 'orders', pad: false, label: s.k ? 'Data, encrypted' : 'Data, readable', sub: '1 TB', lab: [84, -92, 'start'] }),
          ...(s.k ? [N('box', 'dk', D[0] + 1.7, D[1], { a: 0.3, h: 20, f: 1, pad: false, up: 0.1, label: wrap ? 'Data key, locked' : 'Data key', sub: '32 bytes', lab: [62, 50, 'start'], from: [2.6, -2.6, 40] })] : []), ...(wrap ? [N('box', 'shell', D[0] + 1.7, D[1], { a: 0.52, h: 34, ghost: true, pad: false, up: -0.1 })] : []),
          ...(s.k ? [N('cyl', 'kms', 2.0, -2.2, { n: 1.7, s: 1, f: wrap ? 0.3 : 0, label: 'Key service (KMS)', sub: wrap ? 'master key v' + (s.rot + 1) + ' never leaves' : 'not used yet', lab: [62, -50, 'start'] }), N('dark', 'mk', 2.0, -2.2, { g: 'key', s: 0.62, z: 54, pad: false, up: 0.4 })] : []),
          ...(s.thief ? [N('users', 'th', 5.6, 4.2, { n: 1, s: 1.4, hi: can ? 1 : 0, label: 'Thief', sub: can ? 'reads everything' : 'sees noise', hot: can > 0, lab: [-24, 8, 'end'] })] : []), N('unit', 'app', 0.6, 1.1, { n: 1, s: 1, f: 0.2, label: 'App', lab: [-34, 48, 'middle'] })],
        roads: [{ p: [[0.6, 1.1], [5.6, 1.1]] }, ...(s.k ? [{ k: wrap ? 'later' : 'off', p: [[0.6, 1.1], [0.6, -2.2], [2, -2.2]] }] : []), ...(wrap ? [{ k: 'later', p: [[2, -2.2], [8, -2.2], [8, 0.6]] }] : []), ...(s.thief ? [{ k: 'wire is-on', p: [[5.6, 0.6], [5.6, 4.2]] }] : [])], flows: [{ p: [[0.6, 1.1], [5.6, 1.1]], load: 1.2 }],
        flags: s.rot && wrap ? [{ at: 'mk', t: 'New master key', up: 4 }] : [],
        reads: [['The thief can read', !s.thief ? '–' : can ? 'Everything' : 'Nothing', can > 0], ['Key kept', s.k === 0 ? 'No key' : s.k === 1 ? 'Next to the data' : 'Apart from the data', s.k === 1], s.rot && wrap ? ['Re-encrypted', '32 bytes'] : ['To change the key', s.k === 0 ? '–' : s.k === 1 ? 'Redo 1 TB' : 'Redo 32 bytes', s.k === 1]],
        cap: s.rot && wrap ? 'The master key changed. Only the small key was locked again. The 1 TB of data did not move.' : s.k === 0 ? 'Whoever copies the disk, or finds an old backup, reads every order.' : s.k === 1 ? 'Encrypted, but the key sits next to it. The same mistake as a password committed to Git.' : 'The data is locked with a small key, and that key is locked by a master key that never leaves the key service.',
        ctl: [c.seg('Protection', 'k', [[0, 'None'], [1, 'Encrypt it'], [2, 'Lock the key too']], true), c.sw('A thief copies the disk', 'thief'), s.k === 2 ? c.btn('Change the master key', () => put({ rot: s.rot + 1, thief: false })) : null] };
    } };
}

/* ---------- 22 Testing ---------- */
m_test() {
  const SH = { pyr: [1000, 150, 10], honey: [250, 400, 10], cone: [80, 40, 160] }, BUG = { logic: ['a wrong sum', 0], wiring: ['a wrong SQL query', 1], journey: ['a broken checkout', 2], load: ['it breaks at 10× traffic', 3] };
  return { s: { sh: 'pyr', bug: 'logic' },
    tp: [{ sh: 'pyr', bug: 'logic' }, { sh: 'honey', bug: 'wiring' }, { sh: 'pyr', bug: 'journey' }, { sh: 'pyr', bug: 'load' }],
    f: (s, c) => {
      const N = this.nd.bind(this), n = SH[s.sh], need = BUG[s.bug][1], able = [n[0] >= 200, n[1] >= 100, true], at = need > 2 ? 3 : [0, 1, 2].find((i) => i >= need && able[i]), secs = n[0] * 0.02 + n[1] * 1 + n[2] * 45, mins = Math.max(1, Math.round(secs / 60)), flaky = 1 - Math.pow(0.99, n[2]), R = (k) => 0.52 + Math.sqrt(k) * 0.064, H = [52, 46, 42], Z = [0, 52, 98], names = ['Unit tests', 'Integration tests', 'End-to-end tests'], how = ['milliseconds each', 'a second each', 'nearly a minute each'], C0 = [4.7, 0.7];
      return { title: { pyr: 'The pyramid', honey: 'The honeycomb', cone: 'The ice-cream cone' }[s.sh], cam: [-58, 60],
        nodes: [...n.map((k, i) => N('block', 'l' + i, C0[0], C0[1], { q: R(k), n: H[i], z: Z[i], f: at === i ? 1 : 0, pad: false, up: i * 0.3, label: names[i], sub: this.num(k) + ', ' + how[i], hot: at === i, lz: 0, lab: [R(k) * 76.2 + 12, -H[i] / 2 + 4, 'start'] })), N('tok', 'bug', at === 3 ? 0.9 : C0[0] - R(n[at]) - 0.75, at === 3 ? 3.6 : C0[1] + R(n[at]) + 0.05, { s: 1.3, z: at === 3 ? 0 : Z[at] + 8, up: 3, label: at === 3 ? 'Your users' : '', sub: at === 3 ? 'find it for you' : '', hot: true, lab: [28, 10, 'start'] })],
        roads: [], flows: [], flags: [{ at: 'bug', t: at === 3 ? 'Missed' : 'Caught here', up: 2 }],
        reads: [['Bug found after', at === 3 ? 'Release' : at === 0 ? '20 s' : at === 1 ? '3 min' : mins + ' min', at > 1], ['Whole run', mins >= 60 ? (mins / 60).toFixed(1) + ' h' : mins + ' min', mins > 30], ['Fails for no reason', this.pc(flaky), flaky > 0.3]],
        cap: at === 3 ? 'None of these tests send heavy traffic, so nobody notices until launch day. Load tests and slow rollouts catch this one.' : at > need ? 'A small bug should fail a small test. Here only the slow end-to-end tests see it, ' + mins + ' minutes later.' : s.sh === 'cone' ? 'It gets caught, but ' + n[2] + ' slow tests mean a run of ' + (mins / 60).toFixed(1) + ' hours, and most runs fail for no real reason.' : at === 0 ? 'A unit test fails within seconds and points at the exact function. That is why you want many of them.' : at === 1 ? 'Only a test that talks to a real database can see a wrong query. A faked one would have passed.' : 'Each part works alone, but the journey does not. That is the job of a few careful end-to-end tests.',
        note: 'Assumes each end-to-end test fails by chance 1% of the time.',
        ctl: [c.seg('Your tests', 'sh', [['pyr', 'Pyramid'], ['honey', 'Honeycomb'], ['cone', 'Ice-cream cone']], true), c.seg('The bug', 'bug', [['logic', 'Wrong sum'], ['wiring', 'Wrong query'], ['journey', 'Broken checkout'], ['load', 'Slow under load']], true)] };
    } };
}

/* ---------- 23 CI/CD and Deployments ---------- */
m_cicd() {
  const ST = { roll: [0, 0.2, 0.5, 0.8, 1], bg: [0, 0, 0, 0, 1], can: [0, 0.05, 0.25, 0.5, 1] };
  return { s: { how: 'can', p: 1, bug: false, flag: false }, s0: { how: 'can', p: 1 },
    tp: [{ how: 'roll', p: 0 }, { how: 'can', p: 3, bug: true }, { how: 'bg', p: 4, bug: true, flag: true }, null],
    f: (s, c) => {
      const N = this.nd.bind(this), halt = s.how === 'can' && s.bug && !s.flag && s.p > 1, p = halt ? 1 : s.p, sh = ST[s.how][p], bg = s.how === 'bg', nNew = bg ? (p > 0 ? 5 : 0) : s.how === 'can' ? Math.max(p ? 1 : 0, Math.round(sh * 10)) : Math.round(sh * 10), hit = s.bug && !s.flag ? sh : 0, X = [6.3, 8.1], ys = this.rows(5, 1.34);
      const isNew = (i) => (bg ? i >= 5 && p > 0 : i >= 10 - nNew), live = (i) => (bg ? (sh === 1 ? i >= 5 : i < 5) : true);
      const undo = s.flag ? 'Seconds, a switch' : bg ? 'Seconds' : s.how === 'can' ? 'Automatic' : '8 min';
      return { title: { roll: 'Rolling: a few at a time', bg: 'Blue/green: all at once', can: 'Canary: a few users first' }[s.how], cam: [-4, 16],
        nodes: [N('users', 'u', -0.6, 0, { n: 6, hi: Math.round(hit * 6 + (hit ? 0.49 : 0)), label: 'Users', sub: hit ? this.pc(hit) + ' see errors' : '', hot: hit > 0, lab: [-24, 50, 'middle'] }), N('dark', 'lb', 2.3, 0, { g: 'split', label: 'Load balancer', sub: this.pc(sh) + ' to version 2', lab: [-2, -54, 'start'] }),
          ...Array.from({ length: 10 }, (_, i) => N('unit', 'v' + i, X[i < 5 ? 0 : 1], ys[i % 5], { n: 1, s: 0.86, pad: false, f: isNew(i) ? (p || s.p ? 0.999 : 0) : 0, no: isNew(i) ? 'v2' : 'v1', ghost: bg && p === 0 && i >= 5, label: i === 9 ? (bg ? 'New set' : '') : i === 0 ? '' : '', lab: [44, 10, 'start'] })).map((q, i) => (bg && p === 0 && i >= 5 ? { ...q, no: null } : q))],
        roads: [{ p: [[-0.6, 0], [2.3, 0]] }, { p: [[2.3, 0], [4.8, 0]] }, { p: [[4.8, ys[0]], [4.8, ys[4]]] }, ...ys.map((y) => ({ p: [[4.8, y], [X[0], y]] }))],
        flows: [{ p: [[0.5, 0], [1.6, 0]], load: 3 }, ...ys.map((y, i) => ({ p: [[3, 0], [4.8, 0], [4.8, y], [5.7, y]], load: live(i) || live(i + 5) ? 0.6 : 0.1 }))],
        flags: halt ? [{ at: 'v9', t: 'Stopped at 5%', up: 4 }] : [],
        reads: [['On version 2', this.pc(sh)], ['Users hit by the bug', this.pc(hit), hit > 0], ['Undo takes', undo, undo === '8 min' && s.bug]],
        cap: s.flag && s.bug ? 'Version 2 is live, but the new feature is switched off, so nobody meets the bug. Deploying is not releasing.' : halt ? 'Errors rose for the first 5% of users, so the rollout stopped itself and went back. 95% never knew.' : s.bug && hit ? (bg ? 'Everyone switched at once, so everyone meets the bug. Switching back takes seconds.' : s.how === 'roll' ? this.pc(hit) + ' of users are on the broken version, and undoing it means replacing those servers again.' : 'Only a few users meet the bug while you watch the error rate.') : bg ? (p === 0 ? 'Ten servers in total, five in use. The new set does not exist yet.' : sh ? 'The switch is done. The old set stays ready in case you need to go back.' : 'The new set is running and tested, but no user is on it yet. You pay for both.') : s.how === 'roll' ? 'Servers are replaced a few at a time, so old and new run side by side. They must understand the same data.' : 'A small share of users goes first. If their error rate stays normal, more follow.',
        ctl: [c.seg('Release by', 'how', [['roll', 'Rolling'], ['bg', 'Blue/green'], ['can', 'Canary']], true), c.range('Rollout', 'p', 0, 4, 1, () => this.pc(sh)), c.sw('Version 2 has a bug', 'bug'), c.sw('Hide it behind a flag', 'flag')] };
    } };
}

/* ---------- 24 Design Interviews ---------- */
m_iv() {
  const SYS = {
    url: ['URL Shortener', ['One server, one table. Fine for 40 new links a second.', 'Codes must be unique and never lost, so the database is a real one, keyed by the short code.', '4,000 redirects a second and 99.99% uptime, so several servers behind one address.', 'A few links get most of the clicks. Redis answers those from memory.', 'A viral link gets 100,000 clicks a second. The edge answers close to each user.', 'Counting clicks must never slow a redirect, so clicks go into a queue and get counted later.', 'Someone creates a million links by script. A limit for each account stops that at the door.']],
    chat: ['Chat Messaging', ['Two people, one server. It works until one of them connects somewhere else.', 'Save first, then deliver. “Sent” means the message is in the database.', 'Millions of open connections, so many gateways, each holding its share.', 'Who is online, and on which gateway? That changes every second, so it lives in memory.', 'Photos and video come from the edge, not from the chat servers.', 'Group messages and phone notifications go through a queue, so sending stays quick.', 'One noisy bot must not slow the room, so limit messages for each user.']],
    tix: ['Ticket Flash Sale', ['5 million fans, 50,000 seats, one server. It lasts about a second.', 'Never sell a seat twice. One conditional update in the database decides who gets it.', 'More servers take the clicks, but the seats still live in one place.', 'The seat map is read far more than it changes, so everyone reads a cached copy.', 'The waiting page is static. The edge serves it to millions.', 'Payment is slow and can fail, so it runs from a queue while your seat is held.', 'The waiting room lets in only as many people as checkout can handle.']]
  };
  const PART = [['A service', '07'], ['Database', '03'], ['Load balancing', '02'], ['Cache', '04'], ['CDN', '05'], ['Queue', '10'], ['Rate limit', '16']];
  return { s: { sys: 'url', k: 6 },
    tp: [{ sys: 'url' }, { sys: 'chat' }, { sys: 'tix' }],
    f: (s, c, put) => {
      const N = this.nd.bind(this), k = s.k, S = SYS[s.sys], on = (i) => i === k, ys = k >= 2 ? this.rows(3, 1.5) : [0], sx = 5.7, F = (i) => (on(i) ? 1 : 0), last = k === 6 ? 'rl' : ['s0', 'db', 'lb', 'ca', 'cdn', 'q', 'rl'][k];
      return { title: S[0] + ', piece by piece', cam: [10, 4],
        nodes: [N('users', 'u', -1.1, 0, { n: 6, label: 'Users', lab: [-24, 50, 'middle'] }), ...(k >= 4 ? [N('dark', 'cdn', 0.95, 0, { g: 'fan', s: 0.86, lit: on(4), label: 'CDN', lab: [2, -46, 'middle'] })] : []), ...(k >= 6 ? [N('wall', 'rl', 2.3, 0, { a: 0.62, h: 56, f: 1, label: 'Limit', lab: [14, -74, 'middle'] })] : []), ...(k >= 2 ? [N('dark', 'lb', 3.75, 0, { g: 'split', s: 0.86, lit: on(2), label: 'Balancer', lab: [-12, 42, 'end'] })] : []),
          ...ys.map((y, i) => N('unit', 's' + i, sx, y, { n: 1, s: 0.92, f: k === 0 ? 1 : 0.35, pad: false, from: [sx, 0], label: i === 0 ? (ys.length > 1 ? 'Services' : 'Service') : '', lab: ys.length > 1 ? [0, -46, 'middle'] : [-34, 48, 'middle'] })),
          ...(k >= 1 ? [N('cyl', 'db', 9.1, 0, { n: 2, s: 0.95, f: on(1) ? 0.999 : k >= 3 ? 0.25 : 0.7, label: 'Database', lab: [56, -36, 'start'], lit: on(1) })] : []), ...(k >= 3 ? [N('box', 'ca', 7.5, -2.9, { a: 0.52, h: 30, f: on(3) ? 1 : 0.6, label: 'Cache', lab: [40, -6, 'start'], lit: on(3) })] : []), ...(k >= 5 ? [N('tray', 'q', 7.0, 2.75, { len: 1.0, cells: 6, q: 4, label: 'Queue', lab: [-54, 14, 'end'] }), N('unit', 'wk', 9.0, 2.75, { n: 1, s: 0.8, f: 0.4, pad: false, label: 'Worker', lab: [38, 6, 'start'] })] : [])],
        roads: [{ p: [[-1.1, 0], [sx, 0]] }, ...ys.filter((y) => y).map((y) => ({ p: [[3.75, 0], [4.75, 0], [4.75, y], [sx, y]] })), ...(k >= 1 ? ys.map((y) => ({ p: y ? [[sx, y], [7.2, y], [7.2, 0], [9.1, 0]] : [[sx, 0], [9.1, 0]] })) : []), ...(k >= 3 ? [{ p: [[sx, ys[0]], [7.2, ys[0]], [7.2, -2.9], [7.5, -2.9]] }] : []), ...(k >= 5 ? [{ p: [[sx, ys[2]], [7.2, ys[2]], [7.2, 2.75]] }, { p: [[7, 2.75], [9, 2.75]] }] : [])],
        flows: [{ p: [[-1.1, 0], [k >= 2 ? 3.75 : sx, 0]], load: 1.8 }, ...(k >= 2 ? ys.map((y) => ({ p: y ? [[3.75, 0], [4.75, 0], [4.75, y], [sx, y]] : [[3.75, 0], [sx, 0]], load: 0.6 })) : []), ...(k >= 1 ? ys.map((y) => ({ p: y ? [[sx, y], [7.2, y], [7.2, 0], [9.1, 0]] : [[sx, 0], [9.1, 0]], load: k >= 3 ? 0.3 : 1.8 / ys.length })) : []), ...(k >= 3 ? [{ p: [[sx, ys[0]], [7.2, ys[0]], [7.2, -2.9], [7.5, -2.9]], load: 0.6 }] : []), ...(k >= 5 ? [{ p: [[sx, ys[2]], [7.2, ys[2]], [7.2, 2.75]], load: 0.6 }, { p: [[7, 2.75], [9, 2.75]], load: 0.6 }] : [])],
        flags: [{ at: last, t: 'From module ' + PART[k][1], up: k === 6 ? 24 : k === 4 ? 32 : 4 }],
        reads: [['Step', k + 1 + ' of 7'], ['You add', PART[k][0], true], ['You learned it in', 'Module ' + PART[k][1]]], cap: S[1][k], note: 'Every interview is built from parts you already know. The flag shows where each one was taught.',
        ctl: [c.seg('Interview', 'sys', [['url', 'URL shortener'], ['chat', 'Chat'], ['tix', 'Ticket sale']]), c.btn('Back', () => put({ k: Math.max(0, k - 1) })), c.btn('Add the next part', () => put({ k: k >= 6 ? 0 : k + 1 }), true), c.range('Build', 'k', 0, 6, 1, (v) => v + 1 + '/7')] };
    } };
}

/* ---------- 01 Scaling, for the home page only ---------- */
m_scale() {
  return { s: {}, f: () => { const N = this.nd.bind(this), ys = this.rows(3, 1.6); return { title: 'Scaling', cam: [4, 6], nodes: [N('users', 'u', 0, 0, { n: 6 }), N('dark', 'lb', 3, 0, { g: 'split' }), ...ys.map((y, i) => N('unit', 's' + i, 5.8, y, { n: 1 + i % 2, s: 1.05, f: 0.6 })), N('cyl', 'db', 9.2, 0, { n: 3, f: 0.7 })], roads: [{ p: [[0, 0], [9.2, 0]] }, { p: [[4.5, ys[0]], [4.5, ys[2]]] }, { p: [[7.2, ys[0]], [7.2, ys[2]]] }, ...ys.map((y) => ({ p: [[4.5, y], [7.2, y]] }))], flows: [{ p: [[1, 0], [2.4, 0]], load: 2 }, { p: [[7.2, 0], [8, 0]], load: 2 }], reads: [], cap: '', ctl: [] }; } };
}

topics() { return this.all || (this.all = { lb: this.m_lb(), db: this.m_db(), cache: this.m_cache(), cdn: this.m_cdn(), cap: this.m_cap(), mono: this.m_mono(), disc: this.m_disc(), api: this.m_api(), queue: this.m_queue(), pubsub: this.m_pubsub(), batch: this.m_batch(), rt: this.m_rt(), less: this.m_less(), fail: this.m_fail(), rate: this.m_rate(), retry: this.m_retry(), obs: this.m_obs(), authn: this.m_authn(), authz: this.m_authz(), enc: this.m_enc(), test: this.m_test(), cicd: this.m_cicd(), iv: this.m_iv(), scale: this.m_scale() }); }
}
