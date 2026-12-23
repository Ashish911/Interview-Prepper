import type { Step, Visual, VisualProps } from '../../catalogue/types'
import { StepScene, type DesignVisual } from './StepScene'

/** The kinds of picture StepScene draws from a frame. */
export type DesignKind = 'nodes' | 'layers' | 'versus' | 'items' | 'bars' | 'lane' | 'evict'

/** A visual drawn by StepScene, which knows its kind and its frames. */
type Designed = Visual & { readonly kind: DesignKind; readonly frames: Readonly<Record<string, object>> }

/**
 * Builds a visual that draws one frame per Step, keyed by Step id, with the
 * design's StepScene. Steps sharing it keep it on stage, so the picture eases
 * from one Step's frame to the next. It reports the Steps it has frames for,
 * so the catalogue's integrity checks can catch a Step left without one.
 */
export function designedVisual<F extends object>(kind: DesignKind, frames: Readonly<Record<string, F>>): Visual {
  function DesignedVisual({ step }: VisualProps) {
    const frame = frames[step.id]
    if (!frame) return null
    return <StepScene v={{ k: kind, ...frame }} sid={step.id} />
  }
  return Object.assign(DesignedVisual, { stepIds: Object.keys(frames), kind, frames })
}

/** A Step's illustration as the design's data, or null when StepScene can't draw it. */
export function designOf(step: Step): DesignVisual | null {
  const il = step.illustration
  if (!il) return null
  if (il.kind === 'code') return { k: 'code', lang: il.language, src: il.source }
  const v = il.visual as Partial<Designed>
  const frame = v.kind && v.frames?.[step.id]
  return frame ? { k: v.kind!, ...frame } : null
}
