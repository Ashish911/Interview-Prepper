import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Authentication/System Design
 * Masterclass 13 — Authentication.md, section "OAuth 2.0, OpenID Connect and
 * SSO" (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const user: FlowNode = { id: 'user', name: 'Browser', tone: 'violet' }
const app = (holds?: string): FlowNode => ({ id: 'app', name: 'App', sub: 'client', holds, tone: 'blue' })
const idp: FlowNode = { id: 'idp', name: 'Auth server', sub: 'Cognito, Okta', tone: 'orange' }
const api: FlowNode = { id: 'api', name: 'API', sub: 'resource server', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  'code-flow': {
    title: 'Code + PKCE: get the code',
    nodes: [user, app('verif'), idp, api],
    arrows: [
      { from: 'app', to: 'user', label: 'redirect + code_challenge' },
      { from: 'user', to: 'idp', label: 'log in, approve scopes' },
      { from: 'idp', to: 'user', label: 'one-time code' },
      { from: 'user', to: 'app', label: 'code' },
    ],
    caption: 'The user logs in at the auth server, never at the app; the app gets a one-time code.',
  },
  exchange: {
    title: 'Code + PKCE: use the token',
    nodes: [user, app('tokens'), idp, api],
    arrows: [
      { from: 'app', to: 'idp', label: 'code + code_verifier' },
      { from: 'idp', to: 'app', label: 'access, refresh, ID token', tone: 'green' },
      { from: 'app', to: 'api', label: 'Bearer access token' },
      { from: 'api', to: 'api', label: 'verify sig, exp, aud, scope' },
    ],
    caption: 'Only the app that made the challenge holds the verifier, so a stolen code is useless.',
  },
  roles: {
    title: 'Four roles',
    nodes: [
      { id: 'user', name: 'User', sub: 'owner', tone: 'violet' },
      { id: 'app', name: 'Client', sub: 'the app', tone: 'blue' },
      { id: 'as', name: 'Auth srv', sub: 'Cognito…', tone: 'orange' },
      { id: 'api', name: 'Your API', sub: 'resource', tone: 'green' },
    ],
    arrows: [
      { from: 'user', to: 'as', label: 'logs in, consents' },
      { from: 'as', to: 'app', label: 'tokens' },
      { from: 'app', to: 'api', label: 'access token', tone: 'green' },
    ],
    caption: 'OAuth delegates authorization; OIDC adds an ID token saying who the user is; SSO reuses one login.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  grants: {
    title: 'Grant types',
    items: [
      { id: 'code', name: 'Auth code + PKCE', detail: 'Users: web, SPA, mobile', mark: 'USERS', tone: 'green', markTone: 'green' },
      { id: 'client', name: 'Client credentials', detail: 'Service to service, no user', mark: 'SERVICES', tone: 'blue', markTone: 'blue' },
      { id: 'device', name: 'Device code', detail: 'TVs and CLIs', tone: 'violet' },
      { id: 'refresh', name: 'Refresh token', detail: 'New access tokens silently', tone: 'paper' },
      { id: 'old', name: 'Implicit, password', mark: 'DEPRECATED', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Pick the grant by who’s calling.',
  },
  tokens: {
    title: 'Token types',
    items: [
      { id: 'access', name: 'Access token', detail: 'For APIs', mark: 'API', tone: 'green', markTone: 'green' },
      { id: 'id', name: 'ID token', detail: 'For the client: who logged in', mark: 'NOT API', tone: 'orange', markTone: 'rose' },
      { id: 'refresh', name: 'Refresh token', detail: 'Long-lived; only to the auth server', mark: 'AUTH SRV', tone: 'violet', markTone: 'violet' },
    ],
    caption: 'In Spring Boot, oauth2-resource-server validates JWTs from an issuer URI in a few lines.',
  },
})

const compare = compareVisual({
  sso: {
    title: 'Enterprise SSO',
    sides: [{ name: 'SAML', holds: 'XML', tone: 'paper' }, { name: 'OIDC', holds: 'JWT', tone: 'green' }],
    rows: [
      { id: 'format', label: 'Format', values: ['XML, older', 'JSON / JWT'] },
      { id: 'for', label: 'Suits', values: ['Enterprise web SSO', 'APIs and mobile'], win: 1 },
      { id: 'scim', label: 'Provisioning', values: ['Add SCIM', 'Add SCIM'] },
    ],
    caption: 'Many SaaS products support both, plus SCIM to provision and deprovision users automatically.',
  },
})

export const oauthAndOidc: TechnicalTopic = {
  kind: 'technical',
  id: 'oauth-and-oidc',
  title: 'OAuth 2.0, OIDC and SSO',
  summary: 'Delegation vs identity, the authorization code flow with PKCE, grant and token types, and enterprise SSO.',
  steps: [
    {
      id: 'roles',
      heading: 'OAuth vs OpenID Connect',
      explanation:
        '**OAuth 2.0** is for *authorization delegation*: letting an app act on a user’s behalf without seeing their password. **OpenID Connect** (OIDC) is a thin identity layer on top that adds *authentication*: an ID token saying who the user is. **SSO** lets one login at an identity provider serve many apps.\n\nThe roles: **resource owner** (the user), **client** (the app), **authorization server** (Cognito, Auth0, Okta, Keycloak) and **resource server** (your API).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'code-flow',
      heading: 'Authorization code + PKCE',
      explanation:
        'The default for web, mobile and SPAs. The app redirects the user to the auth server with a `code_challenge`; the user logs in and approves scopes; the auth server redirects back with a **one-time code**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'exchange',
      heading: 'Exchanging the code',
      explanation:
        'The app exchanges the code plus its `code_verifier` for an access token, a refresh token and an ID token, then calls the API with the access token. The API verifies signature, `exp`, `aud` and `scope`.\n\n**PKCE** exists so that an intercepted code can’t be redeemed: only the app that created the challenge has the verifier.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'grants',
      heading: 'Grant types',
      explanation:
        '**Authorization code + PKCE**: users in web, SPA and mobile apps. **Client credentials**: service-to-service, no user. **Device code**: TVs and CLIs without a browser. **Refresh token**: new access tokens silently. **Implicit** and **resource owner password**: deprecated; don’t use.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'tokens',
      heading: 'Token types',
      explanation:
        'The **access token** is for APIs. The **ID token** (always a JWT) is for the client to learn who logged in; never send it to APIs as an access token. The **refresh token** is long-lived and only goes to the authorization server.\n\nIn Spring Boot, `spring-boot-starter-oauth2-resource-server` validates JWTs from an issuer URI in a few lines of config; `oauth2-client` handles the login flow.',
      callout: { kind: 'watch-out', text: 'Never send the ID token to an API in place of an access token.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'sso',
      heading: 'Enterprise SSO',
      explanation:
        '**SAML** is older, XML-based and still common for enterprise web SSO. **OIDC** is JSON/JWT-based and suits APIs and mobile. Many SaaS products support both. Add **SCIM** for automatic user provisioning and deprovisioning from the customer’s directory.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'oauth-vs-oidc',
      prompt: 'What does OpenID Connect add on top of OAuth 2.0?',
      options: ['Password storage', 'Encryption of API traffic', 'Rate limiting', 'Authentication: an ID token saying who the user is'],
      answer: 'Authentication: an ID token saying who the user is',
      explanation: 'OAuth alone is about delegating access, not identifying the user.',
      stepId: 'roles',
    },
    {
      id: 'oauth-resource',
      prompt: 'In OAuth terms, what is your API?',
      options: ['The resource owner', 'The resource server', 'The authorization server', 'The client'],
      answer: 'The resource server',
      explanation: 'The client is the app; the authorization server issues tokens; the resource owner is the user.',
      stepId: 'roles',
    },
    {
      id: 'oauth-pkce',
      prompt: 'Why does PKCE exist?',
      options: [
        'So an intercepted authorization code can’t be redeemed by someone else',
        'To replace refresh tokens',
        'To let the app see the user’s password',
        'To encrypt the access token',
      ],
      answer: 'So an intercepted authorization code can’t be redeemed by someone else',
      explanation: 'Only the app that created the challenge holds the code_verifier.',
      stepId: 'exchange',
    },
    {
      id: 'oauth-service',
      prompt: 'Which grant suits service-to-service calls with no user?',
      options: ['Client credentials', 'Device code', 'Implicit', 'Authorization code + PKCE'],
      answer: 'Client credentials',
      explanation: 'The service gets a short-lived token for itself.',
      stepId: 'grants',
    },
    {
      id: 'oauth-tv',
      prompt: 'Which grant suits a smart TV app with no browser?',
      options: ['Implicit', 'Resource owner password', 'Client credentials', 'Device code'],
      answer: 'Device code',
      explanation: 'The user approves on another device.',
      stepId: 'grants',
    },
    {
      id: 'oauth-deprecated',
      prompt: 'Which grant is deprecated?',
      options: ['Refresh token', 'Authorization code + PKCE', 'Client credentials', 'Implicit'],
      answer: 'Implicit',
      explanation: 'Implicit and resource owner password should not be used.',
      stepId: 'grants',
    },
    {
      id: 'oauth-id-token',
      prompt: 'Who is the ID token meant for?',
      options: ['The client app, to learn who logged in', 'Other users', 'Your APIs, as a bearer token', 'The database'],
      answer: 'The client app, to learn who logged in',
      explanation: 'APIs take access tokens, never ID tokens.',
      stepId: 'tokens',
    },
    {
      id: 'oauth-scim',
      prompt: 'An enterprise customer wants users created and removed automatically from their directory. What do you add?',
      options: ['HSTS', 'SCIM', 'PKCE', 'JWKS'],
      answer: 'SCIM',
      explanation: 'SCIM handles provisioning and deprovisioning alongside SAML or OIDC SSO.',
      stepId: 'sso',
    },
  ],
}
