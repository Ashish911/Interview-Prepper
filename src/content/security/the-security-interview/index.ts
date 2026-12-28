import type { Module } from '../../../catalogue/types'
import { secAShapeForAnyAnswer } from './aShapeForAnyAnswer'
import { secSecuringAnApi } from './securingAnApi'
import { secTalkingAboutSecurity } from './talkingAboutSecurity'

export const theSecurityInterviewModule: Module = {
  id: 'the-security-interview',
  title: 'The Security Interview',
  summary: 'A shape for any answer, the common open question, and how to talk about it.',
  topics: [secAShapeForAnyAnswer, secSecuringAnApi, secTalkingAboutSecurity],
}
