import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 14 — Payments.md, its Source Document (ADR-0001). Nothing here may
 * contradict it; new facts go back into it.
 */

const client: FlowNode = { id: 'client', name: 'Checkout', tone: 'violet' }
const pay = (holds: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: 'pay', name: 'Payments', holds, tone })
const db = (holds: string): FlowNode => ({ id: 'db', name: 'DB', sub: 'state, keys', holds, tone: 'green' })
const psp = (holds?: string): FlowNode => ({ id: 'psp', name: 'PSP', sub: 'Stripe', holds, tone: 'orange' })
const ledger: FlowNode = { id: 'ledger', name: 'Ledger', sub: 'append', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  charge: {
    title: 'Charge',
    nodes: [client, pay('order'), db('CREATED'), psp(), ledger],
    arrows: [
      { from: 'client', to: 'pay', label: 'token + idempotency key' },
      { from: 'pay', to: 'db', label: 'intent + key, one txn' },
      { from: 'pay', to: 'psp', label: 'charge (derived key)' },
      { from: 'pay', to: 'ledger', label: 'event via outbox', later: true },
    ],
    caption: 'Persist intent, call the PSP with its own idempotency key, persist the result, publish.',
  },
  unknown: {
    title: 'Timeout: unknown outcome',
    nodes: [client, pay('?', 'orange'), db('UNKNOWN'), psp('charged')],
    arrows: [
      { from: 'pay', to: 'psp', label: 'charge: timed out', tone: 'rose' },
      { from: 'pay', to: 'db', label: 'PENDING_UNKNOWN' },
      { from: 'pay', to: 'psp', label: 'retry, same key', tone: 'green' },
      { from: 'psp', to: 'pay', label: 'original result', tone: 'green' },
    ],
    caption: 'Don’t guess. The same idempotency key returns the original result instead of charging again.',
  },
}

const flow = cacheFlowVisual(frames)

const bars = barsVisual({
  requirements: {
    title: 'Modest volume',
    scale: 'log',
    bars: [
      { id: 'payments', name: 'Payments', value: 115, label: '115/s', tone: 'green' },
      { id: 'entries', name: 'Ledger rows/day', value: 40_000_000, label: '40M', tone: 'blue' },
      { id: 'kept', name: 'Kept 7 years', value: 100_000_000_000, label: '100B', tone: 'violet' },
    ],
    caption: 'Never charge twice, never lose a payment, explain every cent. The hard parts aren’t volume.',
  },
})

const board = boardVisual({
  ledger: {
    title: 'One payment, balanced',
    items: [
      { id: 'debit', name: 'customer_receivable', detail: 'Debit', mark: '12,999', tone: 'rose', markTone: 'rose' },
      { id: 'seller', name: 'seller_payable:s_77', detail: 'Credit', mark: '11,699', tone: 'green', markTone: 'green' },
      { id: 'fees', name: 'platform_fees', detail: 'Credit', mark: '1,300', tone: 'green', markTone: 'green' },
    ],
    caption: 'Debits equal credits. Append-only: corrections are new entries, so every cent is explained.',
  },
  consistency: {
    title: 'No money moves twice',
    items: [
      { id: 'key', name: 'Key per checkout attempt', detail: 'API stores key, hash, response', holds: '1', tone: 'blue' },
      { id: 'psp', name: 'Derived key to the PSP', holds: '2', tone: 'blue' },
      { id: 'ledger', name: 'Ledger unique by tx ID', holds: '3', tone: 'green' },
      { id: 'saga', name: 'Sagas', detail: 'A refund compensates a capture', tone: 'violet' },
      { id: 'recon', name: 'Daily reconciliation', detail: 'Ledger vs PSP report vs bank', tone: 'orange' },
    ],
    caption: 'Webhooks: verify, store raw, dedupe by event ID, and let the state machine handle any order.',
  },
  'trade-offs': {
    title: 'Scaling and trade-offs',
    items: [
      { id: 'psp', name: 'PSP outage', detail: 'Breaker, second PSP, or “pending”', tone: 'orange' },
      { id: 'hot', name: 'Hot account', detail: 'Sub-accounts or batched entries', tone: 'violet' },
      { id: 'fx', name: 'Multi-currency', detail: 'Amount, rate, converted: separate', tone: 'blue' },
      { id: 'payouts', name: 'Payouts', detail: 'Daily, idempotent, held for disputes', tone: 'green' },
      { id: 'floats', name: 'Floats for money', mark: 'NEVER', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Consistency over availability: “payment pending” beats being wrong.',
  },
})

export const payments: TechnicalTopic = {
  kind: 'technical',
  id: 'payments',
  title: 'Payments',
  summary: 'Correctness over latency: idempotency end to end, a payment state machine, a double-entry ledger and reconciliation.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Charge (authorise, then capture), refunds and chargebacks, a ledger of every money movement with balances per account, scheduled seller payouts, and daily reconciliation. **Never charge twice, never lose a payment, explain every cent.** PCI DSS; a few seconds of latency is fine.\n\n10M payments a day ≈ 115/s (1,000 peak); ~4 ledger entries each ≈ 40M rows a day; kept 7+ years ≈ **100B rows**, partitioned and archived.',
      callout: { kind: 'key-idea', text: 'Volume is modest. The hard parts are idempotency, consistency with the PSP, and a correct ledger.' },
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'api',
      heading: 'API, tokens and money',
      explanation:
        'Every mutating call carries an **idempotency key**. Card data never touches your servers: the client tokenises it with the PSP (Stripe Elements, Adyen Drop-in), keeping you mostly **out of PCI scope**.\n\nStore money as **integer minor units** (cents) with a currency code. Never floats.\n\nState machine: `CREATED → AUTHORIZED → CAPTURED → (PARTIALLY_)REFUNDED`, with `FAILED`, `CANCELLED` and `DISPUTED` branches; transitions are conditional updates.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `POST /api/v1/payments
Idempotency-Key: order-8812-attempt-1
{ "orderId": 8812, "amount": 12999, "currency": "AUD", "paymentMethodToken": "pm_tok_..." }
→ 201 { "paymentId": "pay_01JF...", "status": "AUTHORIZED" }`,
      },
    },
    {
      id: 'ledger',
      heading: 'The double-entry ledger',
      explanation:
        'Append-only. For one payment: debit `customer_receivable` 12,999; credit `seller_payable:s_77` 11,699; credit `platform_fees` 1,300. **Every transaction’s debits equal its credits.** Balances are sums of entries. Corrections are **new entries**, never updates or deletes, so the ledger is fully auditable.\n\nA single `balance` column updated in place loses the history and can’t explain how it got there.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'charge',
      heading: 'The charge flow',
      explanation:
        '1 The client tokenises the card and sends the token. 2 The payment service checks the idempotency key; if already processed, it returns the stored result. 3 It records `CREATED` in the same transaction as the key, then calls the PSP **with its own idempotency key**. 4 On success, `AUTHORIZED` or `CAPTURED` plus an **outbox** event; on timeout, it stays pending. 5 The ledger writes balanced entries; the order is marked paid. 6 Webhooks confirm; reconciliation catches anything missed.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'unknown',
      heading: 'Deep dive: the unknown outcome',
      explanation:
        'The PSP call times out. Did it charge? You can’t know. “Assume failure, let them retry” double-charges; “assume success” gives goods away.\n\nMark it `PENDING_UNKNOWN`; retry with the **same idempotency key** (the PSP returns the original result), or query the PSP by your reference. Webhooks and reconciliation resolve the rest.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'key-idea', text: 'Timeout means unknown, not failed. This one point separates strong candidates.' },
    },
    {
      id: 'consistency',
      heading: 'Idempotency, sagas, reconciliation, webhooks',
      explanation:
        '**End to end**: client key per checkout attempt → API stores key, request hash and response → derived key to the PSP → ledger writes unique by transaction ID. A retry at any layer moves no money.\n\nNever “charge card, then update DB” as independent steps. Multi-step flows use a **saga**: a refund compensates a capture.\n\n**Reconciliation** daily across your ledger, the PSP’s settlement report and the bank statement. **Webhooks**: verify signatures, store raw, dedupe by event ID, process async, and handle out-of-order delivery through the state machine. Fraud screening and 3-D Secure.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'trade-offs',
      heading: 'Scaling and trade-offs',
      explanation:
        'PSP outage → circuit breaker, a secondary PSP, or “payment pending”. Ledger → partitioned by time, materialised balances. **Hot account** (platform fees) → sub-accounts or batched entries. Multi-currency → original amount plus FX rate and converted amounts as separate entries. Payouts batched daily, idempotent per payout ID, funds held for dispute windows.\n\nStrong consistency over availability for money: “payment pending” beats being wrong.\n\n**Common mistakes**: floats for money; retries without idempotency keys; balances updated in place; trusting webhooks to arrive once and in order; no reconciliation.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'di-pay-float',
      prompt: 'How should money amounts be stored?',
      options: ['Strings with a $ sign', 'Integer minor units with a currency code', 'Doubles rounded on read', 'Floats'],
      answer: 'Integer minor units with a currency code',
      explanation: 'Floats can’t represent most decimal amounts exactly.',
      stepId: 'api',
    },
    {
      id: 'di-pay-pci',
      prompt: 'How do you stay mostly out of PCI scope?',
      options: [
        'Delete cards nightly',
        'Store cards in S3',
        'The client tokenises the card with the PSP; your servers only see tokens',
        'Encrypt card numbers in your DB',
      ],
      answer: 'The client tokenises the card with the PSP; your servers only see tokens',
      explanation: 'Stripe Elements or Adyen Drop-in.',
      stepId: 'api',
    },
    {
      id: 'di-pay-double-entry',
      prompt: 'What rule does every double-entry transaction obey?',
      options: ['It can be edited later', 'Its debits equal its credits', 'It has exactly two rows', 'It updates one balance column'],
      answer: 'Its debits equal its credits',
      explanation: 'Corrections are new entries, never updates.',
      stepId: 'ledger',
    },
    {
      id: 'di-pay-dblclick',
      prompt: 'A user double-clicks “Pay”. Why are they charged once?',
      options: [
        'The button is disabled',
        'The PSP refunds the second',
        'The idempotency key is stored with the payment; the second request returns the stored result',
        'Browsers ignore double clicks',
      ],
      answer: 'The idempotency key is stored with the payment; the second request returns the stored result',
      explanation: 'And the PSP gets its own derived key too.',
      stepId: 'charge',
    },
    {
      id: 'di-pay-timeout',
      prompt: 'The PSP call times out. What do you do?',
      options: [
        'Charge again with a new key',
        'Assume it succeeded and ship',
        'Mark it PENDING_UNKNOWN and retry with the same idempotency key, or query the PSP',
        'Assume it failed and let the user retry',
      ],
      answer: 'Mark it PENDING_UNKNOWN and retry with the same idempotency key, or query the PSP',
      explanation: 'Webhooks and reconciliation resolve anything left.',
      stepId: 'unknown',
    },
    {
      id: 'di-pay-reconcile',
      prompt: 'What does daily reconciliation compare?',
      options: [
        'Your ledger, the PSP’s settlement report and the bank statement',
        'Today’s and yesterday’s orders',
        'Two replicas of the payments DB',
        'Logs and metrics',
      ],
      answer: 'Your ledger, the PSP’s settlement report and the bank statement',
      explanation: 'It finds payments the PSP captured but your system missed.',
      stepId: 'consistency',
    },
    {
      id: 'di-pay-webhook-order',
      prompt: 'A charge.refunded webhook arrives before charge.succeeded. What handles it?',
      options: ['A manual fix', 'Dropping the early one', 'Processing in arrival order', 'The payment state machine, which checks valid transitions'],
      answer: 'The payment state machine, which checks valid transitions',
      explanation: 'Webhooks can be duplicated and out of order.',
      stepId: 'consistency',
    },
    {
      id: 'di-pay-hot',
      prompt: 'Every transaction credits the platform_fees account. How do you avoid a hot row?',
      options: ['Split it into sub-accounts or batch the entries', 'Drop the fees', 'Use floats', 'Lock it longer'],
      answer: 'Split it into sub-accounts or batch the entries',
      explanation: 'One row updated by every transaction becomes a bottleneck.',
      stepId: 'trade-offs',
    },
  ],
}
