import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/Docker/Docker masterclass.md, Part 5, with
 * Questions from its interview bank, Q34–40 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  drivers: {
    title: 'Network drivers',
    items: [
      { id: 'bridge', name: 'User-defined bridge', detail: 'Private network, DNS by name', mark: 'DEFAULT', markTone: 'green', tone: 'green' },
      { id: 'default', name: 'Default bridge', detail: 'No name-based DNS: legacy', mark: 'AVOID', markTone: 'rose', tone: 'paper', dim: true },
      { id: 'host', name: 'host', detail: 'Shares the host’s stack: Linux, max speed', tone: 'blue' },
      { id: 'none', name: 'none', detail: 'No networking at all', tone: 'violet' },
      { id: 'overlay', name: 'overlay', detail: 'Spans hosts: Swarm; k8s uses CNI', tone: 'orange' },
    ],
    caption: 'Compose creates one user-defined bridge per project.',
  },
})

const flow = cacheFlowVisual({
  localhost: {
    title: 'localhost means me',
    nodes: [
      { id: 'laptop', name: 'Laptop', sub: 'localhost:8080', tone: 'paper' },
      { id: 'api', name: 'api', sub: 'container', tone: 'blue' },
      { id: 'db', name: 'db', sub: 'container', tone: 'green' },
    ],
    arrows: [
      { from: 'laptop', to: 'api', label: 'published -p 8080:8080' },
      { from: 'api', to: 'api', label: 'localhost:5432: itself!', tone: 'rose' },
      { from: 'api', to: 'db', label: 'db:5432 on a shared network', tone: 'green' },
    ],
    caption: 'Inside a container, localhost is the container itself. Use the other container’s name instead.',
  },
})

export const dockerNetworking: TechnicalTopic = {
  kind: 'technical',
  id: 'docker-networking',
  title: 'Networking',
  summary: 'Network drivers, DNS by container name, what localhost means inside a container, and publishing ports safely.',
  steps: [
    {
      id: 'drivers',
      heading: 'Network drivers',
      explanation:
        'Containers on the same **user-defined** network reach each other **by name** through Docker’s built-in DNS. Nothing outside reaches a container unless you publish a port.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'shared-network',
      heading: 'Two containers, one network',
      explanation: 'The API reaches the database at host `db`; your laptop reaches the API at `localhost:8080`.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `docker network create shop
docker run -d --name db --network shop postgres:18
docker run -d --name api --network shop -p 8080:8080 \\
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://db:5432/shop orders-api:dev`,
      },
    },
    {
      id: 'localhost',
      heading: 'localhost inside a container',
      explanation:
        'Most “works on my machine but not in Docker” bugs are `localhost` meaning something different. Inside a container it is **the container itself**. To reach your host, use `host.docker.internal` (on Linux, add `--add-host=host.docker.internal:host-gateway`).\n\nA server in a container must listen on `0.0.0.0`, not `127.0.0.1`, or published ports can’t reach it.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'publishing',
      heading: 'Publishing ports safely',
      explanation:
        '`-p 8080:8080` binds on **all** host interfaces, which on a cloud VM may mean the internet. Use `-p 127.0.0.1:8080:8080` to expose only to the host.\n\nPublished ports can **bypass host firewalls** such as `ufw`, because Docker writes its own iptables rules: a classic way databases end up public.',
      callout: { kind: 'watch-out', text: 'ufw saying “deny 5432” doesn’t stop a published Docker port.' },
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `docker run -p 5432:5432 postgres:18             # every interface: maybe the internet
docker run -p 127.0.0.1:5432:5432 postgres:18   # this host only`,
      },
    },
  ],
  questions: [
    {
      id: 'docker-net-dns',
      prompt: 'How does one container find another on a user-defined network?',
      options: ['By container or Compose service name, through Docker’s DNS', 'By localhost', 'By the host’s IP only', 'It can’t'],
      answer: 'By container or Compose service name, through Docker’s DNS',
      explanation: 'The default bridge lacks name-based DNS.',
      stepId: 'drivers',
    },
    {
      id: 'docker-net-default-bridge',
      prompt: 'Why avoid the default bridge network?',
      options: ['It is slower', 'It blocks ports', 'It has no name-based DNS', 'It is deprecated in Compose'],
      answer: 'It has no name-based DNS',
      explanation: 'Create a user-defined bridge instead.',
      stepId: 'drivers',
    },
    {
      id: 'docker-net-localhost',
      prompt: 'An API container can’t reach Postgres (in another container) at localhost:5432. Why?',
      options: ['Postgres is down', 'Port 5432 is blocked', 'DNS is broken', 'localhost is the API container itself'],
      answer: 'localhost is the API container itself',
      explanation: 'Share a network and use the database container’s name.',
      stepId: 'localhost',
    },
    {
      id: 'docker-net-host',
      prompt: 'How does a container reach a service running on your laptop?',
      options: ['127.0.0.1', 'The container name', 'localhost', 'host.docker.internal'],
      answer: 'host.docker.internal',
      explanation: 'Built into Docker Desktop; on Linux add a host-gateway mapping.',
      stepId: 'localhost',
    },
    {
      id: 'docker-net-bind',
      prompt: 'A dev server in a container listens on 127.0.0.1. Why can’t the published port reach it?',
      options: ['The port is wrong', 'It only accepts connections from inside the container; listen on 0.0.0.0', 'It needs host networking', 'Docker blocks 127.0.0.1'],
      answer: 'It only accepts connections from inside the container; listen on 0.0.0.0',
      explanation: 'Vite and some dev servers default to localhost-only.',
      stepId: 'localhost',
    },
    {
      id: 'docker-net-ufw',
      prompt: 'ufw blocks port 5432, yet a published Postgres container is reachable from the internet. Why?',
      options: ['Docker writes its own iptables rules, bypassing ufw', 'ufw is off', 'Postgres opens the port', 'It isn’t really reachable'],
      answer: 'Docker writes its own iptables rules, bypassing ufw',
      explanation: 'Publish to 127.0.0.1 or don’t publish at all.',
      stepId: 'publishing',
    },
  ],
}
