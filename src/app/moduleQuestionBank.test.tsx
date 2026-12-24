import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { answer, answerAll, currentPrompt, next } from '../../test/questionBank'
import { renderApp } from '../../test/renderApp'

const cachingBank = '/system-design/caching/question-bank'
const javascriptBank = '/tech-stack/javascript/question-bank'

/** Click through a run without answering wrongly, collecting each prompt. */
async function collectPrompts(user: Parameters<typeof answer>[0], answers: string[]) {
  const prompts: (string | null)[] = []
  for (const option of answers) {
    prompts.push(currentPrompt())
    await answer(user, option)
    await next(user)
  }
  return prompts
}

describe('Getting to a Module Question Bank', () => {
  it('is offered in the sidebar', async () => {
    const { user } = renderApp('/system-design/caching/eviction/1')
    const sidebar = screen.getByRole('navigation', { name: 'Topics' })

    await user.click(within(sidebar).getByRole('link', { name: 'Caching: Module Question Bank' }))

    expect(window.location.hash).toBe(`#${cachingBank}`)
    expect(screen.getByRole('heading', { level: 1, name: 'Caching: Question Bank' })).toBeInTheDocument()
  })

  it('is offered on the Module page', () => {
    renderApp('/system-design/caching')

    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'Caching: Module Question Bank' }),
    ).toHaveAttribute('href', `#${cachingBank}`)
  })
})

describe('A Module Question Bank', () => {
  it('pools every Question of the Module’s Topics exactly once', async () => {
    const { user } = renderApp(javascriptBank)

    expect(screen.getByText('Question 1 of 5')).toBeInTheDocument()
    const prompts = await collectPrompts(user, [
      'Its lexical scope',
      'No',
      'As long as the function',
      'Three',
      'A new promise',
    ])

    expect(prompts).toEqual([
      'What does a closure bundle?',
      'Do two counters share a count?',
      'How long do captured variables live?',
      'How many states does a promise have?',
      'What does then return?',
    ])
    expect(screen.getByRole('region', { name: 'Your score' })).toHaveTextContent('5 of 5')
  })

  it('links each Question to the teaching Step in its own Topic', async () => {
    const { user } = renderApp(cachingBank)
    await answerAll(user, ['The least recently used entry'])

    await answer(user, 'Before reading')

    expect(screen.getByRole('link', { name: 'Open the lesson: Evict on write' })).toHaveAttribute(
      'href',
      '#/system-design/caching/invalidation/2',
    )
  })

  it('shares results with the Topic Question Bank, so a miss there is a miss here', async () => {
    const first = renderApp('/system-design/caching/invalidation/question-bank')
    await answer(first.user, 'Before reading')
    first.unmount()

    const { user } = renderApp(cachingBank)
    await user.click(screen.getByRole('button', { name: 'Retry missed (1)' }))

    expect(currentPrompt()).toBe('When do you evict on write?')
  })

  it('shares results with the Topic Question Bank, so a miss here is a miss there', async () => {
    const first = renderApp(cachingBank)
    await answerAll(first.user, ['The newest entry', 'After the source changes'])
    first.unmount()

    const { user } = renderApp('/system-design/caching/eviction/question-bank')
    await user.click(screen.getByRole('button', { name: 'Retry missed (1)' }))

    expect(currentPrompt()).toBe('What does LRU evict?')
  })

  it('retries missed Questions across all its Topics', async () => {
    const { user } = renderApp(javascriptBank)
    await answerAll(user, [
      'Its call stack',
      'No',
      'As long as the function',
      'Two',
      'A new promise',
    ])

    await user.click(screen.getByRole('button', { name: 'Retry missed (2)' }))

    const prompts = await collectPrompts(user, ['Its lexical scope', 'Three'])
    expect(prompts).toEqual(['What does a closure bundle?', 'How many states does a promise have?'])
  })
})

describe('Module Question Bank routes', () => {
  it.each([
    ['an unknown Module', '/system-design/databases/question-bank'],
    ['extra segments', '/system-design/caching/question-bank/more'],
  ])('show not found for %s', (_, route) => {
    renderApp(route)

    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument()
  })
})
