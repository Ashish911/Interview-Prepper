import { Component, type CSSProperties } from 'react'
import '../../styles/scaling-scene.css'

/*
 * The shared isometric scene from docs/Design ("Interview-Prepper Scaling",
 * class Scene), ported to React. A Topic describes each Step as a plain spec:
 * the objects on stage (people, server units, database drums, appliances,
 * buckets, trays, screens, tokens, stairs), the roads between them, requests
 * flowing along the roads, queues, zones, flags, an inset chart, readouts,
 * controls and a caption. The scene draws the spec, and every object keeps its
 * identity from one Step to the next, so it eases to its new place instead of
 * popping. The code stays close to the design's so later design drops diff
 * cleanly. The accent always means load.
 */

/** A Step's own settings: the numbers, flags and choices its controls change. */
export type Bag = Record<string, any>
export type Pt = readonly [number, number]
type Anchor = string

/** users, unit, cyl, box, dark, bucket, tray, screen, tok, step or floor. */
export type NodeKind = string
/** The mark on a dark appliance: split, merge, fan, clock, list, relay or filter. */
export type GlyphKind = string

/** One object on stage. Which fields matter depends on its kind. */
export interface SceneNode {
  id: string
  t: NodeKind
  x: number
  y: number
  z?: number
  /** How full of load it is, 0–1, drawn in the accent. */
  f?: number
  /** How many: people, stacked units, database units, or a step's height. */
  n?: number
  /** Scale. */
  s?: number
  /** Items waiting in a tray, or cubes on a floor. */
  q?: number
  label?: string
  sub?: string
  lab?: string | readonly (number | string)[]
  hot?: boolean
  ring?: boolean
  lit?: boolean
  dead?: boolean
  ghost?: boolean
  pad?: boolean
  no?: number | string
  tap?: () => void
  up?: number
  from?: readonly number[]
  g?: GlyphKind
  a?: number
  h?: number
  len?: number
  cells?: number
  marks?: boolean
  bad?: boolean
  old?: boolean
  hi?: number
  dim?: boolean
  grid?: readonly number[]
  ax?: number
  ay?: number
}

export interface Road {
  p: readonly (readonly number[])[]
  /** A road style other than the plain road: 'later', 'off', 'wire', 'wire is-on'. */
  k?: string
}

export interface Flow {
  p: readonly (readonly number[])[]
  load?: number
  slow?: boolean
  k?: string
}

export interface QueueSpec {
  id: string
  x: number
  y: number
  q: number
  dx?: number
  dy?: number
}

export interface Zone {
  b: readonly number[]
  t: string
  at: readonly number[]
  a?: Anchor
  dead?: boolean
}

export interface FlagSpec {
  t: string
  at?: string
  p?: readonly number[]
  dx?: number
  up?: number
}

export interface Control {
  range?: boolean
  sw?: boolean
  step?: boolean
  seg?: boolean
  btn?: boolean
  t: string
  [key: string]: unknown
}

export interface Chart {
  vb: string
  cls: string
  label: string
  paths: { c: string; d: string }[]
  texts: { x: string; y: string; t: string; c: string; a: Anchor }[]
  T: (x: number, y: number, s: string, c?: string, a?: Anchor) => Chart
  A: (c: string, d: string) => Chart
  dot: (x: number, y: number, hot?: boolean) => Chart
  line: (c: string, pts: readonly (readonly number[])[]) => Chart
  curve: (c: string, fn: (v: number) => readonly number[], a: number, b: number, n?: number) => Chart
  rect: (c: string, x: number, y: number, w: number, h: number) => Chart
  axes: () => Chart
}

/** What a Step draws: worked out afresh from its settings on every render. */
export interface Spec {
  title: string
  cam?: readonly number[]
  nodes: SceneNode[]
  roads?: Road[]
  flows?: Flow[]
  queues?: QueueSpec[]
  zones?: Zone[]
  flags?: FlagSpec[]
  inset?: Chart
  reads: readonly (readonly [string, string, boolean?])[]
  cap: string
  note?: string
  ctl: Control[]
}

export interface Controls {
  range: (t: string, k: string, lo: number, hi: number, st: number, fmt?: (v: number) => string) => Control
  sw: (t: string, k: string, also?: Bag) => Control
  step: (t: string, k: string, lo: number, hi: number, one: string) => Control
  seg: (t: string, k: string, opts: readonly (readonly [unknown, string])[], show?: boolean) => Control
  btn: (t: string, fn: () => void, main?: boolean) => Control
}

/** One Step of a Topic's scene: its starting settings, and how to draw them. */
export interface SceneStep {
  s: Bag
  f: (s: Bag, c: Controls, put: (o: Bag) => void) => Spec
}

// ---------- Geometry: x is the request path, y is side by side, z is up ----------

const U = 44
const C = U * 0.8660254
const S = U * 0.5
const f = (n: number) => n.toFixed(1)
const p = (c: string, d: string) => ({ c: 'p ' + c, d })

/** The camera: where ground (0, 0) lands in the 720 × 384 view. Panned per Step. */
const o: [number, number] = [170, 104]
const P = (x: number, y: number, z = 0): Pt => [o[0] + (x - y) * C, o[1] + (x + y) * S - z]
const pl = (a: readonly (readonly number[])[]) => 'M' + a.map((q) => f(q[0]) + ' ' + f(q[1])).join(' L')

function box(x: number, y: number, z: number, ax: number, ay: number, h: number) {
  const at = (i: number, j: number, k: number) => P(x + i * ax, y + j * ay, z + k)
  const s = (A: readonly [number, number], B: readonly [number, number], lo: number, hi: number) =>
    pl([at(A[0], A[1], lo), at(B[0], B[1], lo), at(B[0], B[1], hi), at(A[0], A[1], hi)]) + 'Z'
  return {
    l: (lo: number, hi: number) => s([-1, 1], [1, 1], lo, hi),
    r: (lo: number, hi: number) => s([1, 1], [1, -1], lo, hi),
    t: pl([at(-1, 1, h), at(1, 1, h), at(1, -1, h), at(-1, -1, h)]) + 'Z',
    v: (m: number, e: number, t: number) => pl([at(-1 + 2 * m, 1, t), at(-1 + 2 * e, 1, t)]),
  }
}
type Box = ReturnType<typeof box>

const dia = (x: number, y: number, a: number, b = a) => pl([P(x - a, y + b), P(x + a, y + b), P(x + a, y - b), P(x - a, y - b)]) + 'Z'

function solid(b: Box, h: number, fl: number, ex: { c: string; d: string }[] = []) {
  const r = [p('ml', b.l(0, h)), p('mr', b.r(0, h))]
  if (fl > 0.01) r.push(p('ol', b.l(0, h * Math.min(1, fl))), p('or', b.r(0, h * Math.min(1, fl))))
  return r.concat([p('eg', b.l(0, h)), p('eg', b.r(0, h)), p(fl > 0.97 ? 'ot' : 'mt', b.t)], ex)
}

const cube = (x: number, y: number, z: number, a: number, h: number) => {
  const b = box(x, y, z, a, a, h)
  return [p('ql', b.l(0, h)), p('qr', b.r(0, h)), p('qt', b.t)]
}

function cyl(x: number, y: number, z: number, n: number, fl: number, k: number, D0 = 32) {
  const [cx, cy] = P(x, y, z)
  const rx = 47 * k
  const ry = 27.1 * k
  const D = D0 * k
  const yt = cy - n * D
  const A = f(rx) + ' ' + f(ry)
  const arc = (q: number) => 'M' + f(cx - rx) + ' ' + f(q) + ' A' + A + ' 0 0 0 ' + f(cx + rx) + ' ' + f(q)
  const wall = (q: number) => arc(cy) + ' L' + f(cx + rx) + ' ' + f(q) + ' A' + A + ' 0 0 1 ' + f(cx - rx) + ' ' + f(q) + 'Z'
  const r: { c: string; d: string }[] = [p('ml', wall(yt))]
  const w = 9 * k
  if (fl > 0.01) r.push(p('ol', wall(cy - n * D * Math.min(1, fl))))
  r.push(
    {
      c: 'shade',
      d: `M${f(cx + w)} ${f(yt + ry * 0.98)} L${f(cx + w)} ${f(cy + ry * 0.98)} A${A} 0 0 0 ${f(cx + rx)} ${f(cy)} L${f(cx + rx)} ${f(yt)} A${A} 0 0 1 ${f(cx + w)} ${f(yt + ry * 0.98)}Z`,
    },
    p('eg', wall(yt)),
  )
  for (let i = 1; i < n - 0.05; i++) r.push(p('eg', arc(cy - i * D)))
  r.push(p(fl > 0.985 ? 'ot' : 'mt', `M${f(cx - rx)} ${f(yt)} a${A} 0 1 0 ${f(2 * rx)} 0 a${A} 0 1 0 ${f(-2 * rx)} 0Z`))
  return r
}

function pawn(sx: number, sy: number, k: number, c = '') {
  const w = 10 * k
  return [
    p('pawn ' + c, `M${f(sx - w)} ${f(sy)} C${f(sx - w)} ${f(sy - 24 * k)} ${f(sx + w)} ${f(sy - 24 * k)} ${f(sx + w)} ${f(sy)} A${f(w)} ${f(5.4 * k)} 0 0 1 ${f(sx - w)} ${f(sy)}Z`),
    p('pawn ' + c, `M${f(sx - 7.6 * k)} ${f(sy - 25 * k)}a${f(7.6 * k)} ${f(7.6 * k)} 0 1 0 ${f(15.2 * k)} 0a${f(7.6 * k)} ${f(7.6 * k)} 0 1 0 ${f(-15.2 * k)} 0Z`),
  ]
}

// ---------- Helpers the Topics' Steps use ----------

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const pc = (r: number) => Math.round(clamp(r, 0, 1) * 100) + '%'
export const queue = (r: number) => (r < 0.7 ? 0 : r < 0.8 ? 1 : r < 0.9 ? 2 : r < 1 ? 4 : 6)
export const num = (n: number) => Math.round(n).toLocaleString('en-US')
/** n positions side by side, centred on 0. */
export const rows = (n: number, gap = 1.6) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap)

/** A small chart for the corner, built up by chaining. */
export function chart(title: string, wide = false): Chart {
  const ch: Chart = {
    vb: wide ? '0 0 310 150' : '0 0 230 146',
    cls: 'st-inset' + (wide ? ' is-wide' : ''),
    label: title,
    paths: [],
    texts: [],
    T: (x, y, s, c, a) => {
      ch.texts.push({ x: f(x), y: f(y), t: s, c: 'it ' + (c ?? ''), a: a ?? 'start' })
      return ch
    },
    A: (c, d) => {
      ch.paths.push(p(c, d))
      return ch
    },
    dot: (x, y, hot) => {
      ch.paths.push({ c: hot ? 'dot h' : 'dot', d: `M${f(x - 5.5)} ${f(y)}a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0Z` })
      return ch
    },
    line: (c, pts) => ch.A(c, plain(pts)),
    curve: (c, fn, a, b, n = 40) => ch.A(c, plain(Array.from({ length: n + 1 }, (_, i) => fn(a + ((b - a) * i) / n)))),
    rect: (c, x, y, w, h) => {
      ch.paths.push({ c, d: `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z` })
      return ch
    },
    axes: () => ch.A('ax', wide ? 'M10 28V128H302' : 'M10 28V126H222'),
  }
  return ch.T(10, 14, title, 'k')
}

/** A chart path in its own coordinates, not the scene's. */
const plain = (a: readonly (readonly number[])[]) => 'M' + a.map((q) => f(q[0]) + ' ' + f(q[1])).join(' L')

export function bars(title: string, list: readonly { v: number; l: string; t: string; hot?: boolean }[], max = 1) {
  const ch = chart(title)
  const w = Math.min(44, 200 / list.length - 12)
  const g = 212 / list.length
  list.forEach((b, i) => {
    const h = Math.max(2, clamp(b.v / max, 0, 1.02) * 84)
    const x = 10 + i * g
    ch.rect(b.hot ? 'bar h' : 'bar', x, 124 - h, w, h)
    ch.T(x + w / 2, 118 - h, b.l, b.hot ? 'h' : 'k', 'middle')
    ch.T(x + w / 2, 141, b.t, '', 'middle')
  })
  return ch.A('ax', 'M6 124H222')
}

// ---------- Drawing ----------

function glyph(kind: GlyphKind | undefined, x: number, y: number, z: number) {
  const T = (a: number, b: number) => P(x + a, y + b, z)
  const L = (...q: (readonly Pt[])[]) => p('lg', q.map((s) => pl(s.map((v) => T(v[0], v[1])))).join(' '))
  if (kind === 'split') return [L([[-0.38, 0], [-0.05, 0], [0.32, -0.33]], [[-0.05, 0], [0.36, 0]], [[-0.05, 0], [0.32, 0.33]])]
  if (kind === 'merge') return [L([[-0.34, -0.33], [0.05, 0], [0.38, 0]], [[-0.36, 0], [0.05, 0]], [[-0.34, 0.33], [0.05, 0]])]
  if (kind === 'fan')
    return [L([[0, 0], [0.36, -0.36]], [[0, 0], [0.4, 0]], [[0, 0], [0.36, 0.36]], [[0, 0], [-0.36, 0.36]], [[0, 0], [-0.36, -0.36]])]
  if (kind === 'clock') {
    const r = 0.38
    const c = Array.from({ length: 25 }, (_, i): Pt => [r * Math.cos((i * Math.PI) / 12), r * Math.sin((i * Math.PI) / 12)])
    return [L(c, [[0, -0.22], [0, 0], [0.2, 0.06]])]
  }
  if (kind === 'list') return [L([[-0.36, -0.26], [0.36, -0.26]], [[-0.36, 0], [0.36, 0]], [[-0.36, 0.26], [0.36, 0.26]])]
  if (kind === 'relay') return [L([[-0.36, 0], [0.32, 0]], [[0.08, -0.24], [0.34, 0], [0.08, 0.24]])]
  if (kind === 'filter') return [L([[-0.36, -0.34], [0, -0.06], [0.36, -0.34]], [[-0.36, 0.1], [0, 0.36], [0.36, 0.1]])]
  return []
}

/** An object's paths and height, from its kind and its current (eased) values. */
function body(n: SceneNode, v: readonly number[]) {
  const [x, y, z, fl, nn, s, q] = v
  const H = 28
  const dead = n.dead
  const dash = (b: Box, h: number) => [p('dd', b.l(0, h)), p('dd', b.r(0, h)), p('dd', b.t)]
  const cross = (h: number) => {
    const T = (a: number, b: number) => P(x + a, y + b, z + h)
    return p('dx', pl([T(-0.28, 0), T(0.28, 0)]) + ' ' + pl([T(0, -0.28), T(0, 0.28)]))
  }
  if (n.t === 'users') {
    const at = P(x, y, z)
    const pos: Pt[] = [[17, 9], [-9, 9], [-35, 9], [4, -11], [-22, -11], [30, -11]]
    const sp: Pt[] = nn < 1.5 ? [[0, 6]] : pos
    return {
      p: sp
        .map((a, i) => [a, i] as const)
        .filter(([, i]) => i < Math.round(nn))
        .sort((a, b) => a[0][1] - b[0][1])
        .flatMap(([a, i]) => pawn(at[0] + a[0] * s, at[1] + a[1] * s, s, n.hi && i < n.hi ? 'is-hi' : n.dim ? 'is-dim' : '')),
      h: 44 * s,
    }
  }
  if (n.t === 'unit') {
    const a = 0.66 * s
    const h = H * s
    const out: { c: string; d: string }[] = []
    const tall = Math.ceil(nn - 0.05)
    for (let k = 0; k < tall; k++) {
      const part = Math.min(1, nn - k)
      const b = box(x, y, z + k * h + (1 - part) * 30, a, a, h)
      if (dead || n.ghost) {
        out.push(...dash(b, h))
        continue
      }
      out.push(...solid(b, h, clamp(fl * nn - k, 0, 1), [p('vent', b.v(0.14, 0.5, h * 0.36)), p('vent', b.v(0.14, 0.5, h * 0.64)), p('vent', b.v(0.76, 0.86, h * 0.5))]))
    }
    if (dead) out.push(cross(h * tall))
    return { p: out, h: h * Math.max(1, nn) }
  }
  if (n.t === 'cyl') {
    return {
      p: dead
        ? cyl(x, y, z, nn, 0, s)
            .map((q2) => (q2.c === 'shade' ? q2 : { ...q2, c: 'p dd' }))
            .concat(cross(nn * 32 * s))
        : cyl(x, y, z, nn, fl, s),
      h: nn * 32 * s,
    }
  }
  if (n.t === 'box') {
    const a = (n.a ?? 0.55) * s
    const h = (n.h ?? 30) * s
    const b = box(x, y, z, a, a, h)
    return { p: dead || n.ghost ? dash(b, h).concat(dead ? [cross(h)] : []) : solid(b, h, fl), h }
  }
  if (n.t === 'dark') {
    const a = 0.62 * s
    const h = 14
    const b = box(x, y, z, a, a, h)
    return { p: dead ? dash(b, h).concat(cross(h)) : [p('ll', b.l(0, h)), p('lr', b.r(0, h)), p('lt', b.t), ...glyph(n.g, x, y, z + h)], h }
  }
  if (n.t === 'bucket') {
    const [cx, cy] = P(x, y, z)
    const a = 30 * s
    const b = 42 * s
    const h = 46 * s
    const e = 0.577
    const w = (r: number, yy: number) => f(cx - r) + ' ' + f(yy)
    const l = h * fl
    const rl = a + (b - a) * fl
    const side = `M${w(b, cy - h)} L${w(a, cy)} A${f(a)} ${f(a * e)} 0 0 0 ${f(cx + a)} ${f(cy)} L${f(cx + b)} ${f(cy - h)}`
    return {
      p: [
        p('ml', side + ` A${f(b)} ${f(b * e)} 0 0 1 ${w(b, cy - h)}Z`),
        ...(fl > 0.02
          ? [p('ol', `M${w(rl, cy - l)} L${w(a, cy)} A${f(a)} ${f(a * e)} 0 0 0 ${f(cx + a)} ${f(cy)} L${f(cx + rl)} ${f(cy - l)} A${f(rl)} ${f(rl * e)} 0 0 1 ${w(rl, cy - l)}Z`)]
          : []),
        p('eg', side),
        p('mt', `M${w(b, cy - h)} a${f(b)} ${f(b * e)} 0 1 0 ${f(2 * b)} 0 a${f(b)} ${f(b * e)} 0 1 0 ${f(-2 * b)} 0Z`),
      ],
      h,
    }
  }
  if (n.t === 'tray') {
    const len = n.len ?? 1.3
    const c = n.cells ?? 6
    const h = 9
    const b = box(x, y, z, len, 0.42, h)
    const out = [p('ml', b.l(0, h)), p('mr', b.r(0, h)), p('mt', b.t)]
    const w = (2 * len) / c
    for (let i = 1; i < c; i++) out.push(p('cell', pl([P(x - len + i * w, y + 0.42, z + h), P(x - len + i * w, y - 0.42, z + h)])))
    if (n.marks) return { p: out, h }
    for (let i = c - 1; i >= 0; i--) {
      const op = clamp(q - i, 0, 1)
      if (op > 0.4) {
        const cc = cube(x + len - (i + 0.5) * w, y, z + h, Math.min(0.19, w * 0.36), 13)
        if (n.bad && i === 0) cc.forEach((k) => (k.c += ' is-bad'))
        out.push(...cc)
      }
    }
    return { p: out, h: h + (q > 0 ? 13 : 0) }
  }
  if (n.t === 'screen') {
    const a = 0.62 * s
    const b = box(x, y, z, 0.09, a, 62 * s)
    const T = (k: number, t: number) => P(x + 0.09, y + k * a, z + t * 62 * s)
    const glass = pl([T(0.8, 0.14), T(-0.8, 0.14), T(-0.8, 0.86), T(0.8, 0.86)]) + 'Z'
    return { p: [...solid(b, 62 * s, 0), ...(fl > 0.5 ? [p('or', glass)] : []), p('eg', glass)], h: 62 * s }
  }
  if (n.t === 'tok') {
    const c = cube(x, y, z, 0.24 * s, 19 * s)
    if (n.old) c.forEach((k) => (k.c += ' is-old'))
    return { p: c, h: 19 * s }
  }
  if (n.t === 'step') {
    const b = box(x, y, 0, n.ax ?? 0.95, n.ay ?? 0.95, nn)
    return { p: n.ghost ? dash(b, nn) : solid(b, nn, fl), h: nn }
  }
  if (n.t === 'floor') {
    const [gx, gy] = n.grid ?? [1, 1]
    const b = box(x, y, 0, gx * 0.25 + 0.1, gy * 0.25 + 0.1, 8)
    const out = [p('ml', b.l(0, 8)), p('mr', b.r(0, 8)), p('mt', b.t)]
    const tot = Math.round(q)
    for (let i = 0; i < gx; i++) for (let j = 0; j < gy; j++) if (i * gy + j < tot) out.push(...cube(x + (i - (gx - 1) / 2) * 0.5, y + (j - (gy - 1) / 2) * 0.5, 8, 0.15, 10))
    return { p: out, h: 18 }
  }
  return { p: [] as { c: string; d: string }[], h: 0 }
}

// ---------- The component ----------

export interface SceneProps {
  /** The Topic's Steps, in order. */
  readonly steps: readonly SceneStep[]
  /** 1-based Step to draw. */
  readonly step: number
  /** Settings to start this Step from instead of its defaults, e.g. a Question's situation. */
  readonly setup?: Bag
  /** Keeps a separate set of settings, so a Question's scene doesn't change the lesson's. */
  readonly tag?: string
}

type Values = Record<string, number[]>

/** Each object's animated values: x, y, z, fill, count, scale, queue, opacity. Queues: length. */
function goals(sp: Spec): Values {
  const g: Values = { cam: [170 + (sp.cam ? sp.cam[0] : 0), 104 + (sp.cam ? sp.cam[1] : 0)] }
  sp.nodes.forEach((n) => {
    g['n:' + n.id] = [n.x, n.y, n.z ?? 0, clamp(n.f ?? 0, 0, 1), n.n ?? 1, n.s ?? 1, n.q ?? 0, 1]
  })
  ;(sp.queues ?? []).forEach((q) => {
    g['q:' + q.id] = [q.q]
  })
  return g
}

const PAD: Partial<Record<NodeKind, number>> = { users: 1.15, unit: 0.76, cyl: 1.12, box: 0.7, dark: 0.82, bucket: 0.95 }
const LABEL_SPOT: Record<string, readonly [number, number, Anchor]> = {
  b: [0, 54, 'middle'],
  bl: [-42, 56, 'middle'],
  u: [-34, 54, 'middle'],
  r: [58, -8, 'start'],
  rt: [62, -46, 'start'],
  t: [0, -64, 'middle'],
  tr: [10, -64, 'start'],
  l: [-58, -4, 'end'],
}
const DEFAULT_SPOT: Partial<Record<NodeKind, string>> = { users: 'u', unit: 'bl', cyl: 'rt', dark: 'tr', step: 's' }

interface SceneState {
  readonly bags: Readonly<Record<string, Bag>>
}

export class SceneView extends Component<SceneProps, SceneState> {
  state: SceneState = { bags: {} }
  private cur: Values | null = null
  private goal: Values = {}
  private meta: Record<string, SceneNode | QueueSpec> = {}
  private running = false
  private mounted = false
  private raf = 0
  private bagId = ''

  private put = (patch: Bag) => {
    const id = this.bagId
    this.setState((st) => ({ bags: { ...st.bags, [id]: { ...st.bags[id], ...patch } } }))
  }

  private controls(s: Bag): Controls {
    const set = this.put
    const pct = (v: number, a: number, b: number) => (((v - a) / (b - a)) * 100).toFixed(1) + '%'
    return {
      range: (t, k, lo, hi, st, fmt) => ({ range: true, t, lo, hi, st, v: s[k], pct: pct(s[k], lo, hi), out: fmt ? fmt(s[k]) : String(s[k]), set: (v: number) => set({ [k]: v }) }),
      sw: (t, k, also) => ({ sw: true, t, on: Boolean(s[k]), tap: () => set({ [k]: !s[k], ...also }) }),
      step: (t, k, lo, hi, one) => ({
        step: true,
        t,
        out: String(s[k]),
        less: () => set({ [k]: clamp(s[k] - 1, lo, hi) }),
        more: () => set({ [k]: clamp(s[k] + 1, lo, hi) }),
        atLo: s[k] <= lo,
        atHi: s[k] >= hi,
        la: 'Remove ' + one,
        lb: 'Add ' + one,
      }),
      seg: (t, k, opts, show) => ({ seg: true, t: show ? t : '', al: t, items: opts.map(([v, l]) => ({ t: l, on: s[k] === v, pick: () => set({ [k]: v }) })) }),
      btn: (t, fn, main) => ({ btn: true, t, tap: fn, cls: main ? 'bt is-main' : 'bt' }),
    }
  }

  private sync(sp: Spec) {
    const g = goals(sp)
    sp.nodes.forEach((n) => (this.meta['n:' + n.id] = n))
    ;(sp.queues ?? []).forEach((q) => (this.meta['q:' + q.id] = q))
    if (!this.cur) this.cur = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.slice()]))
    const cur = this.cur
    // New objects drop in from above (or slide in from where they came from) and fade up.
    for (const k in g) {
      if (cur[k]) continue
      const v = g[k].slice()
      if (k[0] === 'n') {
        const m = this.meta[k] as SceneNode
        if (m.from) {
          v[0] = m.from[0]
          v[1] = m.from[1]
          v[2] = m.from[2] ?? 0
        } else v[2] += m.t === 'tok' ? 30 : 44
        v[7] = 0
      }
      if (k[0] === 'q') v[0] = 0
      cur[k] = v
    }
    // Objects that left fade out where they stand, then are forgotten.
    for (const k in cur) {
      if (g[k]) continue
      const v = cur[k].slice()
      if (k[0] === 'n') v[7] = 0
      if (k[0] === 'q') v[0] = 0
      g[k] = v
      if ((k[0] === 'n' ? cur[k][7] : cur[k][0]) < 0.02) {
        delete cur[k]
        delete g[k]
      }
    }
    this.goal = g
  }

  private far() {
    for (const k in this.goal) {
      const c = this.cur?.[k]
      const g = this.goal[k]
      if (c) for (let i = 0; i < g.length; i++) if (Math.abs(c[i] - g[i]) > (Math.abs(g[i]) > 20 || (i === 2 && k[0] === 'n') ? 0.3 : 0.004)) return true
    }
    return false
  }

  componentDidMount() {
    this.mounted = true
    this.settle()
  }

  componentWillUnmount() {
    this.mounted = false
    cancelAnimationFrame(this.raf)
  }

  componentDidUpdate() {
    this.settle()
  }

  private settle() {
    if (this.running || !this.far()) return
    const snap = () => {
      for (const k in this.goal) if (this.cur) this.cur[k] = this.goal[k].slice()
    }
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      snap()
      this.forceUpdate()
      return
    }
    this.running = true
    let last = 0
    const tick = (t: number) => {
      if (!this.mounted) return
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016
      last = t
      const e = 1 - Math.exp(-dt * 7.5)
      for (const k in this.goal) {
        const g = this.goal[k]
        const c = this.cur![k] ?? (this.cur![k] = g.slice())
        for (let i = 0; i < g.length; i++) c[i] += (g[i] - c[i]) * e
      }
      if (this.far()) {
        this.forceUpdate()
        this.raf = requestAnimationFrame(tick)
      } else {
        snap()
        this.running = false
        this.forceUpdate()
      }
    }
    this.raf = requestAnimationFrame(tick)
  }

  private paint(sp: Spec) {
    const cur = this.cur!
    o[0] = cur.cam[0]
    o[1] = cur.cam[1]
    const ground: { c: string; d: string; o: number }[] = []
    const packets: { cls: string; path: string; at: string; dur: string; delay: string }[] = []
    const items: { key: number; cls: string; tap?: () => void; o: number; paths: { c: string; d: string }[]; no: string; noc: string; nt: string }[] = []
    const labels: { x: string; y: string; y2: string; a: Anchor; t: string; s: string; sc: string }[] = []
    const flags: { t: string; x: string; y: string; d: string }[] = []
    const G = (c: string, d: string, a = 1) => ground.push({ c: 'p ' + c, d, o: a })

    ;(sp.zones ?? []).forEach((z) => {
      G('zone' + (z.dead ? ' is-off' : ''), dia((z.b[0] + z.b[2]) / 2, (z.b[1] + z.b[3]) / 2, (z.b[2] - z.b[0]) / 2, (z.b[3] - z.b[1]) / 2))
      const q = P(z.at[0], z.at[1])
      labels.push({ x: f(q[0]), y: f(q[1]), y2: '0', a: z.a ?? 'start', t: z.t, s: '', sc: 'sb' })
    })
    const ns = Object.keys(cur)
      .filter((k) => k[0] === 'n')
      .map((k) => ({ k, n: this.meta[k] as SceneNode, v: cur[k], live: sp.nodes.includes(this.meta[k] as SceneNode) }))
    ns.forEach(({ n, v }) => {
      const a = n.pad === false || n.t === 'step' ? 0 : PAD[n.t]
      if (a) G('pad' + (n.lit ? ' is-lit' : ''), dia(v[0], v[1], n.t === 'users' ? (v[4] < 1.5 ? 0.85 : a) : a * v[5]), v[7])
    })
    const rd = (sp.roads ?? []).map((r) => ({ d: pl(r.p.map((q) => P(q[0], q[1], q[2] ?? 0))), k: r.k }))
    rd.filter((r) => !r.k).forEach((r) => G('roadb', r.d))
    rd.filter((r) => !r.k).forEach((r) => G('road', r.d))
    rd.filter((r) => r.k).forEach((r) => G(r.k!, r.d))
    ns.forEach(({ n, v }) => {
      if (n.ring) G('ring', dia(v[0], v[1], (PAD[n.t] ?? 0.8) * v[5] * 1.1 + 0.06), v[7])
    })
    ;(sp.flows ?? []).forEach((w, wi) => {
      const s = w.p.map((q) => P(q[0], q[1]))
      let len = 0
      for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1])
      if (len < 14) return
      const cnt = clamp(Math.round((len * (w.load ?? 1)) / 190), 1, 14)
      const dur = len / (w.slow ? 46 : 78)
      const off = (wi * 0.37) % 1
      for (let i = 0; i < cnt; i++) {
        const at = ((i + off) / cnt) % 1
        packets.push({ cls: 'pk' + (w.k ? ' ' + w.k : ''), path: `path('${pl(s)}')`, at: (at * 100).toFixed(1) + '%', dur: dur.toFixed(2) + 's', delay: (-at * dur).toFixed(2) + 's' })
      }
    })
    const put = (key: number, paths: { c: string; d: string }[], a: number, x: Partial<(typeof items)[number]> = {}) =>
      items.push({ key, cls: '', o: a, paths, no: '', noc: '', nt: '', ...x })
    const top: Record<string, Pt> = {}
    ns.forEach(({ k, n, v, live }) => {
      const b = body(n, v)
      const c = P(v[0], v[1], v[2] + b.h)
      const flat = n.t === 'unit' || n.t === 'step' || n.t === 'box'
      const full = v[3] > 0.97
      const showNo = n.no != null && v[7] > 0.7 && !n.dead
      top[k.slice(2)] = c
      put(v[0] + v[1] + (n.t === 'tok' ? 0.35 : 0) + v[2] * 0.0005 + (n.up ?? 0), b.p, v[7], {
        cls: (n.tap ? 'tapme' : '') + (n.old ? ' is-old' : ''),
        tap: n.tap,
        no: showNo ? String(n.no) : '',
        noc: 'no' + (full ? ' is-full' : '') + (String(n.no).length > 2 ? ' is-sm' : ''),
        nt: flat ? `matrix(0.866 0.5 -0.866 0.5 ${f(c[0])} ${f(c[1])})` : `translate(${f(c[0])} ${f(c[1])})`,
      })
      if (!live || v[7] < 0.35 || !n.label) return
      const g = P(v[0], v[1], n.t === 'step' ? 0 : v[2])
      const named = typeof n.lab === 'string' ? n.lab : DEFAULT_SPOT[n.t] || 'b'
      const spot = Array.isArray(n.lab)
        ? (n.lab as unknown as readonly [number, number, string])
        : named === 's'
          ? ([n.t === 'step' ? 46 : 40, 30, 'start'] as const)
          : (LABEL_SPOT[named] ?? LABEL_SPOT.b)
      labels.push({ x: f(g[0] + spot[0]), y: f(g[1] + spot[1]), y2: f(g[1] + spot[1] + 17), a: spot[2], t: n.label, s: n.sub ?? '', sc: n.hot ? 'sb is-hot' : 'sb' })
    })
    ;(sp.queues ?? [])
      .concat(
        Object.keys(cur)
          .filter((k) => k[0] === 'q' && !(sp.queues ?? []).some((q) => 'q:' + q.id === k))
          .map((k) => this.meta[k] as QueueSpec),
      )
      .forEach((q) => {
        const v = cur['q:' + q.id]
        if (!v) return
        for (let i = 5; i >= 0; i--) {
          const a = clamp(v[0] - i, 0, 1)
          const x = q.x - i * 0.3 * (q.dx ?? 1)
          const y = q.y - i * 0.3 * (q.dy ?? 0)
          if (a > 0.02) put(x + y - 0.2, cube(x, y, 0, 0.115, 10), a)
        }
      })
    items.sort((a, b) => a.key - b.key)
    ;(sp.flags ?? []).forEach((q) => {
      const c = q.at ? top[q.at] : q.p ? P(q.p[0], q.p[1], q.p[2]) : undefined
      if (!c) return
      const w = q.t.length * 7.7 + 20
      const x = c[0] + (q.dx ?? 0)
      const y = c[1] - 8 - (q.up ?? 0)
      flags.push({ t: q.t, x: f(x), y: f(y - 16), d: `M${f(x - w / 2)} ${f(y - 34)}h${f(w)}v26h${f(-w / 2 + 6)}l-6 7l-6 -7h${f(-w / 2 + 6)}Z` })
    })
    return { ground, packets, items, labels, flags }
  }

  render() {
    const { steps, step, setup, tag = '' } = this.props
    const k = clamp(Math.round(step) || 1, 1, steps.length)
    const def = steps[k - 1]
    this.bagId = k + tag
    const s = { ...def.s, ...setup, ...this.state.bags[this.bagId] }
    const sp = def.f(s, this.controls(s), this.put)
    this.sync(sp)
    const d = this.paint(sp)
    const ins = sp.inset

    return (
      <div className="scene sc">
        <div className="st-top">
          <div className="st-tag">{sp.title}</div>
          <dl className="st-read">
            {sp.reads.map(([key, v, hot]) => (
              <div key={key} className={hot ? 'is-hot' : undefined}>
                <dt>{key}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="st-scene">
          <svg viewBox="0 0 720 384" role="img" aria-label={`${sp.title}. ${sp.cap}`}>
            {d.ground.map((g, i) => (
              <path key={`g${i}`} className={g.c} d={g.d} style={{ opacity: g.o }} />
            ))}
            {d.packets.map((k2, i) => (
              <g
                key={`k${i}`}
                className={k2.cls}
                style={{ offsetPath: k2.path, offsetDistance: k2.at, animationDuration: k2.dur, animationDelay: k2.delay } as CSSProperties}
              >
                <path className="p qt" d="M0 -14 L8.4 -9 L0 -4 L-8.4 -9 Z" />
                <path className="p ql" d="M-8.4 -9 L0 -4 L0 5 L-8.4 0 Z" />
                <path className="p qr" d="M8.4 -9 L0 -4 L0 5 L8.4 0 Z" />
              </g>
            ))}
            {d.items.map((it, i) => (
              <g key={`i${i}`} className={it.cls || undefined} onClick={it.tap} style={{ opacity: it.o }}>
                {it.paths.map((q, j) => (
                  <path key={j} className={q.c} d={q.d} />
                ))}
                {it.no && (
                  <text className={it.noc} transform={it.nt} textAnchor="middle" dominantBaseline="central">
                    {it.no}
                  </text>
                )}
              </g>
            ))}
            {d.labels.map((l, i) => (
              <g key={`l${i}`}>
                <text className="nm" x={l.x} y={l.y} textAnchor={anchor(l.a)}>
                  {l.t}
                </text>
                {l.s && (
                  <text className={l.sc} x={l.x} y={l.y2} textAnchor={anchor(l.a)}>
                    {l.s}
                  </text>
                )}
              </g>
            ))}
            {d.flags.map((fl, i) => (
              <g key={`f${i}`}>
                <path className="flag" d={fl.d} />
                <text className="flagt" x={fl.x} y={fl.y} textAnchor="middle">
                  {fl.t}
                </text>
              </g>
            ))}
          </svg>
          {ins && (
            <div className={ins.cls}>
              <svg viewBox={ins.vb} role="img" aria-label={ins.label}>
                {ins.paths.map((q, i) => (
                  <path key={i} className={q.c} d={q.d} />
                ))}
                {ins.texts.map((q, i) => (
                  <text key={i} className={q.c} x={q.x} y={q.y} textAnchor={anchor(q.a)}>
                    {q.t}
                  </text>
                ))}
              </svg>
            </div>
          )}
        </div>
        <div className="st-ctl">
          {sp.ctl.map((c, i) => (
            <SceneControl key={i} c={c} />
          ))}
        </div>
        <p className="st-cap" aria-live="polite">
          {sp.cap}
        </p>
        <p className="st-note">{sp.note ?? 'Numbers are illustrative.'}</p>
      </div>
    )
  }
}

/** SVG's text-anchor, from the design's plain strings. */
const anchor = (a: string) => a as 'start' | 'middle' | 'end'

function SceneControl({ c }: { c: Control & Record<string, any> }) {
  if (c.range) {
    return (
      <label className="fld">
        <span>{c.t}</span>
        <input
          className="rg"
          type="range"
          min={c.lo}
          max={c.hi}
          step={c.st}
          value={c.v}
          onChange={(e) => c.set(Number(e.target.value))}
          style={{ '--v': c.pct } as CSSProperties}
        />
        <output>{c.out}</output>
      </label>
    )
  }
  if (c.seg) {
    return (
      <div className="sp">
        {c.t && <span>{c.t}</span>}
        <div className="sg" role="group" aria-label={c.al}>
          {c.items.map((b: { t: string; on: boolean; pick: () => void }) => (
            <button key={b.t} className="bt" type="button" aria-pressed={b.on} onClick={b.pick}>
              {b.t}
            </button>
          ))}
        </div>
      </div>
    )
  }
  if (c.sw) {
    return (
      <button className="sw" type="button" aria-pressed={c.on} onClick={c.tap}>
        <i aria-hidden="true" />
        <span>{c.t}</span>
      </button>
    )
  }
  if (c.step) {
    return (
      <div className="sp sq">
        <span>{c.t}</span>
        <button className="bt" type="button" aria-label={c.la} disabled={c.atLo} onClick={c.less}>
          −
        </button>
        <output>{c.out}</output>
        <button className="bt" type="button" aria-label={c.lb} disabled={c.atHi} onClick={c.more}>
          +
        </button>
      </div>
    )
  }
  return (
    <button className={c.cls} type="button" onClick={c.tap}>
      {c.t}
    </button>
  )
}
