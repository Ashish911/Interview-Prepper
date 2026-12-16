import type { Catalogue, Section } from '../catalogue/types'
import { behavioural, stories } from './behavioural'
import { evictionPolicies } from './system-design/caching/evictionPolicies'
import { eventLoop } from './tech-stack/javascript/eventLoop'

const techStack: Section = {
  kind: 'technical',
  id: 'tech-stack',
  title: 'Tech Stack',
  description: 'The technologies on my CV, one Module each.',
  modules: [{ id: 'javascript', title: 'JavaScript', topics: [eventLoop] }],
}

const systemDesign: Section = {
  kind: 'technical',
  id: 'system-design',
  title: 'System Design',
  description: 'The concerns behind systems that scale, one Module each.',
  modules: [{ id: 'caching', title: 'Caching', topics: [evictionPolicies] }],
}

/**
 * The real content catalogue. `__BEHAVIOURAL__` is replaced at build time, so
 * in a production build the Behavioural branch is dead code and its content
 * module is tree-shaken out of the bundle entirely (ADR-0002).
 */
export const catalogue: Catalogue = {
  sections: __BEHAVIOURAL__ ? [techStack, systemDesign, behavioural] : [techStack, systemDesign],
  stories: __BEHAVIOURAL__ ? stories : [],
}
