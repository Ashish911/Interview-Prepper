import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 4 (cross-site request forgery) and its practice
 * questions Q15 and Q16 (ADR-0001). Nothing here may contradict it; new facts
 * go back into the masterclass.
 */

const flow = cacheFlowVisual({
  'a-borrowed-cookie': {
    title: 'A forged request',
    nodes: [
      { id: 'evil', name: 'Malicious page', tone: 'rose' },
      { id: 'browser', name: 'Browser', sub: 'logged in', holds: 'COOKIE', tone: 'orange' },
      { id: 'shop', name: 'Shop', sub: 'POST /account/email', tone: 'blue' },
    ],
    arrows: [
      { from: 'evil', to: 'browser', label: 'hidden form' },
      { from: 'browser', to: 'shop', label: 'request + session cookie' },
    ],
    caption: 'The attacker never sees the response, but the change still happens.',
  },
})

const compare = compareVisual({
  'does-the-browser-attach-it': {
    title: 'Does the browser attach the login?',
    sides: [
      { name: 'Session cookie', holds: 'C', tone: 'orange' },
      { name: 'Bearer token', holds: 'T', tone: 'green' },
    ],
    rows: [
      { id: 'auto', label: 'Sent automatically', values: ['Yes', 'No: your JS adds it'] },
      { id: 'csrf', label: 'Classic CSRF applies', values: ['Yes', 'No'], win: 1 },
      { id: 'protect', label: 'Needs CSRF protection', values: ['Yes', 'No'] },
    ],
    caption: 'Ask that one question, and you know whether you need CSRF protection.',
  },
})

const board = boardVisual({
  'csrf-defences': {
    title: 'OWASP, in short',
    items: [
      { id: 'framework', name: 'Framework protection first', detail: 'Spring Security 7: csrf.spa() for React-style front ends', tone: 'blue', holds: '1' },
      { id: 'get', name: 'Never change data on GET', tone: 'green', holds: '2' },
      { id: 'samesite', name: 'SameSite cookies', detail: 'an extra layer, not enough alone', tone: 'violet', holds: '3' },
      { id: 'fetch', name: 'Sec-Fetch-Site check', detail: 'for modern browsers only, with an Origin check as fallback', tone: 'orange', holds: '4' },
    ],
    caption: 'Trap: copying csrf.disable() from a tutorial while using cookie sessions.',
  },
})

export const secCrossSiteRequestForgery: TechnicalTopic = {
  kind: 'technical',
  id: 'cross-site-request-forgery',
  title: 'Cross-Site Request Forgery',
  summary: 'Another page borrows your user’s cookie, and how to refuse it.',
  steps: [
    {
      id: 'a-borrowed-cookie',
      heading: 'A borrowed cookie',
      explanation:
        'The browser attaches cookies to requests automatically. So a malicious page can make a logged-in user’s browser send `POST /account/email` to your shop, and the session cookie goes with it.\n\nThe attacker never sees the response, but the change still happens.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'does-the-browser-attach-it',
      heading: 'One question',
      explanation:
        'Ask: **does the browser attach the login automatically?** A session cookie: yes, so you need CSRF protection. A token your JavaScript adds in an `Authorization` header: no, so classic CSRF doesn’t apply.',
      callout: { kind: 'key-idea', text: 'XSS runs the attacker’s code on your page; CSRF sends a request from theirs. XSS also defeats CSRF protection.' },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'csrf-defences',
      heading: 'The defences',
      explanation:
        'Use your framework’s protection first. Never change data on a `GET`. Set `SameSite` on cookies as an extra layer, and, if you only support modern browsers, check the `Sec-Fetch-Site` header, with an Origin check as the fallback.\n\nIn Spring Security 7, `http.csrf(csrf -> csrf.spa())` is made for React-style front ends.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-cross-site-request-forgery-q1',
      prompt: 'XSS or CSRF: what’s the difference?',
      options: [
        'They are the same attack',
        'XSS runs the attacker’s code on your page; CSRF makes the user’s browser send a request from another page',
        'CSRF only affects APIs; XSS only affects images',
        'XSS needs a password; CSRF doesn’t',
      ],
      answer: 'XSS runs the attacker’s code on your page; CSRF makes the user’s browser send a request from another page',
      explanation: 'CSRF relies on cookies the browser attaches automatically. XSS also defeats CSRF protection.',
      stepId: 'does-the-browser-attach-it',
    },
    {
      id: 'sec-cross-site-request-forgery-q2',
      prompt: 'When is it reasonable to turn off CSRF protection?',
      options: [
        'When the site uses HTTPS',
        'Whenever it causes errors',
        'When the API never logs in through something the browser attaches, such as only accepting an Authorization header token',
        'When the API is behind a gateway',
      ],
      answer: 'When the API never logs in through something the browser attaches, such as only accepting an Authorization header token',
      explanation: 'With session cookies, keep it on.',
      stepId: 'does-the-browser-attach-it',
    },
    {
      id: 'sec-cross-site-request-forgery-q3',
      prompt: 'In a CSRF attack, does the attacker see the response?',
      options: [
        'Yes, always',
        'Only with CORS',
        'Only on GET',
        'No, but the change still happens',
      ],
      answer: 'No, but the change still happens',
      explanation: 'The user’s browser sends the request with their cookie; the same-origin policy keeps the response from the attacker.',
      stepId: 'a-borrowed-cookie',
    },
    {
      id: 'sec-cross-site-request-forgery-q4',
      prompt: 'Is SameSite on cookies enough on its own to stop CSRF?',
      options: [
        'Yes',
        'No, it’s an extra layer behind your framework’s protection',
        'Only with Strict',
        'Only on mobile',
      ],
      answer: 'No, it’s an extra layer behind your framework’s protection',
      explanation: 'Use the framework’s protection first.',
      stepId: 'csrf-defences',
    },
    {
      id: 'sec-cross-site-request-forgery-q5',
      prompt: 'A tutorial says to add `csrf.disable()`. Your app logs in with session cookies. What do you do?',
      options: [
        'Keep CSRF protection on; for a React front end, use csrf.spa()',
        'Disable it, the tutorial is right',
        'Disable it only in production',
        'Switch cookies to localStorage',
      ],
      answer: 'Keep CSRF protection on; for a React front end, use csrf.spa()',
      explanation: 'Disabling it is only reasonable for an API that never logs in through cookies.',
      stepId: 'csrf-defences',
    },
  ],
}
