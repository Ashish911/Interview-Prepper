import type { Module } from '../../../catalogue/types'
import { encryptionAtRest } from './encryptionAtRest'
import { encryptionInTransit } from './encryptionInTransit'
import { secretsManagement } from './secretsManagement'
import { signingAndRotation } from './signingAndRotation'

export const encryptionAndSecretsModule: Module = {
  id: 'encryption-and-secrets',
  title: 'Encryption and Secrets',
  summary: 'Encryption in transit and at rest, signing, rotation and managing secrets.',
  topics: [encryptionInTransit, encryptionAtRest, secretsManagement, signingAndRotation],
}
