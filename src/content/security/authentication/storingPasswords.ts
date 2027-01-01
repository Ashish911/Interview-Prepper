import type { TechnicalTopic } from '../../../catalogue/types'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 5 (authentication: storing passwords, and password
 * rules have changed) and its practice questions Q19 and Q20 (ADR-0001).
 * Nothing here may contradict it; new facts go back into the masterclass.
 */

const compare = compareVisual({
  'never-store-a-password': {
    title: 'Which hash for passwords?',
    sides: [
      { name: 'SHA-256', holds: 'FAST', tone: 'rose' },
      { name: 'Argon2id', holds: 'SLOW', tone: 'green' },
    ],
    rows: [
      { id: 'speed', label: 'Guesses per second', values: ['Billions, on a GPU', 'Deliberately few'], win: 1 },
      { id: 'memory', label: 'Memory per guess', values: ['Almost none', 'At least 19 MiB'], win: 1 },
      { id: 'salt', label: 'Salted per user', values: ['Not by itself', 'Yes'], win: 1 },
      { id: 'use', label: 'Right job', values: ['File fingerprints', 'Passwords'] },
    ],
    caption: 'A stolen database should be expensive to crack.',
  },
  'password-rules': {
    title: 'Password rules have changed (NIST)',
    sides: [
      { name: 'Old habit', holds: 'OLD', tone: 'muted' },
      { name: 'Current', holds: 'NIST', tone: 'blue' },
    ],
    rows: [
      { id: 'length', label: 'Length', values: ['At least 8', '15 alone; 8 with MFA'], win: 1 },
      { id: 'mix', label: 'Symbol, number, capital', values: ['Required', 'No composition rules'], win: 1 },
      { id: 'rotate', label: 'Changing it', values: ['Every 90 days', 'Only if it leaked'], win: 1 },
      { id: 'paste', label: 'Pasting', values: ['Blocked', 'Allowed: password managers'], win: 1 },
      { id: 'leaked', label: 'Leaked passwords', values: ['Accepted', 'Checked and refused'], win: 1 },
    ],
    caption: 'And no security questions.',
  },
})

export const secStoringPasswords: TechnicalTopic = {
  kind: 'technical',
  id: 'storing-passwords',
  title: 'Storing Passwords',
  summary: 'A slow, salted hash, and the password rules NIST recommends now.',
  steps: [
    {
      id: 'never-store-a-password',
      heading: 'Never store a password',
      explanation:
        'Never store a password, not even encrypted. Store a **slow, salted hash**, so that a stolen database is expensive to crack.\n\nFast hashes such as SHA-256 are the wrong tool: a graphics card can try billions a second. A salt is random and different for each user, so equal passwords get different hashes and precomputed tables don’t work.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'argon2id',
      heading: 'Argon2id',
      explanation:
        'OWASP recommends **Argon2id** with at least 19 MiB of memory, 2 iterations and 1 thread. It treats bcrypt as the choice for older systems, with a work factor of 10 or more.\n\nSpring’s built-in `defaultsForSpringSecurity_v5_8()` uses 16 MiB, slightly under that minimum, so set the numbers yourself. This encoder also needs Bouncy Castle.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `// salt bytes, hash bytes, parallelism, memory in KiB, iterations
PasswordEncoder encoder = new Argon2PasswordEncoder(16, 32, 1, 19456, 2);

String stored = encoder.encode(rawPassword);        // a new random salt every time
boolean ok = encoder.matches(rawPassword, stored);`,
      },
    },
    {
      id: 'password-rules',
      heading: 'The rules have changed',
      explanation:
        'Many sites still follow old advice. NIST now says: at least **15 characters** if the password is the only factor, 8 with a second factor; no composition rules; change it only when there’s evidence it leaked; allow paste and password managers.\n\nAnd check every new password against lists of leaked and common ones.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'sec-storing-passwords-q1',
      prompt: 'How should passwords be stored?',
      options: [
        'Encrypted with AES',
        'As a slow, salted hash, with Argon2id preferred',
        'As SHA-256 hashes',
        'Base64-encoded',
      ],
      answer: 'As a slow, salted hash, with Argon2id preferred',
      explanation: 'Never store a password, not even encrypted.',
      stepId: 'never-store-a-password',
    },
    {
      id: 'sec-storing-passwords-q2',
      prompt: 'Why not SHA-256 for passwords?',
      options: [
        'It’s too fast: attackers can try billions of guesses a second',
        'It’s been broken',
        'It produces hashes that are too long',
        'It can be reversed',
      ],
      answer: 'It’s too fast: attackers can try billions of guesses a second',
      explanation: 'Argon2id is deliberately slow and uses a lot of memory.',
      stepId: 'never-store-a-password',
    },
    {
      id: 'sec-storing-passwords-q3',
      prompt: 'What does a salt do?',
      options: [
        'Makes the hash shorter',
        'Encrypts the password',
        'Makes equal passwords get different hashes, so precomputed tables don’t work',
        'Speeds up checking',
      ],
      answer: 'Makes equal passwords get different hashes, so precomputed tables don’t work',
      explanation: 'It’s random and different for each user.',
      stepId: 'never-store-a-password',
    },
    {
      id: 'sec-storing-passwords-q4',
      prompt: 'Why set Argon2PasswordEncoder’s numbers yourself in Spring?',
      options: [
        'The built-in defaults use 16 MiB, slightly under OWASP’s minimum of 19 MiB',
        'The defaults use SHA-1',
        'The defaults have no salt',
        'Spring has no default',
      ],
      answer: 'The built-in defaults use 16 MiB, slightly under OWASP’s minimum of 19 MiB',
      explanation: 'OWASP recommends at least 19 MiB, 2 iterations and 1 thread.',
      stepId: 'argon2id',
    },
    {
      id: 'sec-storing-passwords-q5',
      prompt: 'Under current NIST guidance, when should users have to change their password?',
      options: ['Every 90 days', 'Every year', 'Only when there is evidence it leaked', 'Never, under any circumstances'],
      answer: 'Only when there is evidence it leaked',
      explanation: 'Forced rotation is an old habit.',
      stepId: 'password-rules',
    },
    {
      id: 'sec-storing-passwords-q6',
      prompt: 'A password is the only factor. What minimum length does NIST now give?',
      options: ['6', '8', '12', '15'],
      answer: '15',
      explanation: 'It’s 8 if there is a second factor. Composition rules are gone.',
      stepId: 'password-rules',
    },
  ],
}
