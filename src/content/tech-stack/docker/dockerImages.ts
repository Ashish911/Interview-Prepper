import type { TechnicalTopic } from '../../../catalogue/types'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Docker/Docker masterclass.md, its opening
 * and Part 1, with Questions from its interview bank, Q1–8 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const compare = compareVisual({
  'containers-vms': {
    title: 'Container or VM',
    sides: [{ name: 'Container', holds: 'C', tone: 'blue' }, { name: 'Virtual machine', holds: 'VM', tone: 'violet' }],
    rows: [
      { id: 'isolates', label: 'Isolates', values: ['A process', 'A whole OS'] },
      { id: 'kernel', label: 'Kernel', values: ['Shared with host', 'Its own'] },
      { id: 'start', label: 'Starts in', values: ['Milliseconds', 'Tens of seconds+'], win: 0 },
      { id: 'size', label: 'Size', values: ['Megabytes', 'Gigabytes'], win: 0 },
      { id: 'strength', label: 'Isolation', values: ['Good', 'Stronger'], win: 1 },
    ],
    caption: 'A container is an ordinary Linux process the kernel isolates and limits. It is not a small VM.',
  },
})

const stack = stackVisual({
  linux: {
    title: 'What makes a container',
    layers: [
      { id: 'kernel', name: 'The host kernel', note: 'Shared by every container', tone: 'paper' },
      { id: 'namespaces', name: 'Namespaces', note: 'Own view of pids, network, mounts, hostname', tone: 'blue' },
      { id: 'cgroups', name: 'cgroups', note: 'Cap CPU, memory, I/O: over memory is OOMKilled', tone: 'orange' },
      { id: 'overlay', name: 'Union filesystem', note: 'Read-only layers + one writable layer', tone: 'green', focus: true },
    ],
    caption: 'On macOS and Windows, Docker Desktop runs all this inside a small Linux VM.',
  },
  layers: {
    title: 'One image, many containers',
    layers: [
      { id: 'base', name: 'Base layer', note: 'Read-only, shared', tone: 'paper' },
      { id: 'deps', name: 'Dependencies', note: 'Read-only, shared', tone: 'blue' },
      { id: 'app', name: 'Application', note: 'Read-only, shared', tone: 'violet' },
      { id: 'writable', name: 'Writable layer', note: 'One per container: lost when it’s removed', tone: 'orange', focus: true },
    ],
    caption: 'Layers are named by their SHA-256, so identical layers are stored and downloaded once.',
  },
})

export const dockerImages: TechnicalTopic = {
  kind: 'technical',
  id: 'docker-images',
  title: 'Images, Layers and Containers',
  summary: 'What a container really is, images and layers, names, tags and digests, and daily commands.',
  steps: [
    {
      id: 'containers-vms',
      heading: 'Containers are not small VMs',
      explanation:
        'A container is an ordinary Linux process, isolated and limited by the kernel, started from a packaged filesystem: an **image**. There is no guest OS, so containers start in milliseconds and share the host’s kernel.\n\nThe trade-off: isolation is good, but a kernel bug can break out. VMs isolate more strongly.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'linux',
      heading: 'The Linux features underneath',
      explanation:
        '**Namespaces** give a process its own view of process ids, network interfaces, mounts, hostname, users and IPC. **cgroups** cap CPU, memory and I/O; over the memory limit, the kernel kills it (exit 137). **Union filesystems** stack layers.\n\nThe formats are open OCI standards: BuildKit builds, containerd and runc run. Kubernetes runs the same images without Docker; Podman is a daemonless alternative.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'layers',
      heading: 'Images and layers',
      explanation:
        'An image is a read-only stack of layers plus metadata: the command, environment and ports. A container is a running process from it with **one thin writable layer** on top. Think class and instance.\n\nEach Dockerfile instruction that changes files adds a layer.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'names',
      heading: 'Names, tags and digests',
      explanation:
        'A **tag** is a movable label: `latest` and `1.4` can point at different images tomorrow. A **digest** (`@sha256:…`) names one exact image forever; pin digests or immutable tags in production.\n\nA **multi-platform** image has variants for `linux/amd64` and `linux/arm64` under one tag, for Intel, Graviton and Apple silicon.',
      illustration: {
        kind: 'code',
        language: 'text',
        source: `123456789012.dkr.ecr.ap-southeast-2.amazonaws.com/orders-api:1.4.2
└──────────────── registry ────────────────────┘ └ repository ┘ └tag┘

orders-api@sha256:4f1c…   one exact image, forever`,
      },
    },
    {
      id: 'commands',
      heading: 'Commands and disposable containers',
      explanation:
        'Anything written to a container’s writable layer is **lost** when it’s removed. Treat containers as cattle: configuration through environment variables, data to volumes or managed services, logs to stdout. If one breaks, replace it rather than repairing it with `docker exec`.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `docker build -t orders-api:dev .         # build from ./Dockerfile
docker run -d --name api -p 8080:8080 orders-api:dev
docker ps -a                             # running and stopped
docker logs -f api                       # follow stdout/stderr
docker exec -it api sh                   # shell inside
docker image history orders-api:dev      # each layer and its size
docker system df && docker system prune  # disk usage and cleanup`,
      },
    },
  ],
  questions: [
    {
      id: 'docker-img-vm',
      prompt: 'Why does a container start in milliseconds while a VM takes much longer?',
      options: ['There is no guest OS to boot: it’s a process on the host kernel', 'Images are cached in RAM', 'Containers are compiled', 'Docker pre-starts them'],
      answer: 'There is no guest OS to boot: it’s a process on the host kernel',
      explanation: 'A VM boots its own kernel via a hypervisor.',
      stepId: 'containers-vms',
    },
    {
      id: 'docker-img-isolation',
      prompt: 'Which gives stronger isolation between tenants?',
      options: ['They are equal', 'A virtual machine', 'A container', 'A container with more memory'],
      answer: 'A virtual machine',
      explanation: 'Containers share the kernel, so a kernel bug can break out.',
      stepId: 'containers-vms',
    },
    {
      id: 'docker-img-cgroups',
      prompt: 'Which Linux feature caps a container’s memory?',
      options: ['overlayfs', 'Namespaces', 'cgroups', 'iptables'],
      answer: 'cgroups',
      explanation: 'Namespaces give it its own view; cgroups limit what it can use.',
      stepId: 'linux',
    },
    {
      id: 'docker-img-k8s',
      prompt: 'Does Kubernetes need Docker to run your images?',
      options: ['Yes, always', 'Only on Linux', 'Only for Java', 'No: it runs the same OCI images through containerd'],
      answer: 'No: it runs the same OCI images through containerd',
      explanation: 'The image and runtime formats are open standards.',
      stepId: 'linux',
    },
    {
      id: 'docker-img-vs-container',
      prompt: 'What is the difference between an image and a container?',
      options: ['They are the same', 'A container is a compressed image', 'An image runs; a container is stored', 'An image is the immutable template; a container is a running instance with its own writable layer'],
      answer: 'An image is the immutable template; a container is a running instance with its own writable layer',
      explanation: 'Think class and instance.',
      stepId: 'layers',
    },
    {
      id: 'docker-img-shared',
      prompt: 'Ten containers run from one image. How many copies of its layers are on disk?',
      options: ['It depends on the tag', 'One: layers are shared and read-only', 'Two', 'Ten'],
      answer: 'One: layers are shared and read-only',
      explanation: 'Each container adds only its own thin writable layer.',
      stepId: 'layers',
    },
    {
      id: 'docker-img-digest',
      prompt: 'How do you deploy exactly the image you tested, forever?',
      options: ['Rebuild it on deploy', 'Use latest', 'Pin its digest (@sha256:…) or use immutable tags', 'Use a version tag like 1.4'],
      answer: 'Pin its digest (@sha256:…) or use immutable tags',
      explanation: 'Tags are movable labels.',
      stepId: 'names',
    },
    {
      id: 'docker-img-disposable',
      prompt: 'A file written inside a container’s filesystem. What happens when the container is removed?',
      options: ['It moves to a volume', 'It stays on the host', 'It is lost with the writable layer', 'It is saved to the image'],
      answer: 'It is lost with the writable layer',
      explanation: 'Persist data in volumes or managed services.',
      stepId: 'commands',
    },
  ],
}
