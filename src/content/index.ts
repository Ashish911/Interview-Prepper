import type { Catalogue, Section } from '../catalogue/types'
import { behavioural, stories } from './behavioural'
import { choosingAndRunningApis } from './system-design/api-communication/choosingAndRunningApis'
import { graphql } from './system-design/api-communication/graphql'
import { grpc } from './system-design/api-communication/grpc'
import { restApis } from './system-design/api-communication/restApis'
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
import { capTheorem } from './system-design/cap-theorem/capTheorem'
import { cpAndApInRealSystems } from './system-design/cap-theorem/cpAndApInRealSystems'
import { designingWithCap } from './system-design/cap-theorem/designingWithCap'
import { pacelc } from './system-design/cap-theorem/pacelc'
import { cacheKeysAndHeaders } from './system-design/cdn/cacheKeysAndHeaders'
import { cdnInvalidation } from './system-design/cdn/cdnInvalidation'
import { cdnSecurityAndEdge } from './system-design/cdn/cdnSecurityAndEdge'
import { howACdnWorks } from './system-design/cdn/howACdnWorks'
import { cachingAndReplication } from './system-design/databases/cachingAndReplication'
import { consistencyAndChoosingAStore } from './system-design/databases/consistencyAndChoosingAStore'
import { databaseScalingLadder } from './system-design/databases/databaseScalingLadder'
import { indexesAndPools } from './system-design/databases/indexesAndPools'
import { partitioningAndSharding } from './system-design/databases/partitioningAndSharding'
import { transactionsAcrossServices } from './system-design/databases/transactionsAcrossServices'
import { eventDesignAndHardProblems } from './system-design/events-pub-sub/eventDesignAndHardProblems'
import { eventDrivenPatterns } from './system-design/events-pub-sub/eventDrivenPatterns'
import { eventsAndPubSub } from './system-design/events-pub-sub/eventsAndPubSub'
import { availabilityBasics } from './system-design/failover/availabilityBasics'
import { failoverPitfallsAndTesting } from './system-design/failover/failoverPitfallsAndTesting'
import { multiAzAndMultiRegion } from './system-design/failover/multiAzAndMultiRegion'
import { redundancyAndFailover } from './system-design/failover/redundancyAndFailover'
import { healthChecksAndDeploys } from './system-design/load-balancing/healthChecksAndDeploys'
import { layer4VsLayer7 } from './system-design/load-balancing/layer4VsLayer7'
import { loadBalancerBasics } from './system-design/load-balancing/loadBalancerBasics'
import { loadBalancingAlgorithms } from './system-design/load-balancing/loadBalancingAlgorithms'
import { deliveryAndOrdering } from './system-design/message-queues/deliveryAndOrdering'
import { failuresAndChoosingAQueue } from './system-design/message-queues/failuresAndChoosingAQueue'
import { howQueuesWork } from './system-design/message-queues/howQueuesWork'
import { distributedTracing } from './system-design/observability/distributedTracing'
import { metrics } from './system-design/observability/metrics'
import { observabilityAndLogs } from './system-design/observability/observabilityAndLogs'
import { slosAndAlerting } from './system-design/observability/slosAndAlerting'
import { designingARateLimiter } from './system-design/rate-limiting/designingARateLimiter'
import { rateLimitingAlgorithms } from './system-design/rate-limiting/rateLimitingAlgorithms'
import { whereAndHowToLimit } from './system-design/rate-limiting/whereAndHowToLimit'
import { fanOutAndReliability } from './system-design/real-time/fanOutAndReliability'
import { realTimeTechniques } from './system-design/real-time/realTimeTechniques'
import { scalingConnections } from './system-design/real-time/scalingConnections'
import { autoscalingAndCapacity } from './system-design/scaling/autoscalingAndCapacity'
import { cachingAndAsyncWork } from './system-design/scaling/cachingAndAsyncWork'
import { scalingFundamentals } from './system-design/scaling/scalingFundamentals'
import { scalingTheDatabase } from './system-design/scaling/scalingTheDatabase'
import { statelessServices } from './system-design/scaling/statelessServices'
import { howLambdaScales } from './system-design/serverless/howLambdaScales'
import { serverlessPatternsAndPitfalls } from './system-design/serverless/serverlessPatternsAndPitfalls'
import { serverlessVsContainers } from './system-design/serverless/serverlessVsContainers'
import { whatServerlessMeans } from './system-design/serverless/whatServerlessMeans'
import { circuitBreakers } from './system-design/timeouts-and-retries/circuitBreakers'
import { retriesAndIdempotency } from './system-design/timeouts-and-retries/retriesAndIdempotency'
import { timeouts } from './system-design/timeouts-and-retries/timeouts'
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
  // In study order: scale and spread the load, then the data tier, caching and
  // the edge, distributed-data trade-offs, how services talk, serverless, and
  // finally keeping it all up and visible. Each Module's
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
      id: 'databases',
      title: 'Databases',
      topics: [databaseScalingLadder, indexesAndPools, cachingAndReplication, partitioningAndSharding, consistencyAndChoosingAStore, transactionsAcrossServices],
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
      id: 'api-communication',
      title: 'API Communication',
      topics: [restApis, grpc, graphql, choosingAndRunningApis],
    },
    {
      id: 'message-queues',
      title: 'Message Queues',
      topics: [howQueuesWork, deliveryAndOrdering, failuresAndChoosingAQueue],
    },
    {
      id: 'events-pub-sub',
      title: 'Events and Pub/Sub',
      topics: [eventsAndPubSub, eventDrivenPatterns, eventDesignAndHardProblems],
    },
    {
      id: 'real-time',
      title: 'Real-Time Updates',
      topics: [realTimeTechniques, scalingConnections, fanOutAndReliability],
    },
    {
      id: 'serverless',
      title: 'Serverless',
      topics: [whatServerlessMeans, howLambdaScales, serverlessVsContainers, serverlessPatternsAndPitfalls],
    },
    {
      id: 'failover',
      title: 'Failover and Redundancy',
      topics: [availabilityBasics, redundancyAndFailover, multiAzAndMultiRegion, failoverPitfallsAndTesting],
    },
    {
      id: 'rate-limiting',
      title: 'Rate Limiting',
      topics: [rateLimitingAlgorithms, whereAndHowToLimit, designingARateLimiter],
    },
    {
      id: 'timeouts-and-retries',
      title: 'Timeouts and Retries',
      topics: [timeouts, retriesAndIdempotency, circuitBreakers],
    },
    {
      id: 'observability',
      title: 'Observability',
      topics: [observabilityAndLogs, metrics, distributedTracing, slosAndAlerting],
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
