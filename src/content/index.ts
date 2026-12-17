import type { Catalogue, Section } from '../catalogue/types'
import { behavioural, stories } from './behavioural'
import { cacheFailureModes } from './system-design/caching/cacheFailureModes'
import { cacheInvalidation } from './system-design/caching/cacheInvalidation'
import { cachingFundamentals } from './system-design/caching/cachingFundamentals'
import { cachingInSystemDesign } from './system-design/caching/cachingInSystemDesign'
import { cachingStrategies } from './system-design/caching/cachingStrategies'
import { evictionPolicies } from './system-design/caching/evictionPolicies'
import { httpCdnCaching } from './system-design/caching/httpCdnCaching'
import { redisFundamentals } from './system-design/caching/redisFundamentals'
import { redisScaling } from './system-design/caching/redisScaling'
import { springBootCaching } from './system-design/caching/springBootCaching'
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
  modules: [
    {
      id: 'caching',
      title: 'Caching',
      // In the order of the Caching Masterclass, the Module's main Source Document.
      topics: [
        cachingFundamentals,
        cachingStrategies,
        evictionPolicies,
        cacheInvalidation,
        cacheFailureModes,
        redisFundamentals,
        redisScaling,
        springBootCaching,
        httpCdnCaching,
        cachingInSystemDesign,
      ],
    },
  ],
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
