import { Reads, SceneArt, SceneControl, type Bag } from './engine'
import { StepSceneLogic } from './stepSceneLogic'

/**
 * A Step's illustration in the design's terms: its kind ("nodes", "layers",
 * "versus", "items", "bars", "lane", "evict", "loop" or "code") and that
 * kind's frame.
 */
export type DesignVisual = Bag & { readonly k: DesignKind | 'code' }

/** The kinds of picture StepScene draws from a frame. */
export type DesignKind = 'nodes' | 'layers' | 'versus' | 'items' | 'bars' | 'lane' | 'evict' | 'loop'

export interface StepSceneProps {
  readonly v: DesignVisual
  /** The Step's id: its own settings are kept under it, and a new id starts the scene afresh. */
  readonly sid: string
  /** A small, unlabelled copy for a card. */
  readonly mini?: boolean
  /** Draws at once, with no easing and no moving requests. */
  readonly still?: boolean
}

type Part = { t: string; c: string; s: boolean; b: boolean; al?: string; pick?: (e: unknown) => void }
type Line = { n: number; p: Part[]; cls: string; pick?: (e: unknown) => void }

/**
 * Any Step, drawn from its data, from docs/Design's StepScene: the parts a
 * request touches, a list, a comparison, amounts, time, a cache's eviction,
 * the event loop, or code. Each is playable: switch parts off, step through
 * the messages, test yourself, or scrub through time. Code you walk through
 * one stop at a time, then fill its gaps back in from memory.
 */
export class StepScene extends StepSceneLogic<StepSceneProps> {
  render() {
    const r = this.renderVals() as Bag
    if (r.mini) {
      return (
        <div className="scene-paint sc ms">
          <svg viewBox={r.vb} aria-hidden="true">
            <SceneArt d={r} flags={false} marks={r.marks} chips={r.chips} tags={r.tags} />
          </svg>
        </div>
      )
    }
    return (
      <div className={'scene sc sx ' + r.isCd}>
        <div className="st-top">
          <div className="st-tag">{r.title}</div>
          <Reads reads={r.reads} />
          {r.copyOn && (
            <div className="cd-r">
              <div className="md" role="group" aria-label="How to study it">
                {r.modes.map((b: Bag) => (
                  <button key={b.t} type="button" aria-pressed={b.on} onClick={b.pick}>
                    {b.t}
                  </button>
                ))}
              </div>
              <button className="bt cp-b" type="button" onClick={r.copy}>
                {r.copyT}
              </button>
            </div>
          )}
        </div>
        {r.isScene && (
          <div className={r.cls}>
            <div className="st-pic">
              <svg viewBox={r.vb} role="img" aria-label={r.desc}>
                <SceneArt d={r} flags={false} marks={r.marks} chips={r.chips} tags={r.tags} />
              </svg>
            </div>
            {r.rowsOn && (
              <div className="rw">
                {r.rows.map((w: Bag, i: number) => (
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
                {r.trs.map((w: Bag, i: number) => (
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
        {r.cxOn && (
          <div className={r.cxc} tabIndex={0} role="group" aria-label="Code sample">
            <div className="cx-i">
              {r.lines.map((l: Line) => (
                <div key={l.n} className={l.cls} onClick={l.pick}>
                  <i>{l.n}</i>
                  <code>
                    {l.p.map((q, i) =>
                      q.s ? (
                        <span key={i} className={q.c || undefined}>
                          {q.t}
                        </span>
                      ) : q.b ? (
                        <button key={i} className={q.c} type="button" aria-label={q.al} onClick={q.pick}>
                          {q.t}
                        </button>
                      ) : null,
                    )}
                  </code>
                </div>
              ))}
            </div>
          </div>
        )}
        {r.resOn && (
          <div className="rs" aria-live="polite">
            <b>{r.resT}</b>
            <div>
              {r.res.map((o: Bag, i: number) => (
                <span key={i} className={o.c}>
                  {o.t}
                </span>
              ))}
            </div>
          </div>
        )}
        <div className={r.cc}>
          {r.hopsOn && (
            <div className="hps">
              {r.hops.map((h: Bag) => (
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
            <SceneControl key={i} c={c} label={c.range ? 'Move through time' : undefined} />
          ))}
        </div>
        <p className="st-cap" aria-live="polite">
          {r.caption}
        </p>
        {r.copyOn && (
          <div className="wk">
            {r.play.map((c: Bag, i: number) =>
              c.stops ? (
                <div key={i} className="wk-s" role="group" aria-label="Stops">
                  {c.items.map((b: Bag) => (
                    <button key={b.t} className={b.c} type="button" aria-pressed={b.on} aria-label={b.al} onClick={b.pick}>
                      {b.t}
                    </button>
                  ))}
                </div>
              ) : c.bank ? (
                <div key={i} className="wk-g" role="group" aria-label="Pieces">
                  {c.items.map((b: Bag, j: number) => (
                    <button key={j} className="pc" type="button" disabled={b.off} onClick={b.pick}>
                      {b.t}
                    </button>
                  ))}
                </div>
              ) : c.btn ? (
                <button key={i} className={c.cls} type="button" disabled={c.off} onClick={c.tap}>
                  {c.t}
                </button>
              ) : null,
            )}
          </div>
        )}
        <p className={r.nc}>{r.note}</p>
      </div>
    )
  }
}
