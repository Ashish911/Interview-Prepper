import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Authentication/System Design
 * Masterclass 13 — Authentication.md, sections "Core concepts" and
 * "Passwords, MFA and passkeys" (ADR-0001). Nothing here may contradict it;
 * new facts go back into it.
 */

const compare = compareVisual({
  'authn-authz': {
    title: 'Two questions',
    sides: [{ name: 'Authn', holds: 'who', tone: 'blue' }, { name: 'Authz', holds: 'may', tone: 'violet' }],
    rows: [
      { id: 'asks', label: 'Asks', values: ['Who are you?', 'What may you do?'] },
      { id: 'where', label: 'Done', values: ['Once, at the edge', 'Per action, inward'] },
      { id: 'how', label: 'Built from', values: ['Know, have, are', 'Roles, attributes'] },
    ],
    caption: 'MFA combines two or more different factors: something you know, have, or are.',
  },
})

const board = boardVisual({
  identities: {
    title: 'Who you authenticate',
    items: [
      { id: 'users', name: 'End users', detail: 'Password + MFA, passkeys, social OIDC', tone: 'blue' },
      { id: 'staff', name: 'Employees', detail: 'SSO via an IdP: SAML or OIDC', tone: 'violet' },
      { id: 'apps', name: 'Third-party apps', detail: 'OAuth 2.0 delegated tokens', tone: 'orange' },
      { id: 'services', name: 'Services', detail: 'mTLS, IAM roles, client credentials', tone: 'green' },
      { id: 'api', name: 'API customers', detail: 'API keys plus OAuth or signing', tone: 'paper' },
    ],
    caption: 'Almost always buy: Cognito, Auth0, Okta, Keycloak. Recovery and MFA are deceptively hard.',
  },
  login: {
    title: 'Login protections',
    items: [
      { id: 'rate', name: 'Rate-limit', detail: 'Per account and per IP', tone: 'blue' },
      { id: 'delay', name: 'Progressive delays', detail: 'Or CAPTCHA, not abusable lockouts', tone: 'blue' },
      { id: 'breached', name: 'Breached passwords', detail: 'Check HIBP with k-anonymity', tone: 'orange' },
      { id: 'same', name: 'Same error', detail: 'No user and wrong password look alike', tone: 'violet' },
      { id: 'recovery', name: 'Strong recovery', detail: 'Usually the weak spot', mark: 'WATCH', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Make account recovery as strong as login.',
  },
})

const stack = stackVisual({
  mfa: {
    title: 'MFA, weakest first',
    layers: [
      { id: 'sms', name: 'SMS codes', note: 'SIM swapping', tone: 'rose' },
      { id: 'totp', name: 'TOTP apps', note: 'Phishable by live proxies', tone: 'orange' },
      { id: 'push', name: 'Push approval', note: 'Fatigue spam: use number matching', tone: 'blue' },
      { id: 'fido', name: 'FIDO2, passkeys', note: 'Bound to the real domain', tone: 'green', focus: true },
    ],
    caption: 'Only the top layer is phishing-resistant.',
  },
})

const flow = cacheFlowVisual({
  passkeys: {
    title: 'Passkey login',
    nodes: [
      { id: 'device', name: 'Device', sub: 'private key', holds: 'unlock', tone: 'green' },
      { id: 'server', name: 'Server', sub: 'public key', holds: 'verify', tone: 'blue' },
    ],
    arrows: [
      { from: 'server', to: 'device', label: 'challenge' },
      { from: 'device', to: 'server', label: 'signed challenge', tone: 'green' },
    ],
    caption: 'A key pair per site. The server holds nothing reusable, and a phishing site can’t use it.',
  },
})

export const passwordsAndMfa: TechnicalTopic = {
  kind: 'technical',
  id: 'passwords-and-mfa',
  title: 'Identity, Passwords and MFA',
  summary: 'Authn vs authz, who you authenticate, storing passwords, login protections, MFA and passkeys.',
  steps: [
    {
      id: 'authn-authz',
      heading: 'Who are you?',
      explanation:
        '**Authentication** (authn) answers “who are you?”. **Authorization** (authz) answers “what may you do?”. Keep them separate: authenticate once at the edge, then pass a verified identity inward.\n\n**Factors**: something you know (password, PIN), something you have (phone, security key, passkey), something you are (fingerprint, face, usually unlocking a device-bound key). **MFA** combines two or more *different* factors.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'identities',
      heading: 'Who you authenticate, and build vs buy',
      explanation:
        '**End users**: passwords + MFA, passkeys, social login via OIDC. **Employees**: SSO through an identity provider (Okta, Entra ID, Google Workspace) via SAML or OIDC. **Third-party apps** acting for a user: OAuth 2.0 delegated tokens. **Services**: mTLS, workload identity (IAM roles), client-credentials tokens. **API customers**: API keys plus OAuth or signed requests.\n\nAlmost always **buy** or use a managed identity provider: Cognito, Auth0, Okta, Keycloak, Firebase Auth. Recovery, MFA, breach detection and federation are deceptively hard.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'storing',
      heading: 'Storing passwords',
      explanation:
        'Store only a slow, salted hash. Use **Argon2id** (the current OWASP recommendation), or bcrypt or scrypt. Never MD5 or SHA-256 alone: they’re built to be fast, so attackers test billions of guesses per second.\n\nA unique random **salt** per password (built into these algorithms) defeats rainbow tables. Tune the cost so one hash takes tens to hundreds of milliseconds. Optionally add a **pepper**: a secret key held outside the database, in a KMS or HSM.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `// Spring Security: new hashes use Argon2id, old bcrypt ones still verify
Map<String, PasswordEncoder> encoders = Map.of(
    "argon2", Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8(),
    "bcrypt", new BCryptPasswordEncoder());
PasswordEncoder encoder = new DelegatingPasswordEncoder("argon2", encoders);

String stored = encoder.encode(rawPassword);   // "{argon2}$argon2id$..."
boolean ok = encoder.matches(attempt, stored);`,
      },
    },
    {
      id: 'login',
      heading: 'Login protections',
      explanation:
        'Rate-limit per account **and** per IP; add progressive delays or CAPTCHA after failures rather than hard lockouts attackers can abuse. Check new passwords against breached lists (Have I Been Pwned’s k-anonymity API). Give the **same error** for “no such user” and “wrong password”. Make account recovery as strong as login: it’s the usual weak spot.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'mfa',
      heading: 'MFA, weakest to strongest',
      explanation:
        '**SMS codes**: better than nothing; vulnerable to SIM swapping. **TOTP apps**: good; phishable by real-time proxies. **Push approval**: convenient; vulnerable to “MFA fatigue” spam unless number matching is used. **FIDO2 / WebAuthn security keys and passkeys**: phishing-resistant, because the key is bound to the real site’s domain.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'passkeys',
      heading: 'Passkeys',
      explanation:
        'A passkey is a public–private key pair created **per site**, stored on the user’s device or synced through their platform account. The server stores only the **public key**. Login is a signed challenge, unlocked by fingerprint, face or device PIN.\n\nNothing reusable is stored on the server, and a phishing site can’t use it.',
      callout: { kind: 'key-idea', text: 'The strongest option is to avoid passwords altogether with passkeys.' },
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'authn-mfa-def',
      prompt: 'Which pair counts as multi-factor authentication?',
      options: ['A password and a security key', 'A password and a PIN', 'Two passwords', 'A security question and a password'],
      answer: 'A password and a security key',
      explanation: 'MFA needs two different factors: something you know plus something you have.',
      stepId: 'authn-authz',
    },
    {
      id: 'authn-buy',
      prompt: 'What does the masterclass recommend for user authentication in most designs?',
      options: [
        'Use a managed identity provider and integrate it correctly',
        'Build your own login system',
        'Use only API keys',
        'Store passwords encrypted',
      ],
      answer: 'Use a managed identity provider and integrate it correctly',
      explanation: 'Recovery, MFA, breach detection and federation are deceptively hard.',
      stepId: 'identities',
    },
    {
      id: 'authn-sha',
      prompt: 'Why not store passwords as SHA-256 hashes?',
      options: [
        'SHA-256 is fast, so attackers can test billions of guesses per second',
        'SHA-256 is reversible',
        'SHA-256 hashes are too long',
        'SHA-256 is deprecated for all uses',
      ],
      answer: 'SHA-256 is fast, so attackers can test billions of guesses per second',
      explanation: 'Use a deliberately slow password hash: Argon2id, bcrypt or scrypt.',
      stepId: 'storing',
    },
    {
      id: 'authn-salt',
      prompt: 'What does a unique salt per password defeat?',
      options: ['Precomputed rainbow tables', 'Phishing', 'SIM swapping', 'Brute force against one hash'],
      answer: 'Precomputed rainbow tables',
      explanation: 'Each hash must then be attacked separately.',
      stepId: 'storing',
    },
    {
      id: 'authn-pepper',
      prompt: 'Where is a pepper kept?',
      options: ['Outside the database, in a KMS or HSM', 'Next to each hash', 'In the JWT', 'In the user’s browser'],
      answer: 'Outside the database, in a KMS or HSM',
      explanation: 'A stolen database alone is then not enough to crack hashes.',
      stepId: 'storing',
    },
    {
      id: 'authn-error',
      prompt: 'What should login return for “no such user” vs “wrong password”?',
      options: ['The same error message', 'Different, specific messages', 'A 404 for no such user', 'The number of attempts left'],
      answer: 'The same error message',
      explanation: 'Otherwise attackers can enumerate accounts.',
      stepId: 'login',
    },
    {
      id: 'authn-phish',
      prompt: 'Which MFA method is phishing-resistant?',
      options: ['FIDO2 / WebAuthn security keys and passkeys', 'SMS codes', 'TOTP apps', 'Push approval without number matching'],
      answer: 'FIDO2 / WebAuthn security keys and passkeys',
      explanation: 'The key is bound to the real site’s domain.',
      stepId: 'mfa',
    },
    {
      id: 'authn-passkey',
      prompt: 'What does the server store for a passkey?',
      options: ['Only the public key', 'The private key', 'A hash of the fingerprint', 'A one-time code'],
      answer: 'Only the public key',
      explanation: 'Login is a signed challenge, so nothing reusable sits on the server.',
      stepId: 'passkeys',
    },
  ],
}
