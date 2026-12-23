import type { Module } from '../../../catalogue/types'
import { healthChecksAndDeploys } from './healthChecksAndDeploys'
import { layer4VsLayer7 } from './layer4VsLayer7'
import { loadBalancerBasics } from './loadBalancerBasics'
import { loadBalancingAlgorithms } from './loadBalancingAlgorithms'

export const loadBalancingModule: Module = {
  id: 'load-balancing',
  title: 'Load Balancing',
  summary: 'Spreading traffic across instances: algorithms, layer 4 vs 7, health checks and deploys.',
  topics: [loadBalancerBasics, layer4VsLayer7, loadBalancingAlgorithms, healthChecksAndDeploys],
}
