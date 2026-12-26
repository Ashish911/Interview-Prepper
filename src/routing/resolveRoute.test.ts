import { describe, expect, it } from 'vitest'
import { fakeCatalogue } from '../../test/fakeCatalogue'
import { resolveRoute, type View } from './resolveRoute'

/** What a path resolved to, in a word or two: the kind, and a Step's Topic and number. */
function summary(view: View) {
  if (view.kind === 'step') return `step ${view.place.topic.id} ${view.index + 1}`
  if (view.kind === 'not-found') return `not found in ${view.section?.id ?? 'no Section'}`
  return view.kind
}

describe('Resolving a path', () => {
  it.each([
    ['/', 'picker'],
    ['/tech-stack', 'section'],
    ['/tech-stack/javascript', 'module'],
    ['/tech-stack/javascript/closures', 'step closures 1'],
    ['/tech-stack/javascript/closures/2', 'step closures 2'],
    ['/tech-stack/javascript/closures/question-bank', 'topic-bank'],
    ['/tech-stack/javascript/question-bank', 'module-bank'],
    ['/behavioural', 'section'],
    ['/behavioural/tell-me-about-yourself/2', 'step tell-me-about-yourself 2'],
    // Ids are matched once decoded.
    ['/tech-stack/java%73cript', 'module'],
  ])('resolves %s to %s', (path, expected) => {
    expect(summary(resolveRoute(fakeCatalogue, path))).toBe(expected)
  })

  it.each([
    ['/nowhere', 'not found in no Section'],
    ['/tech-stack/%E0', 'not found in no Section'],
    ['/tech-stack/nowhere', 'not found in tech-stack'],
    ['/tech-stack/javascript/nowhere', 'not found in tech-stack'],
    ['/tech-stack/javascript/closures/0', 'not found in tech-stack'],
    ['/tech-stack/javascript/closures/01', 'not found in tech-stack'],
    ['/tech-stack/javascript/closures/4', 'not found in tech-stack'],
    ['/tech-stack/javascript/closures/2/more', 'not found in tech-stack'],
    ['/tech-stack/javascript/question-bank/more', 'not found in tech-stack'],
    // A Module with no Questions has no bank.
    ['/tech-stack/rust/question-bank', 'not found in tech-stack'],
    // Behavioural Topics have no Questions, so no bank, and no Steps past their last.
    ['/behavioural/tell-me-about-yourself/question-bank', 'not found in behavioural'],
    ['/behavioural/tell-me-about-yourself/1/more', 'not found in behavioural'],
  ])('finds nothing at %s, %s', (path, expected) => {
    expect(summary(resolveRoute(fakeCatalogue, path))).toBe(expected)
  })
})
