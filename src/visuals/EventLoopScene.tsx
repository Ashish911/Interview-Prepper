import type { Visual } from '../catalogue/types'
import { designedVisual } from './scene/designedVisual'

export type LoopPhase = 'task' | 'microtasks' | 'render'

/** Where the request that moves in a moment comes from, and goes to. */
export type LoopMove =
  /** The stack hands work to the host, e.g. a timer. */
  | 'host'
  /** The host's work is due, and joins the task queue. */
  | 'due'
  /** A promise settles, and its callback joins the microtasks. */
  | 'pm'
  /** The loop takes the next microtask onto the stack. */
  | 'mq'
  /** The loop takes the next task onto the stack. */
  | 'tq'

/** What the event loop scene shows for one moment. */
export interface LoopFrame {
  /** 1-based line of the program that is running, if any. */
  readonly line?: number
  /** Call stack frames, bottom first. */
  readonly stack: readonly string[]
  /** Work the host is doing for us, such as a running timer. */
  readonly webApis: readonly string[]
  readonly microtasks: readonly string[]
  readonly tasks: readonly string[]
  readonly console: readonly string[]
  readonly phase: LoopPhase
  readonly caption: string
  readonly from?: LoopMove
}

/**
 * Builds the event loop visual for a Topic: one program, and one moment of
 * running it per Step, in Step order. The design's StepScene draws it
 * ("loop"): the call stack, the host, the task and microtask queues and the
 * page around the loop, with the program beside it and its console below, and
 * a slider to move through every moment. Each Step opens on its own moment.
 */
export function eventLoopVisual(title: string, program: readonly string[], frames: Readonly<Record<string, LoopFrame>>): Visual {
  const moments = Object.values(frames)
  return designedVisual(
    'loop',
    Object.fromEntries(Object.keys(frames).map((id, at) => [id, { title, program, frames: moments, at }])),
  )
}
