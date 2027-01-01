import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 5 (logging in through a provider: OAuth 2.0, OpenID
 * Connect and the authorization code flow with PKCE) and its practice
 * question Q24 (ADR-0001). Nothing here may contradict it; new facts go back
 * into the masterclass.
 */

const nodes = [
  { id: 'browser', name: 'Browser', tone: 'orange' },
  { id: 'shop', name: 'Shop server', tone: 'blue' },
  { id: 'provider', name: 'Login provider', tone: 'violet' },
] as const

const flow = cacheFlowVisual({
  'pkce-start': {
    title: 'Code flow with PKCE: there',
    nodes: [...nodes],
    arrows: [
      { from: 'browser', to: 'shop', label: 'Click Log in' },
      { from: 'shop', to: 'browser', label: 'Redirect: hash of a secret, state' },
      { from: 'browser', to: 'provider', label: 'User signs in at the provider' },
      { from: 'provider', to: 'browser', label: 'Redirect back: one-time code, state' },
    ],
    caption: 'The shop keeps the secret. Only its hash leaves.',
  },
  'pkce-finish': {
    title: 'Code flow with PKCE: and back',
    nodes: [
      { ...nodes[0], holds: 'COOKIE' },
      nodes[1],
      nodes[2],
    ],
    arrows: [
      { from: 'browser', to: 'shop', label: 'Code arrives; shop checks state' },
      { from: 'shop', to: 'provider', label: 'Code and the original secret' },
      { from: 'provider', to: 'shop', label: 'ID token and access token' },
      { from: 'shop', to: 'browser', label: 'HttpOnly session cookie', tone: 'blue' },
    ],
    caption: 'The browser never holds the tokens, only a session cookie.',
  },
})

const board = boardVisual({
  'state-and-redirects': {
    title: 'What each part stops',
    items: [
      { id: 'pkce', name: 'PKCE', detail: 'a stolen code is useless without the verifier', tone: 'blue', holds: 'P' },
      { id: 'state', name: 'state', detail: 'ties the reply to this browser: stops login CSRF', tone: 'violet', holds: 'S' },
      { id: 'redirect', name: 'Exact redirects', detail: 'a wildcard can send the code to an attacker', tone: 'orange', holds: 'R' },
      { id: 'tokens', name: 'ID vs access token', detail: 'who logged in, vs what you send to an API', tone: 'green', holds: 'T' },
      { id: 'old', name: 'Implicit, password grants', detail: 'older flows: avoid them', mark: 'AVOID', tone: 'rose' },
    ],
    caption: 'Don’t swap the ID token and the access token.',
  },
})

export const secLoggingInWithAProvider: TechnicalTopic = {
  kind: 'technical',
  id: 'logging-in-with-a-provider',
  title: 'Logging In With a Provider',
  summary: 'OAuth, OpenID Connect, and the code flow with PKCE, step by step.',
  steps: [
    {
      id: 'pkce-start',
      heading: 'OAuth, OIDC and the code flow',
      explanation:
        '**OAuth 2.0** lets an app act on a user’s behalf. **OpenID Connect** adds identity on top, which gives you “Log in with Google”.\n\nFor web, mobile and single-page apps, use the **authorization code flow with PKCE**. The shop starts by sending only the hash of a random secret, with a `state` value.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'pkce-finish',
      heading: 'The code comes back',
      explanation:
        'The provider sends back a one-time code. The shop checks `state`, then trades the code **and the original secret** for the tokens. The provider compares the secret with the hash it saw at the start.\n\nPKCE is that pair: the hash on the way there, the secret on the way back.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'state-and-redirects',
      heading: 'What each part stops',
      explanation:
        '**PKCE** proves that the app finishing the login is the one that started it. **`state`** ties the reply to this browser, which stops login CSRF. **Redirect addresses** must match exactly.\n\nThe ID token tells the app who logged in; the access token is what you send to an API. Avoid the older implicit and password grants.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-logging-in-with-a-provider-q1',
      prompt: 'What does PKCE protect against?',
      options: [
        'A stolen authorisation code',
        'SQL injection',
        'Weak passwords',
        'Expired certificates',
      ],
      answer: 'A stolen authorisation code',
      explanation: 'The app sends a hash of a random secret at the start and the secret itself at the end, so a code is useless to anyone else.',
      stepId: 'pkce-finish',
    },
    {
      id: 'sec-logging-in-with-a-provider-q2',
      prompt: 'What does the `state` value stop?',
      options: ['Token expiry', 'Login CSRF', 'Password spraying', 'Replay of webhooks'],
      answer: 'Login CSRF',
      explanation: 'It ties the reply to this browser.',
      stepId: 'state-and-redirects',
    },
    {
      id: 'sec-logging-in-with-a-provider-q3',
      prompt: 'Why must redirect addresses match exactly?',
      options: [
        'For speed',
        'Providers can’t parse wildcards',
        'A wildcard can send the code to an attacker',
        'To keep URLs short',
      ],
      answer: 'A wildcard can send the code to an attacker',
      explanation: 'The code goes wherever the redirect points.',
      stepId: 'state-and-redirects',
    },
    {
      id: 'sec-logging-in-with-a-provider-q4',
      prompt: 'Which token do you send to an API?',
      options: ['The ID token', 'The access token', 'The state value', 'The authorisation code'],
      answer: 'The access token',
      explanation: 'The ID token tells the app who logged in. Don’t swap them.',
      stepId: 'state-and-redirects',
    },
    {
      id: 'sec-logging-in-with-a-provider-q5',
      prompt: 'What does OpenID Connect add to OAuth 2.0?',
      options: ['Encryption', 'Rate limiting', 'Identity: who logged in', 'Refresh tokens'],
      answer: 'Identity: who logged in',
      explanation: 'OAuth lets an app act on a user’s behalf; OIDC gives you “Log in with Google”.',
      stepId: 'pkce-start',
    },
  ],
}
