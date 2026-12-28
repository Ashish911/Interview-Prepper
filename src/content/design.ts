import type { CodeGap, CodeStop, Module } from '../catalogue/types'
import { designOf } from '../visuals/scene/designedVisual'
import type { Bag } from '../visuals/scene/engine'
import type { DesignVisual } from '../visuals/scene/StepScene'
import { aiScenePicture, moduleScenePicture, techScenePicture, visualPicture, withTryIt, type TryIt } from '../visuals/scene/tryIt'

/**
 * The scene that heads a Module's page and goes on its card: a System Design
 * Module's scene by name, a Tech Stack or AI scene (opened on its card in the
 * settings given), or a picture StepScene draws, with another for the card.
 */
export type ModuleScenePick =
  | string
  | { readonly tech: string; readonly card?: Readonly<Bag> }
  | { readonly ai: string; readonly card?: Readonly<Bag> }
  | { readonly visual: DesignVisual; readonly card: DesignVisual }

/** What docs/Design adds to one Module, by Topic and Step id. */
export interface ModuleDesign {
  readonly scene: ModuleScenePick
  /** The Design Interview Topics that use the Module. */
  readonly usedIn?: readonly string[]
  /** Each Topic leads to its own Question Bank. */
  readonly topicBanks?: boolean
  readonly topics: Readonly<
    Record<
      string,
      {
        /** The Step whose picture goes on the Topic's card. */
        readonly card: string
        /** The Steps that open a playable scene, and its settings. */
        readonly tryIt?: Readonly<Record<string, TryIt>>
        /** The Steps whose code sample you walk through, then fill back in. */
        readonly code?: Readonly<Record<string, { readonly walk: readonly CodeStop[]; readonly gaps: readonly CodeGap[] }>>
      }
    >
  >
}

function picture(scene: ModuleScenePick) {
  if (typeof scene === 'string') return moduleScenePicture(scene)
  if ('tech' in scene) return techScenePicture(scene.tech, scene.card)
  if ('ai' in scene) return aiScenePicture(scene.ai, scene.card)
  return visualPicture(scene.visual, scene.card)
}

/**
 * A Module docs/Design hasn't drawn yet, headed by its first Step that
 * StepScene can draw, on its page and its card. Each Topic's last stop is its
 * Question Bank, as in the designed Sections.
 */
export function pictured(module: Module): Module {
  const v = module.topics
    .flatMap((topic) => topic.steps)
    .map(designOf)
    .find((d) => d && d.k !== 'code')
  if (!v) throw new Error(`${module.id}: no Step has a picture to head the Module`)
  return { ...module, scene: visualPicture(v, v), topicBanks: true }
}

/**
 * The Module with its design added. Content stays as its Source Documents
 * give it; this only adds the pictures and scenes around it.
 */
export function designed(module: Module, design: ModuleDesign | undefined): Module {
  if (!design) return module
  return {
    ...module,
    scene: picture(design.scene),
    usedIn: design.usedIn,
    topicBanks: design.topicBanks,
    topics: module.topics.map((topic) => {
      const d = design.topics[topic.id]
      if (!d) return topic
      return {
        ...topic,
        card: d.card,
        steps: topic.steps.map((step) => {
          const code = d.code?.[step.id]
          const il = step.illustration
          if (code && il?.kind !== 'code') throw new Error(`${topic.id}/${step.id}: the design walks through code this Step doesn't have`)
          const walked = code && il?.kind === 'code' ? { ...step, illustration: { ...il, walk: code.walk, gaps: code.gaps } } : step
          const t = d.tryIt?.[step.id]
          return t ? withTryIt(walked, t) : walked
        }),
      }
    }),
  }
}
