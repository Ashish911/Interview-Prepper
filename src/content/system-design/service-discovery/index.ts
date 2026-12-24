import type { Module } from '../../../catalogue/types'
import { balancingAndMesh } from './balancingAndMesh'
import { discoveryFailureModes } from './discoveryFailureModes'
import { howDiscoveryWorks } from './howDiscoveryWorks'
import { registriesAndHealthChecks } from './registriesAndHealthChecks'

export const serviceDiscoveryModule: Module = {
  id: 'service-discovery',
  title: 'Service Discovery',
  summary: 'How services find each other: registries, health checks, balancing and meshes.',
  topics: [howDiscoveryWorks, registriesAndHealthChecks, balancingAndMesh, discoveryFailureModes],
}
