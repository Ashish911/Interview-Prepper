import type { Module, Section, Topic } from '../catalogue/types'
import type { View } from './resolveRoute'

/**
 * How a Topic relates to the open page: its Steps are the page, its Question
 * Bank is the page, or neither.
 */
export type TopicOnPage = 'steps' | 'bank' | null

/** What the layout and sidebar need to know about the page on screen. */
export interface OpenPage {
  /** The Section whose Modules and Topics the sidebar lists; null on the picker. */
  readonly section: Section | null
  /** The Module the open page sits in: its own page, a Topic of it, or its bank. */
  readonly module: Module | null
  /** The picker is the page "All Sections" leads to, so it doesn't link to itself. */
  readonly isPicker: boolean
  /** Whether the open page is this Module's own page, listing its Topics. */
  isModulePage(module: Module): boolean
  /** How a Topic relates to the open page. */
  topic(topic: Topic): TopicOnPage
  /** Whether the open page is this Module's pooled Question Bank. */
  isModuleBank(module: Module): boolean
  /** The Practice Room's address when the open page is part of it (see RoomProps), else null. */
  readonly room: string | null
}

/**
 * Reads the open page from the resolved View. Topics compare by id, which is
 * unique across the catalogue; Modules by id, which is unique in the Section
 * the sidebar lists.
 */
export function openPageOf(view: View): OpenPage {
  const openTopic = view.kind === 'step' || view.kind === 'topic-bank' ? view.place.topic : null
  const roomTopicId = view.kind === 'room' ? view.at.split('/')[0] : null
  const openModuleBank = view.kind === 'module-bank' ? view.module : null
  const openModulePage = view.kind === 'module' ? view.module : null
  return {
    section: sectionOf(view),
    module: moduleOf(view),
    isPicker: view.kind === 'picker',
    isModulePage: (module) => module.id === openModulePage?.id,
    topic: (topic) => {
      if (topic.id === roomTopicId) return 'steps'
      if (topic.id !== openTopic?.id) return null
      return view.kind === 'topic-bank' ? 'bank' : 'steps'
    },
    isModuleBank: (module) => module.id === openModuleBank?.id,
    room: view.kind === 'room' ? view.at : null,
  }
}

function sectionOf(view: View): Section | null {
  switch (view.kind) {
    case 'picker':
      return null
    case 'step':
    case 'topic-bank':
      return view.place.section
    default:
      return view.section
  }
}

function moduleOf(view: View): Module | null {
  switch (view.kind) {
    case 'module':
    case 'module-bank':
      return view.module
    case 'step':
    case 'topic-bank':
      return view.place.module
    default:
      return null
  }
}
