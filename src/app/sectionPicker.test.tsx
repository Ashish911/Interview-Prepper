import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../test/renderApp'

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

  it('lists a Section’s Modules and their Topics when it is chosen', async () => {
    const { user } = renderApp('/')

    await user.click(screen.getByRole('link', { name: /System Design/ }))

    const main = screen.getByRole('main')
    expect(within(main).getByRole('heading', { level: 1, name: 'System Design' })).toBeInTheDocument()
    expect(within(main).getByRole('heading', { name: 'Caching' })).toBeInTheDocument()
    expect(within(main).getByRole('link', { name: /Eviction/ })).toBeInTheDocument()
    expect(within(main).getByRole('link', { name: /Invalidation/ })).toBeInTheDocument()
  })

  it('opens a Topic on its first Step', async () => {
    const { user } = renderApp('/system-design')

    await user.click(within(screen.getByRole('main')).getByRole('link', { name: /Eviction/ }))

    expect(screen.getByRole('heading', { name: 'Memory runs out' })).toBeInTheDocument()
    expect(screen.getByText('Something has to go.')).toBeInTheDocument()
    expect(window.location.hash).toBe('#/system-design/caching/eviction/1')
  })
})
