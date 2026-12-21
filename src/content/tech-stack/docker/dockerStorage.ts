import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Tech Stack/Docker/Docker masterclass.md, Part 4, with
 * Questions from its interview bank, Q29–33 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  types: {
    title: 'Three kinds of mount',
    items: [
      { id: 'volume', name: 'Named volume', detail: 'Docker-managed: database data, anything persistent', holds: 'V', tone: 'blue' },
      { id: 'bind', name: 'Bind mount', detail: 'A host path you choose: live-reload in dev', holds: 'B', tone: 'green' },
      { id: 'tmpfs', name: 'tmpfs', detail: 'Host memory: scratch space, read-only containers', holds: 'T', tone: 'violet' },
    ],
    caption: 'In production, prefer managed services (RDS, Cloud SQL, S3) over databases in containers you back up yourself.',
  },
  gotchas: {
    title: 'Mount gotchas',
    items: [
      { id: 'hide', name: 'Bind mounts hide content', detail: './ over /app hides node_modules', tone: 'rose' },
      { id: 'uid', name: 'File ownership', detail: 'uid 1001 can’t write your folder', tone: 'orange' },
      { id: 'macos', name: 'Slow on macOS, Windows', detail: 'Bind mounts cross the VM boundary', tone: 'violet' },
      { id: 'path', name: 'Image data paths change', detail: 'Postgres 18 uses /var/lib/postgresql', tone: 'blue' },
    ],
    caption: 'Fix the hidden node_modules with an anonymous volume at /app/node_modules.',
  },
})

const flow = cacheFlowVisual({
  persistence: {
    title: 'Data outlives containers',
    nodes: [
      { id: 'db1', name: 'db', sub: 'removed', tone: 'paper' },
      { id: 'volume', name: 'pgdata', sub: 'volume', holds: 'data', tone: 'blue' },
      { id: 'db2', name: 'db', sub: 'new one', tone: 'green' },
    ],
    arrows: [
      { from: 'db1', to: 'volume', label: 'writes to the volume' },
      { from: 'db2', to: 'volume', label: 'mounts it: data still there', later: true, tone: 'green' },
    ],
    caption: 'Remove the container and the volume survives. The next container picks up where the last left off.',
  },
})

export const dockerStorage: TechnicalTopic = {
  kind: 'technical',
  id: 'docker-storage',
  title: 'Storage: Volumes and Bind Mounts',
  summary: 'Named volumes, bind mounts and tmpfs, the gotchas, and backing up a volume.',
  steps: [
    {
      id: 'types',
      heading: 'Volumes, bind mounts and tmpfs',
      explanation:
        'Data written inside a container disappears with it, so anything that must survive goes to a **volume** (managed by Docker) or a **bind mount** (a host folder). `tmpfs` lives in host memory.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'persistence',
      heading: 'A volume survives its container',
      explanation:
        'Create a volume, run Postgres on it, remove the container, run a new one on the same volume: the data is still there.\n\nThe longer `--mount type=volume,source=…,target=…` syntax errors on typos instead of silently creating a new volume.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'commands',
      heading: 'In commands',
      explanation:
        'From the PostgreSQL 18 image onwards, mount at `/var/lib/postgresql`; older images used `/var/lib/postgresql/data`. Check an image’s docs for its data path.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `docker volume create pgdata
docker run -d --name db -e POSTGRES_PASSWORD=dev \\
  -v pgdata:/var/lib/postgresql postgres:18
docker rm -f db                    # container gone
docker run -d --name db -e POSTGRES_PASSWORD=dev \\
  -v pgdata:/var/lib/postgresql postgres:18
                                   # data is still there`,
      },
    },
    {
      id: 'gotchas',
      heading: 'Gotchas',
      explanation:
        'Mounting `./` over `/app` hides the `node_modules` the image installed. A container running as uid 1001 can’t write a host folder owned by you. Bind mounts are slow on macOS and Windows because they cross the VM boundary.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'backups',
      heading: 'Backing up a volume',
      explanation: 'A volume is just files. Mount it into a throwaway container and archive it, or use the database’s own dump tool.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `docker run --rm \\
  -v pgdata:/data \\
  -v "$PWD":/backup \\
  alpine tar czf /backup/pg.tgz /data`,
      },
    },
  ],
  questions: [
    {
      id: 'docker-vol-persist',
      prompt: 'Where should a local Postgres container keep its data?',
      options: ['In a named volume', 'In the container’s writable layer', 'In tmpfs', 'In the image'],
      answer: 'In a named volume',
      explanation: 'It survives the container being removed.',
      stepId: 'types',
    },
    {
      id: 'docker-vol-bind',
      prompt: 'What suits live-reloading source code in development?',
      options: ['A bind mount of the source folder', 'A named volume', 'tmpfs', 'Rebuilding the image each change'],
      answer: 'A bind mount of the source folder',
      explanation: 'It maps a host path you choose into the container.',
      stepId: 'types',
    },
    {
      id: 'docker-vol-prod',
      prompt: 'In production, where should the database usually live?',
      options: ['A managed service such as RDS or Cloud SQL', 'A container with a bind mount', 'tmpfs', 'The app container'],
      answer: 'A managed service such as RDS or Cloud SQL',
      explanation: 'Otherwise you own backups and failover yourself.',
      stepId: 'types',
    },
    {
      id: 'docker-vol-mount-syntax',
      prompt: 'Why prefer --mount over -v for volumes?',
      options: ['It errors on typos instead of silently creating a new volume', 'It is faster', 'It encrypts data', '-v is removed'],
      answer: 'It errors on typos instead of silently creating a new volume',
      explanation: 'It is more explicit.',
      stepId: 'persistence',
    },
    {
      id: 'docker-vol-hide',
      prompt: 'You bind-mount ./ over /app and the app can’t find its dependencies. Why?',
      options: ['The mount hides the node_modules the image installed', 'Bind mounts are read-only', 'npm isn’t installed', 'The volume is full'],
      answer: 'The mount hides the node_modules the image installed',
      explanation: 'Add an anonymous volume at /app/node_modules.',
      stepId: 'gotchas',
    },
    {
      id: 'docker-vol-uid',
      prompt: 'A container running as uid 1001 gets “permission denied” writing a bind mount. Why?',
      options: ['The host folder is owned by a different uid', 'Bind mounts are read-only', 'Docker blocks writes', 'The disk is full'],
      answer: 'The host folder is owned by a different uid',
      explanation: 'Match uids or adjust permissions.',
      stepId: 'gotchas',
    },
    {
      id: 'docker-vol-backup',
      prompt: 'How do you back up a named volume?',
      options: ['Mount it into a throwaway container and archive it', 'docker commit the container', 'Copy the image', 'You can’t'],
      answer: 'Mount it into a throwaway container and archive it',
      explanation: 'Or use the database’s own dump tool.',
      stepId: 'backups',
    },
  ],
}
