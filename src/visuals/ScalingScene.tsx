import type { CSSProperties } from 'react'
import type { Visual, VisualProps } from '../catalogue/types'
import { Inset, Reads, SceneArt, type Bag } from './scene/engine'
import { StageLogic } from './scene/stageLogic'

/*
 * The Scaling Fundamentals scene, from docs/Design's Stage. One isometric
 * scene - users, a queue, the app tier (one tall box or many small ones, maybe
 * behind a load balancer), and the database - stays on stage for all seven
 * Steps and re-arranges itself for each. Every Step has its own controls,
 * readouts, an inset chart and a live caption. The accent always means load:
 * how full a unit is, requests in flight, and what is queueing. Numbers are
 * illustrative.
 */

/** The Steps this scene draws, in order; Step k uses scene k. */
const STEP_IDS = ['scalable', 'percentiles', 'bottleneck', 'scaling-loop', 'scale-up', 'scale-out', 'bigger-instance'] as const

class Stage extends StageLogic<{ readonly step: number }> {
  render() {
    const r = this.renderVals() as Bag
    const slider = (label: string, lo: number, hi: number, st: number, v: number, pct: string, set: (e: unknown) => void, out: string | number) => (
      <label className="fld">
        <span>{label}</span>
        <input className="rg" type="range" min={lo} max={hi} step={st} value={v} onChange={set} style={{ '--v': pct } as CSSProperties} />
        <output>{out}</output>
      </label>
    )
    const stepper = (label: string, thing: string, v: number, atLo: boolean, atHi: boolean, less: () => void, more: () => void) => (
      <div className="sp">
        <span>{label}</span>
        <button className="bt" type="button" aria-label={`Remove ${thing}`} disabled={atLo} onClick={less}>
          −
        </button>
        <output>{v}</output>
        <button className="bt" type="button" aria-label={`Add ${thing}`} disabled={atHi} onClick={more}>
          +
        </button>
      </div>
    )
    return (
      <div className="scene">
        <div className="st-top">
          <div className="st-tag">{r.title}</div>
          <Reads reads={r.reads} />
        </div>

        <div className="st-scene">
          <svg viewBox="0 0 720 384" role="img" aria-label={r.desc}>
            <SceneArt d={r} />
          </svg>
          <Inset ins={r.ins} />
        </div>

        <div className="st-ctl">
          {r.is1 && (
            <>
              {slider('Requests', 1, 6, 1, r.load, r.loadPct, r.setLoad, r.loadTxt)}
              <button className="sw" type="button" aria-pressed={r.add} onClick={r.toggleAdd}>
                <i aria-hidden="true" />
                <span>Add a unit for every 1× of requests</span>
              </button>
            </>
          )}
          {r.is2 && (
            <>
              <div className="sg" role="group" aria-label="Which request to follow">
                {r.pcts.map((b: Bag) => (
                  <button key={b.t} className="bt" type="button" aria-pressed={b.on} onClick={b.pick}>
                    {b.t}
                  </button>
                ))}
              </div>
              {slider('Calls per page', 1, 100, 1, r.calls, r.callsPct, r.setCalls, r.calls)}
            </>
          )}
          {r.is3 && (
            <>
              {slider('Requests/s', 200, 1400, 100, r.rps, r.rpsPct, r.setRps, r.rps)}
              {stepper('App', 'an app unit', r.appU, r.appMin, r.appMax, r.appLess, r.appMore)}
              {stepper('Database', 'a database unit', r.dbU, r.dbMin, r.dbMax, r.dbLess, r.dbMore)}
            </>
          )}
          {r.is4 && (
            <>
              <button className="bt is-main" type="button" onClick={r.loopNext}>
                {r.loopBtn}
              </button>
              <span className="st-round">{r.loopRound}</span>
            </>
          )}
          {r.is5 && (
            <>
              {slider('Machine size', 1, 6, 1, r.n, r.nPct, r.setN, r.nTxt)}
              <button className="bt" type="button" aria-pressed={r.down} onClick={r.toggleDown}>
                {r.downTxt}
              </button>
            </>
          )}
          {r.is6 && (
            <>
              {stepper('Instances', 'an instance', r.n, r.nMin, r.nMax, r.nLess, r.nMore)}
              <div className="sp">
                <span>Up or down</span>
                <div className="inst">
                  {r.insts.map((b: Bag) => (
                    <button key={b.t} className="bt" type="button" aria-pressed={b.on} aria-label={b.label} onClick={b.tap}>
                      {b.t}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
          {r.is7 && (
            <>
              <div className="sit">
                <b>{r.sitT}</b>
                <span>{r.sitS}</span>
              </div>
              {r.asking && (
                <div className="st-choices">
                  <button className="bt" type="button" onClick={r.pickUp}>
                    Get a bigger instance
                  </button>
                  <button className="bt" type="button" onClick={r.pickNo}>
                    Do something else
                  </button>
                </div>
              )}
              {r.answered && (
                <button className="bt is-main" type="button" onClick={r.nextSit}>
                  {r.nextSitT}
                </button>
              )}
            </>
          )}
        </div>
        <p className="st-cap" aria-live="polite">
          {r.caption}
        </p>
        <p className="st-note">Numbers are illustrative.</p>
      </div>
    )
  }
}

function ScalingScene({ step }: VisualProps) {
  return <Stage step={Math.max(1, STEP_IDS.indexOf(step.id as (typeof STEP_IDS)[number]) + 1)} />
}

/** The Scaling Fundamentals scene, for all seven of its Steps. */
export const scalingScene: Visual = Object.assign(ScalingScene, { stepIds: STEP_IDS })
