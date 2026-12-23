import type { Module } from '../../../catalogue/types'
import { contractAndE2eTests } from './contractAndE2eTests'
import { loadChaosAndProduction } from './loadChaosAndProduction'
import { testStrategy } from './testStrategy'
import { unitAndIntegrationTests } from './unitAndIntegrationTests'

export const testingModule: Module = {
  id: 'testing',
  title: 'Testing',
  summary: 'A test strategy from unit to end to end, plus load, chaos and production testing.',
  topics: [testStrategy, unitAndIntegrationTests, contractAndE2eTests, loadChaosAndProduction],
}
