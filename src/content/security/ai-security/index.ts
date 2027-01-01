import type { Module } from '../../../catalogue/types'
import { secAFooledModel } from './aFooledModel'
import { secReviewingAiWrittenCode } from './reviewingAiWrittenCode'

export const aiSecurityModule: Module = {
  id: 'ai-security',
  title: 'AI Security',
  summary: 'A component that can be talked into things, and code an assistant wrote.',
  topics: [secAFooledModel, secReviewingAiWrittenCode],
}
