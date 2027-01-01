import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../test/renderApp'

const sidebar = () => screen.getByRole('navigation', { name: 'Topics' })

describe('Sidebar', () => {
  it('lists the current Section’s Modules and the Topics in each as links', () => {
    renderApp('/tech-stack/javascript/promises/1')

    const nav = sidebar()
    expect(within(nav).getByRole('heading', { name: /JavaScript/ })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Closures' })).toHaveAttribute(
      'href',
      '#/tech-stack/javascript/closures/1',
    )
    expect(within(nav).getByRole('link', { name: 'Promises' })).toBeInTheDocument()
    expect(within(nav).queryByText('Caching')).not.toBeInTheDocument()
  })

  it('marks the current Topic', () => {
    renderApp('/tech-stack/javascript/promises/1')

    expect(within(sidebar()).getByRole('link', { name: 'Promises' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('keeps a Topic marked while its Question Bank, its last stop, is open', () => {
    renderApp('/tech-stack/javascript/closures/question-bank')

    const topic = within(sidebar()).getByRole('link', { name: 'Closures' })
    expect(topic).toHaveAttribute('aria-current', 'true')
    expect(topic).not.toHaveAttribute('aria-current', 'page')
  })

  it('marks a Module Question Bank as the current page while it is open', () => {
    renderApp('/tech-stack/javascript/question-bank')

    expect(
      within(sidebar()).getByRole('link', { name: 'JavaScript: Module Question Bank' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  it('moves to another Topic when one is chosen', async () => {
    const { user } = renderApp('/tech-stack/javascript/promises/1')

    await user.click(within(sidebar()).getByRole('link', { name: 'Closures' }))

    expect(screen.getByRole('heading', { name: 'What a closure is' })).toBeInTheDocument()
  })

  it('leaves out Modules and Sections with no Topics', () => {
    renderApp('/tech-stack')

    expect(within(sidebar()).queryByText('Rust')).not.toBeInTheDocument()
    expect(screen.queryByText('Empty Section')).not.toBeInTheDocument()
  })

  it('lists a Section’s Modules on the Section page too, folded, each linking to its page', () => {
    renderApp('/system-design')

    expect(within(sidebar()).getByRole('link', { name: /^Caching,/ })).toHaveAttribute('href', '#/system-design/caching')
    expect(within(sidebar()).getByRole('button', { name: 'Caching Topics' })).toHaveAttribute('aria-expanded', 'false')
    expect(within(sidebar()).queryByRole('link', { name: 'Eviction' })).not.toBeInTheDocument()
  })

  it('unfolds only the Module the open page sits in', () => {
    renderApp('/tech-stack/javascript')

    expect(within(sidebar()).getByRole('link', { name: /^JavaScript,/ })).toHaveAttribute('aria-current', 'page')
    expect(within(sidebar()).getByRole('button', { name: 'JavaScript Topics' })).toHaveAttribute('aria-expanded', 'true')
    expect(within(sidebar()).getByRole('link', { name: 'Closures' })).toBeInTheDocument()
  })
})

describe('Folding the sidebar', () => {
  it('folds a Module’s Topics away and back', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/1')
    const toggle = within(sidebar()).getByRole('button', { name: /JavaScript/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await user.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await waitFor(() => expect(within(sidebar()).queryByRole('link', { name: 'Promises' })).not.toBeInTheDocument())

    await user.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(within(sidebar()).getByRole('link', { name: 'Promises' })).toBeInTheDocument()
  })

  it('hides the whole sidebar and shows it again', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/1')

    await user.click(screen.getByRole('button', { name: 'Hide Topics' }))

    const show = screen.getByRole('button', { name: 'Show Topics' })
    expect(show).toHaveAttribute('aria-expanded', 'false')
    await user.click(show)
    expect(screen.getByRole('button', { name: 'Hide Topics' })).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('Way back to the Section picker', () => {
  it.each([
    ['a Section', '/system-design'],
    ['a Module', '/system-design/caching'],
    ['a Step', '/system-design/caching/eviction/2'],
    ['a not-found page', '/nowhere'],
  ])('is reachable from %s', async (_, route) => {
    const { user } = renderApp(route)

    // The brand leads home, or the not-found page's own link does.
    await user.click(screen.queryAllByRole('link', { name: /All Sections/ })[0] ?? screen.getByRole('link', { name: 'Interview-Prepper' }))

    expect(screen.getByRole('navigation', { name: 'Sections' })).toBeInTheDocument()
  })
})

describe('Breadcrumbs', () => {
  it('lead from a Step back to its Module and Section', async () => {
    const { user } = renderApp('/system-design/caching/eviction/2')
    const main = () => screen.getByRole('main')

    await user.click(within(main()).getByRole('link', { name: 'Caching' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Caching' })).toBeInTheDocument()

    await user.click(within(main()).getByRole('link', { name: 'System Design' }))
    expect(screen.getByRole('heading', { level: 1, name: 'System Design' })).toBeInTheDocument()
  })
})

describe('Deep links', () => {
  it('opens a Topic URL on its first Step', () => {
    renderApp('/system-design/caching/invalidation')

    expect(screen.getByRole('heading', { name: 'Expire with a TTL' })).toBeInTheDocument()
  })

  it('opens a Step URL on that Step', () => {
    renderApp('/tech-stack/javascript/closures/3')

    expect(screen.getByRole('heading', { name: 'Closures and memory' })).toBeInTheDocument()
  })

  it('follows a change to the URL', async () => {
    renderApp('/tech-stack/javascript/closures/1')

    window.location.hash = '/tech-stack/javascript/closures/2'

    expect(await screen.findByRole('heading', { name: 'A counter factory' })).toBeInTheDocument()
  })
})

describe('Not found', () => {
  it.each([
    ['an unknown Section', '/databases'],
    ['an unknown Module', '/tech-stack/java'],
    ['an unknown Topic', '/tech-stack/javascript/generators'],
    ['a Step number past the end', '/tech-stack/javascript/closures/4'],
    ['Step zero', '/tech-stack/javascript/closures/0'],
    ['a Step that is not a number', '/tech-stack/javascript/closures/first'],
    ['a hidden empty Module', '/tech-stack/rust'],
    ['a hidden empty Section', '/empty-section'],
    ['extra segments', '/tech-stack/javascript/closures/1/more'],
    ['a malformed escape', '/tech-stack/%E0'],
  ])('is shown for %s, with a link back', (_, route) => {
    renderApp(route)

    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument()
    expect(within(screen.getByRole('main')).getByRole('link', { name: /All Sections/ })).toHaveAttribute(
      'href',
      '#/',
    )
  })

  it('offers the Section when the Section itself exists', () => {
    renderApp('/tech-stack/javascript/generators')

    expect(within(screen.getByRole('main')).getByRole('link', { name: /Back to Tech Stack/ })).toHaveAttribute(
      'href',
      '#/tech-stack',
    )
  })
})

describe('Section nav', () => {
  it('lists every Section at the top and marks the open one', () => {
    renderApp('/system-design/caching')
    const nav = screen.getByRole('navigation', { name: 'Choose a Section' })

    expect(within(nav).getByRole('link', { name: 'System Design' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Tech Stack' })).not.toHaveAttribute('aria-current')
  })

  it('offers the other technical Section from the sidebar', async () => {
    const { user } = renderApp('/system-design/caching')

    await user.click(within(screen.getByRole('navigation', { name: 'Topics' })).getByRole('link', { name: 'Tech Stack' }))

    expect(window.location.hash).toBe('#/tech-stack')
  })
})
