import type { Module } from '../../../catalogue/types'
import { secFourTools } from './fourTools'
import { secLookingAfterSecrets } from './lookingAfterSecrets'
import { secProtectingData } from './protectingData'
import { secWebhookSignatures } from './webhookSignatures'

export const cryptographyModule: Module = {
  id: 'cryptography-and-secrets',
  title: 'Cryptography and Secrets',
  summary: 'The right tool, called correctly, and the keys looked after.',
  topics: [secFourTools, secProtectingData, secWebhookSignatures, secLookingAfterSecrets],
}
