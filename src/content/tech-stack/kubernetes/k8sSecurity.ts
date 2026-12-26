import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/Kubernetes/Kubernetes masterclass.md,
 * Part 8, with Questions from its interview bank, Q47–53 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  layers: {
    title: 'Four controls',
    items: [
      { id: 'rbac', name: 'RBAC', detail: 'Who can call the API, and do what', tone: 'blue' },
      { id: 'identity', name: 'Workload identity', detail: 'What each pod’s cloud identity may do', tone: 'violet' },
      { id: 'pod', name: 'Pod security', detail: 'What pods may do on the node', tone: 'green' },
      { id: 'network', name: 'Network policies', detail: 'Which pods may talk to which', tone: 'orange' },
    ],
    caption: 'A default cluster is permissive: any pod can talk to any other, and containers may run as root.',
  },
  checklist: {
    title: 'The rest of the checklist',
    items: [
      { id: 'endpoint', name: 'Private API endpoint', detail: 'Short-lived kubeconfig via cloud IAM', tone: 'blue' },
      { id: 'admission', name: 'Trusted registries', detail: 'Scanning and admission control', tone: 'green' },
      { id: 'upgrade', name: 'Upgrade regularly', detail: 'Minor versions leave support in ~14 months', tone: 'orange' },
      { id: 'audit', name: 'Audit logs on', detail: 'Alert on exec into prod and RBAC changes', tone: 'violet' },
    ],
    caption: 'Kyverno or OPA Gatekeeper add custom rules: only our registry, limits on every Deployment.',
  },
})

const flow = cacheFlowVisual({
  'network-policy': {
    title: 'Default deny, then allow',
    nodes: [
      { id: 'orders', name: 'orders-api', tone: 'blue' },
      { id: 'payments', name: 'payments', sub: 'selected', tone: 'violet' },
      { id: 'other', name: 'other pod', tone: 'paper' },
    ],
    arrows: [
      { from: 'orders', to: 'payments', label: 'allowed: port 8080', tone: 'green' },
      { from: 'other', to: 'payments', label: 'denied', tone: 'rose' },
    ],
    caption: 'Once any policy selects a pod, everything not explicitly allowed is denied, if the CNI enforces it.',
  },
})

export const k8sSecurity: TechnicalTopic = {
  kind: 'technical',
  id: 'k8s-security',
  title: 'Security: RBAC, Identities and Policies',
  summary: 'RBAC roles and bindings, workload identity, pod security standards, network policies and the cluster checklist.',
  steps: [
    {
      id: 'layers',
      heading: 'Four things to control',
      explanation:
        'Securing a cluster means controlling who can call the API, what each pod’s identity can do, what pods may do on their node, and which pods may talk to which.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'rbac',
      heading: 'RBAC',
      explanation:
        '`Role` and `RoleBinding` are namespaced; `ClusterRole` and `ClusterRoleBinding` are cluster-wide. Grant least privilege, avoid `cluster-admin`, and check with `kubectl auth can-i delete pods -n shop --as alice`.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: { name: read-pods, namespace: shop }
rules:
  - apiGroups: [""]
    resources: ["pods", "pods/log"]
    verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata: { name: devs-read-pods, namespace: shop }
subjects: [{ kind: Group, name: shop-developers, apiGroup: rbac.authorization.k8s.io }]
roleRef: { kind: Role, name: read-pods, apiGroup: rbac.authorization.k8s.io }`,
      },
    },
    {
      id: 'pod-security',
      heading: 'Workload identity and pod security',
      explanation:
        'Every pod runs as a ServiceAccount. Map it to a cloud identity (**EKS Pod Identity** or IRSA, **Workload Identity Federation** for GKE) for short-lived credentials instead of stored keys.\n\n**Pod Security Admission** enforces `baseline` or `restricted` per namespace with a label.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `securityContext:            # container level
  runAsNonRoot: true
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities: { drop: ["ALL"] }
  seccompProfile: { type: RuntimeDefault }

# namespace label: pod-security.kubernetes.io/enforce: restricted`,
      },
    },
    {
      id: 'network-policy',
      heading: 'Network policies',
      explanation:
        'Pods in **different namespaces can talk by default**: namespaces don’t isolate traffic. A common pattern is default-deny per namespace, then allow specific flows. Policies work only if the CNI enforces them: Cilium, Calico, the VPC CNI with policies on, GKE Dataplane V2.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'checklist',
      heading: 'The rest of the checklist',
      explanation: 'Lock down the API endpoint, admit only trusted images, stay on supported versions, and audit.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'k8s-sec-role-scope',
      prompt: 'What is the difference between a Role and a ClusterRole?',
      options: ['They are the same', 'A Role is for users, a ClusterRole for pods', 'A ClusterRole is for nodes only', 'A Role is namespaced; a ClusterRole is cluster-wide'],
      answer: 'A Role is namespaced; a ClusterRole is cluster-wide',
      explanation: 'Bindings follow the same split.',
      stepId: 'rbac',
    },
    {
      id: 'k8s-sec-can-i',
      prompt: 'How do you check whether alice can delete pods in shop?',
      options: ['kubectl describe alice', 'Try it', 'kubectl get roles', 'kubectl auth can-i delete pods -n shop --as alice'],
      answer: 'kubectl auth can-i delete pods -n shop --as alice',
      explanation: 'It evaluates RBAC for you.',
      stepId: 'rbac',
    },
    {
      id: 'k8s-sec-identity',
      prompt: 'How should a pod get AWS credentials?',
      options: ['The node’s role for everything', 'Access keys in a Secret', 'EKS Pod Identity or IRSA: short-lived credentials for its ServiceAccount', 'Environment variables in the image'],
      answer: 'EKS Pod Identity or IRSA: short-lived credentials for its ServiceAccount',
      explanation: 'An orders pod can then read its bucket and nothing else.',
      stepId: 'pod-security',
    },
    {
      id: 'k8s-sec-restricted',
      prompt: 'How do you enforce the restricted pod security standard on a namespace?',
      options: ['Install a NetworkPolicy', 'Label it pod-security.kubernetes.io/enforce: restricted', 'Use a ClusterRole', 'Set runAsRoot: false on the namespace'],
      answer: 'Label it pod-security.kubernetes.io/enforce: restricted',
      explanation: 'Pod Security Admission does the enforcing.',
      stepId: 'pod-security',
    },
    {
      id: 'k8s-sec-namespaces-talk',
      prompt: 'Can pods in different namespaces talk to each other by default?',
      options: ['No', 'Only through Ingress', 'Only with RBAC', 'Yes: namespaces don’t isolate network traffic'],
      answer: 'Yes: namespaces don’t isolate network traffic',
      explanation: 'You need NetworkPolicies and a CNI that enforces them.',
      stepId: 'network-policy',
    },
    {
      id: 'k8s-sec-policy-cni',
      prompt: 'You apply a NetworkPolicy, but traffic isn’t blocked. Why?',
      options: ['Policies need a restart', 'Pods ignore policies', 'The CNI doesn’t enforce network policies', 'RBAC overrides it'],
      answer: 'The CNI doesn’t enforce network policies',
      explanation: 'Cilium, Calico or GKE Dataplane V2 do.',
      stepId: 'network-policy',
    },
    {
      id: 'k8s-sec-upgrade',
      prompt: 'Roughly how long does a Kubernetes minor version stay supported?',
      options: ['About 14 months', 'One month', 'Forever', 'Five years'],
      answer: 'About 14 months',
      explanation: 'Upgrade regularly.',
      stepId: 'checklist',
    },
  ],
}
