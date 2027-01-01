import type { Module } from '../../../catalogue/types'
import { secHandlingAnIncident } from './handlingAnIncident'
import { secLoggingAndAlerting } from './loggingAndAlerting'

export const detectAndRespondModule: Module = {
  id: 'detect-and-respond',
  title: 'Detect and Respond',
  summary: 'Prevention will fail. Notice quickly, and respond well.',
  topics: [secLoggingAndAlerting, secHandlingAnIncident],
}
