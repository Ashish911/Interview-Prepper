import type { Module } from '../../../catalogue/types'
import { capTheorem } from './capTheorem'
import { cpAndApInRealSystems } from './cpAndApInRealSystems'
import { designingWithCap } from './designingWithCap'
import { pacelc } from './pacelc'

export const capTheoremModule: Module = {
  id: 'cap-theorem',
  title: 'CAP Theorem',
  summary: 'What partitions force you to choose, PACELC, and how real systems pick a side.',
  topics: [capTheorem, cpAndApInRealSystems, pacelc, designingWithCap],
}
