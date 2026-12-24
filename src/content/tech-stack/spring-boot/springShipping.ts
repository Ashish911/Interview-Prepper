import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 10, with Questions from its interview bank,
 * Q146–150 (ADR-0001). Nothing here may contradict them; new facts go back
 * into them.
 */

const stack = stackVisual({
  layers: {
    title: 'Image layers',
    layers: [
      { id: 'jre', name: 'JRE base image', note: 'Pinned; rebuilt regularly', tone: 'paper' },
      { id: 'deps', name: 'dependencies', note: 'Change rarely: cached', tone: 'blue' },
      { id: 'loader', name: 'spring-boot-loader', tone: 'violet' },
      { id: 'snapshot', name: 'snapshot-dependencies', tone: 'orange' },
      { id: 'app', name: 'application', note: 'Your code: the only layer re-uploaded', tone: 'green', focus: true },
    ],
    caption: 'Dependencies first, your code last, so each build re-uploads only the small top layer.',
  },
})

const board = boardVisual({
  aws: {
    title: 'Running on AWS',
    items: [
      { id: 'fargate', name: 'ECS on Fargate', detail: 'Most Spring services: no servers', mark: 'DEFAULT', markTone: 'green', tone: 'green' },
      { id: 'eks', name: 'EKS', detail: 'Already standardised on Kubernetes', tone: 'blue' },
      { id: 'beanstalk', name: 'Elastic Beanstalk', detail: 'Simple apps, fast starts', tone: 'violet' },
      { id: 'lambda', name: 'Lambda', detail: 'Spiky; SnapStart, RDS Proxy', tone: 'orange' },
    ],
    caption: 'A typical layout: ALB, Fargate tasks in private subnets across 3 AZs, Multi-AZ RDS, secrets from Secrets Manager.',
  },
  readiness: {
    title: 'Ready for production?',
    items: [
      { id: 'config', name: 'Config and health', detail: 'One image; probes wired; shutdown tested', tone: 'blue' },
      { id: 'obs', name: 'Observability', detail: 'Trace ids in logs; SLO alerts with runbooks', tone: 'violet' },
      { id: 'resilience', name: 'Resilience and data', detail: 'Timeouts, breakers; validate; OSIV off', tone: 'green' },
      { id: 'security', name: 'Security', detail: 'Deny by default; least-privilege IAM', tone: 'rose' },
      { id: 'delivery', name: 'Delivery', detail: 'Canary or blue/green; two-plus instances', tone: 'orange' },
    ],
    caption: 'Readiness isn’t a one-off: game days, restore drills and blameless reviews keep it true.',
  },
})

const timeline = timelineVisual({
  'expand-contract': {
    title: 'Expand and contract',
    ends: ['release 1', 'release 4'],
    events: [
      { id: 'expand', at: 0.06, label: 'expand', detail: 'add nullable column', tone: 'blue' },
      { id: 'migrate', at: 0.36, label: 'migrate', detail: 'backfill, read new', tone: 'violet' },
      { id: 'switch', at: 0.66, label: 'switch', detail: 'new only, constraints', tone: 'green' },
      { id: 'contract', at: 0.94, label: 'contract', detail: 'drop the old', tone: 'orange' },
    ],
    caption: 'Old and new versions share one database during a rollout, so every schema change must work with both.',
  },
})

export const springShipping: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-shipping',
  title: 'Shipping It',
  summary: 'Layered container images, running on AWS, CI/CD with safe releases, expand and contract, and readiness.',
  steps: [
    {
      id: 'buildpacks',
      heading: 'Container images',
      explanation:
        'The simplest route is **Cloud Native Buildpacks**: `./mvnw spring-boot:build-image` gives a non-root, layered image with no Dockerfile to maintain. A hand-written multi-stage Dockerfile uses Boot’s **layer extraction**.\n\nUse a JRE base, run as non-root, size the heap as a share of container memory, and use the exec form of `ENTRYPOINT` so the JVM gets SIGTERM.',
      illustration: {
        kind: 'code',
        language: 'dockerfile',
        source: `FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY . .
RUN ./mvnw -q -DskipTests package && \\
    java -Djarmode=tools -jar target/orders.jar extract --layers --launcher --destination extracted

FROM eclipse-temurin:25-jre
RUN useradd --system --uid 1001 spring
USER spring
WORKDIR /app
COPY --from=build /app/extracted/dependencies/ ./
COPY --from=build /app/extracted/spring-boot-loader/ ./
COPY --from=build /app/extracted/snapshot-dependencies/ ./
COPY --from=build /app/extracted/application/ ./
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]`,
      },
    },
    {
      id: 'layers',
      heading: 'Why layers matter',
      explanation:
        'Dependencies change rarely; your code changes on every commit. Copying them into separate layers, **dependencies first**, means each build re-uploads only the small application layer.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'aws',
      heading: 'Running on AWS',
      explanation:
        '**ECS on Fargate** suits most Spring Boot services. **EKS** suits organisations already on Kubernetes, at much more operational cost. **Lambda** suits spiky, event-driven work, with cold starts (SnapStart or native images) and connection storms (RDS Proxy) to manage.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'pipeline',
      heading: 'CI/CD',
      explanation:
        'Build and test (unit, slice, Testcontainers), run quality and security gates, then build the image **tagged with the commit**, scan, sign and push it. Deploy automatically to test, then promote the **same image** to production through blue/green or canary, with automatic rollback on error-rate or latency breaches.',
      illustration: {
        kind: 'code',
        language: 'shell',
        source: `./mvnw verify                                 # unit, slice, integration tests
./mvnw spring-boot:build-image \\
  -Dspring-boot.build-image.imageName=orders:$GIT_SHA
docker push $ECR/orders:$GIT_SHA              # scanned and signed first
# the same image goes to test, then production via canary`,
      },
    },
    {
      id: 'expand-contract',
      heading: 'Zero-downtime schema changes',
      explanation:
        'During a rolling or blue/green deploy, old and new versions run against **the same database at once**. **Expand and contract** spreads a breaking change across releases. Create indexes concurrently, run long migrations as their own step, and treat rollback as rolling forward. Feature flags separate **deploying** from **releasing**.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'readiness',
      heading: 'Production readiness',
      explanation:
        'Before real traffic, check configuration, health, observability, resilience, data, security, performance (load-tested at two to three times peak), delivery, the API and operations: an owning team, runbooks and an on-call rota.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'spring-ship-buildpacks',
      prompt: 'What does ./mvnw spring-boot:build-image give you?',
      options: ['A non-root, layered image built with Cloud Native Buildpacks, no Dockerfile', 'A fat jar only', 'A native binary', 'A Kubernetes manifest'],
      answer: 'A non-root, layered image built with Cloud Native Buildpacks, no Dockerfile',
      explanation: 'It also picks a suitable JRE.',
      stepId: 'buildpacks',
    },
    {
      id: 'spring-ship-exec',
      prompt: 'Why use the exec form of ENTRYPOINT?',
      options: ['So the JVM receives SIGTERM and shuts down gracefully', 'It starts faster', 'It is required by Docker', 'For smaller images'],
      answer: 'So the JVM receives SIGTERM and shuts down gracefully',
      explanation: 'A shell in between may not forward the signal.',
      stepId: 'buildpacks',
    },
    {
      id: 'spring-ship-layers',
      prompt: 'Why copy dependencies into the image before your application code?',
      options: ['Dependencies change rarely, so their layer stays cached and only your code re-uploads', 'Docker requires that order', 'It makes the image smaller', 'For security'],
      answer: 'Dependencies change rarely, so their layer stays cached and only your code re-uploads',
      explanation: 'Boot’s layer extraction splits them for you.',
      stepId: 'layers',
    },
    {
      id: 'spring-ship-fargate',
      prompt: 'Which AWS option suits most Spring Boot services?',
      options: ['ECS on Fargate', 'EC2 with manual deploys', 'Lambda for everything', 'App Runner always'],
      answer: 'ECS on Fargate',
      explanation: 'Containers with no servers to manage.',
      stepId: 'aws',
    },
    {
      id: 'spring-ship-same-image',
      prompt: 'Why promote the same image from test to production?',
      options: ['What was tested is exactly what runs', 'Rebuilding is slow', 'ECR charges per image', 'It isn’t important'],
      answer: 'What was tested is exactly what runs',
      explanation: 'Tag it with the commit, then scan and sign it.',
      stepId: 'pipeline',
    },
    {
      id: 'spring-ship-expand',
      prompt: 'Why can’t you rename a column in one release during a rolling deploy?',
      options: ['Old and new versions run against the same database at once', 'Postgres forbids renames', 'Flyway can’t rename', 'It’s fine'],
      answer: 'Old and new versions run against the same database at once',
      explanation: 'Expand, migrate, switch, then contract.',
      stepId: 'expand-contract',
    },
    {
      id: 'spring-ship-flags',
      prompt: 'What do feature flags separate?',
      options: ['Deploying code from releasing behaviour', 'Tests from builds', 'Config from secrets', 'Dev from prod databases'],
      answer: 'Deploying code from releasing behaviour',
      explanation: 'Code can ship dark and switch on later.',
      stepId: 'expand-contract',
    },
    {
      id: 'spring-ship-load',
      prompt: 'How hard should a service be load-tested before launch?',
      options: ['Two to three times the expected peak', 'Exactly at peak', 'Half the peak', 'Not at all'],
      answer: 'Two to three times the expected peak',
      explanation: 'With latency targets met and autoscaling tested.',
      stepId: 'readiness',
    },
  ],
}
