# GCP on a small budget masterclass

Dec 21, 2026 · @Ashish Dongol

Source Document for the GCP Module (Tech Stack → GCP). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Parts 1–5 each have a Topic of their own, in order; the opening’s AWS-to-GCP map and free tier join Part 1’s. The closing “Interview playbook” joins the last Topic, Part 5’s. Its companion, `GCP on a budget interview questions (40).md`, is the Module’s other Source Document: the Topics’ Questions draw on it. The playbook’s “Your own story” prompt, if any, stays out of the site.

## How to use this masterclass

Google Cloud is often the cheapest place to run a container on a hobby budget, because Cloud Run scales to zero and has a generous always-free allowance. This budget masterclass mirrors the [AWS one](https://claude.ai/artifact/2LJNWSpAdo51HmSuf5w2M8): free credits, safe setup, the services worth learning and their prices, three architectures, the cost traps, and deployment.

Prices are approximate US-dollar list prices for low-cost (Tier 1) US regions; Sydney (australia-southeast1) and Melbourne (australia-southeast2) cost more, and the Compute Engine and Cloud Storage free tiers only apply in three US regions. Confirm in the [Google Cloud pricing calculator](https://cloud.google.com/products/calculator) before building.

The companion [GCP on a budget interview questions (40)](https://claude.ai/artifact/EsiiPXLGr85E2bDjDJSXvo) maps each question to a part here.

### GCP for an AWS person

| AWS | Google Cloud | Difference worth knowing |
| --- | --- | --- |
| Account | Project (inside an optional organisation) | Projects are the unit of billing, IAM and cleanup: delete the project and everything in it goes |
| IAM users and roles | Google accounts, service accounts, IAM roles on resources | Permissions are granted on the project or resource, inherited down |
| Lambda | Cloud Run functions | Now built on Cloud Run |
| Fargate / ECS Express Mode | Cloud Run | Scales to zero, HTTPS URL included, no load balancer needed |
| EKS | GKE (Autopilot or Standard) | One zonal or Autopilot cluster’s management fee is covered by the free tier |
| RDS | Cloud SQL | No free tier |
| DynamoDB | Firestore (or Bigtable at scale) | Firestore has a daily free quota |
| S3 / CloudFront | Cloud Storage / Cloud CDN, Firebase Hosting |  |
| SQS / SNS | Pub/Sub, Cloud Tasks |  |
| Secrets Manager | Secret Manager |  |
| CloudWatch | Cloud Logging and Monitoring | 50 GiB of logs per project per month free |
| ECR | Artifact Registry | 0.5 GB free |
| CodeBuild | Cloud Build | 2,500 build-minutes per month free |

### Free Trial and Free Tier

- **Free Trial:** US$300 credit valid for 90 days for new customers. You are not billed during the trial; when it ends, resources stop unless you upgrade to a paid account.
- **Free Tier:** always-free monthly allowances with no end date (Google can change them with 30 days’ notice). The limits that matter for a full-stack app:

| Service | Free each month |
| --- | --- |
| Cloud Run (request-based billing) | 2 million requests, 180,000 vCPU-seconds, 360,000 GiB-seconds |
| Cloud Run functions | 2 million invocations, 400,000 GB-seconds, 200,000 GHz-seconds |
| Firestore | 1 GiB storage; 50,000 reads, 20,000 writes and 20,000 deletes per day |
| Compute Engine | One e2-micro VM and 30 GB standard disk in us-west1, us-central1 or us-east1 |
| Cloud Storage | 5 GB-months regional storage in those three US regions |
| Artifact Registry | 0.5 GB storage |
| Cloud Build | 2,500 build-minutes |
| Secret Manager | 6 active secret versions, 10,000 accesses |
| Pub/Sub | 10 GiB of messages |
| BigQuery | 1 TiB of queries, 10 GiB storage |

Source: [Google Cloud free features](https://docs.cloud.google.com/free/docs/free-cloud-features), checked December 2026.

## Part 1 — Set up safely: projects, IAM, budgets

On Google Cloud the project is your safety net: one project per app or experiment keeps billing, permissions and cleanup separate, and deleting a project removes everything inside it. Combine that with budgets and no service-account keys, and a learning account stays safe.

### The checklist

1. **Secure your Google account** with 2-step verification or a passkey.
2. **Create a project per app** (`orders-demo-dev`). Label resources (`project=orders-demo`) so billing reports can group them.
3. **Create a budget** in Billing → Budgets & alerts: e.g. US$10 a month with email alerts at 50%, 90% and 100% of actual and of forecast spend.
4. **Know that budgets don’t stop spending.** To enforce a hard cap, connect the budget to a Pub/Sub topic and a small Cloud Run function that disables billing on the project when the threshold is hit (Google documents this pattern). It shuts everything down, so use it only on learning projects.
5. **Don’t create service-account keys.** Use your own credentials locally (`gcloud auth application-default login`), attached service accounts on Cloud Run and VMs, and Workload Identity Federation for GitHub Actions (Part 5). Many organisations block key creation by policy.
6. **Grant predefined roles narrowly** (`roles/run.developer`, `roles/storage.objectViewer`) rather than Owner or Editor.
7. **Enable only the APIs you use**; each service must be enabled per project, which also limits what can be created by mistake.

### Quotas as guard rails

Projects have quotas (vCPUs per region, GPUs, and so on). On a personal project you can lower some quotas below the default, which caps how much can be created even if a credential leaks.

### Cleaning up

```bash
gcloud projects list
gcloud billing projects describe orders-demo-dev    # is billing enabled?
gcloud projects delete orders-demo-dev             # shut down; recoverable for about 30 days
```

**Connects to:** practice Q1–Q3 below; bank Q1–6.

## Part 2 — The services that matter and what they cost

Cloud Run is the centre of a budget GCP setup: your Docker image, an HTTPS URL, scaling to zero, and a free tier that covers a portfolio app. The expensive pieces are the ones that run all the time — Cloud SQL, load balancers, VMs outside the free regions, and minimum instances.

Approximate Tier 1 list prices, December 2026; Australian regions cost more. Check the calculator.

### Compute

| Service | Bills by | Rough cost for a small app | Notes |
| --- | --- | --- | --- |
| Cloud Run services (request-based) | vCPU-seconds and GiB-seconds while handling requests, plus requests | Usually $0 inside the free tier | Scales to zero; cold starts of a few seconds for a JVM; up to 1,000 concurrent requests per instance |
| Cloud Run with min instances = 1 | Idle instances still billed (at a lower idle rate) | Roughly $10–30/month depending on size | Removes cold starts; only if needed |
| Cloud Run jobs | Task runtime | Cents for occasional batch jobs | Cron via Cloud Scheduler (3 jobs free per billing account) |
| Cloud Run functions | Invocations + compute | Usually $0 inside the free tier | For small event handlers |
| Compute Engine e2-micro | Free in three US regions | $0 for one VM, then \~$6–8/month | Shared vCPU, 1 GB RAM: enough for a tiny Compose stack without Java |
| GKE Autopilot | Pod resource requests (cluster fee covered for one cluster) | From tens of dollars a month | Learn Kubernetes here only with credits |

### Data

| Service | Bills by | Rough cost | Notes |
| --- | --- | --- | --- |
| Firestore | Operations + storage | $0 inside the daily free quota | Document database; good with Cloud Run and React; offline sync via Firebase SDKs |
| Cloud SQL for PostgreSQL | Instance-hour + storage | Smallest shared-core instance \~$8–10/month + storage | No free tier; stop the instance when idle; HA doubles the cost |
| Neon or Supabase (outside GCP) | Usage | Free tiers available | Serverless Postgres that scales to zero; a common budget pairing with Cloud Run |
| Cloud Storage Standard | GB-month + operations | \~$0.02 per GB-month | 5 GB free in three US regions |
| Memorystore | Instance-hour | Tens of dollars a month minimum | Skip on a budget |

### Networking, hosting and glue

| Service | Bills by | Rough cost | Notes |
| --- | --- | --- | --- |
| Firebase Hosting | Storage + transfer | Free Spark-plan allowance covers small sites | Easiest React SPA hosting with a CDN and custom domain |
| Cloud Run domain mapping / Firebase Hosting rewrites | — | Free | Custom domain on Cloud Run without a load balancer; domain mapping is only offered in some regions, Firebase Hosting rewrites work everywhere |
| External Application Load Balancer | Forwarding rules + data | \~$18/month minimum | Needed for Cloud CDN, Cloud Armor or multi-region; skip on a budget |
| Cloud NAT | Gateway-hour + GB | Small hourly charge plus $0.045/GB | Only when private resources need outbound internet |
| Pub/Sub, Cloud Tasks, Eventarc | Messages / operations | 10 GiB of Pub/Sub free | Async work and events |
| Secret Manager | Active versions + accesses | 6 versions free, then \~$0.06 each a month | Mount secrets into Cloud Run as env vars or files |
| Cloud Logging | GiB ingested | 50 GiB per project free | Exclusion filters drop noisy logs |
| Artifact Registry | GB stored | 0.5 GB free | Cleanup policies delete old images |

**Connects to:** practice Q4–Q8; bank Q7–18.

## Part 3 — Three budget architectures

On Google Cloud the cheapest shape is unusually capable: a normal Docker image on Cloud Run, which scales to zero, with Firestore for data. Add Cloud SQL only when you truly need relational data, and use the free e2-micro VM when you want an always-on box for free.

*Diagram: Cloud Run plus Firestore runs a full-stack app for about nothing (three budget architectures on Google Cloud)*

### A. Serverless containers — about $0 a month

React on Firebase Hosting (with a rewrite sending `/api/**` to Cloud Run, so front end and API share one domain and you avoid CORS), the API as a container on Cloud Run with min instances 0, Firestore for data, Firebase Authentication or Identity Platform for sign-in.

- **Strengths:** your normal Docker image (unlike Lambda), HTTPS and a URL included, near-zero cost, scales automatically.
- **Weaknesses:** cold starts after idle (seconds for Spring Boot; use CDS/AOT, GraalVM native, or Node for snappier starts); Firestore needs document-oriented modelling.

### B. Relational — about $10–20 a month

The same front end and Cloud Run service, with Cloud SQL for PostgreSQL on the smallest instance, connected through the Cloud SQL connector or a Unix socket that Cloud Run mounts for you.

- **Strengths:** Spring Boot + JPA unchanged; closest to a typical company stack.
- **Weaknesses:** Cloud SQL bills every hour. Stop it when not demoing, or use a scale-to-zero Postgres such as Neon from Cloud Run.
- **Avoid:** Serverless VPC connectors or private IP setups you don’t need; the public IP with the Cloud SQL connector (IAM-authenticated, TLS) is fine for a portfolio.

### C. Free VM — about $0–5 a month

The always-free e2-micro in us-central1, us-west1 or us-east1 running Docker Compose: Caddy for HTTPS, a lightweight API, Postgres in a container, backups to Cloud Storage.

- **Strengths:** genuinely free compute that stays on; a real Linux server to learn on.
- **Weaknesses:** shared vCPU and 1 GB RAM; US-only location (higher latency from Melbourne); you patch it; only 1 GB of free egress a month.

### Choosing

| If you… | Choose |
| --- | --- |
| Want the cheapest demo that stays online | A |
| Want to show Spring Boot + PostgreSQL in production style | B, Cloud SQL stopped when idle |
| Want a free always-on Linux box to learn on | C |
| Want to learn Kubernetes | GKE Autopilot during the free trial only |

**Connects to:** practice Q9–Q12; bank Q19–26.

## Part 4 — Cost traps

The GCP traps rhyme with AWS’s: anything that runs or reserves capacity all the time, data leaving the network, and logs. The difference is that Cloud Run makes the cheap path the default, so most surprise bills come from stepping off it.

| Trap | Why it costs | Avoid it |
| --- | --- | --- |
| Cloud SQL left running | Bills every hour; HA and large disks multiply it | Smallest tier, stop when idle (`gcloud sql instances patch NAME --activation-policy=NEVER`, and `ALWAYS` to start it again), or Firestore / Neon |
| Cloud Run min instances | Idle instances are billed | Keep min instances at 0 unless cold starts truly matter; use start-up CPU boost instead |
| Instance-based billing | Billing CPU for the whole instance lifetime, not just requests | Keep request-based billing for HTTP APIs |
| Load balancer for one service | \~$18/month minimum for forwarding rules | Use the Cloud Run URL, domain mapping or Firebase Hosting rewrites |
| VMs outside the free regions or bigger than e2-micro | Normal hourly pricing | Free tier only in us-west1, us-central1, us-east1, one e2-micro |
| Persistent disks and snapshots | Billed after the VM is deleted | Delete disks with the VM; schedule snapshot retention |
| Egress | Internet egress per GB beyond small free amounts; Australia is a pricier destination | CDN for static assets, compress responses, keep services in one region |
| Logging | $0.50/GiB beyond 50 GiB per project | Exclusion filters for health checks and debug logs |
| Artifact Registry | Old images pile up beyond 0.5 GB | Cleanup policies: keep the last N versions |
| GKE | Node or pod costs after the free cluster fee credit | Delete clusters after practice; use kind locally |
| BigQuery | Queries billed by bytes scanned | Partition tables, select only needed columns, set a maximum bytes billed |

### Weekly check

1. Billing → Reports, grouped by project and by service.
2. Cloud SQL and Compute Engine instance lists in every project you’ve used.
3. `gcloud projects list` — delete projects you’ve finished with.

**Interview trap:** “Why is my ‘serverless’ Cloud Run app costing $40 a month?” — usually min instances above zero, instance-based billing, a load balancer in front, or a Cloud SQL instance it talks to. Cloud Run itself is rarely the cost.

**Connects to:** practice Q13–Q16; bank Q27–34.

## Part 5 — Deploying: Cloud Run, CI/CD and Terraform

Cloud Run can deploy straight from source, from an image, or from CI. Start with one command, then move to GitHub Actions with Workload Identity Federation (no keys) and Terraform when you want repeatable environments.

### From zero to a URL

```bash
gcloud config set project orders-demo-dev
gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com

# Build with Cloud Build (or buildpacks if there's no Dockerfile) and deploy
gcloud run deploy orders-api --source . --region us-central1 \
  --allow-unauthenticated --min-instances 0 --max-instances 3 \
  --memory 512Mi --cpu 1 --cpu-boost \
  --set-secrets SPRING_DATASOURCE_PASSWORD=db-password:latest
```

`--max-instances` is a cost guard rail: it caps how far a traffic spike (or an attack) can scale you. Each deploy creates a new revision; roll back or split traffic between revisions with `gcloud run services update-traffic`.

### GitHub Actions without keys

1. Create a Workload Identity Pool and a GitHub OIDC provider restricted to your repository.
2. Allow it to impersonate a deploy service account with only `roles/run.admin`, `roles/artifactregistry.writer` and `roles/iam.serviceAccountUser` on the runtime account.
3. In the workflow, `google-github-actions/auth` exchanges GitHub’s OIDC token for short-lived credentials; then build, push to Artifact Registry and `gcloud run deploy --image ...`.

This is the GCP twin of the AWS OIDC role in the AWS masterclass, and the same pattern you’d explain in an interview.

### Terraform

```hcl
resource "google_cloud_run_v2_service" "api" {
  name     = "orders-api"
  location = "us-central1"
  template {
    scaling {
      min_instance_count = 0
      max_instance_count = 3
    }
    containers {
      image = "us-central1-docker.pkg.dev/orders-demo-dev/apps/orders-api:${var.sha}"
      resources { limits = { cpu = "1", memory = "512Mi" } }
    }
  }
}
```

The same Terraform skills transfer to AWS, which is why Terraform appears in so many Australian job ads. `terraform destroy` (or deleting the project) cleans up completely.

### Monitoring for free

Cloud Run sends request logs and metrics to Cloud Logging and Monitoring automatically. Add an uptime check and an alert on 5xx rate to email; Error Reporting groups exceptions from your logs with no setup.

**Connects to:** practice Q17–Q20; bank Q35–40.

## Interview playbook

Most Australian roles list AWS first, so GCP questions usually test whether your cloud knowledge transfers. Map each GCP service to its AWS twin, name the billing model, and explain one real difference (Cloud Run runs any container and scales to zero; projects are the unit of isolation).

- **Compare, don’t recite:** “Cloud Run is closest to ECS Express Mode or Fargate, but bills per request when idle like Lambda.”
- **Security:** projects per environment, least-privilege predefined roles, attached service accounts, no keys, Workload Identity Federation for CI.
- **Cost:** budgets with forecast alerts, max instances, Cloud SQL stopped when idle, project deletion for cleanup.
- **Your own story:** say what you actually deployed on GCP, if anything; otherwise say honestly that your production experience is AWS and show how it transfers.

## Practice questions

- Q1. What is a GCP project and why use one per app?

  The unit of billing, IAM, APIs and quotas; deleting it removes everything inside. (Part 1)
- Q2. Do GCP budgets stop spending?

  No, they alert. A hard stop needs Pub/Sub plus a function that disables billing. (Part 1)
- Q3. Why avoid service-account keys?

  They are long-lived secrets that leak; use attached service accounts, ADC locally and Workload Identity Federation. (Part 1, Part 5)
- Q4. Cloud Run vs Cloud Run functions vs GKE?

  Cloud Run: any container, scale to zero. Functions: small event handlers. GKE: full Kubernetes control and cost. (Part 2)
- Q5. What does Cloud Run's free tier cover?

  Monthly 2M requests, 180,000 vCPU-seconds and 360,000 GiB-seconds with request-based billing. (Intro, Part 2)
- Q6. Firestore vs Cloud SQL on a budget?

  Firestore has a daily free quota and no idle cost; Cloud SQL gives relational SQL but bills hourly with no free tier. (Part 2)
- Q7. How do you host a React SPA cheaply on GCP?

  Firebase Hosting, with rewrites to Cloud Run for the API. (Part 2, Part 3)
- Q8. Map Lambda, Fargate, RDS, S3 and SQS to GCP.

  Cloud Run functions, Cloud Run, Cloud SQL, Cloud Storage, Pub/Sub or Cloud Tasks. (Intro)
- Q9. Design the cheapest full-stack setup on GCP.

  Firebase Hosting → Cloud Run (min 0) → Firestore, Firebase Auth. (Part 3)
- Q10. How does Cloud Run connect to Cloud SQL?

  The Cloud SQL connector or the built-in Unix socket, authenticated by the service account. (Part 3)
- Q11. What are the limits of the free e2-micro?

  One VM in three US regions, shared vCPU, 1 GB RAM, 30 GB standard disk, 1 GB free egress. (Intro, Part 3)
- Q12. How do you reduce Spring Boot cold starts on Cloud Run?

  Start-up CPU boost, CDS/AOT or GraalVM native, smaller dependencies; min instances only if necessary. (Part 3, Part 4)
- Q13. Why might a Cloud Run app cost more than expected?

  Min instances, instance-based billing, a load balancer, or the database behind it. (Part 4)
- Q14. How do you stop Cloud SQL costs when idle?

  Set the activation policy to NEVER, or use a scale-to-zero database. (Part 4)
- Q15. How do you control logging costs?

  Stay under 50 GiB per project with exclusion filters and sensible log levels. (Part 4)
- Q16. What resources outlive a deleted VM?

  Persistent disks (if not auto-deleted), snapshots, reserved static IPs, images. (Part 4)
- Q17. What does --max-instances protect against?

  Runaway scaling and cost from spikes or abuse. (Part 5)
- Q18. How do you roll back a Cloud Run deployment?

  Shift traffic back to a previous revision with update-traffic. (Part 5)
- Q19. How does GitHub Actions deploy to GCP without keys?

  Workload Identity Federation exchanges the GitHub OIDC token for short-lived credentials of a deploy service account. (Part 5)
- Q20. Why learn Terraform rather than only gcloud?

  Repeatable, reviewable environments you can destroy cleanly, and the skill transfers to AWS. (Part 5)

## Cheat sheet

| Topic | Remember |
| --- | --- |
| New customers | US$300 for 90 days; Free Tier limits continue afterwards |
| Safety | project per app, budgets + forecast alerts, no SA keys, WIF for CI |
| Cheapest compute | Cloud Run, min instances 0, request-based billing, max instances set |
| Cheapest data | Firestore free quota; Cloud SQL only when needed and stopped when idle |
| Front end | Firebase Hosting with rewrites to Cloud Run |
| Free VM | one e2-micro in us-west1, us-central1 or us-east1 |
| Traps | Cloud SQL, min instances, load balancers, disks, logs, egress |
| Cleanup | delete the project |

## Sources

- [Google Cloud free features: Free Trial and Free Tier limits](https://docs.cloud.google.com/free/docs/free-cloud-features)
- [Google Cloud pricing calculator](https://cloud.google.com/products/calculator)
- [Cloud Run pricing](https://cloud.google.com/run/pricing)
- [Cloud SQL pricing](https://cloud.google.com/sql/pricing)
