import type { Module } from '../../../catalogue/types'
import { secFunctionLevelAccess } from './functionLevelAccess'
import { secMassAssignment } from './massAssignment'
import { secSomeoneElsesData } from './someoneElsesData'
import { secTenantIsolation } from './tenantIsolation'
import { secTestingAccess } from './testingAccess'

export const accessControlModule: Module = {
  id: 'access-control',
  title: 'Access Control',
  summary: 'The top risk: whose record, which function, which fields, which tenant.',
  topics: [secSomeoneElsesData, secFunctionLevelAccess, secMassAssignment, secTenantIsolation, secTestingAccess],
}
