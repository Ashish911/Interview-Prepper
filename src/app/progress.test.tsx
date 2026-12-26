import { act, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { closures, fakeCatalogue, promises } from '../../test/fakeCatalogue'
import { renderApp } from '../../test/renderApp'
import type { Catalogue, TechnicalTopic } from '../catalogue/types'

const sidebar = () => screen.getByRole('navigation', { name: 'Topics' })
/** A Topic's own link in the sidebar, whether or not it is marked completed. */
const topicLink = (title: string) =>
  within(sidebar()).getByRole('link', { name: new RegExp(`^${title}( \\(completed\\))?$`) })
const moduleHeading = (name: RegExp) => within(sidebar()).getByRole('heading', { name })

/** The fake catalogue with JavaScript's Topics replaced. */
function withJavaScriptTopics(topics: TechnicalTopic[]): Catalogue {
  return {
    ...fakeCatalogue,
    sections: fakeCatalogue.sections.map((section) =>
      section.id === 'tech-stack' && section.kind === 'technical'
        ? { ...section, modules: [{ id: 'javascript', title: 'JavaScript', summary: 'The language of the web.', topics }] }
        : section,
    ),
  }
}

describe('Step progress', () => {
  it('shows how far the learner got in each Topic', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/1')
    await user.keyboard('{ArrowRight}')
    await user.keyboard('{ArrowLeft}')

    await user.click(within(screen.getByRole('main')).getByRole('link', { name: 'JavaScript' }))

    const card = screen.getByRole('article', { name: 'Closures' })
    expect(within(card).getByText('3 Steps, 2 of 3 Steps seen')).toBeInTheDocument()
  })

  it('offers to continue a started Topic from the furthest Step reached', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/1')
    await user.keyboard('{ArrowRight}')
    await user.keyboard('{ArrowLeft}')

    await user.click(within(screen.getByRole('main')).getByRole('link', { name: 'JavaScript' }))

    const card = screen.getByRole('article', { name: 'Closures' })
    expect(within(card).getByRole('link', { name: 'Continue Closures at Step 2' })).toHaveAttribute(
      'href',
      '#/tech-stack/javascript/closures/2',
    )
    // The Topic itself still opens on its first Step.
    expect(within(card).getByRole('link', { name: 'Closures' })).toHaveAttribute(
      'href',
      '#/tech-stack/javascript/closures/1',
    )
    const unstarted = within(screen.getByRole('article', { name: 'Promises' })).getByRole('link', { name: 'Promises' })
    expect(unstarted).toHaveAccessibleDescription(/Start/)
  })

  it('offers to start, not continue, a Topic only seen at its first Step', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/1')

    await user.click(within(screen.getByRole('main')).getByRole('link', { name: 'JavaScript' }))

    const card = screen.getByRole('article', { name: 'Closures' })
    expect(within(card).getByText('3 Steps, 1 of 3 Steps seen')).toBeInTheDocument()
    expect(within(card).queryByRole('link', { name: /Continue/ })).not.toBeInTheDocument()
    expect(within(card).getByRole('link', { name: 'Closures' })).toHaveAccessibleDescription(/Start/)
  })

  it('offers to review a completed Topic from its first Step', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/3')

    await user.click(within(screen.getByRole('main')).getByRole('link', { name: 'JavaScript' }))

    const link = within(screen.getByRole('article', { name: 'Closures' })).getByRole('link', { name: 'Closures' })
    expect(link).toHaveAccessibleDescription(/Review/)
    expect(link).toHaveAttribute('href', '#/tech-stack/javascript/closures/1')
  })

  it('marks a Topic complete in the sidebar once its last Step is reached', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/2')
    expect(topicLink('Closures')).not.toHaveAccessibleName(/completed/)

    await user.keyboard('{ArrowRight}')

    expect(topicLink('Closures')).toHaveAccessibleName('Closures (completed)')
  })

  it('shows each Module’s completed/total Topics', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/1')
    expect(moduleHeading(/JavaScript/)).toHaveTextContent('0/2')

    await user.click(within(screen.getByRole('navigation', { name: 'Steps' })).getByRole('link', { name: /Closures and memory/ }))

    expect(moduleHeading(/JavaScript/)).toHaveTextContent('1/2')
  })

  it('shows how many of the Section’s Topics are completed', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/2')
    expect(sidebar()).toHaveTextContent('0 of 2 Topics completed')

    await user.keyboard('{ArrowRight}')

    expect(sidebar()).toHaveTextContent('1 of 2 Topics completed')
  })

  it('still shows progress after the app is reloaded', async () => {
    const { user, remount } = renderApp('/tech-stack/javascript/closures/2')
    await user.keyboard('{ArrowRight}')

    remount()

    expect(topicLink('Closures')).toHaveAccessibleName('Closures (completed)')
    expect(moduleHeading(/JavaScript/)).toHaveTextContent('1/2')
  })

  it('clears all progress when reset', async () => {
    const { user, remount } = renderApp('/tech-stack/javascript/closures/3')
    expect(moduleHeading(/JavaScript/)).toHaveTextContent('1/2')

    await user.click(screen.getByRole('button', { name: 'Reset progress' }))
    await user.click(screen.getByRole('button', { name: 'Yes, reset' }))

    expect(moduleHeading(/JavaScript/)).toHaveTextContent('0/2')
    // Leaving the current Step page alone: it isn't re-recorded until the learner moves.
    window.location.hash = '/tech-stack'
    remount()
    expect(moduleHeading(/JavaScript/)).toHaveTextContent('0/2')
  })

  it('keeps progress when the reset is cancelled', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/3')

    await user.click(screen.getByRole('button', { name: 'Reset progress' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(moduleHeading(/JavaScript/)).toHaveTextContent('1/2')
  })

  it("clears only its own Module from a Module page's reset", async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/3')
    window.location.hash = '/system-design/caching/eviction/2'
    await screen.findByRole('heading', { level: 2, name: 'Least recently used' })
    window.location.hash = '/system-design/caching'
    const main = within(await screen.findByRole('main'))
    expect(await main.findByText('1 of 2 Topics completed')).toBeInTheDocument()

    await user.click(main.getByRole('button', { name: 'Reset progress' }))
    await user.click(main.getByRole('button', { name: 'Press again to clear Caching' }))

    expect(main.getByText('0 of 2 Topics completed')).toBeInTheDocument()
    window.location.hash = '/tech-stack'
    expect(await within(sidebar()).findByRole('heading', { name: /JavaScript/ })).toHaveTextContent('1/2')
  })
})

describe('Progress when storage misbehaves', () => {
  it('renders and navigates normally when storage throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    const { user } = renderApp('/tech-stack/javascript/closures/2')

    await user.keyboard('{ArrowRight}')

    expect(screen.getByRole('heading', { level: 2, name: 'Closures and memory' })).toBeInTheDocument()
    // Progress still works for this visit; it just isn't remembered.
    expect(topicLink('Closures')).toHaveAccessibleName('Closures (completed)')
  })

  it('renders normally when localStorage itself cannot be reached', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError')
    })

    renderApp('/tech-stack/javascript/closures/3')

    expect(topicLink('Closures')).toHaveAccessibleName('Closures (completed)')
  })

  it('ignores malformed stored data', async () => {
    const { remount } = renderApp('/tech-stack/javascript/closures/3')
    window.location.hash = '/tech-stack'
    for (const key of Object.keys(window.localStorage)) window.localStorage.setItem(key, '{not json')

    remount()

    expect(moduleHeading(/JavaScript/)).toHaveTextContent('0/2')
  })

  it('ignores stored data from another version', async () => {
    const { remount } = renderApp('/tech-stack/javascript/closures/3')
    window.location.hash = '/tech-stack'
    for (const key of Object.keys(window.localStorage)) {
      const stored = JSON.parse(window.localStorage.getItem(key) ?? '{}')
      window.localStorage.setItem(key, JSON.stringify({ ...stored, version: 999 }))
    }

    remount()

    expect(moduleHeading(/JavaScript/)).toHaveTextContent('0/2')
  })

  it('drops only a malformed entry, keeping the rest', () => {
    const first = renderApp('/tech-stack/javascript/closures/3')
    first.unmount()
    for (const key of Object.keys(window.localStorage)) {
      const stored = JSON.parse(window.localStorage.getItem(key) ?? '{}')
      window.localStorage.setItem(key, JSON.stringify({ ...stored, steps: { ...stored.steps, promises: 42 } }))
    }

    renderApp('/tech-stack/javascript')

    expect(moduleHeading(/JavaScript/)).toHaveTextContent('1/2')
  })

  it('picks up progress saved in another tab', () => {
    const first = renderApp('/tech-stack/javascript/closures/3')
    first.unmount()
    const saved = Object.entries(window.localStorage)
    window.localStorage.clear()
    renderApp('/tech-stack/javascript')
    expect(moduleHeading(/JavaScript/)).toHaveTextContent('0/2')

    // Another tab saves, and the browser tells this one.
    act(() => {
      for (const [key, value] of saved) {
        window.localStorage.setItem(key, value)
        window.dispatchEvent(new StorageEvent('storage', { key }))
      }
    })

    expect(moduleHeading(/JavaScript/)).toHaveTextContent('1/2')
  })

  it('ignores stored progress for Topics no longer in the catalogue', () => {
    const first = renderApp('/tech-stack/javascript/promises/2')
    first.unmount()

    renderApp('/tech-stack', { catalogue: withJavaScriptTopics([closures]) })

    expect(moduleHeading(/JavaScript/)).toHaveTextContent('0/1')
  })

  it('ignores stored progress for Steps no longer in the Topic', () => {
    const first = renderApp('/tech-stack/javascript/promises/2')
    first.unmount()
    const rewritten: TechnicalTopic = {
      ...promises,
      steps: [
        { id: 'states', heading: 'Three states', explanation: 'Pending, fulfilled, rejected.' },
        { id: 'async-await', heading: 'Async and await', explanation: 'Sugar over then.' },
      ],
    }

    renderApp('/tech-stack/javascript', { catalogue: withJavaScriptTopics([closures, rewritten]) })

    expect(topicLink('Promises')).toHaveAccessibleName('Promises')
    expect(within(screen.getByRole('article', { name: 'Promises' })).getByText(/, not started$/)).toBeInTheDocument()
  })
})
