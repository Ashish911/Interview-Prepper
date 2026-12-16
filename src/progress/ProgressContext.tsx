import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Topic } from '../catalogue/types'
import {
  emptyProgress,
  furthestStepIndex,
  isTopicComplete,
  loadProgress,
  resultOf,
  saveProgress,
  withResult,
  withStepReached,
  type Progress,
} from './store'

export interface ProgressApi {
  furthestStepIndex(topic: Topic): number
  isTopicComplete(topic: Topic): boolean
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
      furthestStepIndex: (topic) => furthestStepIndex(progress, topic),
      isTopicComplete: (topic) => isTopicComplete(progress, topic),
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
