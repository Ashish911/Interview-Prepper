import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Kubernetes/Kubernetes masterclass.md,
 * Part 1, with Questions from its interview bank, Q1–6 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const flow = cacheFlowVisual({
  apply: {
    title: 'kubectl apply',
    nodes: [
      { id: 'kubectl', name: 'kubectl', tone: 'paper' },
      { id: 'api', name: 'API server', sub: 'only door', tone: 'violet' },
      { id: 'etcd', name: 'etcd', sub: 'the state', tone: 'orange' },
      { id: 'controllers', name: 'Controllers', sub: 'scheduler too', tone: 'blue' },
      { id: 'kubelet', name: 'kubelet', sub: 'on a node', tone: 'green' },
    ],
    arrows: [
      { from: 'kubectl', to: 'api', label: 'Deployment' },
      { from: 'api', to: 'etcd', label: 'validate, store' },
      { from: 'controllers', to: 'api', label: 'watch: create RS, pods, bind', later: true },
      { from: 'kubelet', to: 'api', label: 'watch: run my pods', later: true, tone: 'green' },
    ],
    caption: 'Everything goes through the API server. Controllers and kubelets watch it and react; nothing talks to anything else directly.',
  },
})

const timeline = timelineVisual({
  reconcile: {
    title: 'The reconcile loop',
    ends: ['observe', 'repeat'],
    events: [
      { id: 'observe', at: 0.06, label: 'observe', detail: '2 pods running', tone: 'blue' },
      { id: 'compare', at: 0.36, label: 'compare', detail: 'want 3', tone: 'violet' },
      { id: 'act', at: 0.66, label: 'act', detail: 'create 1 pod', tone: 'green' },
      { id: 'again', at: 0.94, label: 'again', detail: 'forever', tone: 'orange' },
    ],
    caption: 'You never say “start a container”; you say “there should be three”, and the system keeps it true.',
  },
})

const board = boardVisual({
  components: {
    title: 'Components',
    items: [
      { id: 'apiserver', name: 'kube-apiserver', detail: 'REST API, authn/z, admission; the door to etcd', tone: 'violet' },
      { id: 'etcd', name: 'etcd', detail: 'Consistent store (Raft): lose it, lose the cluster', tone: 'orange' },
      { id: 'scheduler', name: 'kube-scheduler', detail: 'Assigns pods by resources, affinity, taints', tone: 'blue' },
      { id: 'controllers', name: 'controller-manager', detail: 'Deployments, ReplicaSets, Jobs, nodes', tone: 'green' },
      { id: 'node', name: 'kubelet, containerd, CNI', detail: 'On every node: run pods, route traffic', tone: 'paper' },
    ],
    caption: 'On EKS and GKE the provider runs the control plane; you see the API endpoint and your nodes, if any.',
  },
})

export const k8sArchitecture: TechnicalTopic = {
  kind: 'technical',
  id: 'k8s-architecture',
  title: 'Architecture and the Reconcile Loop',
  summary: 'The control plane and nodes, what happens on kubectl apply, the reconcile loop, and losing the control plane.',
  steps: [
    {
      id: 'apply',
      heading: 'What happens on kubectl apply',
      explanation:
        'The **API server** authenticates, authorises, validates and stores the Deployment in **etcd**. The Deployment controller creates a ReplicaSet; the ReplicaSet controller creates three Pods. The **scheduler** assigns each to a node, and that node’s **kubelet** has containerd pull and start the containers.\n\nIf a node dies, replacements are created and placed elsewhere.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'reconcile',
      heading: 'The reconcile loop',
      explanation:
        'Every controller runs the same loop: observe actual state, compare with desired state, act to close the gap, repeat. That is why Kubernetes is **declarative**.\n\n**Operators** extend the idea to your own resources, such as a `PostgresCluster` or a `Certificate`.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'components',
      heading: 'Components at a glance',
      explanation:
        'The control plane stores and decides; worker nodes run containers. The cloud-controller-manager creates cloud load balancers, routes and volumes. kube-proxy or the CNI plugin routes Service traffic.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'control-plane-down',
      heading: 'If the control plane goes down',
      explanation:
        'Running pods **keep running and serving**: kubelets keep their containers alive. But nothing new can be scheduled, scaled or healed across nodes, and `kubectl` stops working until it returns.',
      callout: { kind: 'key-idea', text: 'The data plane keeps going; only change stops.' },
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `kubectl get pods
# The connection to the server was refused…
# …yet every existing pod still serves traffic`,
      },
    },
  ],
  questions: [
    {
      id: 'k8s-arch-door',
      prompt: 'Which component is the only one that talks to etcd?',
      options: ['The API server', 'The scheduler', 'The kubelet', 'kube-proxy'],
      answer: 'The API server',
      explanation: 'Every other component goes through it.',
      stepId: 'apply',
    },
    {
      id: 'k8s-arch-scheduler',
      prompt: 'What does the scheduler do?',
      options: ['Assigns unscheduled pods to nodes', 'Starts containers', 'Stores cluster state', 'Routes Service traffic'],
      answer: 'Assigns unscheduled pods to nodes',
      explanation: 'The kubelet then starts them.',
      stepId: 'apply',
    },
    {
      id: 'k8s-arch-kubelet',
      prompt: 'What does the kubelet do?',
      options: ['Runs and health-checks the pods assigned to its node', 'Schedules pods', 'Stores state', 'Creates load balancers'],
      answer: 'Runs and health-checks the pods assigned to its node',
      explanation: 'It asks containerd to pull and start containers.',
      stepId: 'components',
    },
    {
      id: 'k8s-arch-declarative',
      prompt: 'Why is Kubernetes called declarative?',
      options: ['You state the desired state and controllers keep reality matching it', 'It uses YAML', 'Commands run in order', 'It has no API'],
      answer: 'You state the desired state and controllers keep reality matching it',
      explanation: 'That’s the reconcile loop.',
      stepId: 'reconcile',
    },
    {
      id: 'k8s-arch-etcd-loss',
      prompt: 'What does losing etcd mean?',
      options: ['Losing the cluster’s state', 'Losing logs only', 'Nothing: it is a cache', 'Losing container images'],
      answer: 'Losing the cluster’s state',
      explanation: 'Managed control planes handle its backups.',
      stepId: 'components',
    },
    {
      id: 'k8s-arch-cp-down',
      prompt: 'The control plane goes down. What happens to running pods?',
      options: ['They keep running and serving traffic', 'They all stop', 'They restart in a loop', 'They move to other nodes'],
      answer: 'They keep running and serving traffic',
      explanation: 'Nothing new can be scheduled or healed until it returns.',
      stepId: 'control-plane-down',
    },
  ],
}
