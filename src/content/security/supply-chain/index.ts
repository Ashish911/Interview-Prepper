import type { Module } from '../../../catalogue/types'
import { secHardeningThePipeline } from './hardeningThePipeline'
import { secSaferDependencies } from './saferDependencies'

export const supplyChainModule: Module = {
  id: 'supply-chain',
  title: 'Supply Chain and CI/CD',
  summary: 'Other people’s code, and the pipeline that holds the keys.',
  topics: [secSaferDependencies, secHardeningThePipeline],
}
