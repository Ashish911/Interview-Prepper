import type { Module } from '../../../catalogue/types'
import { aiLettingItDoThings } from './lettingItDoThings'
import { aiKeepingAnAgentInHand } from './keepingAnAgentInHand'

export const toolsAndAgentsModule: Module = {
  id: 'tools-and-agents',
  title: 'Tools and Agents',
  summary: 'Letting a model do things, and keeping it in hand while it does.',
  topics: [aiLettingItDoThings, aiKeepingAnAgentInHand],
}
