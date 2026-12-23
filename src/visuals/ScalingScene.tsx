import { useReducedMotion } from 'motion/react'
import { useEffect, useReducer, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Visual, VisualProps } from '../catalogue/types'
import '../styles/scaling-scene.css'

/*
 * The Scaling Fundamentals scene, ported from docs/Design ("Scaling visuals -
 * 1 Scaling Fundamentals", Stage.dc.html). One isometric scene - users, a
 * queue, the app tier (one tall box or many small ones, maybe behind a load
 * balancer), and the database - stays on stage for all seven Steps and
 * re-arranges itself for each. Every Step has its own controls, readouts, an
 * inset chart and a live caption. The accent always means load: how full a
 * unit is, requests in flight, and what is queueing. Numbers are illustrative.
 */

/** The Steps this scene draws, in order; Step k uses scene k. */
const STEP_IDS = ['scalable', 'percentiles', 'bottleneck', 'scaling-loop', 'scale-up', 'scale-out', 'bigger-instance'] as const

// ---------- Geometry ----------

type Pt = readonly [number, number]

const U = 44
const C = U * 0.8660254
const S = U * 0.5
const OX = 170
const OY = 104

/** A ground point (x, y) at height z, in scene pixels. */
const P = (x: number, y: number, z = 0): Pt => [OX + (x - y) * C, OY + (x + y) * S - z]
const f = (n: number) => n.toFixed(1)
const pl = (a: readonly Pt[]) => 'M' + a.map((p) => f(p[0]) + ' ' + f(p[1])).join(' L')

/** A square box on the ground at (x, y), half-width a, standing at height z. */
function box(x: number, y: number, z: number, a: number, h: number) {
  const L = P(x - a, y + a, z)
  const F = P(x + a, y + a, z)
  const R = P(x + a, y - a, z)
  const B = P(x - a, y - a, z)
  const up = (p: Pt, d: number): Pt => [p[0], p[1] - d]
  const side = (p: Pt, q: Pt, lo: number, hi: number) => pl([up(p, lo), up(q, lo), up(q, hi), up(p, hi)]) + 'Z'
  return {
    l: (lo: number, hi: number) => side(L, F, lo, hi),
    r: (lo: number, hi: number) => side(F, R, lo, hi),
    t: pl([up(L, h), up(F, h), up(R, h), up(B, h)]) + 'Z',
    /** A vent line along the front-left face, from s to e of its width, t up. */
    v: (s: number, e: number, t: number) =>
      pl([
        [L[0] + (F[0] - L[0]) * s, L[1] + (F[1] - L[1]) * s - t],
        [L[0] + (F[0] - L[0]) * e, L[1] + (F[1] - L[1]) * e - t],
      ]),
  }
}

/** A diamond pad on the ground. */
const dia = (x: number, y: number, a: number) => pl([P(x - a, y + a), P(x + a, y + a), P(x + a, y - a), P(x - a, y - a)]) + 'Z'

const H = 28
const DH = 32
const AX = 6.4
const DX = 9.8
const LX = 3.2

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** Requests waiting in a queue in front of a resource this busy. */
const queue = (r: number) => (r < 0.7 ? 0 : r < 0.8 ? 1 : r < 0.9 ? 2 : r < 1 ? 4 : 6)
const ms = (v: number | null) => (v == null ? 'Climbing' : Math.round(v) + ' ms')
const pc = (r: number) => Math.round(clamp(r, 0, 1) * 100) + '%'

/** 100 requests' latencies, fastest to slowest, for the percentiles Step. */
const TAPE = (() => {
  const a: number[] = []
  for (let i = 1; i <= 50; i++) a.push(22 + (18 * (i - 1)) / 49)
  for (let i = 1; i <= 45; i++) a.push(41 + 79 * Math.pow((i - 1) / 44, 1.26))
  return a.concat([150, 210, 300, 450, 900])
})()

// ---------- What each Step shows ----------

type Pct = 'avg' | 'p50' | 'p95' | 'p99'
type Pick = 'up' | 'no'
type Tier = '' | 'app' | 'db'

interface SceneState {
  readonly load: number
  readonly add: boolean
  readonly pct: Pct
  readonly calls: number
  readonly rps: number
  readonly appU: number
  readonly dbU: number
  readonly loop: number
  readonly n: number
  readonly down: boolean
  readonly dead: readonly number[]
  readonly sit: number
  readonly picks: Readonly<Partial<Record<number, Pick>>>
}

const INITIAL: SceneState = {
  load: 3,
  add: false,
  pct: 'p99',
  calls: 50,
  rps: 1000,
  appU: 3,
  dbU: 1,
  loop: 0,
  n: 4,
  down: false,
  dead: [],
  sit: 0,
  picks: {},
}

interface LoopRound {
  readonly ph: number
  readonly L: number
  readonly na: number
  readonly nd: number
  readonly hot: Tier
  readonly btn: string
  readonly cap: string
  readonly ra: number
  readonly rd: number
  readonly lat: number
}

/** The scaling loop, three rounds of measure, fix, measure again. */
const LOOPS: readonly LoopRound[] = (() => {
  const lat = (a: number, d: number) => 10 / (1 - a) + 20 / (1 - d)
  const mk = (ph: number, L: number, na: number, nd: number, hot: Tier, btn: string, cap: string): LoopRound => {
    const ra = (0.55 * L) / na
    const rd = (0.95 * L) / 3 / nd
    return { ph, L, na, nd, hot, btn, cap, ra, rd, lat: lat(ra, rd) }
  }
  return [
    mk(0, 3, 3, 1, '', 'Find the bottleneck', 'Measure first. Latency is up and requests are failing, so something is saturated.'),
    mk(1, 3, 3, 1, 'db', 'Fix that one', 'The database is at 95%. That is the one thing to fix, and nothing else.'),
    mk(2, 3, 3, 2, 'db', 'Measure again', 'One more database unit. The queue drains and latency drops.'),
    mk(0, 5, 3, 2, '', 'Find the bottleneck', 'Traffic grew, so measure again. The numbers have moved.'),
    mk(1, 5, 3, 2, 'app', 'Fix that one', 'Same method, new answer: the app tier is now the first thing to saturate.'),
    mk(2, 5, 5, 2, 'app', 'Measure again', 'Two more app units. The database was not touched this time.'),
    mk(0, 6, 5, 2, '', 'Find the bottleneck', 'More traffic, one more measurement.'),
    mk(1, 6, 5, 2, 'db', 'Fix that one', 'Back to the database. The bottleneck keeps moving, which is why this is a loop.'),
    mk(2, 6, 5, 3, 'db', 'Start over', 'Calm again, until traffic grows. Scaling is a loop, not a design you finish once.'),
  ]
})()

interface World {
  readonly n: number
  readonly ra: number
  readonly nd: number
  readonly rd: number
  readonly L: number
  readonly lb?: number
  readonly down?: boolean
  readonly dead?: readonly number[]
}

interface Situation {
  readonly t: string
  readonly s: string
  readonly right: Pick
  readonly now: World
  readonly up: World
  readonly no: World
  /** Load across one day, as [time 0–1, load] points. */
  readonly line: readonly Pt[]
  readonly good: string
  readonly bad: string
}

/** The five situations of "Just get a bigger instance?". */
const SITUATIONS: readonly Situation[] = [
  {
    t: 'CPU or memory on one box',
    s: 'And far from the largest size.',
    right: 'up',
    now: { n: 2, ra: 0.9, nd: 3, rd: 0.4, L: 6 },
    up: { n: 4, ra: 0.45, nd: 3, rd: 0.4, L: 6 },
    no: { n: 2, ra: 0.9, nd: 3, rd: 0.4, L: 6 },
    line: [[0, 1.8], [1, 1.8]],
    good: 'Right. One saturated box with room to grow: resize it and move on.',
    bad: 'Here a bigger instance is the right call. The box is the bottleneck and it is far from the largest size.',
  },
  {
    t: 'Need relief this week',
    s: 'Load is up and the team has days, not months.',
    right: 'up',
    now: { n: 1, ra: 1.2, nd: 3, rd: 0.35, L: 4 },
    up: { n: 3, ra: 0.4, nd: 3, rd: 0.35, L: 4 },
    no: { n: 1, ra: 1.2, nd: 3, rd: 0.35, L: 4 },
    line: [[0, 0.5], [0.5, 0.9], [1, 1.25]],
    good: 'Right. Vertical is the quick, simple move. Buy time now, redesign later.',
    bad: 'A redesign takes longer than a week. Scale up now and plan the rest after.',
  },
  {
    t: 'Bottleneck elsewhere',
    s: 'A database, a lock, a downstream API.',
    right: 'no',
    now: { n: 3, ra: 0.2, nd: 1, rd: 0.95, L: 3 },
    up: { n: 6, ra: 0.1, nd: 1, rd: 0.95, L: 3 },
    no: { n: 3, ra: 0.2, nd: 2, rd: 0.48, L: 3 },
    line: [[0, 0.6], [1, 0.6]],
    good: 'Right. The app box was idle. Relieve the thing that is actually saturated.',
    bad: 'Look at the database: still 95%. A bigger app box only waits faster.',
  },
  {
    t: 'Single point of failure',
    s: 'The box went down and took the service with it.',
    right: 'no',
    now: { n: 3, ra: 0, nd: 3, rd: 0, L: 4, down: true },
    up: { n: 6, ra: 0, nd: 3, rd: 0, L: 4, down: true },
    no: { n: 3, ra: 0.6, nd: 3, rd: 0.4, L: 4, lb: 1, dead: [2] },
    line: [[0, 1.2], [0.55, 1.2], [0.56, 0], [1, 0]],
    good: 'Right. Spread it out: one instance is still down, and the service is up.',
    bad: 'One bigger box is still one box. It went down too.',
  },
  {
    t: 'Spiky load',
    s: 'Busy for an hour, quiet for the rest of the day.',
    right: 'no',
    now: { n: 4, ra: 0.08, nd: 3, rd: 0.1, L: 1 },
    up: { n: 6, ra: 0.05, nd: 3, rd: 0.1, L: 1 },
    no: { n: 2, ra: 0.15, nd: 3, rd: 0.1, L: 1, lb: 1 },
    line: [[0, 0.3], [0.42, 0.3], [0.5, 3.6], [0.58, 0.3], [1, 0.3]],
    good: 'Right. Add instances for the peak and remove them after it.',
    bad: 'Now you pay for peak capacity all day, for one busy hour.',
  },
]

interface Reading {
  readonly k: string
  readonly v: string
  readonly hot: boolean
}

/** Everything one Step's scene needs, worked out from the learner's settings. */
interface Model {
  k: number
  title: string
  reads: Reading[]
  cap: string
  /** App units, how busy each is, database units, how busy it is, and the load (1–6×). */
  n: number
  ra: number
  nd: number
  rd: number
  L: number
  /** 1 when the app units stand behind a load balancer, side by side. */
  lb: number
  /** 1 when the largest-size ceiling shows over a stacked app tier. */
  ceil: number
  dead: readonly number[]
  down: boolean
  hot: Tier
  ring: Tier
  /** A latency bubble over the database queue (the percentiles Step). */
  bub: string
  /** Queues in front of the app tier and the database. */
  qa: number
  qd: number
  v: number
  slow: number
  ph: number
  tapApp: boolean
  tapDb: boolean
  tapDown: boolean
  tapUnit: boolean
  sit: Situation
  pick: Pick | undefined
}

function model(s: SceneState, k: number): Model {
  const m: Model = {
    k,
    title: '',
    reads: [],
    cap: '',
    n: 3,
    ra: 0.3,
    nd: 1,
    rd: 0.3,
    L: 3,
    lb: 0,
    ceil: 0,
    dead: [],
    down: false,
    hot: '',
    ring: '',
    bub: '',
    qa: 0,
    qd: -1,
    v: 0,
    slow: 0,
    ph: 0,
    tapApp: false,
    tapDb: false,
    tapDown: false,
    tapUnit: false,
    sit: SITUATIONS[s.sit],
    pick: undefined,
  }
  const R = (key: string, v: string, hot = false): Reading => ({ k: key, v, hot })

  if (k === 1) {
    m.L = s.load
    m.n = s.add ? s.load : 1
    m.ra = (0.3 * m.L) / m.n
    const lat = m.ra < 1 ? 28 / (1 - m.ra) : null
    m.title = 'Performance or scalability?'
    m.reads = [R('Requests', m.L + '×'), R('Units', String(m.n)), R('Latency', ms(lat), lat == null || lat > 100)]
    m.cap = s.add
      ? m.L === 1
        ? 'One unit serves 1× in 40 ms. Drag the requests up and watch both grow.'
        : m.L + '× the requests, ' + m.L + ' units, still 40 ms. That is scalable.'
      : ([
          'One request path, 40 ms. That is performance. Now multiply the requests.',
          'Still coping at 60%, but latency is already up to 70 ms.',
          '90% busy and a queue is forming. Fast for one request is not the same as scalable. Switch the units on.',
        ][m.L - 1] ?? 'More work arrives than one unit can finish, so the queue never drains. Switch the units on.')
  }
  if (k === 2) {
    const v = { avg: 70, p50: 40, p95: 120, p99: 450 }[s.pct]
    const slow = TAPE.filter((t) => t > v + 0.01).length
    const hit = 1 - Math.pow(1 - slow / 100, s.calls)
    m.rd = 0.62
    m.qd = { avg: 1, p50: 0, p95: 2, p99: 4 }[s.pct]
    m.bub = v + ' ms'
    m.v = v
    m.slow = slow
    m.title = 'One endpoint’s latency'
    m.reads = [
      R(s.pct === 'avg' ? 'Average' : s.pct, v + ' ms', s.pct === 'p99'),
      R('Slower than this', slow + ' in 100'),
      R('Pages with a slower call', Math.round(hit * 100) + '%', hit > 0.3),
    ]
    m.cap = {
      avg: 'The average says 70 ms. ' + slow + ' requests in 100 were slower, and it cannot tell you by how much.',
      p50: 'Half of all requests finish within 40 ms. This one went straight through.',
      p95: '95 in 100 finish within 120 ms. This one waited behind two others.',
      p99: 'Only 1 request in 100 is slower than this one. It sat in the database queue, and the average never showed it.',
    }[s.pct]
  }
  if (k === 3) {
    const r = s.rps / 1000
    m.L = clamp(Math.round(r * 3), 1, 6)
    m.n = s.appU
    m.nd = s.dbU
    m.ra = (0.6 * r) / s.appU
    m.rd = (0.95 * r) / s.dbU
    const lat = m.rd < 1 ? 10 / (1 - m.ra) + 20 / (1 - m.rd) : null
    if (m.rd >= 0.7) m.hot = 'db'
    m.title = 'Find the bottleneck'
    m.tapApp = m.tapDb = true
    m.reads = [R('App tier', pc(m.ra)), R('Database', pc(m.rd), m.rd >= 0.7), R('Latency', ms(lat), m.rd >= 0.7)]
    m.cap =
      m.rd >= 1
        ? 'The database gets more work than it can finish, so its queue keeps growing.'
        : m.rd >= 0.7
          ? s.appU > 3
            ? 'App tier down to ' + pc(m.ra) + ', database still at ' + pc(m.rd) + '. The new app unit did nothing for the queue.'
            : 'The database saturates first. Try adding an app unit, then a database unit.'
          : s.dbU > 1
            ? 'The queue is gone. You scaled the one thing that was saturated.'
            : 'Nothing is saturated at this rate. Push the requests up.'
  }
  if (k === 4) {
    const a = LOOPS[s.loop]
    Object.assign(m, { L: a.L, n: a.na, nd: a.nd, ra: a.ra, rd: a.rd, ph: a.ph, cap: a.cap })
    m.hot = a.ph === 1 ? a.hot : ''
    m.ring = a.ph === 2 ? a.hot : ''
    const bad = Math.max(a.ra, a.rd) >= 0.9
    m.title = 'The scaling loop'
    m.reads = [
      R('Latency', ms(a.lat), bad),
      R('Traffic', Math.round((a.L * 1000) / 3 / 100) * 100 + '/s'),
      R('Errors', bad ? '1.2%' : '0%', bad),
      R('Saturation', pc(Math.max(a.ra, a.rd)), bad),
    ]
  }
  if (k === 5) {
    m.L = 6
    m.n = s.n
    m.nd = 3
    m.ceil = 1
    m.down = s.down
    m.ra = s.down ? 0 : 1.8 / s.n
    m.rd = s.down ? 0 : 0.6
    m.tapDown = true
    m.title = 'Vertical: scale up'
    m.reads = [
      R('CPU', s.down ? 'Down' : pc(m.ra), s.down || m.ra >= 0.9),
      R('Size', s.n + ' of 6'),
      R('Capacity left', s.down ? '0%' : '100%', s.down),
    ]
    m.cap = s.down
      ? 'One box is one point of failure. Nothing is being served.'
      : s.n === 6
        ? 'That is the largest size. There is no bigger box to buy.'
        : m.ra >= 1
          ? 'Too small for this load. Make it bigger: no code changes needed.'
          : 'Same box, just taller. No code changes, but resizing usually means a restart or failover.'
  }
  if (k === 6) {
    const dead = s.dead.filter((i) => i < s.n)
    const up = s.n - dead.length
    m.L = 6
    m.n = s.n
    m.nd = 3
    m.lb = 1
    m.dead = dead
    m.ra = up ? 1.8 / up : 0
    m.rd = up ? 0.6 : 0
    m.tapUnit = true
    m.title = 'Horizontal: scale out'
    m.reads = [
      R('CPU each', up ? pc(m.ra) : 'Down', m.ra >= 0.9 || !up),
      R('Serving', up + ' of ' + s.n),
      R('Capacity left', Math.round((up / s.n) * 100) + '%', !up),
    ]
    m.cap = !up
      ? 'Every instance is down. Bring one back.'
      : m.ra >= 1
        ? 'The ones still up cannot carry this load. Add instances, or bring one back.'
        : dead.length
          ? 'Lost ' + dead.length + ' of ' + s.n + '. Capacity fell, the service did not. The load balancer sends requests to the rest.'
          : 'The same units from the last step, now side by side. Take one down and see what happens.'
  }
  if (k === 7) {
    const a = SITUATIONS[s.sit]
    const p = s.picks[s.sit]
    const w = p ? a[p] : a.now
    m.n = w.n
    m.ra = w.ra
    m.nd = w.nd
    m.rd = w.rd
    m.L = w.L
    m.dead = w.dead ?? []
    m.down = Boolean(w.down)
    m.lb = w.lb ?? 0
    m.ceil = m.lb ? 0 : 1
    m.sit = a
    m.pick = p
    if (m.rd >= 0.9) m.hot = 'db'
    else if (m.ra >= 0.9) m.hot = 'app'
    const ok = SITUATIONS.filter((x, i) => s.picks[i] === x.right).length
    m.title = 'Bigger instance?'
    m.reads = [
      R('App tier', m.down ? 'Down' : pc(m.ra), m.down || m.ra >= 0.9),
      R('Database', pc(m.rd), m.rd >= 0.9),
      R('Right calls', ok + ' of 5'),
    ]
    m.cap = !p ? 'Situation ' + (s.sit + 1) + ' of 5. What would you do?' : p === a.right ? a.good : a.bad
  }
  if (m.qd < 0) m.qd = queue(m.rd)
  m.qa = m.down ? 6 : m.lb && m.dead.length >= m.n ? 4 : Math.min(m.lb ? 4 : 6, queue(m.ra))
  if (m.qa >= 4 && k !== 3) m.qd = Math.min(m.qd, 1)
  return m
}

/** Where app unit i of n sits when the units stand side by side. */
const slot = (i: number, n: number) => (i - (n - 1) / 2) * 1.5 - (0.9 * (n - 1)) / 5

/**
 * The scene's animated quantities: for each of 6 app units its y, stack
 * height, fill and opacity, then database units, database fill, load
 * balancer, ceiling, load and the two queues. The scene eases toward these.
 */
function target(m: Model): number[] {
  const v: number[] = []
  for (let i = 0; i < 6; i++) {
    const on = i < m.n
    const dead = m.down || m.dead.includes(i)
    v.push(
      m.lb ? slot(Math.min(i, m.n - 1), m.n) : 0,
      (m.lb ? 0 : i) + (on ? 0 : 1.6),
      dead || !on ? 0 : m.lb ? clamp(m.ra, 0, 1) : clamp(m.ra * m.n - i, 0, 1),
      on ? 1 : 0,
    )
  }
  return v.concat([m.nd, clamp(m.rd, 0, 1), m.lb, m.ceil, m.L, m.qa, m.qd])
}

/** Eases the scene's quantities toward their target, frame by frame, as the design does. */
function useEased(goal: readonly number[]): readonly number[] {
  const reduced = useReducedMotion()
  const cur = useRef<number[] | null>(null)
  const latest = useRef(goal)
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  const key = goal.join(' ')

  useEffect(() => {
    latest.current = goal
  })

  useEffect(() => {
    const now = cur.current
    if (!now) return
    const settled = !now.some((c, i) => Math.abs(c - latest.current[i]) > 0.004)
    if (settled) return
    if (reduced) {
      cur.current = latest.current.slice()
      redraw()
      return
    }
    let raf = 0
    let last = 0
    const tick = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016
      last = t
      let more = false
      const g = latest.current
      cur.current = (cur.current ?? g.slice()).map((c, i) => {
        const d = g[i] - c
        if (Math.abs(d) < 0.004) return g[i]
        more = true
        // App units further up the stack settle a little later.
        const u = i < 24 ? Math.floor(i / 4) : 0
        return c + d * (1 - Math.exp(-dt * (8 - u * 0.7)))
      })
      redraw()
      if (more) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [key, reduced])

  if (!cur.current) cur.current = goal.slice()
  return cur.current
}

// ---------- Drawing ----------

interface PaintPath {
  readonly c: string
  readonly d: string
}

interface Item {
  readonly paths: readonly PaintPath[]
  readonly o: number
  readonly cls?: string
  readonly tap?: () => void
  readonly no?: string
  readonly noc?: string
  readonly nt?: string
}

interface Label {
  readonly x: string
  readonly y: string
  readonly y2: string
  readonly a: 'start' | 'middle' | 'end'
  readonly t: string
  readonly s: string
  readonly sc: string
}

interface Packet {
  readonly path: string
  readonly at: string
  readonly dur: string
  readonly delay: string
}

interface Actions {
  readonly kill: (i: number) => void
  readonly toggleDown: () => void
  readonly addApp: () => void
  readonly addDb: () => void
}

function draw(m: Model, c: readonly number[], rps: number, act: Actions) {
  const u = []
  for (let i = 0; i < 6; i++) {
    u.push({ i, y: c[i * 4], z: c[i * 4 + 1], f: c[i * 4 + 2], o: c[i * 4 + 3], dead: m.down || m.dead.includes(i) })
  }
  const [nd, fd, lb, ceil, L, qa, qd] = c.slice(24)
  const seen = u.filter((a) => a.o > 0.02)
  const bx1 = 4.9
  const bx2 = 8.05
  const ground: { c: string; d: string; o: number }[] = []
  const packets: Packet[] = []
  const items: Item[] = []
  const labels: Label[] = []
  const flags: { t: string; x: string; y: string; d: string }[] = []
  const G = (cl: string, d: string, o = 1) => ground.push({ c: 'p ' + cl, d, o })
  const it = (paths: PaintPath[], o = 1, extra: Partial<Item> = {}) => items.push({ paths, o, ...extra })
  const roadIn = (y: number) => pl([P(0.7, 0), P(bx1, 0), P(bx1, y), P(AX, y)])
  const roadOut = (y: number) => pl([P(AX, y), P(bx2, y), P(bx2, 0), P(DX, 0)])

  // Ground: pads and the roads requests travel.
  G('pad', dia(0, 0, 1.15))
  if (lb > 0.02) G('pad', dia(LX, 0, 0.86), lb)
  seen.forEach((a) => G('pad', dia(AX, a.y, 0.74), a.o))
  G('pad', dia(DX, 0, 1.1))
  const live = seen.filter((a) => !a.dead)
  if (!live.length) {
    G('roadb', roadIn(0))
    G('roadb', roadOut(0))
  }
  live.forEach((a) => {
    G('roadb', roadIn(a.y), a.o)
    G('roadb', roadOut(a.y), a.o)
  })
  if (!live.length) {
    G('road', roadIn(0))
    G('road', roadOut(0))
  }
  live.forEach((a) => {
    G('road', roadIn(a.y), a.o)
    G('road', roadOut(a.y), a.o)
  })

  // The thing to look at.
  const mark = m.hot || m.ring
  if (mark === 'db') G('ring', dia(DX, 0, 1.24))
  if (mark === 'app') G('ring', dia(AX, 0, 1))

  // Requests on the move.
  const run = (pts: readonly Pt[], load: number, stag = 0) => {
    const s = pts.map((p) => P(p[0], p[1]))
    let len = 0
    for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1])
    if (len < 12) return
    const cnt = Math.max(1, Math.round((len * load) / 190))
    const dur = len / 78
    for (let i = 0; i < cnt; i++) {
      const at = ((i + stag) / cnt) % 1
      packets.push({ path: `path('${pl(s)}')`, at: (at * 100).toFixed(1) + '%', dur: dur.toFixed(2) + 's', delay: (-at * dur).toFixed(2) + 's' })
    }
  }
  const qx = m.lb ? LX - 0.9 : AX - 1.0
  const split = Boolean(m.lb)
  const flow = m.lb ? live : live.slice(0, 1)
  const share = m.L / Math.max(1, flow.length)
  if (m.qa > 0) {
    run([[0.7, 0], [qx - m.qa * 0.3, 0]], m.L)
    if (split) flow.forEach((a, i) => run([[LX, 0], [bx1, 0], [bx1, a.y], [AX, a.y]], share, i / flow.length))
  } else if (split) {
    run([[0.7, 0], [LX, 0]], m.L)
    flow.forEach((a, i) => run([[LX, 0], [bx1, 0], [bx1, a.y], [AX, a.y]], share, i / flow.length))
  } else if (flow.length) run([[0.7, 0], [AX, 0]], m.L)
  const dbEnd = DX - 1.08 - m.qd * 0.3
  flow.forEach((a, i) =>
    run(
      split ? [[AX, a.y], [bx2, a.y], [bx2, 0], [Math.max(bx2 + 0.1, dbEnd), 0]] : [[AX, 0], [dbEnd, 0]],
      share * (m.ra >= 1 ? 0.7 : 1),
      i / flow.length,
    ),
  )

  // People: one pawn per 1× of load.
  const o0 = P(0, 0)
  const spots: Pt[] = [[17, 9], [-9, 9], [-35, 9], [4, -11], [-22, -11], [30, -11]]
  spots
    .map((q, i) => ({ q, o: clamp(L - i, 0, 1) }))
    .filter((a) => a.o > 0.02)
    .sort((a, b) => a.q[1] - b.q[1])
    .forEach((a) => {
      const x = o0[0] + a.q[0]
      const y = o0[1] + a.q[1]
      it(
        [
          { c: 'p pawn', d: `M${f(x - 10)} ${f(y)} C${f(x - 10)} ${f(y - 24)} ${f(x + 10)} ${f(y - 24)} ${f(x + 10)} ${f(y)} A10 5.4 0 0 1 ${f(x - 10)} ${f(y)}Z` },
          { c: 'p pawn', d: `M${f(x - 7.6)} ${f(y - 25)}a7.6 7.6 0 1 0 15.2 0a7.6 7.6 0 1 0 -15.2 0Z` },
        ],
        a.o,
      )
    })

  // Queues: little cubes waiting in line.
  const cube = (x: number, y: number, o: number) => {
    const b = box(x, y, 0, 0.115, 10)
    it([{ c: 'p ql', d: b.l(0, 10) }, { c: 'p qr', d: b.r(0, 10) }, { c: 'p qt', d: b.t }], o)
  }
  const qline = (x: number, q: number) => {
    for (let i = 5; i >= 0; i--) {
      const o = clamp(q - i, 0, 1)
      if (o > 0.02) cube(x - i * 0.3, 0, o)
    }
  }
  if (!m.lb) qline(AX - 1.0, qa)
  if (m.lb) qline(LX - 0.9, qa)

  // The load balancer drops in when the units spread out.
  if (lb > 0.02) {
    const b = box(LX, 0, (1 - lb) * 46, 0.62, 14)
    const T = (x: number, y: number) => P(LX + x, y, (1 - lb) * 46 + 14)
    it(
      [
        { c: 'p ll', d: b.l(0, 14) },
        { c: 'p lr', d: b.r(0, 14) },
        { c: 'p lt', d: b.t },
        { c: 'p lg', d: pl([T(-0.38, 0), T(-0.05, 0), T(0.32, -0.33)]) },
        { c: 'p lg', d: pl([T(-0.05, 0), T(0.36, 0)]) },
        { c: 'p lg', d: pl([T(-0.05, 0), T(0.32, 0.33)]) },
      ],
      lb,
    )
  }

  // App units: stacked they are one bigger box, spread they are many small ones.
  const a0 = 0.66
  const topZ = seen.reduce((t, a) => (a.o > 0.5 ? Math.max(t, a.z) : t), 0)
  seen
    .slice()
    .sort((a, b) => a.y * 10 + a.z - b.y * 10 - b.z)
    .forEach((a) => {
      const b = box(AX, a.y, a.z * H, a0, H)
      const p: PaintPath[] = []
      const full = a.f > 0.97
      const tap = m.tapUnit ? () => act.kill(a.i) : m.tapDown ? act.toggleDown : m.tapApp ? act.addApp : undefined
      if (a.dead) {
        p.push({ c: 'p dd', d: b.l(0, H) }, { c: 'p dd', d: b.r(0, H) }, { c: 'p dd', d: b.t })
        if (m.lb || a.z > topZ - 0.3) {
          const T = (x: number, y: number) => P(AX + x, a.y + y, a.z * H + H)
          p.push({ c: 'p dx', d: pl([T(-0.28, 0), T(0.28, 0)]) + ' ' + pl([T(0, -0.28), T(0, 0.28)]) })
        }
      } else {
        p.push({ c: 'p ml', d: b.l(0, H) }, { c: 'p mr', d: b.r(0, H) })
        if (a.f > 0.01) p.push({ c: 'p ol', d: b.l(0, H * a.f) }, { c: 'p or', d: b.r(0, H * a.f) })
        p.push(
          { c: 'p eg', d: b.l(0, H) },
          { c: 'p eg', d: b.r(0, H) },
          { c: full ? 'p ot' : 'p mt', d: b.t },
          { c: 'p vent', d: b.v(0.14, 0.5, H * 0.36) },
          { c: 'p vent', d: b.v(0.14, 0.5, H * 0.64) },
          { c: 'p vent', d: b.v(0.76, 0.86, H * 0.5) },
        )
      }
      const q = P(AX, a.y, a.z * H + H)
      const num = lb > 0.85 && !a.dead
      it(p, a.o, {
        cls: tap ? 'tapme' : '',
        tap,
        no: num ? String(a.i + 1) : '',
        noc: full ? 'no is-full' : 'no',
        nt: `matrix(0.866 0.5 -0.866 0.5 ${f(q[0])} ${f(q[1])})`,
      })
    })

  // The ceiling: the largest size there is.
  if (ceil > 0.02) {
    const zt = 6 * H
    const top = P(AX, 0, Math.min(6, topZ + 1) * H)
    const lid = P(AX, 0, zt)
    const r = P(AX + 0.88, -0.88, zt)
    const s: PaintPath[] = [
      { c: 'p ceil', d: pl([P(AX - 0.88, 0.88, zt), P(AX + 0.88, 0.88, zt), P(AX + 0.88, -0.88, zt), P(AX - 0.88, -0.88, zt)]) + 'Z' },
    ]
    if (top[1] - lid[1] > 30) {
      s.push({
        c: 'p ghost',
        d:
          pl([P(AX - a0, a0, (topZ + 1) * H), P(AX - a0, a0, zt)]) +
          ' ' +
          pl([P(AX + a0, a0, (topZ + 1) * H), P(AX + a0, a0, zt)]) +
          ' ' +
          pl([P(AX + a0, -a0, (topZ + 1) * H), P(AX + a0, -a0, zt)]),
      })
    }
    it(s, ceil)
    labels.push({ x: f(r[0] + 9), y: f(r[1] + 1), y2: f(r[1] + 18), a: 'start', t: 'Largest size', s: 'the ceiling', sc: 'sb' })
  }

  // The database: a drum of units, filling with load.
  qline(DX - 1.08, qd)
  const [cx, cy] = P(DX, 0)
  const rx = 47
  const ry = 27.1
  const ht = nd * DH
  const yt = cy - ht
  const lv = cy - ht * fd
  const arc = (y: number) => `M${f(cx - rx)} ${f(y)} A${rx} ${ry} 0 0 0 ${f(cx + rx)} ${f(y)}`
  const wall = (y: number) => `${arc(cy)} L${f(cx + rx)} ${f(y)} A${rx} ${ry} 0 0 1 ${f(cx - rx)} ${f(y)}Z`
  const db: PaintPath[] = [{ c: 'p ml', d: wall(yt) }]
  if (fd > 0.01) db.push({ c: 'p ol', d: wall(lv) })
  db.push(
    {
      c: 'shade',
      d: `M${f(cx + 9)} ${f(yt + ry * 0.98)} L${f(cx + 9)} ${f(cy + ry * 0.98)} A${rx} ${ry} 0 0 0 ${f(cx + rx)} ${f(cy)} L${f(cx + rx)} ${f(yt)} A${rx} ${ry} 0 0 1 ${f(cx + 9)} ${f(yt + ry * 0.98)}Z`,
    },
    { c: 'p eg', d: wall(yt) },
  )
  for (let i = 1; i < nd - 0.05; i++) db.push({ c: 'p eg', d: arc(cy - i * DH) })
  db.push({ c: fd > 0.985 ? 'p ot' : 'p mt', d: `M${f(cx - rx)} ${f(yt)} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z` })
  it(db, 1, { cls: m.tapDb ? 'tapme' : '', tap: m.tapDb ? act.addDb : undefined })

  // Names.
  const lab = (p: Pt, dx: number, dy: number, t: string, s: string, hot = false, a: Label['a'] = 'middle') =>
    labels.push({ x: f(p[0] + dx), y: f(p[1] + dy), y2: f(p[1] + dy + 17), a, t, s, sc: hot ? 'sb is-hot' : 'sb' })
  lab(P(0, 0), -34, 54, 'Users', m.k === 3 ? rps + ' requests/s' : m.L + '× load')
  if (lb > 0.3) lab(P(LX, 0), 8, -64, 'Load balancer', 'picks one that is up', false, 'start')
  const low = seen.reduce((t, a) => (a.o > 0.5 && a.y >= t.y ? a : t), seen[0])
  const up = m.n - m.dead.length
  lab(
    P(AX, low.y),
    -42 + 34 * lb,
    56 - 3 * lb,
    m.lb ? 'App × ' + m.n : 'App tier',
    m.down || !up ? 'down' : pc(m.ra) + (m.lb ? ' busy each' : ' busy'),
    m.down || !up || m.ra >= 0.9,
  )
  lab([cx, cy], 62, -46, 'Database', pc(m.rd) + ' busy', m.rd >= 0.9, 'start')
  const flag = (x: number, y: number, t: string) => {
    const w = t.length * 7.7 + 20
    flags.push({ t, x: f(x), y: f(y - 16), d: `M${f(x - w / 2)} ${f(y - 34)}h${f(w)}v26h${f(-w / 2 + 6)}l-6 7l-6 -7h${f(-w / 2 + 6)}Z` })
  }
  if (m.hot === 'db') flag(cx, yt - ry - 2, 'Bottleneck')
  if (m.hot === 'app') {
    const p = P(AX, 0, (topZ + 1) * H)
    flag(p[0], p[1] - 29, 'Bottleneck')
  }
  if (m.bub) {
    const p = m.qd ? P(DX - 1.08 - (m.qd - 1) * 0.3, 0, 14) : P(DX - 1.6, 0, 14)
    flag(p[0], p[1], m.bub)
  }
  return { ground, packets, items, labels, flags }
}

// ---------- Inset charts ----------

interface InsetText {
  readonly x: number
  readonly y: number
  readonly t: string
  readonly c: string
  readonly a: 'start' | 'middle' | 'end'
}

function inset(m: Model, s: SceneState) {
  const p: PaintPath[] = []
  const t: InsetText[] = []
  const T = (x: number, y: number, str: string, c = '', a: InsetText['a'] = 'start') => t.push({ x, y, t: str, c: 'it ' + c, a })
  const A = (c: string, d: string) => p.push({ c: 'p ' + c, d })
  const dot = (x: number, y: number, hot = false) =>
    p.push({ c: hot ? 'dot h' : 'dot', d: `M${f(x - 5.5)} ${f(y)}a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0Z` })
  const curve = (fn: (v: number) => Pt, a: number, b: number) => {
    const q: Pt[] = []
    for (let i = 0; i <= 40; i++) q.push(fn(a + ((b - a) * i) / 40))
    return pl(q)
  }
  let vb = '0 0 230 146'
  let cls = 'st-inset'
  let label = ''
  const axes = () => A('ax', 'M10 28V126H222')

  if (m.k === 1) {
    axes()
    const X = (l: number) => 14 + ((l - 1) / 5) * 200
    const Y = (v: number) => 122 - (Math.min(v, 330) / 330) * 90
    const on = s.add
    A(on ? 'ln' : 'ln h', curve((l) => [X(l), Y(28 / (1 - 0.3 * l))], 1, 3.05))
    A(on ? 'ln k' : 'ln', pl([[X(1), Y(40)], [X(6), Y(40)]]))
    T(10, 14, 'Latency as requests grow', 'k')
    T(X(3.05) + 7, 42, 'one unit', on ? '' : 'h')
    T(222, Y(40) - 8, 'a unit per 1×', on ? 'k' : '', 'end')
    T(222, 142, '6×', '', 'end')
    T(10, 142, '1×')
    if (on) dot(X(m.L), Y(40))
    else dot(X(Math.min(m.L, 3.05)), Y(m.L < 3.1 ? 28 / (1 - 0.3 * m.L) : 330), true)
    label = 'Latency stays flat when a unit is added per 1× of requests and climbs steeply when it is not'
  }
  if (m.k === 2) {
    vb = '0 0 310 150'
    cls += ' is-wide'
    const idx = 100 - m.slow
    TAPE.forEach((v, i) => {
      const h = Math.max(2.5, (v / 900) * 104)
      const x = 5 + i * 3
      p.push({ c: v > m.v + 0.01 ? 'bar h' : 'bar', d: `M${x} 130v${f(-h)}h2.3v${f(h)}Z` })
    })
    const x = 4.6 + idx * 3
    A('ax', 'M5 131H305')
    A('ln k', `M${f(x)} 134V${m.v > 300 ? 50 : 74}`)
    T(x > 250 ? x - 6 : x + 6, m.v > 300 ? 60 : 84, (s.pct === 'avg' ? 'average' : s.pct) + ', ' + m.v + ' ms', 'k', x > 250 ? 'end' : 'start')
    T(5, 14, '100 requests, fastest to slowest', 'k')
    T(5, 147, 'fast')
    T(305, 147, 'slow', '', 'end')
    label = '100 requests sorted by latency, with those slower than ' + m.v + ' ms marked'
  }
  if (m.k === 3) {
    const X = (r: number) => 12 + r * 206
    const Y = (r: number) => 122 - (Math.min(1 / (1 - r), 21) / 21) * 90
    p.push({ c: 'band', d: `M${f(X(0.7))} 28H${f(X(0.8))}V126H${f(X(0.7))}Z` })
    axes()
    A('ln k', curve((r) => [X(r), Y(r)], 0, 0.952))
    T(10, 14, 'Waiting against how busy it is', 'k')
    T(X(0.68), 66, 'climbs past 70–80%', '', 'end')
    T(10, 142, '0%')
    T(222, 142, '100%', '', 'end')
    const ra = m.ra
    const rd = Math.min(m.rd, 0.952)
    dot(X(ra), Y(ra))
    dot(X(rd), Y(rd), m.rd >= 0.7)
    T(X(ra), Y(ra) - 11, 'app', 'k', 'middle')
    T(X(rd) + (rd < 0.5 ? 9 : -9), Y(rd) + (rd > 0.9 ? 5 : -9), 'database', m.rd >= 0.7 ? 'h' : 'k', rd < 0.5 ? 'start' : 'end')
    label = 'Waiting time climbs steeply once a resource is more than 70 to 80 percent busy'
  }
  if (m.k === 4) {
    const cx = 92
    const cy = 82
    const r = 40
    const at = (d: number): Pt => [cx + r * Math.cos((d * Math.PI) / 180), cy + r * Math.sin((d * Math.PI) / 180)]
    const seg: Pt[] = [[-70, 10], [50, 130], [170, 250]]
    seg.forEach(([a, b], i) => {
      const st = at(a)
      const e = at(b)
      const on = i === m.ph
      A(on ? 'ln h' : 'ln', `M${f(st[0])} ${f(st[1])} A${r} ${r} 0 0 1 ${f(e[0])} ${f(e[1])}`)
      const k = ((b + 90) * Math.PI) / 180
      const hd = (d: number): Pt => [e[0] - 9 * Math.cos(k + d), e[1] - 9 * Math.sin(k + d)]
      A(on ? 'ln h' : 'ln', pl([hd(0.5), e, hd(-0.5)]))
    })
    const stops: [number, string, number, number, InsetText['a']][] = [
      [-90, 'Measure', 0, -13, 'middle'],
      [30, 'Find it', 12, 5, 'start'],
      [150, 'Fix it', -12, 5, 'end'],
    ]
    stops.forEach(([d, str, dx, dy, a], i) => {
      const q = at(d)
      dot(q[0], q[1], i === m.ph)
      T(q[0] + dx, q[1] + dy, str, i === m.ph ? 'k' : '', a)
    })
    label = 'A loop: measure, find the bottleneck, fix it, measure again'
  }
  if (m.k === 5 || m.k === 6) {
    axes()
    const X = (n: number) => 14 + ((n - 1) / 5) * 200
    const Y = (v: number) => 122 - (v / 17) * 90
    const cu = (n: number) => Math.pow(n, 1.55)
    const v = m.k === 5
    A(v ? 'ln' : 'ln k', pl([[X(1), Y(1)], [X(6), Y(6)]]))
    A(v ? 'ln k' : 'ln', curve((n) => [X(n), Y(cu(n))], 1, 6))
    T(10, 14, 'Cost as you grow', 'k')
    T(X(4.7), Y(cu(4.7)) - 8, 'one bigger box', v ? 'k' : '', 'end')
    T(222, Y(6) + 24, 'more small boxes', v ? '' : 'k', 'end')
    T(10, 142, '1 unit')
    T(222, 142, '6 units', '', 'end')
    dot(X(m.n), v ? Y(cu(m.n)) : Y(m.n))
    label = 'One bigger box costs more per unit as it grows, small boxes grow roughly in a line'
  }
  if (m.k === 7) {
    axes()
    const X = (x: number) => 12 + x * 208
    const Y = (v: number) => 124 - (v / 6.4) * 92
    const a = m.sit
    const auto = m.pick === 'no' && s.sit === 4
    A('ln h', pl(a.line.map((q) => [X(q[0]), Y(q[1])])))
    const cap: Pt[] = auto
      ? [[0, 1], [0.41, 1], [0.41, 4.2], [0.59, 4.2], [0.59, 1], [1, 1]]
      : [[0, m.n], [1, m.n]]
    A('ln k', pl(cap.map((q) => [X(q[0]), Y(q[1])])))
    T(10, 14, 'Load', 'h')
    T(44, 14, 'against capacity, one day', 'k')
    T(222, Y(auto ? 1 : m.n) - 7, 'capacity', 'k', 'end')
    T(222, 142, '24:00', '', 'end')
    T(10, 142, '00:00')
    label = 'App capacity against load over one day for this situation'
  }
  return { vb, cls, paths: p, texts: t, label }
}

// ---------- The visual ----------

function ScalingScene({ step }: VisualProps) {
  const [s, setS] = useState<SceneState>(INITIAL)
  const k = Math.max(1, STEP_IDS.indexOf(step.id as (typeof STEP_IDS)[number]) + 1)
  const m = model(s, k)
  const cur = useEased(target(m))

  const set = (patch: Partial<SceneState>) => setS((prev) => ({ ...prev, ...patch }))
  const bump = (key: 'appU' | 'dbU' | 'n', d: number, lo: number, hi: number) =>
    setS((prev) => ({ ...prev, [key]: clamp(prev[key] + d, lo, hi) }))
  const kill = (i: number) =>
    setS((prev) => ({ ...prev, dead: prev.dead.includes(i) ? prev.dead.filter((x) => x !== i) : [...prev.dead, i] }))
  const scene = draw(m, cur, s.rps, {
    kill,
    toggleDown: () => setS((prev) => ({ ...prev, down: !prev.down })),
    addApp: () => bump('appU', 1, 3, 6),
    addDb: () => bump('dbU', 1, 1, 3),
  })
  const ins = inset(m, s)
  const pick = s.picks[s.sit]

  return (
    <div className="scene" data-step={k}>
      <div className="st-top">
        <div className="st-tag">{m.title}</div>
        <dl className="st-read">
          {m.reads.map((r) => (
            <div key={r.k} className={r.hot ? 'is-hot' : undefined}>
              <dt>{r.k}</dt>
              <dd>{r.v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="st-scene">
        <svg viewBox="0 0 720 384" role="img" aria-label={`${m.title}. ${m.cap}`}>
          {scene.ground.map((g, i) => (
            <path key={`g${i}`} className={g.c} d={g.d} style={{ opacity: g.o }} />
          ))}
          {scene.packets.map((pk, i) => (
            <g
              key={`k${i}`}
              className="pk"
              style={{ offsetPath: pk.path, offsetDistance: pk.at, animationDuration: pk.dur, animationDelay: pk.delay } as CSSProperties}
            >
              <path className="p qt" d="M0 -14 L8.4 -9 L0 -4 L-8.4 -9 Z" />
              <path className="p ql" d="M-8.4 -9 L0 -4 L0 5 L-8.4 0 Z" />
              <path className="p qr" d="M8.4 -9 L0 -4 L0 5 L8.4 0 Z" />
            </g>
          ))}
          {scene.items.map((item, i) => (
            <g key={`i${i}`} className={item.cls || undefined} onClick={item.tap} style={{ opacity: item.o }}>
              {item.paths.map((q, j) => (
                <path key={j} className={q.c} d={q.d} />
              ))}
              {item.no && (
                <text className={item.noc} transform={item.nt} textAnchor="middle" dominantBaseline="central">
                  {item.no}
                </text>
              )}
            </g>
          ))}
          {scene.labels.map((l) => (
            <g key={l.t}>
              <text className="nm" x={l.x} y={l.y} textAnchor={l.a}>
                {l.t}
              </text>
              <text className={l.sc} x={l.x} y={l.y2} textAnchor={l.a}>
                {l.s}
              </text>
            </g>
          ))}
          {scene.flags.map((fl) => (
            <g key={fl.t}>
              <path className="flag" d={fl.d} />
              <text className="flagt" x={fl.x} y={fl.y} textAnchor="middle">
                {fl.t}
              </text>
            </g>
          ))}
        </svg>
        <div className={ins.cls}>
          <svg viewBox={ins.vb} role="img" aria-label={ins.label}>
            {ins.paths.map((q, i) => (
              <path key={i} className={q.c} d={q.d} />
            ))}
            {ins.texts.map((q, i) => (
              <text key={i} className={q.c} x={f(q.x)} y={f(q.y)} textAnchor={q.a}>
                {q.t}
              </text>
            ))}
          </svg>
        </div>
      </div>

      <div className="st-ctl">
        {k === 1 && (
          <>
            <Range label="Requests" min={1} max={6} step={1} value={s.load} text={s.load + '×'} onChange={(v) => set({ load: v })} />
            <Switch on={s.add} onClick={() => set({ add: !s.add })}>
              Add a unit for every 1× of requests
            </Switch>
          </>
        )}
        {k === 2 && (
          <>
            <div className="sg" role="group" aria-label="Which request to follow">
              {(
                [
                  ['avg', 'Average'],
                  ['p50', 'p50'],
                  ['p95', 'p95'],
                  ['p99', 'p99'],
                ] as const
              ).map(([id, t]) => (
                <button key={id} className="bt" type="button" aria-pressed={s.pct === id} onClick={() => set({ pct: id })}>
                  {t}
                </button>
              ))}
            </div>
            <Range label="Calls per page" min={1} max={100} step={1} value={s.calls} text={String(s.calls)} onChange={(v) => set({ calls: v })} />
          </>
        )}
        {k === 3 && (
          <>
            <Range label="Requests/s" min={200} max={1400} step={100} value={s.rps} text={String(s.rps)} onChange={(v) => set({ rps: v })} />
            <Stepper label="App" thing="an app unit" value={s.appU} min={3} max={6} onChange={(d) => bump('appU', d, 3, 6)} />
            <Stepper label="Database" thing="a database unit" value={s.dbU} min={1} max={3} onChange={(d) => bump('dbU', d, 1, 3)} />
          </>
        )}
        {k === 4 && (
          <>
            <button className="bt is-main" type="button" onClick={() => set({ loop: (s.loop + 1) % LOOPS.length })}>
              {LOOPS[s.loop].btn}
            </button>
            <span className="st-round">Round {Math.floor(s.loop / 3) + 1} of 3</span>
          </>
        )}
        {k === 5 && (
          <>
            <Range label="Machine size" min={1} max={6} step={1} value={s.n} text={s.n + ' of 6'} onChange={(v) => set({ n: v })} />
            <button className="bt" type="button" aria-pressed={s.down} onClick={() => set({ down: !s.down })}>
              {s.down ? 'Bring it back' : 'Take it down'}
            </button>
          </>
        )}
        {k === 6 && (
          <>
            <Stepper label="Instances" thing="an instance" value={s.n} min={1} max={6} onChange={(d) => bump('n', d, 1, 6)} />
            <div className="sp">
              <span>Up or down</span>
              <div className="inst">
                {Array.from({ length: s.n }, (_, i) => (
                  <button
                    key={i}
                    className="bt"
                    type="button"
                    aria-pressed={!s.dead.includes(i)}
                    aria-label={`Instance ${i + 1}${s.dead.includes(i) ? ', down' : ', up'}`}
                    onClick={() => kill(i)}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        {k === 7 && (
          <>
            <div className="sit">
              <b>{m.sit.t}</b>
              <span>{m.sit.s}</span>
            </div>
            {!pick ? (
              <div className="st-choices">
                <button className="bt" type="button" onClick={() => set({ picks: { ...s.picks, [s.sit]: 'up' } })}>
                  Get a bigger instance
                </button>
                <button className="bt" type="button" onClick={() => set({ picks: { ...s.picks, [s.sit]: 'no' } })}>
                  Do something else
                </button>
              </div>
            ) : (
              <button
                className="bt is-main"
                type="button"
                onClick={() => set(s.sit < 4 ? { sit: s.sit + 1 } : { sit: 0, picks: {} })}
              >
                {s.sit < 4 ? 'Next situation' : 'Go again'}
              </button>
            )}
          </>
        )}
      </div>
      <p className="st-cap" aria-live="polite">
        {m.cap}
      </p>
      <p className="st-note">Numbers are illustrative.</p>
    </div>
  )
}

function Range(props: {
  label: string
  min: number
  max: number
  step: number
  value: number
  text: string
  onChange: (v: number) => void
}) {
  const { label, min, max, step, value, text, onChange } = props
  const pct = (((value - min) / (max - min)) * 100).toFixed(1) + '%'
  return (
    <label className="fld">
      <span>{label}</span>
      <input
        className="rg"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--v': pct } as CSSProperties}
      />
      <output>{text}</output>
    </label>
  )
}

function Switch({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button className="sw" type="button" aria-pressed={on} onClick={onClick}>
      <i aria-hidden="true" />
      <span>{children}</span>
    </button>
  )
}

function Stepper(props: { label: string; thing: string; value: number; min: number; max: number; onChange: (d: number) => void }) {
  const { label, thing, value, min, max, onChange } = props
  return (
    <div className="sp">
      <span>{label}</span>
      <button className="bt" type="button" aria-label={`Remove ${thing}`} disabled={value <= min} onClick={() => onChange(-1)}>
        −
      </button>
      <output>{value}</output>
      <button className="bt" type="button" aria-label={`Add ${thing}`} disabled={value >= max} onClick={() => onChange(1)}>
        +
      </button>
    </div>
  )
}

/** The Scaling Fundamentals scene, for all seven of its Steps. */
export const scalingScene: Visual = Object.assign(ScalingScene, { stepIds: STEP_IDS })
