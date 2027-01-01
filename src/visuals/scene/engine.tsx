import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode, Ref } from 'react'
import '../../styles/scaling-scene.css'
import '../../styles/scene-paint.css'
import '../../styles/step-scene.css'

/*
 * What every scene draws, as docs/Design's templates draw it. The drawing
 * itself is worked out by the design's own engine (engineLogic.ts, generated
 * from the design), whose paint() hands back plain lists of paths, labels and
 * flags; these components only lay them out. The requests moving along the
 * roads are drawn by the engine into the two groups it is given a ref to,
 * under and over the objects, once per animation frame.
 */

/** A scene's own settings: the numbers, flags and choices its controls change. */
export type Bag = Record<string, any>

type Path = { c: string; d: string }

/** What the engine's paint() returns for a template to draw. */
export interface Painted {
  ground: (Path & { o: number })[]
  /** The ground's raised track, drawn flat and tilted as one by `gm`. */
  trk: (Path & { w: number; t: string })[]
  gm: string
  items: {
    cls: string
    tap?: () => void
    kd?: (e: KeyboardEvent) => void
    ti?: number
    rl?: string
    al?: string
    o: number
    paths: Path[]
    no: string
    noc: string
    nt: string
  }[]
  labels: { x: string; y: string; y2: string; a: string; t: string; s: string; sc: string; o?: string }[]
  flags: { t: string; x: string | number; y: string | number; d: string }[]
  air: Path[]
  under: Ref<SVGGElement>
  over: Ref<SVGGElement>
}

/** A numbered square, a chip of text or a speech tag, drawn over a Step's picture. */
export interface Badge {
  x: string
  y: string
  d: string
  t: string
  c: string
  tap?: () => void
}

interface ArtProps {
  readonly d: Painted | Bag
  /** The air lines over the objects (every template but the Scaling Topics' draws them). */
  readonly air?: boolean
  /** Flags over the picture (a Step's picture has tags instead). */
  readonly flags?: boolean
  readonly marks?: readonly Badge[]
  readonly chips?: readonly Badge[]
  readonly tags?: readonly Badge[]
}

const anchor = (a: string) => a as 'start' | 'middle' | 'end'

function badges(list: readonly Badge[] | undefined, k: string) {
  return (list ?? []).map((m, i) => (
    <g key={k + i} className={m.c} onClick={m.tap}>
      <path d={m.d} />
      <text x={m.x} y={m.y} textAnchor="middle" dominantBaseline="central">
        {m.t}
      </text>
    </g>
  ))
}

/** Everything a scene draws inside its SVG, in the design's order. */
export function SceneArt({ d: art, air = true, flags = true, marks, chips, tags }: ArtProps) {
  const d = art as Painted
  return (
    <>
      {d.ground.map((g, i) => (
        <path key={`g${i}`} className={g.c} d={g.d} style={{ opacity: g.o }} />
      ))}
      <g transform={d.gm}>
        {d.trk.map((g, i) => (
          <path key={i} className={g.c} d={g.d} style={{ strokeWidth: g.w }} transform={g.t} />
        ))}
      </g>
      <g ref={d.under} />
      {d.items.map((it, i) => (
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
      <g ref={d.over} />
      {air && d.air.map((g, i) => <path key={`a${i}`} className={g.c} d={g.d} />)}
      {badges(marks, 'm')}
      {d.labels.map((l, i) => (
        <g key={`l${i}`} style={{ opacity: l.o }}>
          <text className="nm" x={l.x} y={l.y} textAnchor={anchor(l.a)}>
            {l.t}
          </text>
          <text className={l.sc} x={l.x} y={l.y2} textAnchor={anchor(l.a)}>
            {l.s}
          </text>
        </g>
      ))}
      {badges(chips, 'c')}
      {badges(tags, 't')}
      {flags &&
        d.flags.map((fl, i) => (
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
export function Reads({ reads }: { reads: readonly { k: string; v: string; cls: string }[] }) {
  return (
    <dl className="st-read">
      {reads.map((r) => (
        <div key={r.k} className={r.cls || undefined}>
          <dt>{r.k}</dt>
          <dd>{r.v}</dd>
        </div>
      ))}
    </dl>
  )
}

export interface InsetChart {
  vb: string
  cls: string
  label: string
  paths: Path[]
  texts: { x: string; y: string; t: string; c: string; a: string }[]
}

/** The small chart in a scene's corner; the design hides an empty one by its class. */
export function Inset({ ins }: { ins: InsetChart }) {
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

/**
 * One of a scene's controls, as the engine's ctl() builds it: a slider, a row
 * of choices, a switch, a − and + stepper, or a button.
 */
export function SceneControl({ c, label }: { c: Bag; label?: string }) {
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
          onChange={c.set as (e: ChangeEvent<HTMLInputElement>) => void}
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
          {c.items.map((b: Bag, i: number) => (
            // By place, not name: two choices can share one.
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
        <button className="bt" type="button" aria-label={c.la} disabled={c.lo} onClick={c.less}>
          −
        </button>
        <output>{c.out}</output>
        <button className="bt" type="button" aria-label={c.lb} disabled={c.hi} onClick={c.more}>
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

/** The design's playable scene below its picture: controls, a live caption and a note. */
export function SceneFoot({ r }: { r: Bag }) {
  return (
    <>
      <div className="st-ctl">
        {r.ctls.map((c: Bag, i: number) => (
          <SceneControl key={i} c={c} />
        ))}
      </div>
      <p className="st-cap" aria-live="polite">
        {r.caption}
      </p>
      <p className="st-note">{r.note}</p>
    </>
  )
}

/**
 * A whole playable scene, as the design frames it: title and readouts, the
 * picture with its inset, then its foot. A mini scene is just its picture.
 */
export function SceneFrame({ r, viewBox, air }: { r: Bag; viewBox: string; air?: boolean }) {
  if (r.mini) {
    return (
      <MiniScene viewBox={viewBox}>
        <SceneArt d={r} air={air} />
      </MiniScene>
    )
  }
  return (
    <div className="scene sc">
      <div className="st-top">
        <div className="st-tag">{r.title}</div>
        <Reads reads={r.reads} />
      </div>
      <div className="st-scene">
        <svg viewBox={viewBox} role="img" aria-label={r.desc}>
          <SceneArt d={r} air={air} />
        </svg>
        <Inset ins={r.ins} />
      </div>
      <SceneFoot r={r} />
    </div>
  )
}

/** A scene's small, unlabelled copy for a card: just its picture. */
export function MiniScene({ viewBox, children }: { viewBox: string; children: ReactNode }) {
  return (
    <div className="scene-paint sc ms">
      <svg viewBox={viewBox} aria-hidden="true">
        {children}
      </svg>
    </div>
  )
}
