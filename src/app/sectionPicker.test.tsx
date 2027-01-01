import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { fakeCatalogue, promises } from '../../test/fakeCatalogue'
import { renderApp } from '../../test/renderApp'
import type { Catalogue } from '../catalogue/types'

describe('Section picker', () => {
  it('lists the Sections in the catalogue when the site opens', () => {
    renderApp('/')

    const picker = screen.getByRole('navigation', { name: 'Sections' })
    const links = within(picker).getAllByRole('link')
    expect(links.map((link) => within(link).getByRole('heading', { level: 2 }).textContent)).toEqual([
      'Tech Stack',
      'System Design',
      'Behavioural',
    ])
  })

  it('does not offer a link to itself', () => {
    renderApp('/')

    expect(screen.queryByRole('link', { name: /All Sections/ })).not.toBeInTheDocument()
  })

  it('lists a Section’s Modules, not their Topics, when it is chosen', async () => {
    const { user } = renderApp('/')

    await user.click(within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('link', { name: /System Design/ }))

    const main = screen.getByRole('main')
    expect(within(main).getByRole('heading', { level: 1, name: 'System Design' })).toBeInTheDocument()
    const modules = within(main).getByRole('navigation', { name: 'Modules' })
    expect(within(modules).getByRole('link', { name: /Caching/ })).toHaveAttribute('href', '#/system-design/caching')
    expect(within(main).queryByRole('link', { name: /Eviction/ })).not.toBeInTheDocument()
  })

  it('lists a Module’s Topics when it is chosen', async () => {
    const { user } = renderApp('/system-design')

    await user.click(within(screen.getByRole('navigation', { name: 'Modules' })).getByRole('link', { name: /Caching/ }))

    const main = screen.getByRole('main')
    expect(within(main).getByRole('heading', { level: 1, name: 'Caching' })).toBeInTheDocument()
    expect(within(main).getByText('Keeping copies close.')).toBeInTheDocument()
    expect(within(main).getByRole('link', { name: 'Eviction' })).toBeInTheDocument()
    expect(within(main).getByRole('link', { name: /Invalidation/ })).toBeInTheDocument()
    expect(window.location.hash).toBe('#/system-design/caching')
  })

  it('opens a Topic on its first Step', async () => {
    const { user } = renderApp('/system-design/caching')

    await user.click(within(screen.getByRole('main')).getByRole('link', { name: 'Eviction' }))

    expect(screen.getByRole('heading', { name: 'Memory runs out' })).toBeInTheDocument()
    expect(screen.getByText('Something has to go.')).toBeInTheDocument()
    expect(window.location.hash).toBe('#/system-design/caching/eviction/1')
  })

  it('steps on to the next Module from a Module page', async () => {
    const { user } = renderApp('/system-design/caching', { catalogue: withTwoSystemDesignModules })

    await user.click(screen.getByRole('link', { name: 'Next Module: Queues' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Queues' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Next Module/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to all Modules' })).toHaveAttribute('href', '#/system-design')
  })
})

/** The fake catalogue with a second System Design Module after Caching. */
const withTwoSystemDesignModules: Catalogue = {
  ...fakeCatalogue,
  sections: fakeCatalogue.sections.map((section) =>
    section.id === 'system-design' && section.kind === 'technical'
      ? { ...section, modules: [...section.modules, { id: 'queues', title: 'Queues', summary: 'Work, later.', topics: [promises] }] }
      : section,
  ),
}
