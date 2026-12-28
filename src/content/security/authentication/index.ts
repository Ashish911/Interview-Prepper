import type { Module } from '../../../catalogue/types'
import { secAttacksOnLogin } from './attacksOnLogin'
import { secLoggingInWithAProvider } from './loggingInWithAProvider'
import { secSessionsOrJwts } from './sessionsOrJwts'
import { secStoringPasswords } from './storingPasswords'

export const authenticationModule: Module = {
  id: 'authentication',
  title: 'Authentication',
  summary: 'Passwords, attacks on login, sessions and JWTs, and logging in with a provider.',
  topics: [secStoringPasswords, secAttacksOnLogin, secSessionsOrJwts, secLoggingInWithAProvider],
}
