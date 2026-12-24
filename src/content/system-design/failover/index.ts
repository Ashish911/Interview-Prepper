import type { Module } from '../../../catalogue/types'
import { availabilityBasics } from './availabilityBasics'
import { failoverPitfallsAndTesting } from './failoverPitfallsAndTesting'
import { multiAzAndMultiRegion } from './multiAzAndMultiRegion'
import { redundancyAndFailover } from './redundancyAndFailover'

export const failoverModule: Module = {
  id: 'failover',
  title: 'Failover and Redundancy',
  summary: 'Staying up when parts fail: availability maths, redundancy, multi-AZ and multi-region.',
  topics: [availabilityBasics, redundancyAndFailover, multiAzAndMultiRegion, failoverPitfallsAndTesting],
}
