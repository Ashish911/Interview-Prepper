import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Docker/Docker masterclass.md, Part 6, with
 * Questions from its interview bank, Q41–47 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const timeline = timelineVisual({
  'depends-on': {
    title: 'depends_on with health',
    ends: ['compose up', 'api ready'],
    events: [
      { id: 'db-start', at: 0.04, label: 'db started', tone: 'blue' },
      { id: 'healthy', at: 0.52, label: 'db healthy', detail: 'pg_isready ok', tone: 'green' },
      { id: 'api-start', at: 0.7, label: 'api starts', tone: 'violet' },
      { id: 'ready', at: 0.92, label: 'api ready', tone: 'green' },
    ],
    ranges: [{ id: 'wait', from: 0.04, to: 0.52, label: 'api waits', tone: 'orange' }],
    caption: 'Without condition: service_healthy, the API can start before Postgres accepts connections. Retry anyway.',
  },
})

const board = boardVisual({
  patterns: {
    title: 'Compose patterns',
    items: [
      { id: 'names', name: 'Service names are hosts', detail: 'db, cache and api resolve on the network', tone: 'blue' },
      { id: 'override', name: 'compose.override.yaml', detail: 'Merged automatically for local tweaks', tone: 'violet' },
      { id: 'profiles', name: 'profiles: [debug]', detail: 'Optional services off unless asked', tone: 'green' },
      { id: 'env', name: '.env, untracked', detail: 'For ${VARIABLE} substitution', tone: 'orange' },
      { id: 'spring', name: 'spring-boot-docker-compose', detail: 'Starts the stack, wires connections', tone: 'paper' },
    ],
    caption: 'docker compose down -v also deletes volumes: it wipes the database.',
  },
})

const compare = compareVisual({
  'compose-k8s': {
    title: 'Compose or Kubernetes',
    sides: [{ name: 'Compose', holds: 'DC', tone: 'blue' }, { name: 'Kubernetes', holds: 'K8', tone: 'violet' }],
    rows: [
      { id: 'machines', label: 'Machines', values: ['One', 'Many'] },
      { id: 'rolling', label: 'Rolling updates', values: ['No', 'Yes'], win: 1 },
      { id: 'healing', label: 'Self-healing', values: ['On one host', 'Across hosts'], win: 1 },
      { id: 'for', label: 'Ideal for', values: ['Dev, CI, one server', 'Production fleets'] },
    ],
    caption: 'ECS and Cloud Run also provide what Compose lacks: scheduling and healing across machines.',
  },
})

export const dockerCompose: TechnicalTopic = {
  kind: 'technical',
  id: 'docker-compose',
  title: 'Docker Compose for Local Stacks',
  summary: 'A compose.yaml for a full stack, health-gated start-up, watch mode, patterns, and Compose against Kubernetes.',
  steps: [
    {
      id: 'stack',
      heading: 'A whole stack in one file',
      explanation:
        'Compose describes a multi-container app (services, networks, volumes) in one `compose.yaml` and starts it with `docker compose up`. It gives every developer the same local stack, and runs integration tests against real dependencies.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `services:
  db:
    image: postgres:18
    environment: { POSTGRES_DB: shop, POSTGRES_PASSWORD: dev }
    volumes: [pgdata:/var/lib/postgresql]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 10
  cache:
    image: valkey/valkey:8
  api:
    build: ./api
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://db:5432/shop
      SPRING_DATA_REDIS_HOST: cache
    ports: ["8080:8080"]
    depends_on:
      db: { condition: service_healthy }
volumes:
  pgdata:`,
      },
    },
    {
      id: 'depends-on',
      heading: 'depends_on controls start order only',
      explanation:
        'Plain `depends_on` waits for a container to **start**, not to be **ready**. Add `condition: service_healthy` with a healthcheck so the API waits for a database that accepts connections. The app should still retry.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'commands',
      heading: 'Commands and watch mode',
      explanation:
        '`develop.watch` with `action: sync` copies edited files into a running container for hot reload, started with `docker compose watch`.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `docker compose up -d --build      # build and start everything
docker compose watch              # start and sync file changes
docker compose logs -f api
docker compose exec db psql -U postgres shop
docker compose down               # stop, remove containers and network
docker compose down -v            # …and delete volumes`,
      },
    },
    {
      id: 'patterns',
      heading: 'Patterns',
      explanation:
        'Service names are hostnames on the project’s network. Override files and profiles keep local tweaks and optional tools out of the main file. Testcontainers does for tests what `spring-boot-docker-compose` does for running the app.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'compose-k8s',
      heading: 'Compose and Kubernetes',
      explanation:
        'Compose runs containers on **one machine**: ideal for development, CI and small single-server deployments. It has no multi-node scheduling, rolling updates or self-healing across hosts.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'docker-comp-hostname',
      prompt: 'In Compose, how does the api service reach the db service?',
      options: ['At hostname db, on the project’s network', 'At localhost', 'At the host’s IP', 'Through a published port only'],
      answer: 'At hostname db, on the project’s network',
      explanation: 'Service names are hostnames.',
      stepId: 'stack',
    },
    {
      id: 'docker-comp-healthy',
      prompt: 'The API starts before Postgres accepts connections. What fixes the start order?',
      options: ['depends_on with condition: service_healthy and a healthcheck', 'Plain depends_on', 'restart: always', 'A longer sleep in the Dockerfile'],
      answer: 'depends_on with condition: service_healthy and a healthcheck',
      explanation: 'Plain depends_on only waits for the container to start.',
      stepId: 'depends-on',
    },
    {
      id: 'docker-comp-retry',
      prompt: 'With service_healthy in place, should the app still retry its database connection?',
      options: ['Yes: dependencies can blip at any time', 'No', 'Only in production', 'Only for Redis'],
      answer: 'Yes: dependencies can blip at any time',
      explanation: 'Start order is not a guarantee of availability.',
      stepId: 'depends-on',
    },
    {
      id: 'docker-comp-down-v',
      prompt: 'What does docker compose down -v also remove?',
      options: ['Volumes, wiping the database', 'Images', 'The compose file', 'Nothing more'],
      answer: 'Volumes, wiping the database',
      explanation: 'Plain down keeps volumes.',
      stepId: 'commands',
    },
    {
      id: 'docker-comp-override',
      prompt: 'Which file does Compose merge automatically for local tweaks?',
      options: ['compose.override.yaml', 'compose.local.yaml', '.env.local', 'docker-compose.dev.yml'],
      answer: 'compose.override.yaml',
      explanation: 'Profiles keep optional services off unless asked for.',
      stepId: 'patterns',
    },
    {
      id: 'docker-comp-prod',
      prompt: 'What does Compose lack for a production fleet?',
      options: ['Multi-node scheduling, rolling updates and healing across hosts', 'Networking', 'Volumes', 'Environment variables'],
      answer: 'Multi-node scheduling, rolling updates and healing across hosts',
      explanation: 'Kubernetes, ECS and Cloud Run provide those.',
      stepId: 'compose-k8s',
    },
  ],
}
