import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Kubernetes/Kubernetes masterclass.md,
 * Part 5, with Questions from its interview bank, Q26–34 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  probes: {
    title: 'Three probes',
    items: [
      { id: 'startup', name: 'startupProbe', detail: 'Finished starting? Liveness waits for it', tone: 'blue' },
      { id: 'readiness', name: 'readinessProbe', detail: 'Take traffic now? Fail: out of endpoints', tone: 'green' },
      { id: 'liveness', name: 'livenessProbe', detail: 'Stuck beyond recovery? Fail: restart', tone: 'orange' },
      { id: 'mistake', name: 'DB check in liveness', detail: 'A DB blip restarts every pod at once', mark: 'NEVER', markTone: 'rose', tone: 'rose' },
    ],
    caption: 'Liveness checks only the process. Dependencies belong in readiness, if anywhere.',
  },
  scheduling: {
    title: 'Scheduling controls',
    items: [
      { id: 'affinity', name: 'nodeSelector, affinity', detail: 'Only on matching nodes: GPU, arm64', tone: 'blue' },
      { id: 'spread', name: 'topologySpread', detail: 'Even across zones: survive one failing', tone: 'green' },
      { id: 'taints', name: 'Taints, tolerations', detail: 'Nodes repel pods unless tolerated', tone: 'violet' },
      { id: 'priority', name: 'PriorityClass', detail: 'Critical pods can preempt others', tone: 'orange' },
      { id: 'pdb', name: 'PodDisruptionBudget', detail: 'Limit evictions in drains: minAvailable 2', tone: 'paper' },
    ],
    caption: 'Pod anti-affinity keeps replicas apart, such as one per zone.',
  },
  pending: {
    title: 'Why a pod is Pending',
    items: [
      { id: 'big', name: 'Requests too large', detail: 'No node has that much free', tone: 'rose' },
      { id: 'affinity', name: 'Nothing matches', detail: 'A selector or affinity with no node', tone: 'orange' },
      { id: 'taints', name: 'Taints, no tolerations', tone: 'violet' },
      { id: 'pvc', name: 'PVC not bound', tone: 'blue' },
    ],
    caption: 'kubectl describe pod shows the reason in its Events.',
  },
})

const stack = stackVisual({
  'requests-limits': {
    title: 'QoS classes',
    layers: [
      { id: 'guaranteed', name: 'Guaranteed', note: 'Requests = limits for CPU and memory', tone: 'green' },
      { id: 'burstable', name: 'Burstable', note: 'Some requests set', tone: 'orange' },
      { id: 'besteffort', name: 'BestEffort', note: 'Nothing set: evicted first', tone: 'rose', focus: true },
    ],
    caption: 'Under node pressure, eviction starts at the top of this pile.',
  },
})

export const k8sHealthAndResources: TechnicalTopic = {
  kind: 'technical',
  id: 'k8s-health-and-resources',
  title: 'Health, Resources and Scheduling',
  summary: 'Startup, readiness and liveness probes, requests and limits, QoS classes, scheduling controls and shutdown.',
  steps: [
    {
      id: 'probes',
      heading: 'Probes',
      explanation:
        'Probes tell Kubernetes when to send traffic and when to restart. Getting probes, requests and limits right prevents most production incidents in a new cluster.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'probes-yaml',
      heading: 'Probes for Spring Boot',
      explanation:
        'A generous **startup** probe protects a slow JVM start: liveness doesn’t begin until it passes.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `startupProbe:
  httpGet: { path: /actuator/health/liveness, port: 8080 }
  periodSeconds: 5
  failureThreshold: 30          # up to 150 s to start
readinessProbe:
  httpGet: { path: /actuator/health/readiness, port: 8080 }
  periodSeconds: 5
livenessProbe:
  httpGet: { path: /actuator/health/liveness, port: 8080 }
  periodSeconds: 10
  failureThreshold: 3`,
      },
    },
    {
      id: 'requests-limits',
      heading: 'Requests and limits',
      explanation:
        '**Requests** reserve capacity: the scheduler only places a pod where that much is free, and HPA percentages are relative to them. **Limits** cap usage: over memory is **OOMKilled**, over CPU is **throttled**.\n\nCommon practice: memory request = limit, and a CPU request but often no CPU limit.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'scheduling',
      heading: 'Scheduling controls',
      explanation:
        'Node affinity, spread constraints, taints, priorities and disruption budgets steer where pods land and how many can be evicted at once.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'pending',
      heading: 'A pod stuck in Pending',
      explanation: 'Pending means the scheduler can’t place it. The Events in `kubectl describe pod` say which constraint failed.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'shutdown',
      heading: 'Shutdown inside Kubernetes',
      explanation:
        'A terminating pod is removed from endpoints and sent SIGTERM at **roughly the same time**, so a few requests may still arrive. Handle SIGTERM gracefully, optionally add a short `preStop` sleep, and keep `terminationGracePeriodSeconds` (default 30) longer than your drain.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `spec:
  terminationGracePeriodSeconds: 45
  containers:
    - name: api
      lifecycle:
        preStop:
          exec: { command: ["sleep", "5"] }   # let endpoints catch up`,
      },
    },
  ],
  questions: [
    {
      id: 'k8s-hr-readiness',
      prompt: 'A pod fails its readiness probe. What happens?',
      options: ['It is removed from Service endpoints, not restarted', 'It is restarted', 'It is deleted', 'Nothing'],
      answer: 'It is removed from Service endpoints, not restarted',
      explanation: 'Liveness failures restart the container.',
      stepId: 'probes',
    },
    {
      id: 'k8s-hr-startup',
      prompt: 'Why add a startupProbe for a slow-starting JVM?',
      options: ['Liveness waits until it passes, so a slow start isn’t killed', 'It speeds up start-up', 'It replaces readiness', 'It warms the JIT'],
      answer: 'Liveness waits until it passes, so a slow start isn’t killed',
      explanation: 'Give it a generous failureThreshold.',
      stepId: 'probes-yaml',
    },
    {
      id: 'k8s-hr-cpu-limit',
      prompt: 'A container exceeds its CPU limit. What happens?',
      options: ['It is throttled: slower, not killed', 'It is OOMKilled', 'It is evicted', 'It restarts'],
      answer: 'It is throttled: slower, not killed',
      explanation: 'Exceeding the memory limit is what gets it killed.',
      stepId: 'requests-limits',
    },
    {
      id: 'k8s-hr-requests',
      prompt: 'What do resource requests decide?',
      options: ['Where the scheduler can place the pod', 'The maximum the pod can use', 'The pod’s priority', 'Its QoS only'],
      answer: 'Where the scheduler can place the pod',
      explanation: 'Limits cap usage; requests reserve capacity.',
      stepId: 'requests-limits',
    },
    {
      id: 'k8s-hr-besteffort',
      prompt: 'Under node memory pressure, which pods are evicted first?',
      options: ['BestEffort: no requests or limits', 'Guaranteed', 'Burstable', 'The newest'],
      answer: 'BestEffort: no requests or limits',
      explanation: 'Guaranteed pods are evicted last.',
      stepId: 'requests-limits',
    },
    {
      id: 'k8s-hr-pdb',
      prompt: 'What does a PodDisruptionBudget protect against?',
      options: ['Too many replicas evicted at once during drains and upgrades', 'OOM kills', 'Bad deploys', 'Network partitions'],
      answer: 'Too many replicas evicted at once during drains and upgrades',
      explanation: 'For example minAvailable: 2.',
      stepId: 'scheduling',
    },
    {
      id: 'k8s-hr-pending',
      prompt: 'Which is a common cause of a Pending pod?',
      options: ['Requests larger than any node’s free capacity', 'A failing liveness probe', 'A wrong image tag', 'A crashing app'],
      answer: 'Requests larger than any node’s free capacity',
      explanation: 'Wrong image tags give ImagePullBackOff; crashes give CrashLoopBackOff.',
      stepId: 'pending',
    },
    {
      id: 'k8s-hr-prestop',
      prompt: 'Why add a short preStop sleep?',
      options: ['Endpoint removal and SIGTERM happen at about the same time; the sleep lets routing catch up', 'To speed up shutdown', 'To flush logs', 'Kubernetes requires it'],
      answer: 'Endpoint removal and SIGTERM happen at about the same time; the sleep lets routing catch up',
      explanation: 'Keep the grace period longer than your drain.',
      stepId: 'shutdown',
    },
  ],
}
