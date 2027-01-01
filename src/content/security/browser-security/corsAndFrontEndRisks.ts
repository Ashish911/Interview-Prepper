import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 4 (CORS, and more front-end risks) and its practice
 * question Q17 (ADR-0001). Nothing here may contradict it; new facts go back
 * into the masterclass.
 */

const board = boardVisual({
  'more-front-end-risks': {
    title: 'More front-end risks',
    items: [
      { id: 'third', name: 'Third-party scripts', detail: 'full access to your page: load few, add an SRI hash', tone: 'orange', holds: '3P' },
      { id: 'bundle', name: 'Secrets in the bundle', detail: 'React code and VITE_ variables are public', tone: 'rose', holds: 'KEY' },
      { id: 'redirect', name: 'Open redirects', detail: '?next=https://evil.example: allow relative paths only', tone: 'violet', holds: '→' },
      { id: 'postmessage', name: 'postMessage', detail: 'always check event.origin first', tone: 'blue', holds: 'MSG' },
    ],
    caption: 'Anything the browser downloads, the user can read.',
  },
})

export const secCorsAndFrontEndRisks: TechnicalTopic = {
  kind: 'technical',
  id: 'cors-and-front-end-risks',
  title: 'CORS and Front-End Risks',
  summary: 'What CORS really does, and four more things the browser exposes.',
  steps: [
    {
      id: 'cors-relaxes',
      heading: 'CORS relaxes, it doesn’t protect',
      explanation:
        'CORS **relaxes** the same-origin policy. It is not a wall around your API. It tells browsers which other origins may read your responses, and `curl` ignores it completely.\n\nList exact origins only.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `var config = new CorsConfiguration();
config.setAllowedOrigins(List.of("https://shop.example")); // exact origins only
config.setAllowedMethods(List.of("GET", "POST", "PATCH", "DELETE"));
config.setAllowCredentials(true);`,
      },
    },
    {
      id: 'the-dangerous-mistake',
      heading: 'The dangerous mistake',
      explanation:
        'Copying whatever `Origin` header arrives into the response while also allowing credentials lets **any site read your users’ private data**.\n\nAuthentication and authorisation protect the API. CORS only decides which browsers may read the answer.',
      callout: { kind: 'watch-out', text: 'CORS that trusts every site is on the OWASP API list as security misconfiguration.' },
    },
    {
      id: 'more-front-end-risks',
      heading: 'More front-end risks',
      explanation:
        'Third-party scripts run with full access to your page, so load few, with a Subresource Integrity hash when the file is fixed. Anything in React code or a `VITE_` variable is public.\n\nAllow only relative paths or known hosts in redirects, and check `event.origin` before using a `postMessage`.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-cors-and-front-end-risks-q1',
      prompt: 'Does CORS protect your API?',
      options: [
        'Yes, it blocks other sites from calling it',
        'Yes, if credentials are allowed',
        'No: it relaxes the browser’s rule about reading responses, and tools like curl ignore it',
        'Only for POST requests',
      ],
      answer: 'No: it relaxes the browser’s rule about reading responses, and tools like curl ignore it',
      explanation: 'Authentication and authorisation protect the API.',
      stepId: 'cors-relaxes',
    },
    {
      id: 'sec-cors-and-front-end-risks-q2',
      prompt: 'Which CORS setup lets any site read your users’ private data?',
      options: [
        'Echoing back whatever Origin arrives, while allowing credentials',
        'Listing one exact origin',
        'Allowing only GET',
        'Not configuring CORS at all',
      ],
      answer: 'Echoing back whatever Origin arrives, while allowing credentials',
      explanation: 'List exact origins only.',
      stepId: 'the-dangerous-mistake',
    },
    {
      id: 'sec-cors-and-front-end-risks-q3',
      prompt: 'You put an API key in a `VITE_` variable. Who can read it?',
      options: ['Only the server', 'Only admins', 'Anyone who loads the site', 'Nobody, Vite encrypts it'],
      answer: 'Anyone who loads the site',
      explanation: 'Anything in React code or a VITE_ variable is in the bundle, and the bundle is public.',
      stepId: 'more-front-end-risks',
    },
    {
      id: 'sec-cors-and-front-end-risks-q4',
      prompt: 'Login redirects to `?next=…` afterwards. How do you stop an open redirect?',
      options: [
        'Allow only relative paths or known hosts',
        'URL-encode the value',
        'Only redirect over HTTPS',
        'Add a CAPTCHA',
      ],
      answer: 'Allow only relative paths or known hosts',
      explanation: 'Otherwise your trusted link sends users to a fake login page.',
      stepId: 'more-front-end-risks',
    },
    {
      id: 'sec-cors-and-front-end-risks-q5',
      prompt: 'What must you check before using a message from `postMessage`?',
      options: ['Its length', 'event.origin', 'That it is JSON', 'The time it arrived'],
      answer: 'event.origin',
      explanation: 'Any page can post a message to yours.',
      stepId: 'more-front-end-risks',
    },
  ],
}
