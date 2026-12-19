import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Encryption and Secrets/System Design
 * Masterclass 15 — Encryption and secrets.md, sections "Hashing, signing and
 * key rotation" and "Interview playbook and cheat sheet" (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const signer = (holds: string): FlowNode => ({ id: 'signer', name: 'Issuer', sub: 'signs JWTs', holds, tone: 'orange' })
const jwks = (holds: string): FlowNode => ({ id: 'jwks', name: 'JWKS', sub: 'published keys', holds, tone: 'paper' })
const verifier: FlowNode = { id: 'verifier', name: 'Services', sub: 'verify by kid', tone: 'blue' }

const frames: Record<string, FlowFrame> = {
  'add-key': {
    title: 'Add the new key',
    nodes: [signer('k1'), jwks('k1, k2'), verifier],
    arrows: [
      { from: 'signer', to: 'verifier', label: 'tokens with kid=k1' },
      { from: 'jwks', to: 'verifier', label: 'accept k1 and k2', later: true },
    ],
    caption: 'Publish the next key first, so verifiers trust both before anything is signed with it.',
  },
  switch: {
    title: 'Switch, then retire',
    nodes: [signer('k2'), jwks('k2'), verifier],
    arrows: [
      { from: 'signer', to: 'verifier', label: 'tokens with kid=k2', tone: 'green' },
      { from: 'jwks', to: 'verifier', label: 'k1 retired', later: true },
    ],
    caption: 'Once no live token uses k1, retire it. No downtime at any step.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  pick: {
    title: 'Pick the right tool',
    items: [
      { id: 'unchanged', name: 'File unchanged?', mark: 'SHA-256', tone: 'blue', markTone: 'blue' },
      { id: 'webhook', name: 'Webhook from us?', detail: 'Shared secret', mark: 'HMAC', tone: 'orange', markTone: 'orange' },
      { id: 'anyone', name: 'Anyone can verify?', detail: 'But nobody can forge', mark: 'SIGNATURE', tone: 'green', markTone: 'green' },
      { id: 'password', name: 'Store a password?', mark: 'ARGON2ID', tone: 'violet', markTone: 'violet' },
      { id: 'pseudo', name: 'Pseudonymise email?', detail: 'Can’t be brute-forced from a list', mark: 'KEYED HMAC', tone: 'paper' },
    ],
    caption: 'Each question has one right primitive.',
  },
})

const compare = compareVisual({
  shredding: {
    title: 'Two forward-looking ideas',
    sides: [{ name: 'Crypto-shred', holds: 'key', tone: 'rose' }, { name: 'Post-quantum', holds: 'PQ', tone: 'violet' }],
    rows: [
      { id: 'what', label: 'What', values: ['A key per user, deleted', 'ML-KEM, ML-DSA (2024)'] },
      { id: 'why', label: 'Why', values: ['GDPR in immutable stores', 'Quantum breaks RSA, ECC'] },
      { id: 'say', label: 'Say in interviews', values: ['Backups unreadable too', 'Crypto-agility'] },
    ],
    caption: 'Design so algorithms can be swapped; hybrid post-quantum key exchange is rolling out in TLS.',
  },
})

const stack = stackVisual({
  playbook: {
    title: 'The interview sentence',
    layers: [
      { id: 'secrets', name: 'Secrets Manager', note: 'Fetched by IAM role, auto-rotated', tone: 'violet' },
      { id: 'field', name: 'Field-level for PII', tone: 'orange' },
      { id: 'rest', name: 'KMS at rest', tone: 'blue' },
      { id: 'tls', name: 'TLS everywhere', note: 'mTLS inside', tone: 'green' },
    ],
    caption: 'Be ready to explain envelope encryption if asked.',
  },
})

export const signingAndRotation: TechnicalTopic = {
  kind: 'technical',
  id: 'signing-and-rotation',
  title: 'Hashing, Signing and Key Rotation',
  summary: 'Picking hash, HMAC or signature, zero-downtime key rotation, crypto-shredding and the interview sentence.',
  steps: [
    {
      id: 'pick',
      heading: 'Pick the right tool',
      explanation:
        '**Is this file unchanged?** SHA-256 checksum. **Did this webhook come from us, unmodified?** HMAC-SHA256 with a shared secret. **Can anyone verify it came from us without being able to forge it?** A digital signature (Ed25519, ECDSA): JWTs, software artefacts (Sigstore cosign), documents. **Store a password?** Argon2id or bcrypt. **Pseudonymise an email for analytics?** A keyed HMAC, so outsiders can’t brute-force it from a list of emails.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'add-key',
      heading: 'Zero-downtime rotation: prepare',
      explanation:
        '1 Tag everything with a **key ID** (`kid` in JWT headers, a key version stored with ciphertext). 2 Add the new key; verifiers and decryptors accept **both** old and new.\n\nPublish JWT verification keys through a **JWKS** endpoint listing current and next keys, so clients pick up new keys automatically.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'switch',
      heading: 'Zero-downtime rotation: switch',
      explanation:
        '3 Switch signers and encryptors to the new key. 4 Re-encrypt old data lazily on access, or in a background job, if required. 5 Retire the old key once nothing uses it, keeping it for decryption only if old backups need it.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'key-idea', text: 'Design every key to be rotatable: store a key ID with everything it protects.' },
    },
    {
      id: 'shredding',
      heading: 'Crypto-shredding and post-quantum',
      explanation:
        '**Crypto-shredding**: encrypt each user’s or tenant’s data with its own key. Deleting the key makes all copies, including backups and logs, unreadable: GDPR erasure in immutable stores.\n\n**Post-quantum**: large quantum computers would break RSA and elliptic-curve key exchange. NIST standardised **ML-KEM** and **ML-DSA** in 2024, and hybrid post-quantum key exchange is rolling out in TLS. In interviews, mention **crypto-agility**: design so algorithms can be swapped.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'playbook',
      heading: 'The interview sentence',
      explanation:
        '“**TLS everywhere** with mTLS inside, **KMS-backed encryption at rest**, **field-level encryption for PII**, secrets in **Secrets Manager fetched by IAM role** and rotated automatically.” Be ready to explain envelope encryption if asked.',
      illustration: { kind: 'visual', visual: stack },
    },
  ],
  questions: [
    {
      id: 'sign-pick',
      prompt: 'Anyone must be able to verify a release came from you, without being able to forge it. What do you use?',
      options: ['A digital signature (Ed25519, ECDSA)', 'HMAC-SHA256', 'SHA-256 checksum', 'AES-GCM'],
      answer: 'A digital signature (Ed25519, ECDSA)',
      explanation: 'HMAC needs a shared secret, so anyone who can verify can also forge.',
      stepId: 'pick',
    },
    {
      id: 'sign-pseudo',
      prompt: 'How should you pseudonymise emails for analytics?',
      options: ['A keyed HMAC', 'Plain SHA-256', 'Base64 encoding', 'Reversing the string'],
      answer: 'A keyed HMAC',
      explanation: 'A plain hash can be brute-forced from a list of known emails.',
      stepId: 'pick',
    },
    {
      id: 'sign-kid',
      prompt: 'What makes zero-downtime key rotation possible?',
      options: [
        'A key ID stored with everything a key protects',
        'Rotating at midnight',
        'Using one key forever',
        'Encrypting the key ID',
      ],
      answer: 'A key ID stored with everything a key protects',
      explanation: 'Verifiers can then pick the right key while old and new coexist.',
      stepId: 'add-key',
    },
    {
      id: 'sign-order',
      prompt: 'Rotating a JWT signing key: what happens before signers switch to the new key?',
      options: [
        'Verifiers start accepting both old and new keys',
        'The old key is deleted',
        'All tokens are revoked',
        'Users are logged out',
      ],
      answer: 'Verifiers start accepting both old and new keys',
      explanation: 'Publish the next key in JWKS first.',
      stepId: 'add-key',
    },
    {
      id: 'sign-retire',
      prompt: 'When can the old key be retired?',
      options: ['Once nothing uses it (kept for decryption only if old backups need it)', 'Immediately after switching', 'Never', 'Before adding the new key'],
      answer: 'Once nothing uses it (kept for decryption only if old backups need it)',
      explanation: 'Old data can be re-encrypted lazily or in a background job.',
      stepId: 'switch',
    },
    {
      id: 'sign-shred',
      prompt: 'How can you erase one user’s data from immutable backups?',
      options: ['Crypto-shredding: delete that user’s own encryption key', 'Edit each backup', 'Restore and re-backup', 'You can’t'],
      answer: 'Crypto-shredding: delete that user’s own encryption key',
      explanation: 'Every copy encrypted with it becomes unreadable.',
      stepId: 'shredding',
    },
  ],
}
