import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 5 (attacks on login, second factors, and password
 * reset is a login too) and its practice question Q25 (ADR-0001). Nothing
 * here may contradict it; new facts go back into the masterclass.
 */

const board = boardVisual({
  'login-attacks': {
    title: 'Attacks on login',
    items: [
      { id: 'stuffing', name: 'Credential stuffing', detail: 'passwords leaked elsewhere, tried on yours', mark: 'MFA', tone: 'rose' },
      { id: 'spraying', name: 'Password spraying', detail: 'one common password on many accounts', mark: 'ALERT', tone: 'orange' },
      { id: 'enum', name: 'User enumeration', detail: '“no such email” reveals who has an account', mark: 'SAME', tone: 'violet' },
      { id: 'fatigue', name: 'MFA fatigue', detail: 'push prompts until the user taps yes', mark: 'NUMBERS', tone: 'blue' },
      { id: 'sim', name: 'SIM swap', detail: 'the attacker takes over the phone number', mark: 'NO SMS', tone: 'green' },
    ],
    caption: 'And session fixation: issue a new session ID at login, as Spring Security does.',
  },
  'password-reset': {
    title: 'A reset token',
    items: [
      { id: 'random', name: 'Random', detail: 'at least 128 bits', tone: 'blue', holds: '128' },
      { id: 'hash', name: 'Stored as a hash', detail: 'never the token itself', tone: 'violet', holds: '#' },
      { id: 'once', name: 'Works once', detail: 'and expires within an hour', tone: 'orange', holds: '1×' },
      { id: 'same', name: 'Same message', detail: 'whether or not the email exists', tone: 'green', holds: '=' },
      { id: 'end', name: 'Ends other sessions', detail: 'after the reset', tone: 'rose', holds: '⏻' },
    ],
    caption: 'Password reset is a login too.',
  },
})

const stack = stackVisual({
  'second-factors': {
    title: 'Second factors, strongest first',
    layers: [
      { id: 'sms', name: 'SMS codes', note: 'better than nothing; weak against SIM swaps', tone: 'muted', size: 1 },
      { id: 'app', name: 'Authenticator app codes', note: 'good, but can be typed on a fake site', tone: 'violet', size: 0.75 },
      { id: 'passkey', name: 'Passkeys and security keys', note: 'tied to your real domain: phishing-resistant', tone: 'blue', size: 0.5, focus: true },
    ],
    caption: 'A fake site gets nothing from a passkey.',
  },
})

export const secAttacksOnLogin: TechnicalTopic = {
  kind: 'technical',
  id: 'attacks-on-login',
  title: 'Attacks on Login',
  summary: 'Stuffing, spraying and fatigue, the second factors that stop them, and resets.',
  steps: [
    {
      id: 'login-attacks',
      heading: 'How login is attacked',
      explanation:
        '**Credential stuffing** tries passwords leaked from other sites. **Password spraying** tries one common password on many accounts, so alert on failures across accounts, not only per account.\n\nShow the same message, with the same timing, whether or not an email has an account.',
      callout: { kind: 'key-idea', text: 'The best advice is not to build login yourself. Use a provider such as Cognito, Auth0, Entra ID or Keycloak.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'second-factors',
      heading: 'Second factors',
      explanation:
        '**Passkeys and security keys** are strongest: the browser ties the key to your real domain, so a fake site gets nothing. That is what “phishing-resistant” means.\n\nAuthenticator codes are good, but a user can be tricked into typing one on a fake site. SMS is weak against SIM swaps.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'password-reset',
      heading: 'Password reset is a login too',
      explanation:
        'Create a random token of at least 128 bits, store only its hash, let it work once, and expire it within an hour.\n\nShow the same message whether or not the email exists. After a reset, end every other session.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-attacks-on-login-q1',
      prompt: 'Why are passkeys better than authenticator codes?',
      options: [
        'They’re longer',
        'The browser ties the key to your real domain, so a fake site can’t use it',
        'They never expire',
        'They work without a browser',
      ],
      answer: 'The browser ties the key to your real domain, so a fake site can’t use it',
      explanation: 'A user can still be tricked into typing a code on a fake site.',
      stepId: 'second-factors',
    },
    {
      id: 'sec-attacks-on-login-q2',
      prompt: 'One common password is being tried on thousands of accounts, once each. What catches it?',
      options: [
        'Locking each account after five failures',
        'Alerting on failures across accounts, not only per account',
        'A longer session',
        'HTTPS',
      ],
      answer: 'Alerting on failures across accounts, not only per account',
      explanation: 'That’s password spraying: each account sees only one failure.',
      stepId: 'login-attacks',
    },
    {
      id: 'sec-attacks-on-login-q3',
      prompt: 'The login page says “No account with that email”. What’s the problem?',
      options: [
        'It’s too long',
        'Nothing, it’s helpful',
        'It reveals who has an account: user enumeration',
        'It breaks CSRF protection',
      ],
      answer: 'It reveals who has an account: user enumeration',
      explanation: 'Show the same message, with the same timing, either way.',
      stepId: 'login-attacks',
    },
    {
      id: 'sec-attacks-on-login-q4',
      prompt: 'How should a password reset token be stored?',
      options: ['As plain text', 'Encrypted', 'In the URL only', 'As a hash, working once and expiring within an hour'],
      answer: 'As a hash, working once and expiring within an hour',
      explanation: 'It’s a random token of at least 128 bits. After the reset, end every other session.',
      stepId: 'password-reset',
    },
    {
      id: 'sec-attacks-on-login-q5',
      prompt: 'A user keeps getting push prompts until they tap yes. What helps?',
      options: ['Number matching, limits and passkeys', 'More prompts', 'SMS codes instead', 'A shorter password'],
      answer: 'Number matching, limits and passkeys',
      explanation: 'That’s MFA fatigue.',
      stepId: 'login-attacks',
    },
  ],
}
