# Docker masterclass

Dec 21, 2026 · @Ashish Dongol

Source Document for the Docker Module (Tech Stack → Docker). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Parts 1–8 each have a Topic of their own, in order. The closing “Interview playbook” joins the last Topic, Part 8’s. Its companion, `Docker interview questions (60).md`, is the Module’s other Source Document: the Topics’ Questions draw on it. The playbook’s “Your own story” prompt, if any, stays out of the site.

## How to use this masterclass

A container is an ordinary Linux process that the kernel isolates (namespaces) and limits (cgroups), started from a packaged filesystem (an image). It is not a small virtual machine: there is no guest operating system, so containers start in milliseconds and share the host’s kernel.

The parts go from images to running containers to multi-service stacks and production. Each has runnable commands, the trap interviewers use, and a “Connects to” line for the practice questions. The Kubernetes masterclass picks up where Part 8 ends.

### Containers vs virtual machines

|  | Container | Virtual machine |
| --- | --- | --- |
| Isolates | A process, via kernel namespaces and cgroups | A whole OS, via a hypervisor |
| Kernel | Shared with the host | Its own |
| Start time | Milliseconds to seconds | Tens of seconds to minutes |
| Size | Megabytes | Gigabytes |
| Isolation strength | Good; a kernel bug can break out | Stronger |
| Typical use | Packaging and running services | Running different OSes, strong multi-tenant isolation |

### The Linux features underneath

- **Namespaces** give a process its own view of process ids (`pid`), network interfaces (`net`), mounts (`mnt`), hostname (`uts`), users (`user`) and IPC.
- **cgroups** cap CPU, memory and I/O. A container over its memory limit is killed by the kernel (OOMKilled, exit code 137).
- **Union filesystems** (overlayfs) stack read-only image layers under one thin writable layer.

On macOS and Windows, Docker Desktop runs these inside a small Linux VM, which is why bind-mounted files can be slower there.

### The tooling landscape

Docker popularised containers, but the formats are open standards (OCI images and runtimes). `docker build` uses BuildKit; containers are run by containerd and runc. Kubernetes runs the same images through containerd without Docker itself. Podman is a daemonless, Docker-compatible alternative. Docker Desktop requires a paid subscription for larger companies; Docker Engine on Linux is free.

Parts 1, 2 and 7 carry most interview weight.

The companion [Docker interview questions (60)](https://claude.ai/artifact/1PzjHwhKqDt4ESRD7C2bo2) maps each question to a part here.

## Part 1 — Images, layers and containers

An image is a read-only stack of filesystem layers plus metadata (the command to run, environment, exposed ports). A container is a running process started from an image, with one thin writable layer on top. Think class and instance: one image, many containers.

*Diagram: One image, many containers: layers are shared and read-only (image layers, registry and containers)*

Each Dockerfile instruction that changes files adds a layer. Layers are content-addressed (named by a SHA-256 hash), so identical layers are stored and downloaded once and shared by every image and container that uses them.

### Names, tags and digests

```
123456789012.dkr.ecr.ap-southeast-2.amazonaws.com/orders-api:1.4.2
└────────── registry ───────────────────────────┘ └ repository ┘ └ tag ┘
```

- A **tag** is a movable label: `latest` and `1.4` can point at different images tomorrow.
- A **digest** (`@sha256:...`) names one exact image forever. Pin digests (or immutable tags) in production.
- An image can be **multi-platform**: one tag with variants for `linux/amd64` and `linux/arm64`, so the same tag runs on Intel servers, Graviton and Apple silicon.

### The commands you use daily

```bash
docker build -t orders-api:dev .          # build from ./Dockerfile
docker images                             # list local images
docker run -d --name api -p 8080:8080 orders-api:dev
docker ps -a                              # running and stopped containers
docker logs -f api                        # follow stdout/stderr
docker exec -it api sh                    # shell inside a running container
docker stop api && docker rm api
docker image history orders-api:dev       # see each layer and its size
docker system df && docker system prune   # disk usage and cleanup
```

### Containers are disposable

Anything written to a container’s writable layer is lost when the container is removed. Treat containers as cattle: configuration comes in through environment variables, data goes to volumes or managed services, logs go to stdout. If a container breaks, replace it rather than repairing it with `docker exec`.

**Interview trap:** “What’s the difference between an image and a container?” — an image is the immutable template (layers + config); a container is a running (or stopped) instance of it with its own writable layer, process, network namespace and lifecycle.

**Connects to:** practice Q1–Q4 below; bank Q1–8.

## Part 2 — Writing Dockerfiles

A good Dockerfile is ordered from least to most frequently changing, so a code change rebuilds in seconds, and it uses multi-stage builds so the final image holds only what runs — no compilers, no source, no test dependencies.

### The instructions

| Instruction | Does | Note |
| --- | --- | --- |
| `FROM` | Base image; starts a stage | Pin a version; name stages with `AS` |
| `WORKDIR` | Sets and creates the working directory | Prefer over `RUN cd` |
| `COPY` | Copies files from the build context | Prefer over `ADD` (which also fetches URLs and extracts archives) |
| `RUN` | Runs a command at build time, creating a layer | Chain related commands; clean up in the same `RUN` |
| `ENV` / `ARG` | Runtime variable / build-time variable | Never put secrets in either: they persist in the image |
| `EXPOSE` | Documents the port | Doesn’t publish it; `-p` does |
| `USER` | Runs later steps and the container as this user | Use a non-root user |
| `ENTRYPOINT` / `CMD` | The executable / its default arguments | Use exec form `["java", "-jar", "app.jar"]` so signals reach your process |
| `HEALTHCHECK` | A command Docker runs to test health | Orchestrators usually use their own probes |

### Layer caching

BuildKit reuses a cached layer until an instruction or the files it copies change; after that, every later layer rebuilds. So copy dependency manifests first, install, then copy source:

```dockerfile
COPY package.json package-lock.json ./   # changes rarely
RUN npm ci                               # cached until the lockfile changes
COPY . .                                 # changes every commit
```

Add a `.dockerignore` (`node_modules`, `target`, `.git`, `.env`, logs) so the build context stays small and secrets never enter it.

### Multi-stage: Spring Boot

```dockerfile
# syntax=docker/dockerfile:1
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
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "org.springframework.boot.loader.launch.JarLauncher"]
```

Spring Boot’s layered jar puts rarely-changing dependencies in their own layers, so a code change ships only the small application layer. `MaxRAMPercentage` sizes the heap from the container’s memory limit. Alternatives: `./mvnw spring-boot:build-image` (Cloud Native Buildpacks, no Dockerfile) or Jib. The Node equivalent is in Part 9 of the [Node.js masterclass](https://claude.ai/artifact/C56QiLi2L99TD4zRaaf12w).

### Choosing a base image

| Base | Size | Trade-off |
| --- | --- | --- |
| `ubuntu`, `debian` | Large | Familiar tools; more packages to patch |
| `*-slim` (Debian) | Medium | Good default; glibc compatibility |
| `alpine` | Small | musl libc can break native modules and change performance |
| Distroless, Chainguard, Docker Hardened Images | Very small | No shell or package manager; fewer CVEs; harder to debug |
| `scratch` | Empty | For static binaries (Go, Rust, GraalVM native) |

### BuildKit features worth knowing

- `RUN --mount=type=cache` keeps Maven/npm caches between builds without baking them into layers.
- `RUN --mount=type=secret,id=npmrc` uses a secret during a build without leaving it in any layer.
- `docker buildx build --platform linux/amd64,linux/arm64 --push` builds multi-platform images.
- `--cache-to` / `--cache-from` share the build cache with CI.

**Interview trap:** “Your image is 1.2 GB and every build reinstalls dependencies. Fix it.” — multi-stage build with a slim runtime base, a `.dockerignore`, and dependency manifests copied before the source so their layer stays cached.

**Connects to:** practice Q5–Q9; bank Q9–20.

## Part 3 — Running containers: lifecycle, ports, config, resources and logs

`docker run` is where an image meets its environment: which ports it exposes, which settings it gets, how much CPU and memory it may use, and what happens when it exits.

```bash
# -p maps host port 8080 to container port 8080 (host:container)
docker run -d \
  --name orders-api \
  -p 8080:8080 \
  -e SPRING_PROFILES_ACTIVE=dev \
  --env-file ./dev.env \
  --memory 512m --cpus 1.0 \
  --restart unless-stopped \
  --read-only --tmpfs /tmp \
  orders-api:1.4.2
```

### Lifecycle and exit codes

A container lives exactly as long as its main process (PID 1). Created → running → (paused) → exited → removed.

| Exit code | Usually means |
| --- | --- |
| 0 | The process finished normally |
| 1 | Application error |
| 125–127 | Docker or the command itself failed (bad flag, command not found) |
| 137 | Killed with SIGKILL — most often out of memory (OOMKilled) or the stop grace period ran out |
| 143 | Terminated by SIGTERM, i.e. a clean stop |

`docker inspect --format '{{.State.OOMKilled}}' orders-api` confirms an out-of-memory kill.

### PID 1 and signals

`docker stop` sends SIGTERM, waits 10 seconds, then SIGKILL. Your process only gets SIGTERM if it is PID 1 and handles it, which fails in two common ways:

- **Shell form** `CMD java -jar app.jar` runs `/bin/sh -c ...`; the shell is PID 1 and doesn’t forward signals. Use exec form.
- **No init**: PID 1 must also reap zombie child processes. Add `--init` (or `tini`) if your app spawns children.

### Configuration

Follow the twelve-factor rule: one image for every environment, configuration through environment variables (Spring maps `SPRING_DATASOURCE_URL` to `spring.datasource.url`). Mount secrets as files or inject them from the platform’s secret store; `docker inspect` shows plain environment variables to anyone with Docker access.

### Resources

Without limits a container can use the whole host. `--memory` is a hard limit (exceed it and the process is killed); `--cpus` throttles. Modern JVMs (Java 10+) and Node read cgroup limits, but set heap sizes explicitly: `-XX:MaxRAMPercentage=75` for Java, `--max-old-space-size` for Node, leaving headroom for non-heap memory.

### Logs and debugging

```bash
docker logs --since 10m -f orders-api     # app must log to stdout/stderr
docker stats                              # live CPU, memory, network per container
docker exec -it orders-api sh             # if the image has a shell
docker debug orders-api                   # Docker Desktop: debug shell even in distroless images
docker inspect orders-api                 # config, mounts, network, state
```

**Interview trap:** “Your container stops with exit code 137 every few hours.” — almost always OOMKilled: the heap plus native memory exceeds the limit. Check `OOMKilled`, then size the heap as a percentage of the limit or raise the limit, and look for a leak.

**Connects to:** practice Q10–Q12; bank Q21–28.

## Part 4 — Storage: volumes and bind mounts

Data written inside a container disappears with it, so anything that must survive goes to a volume (managed by Docker) or a bind mount (a host folder). In production, prefer managed services — RDS, Cloud SQL, S3, GCS — over databases in containers you have to back up yourself.

| Type | Syntax | Lives in | Use for |
| --- | --- | --- | --- |
| Named volume | `-v pgdata:/var/lib/postgresql/data` | Docker-managed area on the host | Database data in local dev, anything persistent |
| Bind mount | `-v "$PWD"/src:/app/src` | A host path you choose | Live-reload of source code in development |
| tmpfs | `--tmpfs /tmp` | Host memory | Scratch space, sensitive temp files, read-only containers |

```bash
docker volume create pgdata
docker run -d --name db -e POSTGRES_PASSWORD=dev -v pgdata:/var/lib/postgresql postgres:18
docker rm -f db                     # container gone
docker run -d --name db -e POSTGRES_PASSWORD=dev -v pgdata:/var/lib/postgresql postgres:18
                                    # data is still there
docker volume ls && docker volume rm pgdata
```

The longer `--mount type=volume,source=pgdata,target=/var/lib/postgresql` syntax is more explicit and errors on typos instead of silently creating a new volume.

From the PostgreSQL 18 image onwards, mount the volume at `/var/lib/postgresql`; older images used `/var/lib/postgresql/data`. Check the image’s documentation for its data path before mounting.

### Gotchas

- **Bind mounts hide image content.** Mounting `./` over `/app` hides the `node_modules` installed in the image; mount a separate anonymous volume at `/app/node_modules` to keep it.
- **File ownership.** A container running as uid 1001 can’t write to a host folder owned by your user; match uids or adjust permissions.
- **Performance on macOS/Windows.** Bind mounts cross the VM boundary; for heavy I/O use named volumes or Docker Desktop’s synchronised file shares.
- **Backups.** A volume is just files: back it up by running a throwaway container that mounts it and archives it (`docker run --rm -v pgdata:/data -v "$PWD":/backup alpine tar czf /backup/pg.tgz /data`), or use the database’s own dump tool.

**Connects to:** practice Q13–Q14; bank Q29–33.

## Part 5 — Networking

Containers on the same user-defined network reach each other by container name through Docker’s built-in DNS; nothing outside reaches a container unless you publish a port. Most “it works on my machine but not in Docker” bugs are `localhost` meaning something different inside a container.

### Network drivers

| Driver | What it gives you | Use for |
| --- | --- | --- |
| `bridge` (user-defined) | Private network on the host; DNS by container name | Default choice for multi-container apps; Compose creates one per project |
| default `bridge` | Same, but no name-based DNS | Avoid; legacy |
| `host` | Container shares the host’s network stack; no isolation, no port mapping | Maximum network performance on Linux |
| `none` | No networking | Batch jobs that must not talk to anything |
| `overlay` | Spans several hosts | Docker Swarm; Kubernetes uses CNI plugins instead |

```bash
docker network create shop
docker run -d --name db --network shop postgres:18
docker run -d --name api --network shop -p 8080:8080 \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://db:5432/shop orders-api:dev
# api reaches the database at host "db"; your laptop reaches api at localhost:8080
```

### localhost inside a container

- `localhost` inside a container is the container itself, not your laptop and not another container.
- To reach another container: use its name (or Compose service name) on a shared network.
- To reach a service on your host from a container: `host.docker.internal` (built into Docker Desktop; on Linux add `--add-host=host.docker.internal:host-gateway`).
- A server inside a container must listen on `0.0.0.0`, not `127.0.0.1`, or published ports can’t reach it. Vite and some dev servers default to localhost-only.

### Publishing ports

`-p 8080:8080` binds on all host interfaces, which on a cloud VM may mean the internet. Use `-p 127.0.0.1:8080:8080` to expose only to the host. Published ports can bypass host firewalls such as `ufw` because Docker writes its own iptables rules — a classic way databases end up publicly exposed.

**Interview trap:** “My API container can’t connect to Postgres at `localhost:5432`, but Postgres is running in another container.” — `localhost` is the API container itself. Put both on one network and use the database container’s name as the host.

**Connects to:** practice Q15–Q17; bank Q34–40.

## Part 6 — Docker Compose for local stacks

Compose describes a multi-container application in one `compose.yaml` file — services, networks, volumes — and starts it with `docker compose up`. It is the standard way to give every developer the same local stack, and to run integration tests against real dependencies.

```yaml
# compose.yaml — React front end, Spring Boot API, Postgres and Redis
services:
  db:
    image: postgres:18
    environment:
      POSTGRES_DB: shop
      POSTGRES_PASSWORD: dev
    volumes:
      - pgdata:/var/lib/postgresql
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
      SPRING_DATASOURCE_USERNAME: postgres
      SPRING_DATASOURCE_PASSWORD: dev
      SPRING_DATA_REDIS_HOST: cache
    ports:
      - "8080:8080"
    depends_on:
      db:
        condition: service_healthy   # wait for a healthy database, not just a started one
      cache:
        condition: service_started

  web:
    build: ./web
    ports:
      - "5173:5173"
    develop:
      watch:
        - action: sync              # copy edited files into the container for hot reload
          path: ./web/src
          target: /app/src

volumes:
  pgdata:
```

### Commands

```bash
docker compose up -d --build      # build and start everything
docker compose watch              # start and sync file changes
docker compose logs -f api
docker compose exec db psql -U postgres shop
docker compose ps
docker compose down               # stop and remove containers and network
docker compose down -v            # …and delete volumes (wipes the database)
```

### Patterns

- **Service names are hostnames.** `db`, `cache` and `api` resolve on the project’s network.
- **`depends_on` controls start order only.** Without `condition: service_healthy` the API can start before Postgres accepts connections; the app should retry anyway.
- **Override files and profiles:** `compose.override.yaml` is merged automatically for local tweaks; `profiles: [debug]` keeps optional services (pgAdmin, a mail catcher) off unless asked for.
- **Secrets:** keep real values in an untracked `.env` file, which Compose reads for `${VARIABLE}` substitution.
- **Spring Boot integration:** `spring-boot-docker-compose` can start the stack and wire connection details automatically when you run the app; Testcontainers does the same for tests.

### Compose vs Kubernetes

Compose runs containers on one machine and is ideal for development, CI and small single-server deployments. It has no multi-node scheduling, rolling updates or self-healing across hosts — that is what Kubernetes, ECS and Cloud Run provide.

**Connects to:** practice Q18–Q20; bank Q41–47.

## Part 7 — Security and image hygiene

Containers share the host kernel, so container security is about shrinking what an attacker gets if your app is compromised: fewer packages, no root, no extra privileges, no secrets baked into layers, and images you scan and rebuild regularly.

### The checklist

| Practice | Why | How |
| --- | --- | --- |
| Run as non-root | Root in a container is root on the kernel’s view of files it can reach | `USER app` in the Dockerfile; `runAsNonRoot` in Kubernetes |
| Minimal base image | Fewer packages = fewer CVEs and tools for an attacker | Slim, distroless, Chainguard or Docker Hardened Images |
| No secrets in images | Every layer can be extracted, even “deleted” files | BuildKit `--mount=type=secret`; inject at runtime |
| Pin versions | Reproducible builds; no surprise upgrades | Specific tags or `@sha256` digests; Renovate to update |
| Scan images | Know which CVEs you ship | Docker Scout, Trivy, Grype, ECR / Artifact Registry scanning, in CI |
| Read-only root filesystem | Malware can’t write to disk | `--read-only` plus `--tmpfs /tmp` |
| Drop capabilities | Remove kernel privileges the app doesn’t need | `--cap-drop ALL`; never `--privileged` |
| No Docker socket mounts | `/var/run/docker.sock` inside a container = root on the host | Use rootless build tools in CI |
| Sign and attest | Prove where an image came from | Cosign signatures, SBOMs (`docker buildx --sbom`), provenance attestations |
| Rebuild often | Base images get patched | Scheduled CI rebuilds, not just on code changes |

### Secrets: what not to do

```dockerfile
# BAD: build args used in RUN are recorded in the image metadata, so `docker history` can show the token
ARG NPM_TOKEN
RUN echo "//registry.npmjs.org/:_authToken=${NPM_TOKEN}" > .npmrc && npm ci && rm .npmrc

# GOOD: the secret is mounted for this step only and never written to a layer
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci
```

Build with `docker build --secret id=npmrc,src=$HOME/.npmrc .`

### Rootless and alternatives

The Docker daemon traditionally runs as root, so access to it equals root on the host. Rootless mode, Podman, and in-cluster builders such as BuildKit rootless or Kaniko reduce that risk in CI.

**Interview trap:** “I removed the secret in a later `RUN` step, so it’s gone, right?” — no. Each layer is stored separately; anyone with the image can read the earlier layer with `docker history` or by extracting it. Rotate the secret and rebuild with a secret mount.

**Connects to:** practice Q21–Q23; bank Q48–54.

## Part 8 — Registries, CI and the path to production

The production flow is: CI builds the image once, tags it with the commit SHA, scans it, pushes it to a registry, and every environment deploys that same image with different configuration. Rebuilding per environment breaks the guarantee that what you tested is what you ship.

### Registries

| Registry | Notes |
| --- | --- |
| Docker Hub | Public images; anonymous and free-tier pulls are rate-limited, so mirror base images for CI |
| Amazon ECR | Private, IAM-authenticated, scan on push, lifecycle rules to delete old images |
| Google Artifact Registry | Private, IAM-authenticated, vulnerability scanning; replaces Container Registry |
| GitHub Container Registry (ghcr.io) | Convenient with GitHub Actions; free for public images |

### A GitHub Actions pipeline

```yaml
name: build
on: { push: { branches: [main] } }
permissions: { id-token: write, contents: read }    # OIDC to the cloud: no long-lived keys
jobs:
  image:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: aws-actions/configure-aws-credentials@v4
        with: { role-to-assume: arn:aws:iam::123456789012:role/ci, aws-region: ap-southeast-2 }
      - uses: aws-actions/amazon-ecr-login@v2
      - uses: docker/setup-buildx-action@v3
      - uses: docker/build-push-action@v6
        with:
          push: true
          tags: 123456789012.dkr.ecr.ap-southeast-2.amazonaws.com/orders-api:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
      # then: scan, run integration tests, update the deployment (ECS, Cloud Run, Kubernetes manifests)
```

Check the action versions in their repositories when you set this up; they move faster than this doc.

### Tagging strategy

- Tag every build with the git SHA (immutable, traceable to a commit).
- Add a semantic version tag on releases (`1.4.2`).
- Avoid deploying `latest`: you can’t tell what’s running, and rollbacks are guesswork.
- Turn on tag immutability in ECR or Artifact Registry so a tag can’t be overwritten.

### Where containers run next

| Platform | You manage | Fits |
| --- | --- | --- |
| A VM with Docker Compose | The VM, patching, restarts | Side projects, demos |
| Google Cloud Run, Amazon ECS Express Mode | Almost nothing; scale to zero (Cloud Run) | Stateless HTTP services on a budget |
| AWS ECS on Fargate | Task definitions, networking | Teams on AWS wanting containers without Kubernetes |
| Kubernetes (EKS, GKE, AKS) | Manifests, cluster add-ons | Many services, platform teams, portability |

The [Kubernetes masterclass](https://claude.ai/artifact/Tg5ZTkuEeynepZKfjqsuLF) continues from here, and the AWS and GCP masterclasses show the cheapest way to run one of these images.

**Connects to:** practice Q24–Q25; bank Q55–60.

## Interview playbook

Docker questions for developer roles are practical: explain what a container is, critique or write a Dockerfile, debug a container that won’t start or keeps dying, and describe how an image gets from a commit to production.

- **Dockerfile review:** walk top to bottom naming base image, layer order, multi-stage, `.dockerignore`, non-root user, exec-form entrypoint, no secrets.
- **Debugging order:** `docker ps -a` (exit code) → `docker logs` → `docker inspect` (OOMKilled, env, mounts) → `docker exec` or `docker debug` → reproduce locally with the same image tag.
- **Explain the why:** containers give reproducible environments and density; they don’t give strong isolation or persistence for free.
- **Your own story:** say how you have actually containerised a Spring Boot or Node service and deployed it. Use only real experience.

## Practice questions

- Q1. Container vs virtual machine?

  A container is an isolated process sharing the host kernel (namespaces + cgroups); a VM runs a full guest OS on a hypervisor. Containers are lighter and faster; VMs isolate more strongly. (Intro, Part 1)
- Q2. Image vs container?

  Image: immutable layered template. Container: a running instance with its own writable layer. (Part 1)
- Q3. What are image layers and why do they matter?

  Read-only, content-addressed filesystem diffs, one per file-changing instruction; shared between images and cached between builds. (Part 1)
- Q4. Tag vs digest?

  A tag is a mutable label; a digest identifies exact content. Pin digests or immutable tags in production. (Part 1)
- Q5. How does build caching work and how do you order instructions?

  A layer is reused until its instruction or inputs change; everything after rebuilds. Copy manifests and install deps before copying source. (Part 2)
- Q6. What is a multi-stage build?

  Several FROM stages; build in a full image, copy only artefacts into a small runtime image. (Part 2)
- Q7. CMD vs ENTRYPOINT? Shell vs exec form?

  ENTRYPOINT is the executable, CMD default args (overridable). Exec form runs your process as PID 1 so it receives signals. (Part 2, Part 3)
- Q8. COPY vs ADD?

  COPY copies local files; ADD also fetches URLs and unpacks archives. Prefer COPY. (Part 2)
- Q9. How do you shrink an image?

  Multi-stage, slim or distroless base, .dockerignore, fewer layers of junk, clean package caches in the same RUN. (Part 2)
- Q10. What does exit code 137 mean?

  SIGKILL — usually OOMKilled or the stop timeout expired. (Part 3)
- Q11. Why might a container ignore docker stop for 10 seconds?

  It didn’t handle SIGTERM — shell-form CMD, or the app has no handler — so Docker sent SIGKILL after the timeout. (Part 3)
- Q12. How should configuration reach a container?

  Environment variables and mounted files at runtime; one image for all environments. (Part 3)
- Q13. Volume vs bind mount?

  Volumes are Docker-managed, portable and best for data; bind mounts map a host path, best for live-editing code. (Part 4)
- Q14. Why not run your production database in a container on a VM?

  You own backups, failover, patching and storage durability; managed databases do it for you. Fine for dev and tests. (Part 4)
- Q15. How do containers find each other?

  By name through Docker’s DNS on a shared user-defined network. (Part 5)
- Q16. Why can't my container reach a service on localhost?

  localhost is the container itself. Use the service name, or host.docker.internal for the host. (Part 5)
- Q17. EXPOSE vs -p?

  EXPOSE documents a port; -p actually publishes it on the host. (Part 5)
- Q18. What is Docker Compose for?

  Defining and running a multi-container app on one host — local development, CI, small deployments. (Part 6)
- Q19. Does depends\_on wait for the database to be ready?

  Only with condition: service\_healthy and a healthcheck; otherwise only start order. Apps should retry anyway. (Part 6)
- Q20. Compose vs Kubernetes?

  Compose: one machine, simple. Kubernetes: multi-node scheduling, self-healing, rolling updates, scaling. (Part 6)
- Q21. Why run containers as non-root?

  Limits damage if the app is compromised or a kernel bug allows escape. (Part 7)
- Q22. How do you use a secret during a build safely?

  BuildKit secret mounts; never ARG/ENV or COPY then delete. (Part 7)
- Q23. How do you keep images free of known vulnerabilities?

  Minimal bases, scanning in CI and the registry, pinned versions with automated updates, regular rebuilds. (Part 7)
- Q24. Why build once and promote the same image?

  What you tested is exactly what you ship; only config differs between environments. (Part 8)
- Q25. How should CI authenticate to a cloud registry?

  Short-lived OIDC credentials (e.g. GitHub Actions to an IAM role), not stored access keys. (Part 8)

## Cheat sheet

| Topic | Remember |
| --- | --- |
| Container | isolated process: namespaces + cgroups + layered filesystem |
| Dockerfile order | base → deps manifests → install → source → build |
| Final image | multi-stage, slim, non-root, exec-form entrypoint |
| Exit codes | 0 ok · 1 app error · 137 killed/OOM · 143 SIGTERM |
| Data | volumes for data; bind mounts for dev code; managed DBs in prod |
| Networking | same network + service name; localhost = the container itself |
| Compose | healthchecks + `service_healthy`; `down -v` wipes data |
| Security | no secrets in layers, scan, pin, drop caps, read-only rootfs |
| Delivery | build once, tag with SHA, push, promote the same image |
