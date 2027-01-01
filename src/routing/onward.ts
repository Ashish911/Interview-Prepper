import { hasTopicBank, nextTopic } from '../catalogue/places'
import { hasQuestions } from '../catalogue/questionBanks'
import type { TopicPlace } from '../catalogue/types'
import { moduleBankPath, modulePath, sectionPath, stepPath, topicBankPath } from './paths'

/** A way on from a finished Topic or Question Bank: where it goes, and what the button says. */
export interface Onward {
  readonly to: string
  readonly label: string
  /** The small line over the label, e.g. "Next topic". */
  readonly kicker?: string
}

/**
 * Where a Topic's last Step leads (docs/Design): its own Question Bank in a
 * Module with Topic banks, otherwise the Module's next Topic, then the
 * Module's Question Bank; a Behavioural Topic leads back to its Section.
 */
export function afterTopic(place: TopicPlace): Onward | undefined {
  const { section, module, topic } = place
  if (!module) return topic.kind === 'behavioural' ? { to: sectionPath(section), kicker: 'Finished', label: `Back to ${section.title}` } : undefined
  if (hasTopicBank(place)) return { to: topicBankPath(place), kicker: 'Finished', label: 'Start the Question Bank' }
  const next = nextTopicPath(place)
  if (next) return { to: next.to, kicker: 'Next topic', label: next.topic.title }
  return hasQuestions(module) ? { to: moduleBankPath(section, module), kicker: 'Finished', label: 'Start the Question Bank' } : undefined
}

/** In a Module with Topic banks, a Topic's bank leads on to the next Topic, or back to the Module. */
export function afterTopicBank(place: TopicPlace): Onward | undefined {
  const { section, module } = place
  if (!module || !hasTopicBank(place)) return undefined
  const next = nextTopicPath(place)
  return next ? { to: next.to, label: `Next: ${next.topic.title}` } : { to: modulePath(section, module), label: `Back to ${module.title}` }
}

/** The Module's next Topic, and the way to its first Step. */
function nextTopicPath(place: TopicPlace) {
  const topic = nextTopic(place)
  return topic && { topic, to: stepPath({ ...place, topic }, 1) }
}
