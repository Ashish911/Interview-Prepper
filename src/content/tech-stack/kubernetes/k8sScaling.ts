import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/Kubernetes/Kubernetes masterclass.md,
 * Part 6, with Questions from its interview bank, Q35–40 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const flow = cacheFlowVisual({
  'two-levels': {
    title: 'Pods, then nodes',
    nodes: [
      { id: 'load', name: 'Load', sub: 'rises', tone: 'orange' },
      { id: 'hpa', name: 'HPA', sub: 'more pods', tone: 'blue' },
      { id: 'pending', name: 'Pending', sub: 'no room', holds: '3', tone: 'rose' },
      { id: 'nodes', name: 'Node scaler', sub: 'more nodes', tone: 'green' },
    ],
    arrows: [
      { from: 'load', to: 'hpa', label: 'CPU over 70% of request' },
      { from: 'hpa', to: 'pending', label: 'creates pods' },
      { from: 'nodes', to: 'pending', label: 'sees them, adds capacity', later: true, tone: 'green' },
    ],
    caption: 'The HPA creates pending pods; the node autoscaler sees them and adds machines.',
  },
})

const board = boardVisual({
  autoscalers: {
    title: 'The autoscalers',
    items: [
      { id: 'hpa', name: 'HPA', detail: 'Pod count: CPU, memory, custom metrics', tone: 'blue' },
      { id: 'vpa', name: 'VPA', detail: 'Right-sizes requests; not with HPA on one metric', tone: 'violet' },
      { id: 'keda', name: 'KEDA', detail: 'Event-driven, even to zero: SQS, Kafka lag', tone: 'green' },
      { id: 'karpenter', name: 'Karpenter', detail: 'Picks the cheapest fitting node; consolidates', tone: 'orange' },
      { id: 'autopilot', name: 'GKE Autopilot', detail: 'Nodes invisible: pay per pod request', tone: 'paper' },
    ],
    caption: 'Cluster Autoscaler adds nodes to node groups for pending pods and removes underused ones.',
  },
  'scaling-well': {
    title: 'Scaling well',
    items: [
      { id: 'signal', name: 'Scale on user pain', detail: 'Queue depth, request rate, latency', tone: 'blue' },
      { id: 'startup', name: 'Start-up limits spikes', detail: 'Slow JVMs: higher minReplicas, CDS', tone: 'orange' },
      { id: 'spread', name: 'Spread and a PDB', detail: 'Never lose every replica', tone: 'green' },
      { id: 'downstream', name: 'Downstream limits', detail: '20 pods × 10 DB connections = 200', tone: 'rose' },
    ],
    caption: 'CPU is a decent default only for CPU-bound services.',
  },
})

export const k8sScaling: TechnicalTopic = {
  kind: 'technical',
  id: 'k8s-scaling',
  title: 'Scaling Pods and Nodes',
  summary: 'The Horizontal Pod Autoscaler, VPA, KEDA and node autoscalers, scaling on the right signal, and HPA that never scales.',
  steps: [
    {
      id: 'two-levels',
      heading: 'Two levels of scaling',
      explanation:
        'The **Horizontal Pod Autoscaler** adds pods when load rises; a **node autoscaler** adds machines when pods can’t be scheduled. They work together.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'hpa',
      heading: 'The HPA',
      explanation:
        'The HPA needs **metrics-server** (or a Prometheus adapter for custom metrics), and it needs **CPU requests** set, because utilisation is a percentage of the request. A scale-down stabilisation window avoids flapping.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: orders-api }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: orders-api }
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource: { name: cpu, target: { type: Utilization, averageUtilization: 70 } }
  behavior:
    scaleDown: { stabilizationWindowSeconds: 300 }`,
      },
    },
    {
      id: 'autoscalers',
      heading: 'The other autoscalers',
      explanation:
        '**KEDA** scales on events, including to zero, and builds on the HPA. **Karpenter** picks the cheapest instance type that fits and consolidates; it is the default on EKS Auto Mode.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'scaling-well',
      heading: 'Scaling well',
      explanation:
        'Scale on the signal that tracks user pain. Start-up time limits how fast you absorb a spike. And the database still has a connection limit, however many pods you add.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'never-scales',
      heading: 'HPA configured, never scales',
      explanation:
        'Usually the containers have **no CPU requests**, so utilisation can’t be computed; or metrics-server is missing; or the target metric isn’t available. `kubectl describe hpa` shows the reason.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `kubectl describe hpa orders-api
# Events: failed to get cpu utilization:
#   missing request for cpu in container "api"`,
      },
    },
  ],
  questions: [
    {
      id: 'k8s-scale-together',
      prompt: 'The HPA adds pods but none fit on existing nodes. What adds capacity?',
      options: ['A node autoscaler such as Cluster Autoscaler or Karpenter', 'The HPA itself', 'The scheduler', 'VPA'],
      answer: 'A node autoscaler such as Cluster Autoscaler or Karpenter',
      explanation: 'It sees the pending pods and adds nodes.',
      stepId: 'two-levels',
    },
    {
      id: 'k8s-scale-requests',
      prompt: 'Why does a CPU-based HPA need CPU requests?',
      options: ['Utilisation is a percentage of the request', 'Requests start the HPA', 'Limits are ignored otherwise', 'It doesn’t'],
      answer: 'Utilisation is a percentage of the request',
      explanation: 'Without requests there is nothing to divide by.',
      stepId: 'hpa',
    },
    {
      id: 'k8s-scale-keda',
      prompt: 'A queue worker should scale on SQS depth, down to zero when idle. Which tool?',
      options: ['KEDA', 'VPA', 'Cluster Autoscaler', 'A PodDisruptionBudget'],
      answer: 'KEDA',
      explanation: 'It is event-driven and builds on the HPA.',
      stepId: 'autoscalers',
    },
    {
      id: 'k8s-scale-vpa',
      prompt: 'Why not combine VPA and HPA on the same metric?',
      options: ['They fight: one changes requests while the other scales on them', 'VPA is deprecated', 'They can’t run together at all', 'It doubles the cost'],
      answer: 'They fight: one changes requests while the other scales on them',
      explanation: 'VPA right-sizes; HPA changes the count.',
      stepId: 'autoscalers',
    },
    {
      id: 'k8s-scale-signal',
      prompt: 'Which signal suits scaling a queue worker?',
      options: ['Queue depth', 'Memory', 'Node count', 'Pod age'],
      answer: 'Queue depth',
      explanation: 'Scale on the signal that tracks user pain.',
      stepId: 'scaling-well',
    },
    {
      id: 'k8s-scale-never',
      prompt: 'An HPA never scales. What’s the most common cause?',
      options: ['No CPU requests on the containers', 'Too many replicas', 'A missing Service', 'The image is too big'],
      answer: 'No CPU requests on the containers',
      explanation: 'Or metrics-server is missing. kubectl describe hpa says why.',
      stepId: 'never-scales',
    },
  ],
}
