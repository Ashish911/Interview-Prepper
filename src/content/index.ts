import type { Catalogue, Section } from '../catalogue/types'
import { behavioural, stories } from './behavioural'
import { choosingAndRunningApis } from './system-design/api-communication/choosingAndRunningApis'
import { graphql } from './system-design/api-communication/graphql'
import { grpc } from './system-design/api-communication/grpc'
import { restApis } from './system-design/api-communication/restApis'
import { oauthAndOidc } from './system-design/authentication/oauthAndOidc'
import { passwordsAndMfa } from './system-design/authentication/passwordsAndMfa'
import { serviceToServiceAuth } from './system-design/authentication/serviceToServiceAuth'
import { sessionsAndTokens } from './system-design/authentication/sessionsAndTokens'
import { authorizationModels } from './system-design/authorization/authorizationModels'
import { enforcementArchitecture } from './system-design/authorization/enforcementArchitecture'
import { multiTenancyAndBugs } from './system-design/authorization/multiTenancyAndBugs'
import { batchProcessing } from './system-design/batch-and-stream/batchProcessing'
import { pipelineArchitectures } from './system-design/batch-and-stream/pipelineArchitectures'
import { streamProcessing } from './system-design/batch-and-stream/streamProcessing'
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
import { deploymentStrategies } from './system-design/ci-cd/deploymentStrategies'
import { flagsAndMigrations } from './system-design/ci-cd/flagsAndMigrations'
import { iacAndGitops } from './system-design/ci-cd/iacAndGitops'
import { pipelineAndCi } from './system-design/ci-cd/pipelineAndCi'
import { cachingAndReplication } from './system-design/databases/cachingAndReplication'
import { consistencyAndChoosingAStore } from './system-design/databases/consistencyAndChoosingAStore'
import { databaseScalingLadder } from './system-design/databases/databaseScalingLadder'
import { indexesAndPools } from './system-design/databases/indexesAndPools'
import { partitioningAndSharding } from './system-design/databases/partitioningAndSharding'
import { transactionsAcrossServices } from './system-design/databases/transactionsAcrossServices'
import { chatMessaging } from './system-design/design-interviews/chatMessaging'
import { collaborativeDocs } from './system-design/design-interviews/collaborativeDocs'
import { designReview } from './system-design/design-interviews/designReview'
import { famousOutages } from './system-design/design-interviews/famousOutages'
import { fileSync } from './system-design/design-interviews/fileSync'
import { gameLeaderboard } from './system-design/design-interviews/gameLeaderboard'
import { holidayCheckout } from './system-design/design-interviews/holidayCheckout'
import { hotelBooking } from './system-design/design-interviews/hotelBooking'
import { jobScheduler } from './system-design/design-interviews/jobScheduler'
import { liveStreamChat } from './system-design/design-interviews/liveStreamChat'
import { metricsPipeline } from './system-design/design-interviews/metricsPipeline'
import { multiRegion } from './system-design/design-interviews/multiRegion'
import { newYearsCountdown } from './system-design/design-interviews/newYearsCountdown'
import { notifications } from './system-design/design-interviews/notifications'
import { orderMatching } from './system-design/design-interviews/orderMatching'
import { packageTracking } from './system-design/design-interviews/packageTracking'
import { pastebin } from './system-design/design-interviews/pastebin'
import { payments } from './system-design/design-interviews/payments'
import { rateLimiter } from './system-design/design-interviews/rateLimiter'
import { rideSharing } from './system-design/design-interviews/rideSharing'
import { searchAutocomplete } from './system-design/design-interviews/searchAutocomplete'
import { servingAnAiApp } from './system-design/design-interviews/servingAnAiApp'
import { sharding } from './system-design/design-interviews/sharding'
import { socialNewsFeed } from './system-design/design-interviews/socialNewsFeed'
import { ticketFlashSale } from './system-design/design-interviews/ticketFlashSale'
import { uniqueIds } from './system-design/design-interviews/uniqueIds'
import { urlShortener } from './system-design/design-interviews/urlShortener'
import { urlShortenerLaunchDay } from './system-design/design-interviews/urlShortenerLaunchDay'
import { videoStreaming } from './system-design/design-interviews/videoStreaming'
import { webCrawler } from './system-design/design-interviews/webCrawler'
import { encryptionAtRest } from './system-design/encryption-and-secrets/encryptionAtRest'
import { encryptionInTransit } from './system-design/encryption-and-secrets/encryptionInTransit'
import { secretsManagement } from './system-design/encryption-and-secrets/secretsManagement'
import { signingAndRotation } from './system-design/encryption-and-secrets/signingAndRotation'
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
import { architectureSpectrum } from './system-design/monolith-vs-microservices/architectureSpectrum'
import { microservicesTradeOffs } from './system-design/monolith-vs-microservices/microservicesTradeOffs'
import { serviceBoundaries } from './system-design/monolith-vs-microservices/serviceBoundaries'
import { stranglerFig } from './system-design/monolith-vs-microservices/stranglerFig'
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
import { balancingAndMesh } from './system-design/service-discovery/balancingAndMesh'
import { discoveryFailureModes } from './system-design/service-discovery/discoveryFailureModes'
import { howDiscoveryWorks } from './system-design/service-discovery/howDiscoveryWorks'
import { registriesAndHealthChecks } from './system-design/service-discovery/registriesAndHealthChecks'
import { contractAndE2eTests } from './system-design/testing/contractAndE2eTests'
import { loadChaosAndProduction } from './system-design/testing/loadChaosAndProduction'
import { testStrategy } from './system-design/testing/testStrategy'
import { unitAndIntegrationTests } from './system-design/testing/unitAndIntegrationTests'
import { circuitBreakers } from './system-design/timeouts-and-retries/circuitBreakers'
import { retriesAndIdempotency } from './system-design/timeouts-and-retries/retriesAndIdempotency'
import { timeouts } from './system-design/timeouts-and-retries/timeouts'
import { eventLoop } from './tech-stack/javascript/eventLoop'
import { awsAccountSetup } from './tech-stack/aws/awsAccountSetup'
import { awsBudgetArchitectures } from './tech-stack/aws/awsBudgetArchitectures'
import { awsCostTraps } from './tech-stack/aws/awsCostTraps'
import { awsIacAndCicd } from './tech-stack/aws/awsIacAndCicd'
import { awsServicesAndCosts } from './tech-stack/aws/awsServicesAndCosts'
import { gcpArchitectures } from './tech-stack/gcp/gcpArchitectures'
import { gcpCostTraps } from './tech-stack/gcp/gcpCostTraps'
import { gcpDeploying } from './tech-stack/gcp/gcpDeploying'
import { gcpServicesAndCosts } from './tech-stack/gcp/gcpServicesAndCosts'
import { gcpSetup } from './tech-stack/gcp/gcpSetup'
import { dockerCompose } from './tech-stack/docker/dockerCompose'
import { dockerfiles } from './tech-stack/docker/dockerfiles'
import { dockerImages } from './tech-stack/docker/dockerImages'
import { dockerNetworking } from './tech-stack/docker/dockerNetworking'
import { dockerRegistriesAndCi } from './tech-stack/docker/dockerRegistriesAndCi'
import { dockerRunning } from './tech-stack/docker/dockerRunning'
import { dockerSecurity } from './tech-stack/docker/dockerSecurity'
import { dockerStorage } from './tech-stack/docker/dockerStorage'
import { javaCollections } from './tech-stack/java/javaCollections'
import { javaEqualityAndPatterns } from './tech-stack/java/javaEqualityAndPatterns'
import { javaExceptions } from './tech-stack/java/javaExceptions'
import { javaExecutorsAndVirtualThreads } from './tech-stack/java/javaExecutorsAndVirtualThreads'
import { javaFunctional } from './tech-stack/java/javaFunctional'
import { javaGcAndDiagnosis } from './tech-stack/java/javaGcAndDiagnosis'
import { javaGenerics } from './tech-stack/java/javaGenerics'
import { javaHowJavaRuns } from './tech-stack/java/javaHowJavaRuns'
import { javaJvmMemory } from './tech-stack/java/javaJvmMemory'
import { javaModernPlatform } from './tech-stack/java/javaModernPlatform'
import { javaObjects } from './tech-stack/java/javaObjects'
import { javaStringsAndWrappers } from './tech-stack/java/javaStringsAndWrappers'
import { javaThreadsAndLocks } from './tech-stack/java/javaThreadsAndLocks'
import { jsErrorsMemoryPerformance } from './tech-stack/javascript/jsErrorsMemoryPerformance'
import { jsFunctionsArraysObjects } from './tech-stack/javascript/jsFunctionsArraysObjects'
import { jsCodingChallenges } from './tech-stack/javascript/jsCodingChallenges'
import { jsModernJavascript } from './tech-stack/javascript/jsModernJavascript'
import { jsModulesAndTooling } from './tech-stack/javascript/jsModulesAndTooling'
import { jsPromisesAndAsync } from './tech-stack/javascript/jsPromisesAndAsync'
import { jsScopeAndClosures } from './tech-stack/javascript/jsScopeAndClosures'
import { jsBrowser } from './tech-stack/javascript/jsBrowser'
import { jsThisAndPrototypes } from './tech-stack/javascript/jsThisAndPrototypes'
import { jsTypescriptBridge } from './tech-stack/javascript/jsTypescriptBridge'
import { jsValuesAndTypes } from './tech-stack/javascript/jsValuesAndTypes'
import { k8sArchitecture } from './tech-stack/kubernetes/k8sArchitecture'
import { k8sConfiguration } from './tech-stack/kubernetes/k8sConfiguration'
import { k8sDeployments } from './tech-stack/kubernetes/k8sDeployments'
import { k8sHealthAndResources } from './tech-stack/kubernetes/k8sHealthAndResources'
import { k8sNetworking } from './tech-stack/kubernetes/k8sNetworking'
import { k8sOperating } from './tech-stack/kubernetes/k8sOperating'
import { k8sScaling } from './tech-stack/kubernetes/k8sScaling'
import { k8sSecurity } from './tech-stack/kubernetes/k8sSecurity'
import { k8sStatefulWorkloads } from './tech-stack/kubernetes/k8sStatefulWorkloads'
import { nodeArchitecture } from './tech-stack/nodejs/nodeArchitecture'
import { nodeAuthRealtimeMessaging } from './tech-stack/nodejs/nodeAuthRealtimeMessaging'
import { nodeCodingChallenges } from './tech-stack/nodejs/nodeCodingChallenges'
import { nodeCoreModules } from './tech-stack/nodejs/nodeCoreModules'
import { nodeDataAndSecurity } from './tech-stack/nodejs/nodeDataAndSecurity'
import { nodeErrorsAndShutdown } from './tech-stack/nodejs/nodeErrorsAndShutdown'
import { nodeHttpApis } from './tech-stack/nodejs/nodeHttpApis'
import { nodeProduction } from './tech-stack/nodejs/nodeProduction'
import { nodeScaling } from './tech-stack/nodejs/nodeScaling'
import { nodeStreams } from './tech-stack/nodejs/nodeStreams'
import { nodeTesting } from './tech-stack/nodejs/nodeTesting'
import { springAsyncAndPerformance } from './tech-stack/spring-boot/springAsyncAndPerformance'
import { springBootAdds } from './tech-stack/spring-boot/springBootAdds'
import { springContainer } from './tech-stack/spring-boot/springContainer'
import { springJpa } from './tech-stack/spring-boot/springJpa'
import { springMessagingAndSagas } from './tech-stack/spring-boot/springMessagingAndSagas'
import { springMicroservices } from './tech-stack/spring-boot/springMicroservices'
import { springObservability } from './tech-stack/spring-boot/springObservability'
import { springProxiesAndAop } from './tech-stack/spring-boot/springProxiesAndAop'
import { springSecurity } from './tech-stack/spring-boot/springSecurity'
import { springShipping } from './tech-stack/spring-boot/springShipping'
import { springTesting } from './tech-stack/spring-boot/springTesting'
import { springTransactions } from './tech-stack/spring-boot/springTransactions'
import { springWebLayer } from './tech-stack/spring-boot/springWebLayer'
import { reactBuildChallenges } from './tech-stack/react/reactBuildChallenges'
import { reactComponents } from './tech-stack/react/reactComponents'
import { reactEffects } from './tech-stack/react/reactEffects'
import { reactEventsAndForms } from './tech-stack/react/reactEventsAndForms'
import { reactHooks } from './tech-stack/react/reactHooks'
import { reactPerformance } from './tech-stack/react/reactPerformance'
import { reactRenderingStrategies } from './tech-stack/react/reactRenderingStrategies'
import { reactRoutingAndPatterns } from './tech-stack/react/reactRoutingAndPatterns'
import { reactStateAndRendering } from './tech-stack/react/reactStateAndRendering'
import { reactStateArchitecture } from './tech-stack/react/reactStateArchitecture'
import { reactTesting } from './tech-stack/react/reactTesting'

const techStack: Section = {
  kind: 'technical',
  id: 'tech-stack',
  title: 'Tech Stack',
  description: 'The technologies on my CV, one Module each.',
  // In learning order: the language, then the runtime and front end built on
  // it, Java and Spring Boot, then packaging, orchestration and the clouds.
  // Each Module's Topics follow its masterclass, the Module's Source Document.
  modules: [
    {
      id: 'javascript',
      title: 'JavaScript',
      summary: 'Types, closures, this and prototypes, the event loop and async, modules, TypeScript and the browser.',
      // Each Topic follows a part of the JavaScript masterclass, the Module's
      // Source Document; Part 5 has two, the event loop and then promises.
      topics: [
        jsValuesAndTypes,
        jsScopeAndClosures,
        jsThisAndPrototypes,
        jsFunctionsArraysObjects,
        eventLoop,
        jsPromisesAndAsync,
        jsModulesAndTooling,
        jsModernJavascript,
        jsErrorsMemoryPerformance,
        jsTypescriptBridge,
        jsBrowser,
        jsCodingChallenges,
      ],
    },
    {
      id: 'nodejs',
      title: 'Node.js',
      summary: 'libuv and the event loop, streams, HTTP APIs, security, scaling, testing and production.',
      topics: [
        nodeArchitecture,
        nodeCoreModules,
        nodeStreams,
        nodeHttpApis,
        nodeDataAndSecurity,
        nodeErrorsAndShutdown,
        nodeScaling,
        nodeTesting,
        nodeProduction,
        nodeAuthRealtimeMessaging,
        nodeCodingChallenges,
      ],
    },
    {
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
    },
    {
      id: 'java',
      title: 'Java',
      summary: 'How the JVM runs code, objects, collections, generics, exceptions, streams, concurrency and GC.',
      // The masterclass's long parts are split at section boundaries, as its
      // header records.
      topics: [
        javaHowJavaRuns,
        javaObjects,
        javaEqualityAndPatterns,
        javaStringsAndWrappers,
        javaCollections,
        javaGenerics,
        javaExceptions,
        javaFunctional,
        javaThreadsAndLocks,
        javaExecutorsAndVirtualThreads,
        javaJvmMemory,
        javaGcAndDiagnosis,
        javaModernPlatform,
      ],
    },
    {
      id: 'spring-boot',
      title: 'Spring Boot',
      summary: 'The container and proxies, web and persistence, security, testing, production and microservices.',
      // The masterclass's long parts are split at section boundaries, as its
      // header records.
      topics: [
        springContainer,
        springProxiesAndAop,
        springBootAdds,
        springWebLayer,
        springJpa,
        springTransactions,
        springSecurity,
        springTesting,
        springObservability,
        springAsyncAndPerformance,
        springMicroservices,
        springMessagingAndSagas,
        springShipping,
      ],
    },
    {
      id: 'docker',
      title: 'Docker',
      summary: 'Images and layers, Dockerfiles, running, storage and networking, Compose, security and CI.',
      topics: [
        dockerImages,
        dockerfiles,
        dockerRunning,
        dockerStorage,
        dockerNetworking,
        dockerCompose,
        dockerSecurity,
        dockerRegistriesAndCi,
      ],
    },
    {
      id: 'kubernetes',
      title: 'Kubernetes',
      summary: 'The control plane, Deployments, Services and Gateways, config, probes, scaling, security and debugging.',
      topics: [
        k8sArchitecture,
        k8sDeployments,
        k8sNetworking,
        k8sConfiguration,
        k8sHealthAndResources,
        k8sScaling,
        k8sStatefulWorkloads,
        k8sSecurity,
        k8sOperating,
      ],
    },
    {
      id: 'aws',
      title: 'AWS',
      summary: 'AWS on a small budget: safe setup, what services cost, three architectures, cost traps and IaC.',
      topics: [
        awsAccountSetup,
        awsServicesAndCosts,
        awsBudgetArchitectures,
        awsCostTraps,
        awsIacAndCicd,
      ],
    },
    {
      id: 'gcp',
      title: 'GCP',
      summary: 'Google Cloud on a small budget: Cloud Run at the centre, costs, architectures, traps and deploying.',
      topics: [
        gcpSetup,
        gcpServicesAndCosts,
        gcpArchitectures,
        gcpCostTraps,
        gcpDeploying,
      ],
    },
  ],
}

const systemDesign: Section = {
  kind: 'technical',
  id: 'system-design',
  title: 'System Design',
  description: 'The concerns behind systems that scale, one Module each.',
  // In study order: scale and spread the load, then the data tier, caching and
  // the edge, distributed-data trade-offs, how to split services and find
  // them, how they talk, batch and stream data, serverless, keeping it all up
  // and visible, securing it, testing and shipping it, and finally the worked
  // Design Interviews that draw on all of them. Each concern Module's Topics
  // follow the order of its masterclass, the Module's Source Document.
  modules: [
    {
      id: 'scaling',
      title: 'Scaling',
      summary: 'Growing past one server: stateless tiers, the database, caches, async work and autoscaling.',
      topics: [scalingFundamentals, statelessServices, scalingTheDatabase, cachingAndAsyncWork, autoscalingAndCapacity],
    },
    {
      id: 'load-balancing',
      title: 'Load Balancing',
      summary: 'Spreading traffic across instances: algorithms, layer 4 vs 7, health checks and deploys.',
      topics: [loadBalancerBasics, layer4VsLayer7, loadBalancingAlgorithms, healthChecksAndDeploys],
    },
    {
      id: 'databases',
      title: 'Databases',
      summary: 'Indexes, replicas, sharding, consistency and transactions across services.',
      topics: [databaseScalingLadder, indexesAndPools, cachingAndReplication, partitioningAndSharding, consistencyAndChoosingAStore, transactionsAcrossServices],
    },
    {
      id: 'caching',
      title: 'Caching',
      summary: 'From cache fundamentals to Redis, Spring Boot and caching in system design.',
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
      summary: 'Serving from the edge: how a CDN works, cache keys, invalidation and edge security.',
      topics: [howACdnWorks, cacheKeysAndHeaders, cdnInvalidation, cdnSecurityAndEdge],
    },
    {
      id: 'cap-theorem',
      title: 'CAP Theorem',
      summary: 'What partitions force you to choose, PACELC, and how real systems pick a side.',
      topics: [capTheorem, cpAndApInRealSystems, pacelc, designingWithCap],
    },
    {
      id: 'monolith-vs-microservices',
      title: 'Monolith vs Microservices',
      summary: 'Where to draw service boundaries, what microservices cost, and how to migrate.',
      topics: [architectureSpectrum, microservicesTradeOffs, serviceBoundaries, stranglerFig],
    },
    {
      id: 'service-discovery',
      title: 'Service Discovery',
      summary: 'How services find each other: registries, health checks, balancing and meshes.',
      topics: [howDiscoveryWorks, registriesAndHealthChecks, balancingAndMesh, discoveryFailureModes],
    },
    {
      id: 'api-communication',
      title: 'API Communication',
      summary: 'REST, GraphQL and gRPC, and how to choose and run an API.',
      topics: [restApis, grpc, graphql, choosingAndRunningApis],
    },
    {
      id: 'message-queues',
      title: 'Message Queues',
      summary: 'How queues decouple work, delivery guarantees, ordering and failure handling.',
      topics: [howQueuesWork, deliveryAndOrdering, failuresAndChoosingAQueue],
    },
    {
      id: 'events-pub-sub',
      title: 'Events and Pub/Sub',
      summary: 'Events and pub/sub, event-driven patterns, and the hard problems they bring.',
      topics: [eventsAndPubSub, eventDrivenPatterns, eventDesignAndHardProblems],
    },
    {
      id: 'batch-and-stream',
      title: 'Batch and Stream Processing',
      summary: 'Processing data in batches or as streams, and the pipelines that combine them.',
      topics: [batchProcessing, streamProcessing, pipelineArchitectures],
    },
    {
      id: 'real-time',
      title: 'Real-Time Updates',
      summary: 'Pushing updates to clients: polling, SSE, WebSockets, and scaling connections.',
      topics: [realTimeTechniques, scalingConnections, fanOutAndReliability],
    },
    {
      id: 'serverless',
      title: 'Serverless',
      summary: 'What serverless means, how Lambda scales, and when containers win instead.',
      topics: [whatServerlessMeans, howLambdaScales, serverlessVsContainers, serverlessPatternsAndPitfalls],
    },
    {
      id: 'failover',
      title: 'Failover and Redundancy',
      summary: 'Staying up when parts fail: availability maths, redundancy, multi-AZ and multi-region.',
      topics: [availabilityBasics, redundancyAndFailover, multiAzAndMultiRegion, failoverPitfallsAndTesting],
    },
    {
      id: 'rate-limiting',
      title: 'Rate Limiting',
      summary: 'Protecting a service from too much traffic: algorithms, placement and design.',
      topics: [rateLimitingAlgorithms, whereAndHowToLimit, designingARateLimiter],
    },
    {
      id: 'timeouts-and-retries',
      title: 'Timeouts and Retries',
      summary: 'Timeouts, retries with backoff, idempotency and circuit breakers.',
      topics: [timeouts, retriesAndIdempotency, circuitBreakers],
    },
    {
      id: 'observability',
      title: 'Observability',
      summary: 'Logs, metrics and traces, then SLOs and alerts that page for the right things.',
      topics: [observabilityAndLogs, metrics, distributedTracing, slosAndAlerting],
    },
    {
      id: 'authentication',
      title: 'Authentication',
      summary: 'Proving who someone is: passwords, MFA, sessions, tokens, OAuth and services.',
      topics: [passwordsAndMfa, sessionsAndTokens, oauthAndOidc, serviceToServiceAuth],
    },
    {
      id: 'authorization',
      title: 'Authorization',
      summary: 'Deciding what they may do: models, enforcement points and multi-tenancy bugs.',
      topics: [authorizationModels, enforcementArchitecture, multiTenancyAndBugs],
    },
    {
      id: 'encryption-and-secrets',
      title: 'Encryption and Secrets',
      summary: 'Encryption in transit and at rest, signing, rotation and managing secrets.',
      topics: [encryptionInTransit, encryptionAtRest, secretsManagement, signingAndRotation],
    },
    {
      id: 'testing',
      title: 'Testing',
      summary: 'A test strategy from unit to end to end, plus load, chaos and production testing.',
      topics: [testStrategy, unitAndIntegrationTests, contractAndE2eTests, loadChaosAndProduction],
    },
    {
      id: 'ci-cd',
      title: 'CI/CD and Deployments',
      summary: 'Pipelines, deployment strategies, feature flags, migrations and GitOps.',
      topics: [pipelineAndCi, deploymentStrategies, flagsAndMigrations, iacAndGitops],
    },
    {
      id: 'design-interviews',
      title: 'Design Interviews',
      summary: 'Thirty worked system design interviews that draw on every Module above.',
      // One Topic per worked interview, each with its own Source Document, in
      // the order of the docs' numbers.
      topics: [
        urlShortener,
        rateLimiter,
        pastebin,
        urlShortenerLaunchDay,
        socialNewsFeed,
        chatMessaging,
        notifications,
        ticketFlashSale,
        searchAutocomplete,
        uniqueIds,
        videoStreaming,
        rideSharing,
        webCrawler,
        payments,
        metricsPipeline,
        sharding,
        collaborativeDocs,
        gameLeaderboard,
        multiRegion,
        jobScheduler,
        fileSync,
        holidayCheckout,
        packageTracking,
        famousOutages,
        hotelBooking,
        liveStreamChat,
        servingAnAiApp,
        orderMatching,
        designReview,
        newYearsCountdown,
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
