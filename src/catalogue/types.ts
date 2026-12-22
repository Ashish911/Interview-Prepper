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
}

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
}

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
