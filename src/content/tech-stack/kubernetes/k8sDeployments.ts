import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Kubernetes/Kubernetes masterclass.md,
 * Part 2, with Questions from its interview bank, Q7–13 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const stack = stackVisual({
  pods: {
    title: 'Inside one pod',
    layers: [
      { id: 'volumes', name: 'Shared volumes', note: 'Optional', tone: 'paper' },
      { id: 'network', name: 'One network namespace', note: 'One IP; containers talk over localhost', tone: 'blue', focus: true },
      { id: 'app', name: 'App container', tone: 'green' },
      { id: 'sidecar', name: 'Sidecar (optional)', note: 'Log shipper, proxy', tone: 'violet' },
    ],
    caption: 'Pods are cattle: new name and IP on every restart, and their filesystem goes with them.',
  },
  hierarchy: {
    title: 'Who owns what',
    layers: [
      { id: 'pods', name: 'Pods', note: 'Ephemeral; new IPs each time', tone: 'green', size: 1 },
      { id: 'rs', name: 'ReplicaSet', note: 'Keeps N identical pods for one version', tone: 'blue', size: 0.75 },
      { id: 'deploy', name: 'Deployment', note: 'Desired version and replica count', tone: 'violet', size: 0.5, focus: true },
    ],
    caption: 'Labels tie them together: a ReplicaSet owns every pod whose labels match its selector.',
  },
})

const timeline = timelineVisual({
  rolling: {
    title: 'maxSurge 1, maxUnavailable 0',
    ends: ['3 old', '3 new'],
    events: [
      { id: 'surge', at: 0.06, label: '+1 new', detail: '4 pods', tone: 'blue' },
      { id: 'ready1', at: 0.24, label: 'new ready', detail: '−1 old', tone: 'green' },
      { id: 'ready2', at: 0.5, label: 'next new', detail: '−1 old', tone: 'green' },
      { id: 'ready3', at: 0.76, label: 'last new', detail: '−1 old', tone: 'green' },
      { id: 'done', at: 0.96, label: 'done', detail: '3 new', tone: 'violet' },
    ],
    caption: 'Never below 3 ready pods. A new pod that never becomes ready halts the rollout, so a bad version can’t take everything down.',
  },
})

const board = boardVisual({
  'multi-container': {
    title: 'More than one container',
    items: [
      { id: 'init', name: 'Init containers', detail: 'Run to completion first: wait, migrate', tone: 'blue' },
      { id: 'sidecar', name: 'Sidecars', detail: 'Alongside the app: log shipper, proxy', tone: 'violet' },
      { id: 'native', name: 'Native sidecars', detail: 'Init + restartPolicy: Always', tone: 'green' },
      { id: 'when', name: 'Same pod only if…', detail: 'They must share lifecycle and network', tone: 'orange' },
    ],
    caption: 'Native sidecars start before and stop after the main container. Otherwise, use two Deployments.',
  },
})

export const k8sDeployments: TechnicalTopic = {
  kind: 'technical',
  id: 'k8s-deployments',
  title: 'Pods, Deployments and ReplicaSets',
  summary: 'Pods and the Deployment hierarchy, a Deployment manifest, rolling updates and rollbacks, and multi-container pods.',
  steps: [
    {
      id: 'pods',
      heading: 'Pods',
      explanation:
        'A **Pod** is the smallest unit Kubernetes runs: one or more containers sharing a network namespace (one IP, talking over `localhost`) and, optionally, volumes. Pods get a new name and IP on every restart, may be evicted any time, and lose their filesystem.\n\nYou almost never create them directly.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'hierarchy',
      heading: 'Deployment → ReplicaSet → Pods',
      explanation:
        'A bare pod isn’t recreated if it dies or its node fails, and has no rolling update or rollback. A **Deployment** provides both, through **ReplicaSets**: one per version.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'manifest',
      heading: 'A Deployment',
      explanation:
        'The selector matches the template’s labels. The memory request equals the limit, and a readiness probe gates traffic. Tag images with the commit, never `latest`.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `apiVersion: apps/v1
kind: Deployment
metadata: { name: orders-api, labels: { app: orders-api } }
spec:
  replicas: 3
  selector: { matchLabels: { app: orders-api } }
  strategy:
    type: RollingUpdate
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }
  template:
    metadata: { labels: { app: orders-api } }
    spec:
      containers:
        - name: api
          image: …/orders-api:4f2c9a1
          ports: [{ containerPort: 8080 }]
          resources:
            requests: { cpu: 250m, memory: 512Mi }
            limits: { memory: 512Mi }
          readinessProbe:
            httpGet: { path: /actuator/health/readiness, port: 8080 }`,
      },
    },
    {
      id: 'rolling',
      heading: 'Rolling updates',
      explanation:
        'Changing the pod template, usually the image tag, creates a **new ReplicaSet**. The Deployment scales it up and the old one down within `maxSurge` and `maxUnavailable`, waiting for each new pod to be ready.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'rollback',
      heading: 'Rollbacks and canaries',
      explanation:
        '`kubectl rollout undo` goes back to the previous ReplicaSet. Canary and blue-green need extra tooling: Argo Rollouts, Flagger, or weighted traffic splitting with the Gateway API.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `kubectl set image deployment/orders-api api=…/orders-api:7b1d3e0
kubectl rollout status deployment/orders-api
kubectl rollout history deployment/orders-api
kubectl rollout undo deployment/orders-api   # previous ReplicaSet`,
      },
    },
    {
      id: 'multi-container',
      heading: 'Multi-container pods',
      explanation:
        '**Init containers** run to completion before the app starts. **Sidecars** run alongside it for its whole life. Put two containers in one pod only if they must share a lifecycle and network.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'k8s-dep-pod-net',
      prompt: 'How do two containers in one pod talk to each other?',
      options: ['Through a Service', 'They can’t', 'Through the API server', 'Over localhost: they share a network namespace'],
      answer: 'Over localhost: they share a network namespace',
      explanation: 'A pod has one IP.',
      stepId: 'pods',
    },
    {
      id: 'k8s-dep-bare',
      prompt: 'Why not create pods directly?',
      options: ['A bare pod isn’t recreated when it dies, and has no rolling update or rollback', 'kubectl forbids it', 'Bare pods can’t pull images', 'Pods need a Service'],
      answer: 'A bare pod isn’t recreated when it dies, and has no rolling update or rollback',
      explanation: 'Controllers such as Deployments provide that.',
      stepId: 'hierarchy',
    },
    {
      id: 'k8s-dep-new-rs',
      prompt: 'You change a Deployment’s image tag. What does Kubernetes create?',
      options: ['Nothing until you restart', 'A new Deployment', 'A new ReplicaSet for the new version', 'New pods in the same ReplicaSet'],
      answer: 'A new ReplicaSet for the new version',
      explanation: 'It scales the new one up and the old one down.',
      stepId: 'rolling',
    },
    {
      id: 'k8s-dep-unavailable',
      prompt: 'replicas: 3, maxSurge: 1, maxUnavailable: 0. What’s the fewest ready pods during a rollout?',
      options: ['3', '0', '4', '2'],
      answer: '3',
      explanation: 'It adds one new pod before removing an old one.',
      stepId: 'rolling',
    },
    {
      id: 'k8s-dep-bad-version',
      prompt: 'A new version’s pods never pass readiness. What happens to the rollout?',
      options: ['It halts, keeping the old pods serving', 'It rolls back automatically every time', 'It deletes the old pods', 'It completes anyway'],
      answer: 'It halts, keeping the old pods serving',
      explanation: 'Then roll back with kubectl rollout undo.',
      stepId: 'rolling',
    },
    {
      id: 'k8s-dep-undo',
      prompt: 'How do you roll back a Deployment?',
      options: ['kubectl restart', 'kubectl rollout undo deployment/orders-api', 'Delete the Deployment', 'Edit the pods'],
      answer: 'kubectl rollout undo deployment/orders-api',
      explanation: 'It returns to the previous ReplicaSet.',
      stepId: 'rollback',
    },
    {
      id: 'k8s-dep-init',
      prompt: 'Which runs to completion before the app container starts?',
      options: ['A sidecar', 'A DaemonSet', 'A Job', 'An init container'],
      answer: 'An init container',
      explanation: 'Use it to wait for a dependency or run migrations.',
      stepId: 'multi-container',
    },
  ],
}
