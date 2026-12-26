import { describe, expect, it } from 'vitest'
import { closures, fakeCatalogue, javascript, promises, techStack, tellMeAboutYourself } from '../../test/fakeCatalogue'
import { afterTopic, afterTopicBank } from './onward'
import type { Module, Section, TechnicalTopic } from '../catalogue/types'

const behavioural = fakeCatalogue.sections.find((s) => s.id === 'behavioural') as Section
const place = (topic: TechnicalTopic, module: Module = javascript) => ({ section: techStack, module, topic })
/** JavaScript as a Module whose Topics each lead to their own Question Bank (docs/Design, Modules 02–24). */
const banked: Module = { ...javascript, topicBanks: true }

describe('After a Topic’s last Step', () => {
  it('comes the Module’s next Topic, then the Module’s Question Bank', () => {
    expect(afterTopic(place(closures))).toEqual({ to: '/tech-stack/javascript/promises/1', kicker: 'Next topic', label: 'Promises' })
    expect(afterTopic(place(promises))).toEqual({ to: '/tech-stack/javascript/question-bank', kicker: 'Finished', label: 'Start the Question Bank' })
  })

  it('comes the Topic’s own Question Bank, in a Module with Topic banks', () => {
    expect(afterTopic(place(closures, banked))?.to).toBe('/tech-stack/javascript/closures/question-bank')
    expect(afterTopic(place(promises, banked))?.to).toBe('/tech-stack/javascript/promises/question-bank')
  })

  it('comes nothing in a Module with no Questions', () => {
    const quiet = { ...promises, questions: [] }
    expect(afterTopic(place(quiet, { ...javascript, topics: [quiet] }))).toBeUndefined()
  })

  it('comes the Section again, for a Behavioural Topic', () => {
    expect(afterTopic({ section: behavioural, module: null, topic: tellMeAboutYourself })).toEqual({
      to: '/behavioural',
      kicker: 'Finished',
      label: 'Back to Behavioural',
    })
  })
})

describe('After a Topic’s Question Bank', () => {
  it('comes the next Topic, then the Module, in a Module with Topic banks', () => {
    expect(afterTopicBank(place(closures, banked))).toEqual({ to: '/tech-stack/javascript/promises/1', label: 'Next: Promises' })
    expect(afterTopicBank(place(promises, banked))).toEqual({ to: '/tech-stack/javascript', label: 'Back to JavaScript' })
  })

  it('comes nothing in particular elsewhere', () => {
    expect(afterTopicBank(place(closures))).toBeUndefined()
  })
})
