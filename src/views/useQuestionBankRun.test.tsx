import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { closures, javascript, techStack } from '../../test/fakeCatalogue'
import { topicBankItems } from '../catalogue/questionBanks'
import { ProgressProvider, useProgress } from '../progress/ProgressContext'
import { useQuestionBankRun } from './useQuestionBankRun'

/** Closures' three Questions: right answers first in each option list. */
const items = topicBankItems({ section: techStack, module: javascript, topic: closures })

function run() {
  return renderHook(() => useQuestionBankRun(items), { wrapper: ProgressProvider }).result
}

describe('A Question Bank run', () => {
  it('locks a Question once answered, with its verdict and which option was right', () => {
    const bank = run()

    act(() => bank.current.choose('Its call stack'))
    act(() => bank.current.choose('Its lexical scope'))

    const question = bank.current.question
    expect(question?.verdict).toBe('wrong')
    expect(question?.optionState('Its lexical scope')).toBe('right')
    expect(question?.optionState('Its call stack')).toBe('wrong')
  })

  it('marks each Question and scores the run once finished', () => {
    const bank = run()

    act(() => bank.current.choose('Its call stack'))
    act(() => bank.current.next())
    expect(bank.current.marks).toEqual(['wrong', 'current', 'upcoming'])

    act(() => bank.current.choose('No'))
    act(() => bank.current.next())
    act(() => bank.current.choose('As long as the function'))
    expect(bank.current.question?.isLast).toBe(true)
    act(() => bank.current.next())

    expect(bank.current.question).toBeNull()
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
    expect(bank.current.question?.item.question.id).toBe('closures-q1')
    expect(bank.current.question?.total).toBe(2)
    act(() => bank.current.choose('Its lexical scope'))

    expect(bank.current.missed.map((i) => i.question.id)).toEqual(['closures-q3'])
  })

  it('keeps the previous score from arrival for the whole run', () => {
    // Answered on an earlier visit.
    const earlier = renderHook(() => useProgress(), { wrapper: ProgressProvider })
    act(() => earlier.result.current.recordResult('closures-q1', true))
    act(() => earlier.result.current.recordResult('closures-q2', false))
    earlier.unmount()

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
