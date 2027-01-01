import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 7 (data in transit, data at rest, and quantum
 * computers) and its practice questions Q32 and Q33 (ADR-0001). Nothing here
 * may contradict it; new facts go back into the masterclass.
 */

const board = boardVisual({
  'data-in-transit': {
    title: 'Data in transit',
    items: [
      { id: 'https', name: 'HTTPS everywhere', detail: 'including between your own services; TLS 1.2 and 1.3 only', tone: 'blue', holds: 'TLS' },
      { id: 'hsts', name: 'Redirect and HSTS', detail: 'HTTP goes to HTTPS, and the browser remembers', tone: 'green', holds: '→' },
      { id: 'checks', name: 'Never skip certificate checks', detail: 'rejectUnauthorized: false lets anyone in the middle read it', mark: 'NEVER', tone: 'rose', holds: '✗' },
      { id: 'renew', name: 'Automate renewal', detail: 'public certificate lifetimes fall to 47 days by 2029', tone: 'orange', holds: '47' },
    ],
    caption: 'Switching off a certificate check to fix an error removes the protection.',
  },
})

const compare = compareVisual({
  'data-at-rest': {
    title: 'What disk encryption stops',
    sides: [
      { name: 'Stolen disk', holds: 'DISK', tone: 'green' },
      { name: 'SQL injection', holds: 'SQL', tone: 'rose' },
    ],
    rows: [
      { id: 'stops', label: 'Disk encryption stops it', values: ['Yes', 'No'], win: 0 },
      { id: 'why', label: 'Why', values: ['No key, no data', 'The database decrypts it'] },
      { id: 'leak', label: 'Leaked database password', values: ['', 'Not stopped either'] },
    ],
    caption: 'The database decrypts the data for anyone who logs in.',
  },
})

const stack = stackVisual({
  'envelope-encryption': {
    title: 'Envelope encryption',
    layers: [
      { id: 'data', name: 'The data', note: 'a tax file number, say', tone: 'paper' },
      { id: 'dek', name: 'Data key', note: 'encrypts the data; stored encrypted beside it', tone: 'violet' },
      { id: 'kek', name: 'Master key', note: 'in AWS KMS; never leaves the service', tone: 'blue', focus: true },
    ],
    caption: 'Changing the master key doesn’t mean re-encrypting everything.',
  },
})

export const secProtectingData: TechnicalTopic = {
  kind: 'technical',
  id: 'protecting-data',
  title: 'Protecting Data',
  summary: 'TLS in transit, what disk encryption really stops, and envelope encryption.',
  steps: [
    {
      id: 'data-in-transit',
      heading: 'Data in transit',
      explanation:
        'Use HTTPS everywhere, including calls between your own services, with TLS 1.2 and 1.3 only. Redirect HTTP to HTTPS and send `Strict-Transport-Security`.\n\n**Never switch off certificate checks** to fix an error: `rejectUnauthorized: false` in Node, or a trust-all manager in Java, lets anyone in the middle read the traffic.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'data-at-rest',
      heading: 'Data at rest',
      explanation:
        'Turning on disk encryption for RDS or S3 protects you if someone steals the disk.\n\nIt does **not** help against SQL injection or a leaked database password, because the database decrypts the data for anyone who logs in.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'envelope-encryption',
      heading: 'Envelope encryption',
      explanation:
        'For very sensitive fields, encrypt in the application too. A **data key** encrypts the data, and a **master key** inside a service such as AWS KMS encrypts the data key.\n\nThe master key never leaves the service.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'aes-gcm',
      heading: 'AES-GCM, done right',
      explanation:
        'The IV must be new every time. GCM also **detects tampering**, and passing the customer ID as context means one customer’s encrypted value can’t be pasted into another customer’s row.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `static byte[] encrypt(SecretKey key, byte[] plaintext, byte[] context)
        throws GeneralSecurityException {
    byte[] iv = new byte[12];
    new SecureRandom().nextBytes(iv);                       // must be new every time
    Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(128, iv));
    cipher.updateAAD(context);                              // for example, the customer ID
    byte[] sealed = cipher.doFinal(plaintext);
    return ByteBuffer.allocate(iv.length + sealed.length).put(iv).put(sealed).array();
}`,
      },
    },
    {
      id: 'quantum',
      heading: 'Quantum computers',
      explanation:
        'A large enough quantum computer could break RSA and elliptic-curve cryptography, and attackers can record encrypted traffic today to decrypt later.\n\nAs an engineer: keep TLS libraries current, since modern ones already support hybrid key exchange, and keep algorithm names in configuration so you can change them.',
    },
  ],
  questions: [
    {
      id: 'sec-protecting-data-q1',
      prompt: 'Our database disk is encrypted. Are we safe from SQL injection?',
      options: [
        'Yes',
        'No: disk encryption protects a stolen disk; the database decrypts data for any valid connection',
        'Only with AES-256',
        'Yes, if backups are encrypted too',
      ],
      answer: 'No: disk encryption protects a stolen disk; the database decrypts data for any valid connection',
      explanation: 'Including a connection being abused by injection.',
      stepId: 'data-at-rest',
    },
    {
      id: 'sec-protecting-data-q2',
      prompt: 'What is envelope encryption?',
      options: [
        'Encrypting email',
        'A data key encrypts the data, and a master key in a service such as KMS encrypts the data key',
        'Encrypting twice with the same key',
        'Signing and then encrypting',
      ],
      answer: 'A data key encrypts the data, and a master key in a service such as KMS encrypts the data key',
      explanation: 'The master key never leaves the service, and changing it doesn’t mean re-encrypting everything.',
      stepId: 'envelope-encryption',
    },
    {
      id: 'sec-protecting-data-q3',
      prompt: 'A TLS error in a Node service is fixed with `rejectUnauthorized: false`. What’s the risk?',
      options: [
        'None, it’s internal',
        'Slower connections',
        'Anyone in the middle can read the traffic',
        'Certificates expire sooner',
      ],
      answer: 'Anyone in the middle can read the traffic',
      explanation: 'Fix the certificate, never the check.',
      stepId: 'data-in-transit',
    },
    {
      id: 'sec-protecting-data-q4',
      prompt: 'Why pass the customer ID as context (AAD) when encrypting a field with AES-GCM?',
      options: [
        'It makes the ciphertext shorter',
        'So one customer’s encrypted value can’t be pasted into another customer’s row',
        'It replaces the IV',
        'It speeds up decryption',
      ],
      answer: 'So one customer’s encrypted value can’t be pasted into another customer’s row',
      explanation: 'GCM detects tampering, including a value moved to the wrong context.',
      stepId: 'aes-gcm',
    },
    {
      id: 'sec-protecting-data-q5',
      prompt: 'Why automate certificate renewal?',
      options: [
        'Certificates are free',
        'Public certificate lifetimes are shrinking, down to 47 days in 2029',
        'Renewal changes the encryption algorithm',
        'Browsers require weekly renewal',
      ],
      answer: 'Public certificate lifetimes are shrinking, down to 47 days in 2029',
      explanation: 'Renewing by hand will stop working.',
      stepId: 'data-in-transit',
    },
    {
      id: 'sec-protecting-data-q6',
      prompt: 'What can an engineer do now about quantum computers?',
      options: [
        'Nothing until they exist',
        'Switch to Base64',
        'Keep TLS libraries current and keep algorithm names in configuration',
        'Double every key length by hand',
      ],
      answer: 'Keep TLS libraries current and keep algorithm names in configuration',
      explanation: 'Modern libraries already support hybrid key exchange.',
      stepId: 'quantum',
    },
  ],
}
