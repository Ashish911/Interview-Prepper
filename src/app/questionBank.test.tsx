import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { answer, answerAll, currentPrompt, next } from '../../test/questionBank'
import { renderApp } from '../../test/renderApp'

const closuresBank = '/tech-stack/javascript/closures/question-bank'

describe('Getting to a Topic’s Question Bank', () => {
  it('is offered on the last Step of a technical Topic', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/3')
    const panel = screen.getByRole('region', { name: 'Closures and memory' })

    await user.click(within(panel).getByRole('link', { name: /Start the Question Bank/ }))

    expect(window.location.hash).toBe(`#${closuresBank}`)
    expect(screen.getByRole('heading', { level: 1, name: 'Closures: Question Bank' })).toBeInTheDocument()
  })

  it('is not offered before the last Step', () => {
    renderApp('/tech-stack/javascript/closures/2')
    const panel = screen.getByRole('region', { name: 'A counter factory' })

    expect(within(panel).queryByRole('link', { name: /Question Bank/ })).not.toBeInTheDocument()
  })

  it('is the last stop in the Step list of each technical Topic', async () => {
    const { user } = renderApp('/system-design/caching/invalidation/1')
    const stepList = screen.getByRole('navigation', { name: 'Steps' })

    await user.click(within(stepList).getByRole('link', { name: 'Question Bank' }))

    expect(currentPrompt()).toBe('When do you evict on write?')
    expect(within(screen.getByRole('navigation', { name: 'Steps' })).getByRole('link', { name: 'Question Bank' })).toHaveAttribute(
      'aria-current',
      'step',
    )
  })
})

describe('Answering a Question', () => {
  it('shows one Question at a time, starting with the first', () => {
    renderApp(closuresBank)

    expect(screen.getByText('Question 1 of 3')).toBeInTheDocument()
    expect(currentPrompt()).toBe('What does a closure bundle?')
    expect(screen.getByRole('button', { name: 'Its lexical scope' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Its call stack' })).toBeEnabled()
  })

  it('locks the Question and says when the answer is right, with the explanation', async () => {
    const { user } = renderApp(closuresBank)

    await answer(user, 'Its lexical scope')

    expect(screen.getByRole('button', { name: 'Its lexical scope' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Its call stack' })).toBeDisabled()
    const feedback = screen.getByRole('status')
    expect(feedback).toHaveTextContent('Correct')
    expect(feedback).toHaveTextContent('Because Its lexical scope is right for closures-q1.')
  })

  it('says when the answer is wrong and shows the right one', async () => {
    const { user } = renderApp(closuresBank)

    await answer(user, 'Its call stack')

    const feedback = screen.getByRole('status')
    expect(feedback).toHaveTextContent('Not quite')
    expect(feedback).toHaveTextContent('The answer is: Its lexical scope')
    expect(feedback).toHaveTextContent('Because Its lexical scope is right for closures-q1.')
  })

  it('links to the exact Step that teaches the Question', async () => {
    const { user } = renderApp(closuresBank)
    await answer(user, 'Its lexical scope')
    await next(user)
    await answer(user, 'Yes')

    await user.click(screen.getByRole('link', { name: 'Revise this Step: A counter factory' }))

    expect(window.location.hash).toBe('#/tech-stack/javascript/closures/2')
    expect(screen.getByRole('heading', { level: 2, name: 'A counter factory' })).toBeInTheDocument()
  })

  it('moves on only after the Question is answered', async () => {
    const { user } = renderApp(closuresBank)
    expect(screen.queryByRole('button', { name: /Next Question/ })).not.toBeInTheDocument()

    await answer(user, 'Its lexical scope')
    await next(user)

    expect(screen.getByText('Question 2 of 3')).toBeInTheDocument()
    expect(currentPrompt()).toBe('Do two counters share a count?')
  })
})

describe('The end of a Question Bank', () => {
  it('shows the score', async () => {
    const { user } = renderApp(closuresBank)

    await answerAll(user, ['Its lexical scope', 'Yes', 'As long as the function'])

    expect(screen.getByRole('heading', { level: 2, name: 'Your score' })).toBeInTheDocument()
    expect(screen.getByText('2/3')).toBeInTheDocument()
  })

  it('restarts the whole bank with “Retake all”', async () => {
    const { user } = renderApp(closuresBank)
    await answerAll(user, ['Its lexical scope', 'Yes', 'As long as the function'])

    await user.click(screen.getByRole('button', { name: /Retake all/ }))

    expect(screen.getByText('Question 1 of 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Its lexical scope' })).toBeEnabled()
  })

  it('does not move between Steps with the arrow keys', async () => {
    const { user } = renderApp(closuresBank)

    await user.keyboard('{ArrowLeft}')

    expect(window.location.hash).toBe(`#${closuresBank}`)
  })
})

describe('Behavioural Topics', () => {
  it('end without offering a Question Bank', () => {
    renderApp('/behavioural/tell-me-about-yourself/2')
    const panel = screen.getByRole('region', { name: 'Pitfalls' })

    expect(within(panel).queryByRole('link', { name: /Question Bank/ })).not.toBeInTheDocument()
    expect(within(panel).getByRole('link', { name: /Back to Behavioural/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Question Bank/ })).not.toBeInTheDocument()
  })

  it('have no Question Bank route', () => {
    renderApp('/behavioural/tell-me-about-yourself/question-bank')

    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument()
  })
})

describe('Question Bank routes', () => {
  it('show not found for an unknown Topic', () => {
    renderApp('/tech-stack/javascript/generators/question-bank')

    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument()
  })
})
