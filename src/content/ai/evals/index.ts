import type { Module } from '../../../catalogue/types'
import { aiATestSuiteForAnswers } from './aTestSuiteForAnswers'
import { aiAfterItShips } from './afterItShips'

export const evalsModule: Module = {
  id: 'evals',
  title: 'Evals',
  summary: 'A test suite for answers, so you know instead of hope.',
  topics: [aiATestSuiteForAnswers, aiAfterItShips],
}
