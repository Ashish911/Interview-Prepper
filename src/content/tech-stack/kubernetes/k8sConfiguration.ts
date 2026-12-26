import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Tech Stack/Kubernetes/Kubernetes masterclass.md,
 * Part 4, with Questions from its interview bank, Q21–25 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const compare = compareVisual({
  'env-or-files': {
    title: 'Env vars or mounted files',
    sides: [{ name: 'envFrom', holds: 'ENV', tone: 'orange' }, { name: 'Volume mount', holds: 'FS', tone: 'green' }],
    rows: [
      { id: 'read', label: 'Read', values: ['Once, at start-up', 'Whenever re-read'] },
      { id: 'change', label: 'ConfigMap changes', values: ['Need a restart', 'Update in place'], win: 1 },
      { id: 'app', label: 'App must', values: ['Nothing', 'Re-read the file'], win: 0 },
    ],
    caption: 'After changing env-based config, kubectl rollout restart deployment/orders-api.',
  },
})

const board = boardVisual({
  secrets: {
    title: 'Making Secrets safe',
    items: [
      { id: 'encryption', name: 'Encryption at rest', detail: 'etcd with a KMS key: default on EKS, GKE', tone: 'blue' },
      { id: 'rbac', name: 'Tight RBAC', detail: 'Few may get Secrets', tone: 'violet' },
      { id: 'eso', name: 'External Secrets, CSI', detail: 'Sync or mount from the cloud store', tone: 'green' },
      { id: 'identity', name: 'Workload identity', detail: 'Cloud IAM roles: no credentials at all', tone: 'orange' },
      { id: 'sealed', name: 'Sealed Secrets, SOPS', detail: 'Encrypted, safe to commit for GitOps', tone: 'paper' },
    ],
    caption: 'By default a Secret is only base64-encoded. Never commit plain Secret manifests to git.',
  },
})

export const k8sConfiguration: TechnicalTopic = {
  kind: 'technical',
  id: 'k8s-configuration',
  title: 'ConfigMaps, Secrets and Namespaces',
  summary: 'ConfigMaps and Secrets, env vars against mounted files, handling secrets properly, and namespaces.',
  steps: [
    {
      id: 'configmaps',
      heading: 'ConfigMaps and Secrets',
      explanation:
        'The same image runs everywhere. **ConfigMaps** hold non-sensitive settings; **Secrets** hold credentials. A Secret’s `stringData` is stored **base64-encoded, not encrypted**.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `apiVersion: v1
kind: ConfigMap
metadata: { name: orders-config }
data:
  SPRING_PROFILES_ACTIVE: prod
---
apiVersion: v1
kind: Secret
metadata: { name: orders-db }
type: Opaque
stringData:
  SPRING_DATASOURCE_PASSWORD: change-me   # base64, not encrypted`,
      },
    },
    {
      id: 'using',
      heading: 'Using them in a pod',
      explanation:
        '`envFrom` turns every key into an environment variable. A `configMap` volume mounts keys as files.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `# in the Deployment's container spec
envFrom:
  - configMapRef: { name: orders-config }
  - secretRef: { name: orders-db }
volumeMounts:
  - { name: config, mountPath: /config }   # files update in place
volumes:
  - name: config
    configMap: { name: orders-config }`,
      },
    },
    {
      id: 'env-or-files',
      heading: 'When config changes',
      explanation:
        'Environment variables are read **once at start-up**, so changing a ConfigMap doesn’t affect running pods until they restart. Mounted files update eventually, but the app must re-read them.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'secrets',
      heading: 'Handling secrets properly',
      explanation:
        'Anyone who can read Secrets, or exec into the pod, can see them. Make them acceptable with etcd encryption, tight RBAC, and an external secret manager or **workload identity**, which removes many credentials altogether.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'namespaces',
      heading: 'Namespaces',
      explanation:
        'Namespaces scope names, RBAC, resource quotas and network policies. Common layouts: one per team, or per app per environment (`shop-dev`, `shop-prod`), with production often in its own cluster.\n\nNamespaces are **not** a hard security boundary between untrusted tenants.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `kubectl create namespace shop
kubectl config set-context --current --namespace=shop
kubectl get all -n shop`,
      },
    },
  ],
  questions: [
    {
      id: 'k8s-cfg-base64',
      prompt: 'Is a Kubernetes Secret encrypted by default?',
      options: ['No: it is only base64-encoded', 'Yes, by the kubelet', 'Only in YAML', 'Yes, with AES'],
      answer: 'No: it is only base64-encoded',
      explanation: 'Base64 is encoding, not encryption.',
      stepId: 'configmaps',
    },
    {
      id: 'k8s-cfg-envfrom',
      prompt: 'You update a ConfigMap used through envFrom. When do running pods see it?',
      options: ['Immediately', 'After they restart', 'Never', 'Within a minute'],
      answer: 'After they restart',
      explanation: 'Environment variables are read once at start-up.',
      stepId: 'env-or-files',
    },
    {
      id: 'k8s-cfg-restart',
      prompt: 'How do you make a Deployment pick up changed env config?',
      options: ['Delete the ConfigMap', 'kubectl apply again', 'Wait', 'kubectl rollout restart deployment/orders-api'],
      answer: 'kubectl rollout restart deployment/orders-api',
      explanation: 'It replaces pods with fresh ones.',
      stepId: 'env-or-files',
    },
    {
      id: 'k8s-cfg-identity',
      prompt: 'How can a pod read its S3 bucket with no stored credentials at all?',
      options: ['A Secret with access keys', 'Host networking', 'A ConfigMap', 'Workload identity: EKS Pod Identity or IRSA'],
      answer: 'Workload identity: EKS Pod Identity or IRSA',
      explanation: 'The pod gets short-lived credentials from a cloud IAM role.',
      stepId: 'secrets',
    },
    {
      id: 'k8s-cfg-gitops',
      prompt: 'How can secrets live in git for GitOps safely?',
      options: ['Sealed Secrets or SOPS: encrypted before commit', 'Base64 them first', 'Private repos make it safe', 'Plain Secret manifests'],
      answer: 'Sealed Secrets or SOPS: encrypted before commit',
      explanation: 'Never commit plain Secret manifests.',
      stepId: 'secrets',
    },
    {
      id: 'k8s-cfg-namespace-boundary',
      prompt: 'Are namespaces a hard security boundary between untrusted tenants?',
      options: ['Only with quotas', 'Only on GKE', 'No', 'Yes'],
      answer: 'No',
      explanation: 'They scope names, RBAC, quotas and policies, but don’t isolate by themselves.',
      stepId: 'namespaces',
    },
  ],
}
