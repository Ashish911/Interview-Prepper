import type { Module, Question, TechnicalSection, TechnicalTopic, TopicPlace } from './types'

/** One Question, with the Topic it belongs to (Module banks pool several Topics). */
export interface BankItem {
  readonly question: Question
  readonly place: TopicPlace
}

export function topicBankItems(place: TopicPlace & { topic: TechnicalTopic }): BankItem[] {
  return place.topic.questions.map((question) => ({ question, place }))
}

/**
 * A Module Question Bank is derived, never authored: it pools the Questions of
 * every Topic in the Module, in Topic order, with no Question twice.
 */
export function moduleBankItems(section: TechnicalSection, module: Module): BankItem[] {
  const seen = new Set<string>()
  return module.topics
    .flatMap((topic) => topicBankItems({ section, module, topic }))
    .filter(({ question }) => !seen.has(question.id) && seen.add(question.id))
}

export const hasQuestions = (module: Module) => module.topics.some((t) => t.questions.length > 0)
