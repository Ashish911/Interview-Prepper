import type { Module } from '../../../catalogue/types'
import { reactBuildChallenges } from './reactBuildChallenges'
import { reactComponents } from './reactComponents'
import { reactEffects } from './reactEffects'
import { reactEventsAndForms } from './reactEventsAndForms'
import { reactHooks } from './reactHooks'
import { reactPerformance } from './reactPerformance'
import { reactRenderingStrategies } from './reactRenderingStrategies'
import { reactRoutingAndPatterns } from './reactRoutingAndPatterns'
import { reactStateAndRendering } from './reactStateAndRendering'
import { reactStateArchitecture } from './reactStateArchitecture'
import { reactTesting } from './reactTesting'

export const reactModule: Module = {
  id: 'react',
  title: 'React',
  summary: 'Rendering and state, hooks and effects, data fetching, performance, Server Components and testing.',
  topics: [
    reactComponents,
    reactStateAndRendering,
    reactEventsAndForms,
    reactHooks,
    reactEffects,
    reactStateArchitecture,
    reactPerformance,
    reactRenderingStrategies,
    reactTesting,
    reactRoutingAndPatterns,
    reactBuildChallenges,
  ],
}
