import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Docker/Docker masterclass.md, Part 7, with
 * Questions from its interview bank, Q48–54 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  checklist: {
    title: 'Image hygiene',
    items: [
      { id: 'nonroot', name: 'Run as non-root', detail: 'USER app; runAsNonRoot in Kubernetes', tone: 'blue' },
      { id: 'minimal', name: 'Minimal base', detail: 'Fewer packages, fewer CVEs', tone: 'green' },
      { id: 'pin', name: 'Pin and rebuild', detail: 'Tags or digests; Renovate; scheduled builds', tone: 'violet' },
      { id: 'scan', name: 'Scan in CI', detail: 'Docker Scout, Trivy, Grype, registry scans', tone: 'orange' },
      { id: 'sign', name: 'Sign and attest', detail: 'Cosign, SBOMs, provenance', tone: 'paper' },
    ],
    caption: 'Containers share the host kernel, so security is about shrinking what an attacker gets.',
  },
  runtime: {
    title: 'Runtime restrictions',
    items: [
      { id: 'readonly', name: '--read-only', detail: 'Plus --tmpfs /tmp: malware can’t write', tone: 'blue' },
      { id: 'caps', name: '--cap-drop ALL', detail: 'Remove kernel privileges you don’t need', tone: 'green' },
      { id: 'privileged', name: '--privileged', detail: 'Never', mark: 'NEVER', markTone: 'rose', tone: 'rose' },
      { id: 'socket', name: 'Mounting docker.sock', detail: 'Inside a container = root on the host', mark: 'NEVER', markTone: 'rose', tone: 'orange' },
    ],
    caption: 'The daemon traditionally runs as root: rootless mode, Podman, BuildKit rootless or Kaniko reduce the risk in CI.',
  },
})

const stack = stackVisual({
  secrets: {
    title: 'Layers keep secrets',
    layers: [
      { id: 'base', name: 'Base image', tone: 'paper' },
      { id: 'write', name: 'RUN: write .npmrc', note: 'The token is in this layer, forever', tone: 'rose', focus: true },
      { id: 'delete', name: 'RUN: rm .npmrc', note: 'Hides it from the top; doesn’t remove it', tone: 'orange' },
      { id: 'app', name: 'Application', tone: 'blue' },
    ],
    caption: 'Each layer is stored separately. Anyone with the image can extract the earlier one, or read docker history.',
  },
})

export const dockerSecurity: TechnicalTopic = {
  kind: 'technical',
  id: 'docker-security',
  title: 'Security and Image Hygiene',
  summary: 'Non-root, minimal and pinned images, scanning and signing, runtime restrictions, and keeping secrets out of layers.',
  steps: [
    {
      id: 'checklist',
      heading: 'The checklist',
      explanation:
        'Fewer packages, no root, no extra privileges, no secrets baked into layers, and images you scan and rebuild regularly. Root in a container is root on any host files it can reach.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'runtime',
      heading: 'Restricting the container',
      explanation:
        'A read-only root filesystem stops malware writing to disk. Dropping capabilities removes kernel privileges the app doesn’t need. `--privileged` and a mounted Docker socket hand an attacker the host.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'secrets',
      heading: 'Secrets stay in layers',
      explanation:
        'Removing a secret in a later `RUN` step **doesn’t** remove it: the earlier layer still holds it. Build arguments used in `RUN` are recorded in the image metadata too.\n\nIf it happened: **rotate the secret** and rebuild with a secret mount.',
      callout: { kind: 'watch-out', text: 'Any secret that ever touched a layer must be treated as leaked.' },
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'secret-mount',
      heading: 'Doing it right',
      explanation: 'A BuildKit secret mount exposes the file for one step only and never writes it to a layer.',
      illustration: {
        kind: 'code',
        language: 'dockerfile',
        source: `# BAD: the token is recorded, and docker history can show it
ARG NPM_TOKEN
RUN echo "//registry.npmjs.org/:_authToken=\${NPM_TOKEN}" > .npmrc && npm ci && rm .npmrc

# GOOD: mounted for this step only, never in a layer
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci

# build with: docker build --secret id=npmrc,src=$HOME/.npmrc .`,
      },
    },
  ],
  questions: [
    {
      id: 'docker-sec-root',
      prompt: 'Why run containers as a non-root user?',
      options: ['Root is slower', 'Root in a container is root on any host files it can reach', 'Docker forbids root', 'For smaller images'],
      answer: 'Root in a container is root on any host files it can reach',
      explanation: 'Add USER app to the Dockerfile.',
      stepId: 'checklist',
    },
    {
      id: 'docker-sec-rebuild',
      prompt: 'Your code hasn’t changed in months. Why rebuild the image anyway?',
      options: ['Docker requires it', 'Registries delete old images', 'Images expire', 'Base images get security patches'],
      answer: 'Base images get security patches',
      explanation: 'Schedule CI rebuilds, not just on code changes.',
      stepId: 'checklist',
    },
    {
      id: 'docker-sec-socket',
      prompt: 'What does mounting /var/run/docker.sock into a container give it?',
      options: ['Faster builds only', 'Effectively root on the host', 'Read-only access to logs', 'Nothing dangerous'],
      answer: 'Effectively root on the host',
      explanation: 'Use rootless build tools in CI instead.',
      stepId: 'runtime',
    },
    {
      id: 'docker-sec-readonly',
      prompt: 'What does --read-only plus --tmpfs /tmp achieve?',
      options: ['Faster disk', 'Smaller images', 'Encrypted storage', 'Malware can’t write to the root filesystem; the app still has scratch space'],
      answer: 'Malware can’t write to the root filesystem; the app still has scratch space',
      explanation: 'Pair it with --cap-drop ALL.',
      stepId: 'runtime',
    },
    {
      id: 'docker-sec-rm-secret',
      prompt: 'You wrote a token in one RUN and deleted it in the next. Is it gone?',
      options: ['Only in private registries', 'No: the earlier layer still holds it; rotate it', 'Only if you squash', 'Yes'],
      answer: 'No: the earlier layer still holds it; rotate it',
      explanation: 'Each layer is stored separately.',
      stepId: 'secrets',
    },
    {
      id: 'docker-sec-mount',
      prompt: 'How do you use an npm token during a build without it reaching any layer?',
      options: ['COPY .npmrc then rm it', 'ARG NPM_TOKEN', 'RUN --mount=type=secret', 'ENV NPM_TOKEN'],
      answer: 'RUN --mount=type=secret',
      explanation: 'ARG and ENV persist in the image.',
      stepId: 'secret-mount',
    },
  ],
}
