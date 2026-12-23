import type { Module } from '../../../catalogue/types'
import { gcpArchitectures } from './gcpArchitectures'
import { gcpCostTraps } from './gcpCostTraps'
import { gcpDeploying } from './gcpDeploying'
import { gcpServicesAndCosts } from './gcpServicesAndCosts'
import { gcpSetup } from './gcpSetup'

export const gcpModule: Module = {
  id: 'gcp',
  title: 'GCP',
  summary: 'Google Cloud on a small budget: Cloud Run at the centre, costs, architectures, traps and deploying.',
  topics: [
    gcpSetup,
    gcpServicesAndCosts,
    gcpArchitectures,
    gcpCostTraps,
    gcpDeploying,
  ],
}
