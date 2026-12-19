import { describe, expect, it } from 'vitest'
import { closures, fakeCatalogue, javascript, promises } from '../../test/fakeCatalogue'
import { openPageOf } from './openPage'
import { resolveRoute } from './resolveRoute'

const openPageAt = (path: string) => openPageOf(resolveRoute(fakeCatalogue, path))

describe('The open page', () => {
  it('is the picker, with no Section and no Topic', () => {
    const page = openPageAt('/')

    expect(page.isPicker).toBe(true)
    expect(page.section).toBeNull()
    expect(page.topic(closures)).toBeNull()
  })

  it('is a Topic’s Steps on a Step, in that Topic’s Section', () => {
    const page = openPageAt('/tech-stack/javascript/closures/2')

    expect(page.isPicker).toBe(false)
    expect(page.section?.id).toBe('tech-stack')
    expect(page.topic(closures)).toBe('steps')
    expect(page.topic(promises)).toBeNull()
  })

  it('is a Topic’s Question Bank, not its Steps, on that bank', () => {
    const page = openPageAt('/tech-stack/javascript/closures/question-bank')

    expect(page.topic(closures)).toBe('bank')
    expect(page.isModuleBank(javascript)).toBe(false)
  })

  it('is a Module’s Question Bank, with no Topic open', () => {
    const page = openPageAt('/tech-stack/javascript/question-bank')

    expect(page.section?.id).toBe('tech-stack')
    expect(page.isModuleBank(javascript)).toBe(true)
    expect(page.topic(closures)).toBeNull()
  })

  it('is a Module’s own page, with no Topic open', () => {
    const page = openPageAt('/tech-stack/javascript')

    expect(page.section?.id).toBe('tech-stack')
    expect(page.module?.id).toBe('javascript')
    expect(page.isModulePage(javascript)).toBe(true)
    expect(page.isModuleBank(javascript)).toBe(false)
    expect(page.topic(closures)).toBeNull()
  })

  it('sits in the Module of the Topic on screen', () => {
    expect(openPageAt('/tech-stack/javascript/closures/2').module?.id).toBe('javascript')
    expect(openPageAt('/tech-stack').module).toBeNull()
  })

  it('keeps the Section of a page not found inside it', () => {
    const page = openPageAt('/tech-stack/javascript/no-such-topic')

    expect(page.section?.id).toBe('tech-stack')
    expect(page.topic(closures)).toBeNull()
  })
})
