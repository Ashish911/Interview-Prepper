import type { Visual, VisualProps } from '../../catalogue/types'
import { TopicScene } from './TopicScene'

/**
 * Wraps one Scaling Topic's scene as a visual: the Step on screen picks the
 * scene's Step by id, in the order given. One visual serves every Step of its
 * Topic, so the scene stays mounted and eases between Steps.
 */
function sceneVisual(topic: string, stepIds: readonly string[]): Visual {
  function ScalingTopicScene({ step, setup, tag }: VisualProps) {
    return <TopicScene topic={topic} step={stepIds.indexOf(step.id) + 1} init={setup} tag={tag} />
  }
  return Object.assign(ScalingTopicScene, { stepIds })
}

export const statelessScene = sceneVisual('stateless', ['any-instance', 'logged-out', 'externalise', 'hidden-state', 'jobs-and-sockets', 'sticky'])

export const databaseScene = sceneVisual('database', [
  'scaling-ladder',
  'cheapest-first',
  'fix-queries',
  'pool-connections',
  'read-replicas',
  'read-your-writes',
  'shard-key',
  'directory-geo',
  'hot-keys',
])

export const cachingScene = sceneVisual('caching', [
  'cache-trade',
  'cache-layers',
  'cache-failures',
  'off-the-request-path',
  'queue-tools',
  'idempotent',
  'backpressure-dlq',
  'outbox',
])

export const autoscalingScene = sceneVisual('autoscaling', [
  'autoscaling-works',
  'policies',
  'scaling-tips',
  'littles-law',
  'sizing-example',
  'back-of-envelope',
  'how-would-you-scale',
])
