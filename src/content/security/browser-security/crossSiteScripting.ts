import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 4 (browser security: the same-origin policy and
 * cross-site scripting) and its practice questions Q12 and Q13 (ADR-0001).
 * Nothing here may contradict it; new facts go back into the masterclass.
 */

const board = boardVisual({
  'three-kinds': {
    title: 'Where the script comes from',
    items: [
      { id: 'stored', name: 'Stored', detail: 'saved in your database, shown to others: a review with a script', tone: 'rose', holds: 'DB' },
      { id: 'reflected', name: 'Reflected', detail: 'in the request, echoed straight back: a search page', tone: 'orange', holds: 'REQ' },
      { id: 'dom', name: 'DOM-based', detail: 'your own front end: element.innerHTML = location.hash', tone: 'violet', holds: 'JS' },
    ],
    caption: 'Whichever kind, the attacker’s JavaScript runs on your page as the user.',
  },
})

export const secCrossSiteScripting: TechnicalTopic = {
  kind: 'technical',
  id: 'cross-site-scripting',
  title: 'Cross-Site Scripting',
  summary: 'The attacker’s JavaScript on your page, and React’s gaps.',
  steps: [
    {
      id: 'same-origin-policy',
      heading: 'The same-origin policy',
      explanation:
        'The browser runs code from many sites while the user is logged in to yours. An **origin** is scheme + host + port, such as `https://shop.example:443`.\n\nBy default, JavaScript on one origin can’t read responses from another. Everything in this Module is either a way around that rule or a way to relax it safely.',
    },
    {
      id: 'three-kinds',
      heading: 'Three kinds of XSS',
      explanation:
        'XSS means an attacker’s JavaScript runs on your page. It can do anything the user can: read the page, send requests and change what they see.\n\nIt can be **stored** in your database, **reflected** from the request, or **DOM-based**, from your own front-end code handling input unsafely.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'react-s-gaps',
      heading: 'React’s gaps',
      explanation:
        'React escapes text for you, so `{review.text}` is safe. The gaps are `dangerouslySetInnerHTML`, which skips the escaping, and links: older React versions let an `href` carry script instead of a web address.\n\nClean raw HTML with DOMPurify, and allow only `http:` and `https:` links.',
      illustration: {
        kind: 'code',
        language: 'tsx',
        source: `// UNSAFE: skips React's escaping
<div dangerouslySetInnerHTML={{ __html: review.html }} />

// SAFE when you truly need HTML: clean it first
<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(review.html) }} />

// SAFE: allow only web addresses
const isWebUrl = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};`,
      },
    },
    {
      id: 'encode-on-output',
      heading: 'Encode on output',
      explanation:
        'The rule is **encode on output, for the place it will appear**. HTML text, an attribute, a URL and a script block each need different handling.\n\nYour framework does this well, so stay inside it.',
      callout: { kind: 'watch-out', text: 'Direct DOM changes, unsafe libraries and server data placed in a script tag skip React too.' },
    },
  ],
  questions: [
    {
      id: 'sec-cross-site-scripting-q1',
      prompt: 'What are the three types of XSS?',
      options: [
        'Stored, reflected and DOM-based',
        'Client, server and proxy',
        'Persistent, temporary and cached',
        'HTML, CSS and JSON',
      ],
      answer: 'Stored, reflected and DOM-based',
      explanation: 'Stored comes from your database, reflected from the request, and DOM-based from your own front-end code.',
      stepId: 'three-kinds',
    },
    {
      id: 'sec-cross-site-scripting-q2',
      prompt: 'React escapes output. How can a React app still have XSS?',
      options: [
        'It can’t',
        'Only through CSS',
        'Only if the server is in Node',
        'Through dangerouslySetInnerHTML, unchecked links, direct DOM changes or unsafe libraries',
      ],
      answer: 'Through dangerouslySetInnerHTML, unchecked links, direct DOM changes or unsafe libraries',
      explanation: 'Server-rendered data placed in a script tag is another way.',
      stepId: 'react-s-gaps',
    },
    {
      id: 'sec-cross-site-scripting-q3',
      prompt: '`element.innerHTML = location.hash` is which kind of XSS?',
      options: ['Stored', 'Reflected', 'DOM-based', 'None: it’s safe'],
      answer: 'DOM-based',
      explanation: 'Your own front-end code handles input unsafely.',
      stepId: 'three-kinds',
    },
    {
      id: 'sec-cross-site-scripting-q4',
      prompt: 'What makes up an origin?',
      options: ['Domain only', 'Scheme, host and port', 'IP address and path', 'Host and cookie'],
      answer: 'Scheme, host and port',
      explanation: 'By default, JavaScript on one origin can’t read responses from another.',
      stepId: 'same-origin-policy',
    },
    {
      id: 'sec-cross-site-scripting-q5',
      prompt: 'Reviews must allow some HTML. What do you do?',
      options: [
        'Clean it with a sanitiser such as DOMPurify before using dangerouslySetInnerHTML',
        'Use dangerouslySetInnerHTML directly',
        'Strip only <script> tags',
        'Trust reviews from logged-in users',
      ],
      answer: 'Clean it with a sanitiser such as DOMPurify before using dangerouslySetInnerHTML',
      explanation: 'Raw HTML skips React’s escaping, so clean it first.',
      stepId: 'react-s-gaps',
    },
    {
      id: 'sec-cross-site-scripting-q6',
      prompt: 'What does “encode on output” mean?',
      options: [
        'Encrypt the response',
        'Base64 every string',
        'Escape data for the place it appears: HTML text, attribute, URL or script',
        'Compress the HTML',
      ],
      answer: 'Escape data for the place it appears: HTML text, attribute, URL or script',
      explanation: 'Each place needs different handling, and your framework does it well.',
      stepId: 'encode-on-output',
    },
  ],
}
