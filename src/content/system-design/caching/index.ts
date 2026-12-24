import type { Module } from '../../../catalogue/types'
import { cacheFailureModes } from './cacheFailureModes'
import { cacheInvalidation } from './cacheInvalidation'
import { cachingFundamentals } from './cachingFundamentals'
import { cachingInSystemDesign } from './cachingInSystemDesign'
import { cachingStrategies } from './cachingStrategies'
import { evictionPolicies } from './evictionPolicies'
import { httpCdnCaching } from './httpCdnCaching'
import { redisFundamentals } from './redisFundamentals'
import { redisScaling } from './redisScaling'
import { springBootCaching } from './springBootCaching'

export const cachingModule: Module = {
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
}
