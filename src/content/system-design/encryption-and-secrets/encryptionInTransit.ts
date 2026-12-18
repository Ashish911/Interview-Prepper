import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Encryption and Secrets/System Design
 * Masterclass 15 — Encryption and secrets.md, sections "Fundamentals" and
 * "Encryption in transit" (ADR-0001). Nothing here may contradict it; new
 * facts go back into it.
 */

const client = (holds?: string): FlowNode => ({ id: 'client', name: 'Client', holds, tone: 'violet' })
const server = (holds?: string): FlowNode => ({ id: 'server', name: 'Server', sub: 'CA-signed cert', holds, tone: 'blue' })

const frames: Record<string, FlowFrame> = {
  handshake: {
    title: 'TLS 1.3 handshake',
    nodes: [client(), server()],
    arrows: [
      { from: 'client', to: 'server', label: 'cipher suites + key share' },
      { from: 'server', to: 'client', label: 'key share + certificate' },
    ],
    caption: 'One round trip: each side sends a key share, and the server proves who it is.',
  },
  keys: {
    title: 'Session keys',
    nodes: [client('keys'), server('keys')],
    arrows: [
      { from: 'client', to: 'client', label: 'derive keys (ECDHE)' },
      { from: 'server', to: 'server', label: 'derive keys (ECDHE)' },
      { from: 'client', to: 'server', label: 'AES-GCM data', tone: 'green' },
    ],
    caption: 'Both derive the same session keys, so a later key theft can’t decrypt today’s traffic.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  primitives: {
    title: 'Building blocks',
    items: [
      { id: 'symmetric', name: 'Symmetric', detail: 'AES-256-GCM: bulk data', tone: 'blue' },
      { id: 'asymmetric', name: 'Asymmetric', detail: 'X25519, RSA-OAEP: key exchange', tone: 'violet' },
      { id: 'signature', name: 'Signature', detail: 'Ed25519, ECDSA: JWTs, releases', tone: 'green' },
      { id: 'hash', name: 'Hash / MAC', detail: 'SHA-256; HMAC for webhooks', tone: 'orange' },
      { id: 'password', name: 'Password hash', detail: 'Argon2id, bcrypt: slow on purpose', tone: 'rose' },
    ],
    caption: 'Never invent your own; spend design effort on key management. Never reuse a GCM nonce.',
  },
  certs: {
    title: 'Certificates',
    items: [
      { id: 'public', name: 'Public endpoints', detail: 'ACM (free, auto-renew) or Let’s Encrypt', tone: 'green' },
      { id: 'internal', name: 'Internal mTLS', detail: 'Private CA: short-lived, rotated', tone: 'blue' },
      { id: 'expiry', name: 'Monitor expiry', detail: 'Expired certs cause big outages', mark: 'WATCH', tone: 'rose', markTone: 'rose' },
      { id: 'reencrypt', name: 'Re-encrypt past the LB', detail: 'For PCI, healthcare', tone: 'violet' },
      { id: 'harden', name: 'Harden', detail: 'HSTS, no TLS 1.0/1.1, AEAD suites', tone: 'orange' },
    ],
    caption: 'TLS often ends at the load balancer or CDN; sensitive paths re-encrypt to the targets.',
  },
})

const stack = stackVisual({
  states: {
    title: 'Three states of data',
    layers: [
      { id: 'rest', name: 'At rest', note: 'Storage encryption + keys', tone: 'blue' },
      { id: 'transit', name: 'In transit', note: 'TLS', tone: 'green' },
      { id: 'use', name: 'In use', note: 'Hardest: Nitro Enclaves', tone: 'violet' },
    ],
    caption: 'Threat model first: disk encryption doesn’t stop someone who owns the running app.',
  },
})

export const encryptionInTransit: TechnicalTopic = {
  kind: 'technical',
  id: 'encryption-in-transit',
  title: 'Crypto Basics and TLS',
  summary: 'The building blocks, the three states of data, how TLS 1.3 works, certificates and where TLS terminates.',
  steps: [
    {
      id: 'primitives',
      heading: 'The building blocks',
      explanation:
        'Never invent your own cryptography; spend design effort on **key management**.\n\n**Symmetric** (AES-256-GCM, ChaCha20-Poly1305): same key both ways; bulk data. **Asymmetric** (RSA-OAEP, ECDH X25519): key exchange, wrapping small secrets. **Signature** (ECDSA, Ed25519, RSA-PSS): private signs, public verifies; JWTs, releases, certificates. **Hash** (SHA-256, SHA-3, BLAKE3): one-way fingerprint. **MAC** (HMAC-SHA256): keyed hash proving integrity and origin; webhooks. **Password hash** (Argon2id, bcrypt): deliberately slow.',
      callout: { kind: 'watch-out', text: 'Use authenticated encryption like AES-GCM, and never reuse a nonce with the same key.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'states',
      heading: 'Three states of data, and threat models',
      explanation:
        '**In transit**: over a network → TLS. **At rest**: disks, databases, backups → storage encryption plus key management. **In use**: in memory while processing → hardest; confidential computing (AWS Nitro Enclaves).\n\n**Threat model first.** Disk encryption protects against stolen disks and decommissioned hardware. It does **not** protect against someone who compromises the running app or a database user: they see decrypted data.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'handshake',
      heading: 'How TLS 1.3 works',
      explanation:
        'Use TLS 1.2 or 1.3 everywhere, **including inside your private network**: zero trust assumes the network is hostile. TLS gives confidentiality, integrity and server authentication; mTLS adds client authentication.\n\nThe client sends supported cipher suites and a key share. The server replies with its key share and its certificate, signed by a CA the client trusts.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'keys',
      heading: 'Forward secrecy',
      explanation:
        'Both sides derive the same session keys (**ECDHE**), giving **forward secrecy**: recording traffic today and stealing the server’s private key later doesn’t decrypt it. Data then flows under AES-GCM or ChaCha20.\n\nTLS 1.3 completes the handshake in **one round trip** (and can resume with zero), versus two for TLS 1.2.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'certs',
      heading: 'Certificates and termination',
      explanation:
        'Public endpoints: **AWS Certificate Manager** (free, auto-renewing on ALB and CloudFront) or Let’s Encrypt. Internal mTLS: a **private CA** (AWS Private CA, Vault PKI, or the mesh’s CA) issuing short-lived, auto-rotated certificates. **Monitor expiry**: expired certificates have caused many high-profile outages.\n\nTLS often terminates at the load balancer or CDN. For sensitive data or compliance (PCI DSS, healthcare), **re-encrypt** to the targets, or terminate in the mesh sidecar.\n\n**Hardening**: HSTS, disable SSLv3 and TLS 1.0/1.1, prefer AEAD suites.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'tls-mac',
      prompt: 'Which primitive proves a webhook came from you and wasn’t modified, using a shared secret?',
      options: ['HMAC-SHA256', 'SHA-256', 'AES-GCM', 'Argon2id'],
      answer: 'HMAC-SHA256',
      explanation: 'A MAC is a keyed hash proving integrity and origin.',
      stepId: 'primitives',
    },
    {
      id: 'tls-nonce',
      prompt: 'What must you never do with AES-GCM?',
      options: ['Reuse a nonce with the same key', 'Use a 256-bit key', 'Authenticate the ciphertext', 'Encrypt bulk data'],
      answer: 'Reuse a nonce with the same key',
      explanation: 'Security collapses if a nonce repeats under one key.',
      stepId: 'primitives',
    },
    {
      id: 'tls-threat',
      prompt: 'Encryption at rest is on. Is the data safe from a compromised app server?',
      options: [
        'No: the running app sees decrypted data',
        'Yes, completely',
        'Yes, if the disk is SSD',
        'Only if TLS is on',
      ],
      answer: 'No: the running app sees decrypted data',
      explanation: 'Disk encryption protects against stolen disks, not compromised processes.',
      stepId: 'states',
    },
    {
      id: 'tls-internal',
      prompt: 'Should traffic inside your private network use TLS?',
      options: ['Yes: zero trust assumes the network is hostile', 'No: the network is private', 'Only for writes', 'Only across regions'],
      answer: 'Yes: zero trust assumes the network is hostile',
      explanation: 'mTLS also authenticates the client.',
      stepId: 'handshake',
    },
    {
      id: 'tls-forward',
      prompt: 'What does forward secrecy guarantee?',
      options: [
        'Recorded traffic stays safe even if the server’s private key is stolen later',
        'The handshake takes zero round trips',
        'Certificates never expire',
        'Clients are authenticated',
      ],
      answer: 'Recorded traffic stays safe even if the server’s private key is stolen later',
      explanation: 'Session keys come from ephemeral ECDHE exchanges.',
      stepId: 'keys',
    },
    {
      id: 'tls-rtt',
      prompt: 'How many round trips does a fresh TLS 1.3 handshake take?',
      options: ['One', 'Two', 'Three', 'Zero, always'],
      answer: 'One',
      explanation: 'TLS 1.2 needs two; 1.3 can resume with zero.',
      stepId: 'keys',
    },
    {
      id: 'tls-reencrypt',
      prompt: 'TLS terminates at the load balancer, but you handle card data. What should you do?',
      options: ['Re-encrypt from the load balancer to the targets', 'Nothing more', 'Disable HSTS', 'Use TLS 1.0 internally'],
      answer: 'Re-encrypt from the load balancer to the targets',
      explanation: 'Or terminate in the service mesh sidecar.',
      stepId: 'certs',
    },
  ],
}
