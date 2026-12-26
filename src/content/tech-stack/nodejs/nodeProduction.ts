import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Node js/Node.js masterclass.md, Part 9,
 * with Questions from its interview bank, Q109–118 (ADR-0001). Nothing here
 * may contradict them; new facts go back into them.
 */

const stack = stackVisual({
  shape: {
    title: 'One small image',
    layers: [
      { id: 'deps', name: 'deps', note: 'npm ci --omit=dev: production modules', tone: 'blue' },
      { id: 'build', name: 'build', note: 'npm ci, then npm run build → dist/', tone: 'violet', dim: true },
      { id: 'runtime', name: 'runtime', note: 'node_modules + dist, USER node', tone: 'green', focus: true },
    ],
    caption: 'Only the last stage ships: production dependencies and compiled output, with no build tools.',
  },
})

const board = boardVisual({
  checklist: {
    title: 'Production checklist',
    items: [
      { id: 'runtime', name: 'Pinned LTS', detail: 'node:26-alpine or a digest; NODE_ENV=production', tone: 'blue' },
      { id: 'health', name: '/healthz and /readyz', detail: 'Liveness: up. Readiness: DB reachable', tone: 'green' },
      { id: 'shutdown', name: 'SIGTERM handled', detail: 'Readiness fails first, connections drain', tone: 'orange' },
      { id: 'memory', name: '--max-old-space-size', detail: 'Below the container limit', tone: 'violet' },
      { id: 'proxy', name: "trust proxy", detail: 'TLS at the load balancer; real client IPs', tone: 'paper' },
    ],
    caption: 'Plus validated config, JSON logs and traces, a non-root user, and automated dependency updates.',
  },
  'where-to-run': {
    title: 'Where to run it',
    items: [
      { id: 'lambda', name: 'Lambda, Cloud Run fns', detail: 'Spiky, low-traffic APIs; watch cold starts', holds: 'FN', tone: 'orange' },
      { id: 'cloudrun', name: 'Cloud Run, ECS Fargate', detail: 'Containers without servers; min instances', holds: 'CT', tone: 'blue' },
      { id: 'k8s', name: 'EKS, GKE', detail: 'Many services and a platform team', holds: 'K8', tone: 'violet' },
      { id: 'vm', name: 'One VM + PM2', detail: 'Side projects; no self-healing', holds: 'VM', tone: 'paper' },
    ],
    caption: 'The AWS and GCP Modules compare the cheapest ways to run exactly this container.',
  },
  alerts: {
    title: 'Alert on symptoms',
    items: [
      { id: 'errors', name: 'Error rate', tone: 'rose' },
      { id: 'latency', name: 'p95 / p99 latency', tone: 'orange' },
      { id: 'loop', name: 'Event loop delay', tone: 'violet' },
      { id: 'heap', name: 'Heap and restarts', tone: 'blue' },
      { id: 'pool', name: 'DB pool saturation', tone: 'green' },
    ],
    caption: 'Symptoms users feel first. Deploy with rolling or blue-green releases gated on readiness.',
  },
})

export const nodeProduction: TechnicalTopic = {
  kind: 'technical',
  id: 'node-production',
  title: 'Running Node in Production',
  summary: 'A production Dockerfile, the checklist, where to run it, Lambda and databases, alerts and upgrades.',
  steps: [
    {
      id: 'shape',
      heading: 'The shape of a production service',
      explanation:
        'A small container image running **one** `node` process, configured by environment variables, exposing health checks, logging JSON to stdout, and shutting down cleanly on `SIGTERM`.\n\nThe Docker, Kubernetes, AWS and GCP Modules build on exactly this shape.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'dockerfile',
      heading: 'A production Dockerfile',
      explanation:
        'Install production dependencies **from the lockfile** in one stage, build in another, and copy only what’s needed into the last. Run as the non-root `node` user, and use the **exec form** of `CMD` so node receives `SIGTERM`.',
      illustration: {
        kind: 'code',
        language: 'dockerfile',
        source: `FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:26-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]`,
      },
    },
    {
      id: 'checklist',
      heading: 'Production checklist',
      explanation:
        '**Liveness** (`/healthz`) says the process is up; **readiness** (`/readyz`) says it can serve: the database is reachable and it isn’t shutting down.\n\nBehind a load balancer, terminate TLS there and set `app.set(\'trust proxy\', 1)` so client IPs are correct.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'where-to-run',
      heading: 'Where to run it',
      explanation:
        'Functions suit spiky, low-traffic APIs and event handlers, at the cost of cold starts. Cloud Run and ECS on Fargate run containers without servers. Kubernetes suits many services and a platform team. A single VM with PM2 suits side projects.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'lambda-db',
      heading: 'Lambda and databases',
      explanation:
        'Create clients **outside the handler** so warm invocations reuse them, keep pools tiny, and put **RDS Proxy** (or a serverless driver) in front of Postgres, because each concurrent instance opens its own connections.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `// Created once per instance, reused while it stays warm
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });

export const handler = async (event) => {
  const { rows } = await pool.query('SELECT * FROM orders WHERE id = $1', [event.id]);
  return rows[0];
};`,
      },
    },
    {
      id: 'alerts',
      heading: 'Deploys, alerts and upgrades',
      explanation:
        'Deploy with zero downtime: rolling or blue-green, gated on readiness, with graceful shutdown and backwards-compatible migrations. Alert on symptoms users feel first.\n\nFor a **major upgrade**, read the release notes for removed APIs, run the suite on the new version in CI, update native modules, and canary the deploy.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'node-prod-exec-form',
      prompt: 'Why use CMD ["node", "dist/server.js"] rather than the shell form?',
      options: ['The shell form can’t run node', 'In exec form, node is the process that receives SIGTERM', 'It starts faster', 'It enables cluster mode'],
      answer: 'In exec form, node is the process that receives SIGTERM',
      explanation: 'Otherwise a shell sits in between and graceful shutdown may never run.',
      stepId: 'dockerfile',
    },
    {
      id: 'node-prod-omit-dev',
      prompt: 'What does npm ci --omit=dev install?',
      options: ['Only devDependencies', 'The latest versions', 'Only production dependencies, exactly as the lockfile says', 'Everything, then deletes devDependencies'],
      answer: 'Only production dependencies, exactly as the lockfile says',
      explanation: 'The final image carries no build or test tools.',
      stepId: 'dockerfile',
    },
    {
      id: 'node-prod-readiness',
      prompt: 'What should a readiness check report that liveness doesn’t?',
      options: ['Whether the service can serve: dependencies reachable, not shutting down', 'The Node version', 'Whether the process exists', 'CPU usage'],
      answer: 'Whether the service can serve: dependencies reachable, not shutting down',
      explanation: 'Liveness only says the process is up.',
      stepId: 'checklist',
    },
    {
      id: 'node-prod-trust-proxy',
      prompt: 'Behind a load balancer, every request shows the balancer’s IP. What fixes it in Express?',
      options: ['Add helmet', 'Use HTTPS in Node', "app.set('trust proxy', 1)", 'Disable keep-alive'],
      answer: "app.set('trust proxy', 1)",
      explanation: 'Express then reads the client IP from the forwarded headers.',
      stepId: 'checklist',
    },
    {
      id: 'node-prod-fargate',
      prompt: 'Which option runs a containerised API without managing servers?',
      options: ['A single VM with PM2', 'Cloud Run or ECS on Fargate', 'cluster mode', 'Bare-metal Kubernetes'],
      answer: 'Cloud Run or ECS on Fargate',
      explanation: 'Watch concurrency settings and set minimum instances to avoid cold starts.',
      stepId: 'where-to-run',
    },
    {
      id: 'node-prod-lambda-client',
      prompt: 'Where should a Lambda function create its database client?',
      options: ['In a separate Lambda', 'Outside the handler, so warm invocations reuse it', 'Nowhere: Lambda can’t use databases', 'Inside the handler, on every call'],
      answer: 'Outside the handler, so warm invocations reuse it',
      explanation: 'Keep pools tiny and put RDS Proxy in front of Postgres.',
      stepId: 'lambda-db',
    },
    {
      id: 'node-prod-alerts',
      prompt: 'Which is a good alert for a Node API?',
      options: ['Number of npm packages', 'p99 latency', 'Lines of code', 'Uptime of the build server'],
      answer: 'p99 latency',
      explanation: 'Alert on symptoms users feel: errors, latency, loop delay, heap, restarts, pool saturation.',
      stepId: 'alerts',
    },
  ],
}
