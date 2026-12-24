import { Component, type CSSProperties, type KeyboardEvent } from 'react'
import '../../styles/scaling-scene.css'
import '../../styles/step-scene.css'

/*
 * The shared isometric scene from docs/Design ("Interview-Prepper": the
 * engine its Scene, ModuleScene and StepScene classes each carry a copy of),
 * ported to React. A scene describes what it shows as a plain spec: the
 * objects on stage (people, server units, database drums, appliances,
 * buckets, trays, screens, tokens, stairs, blocks, slabs, grids, walls,
 * bridges, phones, documents), the roads between them, requests flowing along
 * the roads, queues, zones, flags, an inset chart, readouts, controls and a
 * caption. The engine draws the spec, and every object keeps its identity
 * from one spec to the next, so it eases to its new place instead of popping.
 * The code stays close to the design's so later design drops diff cleanly.
 * The accent always means load.
 */

/** A scene's own settings: the numbers, flags and choices its controls change. */
export type Bag = Record<string, any>
export type Pt = readonly [number, number]
type Anchor = string

/**
 * users, unit, cyl, box, dark, bucket, tray, screen, tok, step, floor, block,
 * span, slab, grid, wall, bridge, phone, doc, or none (a label only).
 */
export type NodeKind = string
/** The mark on a dark appliance: split, merge, fan, clock, list, relay, filter, key, lock, check, search or tree. */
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
  /** How many: people, stacked units, database units, or a step's or block's height. */
  n?: number
  /** Scale. */
  s?: number
  /** Items waiting in a tray, cubes on a floor, a block's half-width, lit cells in a grid. */
  q?: number
  label?: string
  sub?: string
  lab?: string | readonly (number | string)[]
  /** Line height between the label and its second line. */
  lh?: number
  /** Raises the label off the ground by this much. */
  lz?: number
  hot?: boolean
  ring?: boolean
  /** The ring's size, when it isn't the kind's own. */
  rs?: number
  lit?: boolean
  dead?: boolean
  ghost?: boolean
  pad?: boolean
  no?: number | string | null
  tap?: () => void
  /** The name a tappable object is announced by. */
  al?: string
  /** Extra classes on the object, e.g. 'dm' to dim it. */
  cls?: string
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
  /** A block's depth over its width. */
  ratio?: number
  /** A block in ink, with a glyph on top. */
  ink?: boolean
  [more: string]: any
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

/** A path drawn on the ground under everything, given directly or worked out from the geometry. */
export interface BaseSpec {
  c: string
  d: string | ((k: Geometry) => string)
}

/** A line drawn in the air over the objects, through scene points. */
export interface AirSpec {
  c?: string
  p: readonly (readonly number[])[]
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

type Maybe<T> = T | null | undefined | false

/** What a scene draws: worked out afresh from its settings on every render. */
export interface Spec {
  title: string
  cam?: readonly number[]
  nodes: Maybe<SceneNode>[]
  roads?: Maybe<Road>[]
  flows?: Maybe<Flow>[]
  queues?: QueueSpec[]
  zones?: Zone[]
  flags?: FlagSpec[]
  base?: BaseSpec[]
  air?: AirSpec[]
  inset?: Chart
  reads: readonly (readonly [string, string, boolean?])[]
  cap: string
  note?: string
  ctl: Maybe<Control>[]
  [more: string]: any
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

/** The camera: where ground (0, 0) lands in the 720 × 384 view. Panned per spec. */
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

/** Many small cubes as three paths, lit (in the accent) or plain. */
function many(cells: readonly (readonly number[])[], a: number, h: number, z: number, k: boolean | number) {
  if (!cells.length) return []
  const L: string[] = []
  const R: string[] = []
  const T: string[] = []
  cells.forEach(([x, y]) => {
    const b = box(x, y, z, a, a, h)
    L.push(b.l(0, h))
    R.push(b.r(0, h))
    T.push(b.t)
  })
  return [p(k ? 'ql' : 'gl0', L.join('')), p(k ? 'qr' : 'gr0', R.join('')), p(k ? 'qt' : 'gt0', T.join(''))]
}

/** The geometry, for specs that work out their own ground paths. */
export const K = { P, f, pl, p, box, dia, solid, cube, cyl, pawn, o, many }
export type Geometry = typeof K

// ---------- Helpers the scenes use ----------

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const pc = (r: number) => Math.round(clamp(r, 0, 1) * 100) + '%'
export const queue = (r: number) => (r < 0.7 ? 0 : r < 0.8 ? 1 : r < 0.9 ? 2 : r < 1 ? 4 : 6)
export const num = (n: number) => Math.round(n).toLocaleString('en-US')
/** n positions side by side, centred on 0. */
export const rows = (n: number, gap = 1.6) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (gap || 1.6))
/** "a, b and c". */
export const words = (a: readonly (string | number)[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1])
/** A node of kind t, with its id and place, and anything else it needs. */
export const nd = (t: NodeKind, id: string, x: number, y: number, more?: Partial<SceneNode> | Bag): SceneNode => ({ t, id, x, y, ...more })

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
  const ring = (n: number, fn: (i: number) => Pt) => Array.from({ length: n }, (_, i) => fn(i))
  if (kind === 'split') return [L([[-0.38, 0], [-0.05, 0], [0.32, -0.33]], [[-0.05, 0], [0.36, 0]], [[-0.05, 0], [0.32, 0.33]])]
  if (kind === 'merge') return [L([[-0.34, -0.33], [0.05, 0], [0.38, 0]], [[-0.36, 0], [0.05, 0]], [[-0.34, 0.33], [0.05, 0]])]
  if (kind === 'fan')
    return [L([[0, 0], [0.36, -0.36]], [[0, 0], [0.4, 0]], [[0, 0], [0.36, 0.36]], [[0, 0], [-0.36, 0.36]], [[0, 0], [-0.36, -0.36]])]
  if (kind === 'clock') {
    const r = 0.38
    return [L(ring(25, (i) => [r * Math.cos((i * Math.PI) / 12), r * Math.sin((i * Math.PI) / 12)]), [[0, -0.22], [0, 0], [0.2, 0.06]])]
  }
  if (kind === 'list') return [L([[-0.36, -0.26], [0.36, -0.26]], [[-0.36, 0], [0.36, 0]], [[-0.36, 0.26], [0.36, 0.26]])]
  if (kind === 'relay') return [L([[-0.36, 0], [0.32, 0]], [[0.08, -0.24], [0.34, 0], [0.08, 0.24]])]
  if (kind === 'filter') return [L([[-0.36, -0.34], [0, -0.06], [0.36, -0.34]], [[-0.36, 0.1], [0, 0.36], [0.36, 0.1]])]
  if (kind === 'key') {
    const r = 0.17
    return [L(ring(17, (i) => [-0.22 + r * Math.cos((i * Math.PI) / 8), r * Math.sin((i * Math.PI) / 8)]), [[-0.05, 0], [0.4, 0], [0.4, 0.17]], [[0.24, 0], [0.24, 0.14]])]
  }
  if (kind === 'lock')
    return [L([[-0.04, -0.3], [0.36, -0.3], [0.36, 0.3], [-0.04, 0.3], [-0.04, -0.3]], ring(9, (i) => [-0.04 - 0.24 * Math.sin((i * Math.PI) / 8), 0.2 * Math.cos((i * Math.PI) / 8)]))]
  if (kind === 'check') return [L([[-0.1, 0.3], [0.26, 0.12], [-0.22, -0.34]])]
  if (kind === 'search')
    return [L(ring(17, (i) => [-0.08 + 0.24 * Math.cos((i * Math.PI) / 8), -0.04 + 0.24 * Math.sin((i * Math.PI) / 8)]), [[0.1, 0.13], [0.36, 0.38]])]
  if (kind === 'tree') return [L([[-0.36, 0], [0, 0]], [[0, -0.32], [0, 0.32]], [[0, -0.32], [0.36, -0.32]], [[0, 0], [0.36, 0]], [[0, 0.32], [0.36, 0.32]])]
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
    const a = (n.a || 0.55) * s
    const h = (n.h || 30) * s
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
    const len = n.len || 1.3
    const c = n.cells || 6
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
    const b = box(x, y, 0, n.ax || 0.95, n.ay || 0.95, nn)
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
  if (n.t === 'block') {
    const b = box(x, y, z, q, q * (n.ratio || 1), nn)
    return {
      p: dead || n.ghost ? dash(b, nn).concat(dead ? [cross(nn)] : []) : n.ink ? [p('ll', b.l(0, nn)), p('lr', b.r(0, nn)), p('lt', b.t), ...glyph(n.g, x, y, z + nn)] : solid(b, nn, fl),
      h: nn,
    }
  }
  if (n.t === 'span') {
    const b = box(x + q / 2, y, z, q / 2, 0.3, 13)
    return { p: solid(b, 13, fl), h: 13 }
  }
  if (n.t === 'slab') {
    const h = n.h || 10
    const b = box(x, y, -h, n.ax ?? 1, n.ay ?? 1, h)
    return { p: [p(n.lit ? 'ol' : 'sl', b.l(0, h)), p(n.lit ? 'or' : 'sr', b.r(0, h)), p(dead ? 'so' : 'su', b.t)], h: 0 }
  }
  if (n.t === 'grid') {
    const [gx, gy] = n.grid ?? [1, 1]
    const g = n.gap || 0.5
    const a = g * 0.26
    const ch = n.ch || 8
    const ax = (gx * g) / 2 + 0.08
    const ay = (gy * g) / 2 + 0.08
    const b = box(x, y, z, ax, ay, 7)
    const hot: number[][] = []
    const cold: number[][] = []
    const tot = n.show == null ? gx * gy : Math.round(nn)
    const hs = Math.round(q)
    for (let i = 0; i < gx * gy; i++) {
      const c = n.byRow ? [i % gx, Math.floor(i / gx)] : [Math.floor(i / gy), i % gy]
      const at = [x + (c[0] - (gx - 1) / 2) * g, y + (c[1] - (gy - 1) / 2) * g]
      if (n.pick ? n.pick.includes(i) : i < hs) hot.push(at)
      else if (i < tot) cold.push(at)
    }
    return { p: [p('ml', b.l(0, 7)), p('mr', b.r(0, 7)), p('mt', b.t), ...many(cold, a, ch, z + 7, 0), ...many(hot, a, n.pick ? ch + 5 : ch, z + 7, 1)], h: 7 + ch }
  }
  if (n.t === 'wall') {
    const a = n.a || 0.8
    const h = n.h || 66
    const d = 0.34
    const dh = 42
    const b = box(x, y, z, 0.09, a, h)
    const T = (yy: number, zz: number) => P(x + 0.09, y + yy, z + zz)
    const C2 = (yy: number, zz: number) => P(x - 0.09, y + yy, z + zz)
    const face = pl([T(a, 0), T(a, h), T(-a, h), T(-a, 0)]) + 'Z ' + pl([T(d, 0), T(d, dh), T(-d, dh), T(-d, 0)]) + 'Z'
    const r = [p('ml', b.l(0, h)), p('mr wl', face), p('eg', pl([T(-d, 0), C2(-d, 0), C2(-d, dh), T(-d, dh)])), p('mt', b.t)]
    if (fl <= 0.5) {
      r.push(p('ll', pl([T(d, 0), T(d, dh), T(-d, dh), T(-d, 0)]) + 'Z'))
      const m = (yy: number, zz: number) => T(yy, 20 + zz)
      r.push(p('lg', pl([m(0.13, -7), m(0.13, 4), m(-0.13, 4), m(-0.13, -7)]) + 'Z ' + pl([m(0.08, 4), m(0.07, 10), m(-0.07, 10), m(-0.08, 4)])))
    }
    return { p: r, h }
  }
  if (n.t === 'bridge') {
    const L = n.len || 1.5
    const a = n.a || 0.42
    const an = fl * 1.15
    const c = Math.cos(an) * L
    const s2 = Math.sin(an) * L * 44
    const Q = (k: number, yy: number, u = 0) => P(x + k * c, y + yy, z + k * s2 + u)
    return {
      p: [
        p(fl > 0.3 ? 'or' : 'mr', pl([Q(0, a, -5), Q(1, a, -5), Q(1, a), Q(0, a)]) + 'Z'),
        p('mr', pl([Q(1, a, -5), Q(1, -a, -5), Q(1, -a), Q(1, a)]) + 'Z'),
        p(fl > 0.3 ? 'ot' : 'mt', pl([Q(0, a), Q(1, a), Q(1, -a), Q(0, -a)]) + 'Z'),
        p('eg', [0.25, 0.5, 0.75].map((k) => pl([Q(k, a), Q(k, -a)])).join(' ')),
      ],
      h: s2 / 2,
    }
  }
  if (n.t === 'phone' || n.t === 'doc') {
    const ph = n.t === 'phone'
    const a = (ph ? 0.3 : 0.4) * s
    const h = (ph ? 56 : 46) * s
    const b = box(x, y, z, 0.06, a, h)
    const T = (k: number, t: number) => P(x + 0.06, y + k * a, z + t * h)
    const r = [...solid(b, h, 0)]
    if (ph) r.push(p(fl > 0.5 ? 'sc1' : 'sc0', pl([T(0.78, 0.13), T(-0.78, 0.13), T(-0.78, 0.9), T(0.78, 0.9)]) + 'Z'))
    else {
      if (fl > 0.5) r.push(p('ol', pl([T(1, 0), T(-1, 0), T(-1, 1), T(1, 1)]) + 'Z'), p('eg', b.r(0, h)))
      r.push(p('vent', [0.78, 0.6, 0.42, 0.24].map((t, i) => pl([T(0.7, t), T(i === 3 ? 0 : -0.7, t)])).join(' ')))
    }
    return { p: r, h }
  }
  return { p: [] as { c: string; d: string }[], h: 0 }
}

// ---------- Motion: every object keeps its identity between specs ----------

export type Values = Record<string, number[]>

/** Each object's animated values: x, y, z, fill, count, scale, queue, opacity. Queues: length. */
function goals(sp: Spec): Values {
  const g: Values = { cam: [170 + (sp.cam ? sp.cam[0] : 0), 104 + (sp.cam ? sp.cam[1] : 0)] }
  liveNodes(sp).forEach((n) => {
    g['n:' + n.id] = [n.x, n.y, n.z ?? 0, clamp(n.f ?? 0, 0, 1), n.n ?? 1, n.s || 1, n.q ?? 0, 1]
  })
  ;(sp.queues ?? []).forEach((q) => {
    g['q:' + q.id] = [q.q]
  })
  return g
}

const liveNodes = (sp: Spec) => sp.nodes.filter(Boolean) as SceneNode[]

interface EasedProps {
  /** Draws every change at once, with no easing and no moving packets. */
  readonly still?: boolean
}

/**
 * The easing every scene shares: it remembers each object's drawn values and
 * eases them towards the latest spec's, one animation frame at a time.
 */
export abstract class Eased<Props extends EasedProps, State> extends Component<Props, State> {
  protected cur: Values | null = null
  protected goal: Values = {}
  protected meta: Record<string, SceneNode | QueueSpec> = {}
  private running = false
  protected mounted = false
  private raf = 0

  protected sync(sp: Spec) {
    const g = goals(sp)
    liveNodes(sp).forEach((n) => (this.meta['n:' + n.id] = n))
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
    if (this.props.still || (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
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

  /** The controls of a scene, bound to its settings. */
  protected controls(s: Bag, set: (o: Bag) => void): Controls {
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

export interface Item {
  key: number
  cls: string
  tap?: () => void
  kd?: (e: KeyboardEvent) => void
  ti?: number
  rl?: string
  al?: string
  o: number
  paths: { c: string; d: string }[]
  no: string
  noc: string
  nt: string
}

export interface Painted {
  ground: { c: string; d: string; o: number }[]
  packets: { cls: string; path: string; at: string; dur: string; delay: string }[]
  items: Item[]
  labels: { x: string; y: string; y2: string; a: Anchor; t: string; s: string; sc: string }[]
  flags: { t: string; x: string; y: string; d: string }[]
  air: { c: string; d: string }[]
  /** Where each object's top lands on screen, by id. */
  top: Record<string, Pt>
}

interface PaintOptions {
  /** Packets stand still. */
  readonly still?: boolean
  /** A small copy: no labels or flags. */
  readonly mini?: boolean
  /** On a phone, slide labels back inside the picture (the Module scenes do). */
  readonly fit?: boolean
}

/** Draws a spec from the objects' current (eased) values. */
export function paint(cur: Values, meta: Record<string, SceneNode | QueueSpec>, sp: Spec, opt: PaintOptions = {}): Painted {
  o[0] = cur.cam[0]
  o[1] = cur.cam[1]
  const live = liveNodes(sp)
  const ground: Painted['ground'] = []
  const packets: Painted['packets'] = []
  const items: Item[] = []
  const labels: Painted['labels'] = []
  const flags: Painted['flags'] = []
  const G = (c: string, d: string, a = 1) => ground.push({ c: 'p ' + c, d, o: a })

  ;(sp.zones ?? []).forEach((z) => {
    G('zone' + (z.dead ? ' is-off' : ''), dia((z.b[0] + z.b[2]) / 2, (z.b[1] + z.b[3]) / 2, (z.b[2] - z.b[0]) / 2, (z.b[3] - z.b[1]) / 2))
    const q = P(z.at[0], z.at[1])
    labels.push({ x: f(q[0]), y: f(q[1]), y2: '0', a: z.a ?? 'start', t: z.t, s: '', sc: 'sb' })
  })
  ;(sp.base ?? []).forEach((b) => G(b.c, typeof b.d === 'function' ? b.d(K) : b.d))
  const air = (sp.air ?? []).map((l) => ({ c: 'p ' + (l.c || 'arc'), d: pl(l.p.map((q) => P(q[0], q[1], q[2] || 0))) }))
  const ns = Object.keys(cur)
    .filter((k) => k[0] === 'n')
    .map((k) => ({ k, n: meta[k] as SceneNode, v: cur[k], live: live.includes(meta[k] as SceneNode) }))
  ns.filter(({ n }) => n.t === 'slab')
    .sort((a, b) => a.v[0] + a.v[1] - b.v[0] - b.v[1])
    .forEach(({ n, v }) => body(n, v).p.forEach((q) => G(q.c.slice(2), q.d, v[7])))
  ns.forEach(({ n, v }) => {
    const a = n.pad === false || n.t === 'step' ? 0 : PAD[n.t]
    if (a) G('pad' + (n.lit ? ' is-lit' : ''), dia(v[0], v[1], n.t === 'users' ? (v[4] < 1.5 ? 0.85 : a) : a * v[5]), v[7])
  })
  const rd = (sp.roads ?? []).filter((r): r is Road => Boolean(r)).map((r) => ({ d: pl(r.p.map((q) => P(q[0], q[1], q[2] ?? 0))), k: r.k }))
  rd.filter((r) => !r.k).forEach((r) => G('roadb', r.d))
  rd.filter((r) => !r.k).forEach((r) => G('road', r.d))
  rd.filter((r) => r.k).forEach((r) => G(r.k!, r.d))
  ns.forEach(({ n, v }) => {
    if (n.ring) G('ring', dia(v[0], v[1], (n.rs || PAD[n.t] || 0.8) * v[5] * 1.1 + 0.06), v[7])
  })
  ;(sp.flows ?? []).forEach((w, wi) => {
    if (!w) return
    const s = w.p.map((q) => P(q[0], q[1], q[2] || 0))
    let len = 0
    for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1])
    if (len < 14) return
    const cnt = clamp(Math.round((len * (w.load || 1)) / 190), 1, 14)
    const dur = len / (w.slow ? 46 : 78)
    const off = (wi * 0.37) % 1
    for (let i = 0; i < cnt; i++) {
      const at = ((i + off) / cnt) % 1
      packets.push({ cls: (opt.still ? 'pk0' : 'pk') + (w.k ? ' ' + w.k : ''), path: `path('${pl(s)}')`, at: (at * 100).toFixed(1) + '%', dur: dur.toFixed(2) + 's', delay: (-at * dur).toFixed(2) + 's' })
    }
  })
  const put = (key: number, paths: { c: string; d: string }[], a: number, x: Partial<Item> = {}) => items.push({ key, cls: '', o: a, paths, no: '', noc: '', nt: '', ...x })
  const top: Record<string, Pt> = {}
  const narrow = opt.fit && typeof window !== 'undefined' && window.innerWidth < 760
  ns.forEach(({ k, n, v, live: here }) => {
    const b = body(n, v)
    const c = P(v[0], v[1], v[2] + b.h)
    const flat = n.t === 'unit' || n.t === 'step' || n.t === 'box' || n.t === 'block'
    const full = v[3] > 0.97
    const showNo = n.no != null && v[7] > 0.7 && !n.dead
    const tap = n.tap
    top[k.slice(2)] = c
    if (n.t !== 'slab')
      put(v[0] + v[1] + (n.t === 'tok' ? 0.35 : 0) + v[2] * 0.0005 + (n.up ?? 0), b.p, v[7], {
        cls: (tap ? 'tapme' : '') + (n.old ? ' is-old' : '') + (n.cls ? ' ' + n.cls : ''),
        tap,
        kd:
          tap && here
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  e.stopPropagation()
                  tap()
                }
              }
            : undefined,
        ti: tap && here ? 0 : undefined,
        rl: tap && here ? 'button' : undefined,
        al: tap && here ? n.al : undefined,
        no: showNo ? String(n.no) : '',
        noc: 'no' + (full ? ' is-full' : '') + (String(n.no).length > 2 ? ' is-sm' : ''),
        nt: flat ? `matrix(0.866 0.5 -0.866 0.5 ${f(c[0])} ${f(c[1])})` : `translate(${f(c[0])} ${f(c[1])})`,
      })
    if (!here || v[7] < 0.35 || !n.label) return
    const g = P(v[0], v[1], n.t === 'step' ? 0 : n.lz ? v[2] + n.lz : v[2])
    const named = typeof n.lab === 'string' ? n.lab : DEFAULT_SPOT[n.t] || 'b'
    const spot = Array.isArray(n.lab)
      ? (n.lab as unknown as readonly [number, number, string])
      : named === 's'
        ? ([n.t === 'step' ? 46 : 40, 30, 'start'] as const)
        : (LABEL_SPOT[named] ?? LABEL_SPOT.b)
    let lx = g[0] + spot[0]
    let ly = g[1] + spot[1]
    let lh = n.lh || 17
    if (narrow) {
      const w = Math.max(n.label.length * 13.9, (n.sub || '').length * 10.4)
      const l = spot[2] === 'start' ? lx : spot[2] === 'end' ? lx - w : lx - w / 2
      const by = l < 2 ? 2 - l : l + w > 718 ? 718 - l - w : 0
      lx += by
      lh = 23
      if (Math.abs(by) > 18) ly = Math.max(ly, g[1] + 54)
    }
    labels.push({ x: f(lx), y: f(ly), y2: f(ly + lh), a: spot[2], t: n.label, s: n.sub ?? '', sc: n.hot ? 'sb is-hot' : 'sb' })
  })
  ;(sp.queues ?? [])
    .concat(
      Object.keys(cur)
        .filter((k) => k[0] === 'q' && !(sp.queues ?? []).some((q) => 'q:' + q.id === k))
        .map((k) => meta[k] as QueueSpec),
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
  return { ground, packets, items, labels: opt.mini ? [] : labels, flags: opt.mini ? [] : flags, air, top }
}

/** A numbered square, a chip of text or a speech tag, drawn over a scene. */
export interface Badge {
  x: string
  y: string
  d: string
  t: string
  c: string
  tap?: () => void
}

interface ArtProps {
  readonly d: Partial<Painted>
  readonly marks?: readonly Badge[]
  readonly chips?: readonly Badge[]
  readonly tags?: readonly Badge[]
}

/** Everything a scene draws inside its SVG, in the design's order. */
export function SceneArt({ d, marks = [], chips = [], tags = [] }: ArtProps) {
  const badge = (m: Badge, i: number, k: string) => (
    <g key={k + i} className={m.c} onClick={m.tap}>
      <path d={m.d} />
      <text x={m.x} y={m.y} textAnchor="middle" dominantBaseline="central">
        {m.t}
      </text>
    </g>
  )
  return (
    <>
      {(d.ground ?? []).map((g, i) => (
        <path key={`g${i}`} className={g.c} d={g.d} style={{ opacity: g.o }} />
      ))}
      {(d.packets ?? []).map((k2, i) => (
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
      {(d.items ?? []).map((it, i) => (
        <g
          key={`i${i}`}
          className={it.cls.trim() || undefined}
          onClick={it.tap}
          onKeyDown={it.kd}
          tabIndex={it.ti}
          role={it.rl}
          aria-label={it.al}
          style={{ opacity: it.o }}
        >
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
      {(d.air ?? []).map((g, i) => (
        <path key={`a${i}`} className={g.c} d={g.d} />
      ))}
      {marks.map((m, i) => badge(m, i, 'm'))}
      {(d.labels ?? []).map((l, i) => (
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
      {chips.map((m, i) => badge(m, i, 'c'))}
      {tags.map((m, i) => badge(m, i, 't'))}
      {(d.flags ?? []).map((fl, i) => (
        <g key={`f${i}`}>
          <path className="flag" d={fl.d} />
          <text className="flagt" x={fl.x} y={fl.y} textAnchor="middle">
            {fl.t}
          </text>
        </g>
      ))}
    </>
  )
}

/** The readouts over a scene. */
export function Reads({ reads }: { reads: Spec['reads'] }) {
  return (
    <dl className="st-read">
      {reads.map(([key, v, hot]) => (
        <div key={key} className={hot ? 'is-hot' : undefined}>
          <dt>{key}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** The small chart in a scene's corner. */
export function Inset({ ins }: { ins?: Chart }) {
  if (!ins) return null
  return (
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
  )
}

// ---------- The Topic scene ----------

export interface SceneProps extends EasedProps {
  /** The Topic's Steps, in order. */
  readonly steps: readonly SceneStep[]
  /** 1-based Step to draw. */
  readonly step: number
  /** Settings to start this Step from instead of its defaults, e.g. a Question's situation. */
  readonly setup?: Bag
  /** Keeps a separate set of settings, so a Question's scene doesn't change the lesson's. */
  readonly tag?: string
}

interface SceneState {
  readonly bags: Readonly<Record<string, Bag>>
}

/** A Topic's scene: one spec per Step, easing from one Step's to the next. */
export class SceneView extends Eased<SceneProps, SceneState> {
  state: SceneState = { bags: {} }
  private bagId = ''

  private put = (patch: Bag) => {
    const id = this.bagId
    this.setState((st) => ({ bags: { ...st.bags, [id]: { ...st.bags[id], ...patch } } }))
  }

  render() {
    const { steps, step, setup, tag = '' } = this.props
    const k = clamp(Math.round(step) || 1, 1, steps.length)
    const def = steps[k - 1]
    this.bagId = k + tag
    const s = { ...def.s, ...setup, ...this.state.bags[this.bagId] }
    const sp = def.f(s, this.controls(s, this.put), this.put)
    this.sync(sp)
    const d = paint(this.cur!, this.meta, sp)

    return (
      <div className="scene sc">
        <div className="st-top">
          <div className="st-tag">{sp.title}</div>
          <Reads reads={sp.reads} />
        </div>
        <div className="st-scene">
          <svg viewBox="0 0 720 384" role="img" aria-label={`${sp.title}. ${sp.cap}`}>
            <SceneArt d={d} />
          </svg>
          <Inset ins={sp.inset} />
        </div>
        <div className="st-ctl">
          {sp.ctl.map((c, i) => c && <SceneControl key={i} c={c} />)}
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

export function SceneControl({ c, label }: { c: Control & Record<string, any>; label?: string }) {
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
          aria-label={label}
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
          {c.items.map((b: { t: string; on: boolean; pick: () => void }, i: number) => (
            // By place, not name: two bars can share one (the two l's of 'héllo').
            <button key={i} className="bt" type="button" aria-pressed={b.on} onClick={b.pick}>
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
