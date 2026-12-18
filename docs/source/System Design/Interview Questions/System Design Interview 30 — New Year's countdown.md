# System Design Interview 30 — New Year’s countdown

Dec 18, 2026 · @Ashish Dongol

Source Document for the New Year’s Countdown Topic (System Design → Design Interviews → New Year’s Countdown). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## The scenario and requirements

You run a large messaging and social app. On New Year’s Eve, at midnight in each time zone, tens of millions of people send “Happy New Year” messages, photos and videos within the same minute, and the app also shows a live countdown with a fireworks animation. Design for this predictable, synchronised, extreme spike, which rolls around the planet one time zone at a time.

**What makes this special**

- **Perfectly predictable timing:** you know exactly when each spike starts, so you can prepare.
- **Synchronised:** users act within the same few seconds, not spread over minutes.
- **Rolling:** about 24 major spikes over \~26 hours (Kiribati first, then Sydney, Tokyo, … Hawaii and American Samoa last), each concentrated on the regions serving that time zone.
- **Mixed load:** text messages, media uploads, story posts, push notifications, video calls.
- **Emotional stakes:** people remember if their messages failed at midnight.

**Requirements**

- Messages must not be lost; delivery may be delayed by seconds to a minute under extreme load.
- The countdown must hit zero at the correct moment for every user, regardless of their device’s clock.
- Core messaging stays up; non-essential features may degrade.
- Cost should not require permanent capacity for a once-a-year peak.

## Traffic shape and capacity

The peak isn’t the hour, it’s the first 60 seconds after midnight, and it’s local to the regions serving that time zone. Plan capacity per region for that minute, then shift spare capacity westward ahead of each midnight.

| Item | Normal | Midnight minute (large time zone) |
| --- | --- | --- |
| Messages sent | 200k/s globally | 3–5M/s concentrated in one region for \~1–2 minutes |
| Media uploads | 10k/s | 300k/s (photos and short videos of fireworks) |
| Push notifications | 100k/s | Millions/s (every message to an offline device) |
| Connections | Steady | Reconnect surge as people open the app at 23:59 |

**Capacity strategy**

- **Measure last year’s peaks per region and time zone,** add growth and a 2× margin.
- **Pre-scale on a schedule:** scale each regional stack up 30–60 minutes before its local midnight and down afterwards. Autoscaling is far too slow for a spike that ramps in seconds.
- **Follow the sun:** capacity reserved for Asia-Pacific earlier in the day can be shifted to Europe, then the Americas.
- **Raise quotas** with cloud providers, push services (APNs, FCM) and SMS vendors well in advance.
- **Stagger** what you control: e.g. delay non-urgent background sync and analytics uploads by a random 0–30 minutes around midnight.

## Architecture

The everyday messaging architecture (Interview 6), plus three protective additions: queues that absorb the burst so messages are accepted instantly and delivered as capacity allows, a priority scheme that keeps message delivery ahead of everything else, and a countdown that runs on the client from a server-synchronised clock, so it generates no load at midnight.

```mermaid
flowchart LR
    A[App] -->|time sync at app open| TS[Time service\nserver offset]
    A -->|countdown runs locally| A
    A -->|send| GW[Gateways\npre-scaled per region]
    GW --> ACK[Accept + persist\nquick ack to sender]
    ACK --> Q[(Delivery queues\npriority: text > media > receipts)]
    Q --> DL[Delivery workers] --> GW2[Recipient gateways]
    DL --> PN[Push pipeline\nAPNs / FCM, rate-shaped]
    A -->|media upload| S3[(Object storage via\npre-signed URLs)] --> MP[Media processing\ndeferred if needed]
    FF[Feature flags / load shedding] -.-> GW
```

**Key choices**

- **Persist and acknowledge fast, deliver as capacity allows.** The sender sees “sent” as soon as the message is durable. Delivery may lag a few seconds at the peak; that’s acceptable, losing it is not.
- **Media off the hot path.** Upload directly to object storage; thumbnails and transcoding can lag a few minutes. Show the sender a local preview immediately.
- **Push notifications shaped.** Coalesce multiple messages to the same device into one push (“12 new messages”) and rate-shape to provider limits.
- **Countdown is client-side.** At app open, sync the clock offset with the server (NTP-style round-trip estimate) and run the countdown and fireworks locally. No request is needed at midnight.

## Deep dives

**1. Getting the countdown exactly right.** Device clocks can be minutes off. At app start (and every few minutes), the client asks the server for the time, measures the round trip, and estimates its offset: `offset ≈ serverTime + RTT/2 − deviceTime`. The countdown target is “midnight in the user’s chosen time zone”, converted with a proper time-zone library, never by assuming a fixed UTC offset. This costs one tiny request per user, spread over hours, instead of millions of requests at once.

**2. Avoiding self-inflicted synchronisation.** If every client does the same thing at exactly 00:00:00 (refresh feeds, sync contacts, upload logs), you create a spike on top of the real one. Add random jitter to anything automatic; delay non-urgent sync for some minutes; make sure scheduled jobs (backups, batch reports) don’t run at midnight.

**3. Load shedding order.** Decide in advance, enforced by feature flags:

1. Pause analytics uploads and recommendation refreshes.
2. Delay typing indicators, online-presence broadcasts and “last seen”.
3. Delay read receipts and media thumbnails.
4. Lower media quality or defer video processing.
5. Never shed: sending and storing messages, and login.

**4. Hot group chats.** Family and friend groups get hundreds of messages in the first minute. Per-conversation sequence assignment can become a hot spot; batch fan-out per group, and let clients sync by sequence ranges rather than receiving every message individually during the burst.

**5. Reconnect storms.** Millions open the app at 23:59. Gateways must be pre-warmed; clients reconnect with jitter; the server can tell clients to back off (a retry-after hint) instead of failing them.

## Rehearsal, runbook and failures

Because the date is fixed, you can rehearse. Teams that handle New Year’s Eve well treat it as a planned launch: months of preparation, a load test of the real shape, and a follow-the-sun war room.

**Preparation timeline**

- [ ] **8–12 weeks out:** review last year’s metrics and incidents; forecast per region; request quota and capacity increases.
- [ ] **4–6 weeks out:** load test the synchronised burst shape (0 to peak in seconds), not just a ramp; fix the first bottleneck; repeat.
- [ ] **2 weeks out:** game days for regional failure, push provider throttling and database failover during the burst.
- [ ] **1 week out:** change freeze; confirm feature flags and shedding order; pre-scale schedules configured.
- [ ] **On the night:** follow-the-sun war room (APAC team watches Sydney/Tokyo, hands over to EMEA, then Americas); one runbook per region; vendor escalation contacts open.
- [ ] **After:** postmortem even if all went well; update the forecast model.

| Failure | Response |
| --- | --- |
| Delivery queue backlog growing | Expected briefly; add workers; shed receipts and presence; never drop messages |
| Push provider throttling | Coalesce notifications; prioritise messages over likes and reactions |
| Media processing backlog | Deliver originals or low-res previews; process later |
| One region overloaded | Shift new connections to a neighbouring region with spare capacity |
| Database hot spots | Pre-split partitions; rate-limit per conversation; queue writes |

**Rolling advantage:** each midnight is a rehearsal for the next. Use Asia-Pacific’s results to tune settings before Europe’s midnight.

## Interview tips and follow-ups

The insight interviewers look for: the spike is predictable, synchronised and rolling, so you pre-scale by schedule per region, accept-and-queue to absorb the burst, shed non-essentials in a planned order, and keep the countdown on the client with a synced clock so it creates no load.

**Likely follow-ups**

- [ ] Why won’t autoscaling handle this?
- [ ] How do you make every user’s countdown hit zero at the right moment?
- [ ] Messages are delayed by 40 seconds at midnight in Sydney. Is that a failure?
- [ ] What do you turn off first when the system is overloaded?
- [ ] How do you avoid your own app causing a synchronised spike?
- [ ] How would you load test a 2-second ramp to 5M messages per second?

**Common mistakes:** relying on reactive autoscaling; a server-driven countdown that everyone polls; dropping messages under load instead of queueing; scheduling maintenance or batch jobs at midnight.

**Related docs:** Interview 4 (URL shortener launch day), Interview 6 (Chat messaging), Interview 7 (Notifications), Interview 24 (Famous outages), Masterclass 16 (Testing: load tests).
