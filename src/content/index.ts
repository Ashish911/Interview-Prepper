import type { Catalogue, Section } from '../catalogue/types'
import { behavioural, stories } from './behavioural'
import { capTheorem } from './system-design/cap-theorem/capTheorem'
import { cpAndApInRealSystems } from './system-design/cap-theorem/cpAndApInRealSystems'
import { designingWithCap } from './system-design/cap-theorem/designingWithCap'
import { pacelc } from './system-design/cap-theorem/pacelc'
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
import { cacheKeysAndHeaders } from './system-design/cdn/cacheKeysAndHeaders'
import { cdnInvalidation } from './system-design/cdn/cdnInvalidation'
import { cdnSecurityAndEdge } from './system-design/cdn/cdnSecurityAndEdge'
import { howACdnWorks } from './system-design/cdn/howACdnWorks'
import { healthChecksAndDeploys } from './system-design/load-balancing/healthChecksAndDeploys'
import { layer4VsLayer7 } from './system-design/load-balancing/layer4VsLayer7'
import { loadBalancerBasics } from './system-design/load-balancing/loadBalancerBasics'
import { loadBalancingAlgorithms } from './system-design/load-balancing/loadBalancingAlgorithms'
import { autoscalingAndCapacity } from './system-design/scaling/autoscalingAndCapacity'
import { cachingAndAsyncWork } from './system-design/scaling/cachingAndAsyncWork'
import { scalingFundamentals } from './system-design/scaling/scalingFundamentals'
import { scalingTheDatabase } from './system-design/scaling/scalingTheDatabase'
import { statelessServices } from './system-design/scaling/statelessServices'
import { howLambdaScales } from './system-design/serverless/howLambdaScales'
import { serverlessPatternsAndPitfalls } from './system-design/serverless/serverlessPatternsAndPitfalls'
import { serverlessVsContainers } from './system-design/serverless/serverlessVsContainers'
import { whatServerlessMeans } from './system-design/serverless/whatServerlessMeans'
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
  // In study order: scale, spread the load, cache, push to the edge, then the
  // trade-offs of distributed data, and finally serverless. Each Module's
  // Topics follow the order of its masterclass, the Module's Source Document.
  modules: [
    {
      id: 'scaling',
      title: 'Scaling',
      topics: [scalingFundamentals, statelessServices, scalingTheDatabase, cachingAndAsyncWork, autoscalingAndCapacity],
    },
    {
      id: 'load-balancing',
      title: 'Load Balancing',
      topics: [loadBalancerBasics, layer4VsLayer7, loadBalancingAlgorithms, healthChecksAndDeploys],
    },
    {
      id: 'caching',
      title: 'Caching',
      // Eviction Policies also has its own, more detailed Source Document.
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
    {
      id: 'cdn',
      title: 'CDN',
      topics: [howACdnWorks, cacheKeysAndHeaders, cdnInvalidation, cdnSecurityAndEdge],
    },
    {
      id: 'cap-theorem',
      title: 'CAP Theorem',
      topics: [capTheorem, cpAndApInRealSystems, pacelc, designingWithCap],
    },
    {
      id: 'serverless',
      title: 'Serverless',
      topics: [whatServerlessMeans, howLambdaScales, serverlessVsContainers, serverlessPatternsAndPitfalls],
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
