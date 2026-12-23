import type { Visual } from '../catalogue/types'
import type { Tone } from './iso'
import { designedVisual } from './scene/designedVisual'

/** One layer of the stack: a tier, a rung of a ladder, a level of a pyramid. */
export interface StackLayer {
  /** Stable across frames, so a layer stays put rather than reappears. */
  readonly id: string
  /** Bold, beside the layer. About 22 characters. */
  readonly name: string
  /** Under the name; wraps onto at most two lines. */
  readonly note?: string
  readonly tone?: Tone
  /** The layer's footprint relative to the widest, 0.3 to 1: a pyramid narrows upward. */
  readonly size?: number
  /** Lit up as the layer this Step is about. */
  readonly focus?: boolean
  /** Shown faded: not built yet, or set aside. */
  readonly dim?: boolean
}

/** What the stack shows for one Step. */
export interface StackFrame {
  readonly title: string
  /** Bottom to top, at most six. */
  readonly layers: readonly StackLayer[]
  readonly caption: string
}

/**
 * Builds the stack visual for a Topic: layers piled bottom to top, for Steps
 * that teach tiers, ladders and pyramids (the test pyramid, the database
 * scaling ladder, defence in depth). The design's StepScene draws it
 * ("layers"): a tower of blocks beside its rows, with a "Test yourself" mode.
 * Frames are keyed by Step id; Steps sharing the stack ease between them.
 */
export function stackVisual(frames: Readonly<Record<string, StackFrame>>): Visual {
  return designedVisual('layers', frames)
}
