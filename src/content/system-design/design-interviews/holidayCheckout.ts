import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 22 — Holiday checkout.md, its Source Document (ADR-0001). Nothing
 * here may contradict it; new facts go back into it.
 */

const shopper: FlowNode = { id: 'shopper', name: 'Shopper', tone: 'violet' }
const orch = (holds?: string): FlowNode => ({ id: 'orch', name: 'Checkout', sub: 'isolated', holds, tone: 'orange' })
const inv = (holds: string, tone: FlowNode['tone'] = 'green'): FlowNode => ({ id: 'inv', name: 'Inventory', sub: 'reserve', holds, tone })
const pay = (holds?: string, tone: FlowNode['tone'] = 'blue'): FlowNode => ({ id: 'pay', name: 'Payment', holds, tone })
const orders: FlowNode = { id: 'orders', name: 'Orders', sub: '+ outbox', tone: 'green' }
const kafka: FlowNode = { id: 'kafka', name: 'Kafka', sub: 'OrderPlaced', tone: 'paper' }

const frames: Record<string, FlowFrame> = {
  saga: {
    title: 'The checkout saga',
    nodes: [shopper, orch(), inv('10 min'), pay('auth'), orders],
    arrows: [
      { from: 'orch', to: 'inv', label: 'reserve, expiring' },
      { from: 'orch', to: 'pay', label: 'authorise, idem key' },
      { from: 'orch', to: 'orders', label: 'CONFIRMED + event' },
      { from: 'orch', to: 'shopper', label: 'order confirmed', tone: 'green' },
    ],
    caption: 'Only reserve, authorise and confirm are synchronous. Everything else follows the event.',
  },
  compensate: {
    title: 'Payment declined',
    nodes: [shopper, orch('undo'), inv('freed', 'blue'), pay('decline', 'rose')],
    arrows: [
      { from: 'orch', to: 'pay', label: 'authorise', tone: 'rose' },
      { from: 'orch', to: 'inv', label: 'release reservation' },
      { from: 'orch', to: 'shopper', label: '402 payment declined' },
    ],
    caption: 'Each step has a compensation: payment fails → release stock; order fails → void the auth.',
  },
  async: {
    title: 'Off the critical path',
    nodes: [orders, kafka, { id: 'email', name: 'Email', tone: 'blue' }, { id: 'wh', name: 'Fulfilment', tone: 'blue' }],
    arrows: [
      { from: 'orders', to: 'kafka', label: 'outbox relay' },
      { from: 'kafka', to: 'email', label: 'confirmation', later: true },
      { from: 'kafka', to: 'wh', label: 'pick and pack', later: true },
    ],
    caption: 'A backlog here is fine: customers already saw the confirmation page.',
  },
}

const flow = cacheFlowVisual(frames)

export const holidayCheckout: TechnicalTopic = {
  kind: 'technical',
  id: 'holiday-checkout',
  title: 'Holiday Checkout',
  summary: 'Sustained 10–20× peaks: protect an isolated checkout path, a reservation saga, hot SKUs, and PSP limits.',
  steps: [
    {
      id: 'requirements',
      heading: 'Requirements and numbers',
      explanation:
        'Cart and checkout for a large retailer through Black Friday and Boxing Day: **10–20× normal for days**, across millions of products. Every customer who wants to pay can pay, without overselling or double-charging. Checkout availability first; p99 under ~2 s.\n\nBrowsing 20k → **300k/s**; add-to-cart 500 → 8,000/s; orders 50 → **1,000/s** with doorbuster bursts; payment calls limited by PSP quotas.',
      callout: { kind: 'key-idea', text: 'Browsing is most of the load and caches absorb it. Protect, isolate and prioritise checkout.' },
    },
    {
      id: 'model',
      heading: 'Carts, orders, prices',
      explanation:
        'The **cart** is high-churn, user-scoped and eventually consistent (DynamoDB or Redis, TTL for abandoned carts). The **order** is durable and strongly consistent. **Inventory** per SKU and warehouse with `available` and `reserved`, changed by conditional updates. Reservations expire. Gift cards need atomic decrements.\n\n**Never trust client prices**: recalculate totals, tax and discounts on the server and snapshot exact prices into the order.',
    },
    {
      id: 'saga',
      heading: 'The checkout saga',
      explanation:
        '1 Validate the cart and recompute prices, promotions and tax. 2 Reserve each line (decrement `available`, increment `reserved`) with a **10-minute expiry**. 3 Authorise payment with an idempotency key. 4 Create the order `CONFIRMED` and turn reservations into allocations, in one transaction with the **outbox** event. 5 Return success.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'compensate',
      heading: 'Compensations',
      explanation:
        'If payment fails, release the reservations. If order creation fails after authorisation, void the authorisation.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'async',
      heading: 'Everything else, asynchronously',
      explanation:
        '6 From `OrderPlaced`: confirmation email, fulfilment, analytics, loyalty points, and **payment capture at shipping**. Calling email, analytics or fulfilment synchronously during checkout is a classic mistake.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hot-skus',
      heading: 'Deep dive: doorbusters and reservations',
      explanation:
        'Most SKUs have plenty of stock, so a conditional update is enough: `UPDATE inventory SET available = available - :q WHERE sku = :s AND available >= :q`. The danger is **500 half-price TVs** with thousands of checkouts on one row: split stock into N sub-counters picked at random, or decrement atomically in Redis and reconcile. A small controlled oversell may be fine for low-risk items, never for limited editions.\n\n**Reserve at checkout, not at add-to-cart**: otherwise millions of abandoned carts lock stock. “Only 3 left” is just a hint.',
    },
    {
      id: 'peak',
      heading: 'Payments, isolation, preparation',
      explanation:
        '**PSPs** slow under industry-wide load: pre-arrange limits, spread across two PSPs or merchant accounts, authorise now and capture later, circuit breakers with failover; if all struggle, accept “payment pending” for trusted customers. **Isolation**: separate services, autoscaling groups, connection pools and gateway priority, so recommendations and suggestions are shed first. **Promotions**: limited-use codes are a race too; redeem atomically.\n\nWeeks before: load test checkout at 2–3× last peak (PSP sandboxes, tax and fraud services), pre-scale and raise quotas, code freeze, kill switches, game days, a war room with orders-per-minute dashboards.',
    },
  ],
  questions: [
    {
      id: 'di-hc-prices',
      prompt: 'Where are checkout totals calculated?',
      options: ['On the server, then snapshotted into the order', 'In the browser', 'From the cart cache as-is', 'By the PSP'],
      answer: 'On the server, then snapshotted into the order',
      explanation: 'Never trust prices from the client.',
      stepId: 'model',
    },
    {
      id: 'di-hc-sync',
      prompt: 'Which steps stay on the synchronous checkout path?',
      options: [
        'Reserve stock, authorise payment, confirm the order',
        'Email, analytics and loyalty',
        'Everything, in one transaction',
        'Only payment',
      ],
      answer: 'Reserve stock, authorise payment, confirm the order',
      explanation: 'The rest follows asynchronously from OrderPlaced.',
      stepId: 'saga',
    },
    {
      id: 'di-hc-compensate',
      prompt: 'Payment is declined after stock was reserved. What happens?',
      options: ['The reservations are released', 'The stock stays reserved for a day', 'The order is created anyway', 'The customer is charged later'],
      answer: 'The reservations are released',
      explanation: 'If order creation fails after authorisation, the auth is voided.',
      stepId: 'compensate',
    },
    {
      id: 'di-hc-email',
      prompt: 'The email queue backs up by an hour. Does checkout suffer?',
      options: [
        'No: email is async, and customers already saw the confirmation page',
        'Yes, orders fail',
        'Yes, payments double',
        'Checkout pauses until email recovers',
      ],
      answer: 'No: email is async, and customers already saw the confirmation page',
      explanation: 'The queue absorbs the backlog.',
      stepId: 'async',
    },
    {
      id: 'di-hc-tvs',
      prompt: '50,000 people try to buy 500 discounted TVs. How do you avoid overselling without slowing all of checkout?',
      options: [
        'A conditional decrement, spread over N sub-counters or fronted by Redis for that SKU',
        'Lock the inventory table',
        'Reserve at add-to-cart',
        'Let it oversell',
      ],
      answer: 'A conditional decrement, spread over N sub-counters or fronted by Redis for that SKU',
      explanation: 'Only hot SKUs need the special treatment.',
      stepId: 'hot-skus',
    },
    {
      id: 'di-hc-reserve',
      prompt: 'Why not reserve stock when an item is added to the cart?',
      options: ['Millions of abandoned carts would lock stock', 'It’s slower', 'Carts can’t store reservations', 'Payment needs it later'],
      answer: 'Millions of abandoned carts would lock stock',
      explanation: 'Reserve at checkout, with an expiry.',
      stepId: 'hot-skus',
    },
    {
      id: 'di-hc-psp',
      prompt: 'The PSP slows to 5 s per call. What helps?',
      options: [
        'Failover to a second PSP, and “payment pending” for trusted customers',
        'Retry immediately in a loop',
        'Disable checkout',
        'Capture before authorising',
      ],
      answer: 'Failover to a second PSP, and “payment pending” for trusted customers',
      explanation: 'With circuit breakers and pre-arranged limits.',
      stepId: 'peak',
    },
    {
      id: 'di-hc-isolate',
      prompt: 'Search is melting down. How is checkout protected?',
      options: [
        'Separate services, autoscaling, connection pools and gateway priority',
        'Checkout shares search’s pool',
        'Turn off checkout too',
        'It can’t be',
      ],
      answer: 'Separate services, autoscaling, connection pools and gateway priority',
      explanation: 'Non-essentials are shed before checkout slows.',
      stepId: 'peak',
    },
  ],
}
