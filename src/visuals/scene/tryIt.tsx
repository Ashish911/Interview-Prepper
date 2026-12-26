import type { ModulePictureProps, Step, Visual, VisualProps } from '../../catalogue/types'
import { AIScene } from './AIScene'
import type { Bag } from './engine'
import { ModuleScene } from './ModuleScene'
import { StepScene, type DesignVisual } from './StepScene'
import { TechScene } from './TechScene'
import { TopicScene } from './TopicScene'

/**
 * Where a Step's playable scene comes from: a System Design Module's scene, a
 * Tech Stack scene, an AI scene, one of the Scaling Topics' scenes, or another
 * picture drawn by StepScene.
 */
export type TryIt =
  | { readonly module: string; readonly set: Readonly<Bag> }
  | { readonly tech: string; readonly set: Readonly<Bag> }
  | { readonly ai: string; readonly set: Readonly<Bag> }
  | { readonly scaling: string; readonly step: number; readonly setup?: Readonly<Bag> }
  | { readonly visual: DesignVisual }

const presets = new WeakMap<Step, TryIt>()
const visuals = new Map<string, Visual>()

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
  const key =
    'module' in tryIt ? 'm:' + tryIt.module : 'tech' in tryIt ? 't:' + tryIt.tech : 'ai' in tryIt ? 'a:' + tryIt.ai : 'scaling' in tryIt ? 's:' + tryIt.scaling : 'v'
  let visual = visuals.get(key)
  if (!visual) {
    visual = 'module' in tryIt || 'tech' in tryIt || 'ai' in tryIt ? sceneTry(tryIt) : 'scaling' in tryIt ? scalingTry(tryIt.scaling) : pictureTry()
    visuals.set(key, visual)
  }
  return visual
}

function sceneTry(tryIt: Extract<TryIt, { set: unknown }>): Visual {
  const Scene = 'module' in tryIt ? ModuleScene : 'tech' in tryIt ? TechScene : AIScene
  const m = 'module' in tryIt ? tryIt.module : 'tech' in tryIt ? tryIt.tech : tryIt.ai
  function SceneTryIt({ step, setup, tag = '' }: VisualProps) {
    const t = presets.get(step)
    const set = t && 'set' in t ? t.set : {}
    return <Scene m={m} set={{ ...set, ...setup }} tag={tag + step.id} />
  }
  return SceneTryIt
}

function scalingTry(topic: string): Visual {
  function ScalingTryIt({ step, setup, tag = '' }: VisualProps) {
    const t = presets.get(step)
    if (!t || !('scaling' in t)) return null
    return <TopicScene topic={topic} step={t.step} init={{ ...t.setup, ...setup }} tag={tag + step.id} />
  }
  return ScalingTryIt
}

function pictureTry(): Visual {
  function PictureTryIt({ step }: VisualProps) {
    const t = presets.get(step)
    if (!t || !('visual' in t)) return null
    return <StepScene v={t.visual} sid={step.id + '-try'} />
  }
  return PictureTryIt
}

/** A System Design Module's scene as a picture for its page and card. */
export function moduleScenePicture(scene: string) {
  function Picture({ mini, still }: ModulePictureProps) {
    return <ModuleScene m={scene} mini={mini} still={still} />
  }
  return Picture
}

/** A Tech Stack scene as a picture for its Module's page, and in the settings the design gives its card. */
export function techScenePicture(scene: string, card?: Bag) {
  function Picture({ mini, still }: ModulePictureProps) {
    return mini ? <TechScene m={scene} set={card} mini still={still} /> : <TechScene m={scene} moment={0} />
  }
  return Picture
}

/** An AI scene as a picture for its Module's page, and in the settings the design gives its card. */
export function aiScenePicture(scene: string, card?: Bag) {
  function Picture({ mini, still }: ModulePictureProps) {
    return mini ? <AIScene m={scene} set={card} mini still={still} /> : <AIScene m={scene} moment={0} />
  }
  return Picture
}

/** A picture StepScene draws, e.g. the event loop, for a Module's page, with another for its card. */
export function visualPicture(hero: DesignVisual, card: DesignVisual) {
  function Picture({ mini, still }: ModulePictureProps) {
    return mini ? <StepScene v={card} sid="card" mini still={still} /> : <StepScene v={hero} sid="hero" />
  }
  return Picture
}
