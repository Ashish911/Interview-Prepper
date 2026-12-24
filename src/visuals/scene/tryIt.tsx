import type { ModulePictureProps, Step, Visual, VisualProps } from '../../catalogue/types'
import { SceneView, type Bag, type SceneStep } from './engine'
import { ModuleScene } from './ModuleScene'
import { cachingSteps, databaseSteps } from './scalingTopics'

/** The Scaling Topics whose scenes other Modules' Steps open. */
const SCALING: Readonly<Record<string, () => readonly SceneStep[]>> = { caching: cachingSteps, database: databaseSteps }

/** Where a Step's playable scene comes from: a Module's scene, or one of the Scaling Topics' scenes. */
export type TryIt =
  | { readonly module: string; readonly set: Readonly<Bag> }
  | { readonly scaling: string; readonly step: number; readonly setup?: Readonly<Bag> }

const presets = new WeakMap<Step, TryIt>()
const visuals = new Map<string, Visual>()
const scaling = new Map<string, readonly SceneStep[]>()

/**
 * The Step, opening in the given scene. Every Step that opens the same scene
 * shares one visual, so the scene stays on stage and eases from one Step's
 * settings to the next; each Step's own settings are found by the Step itself.
 */
export function withTryIt(step: Step, tryIt: TryIt): Step {
  const opened: Step = { ...step, tryIt: sharedVisual(tryIt) }
  presets.set(opened, tryIt)
  return opened
}

function sharedVisual(tryIt: TryIt): Visual {
  const key = 'module' in tryIt ? 'm:' + tryIt.module : 's:' + tryIt.scaling
  let visual = visuals.get(key)
  if (!visual) {
    visual = 'module' in tryIt ? moduleTry(tryIt.module) : scalingTry(tryIt.scaling)
    visuals.set(key, visual)
  }
  return visual
}

function moduleTry(scene: string): Visual {
  function ModuleTryIt({ step, setup, tag = '' }: VisualProps) {
    const t = presets.get(step)
    const set = t && 'module' in t ? t.set : {}
    return <ModuleScene scene={scene} set={{ ...set, ...setup }} tag={tag + step.id} />
  }
  return ModuleTryIt
}

function scalingTry(topic: string): Visual {
  function ScalingTryIt({ step, setup, tag = '' }: VisualProps) {
    const t = presets.get(step)
    if (!t || !('scaling' in t)) return null
    let steps = scaling.get(topic)
    if (!steps) scaling.set(topic, (steps = SCALING[topic]()))
    return <SceneView steps={steps} step={t.step} setup={{ ...t.setup, ...setup }} tag={tag + step.id} />
  }
  return ScalingTryIt
}

/** A Module's scene as a picture for its page and card. */
export function moduleScenePicture(scene: string) {
  function Picture({ mini, still }: ModulePictureProps) {
    return <ModuleScene scene={scene} mini={mini} still={still} />
  }
  return Picture
}
