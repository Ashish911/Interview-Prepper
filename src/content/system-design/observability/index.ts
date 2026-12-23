import type { Module } from '../../../catalogue/types'
import { distributedTracing } from './distributedTracing'
import { metrics } from './metrics'
import { observabilityAndLogs } from './observabilityAndLogs'
import { slosAndAlerting } from './slosAndAlerting'

export const observabilityModule: Module = {
  id: 'observability',
  title: 'Observability',
  summary: 'Logs, metrics and traces, then SLOs and alerts that page for the right things.',
  topics: [observabilityAndLogs, metrics, distributedTracing, slosAndAlerting],
}
