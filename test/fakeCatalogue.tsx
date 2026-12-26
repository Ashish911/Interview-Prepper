import type {
  BehaviouralTopic,
  Catalogue,
  Module,
  Question,
  TechnicalSection,
  TechnicalTopic,
  VisualProps,
} from '../src/catalogue/types'

/** A stand-in visual that shows what it was given, so tests can see the props. */
export function FakeScopeVisual({ step, index, total }: VisualProps) {
  return (
    <figure aria-label="Scope chain visual">
      showing {step.heading} at {index + 1}/{total}
    </figure>
  )
}

function question(
  id: string,
  stepId: string,
  prompt: string,
  answer: string,
  wrong: string,
): Question {
  return {
    id,
    prompt,
    options: [answer, wrong],
    answer,
    explanation: `Because ${answer} is right for ${id}.`,
    stepId,
  }
}

export const closures: TechnicalTopic = {
  kind: 'technical',
  id: 'closures',
  title: 'Closures',
  summary: 'Functions that remember where they were made.',
  steps: [
    {
      id: 'what',
      heading: 'What a closure is',
      explanation: 'A function bundled with its lexical scope.',
      illustration: { kind: 'visual', visual: FakeScopeVisual },
    },
    {
      id: 'counter',
      heading: 'A counter factory',
      explanation: 'Each call gets its own private count.',
      callout: { kind: 'watch-out', text: 'Loops with var share one binding.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: 'function makeCounter() {\n  let count = 0\n  return () => ++count\n}',
      },
    },
    {
      id: 'memory',
      heading: 'Closures and memory',
      explanation: 'Captured variables live as long as the function.',
      callout: { kind: 'key-idea', text: 'Scope is captured, not copied.' },
    },
  ],
  questions: [
    question('closures-q1', 'what', 'What does a closure bundle?', 'Its lexical scope', 'Its call stack'),
    question('closures-q2', 'counter', 'Do two counters share a count?', 'No', 'Yes'),
    question('closures-q3', 'memory', 'How long do captured variables live?', 'As long as the function', 'Until the outer call returns'),
  ],
}

export const promises: TechnicalTopic = {
  kind: 'technical',
  id: 'promises',
  title: 'Promises',
  summary: 'A value that arrives later.',
  steps: [
    { id: 'states', heading: 'Three states', explanation: 'Pending, fulfilled, rejected.' },
    { id: 'chaining', heading: 'Chaining', explanation: 'then returns a new promise.' },
  ],
  questions: [
    question('promises-q1', 'states', 'How many states does a promise have?', 'Three', 'Two'),
    question('promises-q2', 'chaining', 'What does then return?', 'A new promise', 'The same promise'),
  ],
}

export const eviction: TechnicalTopic = {
  kind: 'technical',
  id: 'eviction',
  title: 'Eviction',
  summary: 'What to drop when the cache is full.',
  steps: [
    { id: 'full', heading: 'Memory runs out', explanation: 'Something has to go.' },
    { id: 'lru', heading: 'Least recently used', explanation: 'Drop the entry untouched longest.' },
  ],
  questions: [
    question('eviction-q1', 'lru', 'What does LRU evict?', 'The least recently used entry', 'The newest entry'),
  ],
}

export const invalidation: TechnicalTopic = {
  kind: 'technical',
  id: 'invalidation',
  title: 'Invalidation',
  summary: 'Keeping copies honest.',
  steps: [
    { id: 'ttl', heading: 'Expire with a TTL', explanation: 'Entries age out.' },
    { id: 'evict-on-write', heading: 'Evict on write', explanation: 'Drop the copy when the source changes.' },
  ],
  questions: [
    question('invalidation-q1', 'evict-on-write', 'When do you evict on write?', 'After the source changes', 'Before reading'),
  ],
}

export const tellMeAboutYourself: BehaviouralTopic = {
  kind: 'behavioural',
  id: 'tell-me-about-yourself',
  title: 'Tell me about yourself',
  summary: 'The opening question.',
  steps: [
    { id: 'asking', heading: 'What they are really asking', explanation: 'Why you, for this role.' },
    { id: 'pitfalls', heading: 'Pitfalls', explanation: 'Do not recite your CV.' },
  ],
  storyIds: ['migration', 'outage'],
}

export const biggestFailure: BehaviouralTopic = {
  kind: 'behavioural',
  id: 'biggest-failure',
  title: 'Your biggest failure',
  summary: 'Owning a mistake.',
  steps: [{ id: 'own-it', heading: 'Own it', explanation: 'Say what you would change.' }],
  storyIds: ['outage'],
}

export const javascript: Module = {
  id: 'javascript',
  title: 'JavaScript',
  summary: 'The language of the web.',
  topics: [closures, promises],
}

export const techStack: TechnicalSection = {
  kind: 'technical',
  id: 'tech-stack',
  title: 'Tech Stack',
  description: 'The technologies on my CV.',
  modules: [javascript, { id: 'rust', title: 'Rust', summary: 'Not started yet.', topics: [] }],
}

/**
 * A small, purpose-built catalogue. It includes a Module and a Section with
 * no Topics, which must never be shown.
 */
export const fakeCatalogue: Catalogue = {
  sections: [
    techStack,
    {
      kind: 'technical',
      id: 'system-design',
      title: 'System Design',
      description: 'Building systems that scale.',
      modules: [{ id: 'caching', title: 'Caching', summary: 'Keeping copies close.', topics: [eviction, invalidation] }],
    },
    {
      kind: 'technical',
      id: 'empty-section',
      title: 'Empty Section',
      description: 'Nothing here yet.',
      modules: [{ id: 'nothing', title: 'Nothing', summary: 'Empty.', topics: [] }],
    },
    {
      kind: 'behavioural',
      id: 'behavioural',
      title: 'Behavioural',
      description: 'Common interview questions, answered with my Stories.',
      topics: [tellMeAboutYourself, biggestFailure],
    },
  ],
  stories: [
    {
      id: 'migration',
      title: 'The database migration',
      pieces: {
        situation: [[1, 'A legacy database was failing.']],
        task: [[1, 'I had to move it without downtime.']],
        action: [[1, 'I ran both databases side by side.']],
        result: [[1, 'We switched over with zero downtime.']],
      },
    },
    {
      id: 'outage',
      title: 'The weekend outage',
      pieces: {
        situation: [[1, 'Production went down on a Saturday.']],
        task: [[1, 'I was on call.']],
        action: [[1, 'I rolled back and wrote a postmortem.']],
        result: [[1, 'We added a canary stage.']],
      },
    },
  ],
}
