import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { closures, fakeCatalogue } from '../../test/fakeCatalogue'
import { answer, answerAll, currentPrompt } from '../../test/questionBank'
import { renderApp } from '../../test/renderApp'
import type { Catalogue } from '../catalogue/types'

const closuresBank = '/tech-stack/javascript/closures/question-bank'
// Closures: q1 "What does a closure bundle?", q2 "Do two counters share a count?",
// q3 "How long do captured variables live?". Right answers first.
const RIGHT = ['Its lexical scope', 'No', 'As long as the function']

const retryMissed = () => screen.queryByRole('button', { name: /Retry missed/ })

describe('Retry missed', () => {
  it('runs exactly the Questions whose latest result is wrong', async () => {
    const { user } = renderApp(closuresBank)
    await answerAll(user, ['Its lexical scope', 'Yes', 'Until the outer call returns'])

    await user.click(screen.getByRole('button', { name: 'Retry missed (2)' }))

    expect(screen.getByText('Question 1 of 2')).toBeInTheDocument()
    expect(currentPrompt()).toBe('Do two counters share a count?')
    await answerAll(user, ['No'])
    expect(currentPrompt()).toBe('How long do captured variables live?')
  })

  it('drops a Question once it is answered right in a retry', async () => {
    const { user } = renderApp(closuresBank)
    await answerAll(user, ['Its lexical scope', 'Yes', 'Until the outer call returns'])
    await user.click(screen.getByRole('button', { name: 'Retry missed (2)' }))

    await answerAll(user, ['No', 'Until the outer call returns'])

    expect(screen.getByRole('region', { name: 'Your score' })).toHaveTextContent('1 of 2')
    await user.click(screen.getByRole('button', { name: 'Retry missed (1)' }))
    expect(screen.getByText('Question 1 of 1')).toBeInTheDocument()
    expect(currentPrompt()).toBe('How long do captured variables live?')
  })

  it('is not offered when nothing was missed', async () => {
    const { user } = renderApp(closuresBank)

    await answerAll(user, RIGHT)

    expect(retryMissed()).not.toBeInTheDocument()
    expect(screen.getByText(/Nothing missed/)).toBeInTheDocument()
  })

  it('remembers what was missed after the app is reloaded', async () => {
    const { user, remount } = renderApp(closuresBank)
    await answer(user, 'Its call stack')

    remount()

    await user.click(screen.getByRole('button', { name: 'Retry missed (1)' }))
    expect(screen.getByText('Question 1 of 1')).toBeInTheDocument()
    expect(currentPrompt()).toBe('What does a closure bundle?')
  })
})

describe('Previous score', () => {
  it('is shown when the learner comes back to a Topic’s Question Bank', async () => {
    const { user, remount } = renderApp(closuresBank)
    await answerAll(user, ['Its lexical scope', 'Yes', 'As long as the function'])

    remount()

    expect(screen.getByText('Previous score: 2 of 3')).toBeInTheDocument()
  })

  it('is not shown before any Question has been answered', () => {
    renderApp(closuresBank)

    expect(screen.queryByText(/Previous score/)).not.toBeInTheDocument()
    expect(retryMissed()).not.toBeInTheDocument()
  })

  it('is cleared, with every result, by reset progress', async () => {
    const { user, remount } = renderApp(closuresBank)
    await answer(user, 'Its call stack')
    await user.click(screen.getByRole('button', { name: 'Reset progress' }))
    await user.click(screen.getByRole('button', { name: 'Yes, reset' }))

    remount()

    expect(screen.queryByText(/Previous score/)).not.toBeInTheDocument()
    expect(retryMissed()).not.toBeInTheDocument()
  })

  it('ignores results for Questions no longer in the catalogue', async () => {
    const first = renderApp(closuresBank)
    await answer(first.user, 'Its call stack')
    first.unmount()
    const withoutQ1: Catalogue = {
      ...fakeCatalogue,
      sections: fakeCatalogue.sections.map((section) =>
        section.id === 'tech-stack' && section.kind === 'technical'
          ? {
              ...section,
              modules: [
                {
                  id: 'javascript',
                  title: 'JavaScript',
                  summary: 'The language of the web.',
                  topics: [{ ...closures, questions: closures.questions.slice(1) }],
                },
              ],
            }
          : section,
      ),
    }

    renderApp(closuresBank, { catalogue: withoutQ1 })

    expect(screen.queryByText(/Previous score/)).not.toBeInTheDocument()
    expect(retryMissed()).not.toBeInTheDocument()
  })
})
