import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 7 (checking a webhook signature) and its practice
 * question Q34 (ADR-0001). Nothing here may contradict it; new facts go back
 * into the masterclass.
 */

const board = boardVisual({
  'three-details': {
    title: 'Three details that matter',
    items: [
      { id: 'raw', name: 'The raw body', detail: 'parsing and rebuilding JSON changes the bytes', tone: 'blue', holds: '1' },
      { id: 'time', name: 'The time', detail: 'an old message can’t be replayed', tone: 'orange', holds: '2' },
      { id: 'constant', name: 'Constant-time compare', detail: 'the response time gives nothing away', tone: 'violet', holds: '3' },
    ],
    caption: 'Follow your provider’s exact format, or use its library.',
  },
})

export const secWebhookSignatures: TechnicalTopic = {
  kind: 'technical',
  id: 'webhook-signatures',
  title: 'Checking a Webhook',
  summary: 'Anyone can call your webhook. The signature proves who did.',
  steps: [
    {
      id: 'anyone-can-call-it',
      heading: 'Anyone can call it',
      explanation:
        'Anyone on the internet can call your webhook address, including with a fake “payment succeeded”. The signature proves the call came from the payment provider.\n\nRecalculate the HMAC over the timestamp and raw body with the shared secret, and compare it with the one sent.',
      illustration: {
        kind: 'code',
        language: 'typescript',
        source: `import { createHmac, timingSafeEqual } from "node:crypto";

export function isGenuine(rawBody: Buffer, timestamp: string, signature: string, secret: string) {
  const ageSeconds = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!(ageSeconds < 300)) return false; // too old (or not a number): maybe a replay

  const expected = createHmac("sha256", secret)
    .update(\`\${timestamp}.\`)
    .update(rawBody)
    .digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}`,
      },
    },
    {
      id: 'three-details',
      heading: 'Three details',
      explanation:
        'Use the **raw body**, because parsing and rebuilding JSON changes the bytes. Check the **time**, so an old message can’t be replayed. Compare in **constant time**, so the response time gives nothing away.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-webhook-signatures-q1',
      prompt: 'How do you check that a webhook is genuine?',
      options: [
        'Check the sender’s IP address only',
        'Recalculate the HMAC over the raw body and timestamp, compare in constant time, and reject old timestamps',
        'Check that the JSON parses',
        'Ask the provider by email',
      ],
      answer: 'Recalculate the HMAC over the raw body and timestamp, compare in constant time, and reject old timestamps',
      explanation: 'The shared secret makes the signature; the timestamp stops replays.',
      stepId: 'anyone-can-call-it',
    },
    {
      id: 'sec-webhook-signatures-q2',
      prompt: 'Why compute the HMAC over the raw body, not the parsed JSON?',
      options: [
        'It’s faster',
        'Parsing and rebuilding JSON changes the bytes',
        'Parsed JSON can’t be hashed',
        'The provider sends XML',
      ],
      answer: 'Parsing and rebuilding JSON changes the bytes',
      explanation: 'A genuine webhook would fail the check.',
      stepId: 'three-details',
    },
    {
      id: 'sec-webhook-signatures-q3',
      prompt: 'What does checking the timestamp stop?',
      options: ['A replay of an old message', 'Clock drift', 'SQL injection', 'Slow responses'],
      answer: 'A replay of an old message',
      explanation: 'A captured genuine webhook can’t be sent again later.',
      stepId: 'three-details',
    },
    {
      id: 'sec-webhook-signatures-q4',
      prompt: 'Why `timingSafeEqual` instead of `===` on signatures?',
      options: [
        'It’s shorter',
        'So the response time gives nothing away',
        'It handles Unicode',
        '=== doesn’t work on strings',
      ],
      answer: 'So the response time gives nothing away',
      explanation: 'Comparing in constant time means how long the check takes reveals nothing about the right signature.',
      stepId: 'three-details',
    },
    {
      id: 'sec-webhook-signatures-q5',
      prompt: 'Your payment provider has its own library for checking webhooks. Should you use it?',
      options: [
        'No, always write your own',
        'Only in tests',
        'Yes: follow the provider’s exact format, or use its library',
        'No, libraries are a supply chain risk',
      ],
      answer: 'Yes: follow the provider’s exact format, or use its library',
      explanation: 'The format details matter, and the library gets them right.',
      stepId: 'three-details',
    },
  ],
}
