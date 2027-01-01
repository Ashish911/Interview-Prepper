import type { ComponentType } from 'react'

/**
 * The content catalogue: the single entry point to all content. Topic content
 * is typed data built from its Source Document (ADR-0001), never rendered
 * from markdown.
 */
export interface Catalogue {
  readonly sections: readonly Section[]
  /** Stories live in their own collection; Behavioural Topics reference them by id. */
  readonly stories: readonly Story[]
}

/** Tech Stack and System Design group their Topics into Modules. */
export interface TechnicalSection {
  readonly kind: 'technical'
  readonly id: string
  readonly title: string
  readonly description: string
  readonly modules: readonly Module[]
}

/** Behavioural lists its Topics directly, with no Modules (ADR-0002: local-only). */
export interface BehaviouralSection {
  readonly kind: 'behavioural'
  readonly id: string
  readonly title: string
  readonly description: string
  readonly topics: readonly BehaviouralTopic[]
}

export type Section = TechnicalSection | BehaviouralSection

export interface Module {
  readonly id: string
  readonly title: string
  /** One line saying what the Module covers, shown on its card and page. */
  readonly summary: string
  readonly topics: readonly TechnicalTopic[]
  /**
   * A drawing of the system the Module covers, with its Topics marked on it,
   * for the top of the Module page. Without one, the page shows the Module's
   * skyline.
   */
  readonly map?: ComponentType<ModuleMapProps>
  /** The Module's playable scene (docs/Design): the head of its page, and the picture on its card. */
  readonly scene?: ComponentType<ModulePictureProps>
  /** The ids of the Design Interview Topics that use this Module. */
  readonly usedIn?: readonly string[]
  /**
   * Each Topic's last Step leads to that Topic's own Question Bank, and the
   * bank on to the next Topic (docs/Design, Modules 02 to 24). Otherwise the
   * last Step leads straight to the next Topic.
   */
  readonly topicBanks?: boolean
}

/** How a Module's Scene is shown: full size on its page, or as a small still on its card. */
export interface ModulePictureProps {
  /** A small, unlabelled copy for a card. */
  readonly mini?: boolean
  /** Draws at once, with no easing and no moving packets. */
  readonly still?: boolean
}

export interface ModuleMapProps {
  /** The Topic being pointed at, 1-based in study order, or 0 for none. */
  readonly active: number
  readonly onActive: (topic: number) => void
}

/** One path of an isometric drawing, painted like the scenes (e.g. "p ml"). */
export interface ArtPath {
  readonly paint: string
  readonly d: string
}

interface TopicBase {
  readonly id: string
  readonly title: string
  readonly summary: string
  readonly steps: readonly Step[]
}

/** A Tech Stack or System Design Topic: has Questions, never Stories. */
export interface TechnicalTopic extends TopicBase {
  readonly kind: 'technical'
  readonly questions: readonly Question[]
  /** The picture on the Topic's card, in a 200 × 170 box. Without one, the card shows its first Step's glyph. */
  readonly art?: readonly ArtPath[]
  /** The id of the Step whose illustration goes on the Topic's card, when not the first's. */
  readonly card?: string
}

/** A Behavioural Topic: points to Stories, never has Questions. */
export interface BehaviouralTopic extends TopicBase {
  readonly kind: 'behavioural'
  readonly storyIds: readonly string[]
}

export type Topic = TechnicalTopic | BehaviouralTopic

export interface Step {
  /** Stable id, so Questions and stored progress survive reordering. */
  readonly id: string
  readonly heading: string
  /** Short explanation. Paragraphs are separated by a blank line. */
  readonly explanation: string
  readonly callout?: Callout
  /** At most one illustration: a single optional field makes two unrepresentable. */
  readonly illustration?: Illustration
  /**
   * The small picture on the Step's tile, drawn in an 84 × 46 box. Without
   * one, the tile shows a stock glyph for what the Step illustrates.
   */
  readonly glyph?: readonly GlyphPath[]
  /**
   * A playable scene the Step opens in, with its illustration a toggle away
   * ("Try it" and "Diagram"). Steps sharing one keep it on stage as they change.
   */
  readonly tryIt?: Visual
}

/**
 * How one path of a tile glyph is painted: an ink side, a paper top, the
 * accent (lit), or a line, in ink or the accent. Tiles swap ink and paper
 * when they are the current one.
 */
export type GlyphTone = 'side' | 'top' | 'lit' | 'top-lit' | 'line' | 'line-lit' | 'dashed'

export interface GlyphPath {
  readonly tone: GlyphTone
  /** SVG path data in the glyph's 84 × 46 box. */
  readonly d: string
}

export type CalloutKind = 'key-idea' | 'watch-out'

export interface Callout {
  readonly kind: CalloutKind
  readonly text: string
}

export type Illustration = VisualIllustration | CodeIllustration

export interface VisualIllustration {
  readonly kind: 'visual'
  readonly visual: Visual
}

export interface CodeIllustration {
  readonly kind: 'code'
  readonly language: CodeLanguage
  readonly source: string
  /** A walk through the code, one stop at a time (docs/Design). */
  readonly walk?: readonly CodeStop[]
  /** Pieces of the code to fill back in from memory once walked through (docs/Design). */
  readonly gaps?: readonly CodeGap[]
}

/** One stop on a walk through code: the lines it marks (1-based), what it says, and what it prints. */
export type CodeStop = readonly [lines: readonly number[], says: string, prints: readonly string[]]

/** A piece of a line to fill back in: the line (0-based), where in it the piece starts, and the piece. */
export type CodeGap = readonly [line: number, at: number, piece: string]

/**
 * The languages a code sample can be in. Each has its own highlighting rules
 * in CodeSample, so a new one is added here and there together. `text` is
 * for anything that isn't code in one language: shown plain, numbers aside.
 */
export type CodeLanguage =
  | 'cedar'
  | 'conf'
  | 'dockerfile'
  | 'graphql'
  | 'hcl'
  | 'http'
  | 'java'
  | 'javascript'
  | 'json'
  | 'jsx'
  | 'lua'
  | 'protobuf'
  | 'shell'
  | 'sql'
  | 'text'
  | 'tsx'
  | 'typescript'
  | 'yaml'

/** What every visual receives: the current Step and its position in the Topic. */
export interface VisualProps {
  readonly step: Step
  /** 0-based index of the current Step. */
  readonly index: number
  readonly total: number
  /** Settings to open an interactive visual in, such as a Question's situation. */
  readonly setup?: SceneSetup
  /** Keeps an interactive visual's settings apart from the Step's own, e.g. per Question. */
  readonly tag?: string
}

/** Starting settings for an interactive scene: named numbers, flags and choices. */
export type SceneSetup = Readonly<Record<string, string | number | boolean>>

/**
 * A self-contained, hand-built SVG component that owns its own animation. One
 * that draws from frames keyed by Step id says which Steps it has frames for.
 */
export type Visual = ComponentType<VisualProps> & { readonly stepIds?: readonly string[] }

export interface Question {
  /** Stable id: results are remembered per Question id. */
  readonly id: string
  readonly prompt: string
  readonly options: readonly string[]
  /** The correct option; must be exactly one of `options`. */
  readonly answer: string
  /** Why the right answer is right. */
  readonly explanation: string
  /** The id of the Step in the same Topic that teaches this. */
  readonly stepId: string
  /** Settings to open the teaching Step's interactive scene in, showing this Question's situation. */
  readonly setup?: SceneSetup
}

export interface Story {
  readonly id: string
  readonly title: string
  readonly situation: string
  readonly task: string
  readonly action: string
  readonly result: string
}

/** Where a Topic lives: Behavioural Topics have no Module. */
export interface TopicPlace {
  readonly section: Section
  readonly module: Module | null
  readonly topic: Topic
}
