import type { TechnicalTopic } from '../../../catalogue/types'
import { barsVisual } from '../../../visuals/Bars'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Tech Stack/Docker/Docker masterclass.md, Part 2, with
 * Questions from its interview bank, Q9–20 (ADR-0001). Nothing here may
 * contradict them; new facts go back into them.
 */

const board = boardVisual({
  instructions: {
    title: 'Instructions to know',
    items: [
      { id: 'from', name: 'FROM … AS build', detail: 'Pin a version; name stages', tone: 'blue' },
      { id: 'copy', name: 'COPY, not ADD', detail: 'ADD also fetches URLs and extracts', tone: 'green' },
      { id: 'run', name: 'RUN', detail: 'Chain commands; clean up in the same RUN', tone: 'violet' },
      { id: 'env', name: 'ENV, ARG', detail: 'Never secrets: they persist in the image', mark: 'NO SECRETS', markTone: 'rose', tone: 'orange' },
      { id: 'entry', name: 'ENTRYPOINT, CMD', detail: 'Exec form so signals reach your process', tone: 'paper' },
    ],
    caption: 'EXPOSE only documents a port; -p publishes it. USER switches to a non-root user.',
  },
  buildkit: {
    title: 'BuildKit features',
    items: [
      { id: 'cache', name: '--mount=type=cache', detail: 'Keep Maven/npm caches between builds', tone: 'blue' },
      { id: 'secret', name: '--mount=type=secret', detail: 'Use a secret without leaving it in a layer', tone: 'rose' },
      { id: 'platform', name: 'buildx --platform', detail: 'Build amd64 and arm64 together', tone: 'violet' },
      { id: 'ci', name: '--cache-to / --cache-from', detail: 'Share the build cache with CI', tone: 'green' },
    ],
    caption: 'Alternatives to a Dockerfile: Cloud Native Buildpacks (spring-boot:build-image) or Jib.',
  },
})

const bars = barsVisual({
  'base-images': {
    title: 'Base image sizes',
    scale: 'log',
    bars: [
      { id: 'ubuntu', name: 'ubuntu', value: 80, label: 'large', tone: 'orange' },
      { id: 'slim', name: '*-slim', value: 30, label: 'medium', tone: 'blue' },
      { id: 'alpine', name: 'alpine', value: 5, label: 'small', tone: 'green' },
      { id: 'distroless', name: 'distroless', value: 2, label: 'very small', tone: 'violet' },
      { id: 'scratch', name: 'scratch', value: 0.01, label: 'empty', tone: 'paper' },
    ],
    caption: 'Illustrative. Slim is a good default; alpine’s musl can break native modules; distroless has no shell.',
  },
})

export const dockerfiles: TechnicalTopic = {
  kind: 'technical',
  id: 'dockerfiles',
  title: 'Writing Dockerfiles',
  summary: 'Instructions, layer caching and .dockerignore, multi-stage builds, base images and BuildKit features.',
  steps: [
    {
      id: 'instructions',
      heading: 'The instructions',
      explanation:
        'A good Dockerfile is ordered from **least to most** frequently changing, so a code change rebuilds in seconds, and uses **multi-stage** builds so the final image holds only what runs.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'caching',
      heading: 'Layer caching',
      explanation:
        'BuildKit reuses a cached layer until an instruction or the files it copies change; after that, **every later layer rebuilds**. So copy dependency manifests first, install, then copy the source.\n\nAdd a `.dockerignore` (`node_modules`, `target`, `.git`, `.env`) so the build context stays small and secrets never enter it.',
      illustration: {
        kind: 'code',
        language: 'dockerfile',
        source: `COPY package.json package-lock.json ./   # changes rarely
RUN npm ci                               # cached until the lockfile changes
COPY . .                                 # changes every commit`,
      },
    },
    {
      id: 'multi-stage',
      heading: 'A multi-stage Spring Boot build',
      explanation:
        'The build stage has the JDK and Maven; the runtime stage has only a JRE and Boot’s **layered** output, so a code change ships just the small application layer. `MaxRAMPercentage` sizes the heap from the container’s limit.',
      illustration: {
        kind: 'code',
        language: 'dockerfile',
        source: `# syntax=docker/dockerfile:1
FROM eclipse-temurin:25-jdk AS build
WORKDIR /src
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN --mount=type=cache,target=/root/.m2 ./mvnw -q dependency:go-offline
COPY src src
RUN --mount=type=cache,target=/root/.m2 ./mvnw -q package -DskipTests
RUN java -Djarmode=tools -jar target/*.jar extract --layers --launcher --destination extracted

FROM eclipse-temurin:25-jre
WORKDIR /app
RUN useradd --system --uid 1001 app
COPY --from=build /src/extracted/dependencies/ ./
COPY --from=build /src/extracted/spring-boot-loader/ ./
COPY --from=build /src/extracted/snapshot-dependencies/ ./
COPY --from=build /src/extracted/application/ ./
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "org.springframework.boot.loader.launch.JarLauncher"]`,
      },
    },
    {
      id: 'base-images',
      heading: 'Choosing a base image',
      explanation:
        '`ubuntu` and `debian` are familiar but have more to patch. `*-slim` is a good default with glibc. `alpine` is small, but musl libc can break native modules. **Distroless**, Chainguard and Docker Hardened Images have no shell or package manager: fewer CVEs, harder debugging. `scratch` suits static binaries.',
      illustration: { kind: 'visual', visual: bars },
    },
    {
      id: 'buildkit',
      heading: 'BuildKit features',
      explanation:
        'Cache mounts keep package caches out of layers; secret mounts use a credential without baking it in; `buildx` builds multi-platform images.\n\nThe classic fix for a 1.2 GB image that reinstalls dependencies every build: multi-stage with a slim runtime, a `.dockerignore`, and manifests copied before the source.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'docker-df-order',
      prompt: 'Why copy package.json and the lockfile before the rest of the source?',
      options: ['So the dependency install layer stays cached until the lockfile changes', 'Docker requires that order', 'To make the image smaller', 'For security'],
      answer: 'So the dependency install layer stays cached until the lockfile changes',
      explanation: 'Once a layer changes, every later layer rebuilds.',
      stepId: 'caching',
    },
    {
      id: 'docker-df-ignore',
      prompt: 'What does a .dockerignore do?',
      options: ['Keeps files such as node_modules, .git and .env out of the build context', 'Ignores failed RUN steps', 'Skips layers', 'Hides ports'],
      answer: 'Keeps files such as node_modules, .git and .env out of the build context',
      explanation: 'A small context builds faster and keeps secrets out.',
      stepId: 'caching',
    },
    {
      id: 'docker-df-copy-add',
      prompt: 'Why prefer COPY over ADD?',
      options: ['ADD also fetches URLs and extracts archives, which surprises people', 'COPY is faster', 'ADD is deprecated', 'COPY compresses files'],
      answer: 'ADD also fetches URLs and extracts archives, which surprises people',
      explanation: 'COPY does one predictable thing.',
      stepId: 'instructions',
    },
    {
      id: 'docker-df-expose',
      prompt: 'Does EXPOSE 8080 make the port reachable from the host?',
      options: ['No: it only documents it; -p publishes it', 'Yes', 'Only on Linux', 'Only with Compose'],
      answer: 'No: it only documents it; -p publishes it',
      explanation: 'Publishing is a run-time decision.',
      stepId: 'instructions',
    },
    {
      id: 'docker-df-multistage',
      prompt: 'What does a multi-stage build achieve?',
      options: ['The final image holds only what runs: no compilers, source or test deps', 'Faster containers at runtime', 'Several images in one tag', 'Parallel containers'],
      answer: 'The final image holds only what runs: no compilers, source or test deps',
      explanation: 'COPY --from takes just the build output.',
      stepId: 'multi-stage',
    },
    {
      id: 'docker-df-alpine',
      prompt: 'What is the main risk of an alpine base image?',
      options: ['musl libc can break native modules and change performance', 'It is too large', 'It has no package manager', 'It can’t run Java'],
      answer: 'musl libc can break native modules and change performance',
      explanation: 'Slim Debian images keep glibc compatibility.',
      stepId: 'base-images',
    },
    {
      id: 'docker-df-distroless',
      prompt: 'Why do distroless images have fewer CVEs?',
      options: ['No shell or package manager: far fewer packages', 'They are scanned daily', 'They use a different kernel', 'They are encrypted'],
      answer: 'No shell or package manager: far fewer packages',
      explanation: 'The price is harder debugging.',
      stepId: 'base-images',
    },
    {
      id: 'docker-df-cache-mount',
      prompt: 'How do you keep the Maven cache between builds without baking it into a layer?',
      options: ['RUN --mount=type=cache,target=/root/.m2', 'COPY ~/.m2 into the image', 'Use ADD', 'Use a volume at build time'],
      answer: 'RUN --mount=type=cache,target=/root/.m2',
      explanation: 'A BuildKit cache mount.',
      stepId: 'buildkit',
    },
  ],
}
