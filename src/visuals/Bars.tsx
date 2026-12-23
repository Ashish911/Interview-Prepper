import type { Visual } from '../catalogue/types'
import type { Tone } from './iso'
import { designedVisual } from './scene/designedVisual'

/** One column: a quantity worth seeing against the others. */
export interface Bar {
  /** Stable across frames, so a column grows or shrinks rather than reappears. */
  readonly id: string
  /** Under the column. Wraps onto two lines; about 12 characters a line. */
  readonly name: string
  /** Sets the column's height, against the frame's largest value. */
  readonly value: number
  /** Shown over the column, e.g. "100 ms", "40k/s". About 9 characters. */
  readonly label: string
  readonly tone?: Tone
}

/** What the chart shows for one Step. */
export interface BarsFrame {
  readonly title: string
  /** Left to right, at most five. */
  readonly bars: readonly Bar[]
  /** `log` when the values span orders of magnitude (latencies, sizes). */
  readonly scale?: 'linear' | 'log'
  readonly caption: string
}

/**
 * Builds the bar-chart visual for a Topic: a column per quantity, as tall as
 * its value against the others, for Steps that turn on numbers (latencies,
 * estimates, costs, error budgets). The design's StepScene draws it ("bars"),
 * and picking a bar shows every other one as a ratio of it. Frames are keyed
 * by Step id; Steps sharing the chart ease from one frame to the next.
 */
export function barsVisual(frames: Readonly<Record<string, BarsFrame>>): Visual {
  return designedVisual('bars', frames)
}
