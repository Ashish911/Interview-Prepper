import type { Module } from '../../../catalogue/types'
import { authorizationModels } from './authorizationModels'
import { enforcementArchitecture } from './enforcementArchitecture'
import { multiTenancyAndBugs } from './multiTenancyAndBugs'

export const authorizationModule: Module = {
  id: 'authorization',
  title: 'Authorization',
  summary: 'Deciding what they may do: models, enforcement points and multi-tenancy bugs.',
  topics: [authorizationModels, enforcementArchitecture, multiTenancyAndBugs],
}
