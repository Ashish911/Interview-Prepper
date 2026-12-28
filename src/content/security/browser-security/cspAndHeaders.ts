import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 4 (Content Security Policy, clickjacking, and safe
 * cookies and headers) and its practice questions Q14 and Q18 (ADR-0001).
 * Nothing here may contradict it; new facts go back into the masterclass.
 */

const board = boardVisual({
  'safe-cookies': {
    title: 'The session cookie’s settings',
    items: [
      { id: 'httponly', name: 'HttpOnly', detail: 'JavaScript can’t read it, so XSS can’t steal it', tone: 'blue', holds: 'JS' },
      { id: 'secure', name: 'Secure', detail: 'sent over HTTPS only', tone: 'green', holds: 'TLS' },
      { id: 'samesite', name: 'SameSite=Lax', detail: 'not sent on most cross-site requests', tone: 'violet', holds: 'SS' },
      { id: 'host', name: '__Host- prefix', detail: 'locked to this exact host; a sibling subdomain can’t overwrite it', tone: 'orange', holds: 'H' },
    ],
    caption: 'Set-Cookie: __Host-session=...; Secure; HttpOnly; SameSite=Lax; Path=/',
  },
  'safe-headers': {
    title: 'Headers worth sending',
    items: [
      { id: 'hsts', name: 'Strict-Transport-Security', detail: 'the browser refuses plain HTTP for your site', tone: 'green' },
      { id: 'nosniff', name: 'X-Content-Type-Options', detail: 'nosniff: the browser won’t guess file types', tone: 'blue' },
      { id: 'referrer', name: 'Referrer-Policy', detail: 'strict-origin-when-cross-origin: full URLs don’t leak', tone: 'violet' },
      { id: 'permissions', name: 'Permissions-Policy', detail: 'switches off features you don’t use, like the camera', tone: 'orange' },
    ],
    caption: 'Each one closes a door the browser would otherwise leave open.',
  },
})

export const secCspAndHeaders: TechnicalTopic = {
  kind: 'technical',
  id: 'csp-and-headers',
  title: 'CSP, Cookies and Headers',
  summary: 'The browser’s second layer: which scripts run, which cookies travel.',
  steps: [
    {
      id: 'content-security-policy',
      heading: 'Content Security Policy',
      explanation:
        'CSP is a response header that tells the browser which scripts may run. If an XSS bug slips through, it can stop the injected script. It is your **second layer**, not your first.\n\nThe nonce is a fresh random value for each response, and only script tags carrying it will run.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-R4nd0m';
  object-src 'none'; base-uri 'none'; frame-ancestors 'none'`,
      },
    },
    {
      id: 'rolling-it-out',
      heading: 'Rolling it out',
      explanation:
        'Avoid `\'unsafe-inline\'` for scripts, because it switches off most of the protection. Start with `Content-Security-Policy-Report-Only` to see what would break.\n\nSpring Security doesn’t add a CSP by default, so you must set one.',
      callout: { kind: 'watch-out', text: '`frame-ancestors \'none\'` also stops clickjacking: your page loaded in an invisible frame. Keep `X-Frame-Options: DENY` for old browsers.' },
    },
    {
      id: 'safe-cookies',
      heading: 'Safe cookies',
      explanation:
        '`HttpOnly` hides the cookie from JavaScript, `Secure` sends it over HTTPS only, and `SameSite` limits sending it on cross-site requests.\n\nThe `__Host-` prefix locks the cookie to this exact host, so a sibling subdomain can’t overwrite it.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'safe-headers',
      heading: 'Headers worth sending',
      explanation:
        '**HSTS** makes the browser refuse plain HTTP. **nosniff** stops it guessing file types. A **Referrer-Policy** keeps full URLs from leaking to other sites, and a **Permissions-Policy** switches off what you don’t use.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-csp-and-headers-q1',
      prompt: 'What does a Content Security Policy do?',
      options: [
        'Encrypts the page',
        'Tells the browser which scripts and other content may load',
        'Stops SQL injection',
        'Replaces input validation',
      ],
      answer: 'Tells the browser which scripts and other content may load',
      explanation: 'If an XSS bug slips through, a nonce-based policy can stop the injected script. It’s a second layer.',
      stepId: 'content-security-policy',
    },
    {
      id: 'sec-csp-and-headers-q2',
      prompt: 'What do HttpOnly, Secure and SameSite do?',
      options: [
        'Compress, cache and sign the cookie',
        'Make the cookie last longer',
        'Hide it from JavaScript, send it over HTTPS only, and limit sending it cross-site',
        'Encrypt the cookie three times',
      ],
      answer: 'Hide it from JavaScript, send it over HTTPS only, and limit sending it cross-site',
      explanation: 'Together they make a session cookie much harder to steal or misuse.',
      stepId: 'safe-cookies',
    },
    {
      id: 'sec-csp-and-headers-q3',
      prompt: 'Why avoid `\'unsafe-inline\'` in script-src?',
      options: [
        'It switches off most of the protection',
        'It is slower',
        'Browsers no longer support it',
        'It blocks your own scripts',
      ],
      answer: 'It switches off most of the protection',
      explanation: 'Use a fresh nonce per response instead.',
      stepId: 'rolling-it-out',
    },
    {
      id: 'sec-csp-and-headers-q4',
      prompt: 'How do you stop clickjacking?',
      options: [
        'A CAPTCHA',
        'SameSite cookies',
        'Hiding the buttons',
        'frame-ancestors \'none\' in your CSP, with X-Frame-Options: DENY for old browsers',
      ],
      answer: 'frame-ancestors \'none\' in your CSP, with X-Frame-Options: DENY for old browsers',
      explanation: 'Clickjacking loads your page in an invisible frame and tricks the user into clicking it.',
      stepId: 'rolling-it-out',
    },
    {
      id: 'sec-csp-and-headers-q5',
      prompt: 'You’re adding a CSP to a live site. How do you start?',
      options: [
        'With Content-Security-Policy-Report-Only, to see what would break',
        'Block everything and fix complaints',
        'With unsafe-inline, then tighten it',
        'Wait for Spring Security’s default',
      ],
      answer: 'With Content-Security-Policy-Report-Only, to see what would break',
      explanation: 'Spring Security doesn’t add a CSP by default, so you set one yourself.',
      stepId: 'rolling-it-out',
    },
    {
      id: 'sec-csp-and-headers-q6',
      prompt: 'Which header makes the browser refuse plain HTTP for your site?',
      options: ['Referrer-Policy', 'Strict-Transport-Security', 'Permissions-Policy', 'X-Content-Type-Options'],
      answer: 'Strict-Transport-Security',
      explanation: 'HSTS: the browser only uses HTTPS for your site.',
      stepId: 'safe-headers',
    },
  ],
}
