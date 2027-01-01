import type { Module } from '../../../catalogue/types'
import { secAustralianRules } from './australianRules'
import { secPrivacyHabits } from './privacyHabits'

export const privacyModule: Module = {
  id: 'privacy',
  title: 'Privacy and Australian Rules',
  summary: 'Collecting less, and the rules an Australian interviewer may ask about.',
  topics: [secPrivacyHabits, secAustralianRules],
}
