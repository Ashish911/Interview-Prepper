import type { Visual } from '../catalogue/types'
import type { Tone } from './iso'
import { designedVisual } from './scene/designedVisual'

/** One of the two things compared. */
export interface CompareSide {
  /** Under its block. About 14 characters. */
  readonly name: string
  /** On the block's top face: a short code, "L4", "SQL". */
  readonly holds?: string
  readonly tone?: Tone
}

/** One point of comparison: what it is, and each side's answer. */
export interface CompareRow {
  /** Stable across frames, so a row stays put rather than reappears. */
  readonly id: string
  /** What is compared, e.g. "Latency". About 24 characters. */
  readonly label: string
  /** Left side's answer, then the right's. About 22 characters each. */
  readonly values: readonly [string, string]
  /** Which side wins this row, if either: its cell is lit. */
  readonly win?: 0 | 1
}

/** What the comparison shows for one Step. */
export interface CompareFrame {
  readonly title: string
  readonly sides: readonly [CompareSide, CompareSide]
  /** Top to bottom, at most five. */
  readonly rows: readonly CompareRow[]
  readonly caption: string
}

/**
 * Builds the comparison visual for a Topic: two things side by side, row by
 * row, with the better answer in each row marked. For Steps that weigh one
 * option against another (layer 4 against layer 7, CP against AP). The
 * design's StepScene draws it ("versus"): two towers beside a table, with a
 * "Pick the winners yourself" mode. Frames are keyed by Step id; Steps sharing
 * it ease between frames.
 */
export function compareVisual(frames: Readonly<Record<string, CompareFrame>>): Visual {
  return designedVisual('versus', frames)
}
