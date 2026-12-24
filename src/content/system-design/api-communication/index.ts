import type { Module } from '../../../catalogue/types'
import { choosingAndRunningApis } from './choosingAndRunningApis'
import { graphql } from './graphql'
import { grpc } from './grpc'
import { restApis } from './restApis'

export const apiCommunicationModule: Module = {
  id: 'api-communication',
  title: 'API Communication',
  summary: 'REST, GraphQL and gRPC, and how to choose and run an API.',
  topics: [restApis, grpc, graphql, choosingAndRunningApis],
}
