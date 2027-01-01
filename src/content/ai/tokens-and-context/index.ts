import type { Module } from '../../../catalogue/types'
import { aiTokens } from './tokens'
import { aiTheContextWindow } from './theContextWindow'

export const tokensAndContextModule: Module = {
  id: 'tokens-and-context',
  title: 'Tokens and Context',
  summary: 'How text is cut up, how much a model can see at once, and what that costs.',
  topics: [aiTokens, aiTheContextWindow],
}
