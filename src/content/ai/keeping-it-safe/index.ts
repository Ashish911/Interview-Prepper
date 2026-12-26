import type { Module } from '../../../catalogue/types'
import { aiPromptInjection } from './promptInjection'
import { aiChecksAroundTheModel } from './checksAroundTheModel'

export const keepingItSafeModule: Module = {
  id: 'keeping-it-safe',
  title: 'Keeping It Safe',
  summary: 'Prompt injection, rights, and checks around the model.',
  topics: [aiPromptInjection, aiChecksAroundTheModel],
}
