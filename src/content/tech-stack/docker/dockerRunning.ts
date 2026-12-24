import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Docker/Docker masterclass.md, Part 3, with
 * Questions from its interview bank, Q21–28 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  'exit-codes': {
    title: 'Exit codes',
    items: [
      { id: '0', name: '0', detail: 'Finished normally', holds: '0', tone: 'green' },
      { id: '1', name: '1', detail: 'Application error', holds: '1', tone: 'orange' },
      { id: '125', name: '125–127', detail: 'Docker or the command failed', holds: '12x', tone: 'violet' },
      { id: '137', name: '137', detail: 'SIGKILL: usually OOMKilled', mark: 'MEMORY?', markTone: 'rose', holds: '137', tone: 'rose' },
      { id: '143', name: '143', detail: 'SIGTERM: a clean stop', holds: '143', tone: 'blue' },
    ],
    caption: 'docker inspect --format \'{{.State.OOMKilled}}\' confirms an out-of-memory kill.',
  },
  debugging: {
    title: 'Debugging in order',
    items: [
      { id: 'ps', name: 'docker ps -a', detail: 'The exit code', holds: '1', tone: 'blue' },
      { id: 'logs', name: 'docker logs', detail: 'What the app said', holds: '2', tone: 'violet' },
      { id: 'inspect', name: 'docker inspect', detail: 'OOMKilled, env, mounts', holds: '3', tone: 'green' },
      { id: 'exec', name: 'docker exec, debug', detail: 'A shell, even in distroless', holds: '4', tone: 'orange' },
      { id: 'repro', name: 'Reproduce locally', detail: 'With the same image tag', holds: '5', tone: 'paper' },
    ],
    caption: 'docker stats shows live CPU, memory and network per container.',
  },
})

const timeline = timelineVisual({
  signals: {
    title: 'docker stop',
    ends: ['stop', 'killed'],
    events: [
      { id: 'term', at: 0.04, label: 'SIGTERM', detail: 'to PID 1', tone: 'orange' },
      { id: 'exit', at: 0.45, label: 'clean exit', detail: 'if handled: 143', tone: 'green' },
      { id: 'kill', at: 0.96, label: 'SIGKILL', detail: 'after 10 s: 137', tone: 'rose' },
    ],
    ranges: [{ id: 'grace', from: 0.04, to: 0.96, label: '10 s grace', tone: 'orange' }],
    caption: 'Your process gets SIGTERM only if it is PID 1. In shell form, the shell is PID 1 and doesn’t forward it.',
  },
})

export const dockerRunning: TechnicalTopic = {
  kind: 'technical',
  id: 'docker-running',
  title: 'Running Containers',
  summary: 'docker run flags, lifecycle and exit codes, PID 1 and signals, configuration, resource limits and debugging.',
  steps: [
    {
      id: 'run',
      heading: 'docker run',
      explanation:
        '`docker run` is where an image meets its environment: ports, settings, CPU and memory, restart policy and filesystem. `-p host:container` maps ports.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `# -p maps host port 8080 to container port 8080 (host:container)
docker run -d \\
  --name orders-api \\
  -p 8080:8080 \\
  -e SPRING_PROFILES_ACTIVE=dev \\
  --env-file ./dev.env \\
  --memory 512m --cpus 1.0 \\
  --restart unless-stopped \\
  --read-only --tmpfs /tmp \\
  orders-api:1.4.2`,
      },
    },
    {
      id: 'exit-codes',
      heading: 'Lifecycle and exit codes',
      explanation:
        'A container lives exactly as long as its main process, **PID 1**: created, running, maybe paused, exited, removed. The exit code says why it stopped.\n\nExit **137** every few hours is almost always **OOMKilled**: heap plus native memory exceeds the limit.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'signals',
      heading: 'PID 1 and signals',
      explanation:
        '`docker stop` sends SIGTERM, waits 10 seconds, then SIGKILL. **Shell form** (`CMD java -jar app.jar`) runs `/bin/sh -c`, whose PID 1 doesn’t forward signals: use exec form. PID 1 must also reap zombie children: add `--init` or tini if your app spawns processes.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'config',
      heading: 'Configuration',
      explanation:
        'One image for every environment, configured through **environment variables**: Spring maps `SPRING_DATASOURCE_URL` to `spring.datasource.url`. Mount secrets as files or inject them from a secret store, because `docker inspect` shows plain environment variables to anyone with Docker access.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `# One image; settings come from the environment
docker run \\
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://db:5432/shop \\
  -v "$PWD"/secrets/db-password:/run/secrets/db-password:ro \\
  orders-api:1.4.2
# the secret arrives as a read-only file, not an env var`,
      },
    },
    {
      id: 'resources',
      heading: 'Resource limits',
      explanation:
        'Without limits, a container can use the whole host. `--memory` is a **hard** limit: exceed it and the process is killed. `--cpus` throttles.\n\nJVMs (10+) and Node read cgroup limits, but set heap sizes explicitly, leaving headroom: `-XX:MaxRAMPercentage=75` for Java, `--max-old-space-size` for Node.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `docker run --memory 512m --cpus 1.0 \\
  -e JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75" \\
  orders-api:1.4.2`,
      },
    },
    {
      id: 'debugging',
      heading: 'Logs and debugging',
      explanation:
        'The app must log to stdout and stderr for `docker logs` to see it. `docker debug` (Docker Desktop) gives a debug shell even in distroless images.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'docker-run-ports',
      prompt: 'In -p 9090:8080, which number is the container’s port?',
      options: ['8080', '9090', 'Both', 'Neither'],
      answer: '8080',
      explanation: 'The format is host:container.',
      stepId: 'run',
    },
    {
      id: 'docker-run-lifetime',
      prompt: 'How long does a container live?',
      options: ['Exactly as long as its main process, PID 1', 'Until docker rm', 'Until the host reboots', 'Forever once started'],
      answer: 'Exactly as long as its main process, PID 1',
      explanation: 'When PID 1 exits, the container exits.',
      stepId: 'exit-codes',
    },
    {
      id: 'docker-run-137',
      prompt: 'A container keeps exiting with code 137. What’s the usual cause?',
      options: ['It was OOMKilled: memory exceeded the limit', 'A clean SIGTERM stop', 'A bad Docker flag', 'An application exception'],
      answer: 'It was OOMKilled: memory exceeded the limit',
      explanation: 'Check State.OOMKilled, then size the heap or raise the limit.',
      stepId: 'exit-codes',
    },
    {
      id: 'docker-run-143',
      prompt: 'What does exit code 143 mean?',
      options: ['Terminated by SIGTERM: a clean stop', 'Out of memory', 'Command not found', 'Application error'],
      answer: 'Terminated by SIGTERM: a clean stop',
      explanation: '137 is SIGKILL.',
      stepId: 'exit-codes',
    },
    {
      id: 'docker-run-shell-form',
      prompt: 'docker stop always takes 10 seconds and then kills the app. Why?',
      options: ['Shell-form CMD: the shell is PID 1 and doesn’t forward SIGTERM', 'The app is too big', 'Docker is slow', 'The memory limit is too low'],
      answer: 'Shell-form CMD: the shell is PID 1 and doesn’t forward SIGTERM',
      explanation: 'Use exec form so your process receives the signal.',
      stepId: 'signals',
    },
    {
      id: 'docker-run-init',
      prompt: 'When should you add --init?',
      options: ['When your app spawns child processes that need reaping', 'Always', 'For Java only', 'Never'],
      answer: 'When your app spawns child processes that need reaping',
      explanation: 'PID 1 must reap zombies.',
      stepId: 'signals',
    },
    {
      id: 'docker-run-env-secrets',
      prompt: 'Why avoid passing secrets as plain environment variables?',
      options: ['docker inspect shows them to anyone with Docker access', 'They are size-limited', 'Java can’t read them', 'They are logged automatically'],
      answer: 'docker inspect shows them to anyone with Docker access',
      explanation: 'Mount them as files or use a secret store.',
      stepId: 'config',
    },
    {
      id: 'docker-run-heap',
      prompt: 'How should a JVM in a 512 MB container size its heap?',
      options: ['-XX:MaxRAMPercentage, leaving headroom for non-heap memory', '-Xmx512m', 'Leave the default', '-Xmx1g'],
      answer: '-XX:MaxRAMPercentage, leaving headroom for non-heap memory',
      explanation: 'A heap equal to the limit leaves nothing for native memory.',
      stepId: 'resources',
    },
  ],
}
