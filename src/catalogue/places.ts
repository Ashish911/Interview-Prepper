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
  section.modules.some((other) => other.usedIn?.some((id) => module.topics.some((topic) => topic.id === id)))

/** The Design Interviews that use a Module, and the Module they're in, if any do. */
export function interviewsUsing(section: TechnicalSection, module: Module): { module: Module; topics: Topic[] } | undefined {
  const uses = (topic: Topic) => module.usedIn?.includes(topic.id) ?? false
  const interviews = section.modules.find((m) => m.topics.some(uses))
  return interviews && { module: interviews, topics: interviews.topics.filter(uses) }
}
