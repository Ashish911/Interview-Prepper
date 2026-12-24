import type { Module } from '../../../catalogue/types'
import { howLambdaScales } from './howLambdaScales'
import { serverlessPatternsAndPitfalls } from './serverlessPatternsAndPitfalls'
import { serverlessVsContainers } from './serverlessVsContainers'
import { whatServerlessMeans } from './whatServerlessMeans'

export const serverlessModule: Module = {
  id: 'serverless',
  title: 'Serverless',
  summary: 'What serverless means, how Lambda scales, and when containers win instead.',
  topics: [whatServerlessMeans, howLambdaScales, serverlessVsContainers, serverlessPatternsAndPitfalls],
}
