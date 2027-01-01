import type { Module } from '../../../catalogue/types'
import { aiOneTokenAtATime } from './oneTokenAtATime'
import { aiLivingWithADiceRoll } from './livingWithADiceRoll'

export const howAModelWritesModule: Module = {
  id: 'how-a-model-writes',
  title: 'How a Model Writes',
  summary: 'One token at a time, picked by chance. What that means for your app.',
  topics: [aiOneTokenAtATime, aiLivingWithADiceRoll],
}
