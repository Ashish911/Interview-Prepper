import type { Module } from '../../../catalogue/types'
import { oauthAndOidc } from './oauthAndOidc'
import { passwordsAndMfa } from './passwordsAndMfa'
import { serviceToServiceAuth } from './serviceToServiceAuth'
import { sessionsAndTokens } from './sessionsAndTokens'

export const authenticationModule: Module = {
  id: 'authentication',
  title: 'Authentication',
  summary: 'Proving who someone is: passwords, MFA, sessions, tokens, OAuth and services.',
  topics: [passwordsAndMfa, sessionsAndTokens, oauthAndOidc, serviceToServiceAuth],
}
