import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/System Design/Interview Questions/System Design
 * Interview 30 — New Year's countdown.md, its Source Document (ADR-0001).
 * Nothing here may contradict it; new facts go back into it.
 */

const app = (holds?: string): FlowNode => ({ id: 'app', name: 'App', sub: 'local clock', holds, tone: 'violet' })
const time: FlowNode = { id: 'time', name: 'Time svc', tone: 'orange' }
const gw: FlowNode = { id: 'gw', name: 'Gateways', sub: 'pre-scaled', tone: 'orange' }
const store = (holds: string): FlowNode => ({ id: 'store', name: 'Store', sub: 'durable', holds, tone: 'green' })
const queue = (holds: string): FlowNode => ({ id: 'queue', name: 'Queues', sub: 'priority', holds, tone: 'paper' })
const delivery: FlowNode = { id: 'delivery', name: 'Delivery', tone: 'blue' }

const frames: Record<string, FlowFrame> = {
  countdown: {
    title: 'Countdown on the client',
    nodes: [app('offset'), time],
    arrows: [
      { from: 'app', to: 'time', label: 'at app open: what time?' },
      { from: 'time', to: 'app', label: 'server time; measure RTT' },
      { from: 'app', to: 'app', label: 'count down locally', tone: 'green' },
    ],
    caption: 'One tiny request per user, spread over hours; nothing at all at midnight.',
  },
  'accept-queue': {
    title: 'Accept fast, deliver as capacity allows',
    nodes: [app('sent ✓'), gw, store('msg'), queue('backlog'), delivery],
    arrows: [
      { from: 'app', to: 'gw', label: '“Happy New Year”' },
      { from: 'gw', to: 'store', label: 'persist' },
      { from: 'gw', to: 'app', label: 'sent ✓', tone: 'green' },
      { from: 'queue', to: 'delivery', label: 'text before receipts', later: true },
    ],
    caption: 'Delivery may lag seconds at the peak. That’s acceptable; losing the message is not.',
  },
}

const flow = cacheFlowVisual(frames)

const timeline = timelineVisual({
  scenario: {
    title: '24 midnights',
    ends: ['Kiribati', 'American Samoa'],
    events: [
      { id: 'kiribati', at: 0.02, label: 'Kiribati', tone: 'paper' },
      { id: 'sydney', at: 0.12, label: 'Sydney', tone: 'green' },
      { id: 'tokyo', at: 0.2, label: 'Tokyo', tone: 'green' },
      { id: 'europe', at: 0.5, label: 'Europe', tone: 'blue' },
      { id: 'americas', at: 0.78, label: 'Americas', tone: 'violet' },
      { id: 'samoa', at: 0.98, label: 'Samoa', tone: 'paper' },
    ],
    caption: 'Perfectly predictable, synchronised to seconds, and rolling across ~26 hours.',
  },
  rehearsal: {
    title: 'The runway',
    ends: ['12 weeks out', 'after'],
    events: [
      { id: 'forecast', at: 0.03, label: 'forecast', detail: 'quotas requested', tone: 'blue' },
      { id: 'load', at: 0.4, label: 'burst tests', detail: '0 → peak in seconds', tone: 'orange' },
      { id: 'gameday', at: 0.7, label: 'game days', tone: 'rose' },
      { id: 'freeze', at: 0.82, label: 'freeze', tone: 'violet' },
      { id: 'night', at: 0.92, label: 'the night', tone: 'green' },
    ],
    caption: 'A follow-the-sun war room, APAC → EMEA → Americas. Each midnight rehearses the next.',
  },
})

const bars = barsVisual({
  capacity: {
    title: 'Messages, one region',
    scale: 'log',
    bars: [
      { id: 'normal', name: 'Normal, global', value: 200000, label: '200k/s', tone: 'green' },
      { id: 'midnight', name: 'Midnight minute', value: 4_000_000, label: '3–5M/s', tone: 'rose' },
    ],
    caption: 'Pre-scale 30–60 min before each local midnight, follow the sun, and raise APNs, FCM, SMS quotas.',
  },
})

const board = boardVisual({
  shedding: {
    title: 'Shedding order',
    items: [
      { id: 'analytics', name: 'Analytics, recs', holds: '1', tone: 'paper' },
      { id: 'presence', name: 'Typing, presence', holds: '2', tone: 'blue' },
      { id: 'receipts', name: 'Receipts, thumbnails', holds: '3', tone: 'violet' },
      { id: 'media', name: 'Media quality', holds: '4', tone: 'orange' },
      { id: 'never', name: 'Sending, storing, login', mark: 'NEVER SHED', tone: 'green', markTone: 'green' },
    ],
    caption: 'Jitter anything automatic so clients don’t add a self-inflicted spike at 00:00:00.',
  },
})

export const newYearsCountdown: TechnicalTopic = {
  kind: 'technical',
  id: 'new-years-countdown',
  title: 'New Year’s Countdown',
  summary: 'A predictable, synchronised spike rolling around the world: scheduled pre-scaling, accept-and-queue, shedding, a client-side clock.',
  steps: [
    {
      id: 'scenario',
      heading: 'What makes it special',
      explanation:
        'A messaging and social app: at midnight in each time zone, tens of millions send “Happy New Year” messages, photos and videos in the same minute, with a live countdown and fireworks. **Perfectly predictable** timing, **synchronised** to seconds, **rolling**: ~24 spikes over ~26 hours, from Kiribati to American Samoa, each on that time zone’s regions. Mixed load, and emotional stakes.\n\nMessages must not be lost (delay of seconds to a minute is fine); the countdown hits zero correctly whatever the device clock; core messaging stays up; no permanent capacity for a once-a-year peak.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'capacity',
      heading: 'Traffic shape and capacity',
      explanation:
        'The peak is the **first 60 seconds** after midnight, local to one region: messages 200k/s globally → **3–5M/s** in one region; media uploads 10k/s → 300k/s; push in millions/s; a reconnect surge at 23:59.\n\nMeasure last year per region, add growth and a 2× margin. **Pre-scale on a schedule** 30–60 minutes before each local midnight, since autoscaling is far too slow. **Follow the sun**: shift capacity from Asia-Pacific to Europe to the Americas. Raise quotas with the cloud, APNs, FCM and SMS vendors. **Stagger** what you control: delay background sync and analytics by a random 0–30 minutes.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'countdown',
      heading: 'Deep dive: the countdown',
      explanation:
        'Device clocks can be minutes off. At app start (and every few minutes) the client asks the server for the time, measures the round trip, and estimates `offset ≈ serverTime + RTT/2 − deviceTime`. The target is midnight in the user’s chosen time zone via a proper time-zone library, **never a fixed UTC offset**. The countdown and fireworks run locally.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'accept-queue',
      heading: 'Accept, queue, prioritise',
      explanation:
        'The sender sees “sent” as soon as the message is durable; delivery queues by priority (text > media > receipts) drain as capacity allows. **Media off the hot path**: direct to object storage, thumbnails and transcoding may lag; show a local preview. **Push shaped**: coalesce to “12 new messages” and rate-shape to provider limits.',
      illustration: { kind: 'visual', visual: flow },
      callout: { kind: 'key-idea', text: 'Persist and acknowledge fast; deliver as capacity allows; never drop.' },
    },
    {
      id: 'shedding',
      heading: 'Self-inflicted spikes, shedding, hot groups',
      explanation:
        'If every client refreshes feeds or uploads logs at 00:00:00, you add a spike on top of the real one: **jitter** anything automatic, and keep backups and batch jobs away from midnight.\n\n**Shedding order**, by feature flags: 1 analytics and recommendations; 2 typing indicators, presence, “last seen”; 3 read receipts and thumbnails; 4 media quality and video processing. **Never shed** sending and storing messages, or login.\n\n**Hot family groups**: batch fan-out per group; clients sync by sequence ranges. **Reconnect storms**: pre-warmed gateways, jittered reconnects, retry-after hints.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'rehearsal',
      heading: 'Rehearsal and runbook',
      explanation:
        '8–12 weeks out: review last year, forecast, request quotas. 4–6 weeks: load test the **synchronised burst shape** (0 to peak in seconds), not a ramp. 2 weeks: game days for regional failure, push throttling, DB failover. 1 week: change freeze, flags confirmed, pre-scale schedules set. On the night: a **follow-the-sun war room** handing over APAC → EMEA → Americas. After: a postmortem even if all went well.\n\nQueue backlog → expected briefly; add workers, shed receipts; never drop. One region overloaded → shift new connections to a neighbour. **Each midnight rehearses the next**: tune with Asia-Pacific’s results before Europe’s.',
      illustration: { kind: 'visual', visual: timeline },
    },
  ],
  questions: [
    {
      id: 'di-nye-autoscale',
      prompt: 'Why won’t autoscaling handle midnight?',
      options: [
        'It scales too far',
        'Autoscaling is disabled on holidays',
        'The spike ramps in seconds; autoscaling reacts in minutes',
        'It only works for databases',
      ],
      answer: 'The spike ramps in seconds; autoscaling reacts in minutes',
      explanation: 'Pre-scale on a schedule instead.',
      stepId: 'capacity',
    },
    {
      id: 'di-nye-rolling',
      prompt: 'How does the rolling nature of the spike help?',
      options: [
        'Capacity follows the sun, and each midnight rehearses the next',
        'All spikes hit one region',
        'It removes the need for queues',
        'It doesn’t',
      ],
      answer: 'Capacity follows the sun, and each midnight rehearses the next',
      explanation: 'Tune with Asia-Pacific’s results before Europe’s midnight.',
      stepId: 'rehearsal',
    },
    {
      id: 'di-nye-offset',
      prompt: 'How does each user’s countdown hit zero at the right moment?',
      options: [
        'The client syncs its clock offset with the server, measuring RTT, then counts down locally',
        'The server pushes “zero” to everyone',
        'It trusts the device clock',
        'Every client polls the server each second',
      ],
      answer: 'The client syncs its clock offset with the server, measuring RTT, then counts down locally',
      explanation: 'offset ≈ serverTime + RTT/2 − deviceTime.',
      stepId: 'countdown',
    },
    {
      id: 'di-nye-delay',
      prompt: 'Messages are delayed 40 seconds at midnight in Sydney. Is that a failure?',
      options: [
        'Yes, always',
        'Only for photos',
        'Only if users notice',
        'No: delay is acceptable; losing messages is not',
      ],
      answer: 'No: delay is acceptable; losing messages is not',
      explanation: 'Accept fast, deliver as capacity allows.',
      stepId: 'accept-queue',
    },
    {
      id: 'di-nye-push',
      prompt: 'How do you cope with millions of push notifications a second?',
      options: [
        'Coalesce per device (“12 new messages”) and rate-shape to provider limits',
        'Use SMS instead',
        'Send one push per message instantly',
        'Turn off push',
      ],
      answer: 'Coalesce per device (“12 new messages”) and rate-shape to provider limits',
      explanation: 'Quotas are raised in advance too.',
      stepId: 'accept-queue',
    },
    {
      id: 'di-nye-never',
      prompt: 'What must never be shed under overload?',
      options: ['Analytics', 'Sending and storing messages, and login', 'Read receipts', 'Typing indicators'],
      answer: 'Sending and storing messages, and login',
      explanation: 'Analytics and recommendations go first.',
      stepId: 'shedding',
    },
    {
      id: 'di-nye-self',
      prompt: 'How do you avoid your own app causing a synchronised spike?',
      options: [
        'Ask users to wait',
        'Add random jitter to automatic work and keep batch jobs away from midnight',
        'Disable the app',
        'Run all background sync at 00:00:00',
      ],
      answer: 'Add random jitter to automatic work and keep batch jobs away from midnight',
      explanation: 'Delay non-urgent sync by some minutes.',
      stepId: 'shedding',
    },
    {
      id: 'di-nye-loadtest',
      prompt: 'What load-test shape matters for this event?',
      options: ['No load test', 'Constant average load', 'A slow ramp over an hour', 'A synchronised burst from 0 to peak in seconds'],
      answer: 'A synchronised burst from 0 to peak in seconds',
      explanation: 'A ramp wouldn’t reveal the real bottlenecks.',
      stepId: 'rehearsal',
    },
  ],
}
