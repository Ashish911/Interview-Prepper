import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/Kubernetes/Kubernetes masterclass.md,
 * Part 9 and the interview playbook, with Questions from its interview bank,
 * Q54–60 (ADR-0001). Nothing here may contradict them; new facts go back into
 * them.
 */

const board = boardVisual({
  packaging: {
    title: 'Packaging manifests',
    items: [
      { id: 'plain', name: 'Plain YAML', detail: 'One file per resource: learning, tiny apps', tone: 'paper' },
      { id: 'kustomize', name: 'Kustomize', detail: 'A base + overlays per environment', tone: 'blue' },
      { id: 'helm', name: 'Helm', detail: 'Templated charts: third-party software', tone: 'violet' },
    ],
    caption: 'Kustomize is built into kubectl (apply -k); Helm installs ingress, Prometheus, cert-manager.',
  },
  observability: {
    title: 'Seeing inside a cluster',
    items: [
      { id: 'metrics', name: 'Metrics', detail: 'Prometheus + kube-state-metrics, Grafana', tone: 'blue' },
      { id: 'logs', name: 'Logs', detail: 'JSON to stdout; a Fluent Bit DaemonSet ships it', tone: 'green' },
      { id: 'traces', name: 'Traces', detail: 'OpenTelemetry SDKs and a collector', tone: 'violet' },
      { id: 'alerts', name: 'Alerts', detail: 'On errors, latency, saturation; not restarts', tone: 'orange' },
    ],
    caption: 'Amazon and Google both offer managed Prometheus.',
  },
  symptoms: {
    title: 'Symptom → usual cause',
    items: [
      { id: 'pull', name: 'ImagePullBackOff', detail: 'Wrong name or tag, or no pull permission', tone: 'orange' },
      { id: 'crash', name: 'CrashLoopBackOff', detail: 'Exits on start: config, secret, migration', tone: 'rose' },
      { id: 'oom', name: 'OOMKilled', detail: 'Limit too low, a leak, heap not sized', tone: 'violet' },
      { id: 'notraffic', name: 'Running, no traffic', detail: 'Readiness failing, or selector mismatch', tone: 'blue' },
      { id: 'config', name: 'CreateContainerConfigError', detail: 'A referenced ConfigMap or Secret is missing', tone: 'green' },
    ],
    caption: 'Pending means the scheduler can’t place it: see the Events.',
  },
})

const flow = cacheFlowVisual({
  gitops: {
    title: 'GitOps',
    nodes: [
      { id: 'ci', name: 'CI', sub: 'build, push', tone: 'blue' },
      { id: 'repo', name: 'Config repo', holds: 'new tag', tone: 'violet' },
      { id: 'argo', name: 'Argo CD', sub: 'or Flux', tone: 'green' },
      { id: 'cluster', name: 'Cluster', tone: 'orange' },
    ],
    arrows: [
      { from: 'ci', to: 'repo', label: 'commit the image tag' },
      { from: 'argo', to: 'repo', label: 'watch', later: true },
      { from: 'argo', to: 'cluster', label: 'apply, correct drift' },
    ],
    caption: 'Every change is a reviewed commit, drift is corrected, and rollback is git revert: the reconcile loop, one level up.',
  },
})

export const k8sOperating: TechnicalTopic = {
  kind: 'technical',
  id: 'k8s-operating',
  title: 'Deploying, Operating and Debugging',
  summary: 'Helm and Kustomize, GitOps with Argo CD, observability, and the kubectl debugging playbook.',
  steps: [
    {
      id: 'packaging',
      heading: 'Packaging manifests',
      explanation:
        'In production nobody types `kubectl apply` by hand. **Kustomize** patches a base per environment: right for your own services. **Helm** templates charts with versioned releases: right for third-party software.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'gitops',
      heading: 'GitOps',
      explanation:
        '**Argo CD** or **Flux** watches a git repository and applies it continuously. CI builds and pushes the image, then commits the new tag to the config repo; the controller deploys it.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'observability',
      heading: 'Observability',
      explanation:
        'Prometheus scrapes pods (with kube-state-metrics and node-exporter) for Grafana, or use the managed versions. Apps log JSON to stdout and a **Fluent Bit** DaemonSet ships it. OpenTelemetry SDKs and a collector handle traces.\n\nAlert on symptoms users feel (errors, latency, saturation), not every pod restart.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'playbook',
      heading: 'The debugging playbook',
      explanation:
        'Start with `kubectl describe` and the events, then logs (`--previous` for the crashed container), then probes, resources and selectors. `kubectl debug` adds an ephemeral container to a distroless pod.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `kubectl get pods -o wide                   # status, restarts, node
kubectl describe pod <pod>                 # Events: scheduling, pulls, probes, OOM
kubectl logs <pod> --previous              # the crashed container's logs
kubectl get events --sort-by=.lastTimestamp
kubectl debug -it <pod> --image=busybox --target=api
kubectl top pods                           # needs metrics-server
kubectl get endpointslices -l kubernetes.io/service-name=orders-api`,
      },
    },
    {
      id: 'symptoms',
      heading: 'Reading the symptoms',
      explanation:
        'Each failure state points at a short list of causes. A Service with no traffic usually has **no endpoints**: readiness is failing, or its selector doesn’t match the pod labels.\n\nAnd know when **not** to use Kubernetes: one service, a small team, a tight budget. Use Cloud Run or ECS.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'k8s-op-kustomize',
      prompt: 'Which tool patches a base set of manifests per environment?',
      options: ['Kustomize', 'Helm', 'Argo CD', 'kubectl debug'],
      answer: 'Kustomize',
      explanation: 'Helm templates charts; it suits third-party software.',
      stepId: 'packaging',
    },
    {
      id: 'k8s-op-gitops-rollback',
      prompt: 'With GitOps, how do you roll back a deploy?',
      options: ['git revert the config commit', 'kubectl delete the pods', 'Rebuild the old image', 'Edit the cluster by hand'],
      answer: 'git revert the config commit',
      explanation: 'The controller applies the reverted state.',
      stepId: 'gitops',
    },
    {
      id: 'k8s-op-drift',
      prompt: 'Someone hand-edits a Deployment in a GitOps cluster. What happens?',
      options: ['The controller corrects the drift back to git', 'The edit stays', 'The cluster stops syncing', 'Git is updated automatically'],
      answer: 'The controller corrects the drift back to git',
      explanation: 'Git is the source of truth.',
      stepId: 'gitops',
    },
    {
      id: 'k8s-op-previous',
      prompt: 'A pod is in CrashLoopBackOff. How do you see why the last container died?',
      options: ['kubectl logs <pod> --previous', 'kubectl logs <pod>', 'kubectl get pods', 'kubectl top pods'],
      answer: 'kubectl logs <pod> --previous',
      explanation: 'Plain logs show the new, possibly empty, container.',
      stepId: 'playbook',
    },
    {
      id: 'k8s-op-imagepull',
      prompt: 'What usually causes ImagePullBackOff?',
      options: ['A wrong image name or tag, or no permission to pull', 'A failing liveness probe', 'Too little memory', 'A missing Service'],
      answer: 'A wrong image name or tag, or no permission to pull',
      explanation: 'kubectl describe pod shows the pull error.',
      stepId: 'symptoms',
    },
    {
      id: 'k8s-op-no-traffic',
      prompt: 'Pods are Running but the Service sends them no traffic. What do you check?',
      options: ['Readiness, and whether the Service selector matches the pod labels', 'The image tag', 'The node’s disk', 'etcd'],
      answer: 'Readiness, and whether the Service selector matches the pod labels',
      explanation: 'Check the Service’s EndpointSlices for backends.',
      stepId: 'symptoms',
    },
    {
      id: 'k8s-op-config-error',
      prompt: 'What does CreateContainerConfigError usually mean?',
      options: ['A referenced ConfigMap or Secret doesn’t exist', 'The image is missing', 'The node is full', 'A probe failed'],
      answer: 'A referenced ConfigMap or Secret doesn’t exist',
      explanation: 'Create it, or fix the reference.',
      stepId: 'symptoms',
    },
  ],
}
