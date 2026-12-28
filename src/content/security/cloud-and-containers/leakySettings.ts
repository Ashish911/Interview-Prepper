import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 10 (Spring Boot settings that leak, and keep an
 * inventory) (ADR-0001). Nothing here may contradict it; new facts go back
 * into the masterclass.
 */

const board = boardVisual({
  'keep-an-inventory': {
    title: 'Keep an inventory',
    items: [
      { id: 'apis', name: 'Every API and version', detail: 'old /v1 still live and unpatched', mark: 'OFF', tone: 'rose' },
      { id: 'subdomains', name: 'Every subdomain', detail: 'remove DNS records for deleted services', mark: 'TAKEOVER', tone: 'orange' },
      { id: 'envs', name: 'Every environment', detail: 'switch off the ones nobody uses', mark: 'OFF', tone: 'violet' },
    ],
    caption: 'You can’t patch what you’ve forgotten. A dormant API is at the centre of the Optus case.',
  },
})

export const secLeakySettings: TechnicalTopic = {
  kind: 'technical',
  id: 'leaky-settings-and-inventory',
  title: 'Leaky Settings and Forgotten Things',
  summary: 'Actuator, debug pages, and the APIs and domains nobody remembers.',
  steps: [
    {
      id: 'actuator',
      heading: 'Spring Boot settings that leak',
      explanation:
        'Actuator is useful, and risky when it’s open to everyone. `/actuator/heapdump` hands out a copy of memory, including passwords and tokens.\n\nPut management on a separate port that isn’t exposed to the internet, and expose only what you need, never `*`.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `management:
  server:
    port: 9090                 # a separate port, not exposed to the internet
  endpoints:
    web:
      exposure:
        include: health,prometheus   # never "*"`,
      },
    },
    {
      id: 'debug-tools',
      heading: 'Debug tools in production',
      explanation:
        'Also turn off the H2 console, Swagger UI, debug logging and developer tools in production, unless you mean to offer them.\n\nUnsafe defaults and debug pages left on are what security misconfiguration means, second on the 2025 OWASP list.',
    },
    {
      id: 'keep-an-inventory',
      heading: 'Keep an inventory',
      explanation:
        'List every API, version, subdomain and environment, and switch off old ones.\n\nRemove DNS records that point to deleted services too, or someone else can claim the address. That is a **subdomain takeover**.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-leaky-settings-and-inventory-q1',
      prompt: 'Why is an open `/actuator/heapdump` dangerous?',
      options: [
        'It slows the server',
        'It hands out a copy of memory, including passwords and tokens',
        'It deletes logs',
        'It restarts the app',
      ],
      answer: 'It hands out a copy of memory, including passwords and tokens',
      explanation: 'Expose only health and metrics, on a separate port.',
      stepId: 'actuator',
    },
    {
      id: 'sec-leaky-settings-and-inventory-q2',
      prompt: 'Which Actuator exposure setting is safe for production?',
      options: ['include: "*"', 'include: health,prometheus', 'include: heapdump', 'include: env'],
      answer: 'include: health,prometheus',
      explanation: 'Never "*".',
      stepId: 'actuator',
    },
    {
      id: 'sec-leaky-settings-and-inventory-q3',
      prompt: 'A DNS record still points to a deleted cloud service. What can happen?',
      options: [
        'Nothing',
        'Someone else can claim the address: a subdomain takeover',
        'DNS gets slower',
        'Certificates expire',
      ],
      answer: 'Someone else can claim the address: a subdomain takeover',
      explanation: 'Remove records that point to deleted services.',
      stepId: 'keep-an-inventory',
    },
    {
      id: 'sec-leaky-settings-and-inventory-q4',
      prompt: 'Which should be off in production unless you mean to offer it?',
      options: ['The H2 console and Swagger UI', 'HTTPS', 'Health checks', 'Rate limiting'],
      answer: 'The H2 console and Swagger UI',
      explanation: 'Also debug logging and developer tools.',
      stepId: 'debug-tools',
    },
    {
      id: 'sec-leaky-settings-and-inventory-q5',
      prompt: 'Why keep an inventory of APIs and versions?',
      options: [
        'For billing',
        'You can’t patch what you’ve forgotten, and old versions stay exposed',
        'Auditors like lists',
        'It speeds up deploys',
      ],
      answer: 'You can’t patch what you’ve forgotten, and old versions stay exposed',
      explanation: 'Improper inventory management is API9 on the OWASP API list.',
      stepId: 'keep-an-inventory',
    },
  ],
}
