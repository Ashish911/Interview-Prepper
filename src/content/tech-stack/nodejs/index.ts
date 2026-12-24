import type { Module } from '../../../catalogue/types'
import { nodeArchitecture } from './nodeArchitecture'
import { nodeAuthRealtimeMessaging } from './nodeAuthRealtimeMessaging'
import { nodeCodingChallenges } from './nodeCodingChallenges'
import { nodeCoreModules } from './nodeCoreModules'
import { nodeDataAndSecurity } from './nodeDataAndSecurity'
import { nodeErrorsAndShutdown } from './nodeErrorsAndShutdown'
import { nodeHttpApis } from './nodeHttpApis'
import { nodeProduction } from './nodeProduction'
import { nodeScaling } from './nodeScaling'
import { nodeStreams } from './nodeStreams'
import { nodeTesting } from './nodeTesting'

export const nodejsModule: Module = {
  id: 'nodejs',
  title: 'Node.js',
  summary: 'libuv and the event loop, streams, HTTP APIs, security, scaling, testing and production.',
  topics: [
    nodeArchitecture,
    nodeCoreModules,
    nodeStreams,
    nodeHttpApis,
    nodeDataAndSecurity,
    nodeErrorsAndShutdown,
    nodeScaling,
    nodeTesting,
    nodeProduction,
    nodeAuthRealtimeMessaging,
    nodeCodingChallenges,
  ],
}
