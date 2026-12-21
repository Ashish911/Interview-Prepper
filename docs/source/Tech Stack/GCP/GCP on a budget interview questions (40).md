# GCP on a budget interview questions (40)

Dec 21, 2026 · @Ashish Dongol

Source Document for the Questions of the GCP Module (Tech Stack → GCP), beside `GCP on a small budget masterclass.md` (ADR-0001). Each Topic’s Questions draw on the range its masterclass part names.

## How to use this bank

40 questions on running Google Cloud safely and cheaply, tagged **B**, **I** or **A**, each ending with the [GCP on a small budget masterclass](https://claude.ai/artifact/QNWUhkquKnZPsy4mFFP9jR) part that answers it. Q1–6 cover the intro and Part 1, Q7–18 Part 2, Q19–26 Part 3, Q27–34 Part 4, Q35–40 Part 5.

## Setup and services (Q1–20)

- Q1 · B · What do new Google Cloud customers get?

  A US$300 Free Trial credit for 90 days, plus always-free monthly Free Tier limits. → Intro
- Q2 · B · What is a project and why one per app?

  The unit of billing, IAM, APIs and quotas; deleting it removes everything in it. → Part 1
- Q3 · B · Do budgets stop spending?

  No, they alert; a hard cap needs Pub/Sub plus a function that disables billing. → Part 1
- Q4 · I · Why avoid service-account keys?

  Long-lived secrets that leak; use attached service accounts, local ADC and Workload Identity Federation. → Part 1
- Q5 · I · Basic roles vs predefined roles?

  Owner/Editor/Viewer are broad; predefined roles (roles/run.developer) give least privilege. → Part 1
- Q6 · I · How can quotas act as a guard rail?

  Lowering quotas caps how much can be created, even if a credential leaks. → Part 1
- Q7 · B · Map Lambda, Fargate, RDS, S3, SQS and DynamoDB to GCP.

  Cloud Run functions, Cloud Run, Cloud SQL, Cloud Storage, Pub/Sub or Cloud Tasks, Firestore. → Intro
- Q8 · B · What is Cloud Run?

  A service that runs any container over HTTPS, scaling to zero and billing per request time by default. → Part 2
- Q9 · B · What does Cloud Run's free tier cover each month?

  2 million requests, 180,000 vCPU-seconds and 360,000 GiB-seconds with request-based billing. → Intro, Part 2
- Q10 · I · Request-based vs instance-based billing?

  Request-based charges CPU while handling requests; instance-based charges for the instance’s whole lifetime, for background work. → Parts 2, 4
- Q11 · I · What do min and max instances control?

  Min keeps warm instances (no cold starts, idle cost); max caps scale and cost. → Parts 2, 5
- Q12 · I · Cloud Run vs GKE Autopilot?

  Cloud Run for stateless HTTP services with no cluster; Autopilot for full Kubernetes without managing nodes. → Part 2
- Q13 · B · What is Firestore's free quota?

  1 GiB storage; 50,000 reads, 20,000 writes and 20,000 deletes per day. → Intro, Part 2
- Q14 · I · Does Cloud SQL have a free tier?

  No; it bills hourly, so use the smallest instance and stop it when idle. → Part 2
- Q15 · I · What are the limits of the free e2-micro VM?

  One VM in us-west1, us-central1 or us-east1, shared vCPU, 1 GB RAM, 30 GB standard disk. → Intro, Part 2
- Q16 · B · How do you host a React SPA on GCP cheaply?

  Firebase Hosting, with rewrites to Cloud Run for the API. → Parts 2, 3
- Q17 · I · How do you put a custom domain on Cloud Run without a load balancer?

  Cloud Run domain mapping where offered, or Firebase Hosting rewrites. → Part 2
- Q18 · I · How do secrets reach a Cloud Run service?

  Secret Manager versions mounted as environment variables or files, read by the service account. → Parts 2, 5
- Q19 · B · Design the cheapest full-stack setup on GCP.

  Firebase Hosting → Cloud Run (min 0) → Firestore, with Firebase Auth: about $0 a month. → Part 3
- Q20 · I · Why route /api through Firebase Hosting to Cloud Run?

  One domain for front end and API: no CORS, one certificate, CDN for static files. → Part 3

## Architectures, cost traps and deployment (Q21–40)

- Q21 · I · How do you run Spring Boot + PostgreSQL on GCP cheaply?

  Cloud Run (min 0) with the smallest Cloud SQL instance stopped when idle, or a scale-to-zero Postgres like Neon: about $10–20. → Part 3
- Q22 · I · How does Cloud Run connect to Cloud SQL?

  The Cloud SQL connector or built-in Unix socket, authenticated by the service account. → Part 3
- Q23 · I · How do you reduce Spring Boot cold starts on Cloud Run?

  Start-up CPU boost, CDS/AOT or GraalVM native, fewer dependencies; min instances only if needed. → Part 3
- Q24 · I · When is the free e2-micro VM a good choice?

  A free always-on Linux box for a light Node API and learning, accepting US latency and patching. → Part 3
- Q25 · I · Why is the free VM a poor fit for Java?

  Shared vCPU and 1 GB RAM leave little room for a JVM plus Postgres. → Part 3
- Q26 · A · When would you choose GKE Autopilot on a budget?

  Only to learn Kubernetes during the free trial; one cluster’s management fee is covered but pods are billed. → Parts 2, 3
- Q27 · B · Name the main GCP cost traps.

  Cloud SQL left running, min instances, instance-based billing, load balancers, VMs outside free regions, disks, egress, logs. → Part 4
- Q28 · I · Why might a "serverless" Cloud Run app cost $40 a month?

  Min instances, instance-based billing, a load balancer, or the database behind it. → Part 4
- Q29 · I · How do you stop paying for an idle Cloud SQL instance?

  Set its activation policy to NEVER, or switch to Firestore or a scale-to-zero database. → Part 4
- Q30 · I · When do you need an external load balancer?

  For Cloud CDN, Cloud Armor or multi-region routing; it costs about $18 a month minimum. → Parts 2, 4
- Q31 · I · What outlives a deleted VM?

  Unattached disks, snapshots, reserved static IPs and images. → Part 4
- Q32 · I · How do you keep logging free?

  Stay under 50 GiB per project with exclusion filters and sensible log levels. → Part 4
- Q33 · I · How do you control Artifact Registry storage?

  Cleanup policies keeping only recent versions (0.5 GB free). → Part 4
- Q34 · A · How do you control BigQuery cost?

  Partitioned tables, selecting only needed columns, and a maximum bytes billed per query. → Part 4
- Q35 · B · How do you deploy to Cloud Run in one command?

  gcloud run deploy --source . (Cloud Build builds the image) with region, scaling and secrets flags. → Part 5
- Q36 · I · How do you roll back a Cloud Run release?

  Shift traffic to a previous revision with gcloud run services update-traffic. → Part 5
- Q37 · I · How does GitHub Actions deploy to GCP without keys?

  Workload Identity Federation exchanges the GitHub OIDC token for short-lived service-account credentials. → Part 5
- Q38 · I · Which roles should a deploy service account have?

  Cloud Run admin, Artifact Registry writer, and service account user on the runtime account — nothing broader. → Part 5
- Q39 · I · Why manage Cloud Run with Terraform?

  Repeatable, reviewable environments that destroy cleanly, using the same skill as on AWS. → Part 5
- Q40 · I · What free monitoring does Cloud Run give you?

  Request logs and metrics automatically; add an uptime check, a 5xx alert and Error Reporting. → Part 5
