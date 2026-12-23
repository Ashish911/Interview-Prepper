import type { Module } from '../../../catalogue/types'
import { batchProcessing } from './batchProcessing'
import { pipelineArchitectures } from './pipelineArchitectures'
import { streamProcessing } from './streamProcessing'

export const batchAndStreamModule: Module = {
  id: 'batch-and-stream',
  title: 'Batch and Stream Processing',
  summary: 'Processing data in batches or as streams, and the pipelines that combine them.',
  topics: [batchProcessing, streamProcessing, pipelineArchitectures],
}
