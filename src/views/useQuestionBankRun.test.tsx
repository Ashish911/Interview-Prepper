import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { closures, fakeCatalogue } from '../../test/fakeCatalogue'
import { topicBankItems } from '../catalogue/questionBanks'
import type { TechnicalSection } from '../catalogue/types'
import { ProgressProvider } from '../progress/ProgressContext'
import { useQuestionBankRun } from './useQuestionBankRun'

const techStack = fakeCatalogue.sections[0] as TechnicalSection
/** Closures' three Questions: right answers first in each option list. */
const items = topicBankItems({ section: techStack, module: techStack.modules[0], topic: closures })

function run() {
  return renderHook(() => useQuestionBankRun(items), { wrapper: ProgressProvider }).result
}

describe('A Question Bank run', () => {
  it('locks a Question once answered, with its verdict and which option was right', () => {
    const bank = run()

    act(() => bank.current.choose('Its call stack'))
    act(() => bank.current.choose('Its lexical scope'))

    const question = bank.current.current
    expect(question?.verdict).toBe('wrong')
    expect(question?.optionState('Its lexical scope')).toBe('right')
    expect(question?.optionState('Its call stack')).toBe('wrong')
  })

  it('marks each Question on its track and scores the run once finished', () => {
    const bank = run()

    act(() => bank.current.choose('Its call stack'))
    act(() => bank.current.next())
    expect(bank.current.track).toEqual(['wrong', 'current', 'upcoming'])

    act(() => bank.current.choose('No'))
    act(() => bank.current.next())
    act(() => bank.current.choose('As long as the function'))
    expect(bank.current.current?.isLast).toBe(true)
    act(() => bank.current.next())

    expect(bank.current.current).toBeNull()
    expect(bank.current.score).toEqual({ right: 2, total: 3 })
  })

  it('retries exactly the Questions whose latest answer is wrong, until they are right', () => {
    const bank = run()
    act(() => bank.current.choose('Its call stack'))
    act(() => bank.current.next())
    act(() => bank.current.choose('No'))
    act(() => bank.current.next())
    act(() => bank.current.choose('Until the outer call returns'))
    act(() => bank.current.next())
    expect(bank.current.missed.map((i) => i.question.id)).toEqual(['closures-q1', 'closures-q3'])

    act(() => bank.current.retryMissed())
    expect(bank.current.current?.item.question.id).toBe('closures-q1')
    expect(bank.current.current?.total).toBe(2)
    act(() => bank.current.choose('Its lexical scope'))

    expect(bank.current.missed.map((i) => i.question.id)).toEqual(['closures-q3'])
  })

  it('keeps the previous score from arrival for the whole run', () => {
    window.localStorage.setItem(
      'interview-prepper:progress',
      JSON.stringify({ version: 1, steps: {}, results: { 'closures-q1': true, 'closures-q2': false } }),
    )
    const bank = run()
    expect(bank.current.previous).toEqual({ right: 1, total: 3 })
    expect(bank.current.atStart).toBe(true)

    act(() => bank.current.choose('Its call stack'))

    expect(bank.current.previous).toEqual({ right: 1, total: 3 })
    expect(bank.current.atStart).toBe(false)
  })

  it('has no previous score for a bank never answered', () => {
    expect(run().current.previous).toBeNull()
  })
})
