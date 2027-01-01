import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 5 (sessions or JWTs, and JWT mistakes) and its
 * practice questions Q21 to Q23 (ADR-0001). Nothing here may contradict it;
 * new facts go back into the masterclass.
 */

const compare = compareVisual({
  'session-or-jwt': {
    title: 'Session or JWT?',
    sides: [
      { name: 'Server session', holds: 'ID', tone: 'blue' },
      { name: 'JWT access token', holds: 'JWT', tone: 'violet' },
    ],
    rows: [
      { id: 'holds', label: 'The client holds', values: ['A random ID', 'Claims anyone can read'] },
      { id: 'logout', label: 'Logging out', values: ['Effective at once', 'Valid until it expires'], win: 0 },
      { id: 'cost', label: 'Cost per request', values: ['A lookup, often Redis', 'A signature check'], win: 1 },
      { id: 'best', label: 'Best for', values: ['Browser web apps', 'Service-to-service'] },
    ],
    caption: 'Each wins somewhere. Pick by who the client is.',
  },
})

const flow = cacheFlowVisual({
  'a-simple-default': {
    title: 'Backend for frontend',
    nodes: [
      { id: 'browser', name: 'Browser', holds: 'COOKIE', tone: 'orange' },
      { id: 'bff', name: 'Shop server', sub: 'holds the tokens', tone: 'blue' },
      { id: 'api', name: 'Orders API', tone: 'green' },
    ],
    arrows: [
      { from: 'browser', to: 'bff', label: 'HttpOnly session cookie' },
      { from: 'bff', to: 'api', label: 'short-lived JWT' },
    ],
    caption: 'A session for the browser, short-lived JWTs between services.',
  },
})

const board = boardVisual({
  'jwt-mistakes': {
    title: 'JWT mistakes',
    items: [
      { id: 'checks', name: 'Skipping checks', detail: 'signature with a fixed algorithm, then issuer, audience, expiry', mark: 'VERIFY', tone: 'rose' },
      { id: 'decode', name: 'Decoding, not verifying', detail: 'jwt.decode() only reads; jwt.verify() checks', mark: 'VERIFY', tone: 'orange' },
      { id: 'secrets', name: 'Secrets inside', detail: 'the payload is encoded, not encrypted', mark: 'PUBLIC', tone: 'violet' },
      { id: 'long', name: 'Long lifetimes', detail: 'keep access tokens to 5–15 minutes', mark: 'SHORT', tone: 'blue' },
      { id: 'storage', name: 'localStorage', detail: 'any XSS bug can read it', mark: 'NO', tone: 'green' },
    ],
    caption: 'Never let the token’s own header choose the algorithm.',
  },
})

export const secSessionsOrJwts: TechnicalTopic = {
  kind: 'technical',
  id: 'sessions-or-jwts',
  title: 'Sessions or JWTs',
  summary: 'Which to use where, and the JWT checks people skip.',
  steps: [
    {
      id: 'session-or-jwt',
      heading: 'Session or JWT?',
      explanation:
        'A server-side session gives the client a random ID, and logging out works at once. A JWT gives it signed claims anyone can read: no lookup per request, but it stays valid until it expires.\n\nA `401` means we don’t know who you are. A `403` means we know, and the answer is no.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'a-simple-default',
      heading: 'A simple default',
      explanation:
        'Use a session in an `HttpOnly` cookie between the browser and your server, and short-lived JWTs between services.\n\nWhen a server sits between the browser and the APIs like this and holds the tokens, it is called a **backend for frontend** (BFF).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'jwt-mistakes',
      heading: 'JWT mistakes',
      explanation:
        'Verify the signature with a **fixed algorithm**, then the issuer, audience and expiry. Decoding a token isn’t checking it. The payload is encoded, not encrypted, so put no secrets in it.\n\nKeep access tokens to about 5 to 15 minutes, with refresh tokens that change on every use, so a reused one signals theft.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'issuer-and-audience',
      heading: 'Issuer and audience in Spring',
      explanation:
        'In Spring Boot, two settings cover the issuer and the audience.\n\nWithout the audience check, a token issued for a different service at your company would also work here.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://login.shop.example
          audiences: orders-api`,
      },
    },
  ],
  questions: [
    {
      id: 'sec-sessions-or-jwts-q1',
      prompt: 'Sessions or JWTs for a normal web app?',
      options: [
        'JWTs in localStorage',
        'Sessions in an HttpOnly cookie: simpler, and logging out works at once',
        'Both, in the URL',
        'Neither: basic auth',
      ],
      answer: 'Sessions in an HttpOnly cookie: simpler, and logging out works at once',
      explanation: 'JWTs suit calls between services, where avoiding a lookup matters.',
      stepId: 'session-or-jwt',
    },
    {
      id: 'sec-sessions-or-jwts-q2',
      prompt: 'What must you check on a JWT?',
      options: [
        'That it decodes',
        'Its length',
        'The signature with a fixed algorithm, then issuer, audience and expiry',
        'Only the expiry',
      ],
      answer: 'The signature with a fixed algorithm, then issuer, audience and expiry',
      explanation: 'Decoding it isn’t checking it.',
      stepId: 'jwt-mistakes',
    },
    {
      id: 'sec-sessions-or-jwts-q3',
      prompt: 'A user logs out, but their JWT still works. What are your options?',
      options: [
        'Nothing can be done',
        'Delete the user',
        'Keep access tokens very short and revoke the refresh token; for immediate effect, list revoked token IDs or use sessions',
        'Change the signing key every minute',
      ],
      answer: 'Keep access tokens very short and revoke the refresh token; for immediate effect, list revoked token IDs or use sessions',
      explanation: 'A JWT stays valid until it expires.',
      stepId: 'jwt-mistakes',
    },
    {
      id: 'sec-sessions-or-jwts-q4',
      prompt: 'Without an audience check, what goes wrong?',
      options: [
        'Tokens expire too soon',
        'A token issued for a different service at your company also works here',
        'Logins become slow',
        'Refresh tokens stop working',
      ],
      answer: 'A token issued for a different service at your company also works here',
      explanation: 'In Spring Boot, set issuer-uri and audiences.',
      stepId: 'issuer-and-audience',
    },
    {
      id: 'sec-sessions-or-jwts-q5',
      prompt: 'What is a backend for frontend (BFF)?',
      options: [
        'A server between the browser and the APIs that holds the tokens, giving the browser only a session cookie',
        'A second database',
        'A React library',
        'A CDN',
      ],
      answer: 'A server between the browser and the APIs that holds the tokens, giving the browser only a session cookie',
      explanation: 'The browser never holds the tokens.',
      stepId: 'a-simple-default',
    },
    {
      id: 'sec-sessions-or-jwts-q6',
      prompt: 'What is the difference between a 401 and a 403?',
      options: [
        'None',
        '401: we don’t know who you are. 403: we know, and the answer is no',
        '401: server error. 403: client error',
        '401: rate limited. 403: not found',
      ],
      answer: '401: we don’t know who you are. 403: we know, and the answer is no',
      explanation: 'Authentication is who you are; authorisation is what you may do.',
      stepId: 'session-or-jwt',
    },
  ],
}
