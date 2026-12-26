import type { Module } from '../../../catalogue/types'
import { aiMeaningAsNumbers } from './meaningAsNumbers'
import { aiFindingTheRightText } from './findingTheRightText'

export const embeddingsAndSearchModule: Module = {
  id: 'embeddings-and-search',
  title: 'Embeddings and Search',
  summary: 'Turning meaning into numbers, and finding the right text with them.',
  topics: [aiMeaningAsNumbers, aiFindingTheRightText],
}
