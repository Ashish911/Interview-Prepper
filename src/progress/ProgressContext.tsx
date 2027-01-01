import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { sectionPlaces } from '../catalogue/places'
import type { Module, Section, Topic } from '../catalogue/types'
import {
  emptyProgress,
  loadProgress,
  onSavedElsewhere,
  resultOf,
  saveProgress,
  topicProgress,
  withResult,
  withStepReached,
  withoutModule,
  type Progress,
  type TopicProgress,
} from './store'

export interface ProgressApi {
  /** How far the learner is through a Topic, and where to continue it. */
  topic(topic: Topic): TopicProgress
  /** How many of a Module's or a Section's Topics are complete. */
  completed(group: Module | Section): Completion
  /** Whether any of a Module's or a Section's Topics has been started, or any of their Questions answered. */
  started(group: Module | Section): boolean
  resultOf(questionId: string): boolean | undefined
  recordStepReached(topic: Topic, index: number): void
  recordResult(questionId: string, right: boolean): void
  /** Clears all progress. */
  reset(): void
  /** Clears one Module's progress, leaving the rest. */
  resetModule(module: Module): void
}

export interface Completion {
  readonly done: number
  readonly total: number
}

/** A Section is told from a Module by its kind; only Sections have one. */
const topicsOf = (group: Module | Section): readonly Topic[] =>
  'kind' in group ? sectionPlaces(group).map((place) => place.topic) : group.topics

const ProgressContext = createContext<ProgressApi | null>(null)

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(loadProgress)

  // Save every change, but not what was just loaded.
  const justLoaded = useRef(true)
  useEffect(() => {
    if (justLoaded.current) {
      justLoaded.current = false
      return
    }
    saveProgress(progress)
  }, [progress])

  useEffect(() => onSavedElsewhere(() => setProgress(loadProgress())), [])

  const api = useMemo<ProgressApi>(
    () => ({
      topic: (topic) => topicProgress(progress, topic),
      completed: (group) => {
        const topics = topicsOf(group)
        const done = topics.filter((topic) => topicProgress(progress, topic).complete).length
        return { done, total: topics.length }
      },
      started: (group) =>
        topicsOf(group).some(
          (topic) =>
            topicProgress(progress, topic).reached > 0 ||
            (topic.kind === 'technical' && topic.questions.some((question) => resultOf(progress, question.id) !== undefined)),
        ),
      resultOf: (questionId) => resultOf(progress, questionId),
      recordStepReached: (topic, index) => setProgress((p) => withStepReached(p, topic, index)),
      recordResult: (questionId, right) => setProgress((p) => withResult(p, questionId, right)),
      reset: () => setProgress(emptyProgress),
      resetModule: (module) => setProgress((p) => withoutModule(p, module)),
    }),
    [progress],
  )

  return <ProgressContext.Provider value={api}>{children}</ProgressContext.Provider>
}

export function useProgress(): ProgressApi {
  const api = useContext(ProgressContext)
  if (!api) throw new Error('useProgress must be used inside <ProgressProvider>')
  return api
}
