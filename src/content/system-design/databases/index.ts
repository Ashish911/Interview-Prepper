import type { Module } from '../../../catalogue/types'
import { cachingAndReplication } from './cachingAndReplication'
import { consistencyAndChoosingAStore } from './consistencyAndChoosingAStore'
import { databaseScalingLadder } from './databaseScalingLadder'
import { indexesAndPools } from './indexesAndPools'
import { partitioningAndSharding } from './partitioningAndSharding'
import { transactionsAcrossServices } from './transactionsAcrossServices'

export const databasesModule: Module = {
  id: 'databases',
  title: 'Databases',
  summary: 'Indexes, replicas, sharding, consistency and transactions across services.',
  topics: [databaseScalingLadder, indexesAndPools, cachingAndReplication, partitioningAndSharding, consistencyAndChoosingAStore, transactionsAcrossServices],
}
