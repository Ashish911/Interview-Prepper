import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Authentication/System Design
 * Masterclass 13 — Authentication.md, sections "Service-to-service
 * authentication" and "Interview playbook and cheat sheet" (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const user: FlowNode = { id: 'user', name: 'User', tone: 'violet' }
const idp: FlowNode = { id: 'idp', name: 'Cognito', sub: 'OIDC', tone: 'orange' }
const gateway: FlowNode = { id: 'gateway', name: 'Gateway', sub: 'checks JWT', tone: 'orange' }
const orders: FlowNode = { id: 'orders', name: 'Orders', sub: 'scopes', tone: 'blue' }
const payments: FlowNode = { id: 'payments', name: 'Payments', tone: 'blue' }

const frames: Record<string, FlowFrame> = {
  'edge-auth': {
    title: 'Authenticate at the edge',
    nodes: [user, idp, gateway, orders, payments],
    arrows: [
      { from: 'user', to: 'idp', label: 'log in' },
      { from: 'user', to: 'gateway', label: 'Bearer JWT' },
      { from: 'gateway', to: 'orders', label: 'forward token' },
      { from: 'orders', to: 'payments', label: 'mTLS or IAM role', tone: 'green' },
    ],
    caption: 'Log in via OIDC, validate at the gateway, check scopes in services, mTLS between them.',
  },
  webhook: {
    title: 'Verifying a webhook',
    nodes: [
      { id: 'stripe', name: 'Sender', sub: 'Stripe, GitHub', tone: 'violet' },
      { id: 'hook', name: 'Your endpoint', tone: 'blue' },
      { id: 'seen', name: 'Seen events', holds: 'evt_9', tone: 'green' },
    ],
    arrows: [
      { from: 'stripe', to: 'hook', label: 'body + HMAC + timestamp' },
      { from: 'hook', to: 'hook', label: 'constant-time compare' },
      { from: 'hook', to: 'seen', label: 'process once by ID', tone: 'green' },
    ],
    caption: 'Check the HMAC on the raw body, reject stale timestamps, and process idempotently.',
  },
  propagation: {
    title: 'Passing the user on',
    nodes: [
      { id: 'gw', name: 'Gateway', holds: 'token', tone: 'orange' },
      { id: 'orders', name: 'Orders', tone: 'blue' },
      { id: 'billing', name: 'Billing', holds: 'narrow', tone: 'green' },
    ],
    arrows: [
      { from: 'gw', to: 'orders', label: 'access token' },
      { from: 'orders', to: 'billing', label: 'exchanged token', tone: 'green' },
    ],
    caption: 'Forward the token, or exchange it for a narrower one per hop. A plain X-User-Id header can be forged.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  'zero-trust': {
    title: 'Zero trust',
    sides: [{ name: 'Perimeter', holds: 'wall', tone: 'rose' }, { name: 'Zero trust', holds: 'id', tone: 'green' }],
    rows: [
      { id: 'trust', label: 'Trusts', values: ['Our network', 'A verified identity'], win: 1 },
      { id: 'calls', label: 'Internal calls', values: ['Unchecked', 'Each authenticated'], win: 1 },
      { id: 'creds', label: 'Credentials', values: ['Shared, long-lived', 'Short-lived, per workload'], win: 1 },
    ],
    caption: '“It came from our network” is not proof of identity.',
  },
})

const board = boardVisual({
  methods: {
    title: 'The methods',
    items: [
      { id: 'mtls', name: 'mTLS', detail: 'Certs per service, via a mesh, SPIFFE', tone: 'green' },
      { id: 'cc', name: 'Client credentials', detail: 'Short JWT; works across orgs', tone: 'blue' },
      { id: 'iam', name: 'Workload identity', detail: 'IAM roles + SigV4: no secrets', tone: 'green' },
      { id: 'hmac', name: 'Signed requests', detail: 'HMAC of method, path, body, time', tone: 'violet' },
      { id: 'keys', name: 'API keys', detail: 'Weak alone: scope, rotate, hash', mark: 'WEAK', tone: 'orange', markTone: 'orange' },
    ],
    caption: 'Prefer identities the platform issues and rotates for you.',
  },
})

export const serviceToServiceAuth: TechnicalTopic = {
  kind: 'technical',
  id: 'service-to-service-auth',
  title: 'Service-to-Service Authentication',
  summary: 'Zero trust inside the network: mTLS, client credentials, workload identity, signed requests and identity propagation.',
  steps: [
    {
      id: 'zero-trust',
      heading: 'Zero trust',
      explanation:
        '“It came from our network” is not proof of identity. **Zero-trust** design authenticates every call between services. Use workload identities and short-lived credentials, never long-lived shared secrets baked into config.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'methods',
      heading: 'The methods',
      explanation:
        '**mTLS**: both sides present certificates that identify the service; usually via a service mesh (SPIFFE IDs, auto-rotated certificates). **OAuth client credentials**: a short-lived JWT from the auth server; works across organisations. **Cloud workload identity**: IAM roles for EC2, ECS tasks and EKS pods, requests signed with SigV4; no secrets to manage. **Signed requests (HMAC)**: caller signs method, path, body hash and timestamp; common for webhooks. **API keys**: identify the caller but are weak alone; rotate, scope and hash at rest.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'propagation',
      heading: 'Propagating the user’s identity',
      explanation:
        'Downstream services still need to know who the user is. Forward the original access token (simple; services must validate it), or use **token exchange** to mint a narrower internal token per hop (more secure).\n\nNever forward identity as a plain `X-User-Id` header that internal callers could fake, unless the path is locked down and authenticated by mTLS.',
      callout: { kind: 'watch-out', text: 'A plain X-User-Id header is an identity anyone inside can forge.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'webhook',
      heading: 'Verifying webhooks you receive',
      explanation:
        'Check the **HMAC signature against the raw body** using a constant-time comparison, reject old timestamps (for example over 5 minutes), and process **idempotently by event ID**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'edge-auth',
      heading: 'Interview playbook',
      explanation:
        'Place authentication at the edge: “Users log in through **Cognito with OIDC**; the **API gateway validates the JWT** and forwards it; **services check scopes**; service-to-service calls use **mTLS or IAM roles**.” Then mention token lifetime and revocation.\n\nBrute force → rate limit per account and IP, progressive delays. Long sessions → rotating refresh tokens with reuse detection. Enterprise customers → SSO via SAML/OIDC + SCIM.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 's2s-network',
      prompt: 'Under zero trust, is a call from inside your private network authenticated?',
      options: ['No: every call between services must be authenticated', 'Yes, by being inside', 'Only if it uses HTTPS', 'Only for writes'],
      answer: 'No: every call between services must be authenticated',
      explanation: 'Network location is not proof of identity.',
      stepId: 'zero-trust',
    },
    {
      id: 's2s-aws',
      prompt: 'On AWS, what is the ideal way for an ECS task to authenticate to AWS services?',
      options: ['An IAM role, with requests signed by SigV4', 'An access key in an environment variable', 'A shared API key', 'Basic auth'],
      answer: 'An IAM role, with requests signed by SigV4',
      explanation: 'Workload identity means no secrets to manage.',
      stepId: 'methods',
    },
    {
      id: 's2s-mtls',
      prompt: 'How is mTLS between services usually run in practice?',
      options: [
        'Through a service mesh with auto-rotated certificates',
        'With hand-copied certificates that never expire',
        'With API keys in headers',
        'By the database',
      ],
      answer: 'Through a service mesh with auto-rotated certificates',
      explanation: 'SPIFFE IDs identify each workload.',
      stepId: 'methods',
    },
    {
      id: 's2s-api-key',
      prompt: 'What is true of API keys?',
      options: [
        'They identify the caller but are weak alone; rotate, scope and hash them',
        'They are as strong as mTLS',
        'They never need rotating',
        'They replace authorization',
      ],
      answer: 'They identify the caller but are weak alone; rotate, scope and hash them',
      explanation: 'Pair them with OAuth or signed requests for stronger guarantees.',
      stepId: 'methods',
    },
    {
      id: 's2s-exchange',
      prompt: 'What does token exchange give you over forwarding the user’s token?',
      options: [
        'A narrower internal token minted per hop',
        'A longer-lived token',
        'No need to validate tokens',
        'The user’s password',
      ],
      answer: 'A narrower internal token minted per hop',
      explanation: 'More secure than passing one broad token everywhere.',
      stepId: 'propagation',
    },
    {
      id: 's2s-webhook',
      prompt: 'Which is part of verifying an incoming webhook?',
      options: [
        'Reject timestamps older than about 5 minutes',
        'Compare the signature with ==',
        'Verify against the parsed JSON instead of the raw body',
        'Process every delivery, even duplicates',
      ],
      answer: 'Reject timestamps older than about 5 minutes',
      explanation: 'Also: HMAC on the raw body, constant-time comparison, idempotency by event ID.',
      stepId: 'webhook',
    },
  ],
}
