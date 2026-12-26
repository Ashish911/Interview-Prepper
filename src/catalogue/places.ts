import { moduleBankPath, modulePath, sectionPath, stepPath, topicBankPath } from '../routing/paths'
import { hasQuestions } from './questionBanks'
import type { Module, Section, TechnicalSection, TechnicalTopic, Topic, TopicPlace } from './types'

/** Where each Topic in a Module lives. */
export const modulePlaces = (section: TechnicalSection, module: Module): TopicPlace[] =>
  module.topics.map((topic) => ({ section, module, topic }))

/**
 * Where each of a Section's Topics lives, in reading order: a technical
 * Section's Topics Module by Module, a Behavioural Section's directly, with
 * no Module.
 */
export function sectionPlaces(section: Section): TopicPlace[] {
  return section.kind === 'technical'
    ? section.modules.flatMap((module) => modulePlaces(section, module))
    : section.topics.map((topic) => ({ section, module: null, topic }))
}

/** The next Topic in the place's Module, in study order, if there is one. */
export function nextTopic({ module, topic }: TopicPlace): TechnicalTopic | undefined {
  if (!module || topic.kind !== 'technical') return undefined
  return module.topics[module.topics.indexOf(topic) + 1]
}

/**
 * Whether the Topic leads to its own Question Bank: its Module asks for Topic
 * banks (docs/Design, Modules 02 to 24) and the Topic has Questions.
 */
export const hasTopicBank = ({ module, topic }: TopicPlace) =>
  Boolean(module?.topicBanks) && topic.kind === 'technical' && topic.questions.length > 0

/**
 * Whether the Module holds the worked interviews the others are used in (the
 * Design Interviews), which the design counts in interviews, not Topics.
 */
export const isInterviews = (section: TechnicalSection, module: Module) =>
  section.modules.some((other) => interviewsUsing(section, other)?.module === module)

/** The Design Interviews that use a Module, and the Module they're in, if any do. */
export function interviewsUsing(section: TechnicalSection, module: Module): { module: Module; topics: Topic[] } | undefined {
  const uses = (topic: Topic) => module.usedIn?.includes(topic.id) ?? false
  const interviews = section.modules.find((m) => m.topics.some(uses))
  return interviews && { module: interviews, topics: interviews.topics.filter(uses) }
}

/** A way on from a finished Topic or Question Bank: where it goes, and what the button says. */
export interface Onward {
  readonly to: string
  readonly label: string
  /** The small line over the label, e.g. "Next topic". */
  readonly kicker?: string
}

/**
 * Where a Topic's last Step leads (docs/Design): its own Question Bank in a
 * Module with Topic banks, otherwise the Module's next Topic, then the
 * Module's Question Bank; a Behavioural Topic leads back to its Section.
 */
export function afterTopic(place: TopicPlace): Onward | undefined {
  const { section, module, topic } = place
  if (!module) return topic.kind === 'behavioural' ? { to: sectionPath(section), kicker: 'Finished', label: `Back to ${section.title}` } : undefined
  if (hasTopicBank(place)) return { to: topicBankPath(place), kicker: 'Finished', label: 'Start the Question Bank' }
  const next = nextTopic(place)
  if (next) return { to: stepPath({ section, module, topic: next }, 1), kicker: 'Next topic', label: next.title }
  return hasQuestions(module) ? { to: moduleBankPath(section, module), kicker: 'Finished', label: 'Start the Question Bank' } : undefined
}

/** In a Module with Topic banks, a Topic's bank leads on to the next Topic, or back to the Module. */
export function afterTopicBank(place: TopicPlace): Onward | undefined {
  const { section, module } = place
  if (!module || !hasTopicBank(place)) return undefined
  const next = nextTopic(place)
  return next ? { to: stepPath({ section, module, topic: next }, 1), label: `Next: ${next.title}` } : { to: modulePath(section, module), label: `Back to ${module.title}` }
}
