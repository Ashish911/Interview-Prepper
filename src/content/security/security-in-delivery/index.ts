import type { Module } from '../../../catalogue/types'
import { secSecurityTools } from './securityTools'
import { secTriageAndReview } from './triageAndReview'

export const securityInDeliveryModule: Module = {
  id: 'security-in-delivery',
  title: 'Security in Delivery',
  summary: 'A little checking at every step, with tools for the repetitive part.',
  topics: [secSecurityTools, secTriageAndReview],
}
