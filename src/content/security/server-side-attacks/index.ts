import type { Module } from '../../../catalogue/types'
import { secLimitsAndErrors } from './limitsAndErrors'
import { secRacesAndLogicAbuse } from './racesAndLogicAbuse'
import { secSsrf } from './ssrf'
import { secUnsafeDeserialisation } from './unsafeDeserialisation'
import { secUploadsAndPaths } from './uploadsAndPaths'

export const serverSideAttacksModule: Module = {
  id: 'server-side-attacks',
  title: 'Server-Side and API Attacks',
  summary: 'Making your server fetch, open, create or repeat what you never planned.',
  topics: [secSsrf, secUploadsAndPaths, secUnsafeDeserialisation, secRacesAndLogicAbuse, secLimitsAndErrors],
}
