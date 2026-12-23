import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FakeScopeVisual } from '../../test/fakeCatalogue'
import { renderApp } from '../../test/renderApp'
import type { Step } from '../catalogue/types'

describe('Step illustrations', () => {
  it('renders a Step’s visual, passing it the current Step and its position', () => {
    renderApp('/tech-stack/javascript/closures/1')

    expect(screen.getByRole('figure', { name: 'Scope chain visual' })).toHaveTextContent(
      'showing What a closure is at 1/3',
    )
  })

  it('renders a Step’s code sample as code, labelled with its language', () => {
    renderApp('/tech-stack/javascript/closures/2')

    const sample = screen.getByRole('group', { name: 'Code sample' })
    expect(sample.closest('.scene')?.querySelector('.st-tag')).toHaveTextContent('JavaScript')
    const lines = [...sample.querySelectorAll('code')].map((line) => line.textContent)
    expect(lines).toEqual(['function makeCounter() {', '  let count = 0', '  return () => ++count', '}'])
    expect(screen.queryByRole('figure', { name: 'Scope chain visual' })).not.toBeInTheDocument()
  })

  it('renders just the heading and explanation when a Step has no illustration', () => {
    renderApp('/tech-stack/javascript/closures/3')

    expect(screen.getByRole('heading', { level: 2, name: 'Closures and memory' })).toBeInTheDocument()
    expect(screen.getByText('Captured variables live as long as the function.')).toBeInTheDocument()
    expect(screen.queryByRole('figure')).not.toBeInTheDocument()
  })

  it('does not let a Step carry both a visual and a code sample', () => {
    const step: Step = {
      id: 'both',
      heading: 'Both',
      explanation: 'Too much.',
      // @ts-expect-error a Step has at most one illustration
      illustration: { kind: 'visual', visual: FakeScopeVisual, language: 'js', source: 'x' },
    }
    expect(step.id).toBe('both')
  })
})

describe('Callouts', () => {
  it('shows a “Watch out” callout apart from the explanation', () => {
    renderApp('/tech-stack/javascript/closures/2')

    expect(screen.getByRole('note', { name: 'Watch out' })).toHaveTextContent(
      'Loops with var share one binding.',
    )
  })

  it('shows a “Key idea” callout', () => {
    renderApp('/tech-stack/javascript/closures/3')

    expect(screen.getByRole('note', { name: 'Key idea' })).toHaveTextContent(
      'Scope is captured, not copied.',
    )
  })

  it('shows no callout when the Step has none', () => {
    renderApp('/tech-stack/javascript/closures/1')

    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })
})
