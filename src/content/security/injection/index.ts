import type { Module } from '../../../catalogue/types'
import { secCommandAndOtherInjection } from './commandAndOtherInjection'
import { secSqlInjection } from './sqlInjection'
import { secValidateAndLimit } from './validateAndLimit'

export const injectionModule: Module = {
  id: 'injection',
  title: 'Injection',
  summary: 'Input run as code, and keeping code and data apart.',
  topics: [secSqlInjection, secCommandAndOtherInjection, secValidateAndLimit],
}
