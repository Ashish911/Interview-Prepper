import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Tech Stack/Kubernetes/Kubernetes masterclass.md,
 * Part 7, with Questions from its interview bank, Q41–46 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  workloads: {
    title: 'Workload types',
    items: [
      { id: 'deployment', name: 'Deployment', detail: 'Interchangeable pods: APIs, front ends', tone: 'blue' },
      { id: 'statefulset', name: 'StatefulSet', detail: 'Stable names, own volume each: databases', tone: 'violet' },
      { id: 'daemonset', name: 'DaemonSet', detail: 'One per node: log shippers, agents', tone: 'green' },
      { id: 'job', name: 'Job', detail: 'Run until success: migrations, batch', tone: 'orange' },
      { id: 'cronjob', name: 'CronJob', detail: 'A Job on a schedule: nightly reports', tone: 'paper' },
    ],
    caption: 'Deployments suit stateless services; each other need has its own controller.',
  },
})

const compare = compareVisual({
  'deployment-statefulset': {
    title: 'Deployment or StatefulSet',
    sides: [{ name: 'Deployment', holds: 'D', tone: 'blue' }, { name: 'StatefulSet', holds: 'S', tone: 'violet' }],
    rows: [
      { id: 'names', label: 'Pod names', values: ['Random', 'db-0, db-1: stable'] },
      { id: 'order', label: 'Start and stop', values: ['Any order', 'In order'] },
      { id: 'storage', label: 'Volumes', values: ['Shared or none', 'One PVC each, kept'] },
      { id: 'for', label: 'Use for', values: ['Stateless services', 'Databases, Kafka'] },
    ],
    caption: 'StatefulSets use volumeClaimTemplates, so each replica keeps its own PVC across restarts.',
  },
})

const flow = cacheFlowVisual({
  storage: {
    title: 'Dynamic provisioning',
    nodes: [
      { id: 'pvc', name: 'PVC', sub: '20 GiB RWO', tone: 'blue' },
      { id: 'class', name: 'StorageClass', sub: 'EBS gp3', tone: 'violet' },
      { id: 'pv', name: 'PV', sub: 'a real disk', tone: 'green' },
    ],
    arrows: [
      { from: 'pvc', to: 'class', label: 'asks for storage' },
      { from: 'class', to: 'pv', label: 'creates one' },
      { from: 'pv', to: 'pvc', label: 'bound', later: true, tone: 'green' },
    ],
    caption: 'Block volumes are zonal: a pod bound to an EBS volume can only be rescheduled in that zone.',
  },
})

export const k8sStatefulWorkloads: TechnicalTopic = {
  kind: 'technical',
  id: 'k8s-stateful-workloads',
  title: 'State, Storage and Other Workloads',
  summary: 'StatefulSets, DaemonSets, Jobs and CronJobs, persistent volumes and storage classes, and databases in Kubernetes.',
  steps: [
    {
      id: 'workloads',
      heading: 'Workload types',
      explanation:
        'For pods that need a stable identity and their own disk, a run-to-completion task, a schedule, or one pod per node, Kubernetes has a dedicated controller.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'deployment-statefulset',
      heading: 'Deployment or StatefulSet',
      explanation:
        'Deployment pods are interchangeable and share nothing. StatefulSet pods have **stable network identities**, start and stop **in order**, and each keeps **its own persistent volume** when rescheduled.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'cronjob',
      heading: 'A CronJob',
      explanation:
        'Give it a time zone, and `concurrencyPolicy: Forbid` so a slow run isn’t joined by the next. `backoffLimit` caps retries.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `apiVersion: batch/v1
kind: CronJob
metadata: { name: nightly-report }
spec:
  schedule: "0 2 * * *"
  timeZone: Australia/Melbourne
  concurrencyPolicy: Forbid       # not if yesterday's run is still going
  jobTemplate:
    spec:
      backoffLimit: 3
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: report
              image: …/reports:2.1.0
              args: ["--date=yesterday"]`,
      },
    },
    {
      id: 'storage',
      heading: 'Persistent storage',
      explanation:
        'A **PersistentVolumeClaim** asks for storage; a **StorageClass** says how to create it; dynamic provisioning creates a **PersistentVolume** to satisfy the claim. `ReadWriteOnce` is one node (block disks); `ReadWriteMany` is many nodes (EFS, Filestore, NFS).',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'databases',
      heading: 'Databases in Kubernetes?',
      explanation:
        'You can, with mature operators such as CloudNativePG or Strimzi. For most application teams, a managed service (RDS, Aurora, Cloud SQL, MSK) is cheaper in engineering time: backups, failover, patching and durability become someone else’s job.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `# With an operator, a whole Postgres cluster is one resource
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata: { name: shop-db }
spec:
  instances: 3
  storage: { size: 20Gi }`,
      },
    },
  ],
  questions: [
    {
      id: 'k8s-sts-daemonset',
      prompt: 'A log shipper must run on every node. Which controller?',
      options: ['DaemonSet', 'Deployment', 'StatefulSet', 'Job'],
      answer: 'DaemonSet',
      explanation: 'One pod per node, or per matching node.',
      stepId: 'workloads',
    },
    {
      id: 'k8s-sts-job',
      prompt: 'Which controller runs a database migration once, with retries?',
      options: ['Job', 'Deployment', 'DaemonSet', 'StatefulSet'],
      answer: 'Job',
      explanation: 'A CronJob runs a Job on a schedule.',
      stepId: 'workloads',
    },
    {
      id: 'k8s-sts-identity',
      prompt: 'What does a StatefulSet give its pods that a Deployment doesn’t?',
      options: ['Stable names and their own persistent volumes', 'More replicas', 'Faster start-up', 'Automatic backups'],
      answer: 'Stable names and their own persistent volumes',
      explanation: 'They also start and stop in order.',
      stepId: 'deployment-statefulset',
    },
    {
      id: 'k8s-sts-forbid',
      prompt: 'What does concurrencyPolicy: Forbid do on a CronJob?',
      options: ['Skips a run if the previous one is still going', 'Forbids retries', 'Runs only once', 'Blocks manual runs'],
      answer: 'Skips a run if the previous one is still going',
      explanation: 'Useful for long nightly jobs.',
      stepId: 'cronjob',
    },
    {
      id: 'k8s-sts-rwx',
      prompt: 'Pods on several nodes must write the same volume. Which access mode and storage?',
      options: ['ReadWriteMany, on EFS, Filestore or NFS', 'ReadWriteOnce on EBS', 'An emptyDir', 'A ConfigMap'],
      answer: 'ReadWriteMany, on EFS, Filestore or NFS',
      explanation: 'Block disks are ReadWriteOnce: one node at a time.',
      stepId: 'storage',
    },
    {
      id: 'k8s-sts-zonal',
      prompt: 'A pod uses an EBS volume in zone A. Where can it be rescheduled?',
      options: ['Only in zone A', 'Any zone', 'Any node in the region', 'Nowhere'],
      answer: 'Only in zone A',
      explanation: 'Block volumes are zonal.',
      stepId: 'storage',
    },
    {
      id: 'k8s-sts-managed',
      prompt: 'Why do most application teams use a managed database instead of one in Kubernetes?',
      options: ['Backups, failover, patching and durability become someone else’s job', 'Kubernetes can’t run databases', 'It is always cheaper in dollars', 'StatefulSets are deprecated'],
      answer: 'Backups, failover, patching and durability become someone else’s job',
      explanation: 'Mature operators make in-cluster databases possible, but costly in time.',
      stepId: 'databases',
    },
  ],
}
