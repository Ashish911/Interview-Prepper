import type { BehaviouralSection, Catalogue, Module, Section, TechnicalSection, TopicPlace } from '../catalogue/types'
import { hasQuestions } from '../catalogue/questionBanks'
import { QUESTION_BANK, ROOM_PAGES } from './paths'

/** What a hash path resolves to against the (visible) catalogue. */
export type View =
  | { readonly kind: 'picker' }
  | { readonly kind: 'section'; readonly section: Section }
  | { readonly kind: 'module'; readonly section: TechnicalSection; readonly module: Module }
  | { readonly kind: 'step'; readonly place: TopicPlace; readonly index: number }
  | { readonly kind: 'topic-bank'; readonly place: TopicPlace }
  | { readonly kind: 'module-bank'; readonly section: TechnicalSection; readonly module: Module }
  /** A part of a Behavioural Section's Practice Room, by the room's own address (see RoomProps). */
  | { readonly kind: 'room'; readonly section: BehaviouralSection; readonly at: string }
  | { readonly kind: 'not-found'; readonly section: Section | null }

const notFound = (section: Section | null = null): View => ({ kind: 'not-found', section })

/** A 1-based Step number from the URL, or null when it isn't a valid one. */
function stepIndex(segment: string | undefined, stepCount: number): number | null {
  if (segment === undefined) return 0
  if (!/^[1-9]\d*$/.test(segment)) return null
  const index = Number(segment) - 1
  return index < stepCount ? index : null
}

function topicView(place: TopicPlace, rest: readonly string[]): View {
  if (rest.length > 1) return notFound(place.section)
  const [segment] = rest
  if (segment === QUESTION_BANK) {
    return place.topic.kind === 'technical' && place.topic.questions.length > 0 ? { kind: 'topic-bank', place } : notFound(place.section)
  }
  const index = stepIndex(segment, place.topic.steps.length)
  return index === null ? notFound(place.section) : { kind: 'step', place, index }
}

/** The path's segments, or null when one isn't valid URI encoding (e.g. `%E0`). */
function decodeSegments(path: string): string[] | null {
  try {
    return path.split('/').filter(Boolean).map(decodeURIComponent)
  } catch {
    return null
  }
}

/**
 * Routes:
 * - `/` Section picker
 * - `/<section>` Section
 * - `/<section>/<module>` Module
 * - `/<section>/<module>/<topic>[/<step>|/question-bank]` technical Topic
 * - `/<section>/<module>/question-bank` Module Question Bank
 * - `/<section>/<topic>[/<step>]` Behavioural Topic
 * - `/<section>`, `/<section>/<room topic>[/<step>]`, `/<section>/methods[/<id>]`,
 *   `/<section>/stories[/<id>]`, `/<section>/review` and `/<section>/interview`:
 *   the Practice Room, when the Behavioural Section has one
 */
export function resolveRoute(catalogue: Catalogue, path: string): View {
  const segments = decodeSegments(path)
  if (segments === null) return notFound()
  if (segments.length === 0) return { kind: 'picker' }

  const [sectionId, ...rest] = segments
  const section = catalogue.sections.find((s) => s.id === sectionId)
  if (!section) return notFound()
  if (section.kind === 'behavioural' && section.room) {
    const room = roomView(section, rest)
    if (room) return room
  }
  if (rest.length === 0) return { kind: 'section', section }

  if (section.kind === 'behavioural') {
    const [topicId, ...afterTopic] = rest
    const topic = section.topics.find((t) => t.id === topicId)
    return topic ? topicView({ section, module: null, topic }, afterTopic) : notFound(section)
  }

  const [moduleId, topicId, ...afterTopic] = rest
  const module = section.modules.find((m) => m.id === moduleId)
  if (!module) return notFound(section)
  if (topicId === undefined) return { kind: 'module', section, module }
  if (topicId === QUESTION_BANK) {
    return afterTopic.length === 0 && hasQuestions(module)
      ? { kind: 'module-bank', section, module }
      : notFound(section)
  }
  const topic = module.topics.find((t) => t.id === topicId)
  return topic ? topicView({ section, module, topic }, afterTopic) : notFound(section)
}

/** The Practice Room's part a path names, or null when it names a Topic read in the Step player. */
function roomView(section: BehaviouralSection, rest: readonly string[]): View | null {
  const [first, second, ...more] = rest
  if (first === undefined) return { kind: 'room', section, at: '' }
  if (more.length) return notFound(section)
  if ((ROOM_PAGES as readonly string[]).includes(first)) {
    const takesId = first === 'methods' || first === 'stories'
    if (second !== undefined && !takesId) return notFound(section)
    return { kind: 'room', section, at: rest.join('/') }
  }
  const topic = section.topics.find((t) => t.id === first)
  if (!topic?.room) return null
  const index = stepIndex(second, topic.steps.length)
  return index === null ? notFound(section) : { kind: 'room', section, at: `${topic.id}/${index + 1}` }
}
