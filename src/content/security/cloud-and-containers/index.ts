import type { Module } from '../../../catalogue/types'
import { secCloudIdentity } from './cloudIdentity'
import { secHardeningContainers } from './hardeningContainers'
import { secLeakySettings } from './leakySettings'

export const cloudAndContainersModule: Module = {
  id: 'cloud-and-containers',
  title: 'Cloud and Containers',
  summary: 'Identity as the perimeter, settings that leak, and locked-down containers.',
  topics: [secCloudIdentity, secLeakySettings, secHardeningContainers],
}
