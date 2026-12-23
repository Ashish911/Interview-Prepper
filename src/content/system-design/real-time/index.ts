import type { Module } from '../../../catalogue/types'
import { fanOutAndReliability } from './fanOutAndReliability'
import { realTimeTechniques } from './realTimeTechniques'
import { scalingConnections } from './scalingConnections'

export const realTimeModule: Module = {
  id: 'real-time',
  title: 'Real-Time Updates',
  summary: 'Pushing updates to clients: polling, SSE, WebSockets, and scaling connections.',
  topics: [realTimeTechniques, scalingConnections, fanOutAndReliability],
}
