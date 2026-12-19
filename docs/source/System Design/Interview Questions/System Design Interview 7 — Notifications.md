# System Design Interview 7 — Notifications

Dec 17, 2026 · @Ashish Dongol

Source Document for the Notifications Topic (System Design → Design Interviews → Notifications). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design a notification platform that many internal services use to reach users by push, SMS, email and in-app messages. The challenges are reliability without duplicates, respecting user preferences, and surviving huge bursts such as a marketing campaign or a breaking-news alert to 50M users.

**Functional requirements**

- Services send a notification by user ID and template, not by channel details.
- Channels: mobile push (APNs, FCM), SMS, email, in-app inbox, web push.
- User preferences: opt-outs per channel and category, quiet hours, frequency caps.
- Scheduling (“send at 9 am local time”) and bulk campaigns.
- Delivery tracking: sent, delivered, opened, failed.

**Non-functional requirements:** transactional messages (OTP codes, order updates) arrive in seconds; marketing can take minutes; no duplicates; never send to someone who opted out; regulatory compliance (spam laws, unsubscribe links).

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Daily notifications | 1B across all channels | \~12k/s avg |
| Campaign burst | 50M users in 10 minutes | \~85k/s peak |
| Priority mix | 10% transactional, 90% engagement/marketing | Must isolate the two |
| Notification log | \~500 bytes each, kept 90 days | \~45 TB |

**Takeaway:** it’s a queue-driven fan-out system. Separate priorities so a campaign never delays a password-reset code.

## API and data model

Callers describe *what* to say and *to whom*. The platform decides *how*: which channels, which devices, when, and in which language. That separation lets you change providers and preferences without touching every service.

```http
POST /api/v1/notifications
Idempotency-Key: order-8812-shipped
{
  "userId": "u_42",
  "template": "order_shipped",
  "category": "transactional",
  "data": { "orderId": 8812, "eta": "2026-12-20" },
  "channels": ["push", "email"],
  "sendAt": null
}
→ 202 Accepted { "notificationId": "n_01JF..." }

POST /api/v1/campaigns   { "segmentId": "au_active_30d", "template": "summer_sale", "sendAt": "local 09:00" }
```

| Data | Store | Notes |
| --- | --- | --- |
| Templates | Relational DB + cache | Per channel, per locale, versioned |
| User preferences | KV (DynamoDB) + cache | `user_id → {channel, category, opted_in, quiet_hours, timezone}` |
| Device tokens | KV | `user_id → [{platform, token, last_seen}]`; delete tokens the provider rejects |
| Contact info | User service | Email, phone (verified) |
| Notification log | Cassandra / DynamoDB with TTL | `notification_id`, status history, provider message IDs |
| Dedup keys | Redis with TTL | Idempotency key → notification ID |
| In-app inbox | KV by `user_id`, time-sorted | Unread counts |

## High-level architecture

Accept requests fast, then process them through queues in stages: validate and dedup, apply preferences, render, and send through per-channel workers that talk to external providers. Each stage scales and fails independently.

```mermaid
flowchart LR
    SV[Internal services] --> API[Notification API\nvalidate, dedup, 202]
    CM[Campaign scheduler\nsegments, local-time] --> API
    API --> QH[(High-priority queue)]
    API --> QL[(Low-priority queue)]
    QH --> P[Processor\npreferences, quiet hours,\nfrequency caps, render template]
    QL --> P
    P --> PQ[(Push queue)] --> PW[Push workers] --> APNS[APNs / FCM]
    P --> EQ[(Email queue)] --> EW[Email workers] --> SES[SES / SendGrid]
    P --> SQ[(SMS queue)] --> SW[SMS workers] --> TW[SNS / Twilio]
    P --> IN[(In-app inbox)]
    APNS & SES & TW -.->|delivery callbacks| CB[Status tracker] --> LOG[(Notification log)]
```

**Flow**

1. The API validates the request, checks the idempotency key, writes a log entry and enqueues by priority. It returns 202 immediately.
2. The processor loads preferences and contact details, drops or delays per rules (opted out, quiet hours, cap reached), picks channels and renders the template in the user’s locale.
3. Channel workers call providers, with rate limits that match each provider’s quota and retries with backoff.
4. Provider callbacks and webhooks (delivered, bounced, opened) update the log; invalid device tokens and hard-bouncing emails are removed.

## Deep dives

**1. Priority isolation.** Separate queues (and worker pools) for transactional and marketing traffic. A 50M-user campaign fills only the low-priority queue; OTP codes keep flowing through their own lane. Within channels, reserve provider quota for high priority too.

**2. No duplicates.** Duplicates are the most visible bug (“you got 4 copies of the same SMS”). Layers of defence:

- Idempotency key at the API (the caller’s business key, such as `order-8812-shipped`).
- Deduplicate per (user, notification, channel) before sending, with a short-lived Redis key.
- Workers mark “sent” with the provider’s message ID; a retried message checks this first.
- Some duplicates are unavoidable if a provider accepts the message but the response is lost. Prefer providers that accept idempotency keys.

**3. Campaign fan-out at local time.** Expand the segment in batches (stream user IDs from the warehouse or segment store), bucket them by time zone, and schedule each bucket for 9 am local. Throttle to provider limits and to your own backend capacity; app opens after a push cause a traffic spike on *your* APIs too.

**4. Preferences and compliance.** Check opt-outs at send time, not when the request was made (the user may have unsubscribed in between). Include unsubscribe links in marketing email. Respect quiet hours by delaying, not dropping. Frequency caps (“at most 3 marketing pushes per day”) use per-user counters with TTL.

**5. Provider failures.** Use a circuit breaker per provider and fail over to a secondary SMS or email provider. Retry transient errors with backoff; route permanent failures (invalid number) to a DLQ and update the contact record.

## Scaling, failures and trade-offs

Queues make this system naturally elastic: bursts become backlog, and backlog drains as workers scale. The design questions are about which backlog is acceptable and for how long.

| Concern | Approach |
| --- | --- |
| Burst of 50M sends | Low-priority queue absorbs it; workers autoscale on queue age; provider rate limits respected |
| Provider throttling (429) | Token-bucket limiter per provider account; backoff; spread across multiple accounts or providers |
| Stale notifications | TTL per message: a “your driver is arriving” push that’s 10 minutes late is worse than none, so drop it |
| Worker crash mid-send | At-least-once queues + “already sent” check before calling the provider |
| Preference service down | Fail closed for marketing (don’t send), fail open with cached prefs for transactional |
| Bad template deployed | Template versioning, preview and test sends, instant rollback |
| Analytics volume | Delivery and open events stream to a warehouse, not the operational DB |

**Trade-off to state:** exactly-once delivery to a phone is impossible across external providers. Aim for effectively-once with idempotency and dedup, and accept a tiny duplicate rate for transactional messages rather than risk dropping an OTP.

## Interview tips and follow-ups

Score points by naming three things early: priority isolation, idempotency and dedup, and preference checks at send time. Then show the queue-per-channel design with provider rate limits and failover.

**Likely follow-ups**

- [ ] How do you make sure an OTP isn’t delayed by a marketing campaign?
- [ ] A user gets the same push three times. Where could duplicates come from?
- [ ] Send a campaign at 9 am in each user’s local time zone.
- [ ] Your SMS provider has a 2-hour outage. What happens?
- [ ] How do you respect a user who unsubscribed 30 seconds ago?
- [ ] How do you measure whether notifications actually get delivered and opened?

**Common mistakes:** one shared queue for everything; checking preferences at request time only; no TTL on time-sensitive messages; ignoring provider limits.

**Related docs:** Masterclass 3 (Message queues), Masterclass 7 (Rate limiting), Interview 6 (Chat messaging), Interview 20 (Job scheduler).
