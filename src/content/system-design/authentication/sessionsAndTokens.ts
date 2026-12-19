import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Authentication/System Design
 * Masterclass 13 — Authentication.md, section "Sessions vs tokens"
 * (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const browser: FlowNode = { id: 'browser', name: 'Browser', tone: 'violet' }
const app: FlowNode = { id: 'app', name: 'App', tone: 'blue' }
const redis: FlowNode = { id: 'redis', name: 'Session store', sub: 'Redis', holds: 'sid', tone: 'green' }
const jwks: FlowNode = { id: 'jwks', name: 'JWKS', sub: 'public keys', tone: 'orange' }
const authServer = (holds: string, tone: FlowNode['tone'] = 'orange'): FlowNode => ({ id: 'auth', name: 'Auth server', holds, tone })

const frames: Record<string, FlowFrame> = {
  session: {
    title: 'Server-side session',
    nodes: [browser, app, redis],
    arrows: [
      { from: 'browser', to: 'app', label: 'cookie: session ID' },
      { from: 'app', to: 'redis', label: 'look up ID' },
      { from: 'redis', to: 'app', label: 'user 42', tone: 'green' },
    ],
    caption: 'A random ID points at state in a shared store. Delete it and the user is out instantly.',
  },
  jwt: {
    title: 'JWT access token',
    nodes: [browser, app, jwks],
    arrows: [
      { from: 'browser', to: 'app', label: 'Bearer signed JWT' },
      { from: 'app', to: 'app', label: 'check sig, exp, iss, aud', tone: 'green' },
      { from: 'jwks', to: 'app', label: 'keys, cached', later: true },
    ],
    caption: 'Any service verifies the signature with a public key; no lookup, but hard to revoke.',
  },
  refresh: {
    title: 'Refresh token reuse',
    nodes: [{ id: 'thief', name: 'Attacker', tone: 'rose' }, browser, authServer('rt#2')],
    arrows: [
      { from: 'browser', to: 'auth', label: 'refresh with rt#1' },
      { from: 'auth', to: 'browser', label: 'new access + rt#2', tone: 'green' },
      { from: 'thief', to: 'auth', label: 'reuses old rt#1', tone: 'rose' },
      { from: 'auth', to: 'auth', label: 'revoke whole family', tone: 'rose' },
    ],
    caption: 'Rotating refresh tokens: reuse of an old one signals theft, so the whole family is revoked.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  'jwt-rules': {
    title: 'JWT rules',
    items: [
      { id: 'asym', name: 'RS256 or ES256', detail: 'Verify with public keys from JWKS', tone: 'green' },
      { id: 'validate', name: 'Validate all', detail: 'Signature, exp, iss, aud', tone: 'blue' },
      { id: 'none', name: 'alg: none', detail: 'And token-chosen algorithms', mark: 'REJECT', tone: 'rose', markTone: 'rose' },
      { id: 'short', name: 'Short-lived', detail: 'Access tokens: 5–15 minutes', tone: 'violet' },
    ],
    caption: 'A JWKS endpoint also makes key rotation painless.',
  },
  revocation: {
    title: 'Logout with JWTs',
    items: [
      { id: 'expiry', name: 'Short expiry', detail: 'It dies on its own, soon', holds: '1', tone: 'green' },
      { id: 'deny', name: 'Deny-list by jti', detail: 'Checked at the gateway', holds: '2', tone: 'orange' },
      { id: 'cutoff', name: '“Issued before X”', detail: 'A per-user timestamp', holds: '3', tone: 'violet' },
    ],
    caption: 'A stateless token can’t be deleted, so you limit its life or remember what to reject.',
  },
})

const compare = compareVisual({
  browser: {
    title: 'Where tokens live',
    sides: [{ name: 'HttpOnly cookie', holds: '🍪', tone: 'green' }, { name: 'localStorage', holds: 'JS', tone: 'rose' }],
    rows: [
      { id: 'xss', label: 'XSS can steal it', values: ['No', 'Yes'], win: 0 },
      { id: 'csrf', label: 'CSRF to defend', values: ['SameSite + tokens', 'Not needed'], win: 1 },
      { id: 'spa', label: 'For SPAs', values: ['BFF keeps tokens', 'Exposed to any XSS'], win: 0 },
    ],
    caption: 'Prefer HttpOnly; Secure; SameSite cookies. A backend-for-frontend keeps tokens off the browser.',
  },
})

export const sessionsAndTokens: TechnicalTopic = {
  kind: 'technical',
  id: 'sessions-and-tokens',
  title: 'Sessions vs Tokens',
  summary: 'Server-side sessions vs JWTs, JWT rules, refresh token rotation, browser storage and revocation.',
  steps: [
    {
      id: 'session',
      heading: 'Server-side sessions',
      explanation:
        'The client holds a **random session ID** in a cookie; the server looks it up in a store (Redis). Revocation is instant: delete the session. It needs a shared store to scale. Best for traditional web apps with one backend.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'jwt',
      heading: 'JWT access tokens',
      explanation:
        'The client holds a **signed token containing claims**. Any service verifies the signature with a public key, with no lookup: stateless, ideal for APIs, microservices and mobile. Revocation is hard: it’s valid until it expires.\n\nAnatomy: `header.payload.signature`, each Base64URL-encoded. Claims: `sub` (user), `iss` (issuer), `aud` (audience), `exp`, `iat`, plus custom ones like `scope`. It’s **signed, not encrypted**, so never put secrets in it.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'key-idea', text: 'Most large systems use both: short-lived JWTs plus revocable refresh tokens.' },
    },
    {
      id: 'jwt-rules',
      heading: 'JWT rules',
      explanation:
        'Use **asymmetric signing** (RS256 or ES256): the issuer signs with a private key; services verify with public keys from a **JWKS** endpoint, which also allows rotation.\n\nAlways validate signature, `exp`, `iss` and `aud`. Reject `alg: none` and don’t let the token choose its algorithm. Keep access tokens short-lived (**5–15 minutes**).',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'refresh',
      heading: 'Refresh tokens',
      explanation:
        'Refresh tokens give longer sessions. Store them server-side, or make them **rotate**: each use issues a new one and invalidates the old. If an old one is reused, assume theft and **revoke the whole family**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'browser',
      heading: 'Where the browser keeps them',
      explanation:
        'Prefer `HttpOnly; Secure; SameSite` cookies, which JavaScript can’t read, so XSS can’t steal them. Tokens in `localStorage` are exposed to any XSS.\n\nWith cookies, defend against **CSRF** using `SameSite=Lax/Strict` and CSRF tokens for state-changing requests. For SPAs, the **backend-for-frontend** pattern keeps tokens on the server and gives the browser only a session cookie.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'revocation',
      heading: 'Logout with JWTs',
      explanation:
        'Three tools: **short expiry**; a **deny-list** of revoked token IDs (`jti`) checked at the gateway; or a per-user “tokens issued before X are invalid” timestamp.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'tok-revoke',
      prompt: 'Which is easiest to revoke instantly?',
      options: ['A server-side session', 'A JWT access token', 'An ID token', 'A signed URL'],
      answer: 'A server-side session',
      explanation: 'Delete it from the store and the next request fails.',
      stepId: 'session',
    },
    {
      id: 'tok-secret',
      prompt: 'Why must you never put secrets in a JWT payload?',
      options: ['It’s signed, not encrypted, so anyone can read it', 'It makes the token too long', 'Claims are hashed', 'The signature would break'],
      answer: 'It’s signed, not encrypted, so anyone can read it',
      explanation: 'Base64URL is an encoding, not encryption.',
      stepId: 'jwt',
    },
    {
      id: 'tok-asym',
      prompt: 'Why prefer RS256 or ES256 for JWTs?',
      options: [
        'Services verify with public keys from JWKS; only the issuer holds the private key',
        'They produce shorter tokens',
        'They encrypt the payload',
        'They don’t expire',
      ],
      answer: 'Services verify with public keys from JWKS; only the issuer holds the private key',
      explanation: 'JWKS also allows key rotation.',
      stepId: 'jwt-rules',
    },
    {
      id: 'tok-validate',
      prompt: 'Which should a service reject outright?',
      options: ['A token with alg: none', 'A token with an aud claim', 'A token signed with ES256', 'A token with a kid header'],
      answer: 'A token with alg: none',
      explanation: 'Never let the token choose its own algorithm.',
      stepId: 'jwt-rules',
    },
    {
      id: 'tok-lifetime',
      prompt: 'How long should JWT access tokens live?',
      options: ['5–15 minutes', '30 days', 'Forever', '1 second'],
      answer: '5–15 minutes',
      explanation: 'Refresh tokens handle longer sessions.',
      stepId: 'jwt-rules',
    },
    {
      id: 'tok-reuse',
      prompt: 'An old, already-rotated refresh token is presented again. What should happen?',
      options: ['Assume theft and revoke the whole token family', 'Accept it once', 'Issue a new access token', 'Ignore it'],
      answer: 'Assume theft and revoke the whole token family',
      explanation: 'Rotation makes reuse a theft signal.',
      stepId: 'refresh',
    },
    {
      id: 'tok-storage',
      prompt: 'Where should a browser app keep its tokens?',
      options: ['HttpOnly, Secure, SameSite cookies, or behind a BFF', 'localStorage', 'sessionStorage', 'A global JavaScript variable'],
      answer: 'HttpOnly, Secure, SameSite cookies, or behind a BFF',
      explanation: 'JavaScript can’t read HttpOnly cookies, so XSS can’t steal them.',
      stepId: 'browser',
    },
    {
      id: 'tok-logout',
      prompt: 'How can you log a user out everywhere when using JWTs?',
      options: [
        'A per-user “issued before X is invalid” timestamp, or a jti deny-list',
        'Delete the JWT from the database',
        'Change the user’s password hash only',
        'You can’t',
      ],
      answer: 'A per-user “issued before X is invalid” timestamp, or a jti deny-list',
      explanation: 'Plus short expiry so stale tokens die quickly.',
      stepId: 'revocation',
    },
  ],
}
