import type { Module } from '../../../catalogue/types'
import { secFivePrinciples } from './fivePrinciples'
import { secTheRiskMap } from './theRiskMap'
import { secThreatModelling } from './threatModelling'
import { secTrustBoundaries } from './trustBoundaries'

export const mindsetModule: Module = {
  id: 'mindset',
  title: 'The Security Mindset',
  summary: 'Trust boundaries, five principles, threat modelling and the risk map.',
  topics: [secTrustBoundaries, secFivePrinciples, secThreatModelling, secTheRiskMap],
}
