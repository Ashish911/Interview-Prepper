import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Topic } from '../catalogue/types'
import {
  emptyProgress,
  loadProgress,
  resultOf,
  saveProgress,
  topicProgress,
  withResult,
  withStepReached,
  type Progress,
  type TopicProgress,
} from './store'

export interface ProgressApi {
  /** How far the learner is through a Topic, and where to continue it. */
  topic(topic: Topic): TopicProgress
  /** How many of these Topics are complete, e.g. a Module's or a Section's. */
  completed(topics: readonly Topic[]): number
  resultOf(questionId: string): boolean | undefined
  recordStepReached(topic: Topic, index: number): void
  recordResult(questionId: string, right: boolean): void
  reset(): void
}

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

  const api = useMemo<ProgressApi>(
    () => ({
      topic: (topic) => topicProgress(progress, topic),
      completed: (topics) => topics.filter((topic) => topicProgress(progress, topic).complete).length,
      resultOf: (questionId) => resultOf(progress, questionId),
      recordStepReached: (topic, index) => setProgress((p) => withStepReached(p, topic, index)),
      recordResult: (questionId, right) => setProgress((p) => withResult(p, questionId, right)),
      reset: () => setProgress(emptyProgress),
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
