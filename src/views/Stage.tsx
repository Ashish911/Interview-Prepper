import type { SceneSetup, Step } from '../catalogue/types'
import { StepScene } from '../visuals/scene/StepScene'
import { designOf } from '../visuals/scene/designedVisual'

interface StageProps {
  readonly step: Step
  readonly index: number
  readonly total: number
  /** Settings to open an interactive visual in, such as a Question's situation. */
  readonly setup?: SceneSetup
  /** Keeps an interactive visual's settings apart, e.g. per Question. */
  readonly tag?: string
}

/**
 * Where a Step's one illustration goes. A visual keeps the same component
 * across Steps that share it, so it can animate from one Step to the next.
 */
export function Stage({ step, index, total, setup, tag }: StageProps) {
  const illustration = step.illustration
  if (!illustration) {
    return (
      <div className="stage stage--empty" aria-hidden="true">
        <span className="stage__ghost-number">{String(index + 1).padStart(2, '0')}</span>
      </div>
    )
  }
  if (illustration.kind === 'code') {
    return (
      <div className="stage stage--code">
        <StepScene v={designOf(step)!} sid={step.id} />
      </div>
    )
  }
  const Visual = illustration.visual
  return (
    <div className="stage stage--visual">
      <Visual step={step} index={index} total={total} setup={setup} tag={tag} />
    </div>
  )
}
