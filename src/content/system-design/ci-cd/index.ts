import type { Module } from '../../../catalogue/types'
import { deploymentStrategies } from './deploymentStrategies'
import { flagsAndMigrations } from './flagsAndMigrations'
import { iacAndGitops } from './iacAndGitops'
import { pipelineAndCi } from './pipelineAndCi'

export const ciCdModule: Module = {
  id: 'ci-cd',
  title: 'CI/CD and Deployments',
  summary: 'Pipelines, deployment strategies, feature flags, migrations and GitOps.',
  topics: [pipelineAndCi, deploymentStrategies, flagsAndMigrations, iacAndGitops],
}
