import type { Module } from '../../../catalogue/types'
import { architectureSpectrum } from './architectureSpectrum'
import { microservicesTradeOffs } from './microservicesTradeOffs'
import { serviceBoundaries } from './serviceBoundaries'
import { stranglerFig } from './stranglerFig'

export const monolithVsMicroservicesModule: Module = {
  id: 'monolith-vs-microservices',
  title: 'Monolith vs Microservices',
  summary: 'Where to draw service boundaries, what microservices cost, and how to migrate.',
  topics: [architectureSpectrum, microservicesTradeOffs, serviceBoundaries, stranglerFig],
}
