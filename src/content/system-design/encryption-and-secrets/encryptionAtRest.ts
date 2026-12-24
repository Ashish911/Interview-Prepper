import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Encryption and Secrets/System Design
 * Masterclass 15 — Encryption and secrets.md, section "Encryption at rest and
 * KMS" (ADR-0001). Nothing here may contradict it; new facts go back into it.
 */

const app = (holds?: string): FlowNode => ({ id: 'app', name: 'App', holds, tone: 'blue' })
const kms: FlowNode = { id: 'kms', name: 'KMS', sub: 'key in HSM', tone: 'orange' }
const store = (holds?: string): FlowNode => ({ id: 'store', name: 'Store', sub: 'S3, DB', holds, tone: 'green' })

const frames: Record<string, FlowFrame> = {
  envelope: {
    title: 'Envelope encryption: write',
    nodes: [app('DEK'), kms, store('cipher')],
    arrows: [
      { from: 'app', to: 'kms', label: 'GenerateDataKey' },
      { from: 'kms', to: 'app', label: 'plain DEK + wrapped DEK' },
      { from: 'app', to: 'app', label: 'AES-GCM encrypt, wipe DEK' },
      { from: 'app', to: 'store', label: 'ciphertext + wrapped DEK', tone: 'green' },
    ],
    caption: 'The data never goes to KMS, and the master key never leaves the HSM.',
  },
  decrypt: {
    title: 'Envelope encryption: read',
    nodes: [app('DEK'), kms, store('cipher')],
    arrows: [
      { from: 'store', to: 'app', label: 'ciphertext + wrapped DEK' },
      { from: 'app', to: 'kms', label: 'Decrypt wrapped DEK' },
      { from: 'kms', to: 'app', label: 'plain DEK (logged)', tone: 'green' },
      { from: 'app', to: 'app', label: 'decrypt locally' },
    ],
    caption: 'Every decryption is an authorised, audited KMS call, recorded in CloudTrail.',
  },
}

const flow = cacheFlowVisual(frames)

const board = boardVisual({
  question: {
    title: 'The real question',
    items: [
      { id: 'whose', name: 'Whose keys?', detail: 'AWS-managed, yours, or held outside', holds: '1', tone: 'blue' },
      { id: 'who', name: 'Who can use them?', detail: 'Key policies and grants', holds: '2', tone: 'violet' },
      { id: 'extra', name: 'An extra layer?', detail: 'Fields even DB admins can’t read', holds: '3', tone: 'green' },
    ],
    caption: 'Encrypting at rest is one checkbox. These three answers are the design.',
  },
  keys: {
    title: 'Key choices',
    items: [
      { id: 'aws', name: 'AWS-managed keys', detail: 'Easiest', tone: 'paper' },
      { id: 'cmk', name: 'Customer-managed KMS', detail: 'Policies, rotation, crypto-shredding', mark: 'CONTROL', tone: 'blue', markTone: 'blue' },
      { id: 'hyok', name: 'External / your own', detail: 'Strict regulators', tone: 'violet' },
      { id: 'blind', name: 'Blind index', detail: 'Keyed HMAC beside the ciphertext', mark: 'SEARCH', tone: 'green', markTone: 'green' },
    ],
    caption: 'A blind index finds exact matches without decrypting.',
  },
})

const stack = stackVisual({
  layers: {
    title: 'Layers at rest',
    layers: [
      { id: 'storage', name: 'Storage / volume', note: 'Stolen disks, disposal', tone: 'paper' },
      { id: 'tde', name: 'Database TDE', note: 'Files copied off the server', tone: 'blue' },
      { id: 'field', name: 'Field-level', note: 'DB admins, SQLi dumps, backups', tone: 'violet' },
      { id: 'token', name: 'Tokenisation', note: 'Keeps systems out of PCI scope', tone: 'green', focus: true },
    ],
    caption: 'Each layer up protects against a more privileged attacker.',
  },
})

export const encryptionAtRest: TechnicalTopic = {
  kind: 'technical',
  id: 'encryption-at-rest',
  title: 'Encryption at Rest and KMS',
  summary: 'Envelope encryption, the layers of at-rest protection, tokenisation, key choices and blind indexes.',
  steps: [
    {
      id: 'question',
      heading: 'The real design question',
      explanation:
        'Cloud services encrypt at rest with one checkbox. The design question is **whose keys**, **who can use them**, and whether some fields need an extra layer that even database admins can’t read.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'envelope',
      heading: 'Envelope encryption',
      explanation:
        '1 Ask KMS for a data key: it returns the key in plaintext **and** encrypted under your KMS key. 2 Encrypt the data locally with the plaintext data key, then wipe it from memory. 3 Store the ciphertext with the **encrypted** data key.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'decrypt',
      heading: 'Decrypting, and why it scales',
      explanation:
        '4 To decrypt, send the encrypted data key to KMS (an access-controlled, logged call), get the plaintext key back, and decrypt locally.\n\nThe big data never travels to KMS, the master key never leaves the HSM, every decryption is audited, and rotating the master key doesn’t require re-encrypting all the data.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'key-idea', text: 'Envelope encryption: data keys encrypt data, the KMS key encrypts data keys.' },
    },
    {
      id: 'layers',
      heading: 'Layers of at-rest encryption',
      explanation:
        '**Storage / volume** (EBS, RDS, S3 SSE-KMS, DynamoDB): stolen disks, hardware disposal. **Database TDE**: database files copied off the server. **Application / field-level** (AWS Encryption SDK for SSNs, card data): DB admins, SQL injection dumps, widely seen backups. **Tokenisation**: replace a card number with a token, the real value lives in a vault; keeps systems **out of PCI scope**.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'keys',
      heading: 'Key choices and blind indexes',
      explanation:
        '**AWS-managed keys** are easiest. **Customer-managed KMS keys** give you control of key policies, rotation and revoking access (crypto-shredding). **External / hold-your-own keys** suit strict regulators.\n\n**Searchable encrypted fields**: store a keyed HMAC of the value (a **blind index**) next to the ciphertext, so you can look up exact matches without decrypting.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'rest-dek',
      prompt: 'In envelope encryption, what is stored next to the ciphertext?',
      options: ['The data key, encrypted under the KMS key', 'Nothing', 'The plaintext data key', 'The KMS master key'],
      answer: 'The data key, encrypted under the KMS key',
      explanation: 'Only KMS can unwrap it, and that call is authorised and logged.',
      stepId: 'envelope',
    },
    {
      id: 'rest-bulk',
      prompt: 'Where is the bulk data encrypted in envelope encryption?',
      options: ['In the HSM', 'Locally in the app, with the data key', 'In the database engine', 'Inside KMS'],
      answer: 'Locally in the app, with the data key',
      explanation: 'Big data never travels to KMS.',
      stepId: 'envelope',
    },
    {
      id: 'rest-rotate',
      prompt: 'Why doesn’t rotating the KMS master key force re-encrypting all data?',
      options: [
        'KMS keys never rotate',
        'Data is stored unencrypted',
        'The master key only wraps data keys, not the data itself',
        'Rotation is only for TLS',
      ],
      answer: 'The master key only wraps data keys, not the data itself',
      explanation: 'That’s a key reason envelope encryption scales.',
      stepId: 'decrypt',
    },
    {
      id: 'rest-field',
      prompt: 'Which layer protects SSNs from database admins and SQL injection dumps?',
      options: ['TLS', 'Volume encryption', 'Application / field-level encryption', 'Database TDE'],
      answer: 'Application / field-level encryption',
      explanation: 'Lower layers decrypt transparently for anyone with database access.',
      stepId: 'layers',
    },
    {
      id: 'rest-pci',
      prompt: 'How do you keep most systems out of PCI scope?',
      options: ['Tokenisation: systems hold a token, the card number lives in a vault', 'Volume encryption', 'HSTS', 'Shorter passwords'],
      answer: 'Tokenisation: systems hold a token, the card number lives in a vault',
      explanation: 'Systems that only need a reference never touch card data.',
      stepId: 'layers',
    },
    {
      id: 'rest-blind',
      prompt: 'How can you find a record by an encrypted email without decrypting every row?',
      options: ['Store the email in plaintext too', 'Decrypt the whole table', 'Use SHA-256 without a key', 'Store a keyed HMAC of the value as a blind index'],
      answer: 'Store a keyed HMAC of the value as a blind index',
      explanation: 'Exact matches work; the key stops outsiders brute-forcing it.',
      stepId: 'keys',
    },
  ],
}
