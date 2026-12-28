import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 8 (unsafe deserialisation, including React2Shell, XXE
 * and prototype pollution) and its practice question Q39 (ADR-0001). Nothing
 * here may contradict it; new facts go back into the masterclass.
 */

const board = boardVisual({
  'bytes-that-choose': {
    title: 'Where it happens',
    items: [
      { id: 'java', name: 'Java', detail: 'ObjectInputStream on outside data; Jackson default typing', mark: 'RECORDS', tone: 'orange', holds: 'J' },
      { id: 'react', name: 'React Server Components', detail: 'React2Shell, December 2025: no login, scored 10', mark: 'UPGRADE', tone: 'rose', holds: 'R' },
      { id: 'xml', name: 'XML (XXE)', detail: 'a document asks the parser to read local files', mark: 'NO DOCTYPE', tone: 'violet', holds: 'X' },
      { id: 'js', name: 'Prototype pollution', detail: 'untrusted JSON merged through __proto__', mark: 'SCHEMA', tone: 'blue', holds: 'JS' },
    ],
    caption: 'Parse plain data into fixed types, and let nothing choose what gets created.',
  },
  'react2shell': {
    title: 'React2Shell, December 2025',
    items: [
      { id: 'where', name: 'Server Components', detail: 'decoded requests unsafely', tone: 'violet', holds: 'R' },
      { id: 'login', name: 'No login needed', detail: 'attackers could run code straight away', tone: 'rose', holds: '0' },
      { id: 'score', name: 'Scored 10 out of 10', tone: 'orange', holds: '10' },
      { id: 'fix', name: 'The fix: upgrade', detail: 'know what you run, patch within hours', mark: 'PATCH', tone: 'green', holds: '↑' },
    ],
    caption: 'The same kind of bug as in Java, this time in React.',
  },
})

export const secUnsafeDeserialisation: TechnicalTopic = {
  kind: 'technical',
  id: 'unsafe-deserialisation',
  title: 'Unsafe Deserialisation',
  summary: 'When incoming bytes get to choose what your server creates.',
  steps: [
    {
      id: 'bytes-that-choose',
      heading: 'Bytes that choose',
      explanation:
        'Turning incoming bytes into objects is dangerous when the sender can choose which class or behaviour is created. It can lead to **remote code execution**: the attacker runs their own code on your server.\n\nIn Java, don’t use `ObjectInputStream` on outside data, and don’t turn on Jackson’s default typing. Parse JSON into plain records.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'react2shell',
      heading: 'React2Shell',
      explanation:
        'The **React2Shell** bug of December 2025 was exactly this, in how React Server Components decoded requests. It needed no login and scored 10 out of 10.\n\nThe fix was to upgrade, which is why you need to know what you run and be able to patch within hours.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'xxe-and-prototype-pollution',
      heading: 'XML and prototypes',
      explanation:
        'An XML document can ask the parser to read local files (**XXE**). Turn off document type declarations.\n\nIn JavaScript, merging untrusted JSON into an object can change every object through `__proto__`: **prototype pollution**. Validate with a schema, and use a `Map` for keys users choose.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `var factory = DocumentBuilderFactory.newInstance();
factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);`,
      },
    },
  ],
  questions: [
    {
      id: 'sec-unsafe-deserialisation-q1',
      prompt: 'Why is deserialising untrusted data dangerous?',
      options: [
        'It’s slow',
        'The bytes can choose what gets created, which may run the attacker’s code',
        'It uses too much memory',
        'It breaks Unicode',
      ],
      answer: 'The bytes can choose what gets created, which may run the attacker’s code',
      explanation: 'Parse plain JSON into fixed types, and avoid Java’s native serialisation.',
      stepId: 'bytes-that-choose',
    },
    {
      id: 'sec-unsafe-deserialisation-q2',
      prompt: 'What was React2Shell?',
      options: [
        'A React state library',
        'An XSS bug in JSX',
        'Unsafe decoding in React Server Components that let attackers run code without logging in',
        'A shell for debugging React',
      ],
      answer: 'Unsafe decoding in React Server Components that let attackers run code without logging in',
      explanation: 'December 2025, scored 10 out of 10. The fix was to upgrade.',
      stepId: 'react2shell',
    },
    {
      id: 'sec-unsafe-deserialisation-q3',
      prompt: 'How do you stop XXE in a Java XML parser?',
      options: [
        'Turn off document type declarations',
        'Validate the XML’s length',
        'Use HTTPS',
        'Parse it twice',
      ],
      answer: 'Turn off document type declarations',
      explanation: 'Set disallow-doctype-decl to true, so a document can’t ask to read local files.',
      stepId: 'xxe-and-prototype-pollution',
    },
    {
      id: 'sec-unsafe-deserialisation-q4',
      prompt: 'Untrusted JSON with a `__proto__` key is merged into an object. What can happen?',
      options: [
        'Nothing',
        'The JSON is rejected',
        'Every object’s behaviour can change: prototype pollution',
        'The merge is slower',
      ],
      answer: 'Every object’s behaviour can change: prototype pollution',
      explanation: 'Validate with a schema, and use a Map for keys that users choose.',
      stepId: 'xxe-and-prototype-pollution',
    },
    {
      id: 'sec-unsafe-deserialisation-q5',
      prompt: 'A Spring service reads Java-serialised objects from a queue anyone can write to. What do you change?',
      options: [
        'Compress the messages',
        'Stop using ObjectInputStream on outside data; parse JSON into plain records',
        'Add more consumers',
        'Turn on Jackson default typing',
      ],
      answer: 'Stop using ObjectInputStream on outside data; parse JSON into plain records',
      explanation: 'Never let the sender choose the class.',
      stepId: 'bytes-that-choose',
    },
  ],
}
