import type { Module } from '../../../catalogue/types'
import { ScalingMap } from '../../../visuals/scene/scalingMap'
import { autoscalingAndCapacity } from './autoscalingAndCapacity'
import { cachingAndAsyncWork } from './cachingAndAsyncWork'
import { scalingFundamentals } from './scalingFundamentals'
import { scalingTheDatabase } from './scalingTheDatabase'
import { statelessServices } from './statelessServices'

export const scalingModule: Module = {
  id: 'scaling',
  title: 'Scaling',
  summary: 'Growing past one server: stateless tiers, the database, caches, async work and autoscaling.',
  topics: [scalingFundamentals, statelessServices, scalingTheDatabase, cachingAndAsyncWork, autoscalingAndCapacity],
  map: ScalingMap,
}
