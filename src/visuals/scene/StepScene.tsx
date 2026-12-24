import { SceneArt, SceneControl, type Bag } from './engine'
import { StepSceneLogic } from './stepSceneLogic'

/**
 * A Step's illustration in the design's terms: its kind ("nodes", "layers",
 * "versus", "items", "bars", "lane", "evict" or "code") and that kind's frame.
 */
export type DesignVisual = Bag & { readonly k: DesignKind | 'code' }

/** The kinds of picture StepScene draws from a frame. */
export type DesignKind = 'nodes' | 'layers' | 'versus' | 'items' | 'bars' | 'lane' | 'evict'

export interface StepSceneProps {
  readonly v: DesignVisual
  /** The Step's id: its own settings are kept under it, and a new id starts the scene afresh. */
  readonly sid: string
  /** A small, unlabelled copy for a card. */
  readonly mini?: boolean
  /** Draws at once, with no easing and no moving packets. */
  readonly still?: boolean
}

type Row = { n: string | number; t: string; s: string; m: string; mc: string; sc: string; cls: string; on: boolean; pick: () => void }
type TableRow = { t: string; a: string; b: string; ca: string; cb: string; cls: string; on: boolean; pick: () => void }
type Hop = { n: number; a: string; b: string; t: string; on: boolean; cls: string; later: boolean; pick: () => void }
type Line = { n: number; p: { t: string; c: string }[]; cls: string; pick: () => void }

/**
 * Any Step, drawn from its data, from docs/Design's StepScene: the
 * parts a request touches, a list, a comparison, amounts, time, a cache's
 * eviction, or code. Each is playable: switch parts off, step through the
 * messages, test yourself, or scrub through time.
 */
export class StepScene extends StepSceneLogic<StepSceneProps, Bag> {
  state: Bag = {}

  render() {
    const r = this.vals() as Bag
    if (r.mini) {
      return (
        <div className="scene-paint sc ms">
          <svg viewBox={r.vb} aria-hidden="true">
            <SceneArt d={r} marks={r.marks} chips={r.chips} tags={r.tags} />
          </svg>
        </div>
      )
    }
    return (
      <div className="scene sc sx">
        <div className="st-top">
          <div className="st-tag">{r.title}</div>
          <dl className="st-read">
            {r.reads.map((q: Bag) => (
              <div key={q.k} className={q.cls || undefined}>
                <dt>{q.k}</dt>
                <dd>{q.v}</dd>
              </div>
            ))}
          </dl>
          {r.isCode && (
            <button className="bt" type="button" onClick={r.copy}>
              {r.copyT}
            </button>
          )}
        </div>
        {r.isCode && (
          <div className="cx" tabIndex={0} role="group" aria-label="Code sample">
            <div className="cx-i">
              {r.lines.map((l: Line) => (
                <div key={l.n} className={l.cls} onClick={l.pick}>
                  <i>{l.n}</i>
                  <code>
                    {l.p.map((q, i) => (
                      <span key={i} className={q.c || undefined}>
                        {q.t}
                      </span>
                    ))}
                  </code>
                </div>
              ))}
            </div>
          </div>
        )}
        {r.isScene && (
          <div className={r.cls}>
            <div className="st-pic">
              <svg viewBox={r.vb} role="img" aria-label={r.desc}>
                <SceneArt d={r} marks={r.marks} chips={r.chips} tags={r.tags} />
              </svg>
            </div>
            {r.rowsOn && (
              <div className="rw">
                {r.rows.map((w: Row, i: number) => (
                  <button key={i} className={w.cls} type="button" aria-pressed={w.on} onClick={w.pick}>
                    <i>{w.n}</i>
                    <span>
                      <b>{w.t}</b>
                      <small className={w.sc || undefined}>{w.s}</small>
                    </span>
                    <em className={w.mc}>{w.m}</em>
                  </button>
                ))}
              </div>
            )}
            {r.tabOn && (
              <div className="rw vt">
                <div className="vh" aria-hidden="true">
                  <span />
                  <b>{r.ta}</b>
                  <b>{r.tb}</b>
                </div>
                {r.trs.map((w: TableRow, i: number) => (
                  <button key={i} className={w.cls} type="button" aria-pressed={w.on} onClick={w.pick}>
                    <i>{w.t}</i>
                    <span className={w.ca}>{w.a}</span>
                    <span className={w.cb}>{w.b}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <div className={r.cc}>
          {r.hopsOn && (
            <div className="hps">
              {r.hops.map((h: Hop) => (
                <button key={h.n} className={h.cls} type="button" aria-pressed={h.on} onClick={h.pick}>
                  <i>{h.n}</i>
                  <span>
                    <small>
                      {h.a}
                      {h.b && <> to {h.b}</>}
                      {h.later && <>, later</>}
                    </small>
                    <b>{h.t}</b>
                  </span>
                </button>
              ))}
            </div>
          )}
          {r.ctls.map((c: Bag, i: number) => (
            <SceneControl key={i} c={c as never} label={c.range ? 'Move through time' : undefined} />
          ))}
        </div>
        <p className="st-cap" aria-live="polite">
          {r.caption}
        </p>
        <p className={r.nc}>{r.note}</p>
      </div>
    )
  }
}
