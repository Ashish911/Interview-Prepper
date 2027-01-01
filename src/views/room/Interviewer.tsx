import type { CSSProperties } from 'react'
import type { Bag } from '../../visuals/scene/engine'
import { InterviewerLogic } from './interviewerLogic'

/** Presence's looks for the interviewer, as the design's LOOK lists them. */
export type Look = 'layers' | 'bars' | 'rings' | 'drops' | 'dots' | 'face'

/** What the interviewer is doing: waiting, asking (speaking), hearing you, or thinking. */
export type Mood = 'wait' | 'ask' | 'hear' | 'think'

export interface InterviewerProps {
  readonly kind?: Look
  readonly mode?: Mood
  /** 'dark' draws it for night mode; anything else for day. */
  readonly theme?: string
  /** How loud the voice is right now, 0 to 1, or null to let Presence make one up. */
  readonly level?: (mode: string) => number | null
  /** Hands the room this view, so the spoken words can beat time on it. */
  readonly grab?: (view: unknown, was?: unknown) => void
  /** A picture inside a button that names it already, so it isn't read out. */
  readonly decorative?: boolean
}

const FILL: CSSProperties = { position: 'absolute', inset: 0, overflow: 'hidden' }
const CANVAS: CSSProperties = { display: 'block', width: '100%', height: '100%' }

/**
 * The Practice Room's interviewer, from docs/Design's Interviewer: one of
 * Presence's 3D looks, which waits, asks, listens or thinks, on the design's
 * own logic (interviewerLogic.ts).
 */
export class Interviewer extends InterviewerLogic<InterviewerProps> {
  /**
   * Loads Presence the first time an interviewer is shown (the design's boot
   * waits for it on window). Nothing to draw on without a 2D canvas (jsdom, in
   * the tests), so then Presence isn't started.
   */
  boot() {
    const el = (this as Bag).el as HTMLCanvasElement | null
    if (el && !el.getContext('2d')) return
    void import('./presence')
    super.boot()
  }

  render() {
    const r = this.renderVals() as Bag
    return (
      <div className="who" style={FILL}>
        {this.props.decorative ? (
          <canvas ref={r.cv} aria-hidden="true" style={CANVAS} />
        ) : (
          <canvas ref={r.cv} role="img" aria-label={r.al} style={CANVAS} />
        )}
      </div>
    )
  }
}
