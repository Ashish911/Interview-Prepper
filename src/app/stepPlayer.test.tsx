import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { closures, fakeCatalogue } from '../../test/fakeCatalogue'
import { renderApp, sidebar } from '../../test/renderApp'

const stepHeading = (name: string) => screen.getByRole('heading', { level: 2, name })

describe('Step player navigation', () => {
  it('moves one Step forward and back with Next and Back', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/1')

    await user.click(screen.getByRole('button', { name: /Next/ }))
    expect(stepHeading('A counter factory')).toBeInTheDocument()
    expect(window.location.hash).toBe('#/tech-stack/javascript/closures/2')

    await user.click(screen.getByRole('button', { name: /Back/ }))
    expect(stepHeading('What a closure is')).toBeInTheDocument()
    expect(window.location.hash).toBe('#/tech-stack/javascript/closures/1')
  })

  it('names the next Step on the Next button', () => {
    renderApp('/tech-stack/javascript/closures/1')

    expect(screen.getByRole('button', { name: /Next: A counter factory/ })).toBeInTheDocument()
  })

  it('disables Back on the first Step', () => {
    renderApp('/tech-stack/javascript/closures/1')

    expect(screen.getByRole('button', { name: /Back/ })).toBeDisabled()
  })

  it('moves with the right and left arrow keys', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/1')

    await user.keyboard('{ArrowRight}')
    expect(stepHeading('A counter factory')).toBeInTheDocument()
    await user.keyboard('{ArrowRight}')
    expect(stepHeading('Closures and memory')).toBeInTheDocument()
    expect(window.location.hash).toBe('#/tech-stack/javascript/closures/3')

    await user.keyboard('{ArrowLeft}')
    expect(stepHeading('A counter factory')).toBeInTheDocument()
  })

  it('goes nowhere with the left arrow before the first Step', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/1')

    await user.keyboard('{ArrowLeft}')
    expect(window.location.hash).toBe('#/tech-stack/javascript/closures/1')
  })

  it('stays on the last Step with the right arrow', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/3')

    await user.keyboard('{ArrowRight}')

    expect(window.location.hash).toBe('#/tech-stack/javascript/closures/3')
  })

  it('goes nowhere with the right arrow past the last Step of a Topic with no Question Bank', async () => {
    const { user } = renderApp('/behavioural/tell-me-about-yourself/2', { mode: 'development' })

    await user.keyboard('{ArrowRight}')
    expect(window.location.hash).toBe('#/behavioural/tell-me-about-yourself/2')
  })

  it('shows “Step N of M” and keeps it up to date', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/1')

    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Next/ }))
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument()
  })

  it('jumps to a Step chosen from the Step list', async () => {
    const { user } = renderApp('/tech-stack/javascript/closures/1')
    const stepList = screen.getByRole('navigation', { name: 'Steps' })

    expect(within(stepList).getAllByRole('link').map((link) => link.textContent)).toEqual([
      '1What a closure is',
      '2A counter factory',
      '3Closures and memory',
    ])
    await user.click(within(stepList).getByRole('link', { name: /Closures and memory/ }))

    expect(stepHeading('Closures and memory')).toBeInTheDocument()
    expect(within(stepList).getByRole('link', { name: /Closures and memory/ })).toHaveAttribute(
      'aria-current',
      'step',
    )
  })

  it('renders any Topic’s Steps from the catalogue', () => {
    renderApp('/system-design/caching/invalidation/2')

    expect(stepHeading('Evict on write')).toBeInTheDocument()
    expect(screen.getByText('Drop the copy when the source changes.')).toBeInTheDocument()
    expect(screen.getByText('Step 2 of 2')).toBeInTheDocument()
  })
})

describe('A Step whose picture fails to draw', () => {
  it('keeps the rest of the page, with a note where the picture was, until the next Step', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const Broken = () => {
      throw new Error('broken frame')
    }
    const [first, ...rest] = closures.steps
    const broken = { ...closures, steps: [{ ...first, illustration: { kind: 'visual' as const, visual: Broken } }, ...rest] }
    const catalogue = {
      ...fakeCatalogue,
      sections: fakeCatalogue.sections.map((section) =>
        section.kind === 'technical'
          ? { ...section, modules: section.modules.map((m) => ({ ...m, topics: m.topics.map((t) => (t.id === 'closures' ? broken : t)) })) }
          : section,
      ),
    }

    const { user } = renderApp('/tech-stack/javascript/closures/1', { catalogue })

    expect(screen.getByText('This picture failed to draw.')).toBeInTheDocument()
    expect(stepHeading('What a closure is')).toBeInTheDocument()
    expect(sidebar()).toBeInTheDocument()

    await user.keyboard('{ArrowRight}')
    expect(stepHeading('A counter factory')).toBeInTheDocument()
    expect(screen.queryByText('This picture failed to draw.')).not.toBeInTheDocument()
  })
})
