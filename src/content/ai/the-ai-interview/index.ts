import type { Module } from '../../../catalogue/types'
import { designOf } from '../../../visuals/scene/designedVisual'
import { visualPicture } from '../../../visuals/scene/tryIt'
import { aiCodingWithAnAssistant } from './codingWithAnAssistant'
import { aiDesigningAnAiFeature } from './designingAnAiFeature'
import { aiInterviewedByAnAi } from './interviewedByAnAi'

/** The support assistant drawn in Designing an AI Feature: the Module's picture until the design gives it a scene. */
const drawn = designOf(aiDesigningAnAiFeature.steps.find((step) => step.id === 'start-small-and-draw-it')!)!

export const theAiInterviewModule: Module = {
  id: 'the-ai-interview',
  title: 'The AI Interview',
  summary: 'Designing an AI feature aloud, coding with an assistant, and being interviewed by one.',
  // The masterclass's Parts 1 and 10 to 12, which the design's Modules don't
  // cover, so it has no AIScene: its page and card show a Step's picture.
  topics: [aiDesigningAnAiFeature, aiCodingWithAnAssistant, aiInterviewedByAnAi],
  topicBanks: true,
  scene: visualPicture(drawn, drawn),
}
