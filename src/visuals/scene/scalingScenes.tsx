import type { Visual, VisualProps } from '../../catalogue/types'
import { SceneView, type SceneStep } from './engine'
import { autoscalingSteps, cachingSteps, databaseSteps, statelessSteps } from './scalingTopics'

/**
 * Wraps one Topic's scene as a visual: the Step on screen picks the scene's
 * Step by id, in the order given. One visual serves every Step of its Topic,
 * so the scene stays mounted and eases between Steps.
 */
function sceneVisual(steps: readonly SceneStep[], stepIds: readonly string[]): Visual {
  function TopicScene({ step, setup, tag }: VisualProps) {
    return <SceneView steps={steps} step={stepIds.indexOf(step.id) + 1} setup={setup} tag={tag} />
  }
  return Object.assign(TopicScene, { stepIds })
}

export const statelessScene = sceneVisual(statelessSteps(), ['any-instance', 'logged-out', 'externalise', 'hidden-state', 'jobs-and-sockets', 'sticky'])

export const databaseScene = sceneVisual(databaseSteps(), [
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

export const cachingScene = sceneVisual(cachingSteps(), [
  'cache-trade',
  'cache-layers',
  'cache-failures',
  'off-the-request-path',
  'queue-tools',
  'idempotent',
  'backpressure-dlq',
  'outbox',
])

export const autoscalingScene = sceneVisual(autoscalingSteps(), [
  'autoscaling-works',
  'policies',
  'scaling-tips',
  'littles-law',
  'sizing-example',
  'back-of-envelope',
  'how-would-you-scale',
])
