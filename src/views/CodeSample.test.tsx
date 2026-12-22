import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { CodeLanguage } from '../catalogue/types'
import { CodeSample } from './CodeSample'

const tokens = (container: HTMLElement, kind: string) =>
  [...container.querySelectorAll(`.tok--${kind}`)].map((el) => el.textContent)

const sample = (language: CodeLanguage, source: string) =>
  render(<CodeSample language={language} source={source} />).container

describe('Code samples', () => {
  it.each<CodeLanguage>(['yaml', 'dockerfile', 'shell'])('treat # as a comment in %s', (language) => {
    expect(tokens(sample(language, 'replicas: 3 # three pods'), 'comment')).toEqual(['# three pods'])
  })

  it('leave # alone where it isn’t a comment, such as a JavaScript private field', () => {
    expect(tokens(sample('javascript', '#balance = 0; // private'), 'comment')).toEqual(['// private'])
  })

  it('treat # as a comment only at the start of a line or after a space', () => {
    expect(tokens(sample('yaml', 'docs: https://app.dev/#/help # the help page'), 'comment')).toEqual([
      '# the help page',
    ])
  })

  it.each<CodeLanguage>(['yaml', 'shell', 'http'])('leave // alone in %s, where it starts no comment', (language) => {
    expect(tokens(sample(language, 'url: jdbc:postgresql://db:5432/shop'), 'comment')).toEqual([])
  })

  it.each<CodeLanguage>(['sql', 'lua'])('treat -- as a comment in %s', (language) => {
    expect(tokens(sample(language, 'x = 1 -- one'), 'comment')).toEqual(['-- one'])
  })

  it('highlight only the keywords of the sample’s own language', () => {
    expect(tokens(sample('javascript', 'for (const k in o) {}'), 'keyword')).toEqual(['for', 'const', 'in'])
    expect(tokens(sample('sql', 'SELECT id FROM orders'), 'keyword')).toEqual(['SELECT', 'FROM'])
    expect(tokens(sample('yaml', 'public: true'), 'keyword')).toEqual(['true'])
  })

  it('show plain text as prose, with no keywords, strings or comments', () => {
    const container = sample('text', 'don’t do this for 300 users in flight // or that')

    expect(tokens(container, 'keyword')).toEqual([])
    expect(tokens(container, 'comment')).toEqual([])
    expect(tokens(container, 'number')).toEqual(['300'])
  })
})
