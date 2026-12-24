import type { Module } from '../../../catalogue/types'
import { awsAccountSetup } from './awsAccountSetup'
import { awsBudgetArchitectures } from './awsBudgetArchitectures'
import { awsCostTraps } from './awsCostTraps'
import { awsIacAndCicd } from './awsIacAndCicd'
import { awsServicesAndCosts } from './awsServicesAndCosts'

export const awsModule: Module = {
  id: 'aws',
  title: 'AWS',
  summary: 'AWS on a small budget: safe setup, what services cost, three architectures, cost traps and IaC.',
  topics: [
    awsAccountSetup,
    awsServicesAndCosts,
    awsBudgetArchitectures,
    awsCostTraps,
    awsIacAndCicd,
  ],
}
