/* eslint-disable */
// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// so the next design drop diffs cleanly.
import { EngineLogic as Engine } from './engineLogic'

/*
 * The Scaling Fundamentals scene, from docs/Design's Stage: one picture for all
 * seven Steps, with its own controls, readouts and inset chart for each.
 */
export abstract class StageLogic<P = any, S = any> extends Engine<P, S> {
state = { load: 3, add: false, pct: 'p99', calls: 50, rps: 1000, appU: 3, dbU: 1, loop: 0, n: 4, down: false, dead: [], sit: 0, picks: {} };


get g() { return this.K; }

tape = (() => {
  const a = [];
  for (let i = 1; i <= 50; i++) a.push(22 + (18 * (i - 1)) / 49);
  for (let i = 1; i <= 45; i++) a.push(41 + 79 * Math.pow((i - 1) / 44, 1.26));
  return a.concat([150, 210, 300, 450, 900]);
})();

stepNo() { return Math.min(7, Math.max(1, Number(this.props.step ?? 1) || 1)); }
ms(v) { return v == null ? 'Climbing' : Math.round(v) + ' ms'; }

loops() {
  const lat = (a, d) => 10 / (1 - a) + 20 / (1 - d);
  const mk = (ph, L, na, nd, hot, btn, cap) => { const ra = (0.55 * L) / na, rd = (0.95 * L) / 3 / nd; return { ph, L, na, nd, hot, btn, cap, ra, rd, lat: lat(ra, rd) }; };
  return [
    mk(0, 3, 3, 1, '', 'Find the bottleneck', 'Measure first. Latency is up and requests are failing, so something is saturated.'),
    mk(1, 3, 3, 1, 'db', 'Fix that one', 'The database is at 95%. That is the one thing to fix, and nothing else.'),
    mk(2, 3, 3, 2, 'db', 'Measure again', 'One more database unit. The queue drains and latency drops.'),
    mk(0, 5, 3, 2, '', 'Find the bottleneck', 'Traffic grew, so measure again. The numbers have moved.'),
    mk(1, 5, 3, 2, 'app', 'Fix that one', 'Same method, new answer: the app tier is now the first thing to saturate.'),
    mk(2, 5, 5, 2, 'app', 'Measure again', 'Two more app units. The database was not touched this time.'),
    mk(0, 6, 5, 2, '', 'Find the bottleneck', 'More traffic, one more measurement.'),
    mk(1, 6, 5, 2, 'db', 'Fix that one', 'Back to the database. The bottleneck keeps moving, which is why this is a loop.'),
    mk(2, 6, 5, 3, 'db', 'Start over', 'Calm again, until traffic grows. Scaling is a loop, not a design you finish once.')
  ];
}

sits() {
  return [
    { t: 'CPU or memory on one box', s: 'And far from the largest size.', right: 'up', now: { n: 2, ra: 0.9, nd: 3, rd: 0.4, L: 6 }, up: { n: 4, ra: 0.45, nd: 3, rd: 0.4, L: 6 }, no: { n: 2, ra: 0.9, nd: 3, rd: 0.4, L: 6 },
      line: [[0, 1.8], [1, 1.8]], good: 'Right. One saturated box with room to grow: resize it and move on.', bad: 'Here a bigger instance is the right call. The box is the bottleneck and it is far from the largest size.' },
    { t: 'Need relief this week', s: 'Load is up and the team has days, not months.', right: 'up', now: { n: 1, ra: 1.2, nd: 3, rd: 0.35, L: 4 }, up: { n: 3, ra: 0.4, nd: 3, rd: 0.35, L: 4 }, no: { n: 1, ra: 1.2, nd: 3, rd: 0.35, L: 4 },
      line: [[0, 0.5], [0.5, 0.9], [1, 1.25]], good: 'Right. Vertical is the quick, simple move. Buy time now, redesign later.', bad: 'A redesign takes longer than a week. Scale up now and plan the rest after.' },
    { t: 'Bottleneck elsewhere', s: 'A database, a lock, a downstream API.', right: 'no', now: { n: 3, ra: 0.2, nd: 1, rd: 0.95, L: 3 }, up: { n: 6, ra: 0.1, nd: 1, rd: 0.95, L: 3 }, no: { n: 3, ra: 0.2, nd: 2, rd: 0.48, L: 3 },
      line: [[0, 0.6], [1, 0.6]], good: 'Right. The app box was idle. Relieve the thing that is actually saturated.', bad: 'Look at the database: still 95%. A bigger app box only waits faster.' },
    { t: 'Single point of failure', s: 'The box went down and took the service with it.', right: 'no', now: { n: 3, ra: 0, nd: 3, rd: 0, L: 4, down: true }, up: { n: 6, ra: 0, nd: 3, rd: 0, L: 4, down: true }, no: { n: 3, ra: 0.6, nd: 3, rd: 0.4, L: 4, lb: 1, dead: [2] },
      line: [[0, 1.2], [0.55, 1.2], [0.56, 0], [1, 0]], good: 'Right. Spread it out: one instance is still down, and the service is up.', bad: 'One bigger box is still one box. It went down too.' },
    { t: 'Spiky load', s: 'Busy for an hour, quiet for the rest of the day.', right: 'no', now: { n: 4, ra: 0.08, nd: 3, rd: 0.1, L: 1 }, up: { n: 6, ra: 0.05, nd: 3, rd: 0.1, L: 1 }, no: { n: 2, ra: 0.15, nd: 3, rd: 0.1, L: 1, lb: 1 },
      line: [[0, 0.3], [0.42, 0.3], [0.5, 3.6], [0.58, 0.3], [1, 0.3]], good: 'Right. Add instances for the peak and remove them after it.', bad: 'Now you pay for peak capacity all day, for one busy hour.' }
  ];
}

model() {
  const s = this.state, k = this.stepNo(), m = { k, n: 3, ra: 0.3, nd: 1, rd: 0.3, L: 3, lb: 0, ceil: 0, dead: [], down: false, hot: '', bub: '', reads: [], cap: '' };
  const R = (a, b, hot) => ({ k: a, v: b, cls: hot ? 'is-hot' : '' });
  if (k === 1) {
    m.L = s.load; m.n = s.add ? s.load : 1; m.ra = (0.3 * m.L) / m.n;
    const lat = m.ra < 1 ? 28 / (1 - m.ra) : null;
    m.title = 'Performance or scalability?';
    m.reads = [R('Requests', m.L + '×'), R('Units', String(m.n)), R('Latency', this.ms(lat), lat == null || lat > 100)];
    m.cap = s.add ? (m.L === 1 ? 'One unit serves 1× in 40 ms. Drag the requests up and watch both grow.' : m.L + '× the requests, ' + m.L + ' units, still 40 ms. That is scalable.')
      : ['One request path, 40 ms. That is performance. Now multiply the requests.', 'Still coping at 60%, but latency is already up to 70 ms.', '90% busy and a queue is forming. Fast for one request is not the same as scalable. Switch the units on.'][m.L - 1] || 'More work arrives than one unit can finish, so the queue never drains. Switch the units on.';
  }
  if (k === 2) {
    const v = { avg: 70, p50: 40, p95: 120, p99: 450 }[s.pct], slow = this.tape.filter((t) => t > v + 0.01).length, hit = 1 - Math.pow(1 - slow / 100, s.calls);
    m.rd = 0.62; m.qd = { avg: 1, p50: 0, p95: 2, p99: 4 }[s.pct]; m.bub = v + ' ms'; m.v = v; m.slow = slow;
    m.title = 'One endpoint’s latency';
    m.reads = [R(s.pct === 'avg' ? 'Average' : s.pct, v + ' ms', s.pct === 'p99'), R('Slower than this', slow + ' in 100'), R('Pages with a slower call', Math.round(hit * 100) + '%', hit > 0.3)];
    m.cap = { avg: 'The average says 70 ms. ' + slow + ' requests in 100 were slower, and it cannot tell you by how much.', p50: 'Half of all requests finish within 40 ms. This one went straight through.', p95: '95 in 100 finish within 120 ms. This one waited behind two others.', p99: 'Only 1 request in 100 is slower than this one. It sat in the database queue, and the average never showed it.' }[s.pct];
  }
  if (k === 3) {
    const r = s.rps / 1000; m.L = this.clamp(Math.round(r * 3), 1, 6); m.n = s.appU; m.nd = s.dbU; m.ra = (0.6 * r) / s.appU; m.rd = (0.95 * r) / s.dbU;
    const lat = m.rd < 1 ? 10 / (1 - m.ra) + 20 / (1 - m.rd) : null;
    if (m.rd >= 0.7) m.hot = 'db';
    m.title = 'Find the bottleneck'; m.tapApp = m.tapDb = true;
    m.reads = [R('App tier', this.pc(m.ra)), R('Database', this.pc(m.rd), m.rd >= 0.7), R('Latency', this.ms(lat), m.rd >= 0.7)];
    m.cap = m.rd >= 1 ? 'The database gets more work than it can finish, so its queue keeps growing.' : m.rd >= 0.7 ? (s.appU > 3 ? 'App tier down to ' + this.pc(m.ra) + ', database still at ' + this.pc(m.rd) + '. The new app unit did nothing for the queue.' : 'The database saturates first. Try adding an app unit, then a database unit.') : s.dbU > 1 ? 'The queue is gone. You scaled the one thing that was saturated.' : 'Nothing is saturated at this rate. Push the requests up.';
  }
  if (k === 4) {
    const a = this.loops()[s.loop]; Object.assign(m, { L: a.L, n: a.na, nd: a.nd, ra: a.ra, rd: a.rd, ph: a.ph, cap: a.cap });
    m.hot = a.ph === 1 ? a.hot : ''; m.ring = a.ph === 2 ? a.hot : ''; const bad = Math.max(a.ra, a.rd) >= 0.9;
    m.title = 'The scaling loop';
    m.reads = [R('Latency', this.ms(a.lat), bad), R('Traffic', Math.round((a.L * 1000) / 3 / 100) * 100 + '/s'), R('Errors', bad ? '1.2%' : '0%', bad), R('Saturation', this.pc(Math.max(a.ra, a.rd)), bad)];
  }
  if (k === 5) {
    m.L = 6; m.n = s.n; m.nd = 3; m.ceil = 1; m.down = s.down; m.ra = s.down ? 0 : 1.8 / s.n; m.rd = s.down ? 0 : 0.6; m.tapDown = true;
    m.title = 'Vertical: scale up';
    m.reads = [R('CPU', s.down ? 'Down' : this.pc(m.ra), s.down || m.ra >= 0.9), R('Size', s.n + ' of 6'), R('Capacity left', s.down ? '0%' : '100%', s.down)];
    m.cap = s.down ? 'One box is one point of failure. Nothing is being served.' : s.n === 6 ? 'That is the largest size. There is no bigger box to buy.' : m.ra >= 1 ? 'Too small for this load. Make it bigger: no code changes needed.' : 'Same box, just taller. No code changes, but resizing usually means a restart or failover.';
  }
  if (k === 6) {
    const dead = s.dead.filter((i) => i < s.n), up = s.n - dead.length;
    m.L = 6; m.n = s.n; m.nd = 3; m.lb = 1; m.dead = dead; m.ra = up ? 1.8 / up : 0; m.rd = up ? 0.6 : 0; m.tapUnit = true;
    m.title = 'Horizontal: scale out';
    m.reads = [R('CPU each', up ? this.pc(m.ra) : 'Down', m.ra >= 0.9 || !up), R('Serving', up + ' of ' + s.n), R('Capacity left', Math.round((up / s.n) * 100) + '%', !up)];
    m.cap = !up ? 'Every instance is down. Bring one back.' : m.ra >= 1 ? 'The ones still up cannot carry this load. Add instances, or bring one back.' : dead.length ? 'Lost ' + dead.length + ' of ' + s.n + '. Capacity fell, the service did not. The load balancer sends requests to the rest.' : 'The same units from the last step, now side by side. Take one down and see what happens.';
  }
  if (k === 7) {
    const all = this.sits(), a = all[s.sit], p = s.picks[s.sit], w = p ? a[p] : a.now;
    Object.assign(m, w); m.dead = w.dead || []; m.down = !!w.down; m.lb = w.lb || 0; m.ceil = m.lb ? 0 : 1; m.sit = a; m.pick = p;
    if (m.rd >= 0.9) m.hot = 'db'; else if (m.ra >= 0.9) m.hot = 'app';
    const ok = all.filter((x, i) => s.picks[i] === x.right).length;
    m.title = 'Bigger instance?';
    m.reads = [R('App tier', m.down ? 'Down' : this.pc(m.ra), m.down || m.ra >= 0.9), R('Database', this.pc(m.rd), m.rd >= 0.9), R('Right calls', ok + ' of 5')];
    m.cap = !p ? 'Situation ' + (s.sit + 1) + ' of 5. What would you do?' : p === a.right ? a.good : a.bad;
  }
  if (m.qd == null) m.qd = this.queue(m.rd);
  m.qa = m.down ? 6 : m.lb && m.dead.length >= m.n ? 4 : Math.min(m.lb ? 4 : 6, this.queue(m.ra));
  if (m.qa >= 4 && k !== 3) m.qd = Math.min(m.qd, 1);
  return m;
}

/* ---------- the drawing: one description of what is on stage, drawn by the same engine as every other scene ---------- */
AX = 6.4; DX = 9.8; LX = 3.2;
slot(i, n) { return (i - (n - 1) / 2) * 1.5 - (0.9 * (n - 1)) / 5; }
spec(m) {
  const { AX, DX, LX } = this, lb = !!m.lb, U = Array.from({ length: m.n }, (_, i) => i), dead = (i) => m.down || m.dead.includes(i), y = (i) => (lb ? this.slot(i, m.n) : 0), live = U.filter((i) => !dead(i)), mark = m.hot || m.ring, up = m.n - m.dead.length, busy = m.down || !up || m.ra >= 0.9;
  const tap = (i) => (m.tapUnit ? () => this.kill(i) : m.tapDown ? () => this.setState({ down: !this.state.down }) : m.tapApp ? () => this.bump('appU', 1, 3, 6) : undefined);
  const nodes = [{ id: 'users', t: 'users', x: 0, y: 0, n: m.L, label: 'Users', sub: m.k === 3 ? this.state.rps.toLocaleString('en-US') + ' requests/s' : m.L + '× load', lab: [-34, 56, 'middle'] }];
  if (lb) nodes.push({ id: 'lb', t: 'dark', g: 'split', x: LX, y: 0, label: 'Load balancer', sub: 'picks one that is up', lab: [8, -64, 'start'] });
  U.forEach((i) => nodes.push({ id: 'u' + i, t: 'unit', x: AX, y: y(i), z: lb ? 0 : i * 28, f: dead(i) ? 0 : lb ? this.clamp(m.ra, 0, 1) : this.clamp(m.ra * m.n - i, 0, 1), dead: dead(i), no: lb ? i + 1 : null, pad: lb || !i ? undefined : false, ring: mark === 'app' && (lb || !i), tap: tap(i), al: m.tapUnit ? 'App ' + (i + 1) + (dead(i) ? ', down' : ', up') : m.tapDown ? 'The app server' : 'App tier', ...((lb ? i === m.n - 1 : !i) ? { label: lb ? 'App × ' + m.n : 'App tier', sub: m.down || !up ? 'down' : this.pc(m.ra) + (lb ? ' busy each' : ' busy'), hot: busy, lab: [lb ? -8 : -42, lb ? 55 : 58, 'middle'] } : {}) }));
  nodes.push({ id: 'db', t: 'cyl', x: DX, y: 0, n: m.nd, f: this.clamp(m.rd, 0, 1), ring: mark === 'db', tap: m.tapDb ? () => this.bump('dbU', 1, 1, 3) : undefined, al: 'Database', label: 'Database', sub: this.pc(m.rd) + ' busy', hot: m.rd >= 0.9, lab: [62, -46, 'start'] });
  const ways = lb && live.length ? live : [0], into = (i) => (lb ? [[0, 0], [4.9, 0], [4.9, y(i)], [AX, y(i)]] : [[0, 0], [AX, 0]]), out = (i) => (lb ? [[AX, y(i)], [8.05, y(i)], [8.05, 0], [DX, 0]] : [[AX, 0], [DX, 0]]), qx = lb ? LX - 0.98 : AX - 1.04, dx = DX - 1.12, flow = lb ? live : live.slice(0, 1), share = m.L / Math.max(1, flow.length);
  const flows = [], end = m.qd > 0 ? dx - m.qd * 0.3 : DX; if (m.qa > 0 || lb || flow.length) flows.push({ p: [[0, 0], [m.qa > 0 ? qx - m.qa * 0.3 : lb ? LX : AX, 0]], load: m.L });
  if (lb) flow.forEach((i) => flows.push({ p: [[LX, 0], [4.9, 0], [4.9, y(i)], [AX, y(i)]], load: share }));
  flow.forEach((i) => flows.push({ p: lb ? [[AX, y(i)], [8.05, y(i)], [8.05, 0], [Math.max(8.2, end), 0]] : [[AX, 0], [end, 0]], load: share * (m.ra >= 1 ? 0.7 : 1) }));
  const air = [], zt = 168, a0 = 0.66, top = lb ? 28 : m.n * 28; if (m.ceil) { const l = 0.88; air.push({ c: 'ceil', p: [[AX - l, l, zt], [AX + l, l, zt], [AX + l, -l, zt], [AX - l, -l, zt], [AX - l, l, zt]] }); if (zt - top > 24) [[-a0, a0], [a0, a0], [a0, -a0]].forEach(([u, v]) => air.push({ c: 'ghost', p: [[AX + u, v, top], [AX + u, v, zt]] })); nodes.push({ id: 'cap', t: 'none', x: AX + l, y: -l, z: zt, label: 'Largest size', sub: 'the ceiling', lab: [10, 1, 'start'] }); }
  const flags = []; if (m.hot === 'db') flags.push({ at: 'db', t: 'Bottleneck', up: 2 }); if (m.hot === 'app') flags.push({ at: 'u' + (lb ? 0 : m.n - 1), t: 'Bottleneck', up: 2 }); if (m.bub) flags.push({ p: [m.qd ? dx - (m.qd - 1) * 0.3 : DX - 1.6, 0, 12], t: m.bub, up: 2 });
  return { nodes, roads: ways.flatMap((i) => [{ p: into(i) }, { p: out(i) }]), flows, queues: [{ id: 'qa', x: qx, y: 0, q: m.qa }, { id: 'qd', x: dx, y: 0, q: m.qd }], air, flags, m };
}


inset(m) {
  const { f, pl } = this.g, p = [], t = [], T = (x, y, s, c, a) => t.push({ x, y, t: s, c: 'it ' + (c || ''), a: a || 'start' }), A = (c, d) => p.push({ c: 'p ' + c, d });
  const dot = (x, y, hot) => p.push({ c: hot ? 'dot h' : 'dot', d: 'M' + f(x - 5.5) + ' ' + f(y) + 'a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0Z' });
  const curve = (fn, a, b) => { const q = []; for (let i = 0; i <= 40; i++) { const v = a + ((b - a) * i) / 40; q.push(fn(v)); } return pl(q); };
  let vb = '0 0 230 146', cls = 'st-inset', label = '';
  const axes = () => A('ax', 'M10 28V126H222');
  if (m.k === 1) {
    axes(); const X = (l) => 14 + ((l - 1) / 5) * 200, Y = (v) => 122 - (Math.min(v, 330) / 330) * 90, on = this.state.add;
    A(on ? 'ln' : 'ln h', curve((l) => [X(l), Y(28 / (1 - 0.3 * l))], 1, 3.05)); A(on ? 'ln k' : 'ln', pl([[X(1), Y(40)], [X(6), Y(40)]]));
    T(10, 14, 'Latency as requests grow', 'k'); T(X(3.05) + 7, 42, 'one unit', on ? '' : 'h'); T(222, Y(40) - 8, 'a unit per 1×', on ? 'k' : '', 'end'); T(222, 142, '6×', '', 'end'); T(10, 142, '1×');
    on ? dot(X(m.L), Y(40)) : dot(X(Math.min(m.L, 3.05)), Y(m.L < 3.1 ? 28 / (1 - 0.3 * m.L) : 330), true); label = 'Latency stays flat when a unit is added per 1× of requests and climbs steeply when it is not';
  }
  if (m.k === 2) {
    vb = '0 0 310 150'; cls += ' is-wide'; const idx = 100 - m.slow;
    this.tape.forEach((v, i) => { const h = Math.max(2.5, (v / 900) * 104), x = 5 + i * 3; p.push({ c: v > m.v + 0.01 ? 'bar h' : 'bar', d: 'M' + x + ' 130v' + f(-h) + 'h2.3v' + f(h) + 'Z' }); });
    const x = 4.6 + idx * 3; A('ax', 'M5 131H305'); A('ln k', 'M' + f(x) + ' 134V' + (m.v > 300 ? 50 : 74));
    T(x > 250 ? x - 6 : x + 6, m.v > 300 ? 60 : 84, (this.state.pct === 'avg' ? 'average' : this.state.pct) + ', ' + m.v + ' ms', 'k', x > 250 ? 'end' : 'start');
    T(5, 14, '100 requests, fastest to slowest', 'k'); T(5, 147, 'fast'); T(305, 147, 'slow', '', 'end'); label = '100 requests sorted by latency, with those slower than ' + m.v + ' ms marked';
  }
  if (m.k === 3) {
    const X = (r) => 12 + r * 206, Y = (r) => 122 - (Math.min(1 / (1 - r), 21) / 21) * 90; p.push({ c: 'band', d: 'M' + f(X(0.7)) + ' 28H' + f(X(0.8)) + 'V126H' + f(X(0.7)) + 'Z' }); axes();
    A('ln k', curve((r) => [X(r), Y(r)], 0, 0.952)); T(10, 14, 'Waiting against how busy it is', 'k'); T(X(0.68), 66, 'climbs past 70–80%', '', 'end'); T(10, 142, '0%'); T(222, 142, '100%', '', 'end');
    const ra = m.ra, rd = Math.min(m.rd, 0.952); dot(X(ra), Y(ra)); dot(X(rd), Y(rd), m.rd >= 0.7); T(X(ra), Y(ra) - 11, 'app', 'k', 'middle'); T(X(rd) + (rd < 0.5 ? 9 : -9), Y(rd) + (rd > 0.9 ? 5 : -9), 'database', m.rd >= 0.7 ? 'h' : 'k', rd < 0.5 ? 'start' : 'end'); label = 'Waiting time climbs steeply once a resource is more than 70 to 80 percent busy';
  }
  if (m.k === 4) {
    const cx = 92, cy = 82, r = 40, at = (d) => [cx + r * Math.cos((d * Math.PI) / 180), cy + r * Math.sin((d * Math.PI) / 180)], seg = [[-70, 10], [50, 130], [170, 250]];
    seg.forEach(([a, b], i) => { const s = at(a), e = at(b), on = i === m.ph; A(on ? 'ln h' : 'ln', 'M' + f(s[0]) + ' ' + f(s[1]) + ' A' + r + ' ' + r + ' 0 0 1 ' + f(e[0]) + ' ' + f(e[1])); const k = ((b + 90) * Math.PI) / 180, h = (d) => [e[0] - 9 * Math.cos(k + d), e[1] - 9 * Math.sin(k + d)]; A(on ? 'ln h' : 'ln', pl([h(0.5), e, h(-0.5)])); });
    [[-90, 'Measure', 0, -13, 'middle'], [30, 'Find it', 12, 5, 'start'], [150, 'Fix it', -12, 5, 'end']].forEach(([d, s, dx, dy, a], i) => { const q = at(d); dot(q[0], q[1], i === m.ph); T(q[0] + dx, q[1] + dy, s, i === m.ph ? 'k' : '', a); }); label = 'A loop: measure, find the bottleneck, fix it, measure again';
  }
  if (m.k === 5 || m.k === 6) {
    axes(); const X = (n) => 14 + ((n - 1) / 5) * 200, Y = (v) => 122 - (v / 17) * 90, cu = (n) => Math.pow(n, 1.55), v = m.k === 5;
    A(v ? 'ln' : 'ln k', pl([[X(1), Y(1)], [X(6), Y(6)]])); A(v ? 'ln k' : 'ln', curve((n) => [X(n), Y(cu(n))], 1, 6));
    T(10, 14, 'Cost as you grow', 'k'); T(X(4.7), Y(cu(4.7)) - 8, 'one bigger box', v ? 'k' : '', 'end'); T(222, Y(6) + 24, 'more small boxes', v ? '' : 'k', 'end'); T(10, 142, '1 unit'); T(222, 142, '6 units', '', 'end');
    dot(X(m.n), v ? Y(cu(m.n)) : Y(m.n)); label = 'One bigger box costs more per unit as it grows, small boxes grow roughly in a line';
  }
  if (m.k === 7) {
    axes(); const X = (x) => 12 + x * 208, Y = (v) => 124 - (v / 6.4) * 92, a = m.sit, auto = m.pick === 'no' && this.state.sit === 4;
    A('ln h', pl(a.line.map((q) => [X(q[0]), Y(q[1])])));
    const cap = auto ? [[0, 1], [0.41, 1], [0.41, 4.2], [0.59, 4.2], [0.59, 1], [1, 1]] : [[0, m.n], [1, m.n]]; A('ln k', pl(cap.map((q) => [X(q[0]), Y(q[1])])));
    T(10, 14, 'Load', 'h'); T(44, 14, 'against capacity, one day', 'k'); T(222, Y(auto ? 1 : m.n) - 7, 'capacity', 'k', 'end'); T(222, 142, '24:00', '', 'end'); T(10, 142, '00:00'); label = 'App capacity against load over one day for this situation';
  }
  return { vb, cls, paths: p, texts: t.map((q) => Object.assign(q, { x: f(q.x), y: f(q.y) })), label };
}

bump(key, d, lo, hi) { this.setState((s) => ({ [key]: this.clamp(s[key] + d, lo, hi) })); }
kill(i) { this.setState((s) => ({ dead: s.dead.includes(i) ? s.dead.filter((x) => x !== i) : s.dead.concat(i) })); }

renderVals() {
  const s = this.state, sp = this.same(() => this.spec(this.model())), m = sp.m; this.sync(sp);
  const d = this.paint(sp), k = m.k, num = (key) => (e) => this.setState({ [key]: Number(e.target.value) }), all = this.loops(), pick = s.picks[s.sit], pct = (v, a, b) => (((v - a) / (b - a)) * 100).toFixed(1) + '%';
  return Object.assign(d, {
    theme: this.props.theme ?? 'light', accent: this.props.accent ?? 'orange', title: m.title, reads: m.reads, caption: m.cap, ins: this.inset(m),
    desc: m.title + '. ' + m.cap, is1: k === 1, is2: k === 2, is3: k === 3, is4: k === 4, is5: k === 5, is6: k === 6, is7: k === 7,
    load: s.load, loadTxt: s.load + '×', loadPct: pct(s.load, 1, 6), setLoad: num('load'), add: s.add, toggleAdd: () => this.setState({ add: !s.add }),
    pcts: [['avg', 'Average'], ['p50', 'p50'], ['p95', 'p95'], ['p99', 'p99']].map(([id, t]) => ({ t, on: s.pct === id, pick: () => this.setState({ pct: id }) })),
    calls: s.calls, callsPct: pct(s.calls, 1, 100), setCalls: num('calls'),
    rps: s.rps, rpsPct: pct(s.rps, 200, 1400), setRps: num('rps'), appU: s.appU, dbU: s.dbU, appMin: s.appU <= 3, appMax: s.appU >= 6, dbMin: s.dbU <= 1, dbMax: s.dbU >= 3,
    appLess: () => this.bump('appU', -1, 3, 6), appMore: () => this.bump('appU', 1, 3, 6), dbLess: () => this.bump('dbU', -1, 1, 3), dbMore: () => this.bump('dbU', 1, 1, 3),
    loopBtn: all[s.loop].btn, loopRound: 'Round ' + (Math.floor(s.loop / 3) + 1) + ' of 3', loopNext: () => this.setState({ loop: (s.loop + 1) % all.length }),
    n: s.n, nTxt: s.n + ' of 6', nPct: pct(s.n, 1, 6), setN: num('n'), nMin: s.n <= 1, nMax: s.n >= 6, nLess: () => this.bump('n', -1, 1, 6), nMore: () => this.bump('n', 1, 1, 6),
    down: s.down, downTxt: s.down ? 'Bring it back' : 'Take it down', toggleDown: () => this.setState({ down: !s.down }),
    insts: Array.from({ length: s.n }, (_, i) => ({ t: String(i + 1), on: !s.dead.includes(i), label: 'Instance ' + (i + 1) + (s.dead.includes(i) ? ', down' : ', up'), tap: () => this.kill(i) })),
    sitT: this.sits()[s.sit].t, sitS: this.sits()[s.sit].s, asking: k === 7 && !pick, answered: k === 7 && !!pick,
    pickUp: () => this.setState({ picks: { ...s.picks, [s.sit]: 'up' } }), pickNo: () => this.setState({ picks: { ...s.picks, [s.sit]: 'no' } }),
    nextSitT: s.sit < 4 ? 'Next situation' : 'Go again', nextSit: () => this.setState(s.sit < 4 ? { sit: s.sit + 1 } : { sit: 0, picks: {} })
  });
}
}
