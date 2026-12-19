import type { Module, Section, TechnicalSection, TopicPlace } from './types'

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
