import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 10 (containers, and Kubernetes) and its practice
 * questions Q48 and Q49 (ADR-0001). Nothing here may contradict it; new facts
 * go back into the masterclass.
 */

const board = boardVisual({
  'container-rules': {
    title: 'Container rules',
    items: [
      { id: 'root', name: 'Not as root', detail: 'a break-in gets less', tone: 'blue', holds: 'U' },
      { id: 'small', name: 'A small final image', detail: 'no compiler, few tools to use', tone: 'violet', holds: 'S' },
      { id: 'ignore', name: 'A .dockerignore', detail: 'so .env and .git never get copied in', tone: 'orange', holds: '.' },
      { id: 'secrets', name: 'BuildKit secrets', detail: 'for private registries, never ARG', tone: 'green', holds: 'K' },
      { id: 'socket', name: 'Never mount the socket', detail: 'the Docker socket controls the whole host', tone: 'rose', holds: '✗' },
    ],
    caption: 'And scan and rebuild often: an image goes stale even if your code doesn’t change.',
  },
  'kubernetes-defaults': {
    title: 'Kubernetes defaults to change',
    items: [
      { id: 'secrets', name: 'Secrets are Base64', detail: 'turn on encryption at rest, restrict reads, or use a manager', tone: 'rose', holds: '64' },
      { id: 'network', name: 'Every pod talks to every pod', detail: 'network policies: deny first, then allow', tone: 'orange', holds: '↔' },
      { id: 'pss', name: 'Pod Security Standards', detail: 'enforce “restricted” on each namespace', tone: 'blue', holds: 'R' },
      { id: 'rbac', name: 'Narrow roles', detail: 'almost nothing needs cluster-admin', tone: 'violet', holds: 'A' },
    ],
    caption: 'Out of the box, a cluster trusts too much.',
  },
})

export const secHardeningContainers: TechnicalTopic = {
  kind: 'technical',
  id: 'hardening-containers',
  title: 'Hardening Containers',
  summary: 'A small non-root image, a locked-down pod, and Kubernetes’ trusting defaults.',
  steps: [
    {
      id: 'a-safer-dockerfile',
      heading: 'A safer Dockerfile',
      explanation:
        'A multi-stage build keeps the compiler out of the final image, and the app runs as an unprivileged user.',
      illustration: {
        kind: 'code',
        language: 'dockerfile',
        source: `FROM eclipse-temurin:25-jdk AS build
WORKDIR /src
COPY . .
RUN ./mvnw -q package -DskipTests

FROM eclipse-temurin:25-jre
RUN useradd --system --uid 10001 app
WORKDIR /app
COPY --from=build /src/target/orders.jar app.jar
USER 10001
ENTRYPOINT ["java", "-jar", "app.jar"]`,
      },
    },
    {
      id: 'container-rules',
      heading: 'Container rules',
      explanation:
        'Don’t run as root, and keep the final image small. Add a `.dockerignore`, and use BuildKit secrets, never `ARG`, for private registries.\n\n**Never mount the Docker socket** into a container: it gives control of the whole host.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'a-locked-down-pod',
      heading: 'A locked-down pod',
      explanation:
        'No service account token unless it’s needed, an image by digest, no root, no privilege escalation, a read-only file system, every capability dropped, the default seccomp profile, and a memory limit.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `spec:
  automountServiceAccountToken: false
  containers:
    - name: orders
      image: registry.example/orders@sha256:...
      securityContext:
        runAsNonRoot: true
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities:
          drop: ["ALL"]
        seccompProfile:
          type: RuntimeDefault
      resources:
        limits: { memory: "512Mi" }`,
      },
    },
    {
      id: 'kubernetes-defaults',
      heading: 'Kubernetes defaults',
      explanation:
        '**Secrets are only Base64-encoded by default**, and by default every pod can talk to every other pod. Turn on encryption at rest, add network policies that deny first, enforce the “restricted” Pod Security Standard, and give people and pods narrow roles.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-hardening-containers-q1',
      prompt: 'How do you harden a container?',
      options: [
        'Run as root for simplicity',
        'A small image from a multi-stage build, a non-root user, a read-only file system, dropped capabilities, no secrets in layers, and regular scans and rebuilds',
        'Install debugging tools in production',
        'Mount the Docker socket',
      ],
      answer: 'A small image from a multi-stage build, a non-root user, a read-only file system, dropped capabilities, no secrets in layers, and regular scans and rebuilds',
      explanation: 'Each one leaves an attacker with less.',
      stepId: 'container-rules',
    },
    {
      id: 'sec-hardening-containers-q2',
      prompt: 'Are Kubernetes Secrets encrypted?',
      options: [
        'Yes, always',
        'By default they’re only Base64-encoded',
        'Only in managed clusters',
        'Yes, with AES',
      ],
      answer: 'By default they’re only Base64-encoded',
      explanation: 'Turn on encryption at rest, restrict who can read them, or use an external secrets manager.',
      stepId: 'kubernetes-defaults',
    },
    {
      id: 'sec-hardening-containers-q3',
      prompt: 'Why never mount the Docker socket into a container?',
      options: [
        'It’s slow',
        'It gives control of the whole host',
        'It breaks networking',
        'It fills the disk',
      ],
      answer: 'It gives control of the whole host',
      explanation: 'Never mount it into a container.',
      stepId: 'container-rules',
    },
    {
      id: 'sec-hardening-containers-q4',
      prompt: 'By default, which pods can a pod in your cluster talk to?',
      options: ['None', 'Only its namespace', 'Every other pod', 'Only the API server'],
      answer: 'Every other pod',
      explanation: 'Add network policies that deny first, then allow.',
      stepId: 'kubernetes-defaults',
    },
    {
      id: 'sec-hardening-containers-q5',
      prompt: 'Your code hasn’t changed in months. Why rebuild the image?',
      options: [
        'It doesn’t need rebuilding',
        'An image goes stale even if your code doesn’t change',
        'To change its tag',
        'Kubernetes requires monthly images',
      ],
      answer: 'An image goes stale even if your code doesn’t change',
      explanation: 'Scan and rebuild often.',
      stepId: 'container-rules',
    },
  ],
}
