import type { Module } from '../../../catalogue/types'
import { deliveryAndOrdering } from './deliveryAndOrdering'
import { failuresAndChoosingAQueue } from './failuresAndChoosingAQueue'
import { howQueuesWork } from './howQueuesWork'

export const messageQueuesModule: Module = {
  id: 'message-queues',
  title: 'Message Queues',
  summary: 'How queues decouple work, delivery guarantees, ordering and failure handling.',
  topics: [howQueuesWork, deliveryAndOrdering, failuresAndChoosingAQueue],
}
