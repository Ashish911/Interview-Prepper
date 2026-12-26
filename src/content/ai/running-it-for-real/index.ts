import type { Module } from '../../../catalogue/types'
import { aiFastEnough } from './fastEnough'
import { aiWhenItGetsBusy } from './whenItGetsBusy'

export const runningItForRealModule: Module = {
  id: 'running-it-for-real',
  title: 'Running It for Real',
  summary: 'Speed, GPUs, limits and cost, once people use it.',
  topics: [aiFastEnough, aiWhenItGetsBusy],
}
