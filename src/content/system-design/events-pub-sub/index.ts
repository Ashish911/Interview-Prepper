import type { Module } from '../../../catalogue/types'
import { eventDesignAndHardProblems } from './eventDesignAndHardProblems'
import { eventDrivenPatterns } from './eventDrivenPatterns'
import { eventsAndPubSub } from './eventsAndPubSub'

export const eventsPubSubModule: Module = {
  id: 'events-pub-sub',
  title: 'Events and Pub/Sub',
  summary: 'Events and pub/sub, event-driven patterns, and the hard problems they bring.',
  topics: [eventsAndPubSub, eventDrivenPatterns, eventDesignAndHardProblems],
}
