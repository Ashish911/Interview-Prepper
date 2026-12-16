import type { Catalogue, Section } from './types'

/**
 * The part of the catalogue a learner can see: Modules and Sections with no
 * Topics are dropped, and Behavioural (Sections and Stories) is dropped unless
 * `showBehavioural` is set. The production bundle excludes Behavioural content
 * entirely (ADR-0002); this also keeps it off screen for any catalogue.
 */
export function visibleCatalogue(catalogue: Catalogue, showBehavioural: boolean): Catalogue {
  const sections = catalogue.sections.flatMap((section): Section[] => {
    if (section.kind === 'behavioural') {
      return showBehavioural && section.topics.length > 0 ? [section] : []
    }
    const modules = section.modules.filter((module) => module.topics.length > 0)
    return modules.length > 0 ? [{ ...section, modules }] : []
  })
  return { sections, stories: showBehavioural ? catalogue.stories : [] }
}
