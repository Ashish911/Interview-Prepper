import type { Module } from '../../../catalogue/types'
import { circuitBreakers } from './circuitBreakers'
import { retriesAndIdempotency } from './retriesAndIdempotency'
import { timeouts } from './timeouts'

export const timeoutsAndRetriesModule: Module = {
  id: 'timeouts-and-retries',
  title: 'Timeouts and Retries',
  summary: 'Timeouts, retries with backoff, idempotency and circuit breakers.',
  topics: [timeouts, retriesAndIdempotency, circuitBreakers],
}
