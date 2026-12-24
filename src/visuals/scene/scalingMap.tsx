import type { CSSProperties } from 'react'
import type { ArtPath, ModuleMapProps } from '../../catalogue/types'
import '../../styles/scaling-scene.css'

/*
 * The Scaling Module's map and Topic art, from docs/Design ("Interview-Prepper
 * Scaling": class Module). The map is the whole system the Module covers -
 * users, a load balancer, app servers (one waiting to be added by
 * autoscaling), a cache and a database - with requests on the move and a
 * numbered marker for each Topic. Pointing at a Topic lights its part.
 */

/** An isometric drawing kit at a given scale and origin. */
function kit(U: number, OX: number, OY: number) {
  const C = U * 0.8660254
  const S = U * 0.5
  const f = (n: number) => n.toFixed(1)
  const P = (x: number, y: number, z = 0) => [OX + (x - y) * C, OY + (x + y) * S - z] as const
  const pl = (a: readonly (readonly number[])[]) => 'M' + a.map((q) => f(q[0]) + ' ' + f(q[1])).join(' L')
  const p = (c: string, d: string): ArtPath => ({ paint: 'p ' + c, d })
  const faces = (x: number, y: number, z: number, a: number, h: number) => {
    const q = (i: number, j: number, k: number) => P(x + i * a, y + j * a, z + k)
    const s = (A: readonly [number, number], B: readonly [number, number], lo: number, hi: number) => pl([q(A[0], A[1], lo), q(B[0], B[1], lo), q(B[0], B[1], hi), q(A[0], A[1], hi)]) + 'Z'
    return {
      l: (lo: number, hi: number) => s([-1, 1], [1, 1], lo, hi),
      r: (lo: number, hi: number) => s([1, 1], [1, -1], lo, hi),
      t: pl([q(-1, 1, h), q(1, 1, h), q(1, -1, h), q(-1, -1, h)]) + 'Z',
      v: (m: number, e: number, t: number) => pl([q(-1 + 2 * m, 1, t), q(-1 + 2 * e, 1, t)]),
    }
  }
  const dia = (x: number, y: number, a: number) => pl([P(x - a, y + a), P(x + a, y + a), P(x + a, y - a), P(x - a, y - a)]) + 'Z'
  const unit = (x: number, y: number, z: number, o: { f?: number; ghost?: boolean } = {}) => {
    const H = 0.64 * U
    const b = faces(x, y, z * H, 0.66, H)
    const fl = o.f ?? 0
    if (o.ghost) return [p('dd', b.l(0, H)), p('dd', b.r(0, H)), p('dd', b.t)]
    const r = [p('ml', b.l(0, H)), p('mr', b.r(0, H))]
    if (fl) r.push(p('ol', b.l(0, H * fl)), p('or', b.r(0, H * fl)))
    return r.concat([p('eg', b.l(0, H)), p('eg', b.r(0, H)), p(fl > 0.97 ? 'ot' : 'mt', b.t), p('vent', b.v(0.14, 0.5, H * 0.36)), p('vent', b.v(0.14, 0.5, H * 0.64)), p('vent', b.v(0.76, 0.86, H * 0.5))])
  }
  const cube = (x: number, y: number, z = 0, k = 1) => {
    const a = 0.115 * k
    const h = 0.227 * U * k
    const b = faces(x, y, z, a, h)
    return [p('ql', b.l(0, h)), p('qr', b.r(0, h)), p('qt', b.t)]
  }
  const cyl = (x: number, y: number, n: number, fl: number, k = 1) => {
    const [cx, cy] = P(x, y)
    const rx = 1.068 * U * k
    const ry = 0.616 * U * k
    const D = 0.727 * U * k
    const yt = cy - n * D
    const A = f(rx) + ' ' + f(ry)
    const arc = (q: number) => `M${f(cx - rx)} ${f(q)} A${A} 0 0 0 ${f(cx + rx)} ${f(q)}`
    const wall = (q: number) => `${arc(cy)} L${f(cx + rx)} ${f(q)} A${A} 0 0 1 ${f(cx - rx)} ${f(q)}Z`
    const r = [p('ml', wall(yt))]
    if (fl) r.push(p('ol', wall(cy - n * D * fl)))
    r.push(p('eg', wall(yt)))
    for (let i = 1; i < n; i++) r.push(p('eg', arc(cy - i * D)))
    return r.concat([p(fl > 0.97 ? 'ot' : 'mt', `M${f(cx - rx)} ${f(yt)} a${A} 0 1 0 ${f(2 * rx)} 0 a${A} 0 1 0 ${f(-2 * rx)} 0Z`)])
  }
  const pawn = (sx: number, sy: number, k = 1) => {
    const w = 10 * k
    return [
      p('pawn', `M${f(sx - w)} ${f(sy)} C${f(sx - w)} ${f(sy - 24 * k)} ${f(sx + w)} ${f(sy - 24 * k)} ${f(sx + w)} ${f(sy)} A${f(w)} ${f(5.4 * k)} 0 0 1 ${f(sx - w)} ${f(sy)}Z`),
      p('pawn', `M${f(sx - 7.6 * k)} ${f(sy - 25 * k)}a${f(7.6 * k)} ${f(7.6 * k)} 0 1 0 ${f(15.2 * k)} 0a${f(7.6 * k)} ${f(7.6 * k)} 0 1 0 ${f(-15.2 * k)} 0Z`),
    ]
  }
  const road = (pts: readonly (readonly number[])[]) => {
    const d = pl(pts.map((q) => P(q[0], q[1])))
    return [p('roadb', d), p('road', d)]
  }
  return { P, f, pl, p, faces, dia, unit, cube, cyl, pawn, road }
}

/** The five Topics' card art, in study order, each in a 200 × 170 box. */
export const scalingArt = (() => {
  const a = kit(40, 56, 48)
  const one = [...a.road([[0.4, 0], [2.7, 0]]), ...a.pawn(66, 38, 1.05), ...a.pawn(38, 42, 1.05), ...a.cube(0.95, 0), ...a.cube(1.35, 0), ...a.cube(1.75, 0), ...a.unit(2.7, 0, 0, { f: 0.9 }), ...a.unit(2.7, 0, 1)]
  const b = kit(30, 86, 40)
  const two = [
    ...b.road([[0.6, -1.5], [2.4, -1.5], [2.4, 0], [3.1, 0]]),
    ...b.road([[0.6, 0], [3.1, 0]]),
    ...b.road([[0.6, 1.5], [2.4, 1.5], [2.4, 0], [3.1, 0]]),
    ...b.unit(0.6, -1.5, 0),
    ...b.unit(0.6, 0, 0),
    ...b.unit(0.6, 1.5, 0),
    ...b.cyl(3.2, 0, 1, 1, 0.8),
  ]
  const c = kit(36, 78, 74)
  const three = [...c.road([[0, 0], [2.1, -1.1]]), ...c.road([[0, 0], [2.1, 1.1]]), ...c.cyl(1.9, -1.2, 1, 0.35, 0.72), ...c.cyl(0, 0, 2, 0.9, 1), ...c.cyl(1.9, 1.2, 1, 0.35, 0.72)]
  const d = kit(40, 40, 44)
  const F = d.faces(1.25, 0, 0, 0.55, 30)
  const four = [...d.road([[-0.7, 0], [3.2, 0]]), ...d.cube(-0.3, 0), ...d.cube(0.1, 0), d.p('ol', F.l(0, 30)), d.p('or', F.r(0, 30)), d.p('eg', F.l(0, 30)), d.p('eg', F.r(0, 30)), d.p('ot', F.t), ...d.cube(2.05, 0), ...d.cyl(3.2, 0, 1, 0.2, 0.9)]
  const e = kit(34, 104, 66)
  const five = [...e.unit(0, -1.9, 0, { ghost: true }), ...e.unit(0, -0.4, 0, { f: 0.6 }), ...e.unit(0, 1.1, 0, { f: 0.6 }), ...e.unit(1.6, -0.4, 0, { ghost: true }), ...e.unit(1.6, 1.1, 0, { ghost: true })]
  return { fundamentals: one, stateless: two, database: three, caching: four, autoscaling: five }
})()

/** What each Topic covers on the map, by its number. */
const CAPTIONS = [
  ['Scaling Fundamentals', 'The whole path, from a request to the thing that slows it down.'],
  ['Stateless Services', 'The app tier: any instance can answer any request.'],
  ['Scaling the Database', 'The database, which is usually the first to saturate.'],
  ['Caching and Async Work', 'The cache and queue that keep work away from the database.'],
  ['Autoscaling and Capacity Planning', 'The instances that appear when load rises and leave when it falls.'],
]

/** The Scaling Module's map. `active` is the Topic being pointed at, 1–5, or 0 for none. */
export function ScalingMap({ active: on, onActive }: ModuleMapProps) {
  const k = kit(44, 170, 104)
  const { P, f, pl } = k
  const bx = 4.9
  const b2 = 7.75
  const ys = [-1.5, 0, 1.5]
  const A = 6.4
  const D = 10.9
  const K = 8.75
  const ground: ArtPath[] = []
  const pads: [number, number, number][] = [[0, 0, 1.15], [3.2, 0, 0.86], [K, 0, 0.72], [D, 0, 1.1], ...[-3, ...ys].map((y): [number, number, number] => [A, y, 0.74])]
  pads.forEach((q) => ground.push(k.p('pad', k.dia(...q))))
  const inn = (y: number) => [[0.7, 0], [bx, 0], [bx, y], [A, y]]
  const out = (y: number) => [[A, y], [b2, y], [b2, 0], [D, 0]]
  const roads = ys.map((y) => k.road(inn(y))).concat(ys.map((y) => k.road(out(y))))
  roads.forEach((r) => ground.push(r[0]))
  roads.forEach((r) => ground.push(r[1]))

  const packets: { path: string; at: string; dur: string; delay: string }[] = []
  const run = (pts: number[][], cnt: number, off: number) => {
    const s = pts.map((q) => P(q[0], q[1]))
    let len = 0
    for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1])
    const dur = len / 70
    for (let i = 0; i < cnt; i++) {
      const at = ((i + off) / cnt) % 1
      packets.push({ path: `path('${pl(s)}')`, at: (at * 100).toFixed(1) + '%', dur: dur.toFixed(2) + 's', delay: (-at * dur).toFixed(2) + 's' })
    }
  }
  run([[0.7, 0], [3.2, 0]], 2, 0.3)
  ys.forEach((y, i) => {
    run([[3.2, 0], [bx, 0], [bx, y], [A, y]], 1, 0.2 + i / 3)
    run([[A, y], [b2, y], [b2, 0], [K, 0]], 1, 0.1 + i / 3)
  })
  run([[K, 0], [D, 0]], 1, 0.5)

  // Each part belongs to a Topic; Fundamentals (1) is the whole path, so it lights everything.
  const parts: { n: number; paths: ArtPath[] }[] = []
  const add = (n: number, paths: ArtPath[]) => parts.push({ n, paths })
  const o = P(0, 0)
  add(1, [[4, -11], [-22, -11], [30, -11], [17, 9], [-9, 9], [-35, 9]].flatMap((q) => k.pawn(o[0] + q[0], o[1] + q[1])))
  const F = k.faces(3.2, 0, 0, 0.62, 14)
  const T = (x: number, y: number) => P(3.2 + x, y, 14)
  add(2, [k.p('ll', F.l(0, 14)), k.p('lr', F.r(0, 14)), k.p('lt', F.t), k.p('lg', pl([T(-0.38, 0), T(-0.05, 0), T(0.32, -0.33)])), k.p('lg', pl([T(-0.05, 0), T(0.36, 0)])), k.p('lg', pl([T(-0.05, 0), T(0.32, 0.33)]))])
  add(5, k.unit(A, -3, 0, on === 5 ? { f: 1 } : { ghost: true }))
  ys.forEach((y) => add(2, k.unit(A, y, 0, { f: on === 2 ? 1 : on === 1 ? 0.6 : 0.4 })))
  const G = k.faces(K, 0, 0, 0.5, 30)
  const gf = on === 4 ? 30 : on === 1 ? 18 : 12
  add(4, [k.p('ml', G.l(0, 30)), k.p('mr', G.r(0, 30)), k.p('ol', G.l(0, gf)), k.p('or', G.r(0, gf)), k.p('eg', G.l(0, 30)), k.p('eg', G.r(0, 30)), k.p(on === 4 ? 'ot' : 'mt', G.t)])
  add(3, k.cyl(D, 0, 2, on === 3 ? 1 : on === 1 ? 0.92 : 0.5))
  const mark = (n: number, p: readonly number[], dx: number, dy: number) => {
    const x = p[0] + dx
    const y = p[1] + dy
    return { n, x: f(x), y: f(y + 0.5), d: `M${f(x - 12)} ${f(y - 12)}h24v24h-24Z` }
  }
  const marks = [mark(1, P(0, 0), -62, 32), mark(2, P(A, 1.5), -34, 50), mark(3, P(D, 0), 0, 50), mark(4, P(K, 0), -20, 46), mark(5, P(A, -3), 64, -14)]
  const caption = CAPTIONS[on - 1]

  return (
    <figure className="module-map scene-paint">
      <svg viewBox="40 24 660 372" role="img" aria-label="The system this Module covers: users, a load balancer, app servers, a cache and a database, with the five Topics marked on it">
        {ground.map((g, i) => (
          <path key={`g${i}`} className={g.paint} d={g.d} />
        ))}
        {packets.map((pk, i) => (
          <g key={`k${i}`} className="pk" style={{ offsetPath: pk.path, offsetDistance: pk.at, animationDuration: pk.dur, animationDelay: pk.delay } as CSSProperties}>
            <path className="p qt" d="M0 -14 L8.4 -9 L0 -4 L-8.4 -9 Z" />
            <path className="p ql" d="M-8.4 -9 L0 -4 L0 5 L-8.4 0 Z" />
            <path className="p qr" d="M8.4 -9 L0 -4 L0 5 L8.4 0 Z" />
          </g>
        ))}
        {parts.map((part, i) => (
          <g
            key={`p${i}`}
            className={on && on !== part.n && on !== 1 ? 'pt is-dim' : 'pt'}
            onClick={() => onActive(part.n)}
            onMouseEnter={() => onActive(part.n)}
          >
            {part.paths.map((q, j) => (
              <path key={j} className={q.paint} d={q.d} />
            ))}
          </g>
        ))}
        {marks.map((m) => (
          <g key={m.n} className={'mk' + (on === m.n ? ' is-on' : on ? ' is-dim' : '')}>
            <path className="mkb" d={m.d} />
            <text className="mkt" x={m.x} y={m.y} textAnchor="middle" dominantBaseline="central">
              {m.n}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="module-map__caption" aria-live="polite">
        <b>{caption ? `${on} ${caption[0]}.` : 'Five Topics, one system.'}</b> {caption ? caption[1] : 'Point at a Topic to see the part it covers.'}
      </figcaption>
    </figure>
  )
}
