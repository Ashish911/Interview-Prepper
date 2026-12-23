import type { Module } from '../../../catalogue/types'
import { designingARateLimiter } from './designingARateLimiter'
import { rateLimitingAlgorithms } from './rateLimitingAlgorithms'
import { whereAndHowToLimit } from './whereAndHowToLimit'

export const rateLimitingModule: Module = {
  id: 'rate-limiting',
  title: 'Rate Limiting',
  summary: 'Protecting a service from too much traffic: algorithms, placement and design.',
  topics: [rateLimitingAlgorithms, whereAndHowToLimit, designingARateLimiter],
}
