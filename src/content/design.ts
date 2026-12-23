import type { Module } from '../catalogue/types'
import { moduleScenePicture, tryItVisual, type TryIt } from '../visuals/scene/tryIt'

/** What docs/Design adds to one Module, by Topic and Step id. */
export interface ModuleDesign {
  /** The design's name for the Module's playable scene. */
  readonly scene: string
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
      }
    >
  >
}

/**
 * The Module with its design added. Content stays as its Source Documents
 * give it; this only adds the pictures and scenes around it.
 */
export function designed(module: Module, design: ModuleDesign | undefined): Module {
  if (!design) return module
  return {
    ...module,
    scene: moduleScenePicture(design.scene),
    usedIn: design.usedIn,
    topicBanks: design.topicBanks,
    topics: module.topics.map((topic) => {
      const d = design.topics[topic.id]
      if (!d) return topic
      return {
        ...topic,
        card: d.card,
        steps: topic.steps.map((step) => {
          const t = d.tryIt?.[step.id]
          if (!t) return step
          const withScene = { ...step }
          return Object.assign(withScene, { tryIt: tryItVisual(withScene, t) })
        }),
      }
    }),
  }
}
