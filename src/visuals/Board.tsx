import type { Visual } from '../catalogue/types'
import type { Tone } from './iso'
import { designedVisual } from './scene/designedVisual'

/** One thing on the board: a problem and its fix, an option, a rule. */
export interface BoardItem {
  /** Stable across frames, so a row slides rather than reappears. */
  readonly id: string
  /** Bold, on the first line. Keep it short: about 24 characters. */
  readonly name: string
  /** Under the name; wraps onto at most two lines. */
  readonly detail?: string
  /** A verdict plate at the row's right end: "FIX", "SLOW", "✓". About 10 characters. */
  readonly mark?: string
  readonly markTone?: Tone
  /** On the block's top face: a number or a two-letter code. */
  readonly holds?: string
  readonly tone?: Tone
  /** Shown faded: an option set aside, a step not reached yet. */
  readonly dim?: boolean
}

/** What the board shows for one Step. */
export interface BoardFrame {
  /** Names what is shown, e.g. "Hidden state". */
  readonly title: string
  /** Top to bottom, at most five. */
  readonly items: readonly BoardItem[]
  readonly caption: string
}

/**
 * Builds the board visual for a Topic: a few named items, each with a short
 * detail and an optional verdict, for Steps that teach a list (problems and
 * their fixes, options, rules). The design's StepScene draws it ("items"): a
 * block per item beside its row, grouped by verdict, with a "Test yourself"
 * mode. Frames are keyed by Step id; Steps sharing the board ease between them.
 */
export function boardVisual(frames: Readonly<Record<string, BoardFrame>>): Visual {
  return designedVisual('items', frames)
}
