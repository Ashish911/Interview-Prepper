import type { Module } from '../../../catalogue/types'
import { k8sArchitecture } from './k8sArchitecture'
import { k8sConfiguration } from './k8sConfiguration'
import { k8sDeployments } from './k8sDeployments'
import { k8sHealthAndResources } from './k8sHealthAndResources'
import { k8sNetworking } from './k8sNetworking'
import { k8sOperating } from './k8sOperating'
import { k8sScaling } from './k8sScaling'
import { k8sSecurity } from './k8sSecurity'
import { k8sStatefulWorkloads } from './k8sStatefulWorkloads'

export const kubernetesModule: Module = {
  id: 'kubernetes',
  title: 'Kubernetes',
  summary: 'The control plane, Deployments, Services and Gateways, config, probes, scaling, security and debugging.',
  topics: [
    k8sArchitecture,
    k8sDeployments,
    k8sNetworking,
    k8sConfiguration,
    k8sHealthAndResources,
    k8sScaling,
    k8sStatefulWorkloads,
    k8sSecurity,
    k8sOperating,
  ],
}
