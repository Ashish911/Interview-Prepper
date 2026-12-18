import type { Module, Section, TopicPlace } from '../catalogue/types'

/** The path segment for a Question Bank, under a Topic or a Module. */
export const QUESTION_BANK = 'question-bank'

export const pickerPath = () => '/'

export const sectionPath = (section: Section) => `/${section.id}`

export const modulePath = (section: Section, module: Module) => `/${section.id}/${module.id}`

const topicBase = ({ section, module, topic }: TopicPlace) =>
  module ? `/${section.id}/${module.id}/${topic.id}` : `/${section.id}/${topic.id}`

/** `stepNumber` is 1-based, as in the URL. */
export const stepPath = (place: TopicPlace, stepNumber: number) =>
  `${topicBase(place)}/${stepNumber}`

export const topicBankPath = (place: TopicPlace) => `${topicBase(place)}/${QUESTION_BANK}`

export const moduleBankPath = (section: Section, module: Module) =>
  `/${section.id}/${module.id}/${QUESTION_BANK}`

export const href = (path: string) => `#${path}`
