import type { Module } from '../../../catalogue/types'
import { secAustralianBreaches } from './australianBreaches'
import { secBreachesThatTeach } from './breachesThatTeach'

export const realBreachesModule: Module = {
  id: 'real-breaches',
  title: 'Real Breaches',
  summary: 'Ordinary gaps that someone could have closed, told in a minute each.',
  topics: [secAustralianBreaches, secBreachesThatTeach],
}
