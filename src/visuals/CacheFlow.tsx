import type { Visual } from '../catalogue/types'
import type { Tone } from './iso'
import { designedVisual } from './scene/designedVisual'

/** One party in a flow: the app, a cache, the database, a CDN. */
export interface FlowNode {
  /** Stable across frames, so a node slides rather than reappears. */
  readonly id: string
  /** Shown under the block, e.g. "Cache". */
  readonly name: string
  /** A second line under the name, e.g. "Redis". */
  readonly sub?: string
  /** What the node holds right now, on its top face: "v1", "empty". Keep it short. */
  readonly holds?: string
  readonly tone?: Tone
}

/** One message between two nodes. Arrows are numbered in the order given. */
export interface FlowArrow {
  readonly from: string
  readonly to: string
  /** What travels along it; an arrow without one just shows the way. */
  readonly label?: string
  /** Happens outside the request or later: drawn dashed. */
  readonly later?: boolean
  readonly tone?: Tone
}

/** What the flow shows for one Step. */
export interface FlowFrame {
  /** Names what is shown, e.g. "Cache-aside: miss". */
  readonly title: string
  /** Left to right, at most five. */
  readonly nodes: readonly FlowNode[]
  /** At most four, so their labels each get a row. */
  readonly arrows: readonly FlowArrow[]
  readonly caption: string
}

/**
 * Builds the flow visual for a Topic: the parties to a request, each showing
 * what it holds, with numbered messages between them; solid ones happen in
 * the request, dashed ones later. The design's StepScene draws it (in the
 * design's terms, "nodes"): it lays the parties out from the arrows, picks
 * each one's look from its name, and lets the learner step through the
 * messages or switch a part off. Frames are keyed by Step id; Steps sharing
 * the visual ease from one frame to the next.
 */
export function cacheFlowVisual(frames: Readonly<Record<string, FlowFrame>>): Visual {
  return designedVisual('nodes', frames)
}
