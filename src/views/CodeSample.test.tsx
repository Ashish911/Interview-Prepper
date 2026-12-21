import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CodeSample } from './CodeSample'

const comments = (container: HTMLElement) =>
  [...container.querySelectorAll('.tok--comment')].map((el) => el.textContent)

describe('Code samples', () => {
  it.each(['yaml', 'dockerfile', 'shell'])('treat # as a comment in %s', (language) => {
    const { container } = render(<CodeSample language={language} source={'replicas: 3 # three pods'} />)

    expect(comments(container)).toEqual(['# three pods'])
  })

  it('leave # alone where it isn’t a comment, such as a JavaScript private field', () => {
    const { container } = render(<CodeSample language="javascript" source={'#balance = 0; // private'} />)

    expect(comments(container)).toEqual(['// private'])
  })
})
