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
 * every Topic in the Module, in Topic order. Question ids are unique across
 * the catalogue (the integrity checks see to it), so none comes twice.
 */
export const moduleBankItems = (section: TechnicalSection, module: Module): BankItem[] =>
  module.topics.flatMap((topic) => topicBankItems({ section, module, topic }))

/** Every Question of a Module's Topics, in Topic order. */
export const moduleQuestions = (module: Module): Question[] => module.topics.flatMap((topic) => topic.questions)

export const hasQuestions = (module: Module) => moduleQuestions(module).length > 0
