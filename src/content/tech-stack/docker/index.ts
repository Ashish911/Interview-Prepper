import type { Module } from '../../../catalogue/types'
import { dockerCompose } from './dockerCompose'
import { dockerfiles } from './dockerfiles'
import { dockerImages } from './dockerImages'
import { dockerNetworking } from './dockerNetworking'
import { dockerRegistriesAndCi } from './dockerRegistriesAndCi'
import { dockerRunning } from './dockerRunning'
import { dockerSecurity } from './dockerSecurity'
import { dockerStorage } from './dockerStorage'

export const dockerModule: Module = {
  id: 'docker',
  title: 'Docker',
  summary: 'Images and layers, Dockerfiles, running, storage and networking, Compose, security and CI.',
  topics: [
    dockerImages,
    dockerfiles,
    dockerRunning,
    dockerStorage,
    dockerNetworking,
    dockerCompose,
    dockerSecurity,
    dockerRegistriesAndCi,
  ],
}
