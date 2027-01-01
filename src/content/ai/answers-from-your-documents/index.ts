import type { Module } from '../../../catalogue/types'
import { aiThePipeline } from './thePipeline'
import { aiGettingItRight } from './gettingItRight'

export const answersFromYourDocumentsModule: Module = {
  id: 'answers-from-your-documents',
  title: 'Answers From Your Documents',
  summary: 'Search first, then answer from what you found. Known as RAG.',
  topics: [aiThePipeline, aiGettingItRight],
}
