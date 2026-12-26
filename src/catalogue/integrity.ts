import { QUESTION_BANK, ROOM_PAGES } from '../routing/paths'
import { sectionPlaces } from './places'
import type { Catalogue, Topic } from './types'

const MIN_QUESTIONS = 5
const MAX_QUESTIONS = 10

/** Every id that appears more than once. */
function repeated(ids: readonly string[]): string[] {
  const seen = new Set<string>()
  const twice = new Set<string>()
  for (const id of ids) (seen.has(id) ? twice : seen).add(id)
  return [...twice]
}

function checkTopic(topic: Topic, storyIds: ReadonlySet<string>): string[] {
  const problems: string[] = []
  const stepIds = topic.steps.map((step) => step.id)

  if (topic.steps.length === 0) problems.push(`Topic "${topic.id}" has no Steps`)
  for (const id of repeated(stepIds)) {
    problems.push(`Step id "${id}" is used more than once in Topic "${topic.id}"`)
  }
  if (topic.id === QUESTION_BANK) {
    problems.push(`Topic id "${topic.id}" is reserved for Question Bank routes`)
  }
  for (const step of topic.steps) {
    const { illustration } = step
    if (illustration?.kind === 'visual' && illustration.visual.stepIds?.includes(step.id) === false) {
      problems.push(`Step "${step.id}" in Topic "${topic.id}" shows a visual that has no frame for it`)
    }
  }

  if (topic.kind === 'behavioural') {
    if ((ROOM_PAGES as readonly string[]).includes(topic.id)) {
      problems.push(`Topic id "${topic.id}" is reserved for the Practice Room's own pages`)
    }
    if (topic.room && topic.steps.length !== 4) {
      problems.push(`Behavioural Topic "${topic.id}" is taught in the Practice Room, which has four Steps; it has ${topic.steps.length}`)
    }
    if ('questions' in topic) {
      problems.push(`Behavioural Topic "${topic.id}" has Questions; Behavioural Topics have none`)
    }
    for (const storyId of topic.storyIds) {
      if (!storyIds.has(storyId)) {
        problems.push(
          `Behavioural Topic "${topic.id}" points to Story "${storyId}", which does not exist`,
        )
      }
    }
    return problems
  }

  const count = topic.questions.length
  if (count < MIN_QUESTIONS || count > MAX_QUESTIONS) {
    problems.push(
      `Topic "${topic.id}" has ${count} Questions; a technical Topic needs ${MIN_QUESTIONS}–${MAX_QUESTIONS}`,
    )
  }
  for (const question of topic.questions) {
    if (!stepIds.includes(question.stepId)) {
      problems.push(
        `Question "${question.id}" links to Step "${question.stepId}", which is not in Topic "${topic.id}"`,
      )
    }
    if (question.options.filter((option) => option === question.answer).length !== 1) {
      problems.push(`Question "${question.id}" must have exactly one correct option among its options`)
    }
  }
  return problems
}

/**
 * Content mistakes the type system can't catch. Returns one message per
 * problem; an empty list means the catalogue is sound.
 */
export function checkCatalogue(catalogue: Catalogue): string[] {
  const problems: string[] = []
  const storyIds = new Set(catalogue.stories.map((story) => story.id))
  const topics = catalogue.sections.flatMap(sectionPlaces).map((place) => place.topic)

  for (const id of repeated(catalogue.sections.map((s) => s.id))) {
    problems.push(`Section id "${id}" is used more than once`)
  }
  for (const id of repeated(catalogue.stories.map((s) => s.id))) {
    problems.push(`Story id "${id}" is used more than once`)
  }

  for (const section of catalogue.sections) {
    if (section.kind === 'behavioural') continue
    for (const id of repeated(section.modules.map((m) => m.id))) {
      problems.push(`Module id "${id}" is used more than once in Section "${section.id}"`)
    }
    for (const module of section.modules) {
      if (module.id === QUESTION_BANK) {
        problems.push(`Module id "${module.id}" is reserved for Question Bank routes`)
      }
    }
  }

  // Progress is stored per Topic id and per Question id, so both are global.
  for (const id of repeated(topics.map((t) => t.id))) {
    problems.push(`Topic id "${id}" is used more than once`)
  }
  const questionIds = topics.flatMap((t) => (t.kind === 'technical' ? t.questions.map((q) => q.id) : []))
  for (const id of repeated(questionIds)) {
    problems.push(`Question id "${id}" is used more than once`)
  }

  for (const topic of topics) problems.push(...checkTopic(topic, storyIds))
  return problems
}
