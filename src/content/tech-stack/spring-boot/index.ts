import type { Module } from '../../../catalogue/types'
import { springAsyncAndPerformance } from './springAsyncAndPerformance'
import { springBootAdds } from './springBootAdds'
import { springContainer } from './springContainer'
import { springJpa } from './springJpa'
import { springMessagingAndSagas } from './springMessagingAndSagas'
import { springMicroservices } from './springMicroservices'
import { springObservability } from './springObservability'
import { springProxiesAndAop } from './springProxiesAndAop'
import { springSecurity } from './springSecurity'
import { springShipping } from './springShipping'
import { springTesting } from './springTesting'
import { springTransactions } from './springTransactions'
import { springWebLayer } from './springWebLayer'

export const springBootModule: Module = {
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
}
