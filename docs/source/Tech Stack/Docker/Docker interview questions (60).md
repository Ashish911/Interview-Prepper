# Docker interview questions (60)

Dec 21, 2026 · @Ashish Dongol

Source Document for the Questions of the Docker Module (Tech Stack → Docker), beside `Docker masterclass.md` (ADR-0001). Each Topic’s Questions draw on the range its masterclass part names.

## How to use this bank

60 Docker questions tagged **B**, **I** or **A**, each ending with the [Docker masterclass](https://claude.ai/artifact/GLdpkYWXzCqv7aaTEUuQpP) part that answers it. Q1–8 cover Part 1, Q9–20 Part 2, Q21–28 Part 3, Q29–33 Part 4, Q34–40 Part 5, Q41–47 Part 6, Q48–54 Part 7, Q55–60 Part 8.

## Containers, images and Dockerfiles (Q1–20)

- Q1 · B · What is a container?

  A process isolated by kernel namespaces and limited by cgroups, started from an image. → Intro, Part 1
- Q2 · B · Container vs VM?

  Containers share the host kernel and start in milliseconds; VMs run a full guest OS with stronger isolation. → Intro
- Q3 · B · Image vs container?

  Image: read-only layered template. Container: a running instance with its own writable layer. → Part 1
- Q4 · B · What are layers?

  Content-addressed filesystem diffs created by Dockerfile instructions, shared and cached. → Part 1
- Q5 · I · Tag vs digest?

  Tags are mutable labels; digests (sha256) identify exact content. → Part 1
- Q6 · I · What is a multi-platform image?

  One tag with variants for amd64 and arm64, built with buildx. → Parts 1, 2
- Q7 · I · What are namespaces and cgroups?

  Namespaces isolate what a process sees (pid, net, mnt...); cgroups cap CPU, memory and I/O. → Intro
- Q8 · I · What are OCI, containerd and runc?

  OCI: open image and runtime standards. containerd manages containers; runc creates them. Kubernetes uses containerd directly. → Intro
- Q9 · B · What does each of FROM, WORKDIR, COPY, RUN, CMD do?

  Base image; working directory; copy files; run a build command (new layer); default command. → Part 2
- Q10 · B · CMD vs ENTRYPOINT?

  ENTRYPOINT is the executable; CMD supplies default arguments that docker run can override. → Part 2
- Q11 · I · Shell form vs exec form?

  Exec form runs your binary as PID 1 so it receives signals; shell form wraps it in /bin/sh. → Parts 2, 3
- Q12 · B · COPY vs ADD?

  COPY copies local files; ADD also fetches URLs and extracts archives. Prefer COPY. → Part 2
- Q13 · I · ARG vs ENV?

  ARG exists at build time; ENV persists into the image and runtime. Neither is for secrets. → Parts 2, 7
- Q14 · I · How does layer caching work?

  A layer is reused until its instruction or inputs change; everything after it rebuilds. → Part 2
- Q15 · I · How should a Node or Maven Dockerfile be ordered for caching?

  Copy dependency manifests, install, then copy source and build. → Part 2
- Q16 · B · What is .dockerignore for?

  Keeping node\_modules, target, .git and secrets out of the build context. → Part 2
- Q17 · I · What is a multi-stage build and why use it?

  Build in a full image, copy only artefacts into a slim runtime image: smaller, safer images. → Part 2
- Q18 · I · How do you containerise a Spring Boot app well?

  Multi-stage with a JRE base, layered jar extraction, non-root user, MaxRAMPercentage; or buildpacks/Jib. → Part 2
- Q19 · I · Alpine vs slim vs distroless?

  Alpine: tiny but musl libc. Slim: glibc, small. Distroless: no shell, fewest CVEs, harder to debug. → Part 2
- Q20 · A · What do BuildKit cache and secret mounts do?

  Cache mounts keep package caches between builds without baking them in; secret mounts expose secrets to one step without leaving them in a layer. → Parts 2, 7

## Running, storage and networking (Q21–40)

- Q21 · B · What do -d, -p, -e and --name do on docker run?

  Detach; publish host:container port; set an env var; name the container. → Part 3
- Q22 · B · How long does a container live?

  As long as its main process (PID 1). → Part 3
- Q23 · I · What do exit codes 0, 1, 137 and 143 mean?

  Success; app error; SIGKILL (often OOM); SIGTERM clean stop. → Part 3
- Q24 · I · How does docker stop work?

  SIGTERM, wait 10 seconds by default, then SIGKILL. → Part 3
- Q25 · I · Why add --init or tini?

  PID 1 must forward signals and reap zombie processes; most apps don’t, an init does. → Part 3
- Q26 · I · What happens when a container exceeds --memory?

  The kernel kills it (OOMKilled, exit 137); --cpus only throttles. → Part 3
- Q27 · I · How do you size the JVM heap in a container?

  -XX:MaxRAMPercentage (e.g. 75) relative to the container limit, leaving room for non-heap memory. → Parts 2, 3
- Q28 · B · How do you debug a running or crashed container?

  docker ps -a, logs, inspect (OOMKilled, env, mounts), exec or docker debug, stats. → Part 3
- Q29 · B · Where does data written inside a container go?

  The writable layer, deleted with the container. → Parts 1, 4
- Q30 · B · Volume vs bind mount vs tmpfs?

  Docker-managed persistent storage; a host path (dev code); in-memory scratch. → Part 4
- Q31 · I · Why does a bind mount over /app break node\_modules?

  The mount hides the image’s directory; add an anonymous volume at /app/node\_modules. → Part 4
- Q32 · I · How do you back up a volume?

  A throwaway container mounting it and archiving, or the database’s dump tool. → Part 4
- Q33 · I · Should production databases run in Docker on a VM?

  Usually not: you own backups, HA and patching; managed databases handle them. → Part 4
- Q34 · B · How do two containers talk to each other?

  On a shared user-defined network, by container or service name. → Part 5
- Q35 · B · What does localhost mean inside a container?

  The container itself. → Part 5
- Q36 · I · How does a container reach a service on the host?

  host.docker.internal (add host-gateway on Linux). → Part 5
- Q37 · I · Why must a server listen on 0.0.0.0 in a container?

  127.0.0.1 accepts only connections from inside the container, so published ports can’t reach it. → Part 5
- Q38 · I · EXPOSE vs -p?

  EXPOSE documents; -p publishes. → Part 5
- Q39 · I · Name the network drivers.

  bridge (user-defined preferred), host, none, overlay. → Part 5
- Q40 · A · Why can published ports bypass a host firewall?

  Docker writes its own iptables rules; bind to 127.0.0.1 or filter in the DOCKER-USER chain. → Part 5

## Compose, security and delivery (Q41–60)

- Q41 · B · What is Docker Compose?

  A YAML definition of a multi-container app on one host, started with docker compose up. → Part 6
- Q42 · B · How do Compose services find each other?

  By service name on the project’s default network. → Part 6
- Q43 · I · Does depends\_on wait until a database is ready?

  Only with a healthcheck and condition: service\_healthy; otherwise start order only. → Part 6
- Q44 · I · docker compose down vs down -v?

  down removes containers and network; -v also deletes named volumes (your data). → Part 6
- Q45 · I · What are override files and profiles?

  compose.override.yaml merges local tweaks; profiles keep optional services off unless requested. → Part 6
- Q46 · I · What does compose watch do?

  Syncs or rebuilds on file changes for fast local development. → Part 6
- Q47 · I · Compose vs Kubernetes?

  Compose: one host, simple. Kubernetes: multi-node scheduling, self-healing, rolling updates, scaling. → Part 6
- Q48 · B · Why run containers as non-root?

  Limits damage from a compromised app or a container escape. → Part 7
- Q49 · I · Why is deleting a secret in a later layer not enough?

  Earlier layers still contain it and can be extracted. Rotate it and use secret mounts. → Part 7
- Q50 · I · How do you scan images for vulnerabilities?

  Docker Scout, Trivy or Grype in CI, plus registry scanning; fail builds on critical CVEs. → Part 7
- Q51 · I · What do --read-only and --cap-drop ALL do?

  Read-only root filesystem (with tmpfs for scratch); remove kernel capabilities the app doesn’t need. → Part 7
- Q52 · A · Why is mounting docker.sock dangerous?

  Control of the Docker daemon equals root on the host. → Part 7
- Q53 · A · What are image signing and SBOMs?

  Signatures (Cosign) prove origin; SBOMs list components so you can find affected images when a CVE appears. → Part 7
- Q54 · A · What is rootless Docker?

  Running the daemon and containers without host root, reducing the impact of escapes. → Part 7
- Q55 · B · Why build once and promote the same image?

  What was tested is what ships; only configuration differs per environment. → Part 8
- Q56 · B · Why not deploy :latest?

  You can’t tell what’s running and rollbacks are guesswork; tag with the git SHA. → Part 8
- Q57 · I · Compare Docker Hub, ECR, Artifact Registry and GHCR.

  Public hub with rate limits; private IAM-integrated cloud registries with scanning; GitHub-integrated registry. → Part 8
- Q58 · I · How should CI authenticate to a registry?

  OIDC federation to a cloud role, not stored keys. → Part 8
- Q59 · I · How do you speed up image builds in CI?

  BuildKit cache export/import (type=gha or registry), layer ordering, small contexts. → Parts 2, 8
- Q60 · A · Where can a container run after CI, and how do you choose?

  VM + Compose, Cloud Run / ECS Express Mode, ECS Fargate, Kubernetes; choose by team size, number of services and budget. → Part 8
