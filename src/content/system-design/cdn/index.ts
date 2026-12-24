import type { Module } from '../../../catalogue/types'
import { cacheKeysAndHeaders } from './cacheKeysAndHeaders'
import { cdnInvalidation } from './cdnInvalidation'
import { cdnSecurityAndEdge } from './cdnSecurityAndEdge'
import { howACdnWorks } from './howACdnWorks'

export const cdnModule: Module = {
  id: 'cdn',
  title: 'CDN',
  summary: 'Serving from the edge: how a CDN works, cache keys, invalidation and edge security.',
  topics: [howACdnWorks, cacheKeysAndHeaders, cdnInvalidation, cdnSecurityAndEdge],
}
