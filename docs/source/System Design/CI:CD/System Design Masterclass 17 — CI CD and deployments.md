# System Design Masterclass 17 — CI/CD and deployments

Dec 17, 2026 · @Ashish Dongol

Source Document for the CI/CD and Deployments Module (System Design → CI/CD and Deployments). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: The Pipeline and CI, Deployment Strategies, Feature Flags, Migrations and Rollback, and Infrastructure as Code and GitOps (with the interview playbook).

## The pipeline

CI/CD turns every merged change into a tested, versioned artefact and moves it to production through automated, repeatable steps. The goal is small, frequent, low-risk releases instead of big, scary ones.

**CI vs CD vs CD**

- **Continuous integration:** every change is merged to main often and automatically built and tested.
- **Continuous delivery:** every passing build is *releasable*; a person decides when to push to production.
- **Continuous deployment:** every passing build goes to production automatically.

```mermaid
flowchart LR
    PR[Pull request] --> CI[Build + unit tests\nlint, SAST, dependency scan]
    CI --> M[Merge to main]
    M --> A[Build artefact once\ncontainer image, signed + tagged with git SHA]
    A --> ST[Deploy to staging\nintegration, contract, E2E, smoke]
    ST --> G{Gate\nauto or approval}
    G --> C[Canary in production]
    C -->|metrics healthy| P[Full rollout]
    C -->|SLO regression| R[Automatic rollback]
```

**Build once, promote everywhere.** The exact same artefact (image digest) moves from staging to production. Only configuration differs. Rebuilding per environment means production runs something you never tested.

**DORA metrics measure delivery performance:** deployment frequency, lead time for changes, change failure rate, and time to restore service. Elite teams deploy on demand, many times a day, with low failure rates, because small changes are easier to verify and undo.

## Continuous integration

CI only works if it’s fast and trusted. Aim for feedback on a pull request in under about 10 minutes, keep main always green, and treat a broken build as the team’s top priority.

**Practices**

- **Trunk-based development:** short-lived branches (hours to a day or two) merged into main, instead of long-running feature branches that produce painful merges. Unfinished features hide behind flags.
- **Required checks before merge:** build, tests, lint and formatting, type checks, security scans, and code review.
- **Fast pipelines:** cache dependencies (Maven/Gradle, npm), run test suites in parallel, run only affected modules in monorepos (Nx, Gradle build cache, Turborepo), and push slow suites to after merge.
- **Reproducible builds:** pinned dependency versions and lockfiles, build containers, no “works on my machine”.
- **Supply-chain security:** generate an SBOM, scan dependencies and images, sign artefacts (Sigstore cosign), and use OIDC from CI to the cloud instead of stored keys.

**A minimal GitHub Actions workflow for a Spring Boot service**

```yaml
name: ci
on: [pull_request, push]
permissions: { contents: read, id-token: write }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: '21', cache: maven }
      - run: ./mvnw -B verify          # unit + Testcontainers integration tests
      - uses: aws-actions/configure-aws-credentials@v4
        if: github.ref == 'refs/heads/main'
        with: { role-to-assume: arn:aws:iam::123456789012:role/ci-deploy, aws-region: ap-southeast-2 }
      - run: ./scripts/build-and-push-image.sh ${{ github.sha }}
        if: github.ref == 'refs/heads/main'
```

Other CI systems: GitLab CI, Jenkins, CircleCI, Buildkite, AWS CodePipeline/CodeBuild.

## Deployment strategies

The strategy decides how much of your traffic is exposed to a bad release, and how fast you can undo it. Canary with automated analysis is the gold standard for services; blue/green suits cases that need an instant, all-at-once switch.

| Strategy | How it works | Rollback | Cost | Risk exposure |
| --- | --- | --- | --- | --- |
| Recreate | Stop old, start new | Redeploy old | Lowest | Downtime; everyone affected |
| Rolling | Replace instances in batches | Roll forward/back in batches (minutes) | Low | Mixed versions live at once; gradual |
| Blue/green | Full new environment; switch the load balancer or DNS | Instant switch back | Double capacity during the switch | Everyone at once after the switch |
| Canary | Small % of traffic to new version, increased in steps | Shift traffic back (seconds) | Low | Only the canary share |
| Shadow | New version gets copied traffic, responses discarded | Nothing to roll back | Extra capacity | None to users |

**Canary done properly**

1. Deploy the new version alongside the old one.
2. Route 1–5% of traffic to it (ALB weighted target groups, a service mesh, Argo Rollouts, Flagger, AWS CodeDeploy, Lambda alias weights).
3. Compare canary vs baseline automatically: error rate, p99 latency, saturation, key business metrics.
4. Step up (5% → 25% → 50% → 100%) with bake time between steps.
5. Roll back automatically if any guardrail is breached.

**Mixed versions are live together** during rolling and canary deploys. APIs, events and database schemas must be backward and forward compatible across one version. That’s the main constraint the strategy places on your code.

**Deploy in waves across regions and cells:** one AZ or cell first, then one region, then the rest. A bad change hits the smallest possible blast radius first.

## Feature flags, migrations and rollback

Separating *deploy* (code reaches production) from *release* (users see the feature) is the single biggest lever for safe delivery. Feature flags do it for code; expand-and-contract does it for database schemas.

**Feature flags**

- **Release flags:** hide unfinished work; remove them soon after launch.
- **Ops flags / kill switches:** turn off an expensive feature under load.
- **Experiment flags:** A/B tests.
- **Permission flags:** enable features per customer or plan.
- Tools: LaunchDarkly, Unleash, Flagsmith, AWS AppConfig, OpenFeature as a vendor-neutral API.
- Hygiene: give each flag an owner and an expiry date, and delete stale flags. Old flags become hidden branches nobody tests.

**Zero-downtime database migrations (expand and contract)**

1. **Expand:** add the new column or table, nullable or with a default. Old code ignores it.
2. **Dual write:** deploy code that writes both old and new.
3. **Backfill** existing rows in small batches.
4. **Switch reads** to the new column, behind a flag.
5. **Contract:** stop writing the old column, and drop it in a later release.

Never rename or drop a column in the same release as the code change, because the old version is still running during the rollout. Run migrations with Flyway or Liquibase as a separate pipeline step, and beware of long locks (add indexes concurrently in Postgres).

**Rollback vs roll forward**

- Code: keep the previous artefact ready; rollback should be one click or automatic.
- Data and schema changes are often not reversible, which is why expand and contract keeps every step backward compatible.
- If a fix is small and well understood, rolling forward can be faster, but have a rollback ready regardless.
- Practise rollbacks. A rollback path that has never been used is likely broken.

## Infrastructure as code and GitOps

Infrastructure should be versioned, reviewed and deployed like application code. Then every environment can be recreated, every change is in Git history, and drift between environments disappears.

**Infrastructure as code tools**

| Tool | Style | Notes |
| --- | --- | --- |
| Terraform / OpenTofu | Declarative HCL, multi-cloud | Remote state (S3 + locking), plan before apply |
| AWS CDK | Real languages (TypeScript, Java) generating CloudFormation | Good fit for developers who prefer code |
| AWS CloudFormation / SAM | Declarative YAML/JSON | Native AWS; SAM for serverless |
| Pulumi | Real languages, multi-cloud | Similar idea to CDK |
| Helm / Kustomize | Kubernetes manifests | Package and customise app deployments |

**Practices:** small modules per concern, separate state per environment, `plan` output reviewed in the pull request, policy checks (OPA, Checkov, tfsec) in CI, and no manual console changes in production.

**GitOps.** The desired state of each environment lives in a Git repo. An in-cluster agent (Argo CD or Flux) continuously compares the cluster with Git and reconciles any difference. Deploying is a pull request that bumps an image tag; rolling back is a revert. You get an audit trail, drift correction and no CI credentials reaching into production.

**Environments and promotion.** Keep environments as similar as possible (same IaC, different sizes and config). Use ephemeral preview environments per pull request where affordable. Promote by changing the version referenced in each environment’s config, not by rebuilding.

## Interview playbook and cheat sheet

If asked “how would you deploy this?”, answer with the pipeline (build once, test in layers), the strategy (canary with automatic rollback), and the compatibility rules (expand and contract, backward-compatible APIs) that make it safe.

**Questions to practise**

- [ ] Design a CI/CD pipeline for 40 microservices owned by 8 teams.
- [ ] Blue/green vs canary: when would you choose each?
- [ ] How do you rename a column on a busy table with zero downtime?
- [ ] A deploy raised p99 latency by 40% in one region. What should have caught it, and what happens next?
- [ ] Feature flags: benefits and risks?
- [ ] How do you give CI access to AWS without storing access keys?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Fast feedback | Trunk-based dev, cached and parallel CI under \~10 min |
| Same thing everywhere | Build once, promote the signed image digest |
| Safe release | Canary + automated analysis + auto-rollback |
| Instant switch | Blue/green |
| Decouple deploy from release | Feature flags |
| Schema changes | Expand and contract, Flyway/Liquibase |
| Infrastructure | Terraform / CDK, reviewed plans |
| Kubernetes delivery | GitOps with Argo CD / Flux |
| Cloud credentials in CI | OIDC federation to an IAM role |
| Measure delivery | DORA metrics |
