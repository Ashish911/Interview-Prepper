import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 7 (cryptography and secrets: four things people mix
 * up, and its traps) and its practice question Q31 (ADR-0001). Nothing here
 * may contradict it; new facts go back into the masterclass.
 */

const board = boardVisual({
  'four-things-people-mix-up': {
    title: 'Four things people mix up',
    items: [
      { id: 'encode', name: 'Encoding (Base64)', detail: 'changes the format; anyone can undo it', mark: 'NO SECURITY', tone: 'muted', holds: '64' },
      { id: 'hash', name: 'Hashing (SHA-256)', detail: 'a one-way fingerprint: has a file changed?', mark: 'ONE-WAY', tone: 'violet', holds: '#' },
      { id: 'encrypt', name: 'Encryption (AES-GCM)', detail: 'hides data you need to read again, with the key', mark: 'KEY', tone: 'blue', holds: 'AES' },
      { id: 'sign', name: 'Signing (HMAC, Ed25519)', detail: 'proves who made it and that it’s unchanged', mark: 'PROOF', tone: 'green', holds: 'SIG' },
    ],
    caption: 'Passwords need a special slow hash, from the Authentication Module.',
  },
  'crypto-traps': {
    title: 'Traps',
    items: [
      { id: 'random', name: 'Math.random() for tokens', detail: 'use SecureRandom or crypto.randomBytes', tone: 'rose' },
      { id: 'ecb', name: 'AES in ECB mode', detail: 'leaves visible patterns; plain "AES" in Java is ECB', tone: 'rose' },
      { id: 'iv', name: 'Reusing a GCM IV', detail: 'breaks the encryption completely', tone: 'rose' },
      { id: 'equals', name: 'equals on signatures', detail: 'use MessageDigest.isEqual', tone: 'rose' },
      { id: 'onekey', name: 'One key for everything', detail: 'separate keys by purpose and environment', tone: 'rose' },
    ],
    caption: 'Each one looks fine in a code review unless you know it.',
  },
})

export const secFourTools: TechnicalTopic = {
  kind: 'technical',
  id: 'encoding-hashing-encryption-signing',
  title: 'Encoding, Hashing, Encryption, Signing',
  summary: 'Four tools people mix up, and the traps in calling them.',
  steps: [
    {
      id: 'four-things-people-mix-up',
      heading: 'Four tools',
      explanation:
        'You will almost never design encryption. You will choose the right tool, call it correctly and look after the keys.\n\n**Encoding** changes the format and gives no security. **Hashing** is one-way. **Encryption** can be undone with the key. **Signing** proves who made something and that it hasn’t changed.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'crypto-traps',
      heading: 'Traps',
      explanation:
        '`Math.random()` and `java.util.Random` aren’t for tokens. AES in ECB mode leaves patterns, and in Java plain `"AES"` gives you ECB. Reusing an IV with GCM breaks it completely.\n\nCompare signatures with `MessageDigest.isEqual`, not `equals`, and separate keys by purpose and environment.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-encoding-hashing-encryption-signing-q1',
      prompt: 'Encoding, hashing, encryption: what’s the difference?',
      options: [
        'They are three names for the same thing',
        'Encoding changes the format and anyone can undo it; hashing is one-way; encryption can be undone with the key',
        'Encoding is the strongest',
        'Hashing can be undone with the key',
      ],
      answer: 'Encoding changes the format and anyone can undo it; hashing is one-way; encryption can be undone with the key',
      explanation: 'Signing is the fourth: it proves who made it and that it’s unchanged.',
      stepId: 'four-things-people-mix-up',
    },
    {
      id: 'sec-encoding-hashing-encryption-signing-q2',
      prompt: 'A payment provider needs to prove a webhook came from them, unchanged. Which tool?',
      options: ['Base64', 'SHA-256 alone', 'Signing, such as HMAC', 'AES in ECB mode'],
      answer: 'Signing, such as HMAC',
      explanation: 'Signing proves who made it and that it’s unchanged.',
      stepId: 'four-things-people-mix-up',
    },
    {
      id: 'sec-encoding-hashing-encryption-signing-q3',
      prompt: 'A config file stores the database password Base64-encoded. Is it protected?',
      options: ['Yes', 'Only on Linux', 'No: anyone can decode it', 'Yes, if the file is hidden'],
      answer: 'No: anyone can decode it',
      explanation: 'Encoding gives no security.',
      stepId: 'four-things-people-mix-up',
    },
    {
      id: 'sec-encoding-hashing-encryption-signing-q4',
      prompt: 'Java code calls `Cipher.getInstance("AES")`. What’s the problem?',
      options: [
        'It gives you ECB mode, which leaves visible patterns',
        'AES is broken',
        'It is too slow',
        'Nothing',
      ],
      answer: 'It gives you ECB mode, which leaves visible patterns',
      explanation: 'Ask for "AES/GCM/NoPadding" with a new IV every time.',
      stepId: 'crypto-traps',
    },
    {
      id: 'sec-encoding-hashing-encryption-signing-q5',
      prompt: 'What should generate a password reset token?',
      options: ['Math.random()', 'java.util.Random', 'The current time', 'SecureRandom or crypto.randomBytes'],
      answer: 'SecureRandom or crypto.randomBytes',
      explanation: 'Never Math.random() or java.util.Random for tokens.',
      stepId: 'crypto-traps',
    },
  ],
}
