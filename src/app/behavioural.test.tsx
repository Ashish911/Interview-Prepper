import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../test/renderApp'

const storiesOnScreen = () =>
  within(screen.getByRole('region', { name: 'Stories that answer this' }))
    .getAllByRole('article')
    .map((story) => within(story).getByRole('heading').textContent)

describe('Behavioural, when running locally', () => {
  it('appears in the Section picker', () => {
    renderApp('/')

    expect(
      within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('link', { name: /Behavioural/ }),
    ).toBeInTheDocument()
  })

  it('lists its Topics directly, with no Modules', () => {
    renderApp('/behavioural')
    const sidebar = screen.getByRole('navigation', { name: 'Topics' })

    expect(within(sidebar).queryByRole('heading')).not.toBeInTheDocument()
    expect(within(sidebar).getByRole('link', { name: 'Tell me about yourself' })).toHaveAttribute(
      'href',
      '#/behavioural/tell-me-about-yourself/1',
    )
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Your biggest failure' })).toBeInTheDocument()
  })

  it('opens a Behavioural Topic on its first Step', async () => {
    const { user } = renderApp('/behavioural')

    await user.click(within(screen.getByRole('main')).getByRole('link', { name: 'Tell me about yourself' }))

    expect(screen.getByRole('heading', { level: 2, name: 'What they are really asking' })).toBeInTheDocument()
    expect(screen.getByText('Step 1 of 2')).toBeInTheDocument()
  })

  it('shows the Stories that answer a Topic, each in STAR form', () => {
    renderApp('/behavioural/tell-me-about-yourself/1')

    expect(storiesOnScreen()).toEqual(['The database migration', 'The weekend outage'])
    const migration = screen.getByRole('article', { name: 'The database migration' })
    expect(within(migration).getAllByRole('term').map((t) => t.textContent)).toEqual([
      'Situation',
      'Task',
      'Action',
      'Result',
    ])
    expect(within(migration).getAllByRole('definition').map((d) => d.textContent)).toEqual([
      'A legacy database was failing.',
      'I had to move it without downtime.',
      'I ran both databases side by side.',
      'We switched over with zero downtime.',
    ])
  })

  it('shows a Story written once in every Topic it answers', () => {
    const first = renderApp('/behavioural/tell-me-about-yourself/2')
    expect(storiesOnScreen()).toContain('The weekend outage')
    first.unmount()

    renderApp('/behavioural/biggest-failure/1')

    expect(storiesOnScreen()).toEqual(['The weekend outage'])
    expect(screen.getByText('I rolled back and wrote a postmortem.')).toBeInTheDocument()
  })
})

describe('Behavioural on the deployed site (production)', () => {
  it('is absent from the Section picker, with no sign of a hidden Section', () => {
    renderApp('/', { mode: 'production' })

    const picker = screen.getByRole('navigation', { name: 'Sections' })
    expect(within(picker).getAllByRole('link')).toHaveLength(2)
    expect(document.body).not.toHaveTextContent(/Behavioural/i)
  })

  it.each([
    ['the Section', '/behavioural'],
    ['a Topic', '/behavioural/tell-me-about-yourself'],
    ['a Step', '/behavioural/tell-me-about-yourself/2'],
  ])('treats %s as not found', (_, route) => {
    renderApp(route, { mode: 'production' })

    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/Behavioural|Tell me about yourself/i)
  })
})
