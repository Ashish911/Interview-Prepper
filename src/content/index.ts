import type { Catalogue, Section } from '../catalogue/types'
import { AI } from './ai/design'
import { answersFromYourDocumentsModule } from './ai/answers-from-your-documents'
import { embeddingsAndSearchModule } from './ai/embeddings-and-search'
import { evalsModule } from './ai/evals'
import { howAModelWritesModule } from './ai/how-a-model-writes'
import { keepingItSafeModule } from './ai/keeping-it-safe'
import { runningItForRealModule } from './ai/running-it-for-real'
import { theAiInterviewModule } from './ai/the-ai-interview'
import { tokensAndContextModule } from './ai/tokens-and-context'
import { toolsAndAgentsModule } from './ai/tools-and-agents'
import { designed, pictured } from './design'
import { authenticationModule as securityAuthenticationModule } from './security/authentication'
import { browserSecurityModule } from './security/browser-security'
import { injectionModule } from './security/injection'
import { accessControlModule } from './security/access-control'
import { aiSecurityModule } from './security/ai-security'
import { cloudAndContainersModule } from './security/cloud-and-containers'
import { cryptographyModule } from './security/cryptography'
import { detectAndRespondModule } from './security/detect-and-respond'
import { mindsetModule } from './security/mindset'
import { privacyModule } from './security/privacy'
import { realBreachesModule } from './security/real-breaches'
import { securityInDeliveryModule } from './security/security-in-delivery'
import { serverSideAttacksModule } from './security/server-side-attacks'
import { supplyChainModule } from './security/supply-chain'
import { theSecurityInterviewModule } from './security/the-security-interview'
import { apiCommunicationModule } from './system-design/api-communication'
import { authenticationModule } from './system-design/authentication'
import { authorizationModule } from './system-design/authorization'
import { batchAndStreamModule } from './system-design/batch-and-stream'
import { cachingModule } from './system-design/caching'
import { capTheoremModule } from './system-design/cap-theorem'
import { cdnModule } from './system-design/cdn'
import { ciCdModule } from './system-design/ci-cd'
import { databasesModule } from './system-design/databases'
import { SYSTEM_DESIGN } from './system-design/design'
import { designInterviewsModule } from './system-design/design-interviews'
import { encryptionAndSecretsModule } from './system-design/encryption-and-secrets'
import { eventsPubSubModule } from './system-design/events-pub-sub'
import { failoverModule } from './system-design/failover'
import { loadBalancingModule } from './system-design/load-balancing'
import { messageQueuesModule } from './system-design/message-queues'
import { monolithVsMicroservicesModule } from './system-design/monolith-vs-microservices'
import { observabilityModule } from './system-design/observability'
import { rateLimitingModule } from './system-design/rate-limiting'
import { realTimeModule } from './system-design/real-time'
import { scalingModule } from './system-design/scaling'
import { serverlessModule } from './system-design/serverless'
import { serviceDiscoveryModule } from './system-design/service-discovery'
import { testingModule } from './system-design/testing'
import { timeoutsAndRetriesModule } from './system-design/timeouts-and-retries'
import { awsModule } from './tech-stack/aws'
import { TECH_STACK } from './tech-stack/design'
import { dockerModule } from './tech-stack/docker'
import { gcpModule } from './tech-stack/gcp'
import { javaModule } from './tech-stack/java'
import { javascriptModule } from './tech-stack/javascript'
import { kubernetesModule } from './tech-stack/kubernetes'
import { nodejsModule } from './tech-stack/nodejs'
import { reactModule } from './tech-stack/react'
import { springBootModule } from './tech-stack/spring-boot'

const techStack: Section = {
  kind: 'technical',
  id: 'tech-stack',
  title: 'Tech Stack',
  description: 'The technologies on my CV, one Module each.',
  // In study order: the language, then the runtime and front end built on
  // it, Java and Spring Boot, then packaging, orchestration and the clouds.
  // Each Module's Topics follow its masterclass, the Module's Source Document.
  modules: [
    javascriptModule,
    nodejsModule,
    reactModule,
    javaModule,
    springBootModule,
    dockerModule,
    kubernetesModule,
    awsModule,
    gcpModule,
  ].map((module) => designed(module, TECH_STACK[module.id])),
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
    scalingModule,
    loadBalancingModule,
    databasesModule,
    cachingModule,
    cdnModule,
    capTheoremModule,
    monolithVsMicroservicesModule,
    serviceDiscoveryModule,
    apiCommunicationModule,
    messageQueuesModule,
    eventsPubSubModule,
    batchAndStreamModule,
    realTimeModule,
    serverlessModule,
    failoverModule,
    rateLimitingModule,
    timeoutsAndRetriesModule,
    observabilityModule,
    authenticationModule,
    authorizationModule,
    encryptionAndSecretsModule,
    testingModule,
    ciCdModule,
    designInterviewsModule,
  ].map((module) => designed(module, SYSTEM_DESIGN[module.id])),
}

const ai: Section = {
  kind: 'technical',
  id: 'ai',
  title: 'AI',
  description: 'How language models work, and how to build something real with them.',
  // In study order, as docs/Design lays them out: what a model reads and
  // writes, finding the right text and answering from it, letting it act,
  // knowing it works, keeping it safe, and running it for real; then the
  // interview itself, from the masterclass alone. Each Module's Topics are
  // built from the AI interview masterclass, the Section's Source Document,
  // and the design's own AI Topics.
  modules: [
    tokensAndContextModule,
    howAModelWritesModule,
    embeddingsAndSearchModule,
    answersFromYourDocumentsModule,
    toolsAndAgentsModule,
    evalsModule,
    keepingItSafeModule,
    runningItForRealModule,
    theAiInterviewModule,
  ].map((module) => designed(module, AI[module.id])),
}

const security: Section = {
  kind: 'technical',
  id: 'security',
  title: 'Security',
  description: 'How systems get attacked, the fix in code, and how to explain it.',
  // In study order, as the Security masterclass, the Section's Source
  // Document, lays it out: the way of thinking and the risk map, then the code
  // you write every day, then everything around the code, then real breaches
  // and the interview. docs/Design has no Security yet, so each Module is
  // headed by a picture of its own Steps.
  modules: [
    mindsetModule,
    injectionModule,
    browserSecurityModule,
    securityAuthenticationModule,
    accessControlModule,
    cryptographyModule,
    serverSideAttacksModule,
    supplyChainModule,
    cloudAndContainersModule,
    aiSecurityModule,
    privacyModule,
    detectAndRespondModule,
    securityInDeliveryModule,
    realBreachesModule,
    theSecurityInterviewModule,
  ].map(pictured),
}

/**
 * Behavioural content, with the Practice Room it opens in, on the dev server
 * only. `__BEHAVIOURAL__` is replaced at build time, so in a production build
 * this import is dead code and never becomes part of the bundle (ADR-0002). It
 * is imported, not referenced, because the room has side effects (its styles)
 * that would keep a merely unused module in the bundle.
 */
const local = __BEHAVIOURAL__ ? await import('./behavioural') : null

/** The real content catalogue. */
export const catalogue: Catalogue = {
  sections: local ? [techStack, systemDesign, ai, security, local.behavioural] : [techStack, systemDesign, ai, security],
  stories: local ? local.stories : [],
}
