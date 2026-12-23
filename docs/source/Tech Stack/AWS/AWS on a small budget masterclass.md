# AWS on a small budget masterclass

Dec 21, 2026 · @Ashish Dongol

Source Document for the AWS Module (Tech Stack → AWS). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Parts 1–5 each have a Topic of their own, in order. Its references to your own certification and portfolio stay out of the site too. The closing “Interview playbook” joins the last Topic, Part 5’s. Its companion, `AWS on a budget interview questions (40).md`, is the Module’s other Source Document: the Topics’ Questions draw on it. The playbook’s “Your own story” prompt, if any, stays out of the site.

## How to use this masterclass

You can run a real full-stack app on AWS for a few dollars a month — or by accident spend $100 on a NAT gateway and an idle database. This masterclass is the budget version: the services worth learning, what they actually cost, three architectures sized for portfolio projects and small products, and the traps that create surprise bills. It assumes the [Docker masterclass](https://claude.ai/artifact/GLdpkYWXzCqv7aaTEUuQpP), and complements your Solutions Architect Associate knowledge with hands-on cost sense.

Prices below are approximate on-demand US-dollar rates, mostly from us-east-1; Sydney (ap-southeast-2) and Melbourne (ap-southeast-4) are usually 10–30% higher. Always confirm in the [AWS Pricing Calculator](https://calculator.aws/) before building.

The companion [AWS on a budget interview questions (40)](https://claude.ai/artifact/HsxEsGnivaUTD6wHnxVtwJ) maps each question to a part here.

### The Free Tier (accounts created after 15 July 2025)

| Feature | What you get |
| --- | --- |
| Credits | US$100 at sign-up, plus up to US$100 more for completing activities with key services (EC2, Bedrock, budgets and others) |
| Free plan | No charges at all for up to 6 months or until credits run out; some expensive services are blocked. The account closes at the end unless you upgrade |
| Paid plan | Full access, pay-as-you-go; the same credits apply to your bill first |
| Always free | 30+ services with monthly limits on both plans, e.g. Lambda (1M requests), DynamoDB (25 GB), CloudFront (1 TB out), SQS and SNS (1M requests each) |

Accounts created before 15 July 2025 keep the older 12-month free tier rules. Check the exact always-free limits on the [Free Tier page](https://aws.amazon.com/free/); AWS adjusts them occasionally.

### The budget mindset

1. **Pay per request where traffic is low:** Lambda, API Gateway, DynamoDB on-demand, S3, CloudFront cost almost nothing at portfolio traffic.
2. **Avoid things billed by the hour that you don’t need:** NAT gateways, load balancers, idle RDS instances, public IPv4 addresses.
3. **Turn things off:** a dev database stopped overnight costs a third as much.
4. **Set alarms before you build** (Part 1). The bill is the one metric you can’t fix after the fact.

## Part 1 — Set up an account safely

The two ways a personal AWS account goes wrong are a leaked access key (someone mines crypto on your card) and a forgotten resource (a bill that grows quietly). Thirty minutes of setup prevents both.

### The checklist, in order

1. **Lock the root user.** Strong unique password, MFA (a passkey or authenticator app), no access keys. Use root only for billing and account settings.
2. **Turn on IAM Identity Center** and create yourself a user with an admin permission set. Sign in through the access portal; the CLI uses `aws configure sso` for short-lived credentials.
3. **Never create long-lived access keys** for yourself. For CI, use OIDC federation (GitHub Actions assumes an IAM role); for apps, use IAM roles on the compute.
4. **Create budgets** in AWS Budgets: e.g. a US$10 monthly cost budget with email alerts at 50%, 80% and 100% of actual, plus 100% of forecast. Budgets themselves are cheap (the first two are free).
5. **Turn on Cost Anomaly Detection** (free) to catch sudden spikes per service.
6. **Pick one home region** (Sydney ap-southeast-2 has the most services nearby; us-east-1 is cheapest and gets new services first) and set it as your CLI default so you don’t scatter resources.
7. **Enable CloudTrail** (the default event history is free for 90 days) and keep the account’s alternate contacts current.

### Budget actions: a hard stop

Budgets only alert by default. A budget action can apply an IAM policy that denies creating new resources, or stop specific EC2 and RDS instances, when a threshold is crossed. For a learning account, wiring one to stop your instances at 100% is cheap insurance.

### Tag everything

Add a `project` tag (`project=portfolio`, `project=orders-demo`) to every resource and activate it as a cost allocation tag. Cost Explorer can then show what each project costs, and you can find leftovers by tag before they bill you for months.

### If a key leaks

AWS scans public GitHub for leaked keys and may email you and attach a quarantine policy. Deactivate and delete the key immediately, check CloudTrail and the billing console in every region for resources you didn’t create, delete them, and open a support case — AWS often waives charges from compromised accounts when you act quickly.

**Connects to:** practice Q1–Q4 below; bank Q1–7.

## Part 2 — The services that matter and what they cost

About fifteen services cover a full-stack app. The useful question for each is how it bills: per request (cheap when idle), per hour (costs money even at zero traffic), or per GB (grows with data).

Approximate us-east-1 on-demand prices, December 2026; Sydney is higher. Check the calculator before you commit.

### Compute

| Service | Bills by | Rough cost for a small app | Notes |
| --- | --- | --- | --- |
| Lambda | Requests + GB-seconds | Usually $0 inside the always-free 1M requests and 400,000 GB-s | Java cold starts: use SnapStart; Node starts fast |
| ECS on Fargate | vCPU-hour + GB-hour | \~$9/month for 0.25 vCPU / 0.5 GB running 24×7 (ARM is \~20% cheaper) | Usually needs a load balancer too |
| ECS Express Mode | Same as Fargate + the ALB it creates | \~$25/month for one small service; up to 25 services can share one ALB | AWS’s recommended replacement for App Runner |
| EC2 | Instance-hour | t4g.micro \~$6/month, t4g.small \~$12/month, plus disk and IPv4 | Cheapest always-on server; you patch it |
| Lightsail | Flat monthly bundle | From about $5/month including IPv4 and data transfer | Simplest predictable VPS; limited integration |
| Elastic Beanstalk | The EC2/ALB it creates | As EC2 | Older platform; fine but not where AWS is investing |

### Data

| Service | Bills by | Rough cost | Notes |
| --- | --- | --- | --- |
| DynamoDB on-demand | Requests + storage | \~$0 at portfolio traffic; 25 GB always free | Learn single-table design; no idle cost |
| RDS PostgreSQL (db.t4g.micro) | Instance-hour + storage | \~$12/month + \~$2.30 for 20 GB | Single-AZ for dev; Multi-AZ doubles it |
| Aurora Serverless v2 | ACU-hour + storage + I/O | Can scale to 0 ACU and pause when idle; \~$0.12 per ACU-hour when active | Good for bursty dev databases; check cold-resume latency |
| S3 Standard | GB-month + requests | $0.023 per GB-month | Static sites, uploads, backups; lifecycle old objects to cheaper classes |
| ElastiCache Serverless (Valkey) | Data stored + ECPUs | Has a minimum monthly charge | Skip until you need it; cache in-process or in DynamoDB first |

### Networking, edge and glue

| Service | Bills by | Rough cost | Notes |
| --- | --- | --- | --- |
| CloudFront | Data out + requests | 1 TB and 10M requests a month always free | Put it in front of S3 and APIs; cheaper egress than direct |
| API Gateway HTTP API | Requests | $1.00 per million | Cheaper and simpler than REST APIs for most uses |
| Application Load Balancer | Hour + LCU | \~$16/month minimum + usage | Fixed cost even at zero traffic |
| NAT gateway | Hour + GB processed | \~$33/month minimum + $0.045/GB | The most common surprise bill (Part 4) |
| Public IPv4 address | Hour | \~$3.60/month each | Every EC2, ALB node and NAT gateway uses them |
| Route 53 | Hosted zone + queries | $0.50/month per zone | Domains billed yearly |
| Cognito | Monthly active users | 10,000 MAU free on the Lite and Essentials tiers | Managed sign-in; or roll JWT auth yourself |
| SQS / SNS / EventBridge | Requests | 1M SQS and SNS requests a month free | Decoupling for almost nothing |
| Secrets Manager / Parameter Store | Per secret / free tier | $0.40 per secret-month / standard parameters free | Use Parameter Store SecureString on a budget |
| CloudWatch Logs | GB ingested + stored | $0.50 per GB ingested | Set retention; verbose logs get expensive (Part 4) |

**Connects to:** practice Q5–Q9; bank Q8–20.

## Part 3 — Three budget architectures for a full-stack app

For a React front end, an API and a database, three shapes cover almost every budget. Serverless costs nearly nothing when idle; containers cost a steady amount but run Spring Boot unchanged; a single server is cheapest for always-on workloads but makes you the operator.

*Diagram: Three budget shapes; serverless is cheapest at low traffic (three budget architectures for a React + API + database app)*

### A. Serverless — about $0–5 a month

React build in S3 behind CloudFront; API Gateway HTTP API → Lambda → DynamoDB; Cognito for sign-in if needed.

- **Strengths:** no idle cost, scales automatically, nothing to patch, everything inside the always-free limits at portfolio traffic.
- **Weaknesses:** cold starts (use Node, or Java with SnapStart), 15-minute limit per invocation, DynamoDB needs access-pattern-first modelling, local testing is harder.
- **Spring Boot fit:** possible with SnapStart or Spring Cloud Function, but Node or lightweight Java fits Lambda better.

### B. Containers — about $25–45 a month

The same Docker image you run locally, on Fargate through ECS Express Mode (which creates the service, HTTPS load balancer and auto scaling for you), with RDS PostgreSQL.

- **Strengths:** Spring Boot or Express unchanged, real relational database, close to how companies run production.
- **Weaknesses:** the ALB (\~$16) and RDS (\~$14) bill every hour even at zero traffic.
- **Keep it cheap:** run tasks in public subnets with public IPs instead of paying for a NAT gateway (security groups still restrict access), use ARM (Graviton) tasks, one task, single-AZ RDS for dev, and stop RDS when not in use (it restarts itself after 7 days).

### C. One server — about $5–15 a month

A Lightsail instance or EC2 t4g.small running Docker Compose: Caddy (automatic HTTPS) serving the React build and proxying to the API, Postgres in a container with a volume, and a nightly `pg_dump` to S3.

- **Strengths:** cheapest always-on option, mirrors your local Compose file, one bill.
- **Weaknesses:** no high availability, you patch the OS and handle backups, scaling means a bigger box.

### Choosing

| If you… | Choose |
| --- | --- |
| Want the cheapest portfolio demo that stays up for months | A |
| Want to show production-style Spring Boot on AWS in interviews | B, switched off when you’re not demoing |
| Have a small always-on side project and don’t mind operations | C |
| Expect spiky or unknown traffic | A |

A portfolio site that is pure HTML/CSS needs only S3 + CloudFront (well within the free CloudFront allowance) or Amplify Hosting, plus Route 53 for the domain.

**Connects to:** practice Q10–Q13; bank Q21–27.

## Part 4 — Cost traps and how to avoid them

Most surprise AWS bills come from a short list of resources that charge by the hour or by the gigabyte whether or not anyone uses your app. Know the list, and check the Billing console’s “Bills” page by service and region each week while you are learning.

| Trap | Why it costs | Avoid it |
| --- | --- | --- |
| NAT gateway | \~$33/month each just to exist, plus $0.045 per GB through it; a tutorial VPC often has one per AZ | Public subnets for budget workloads; VPC endpoints (S3 and DynamoDB gateway endpoints are free); or a NAT instance on a tiny EC2 |
| Public IPv4 addresses | \~$3.60/month each, including idle Elastic IPs | Fewer public endpoints; release unused Elastic IPs; IPv6 where supported |
| Load balancers | \~$16+/month each at zero traffic | One shared ALB (ECS Express Mode shares one across services), or API Gateway for low traffic |
| Idle RDS and Aurora | Billed per hour, plus Multi-AZ doubling | Single-AZ dev, stop when idle, Aurora Serverless v2 scaling to zero, or DynamoDB |
| CloudWatch Logs | $0.50/GB ingested; debug logging can ingest gigabytes a day | INFO level in prod, retention of 7–30 days, sample noisy logs |
| Data transfer out | Internet egress beyond free allowances is per GB; cross-AZ traffic is charged both ways | Serve through CloudFront; keep chatty services in one AZ for dev |
| Forgotten regions and leftovers | EBS volumes, snapshots, old AMIs, ECR images, test stacks | Tags, Cost Explorer by tag, ECR lifecycle policies, delete stacks with IaC |
| EKS | Control plane \~$73/month per cluster before any nodes | Don’t run Kubernetes on a personal budget; use ECS or a local kind cluster to learn |
| Lambda in a VPC with NAT | Needs a NAT gateway to reach the internet | Keep Lambda out of a VPC unless it must reach private resources |
| Recursive triggers | A Lambda writing to the bucket that triggers it loops forever | Separate input/output prefixes or buckets; AWS’s recursive loop detection helps for some services |

### Weekly five-minute check

1. Billing → Bills: charges by service and region. Anything unexpected?
2. Cost Explorer grouped by tag `project`.
3. EC2 console in every region you’ve used: instances, volumes, Elastic IPs, load balancers, NAT gateways.
4. RDS: anything running that you’re not using?

### Saving more once you have steady usage

Graviton (ARM) instances and Fargate tasks are typically \~20% cheaper; Compute Savings Plans cut steady compute costs substantially for a 1- or 3-year commitment; Spot capacity suits interruptible batch work. None of these matter until something runs 24×7.

**Interview trap:** “Our dev account costs $400 a month with almost no traffic.” — look for per-hour resources first: NAT gateways (often three), Multi-AZ databases, several load balancers, an EKS control plane, and log ingestion. Fix the architecture before negotiating discounts.

**Connects to:** practice Q14–Q17; bank Q28–35.

## Part 5 — Deploying: infrastructure as code and CI/CD on a budget

Define every resource in code so you can create a whole environment for a demo and delete it completely afterwards. On a small budget that is the biggest saving of all: environments that exist only while you need them.

### Choosing an IaC tool

| Tool | Language | Good for |
| --- | --- | --- |
| AWS CDK | TypeScript, Java, Python | You already write TypeScript and Java; high-level constructs (an ECS service + ALB in a few lines) |
| Terraform / OpenTofu | HCL | Multi-cloud skills (works for GCP too); the most common in job ads |
| AWS SAM | YAML (CloudFormation) | Serverless apps: Lambda, API Gateway, DynamoDB, with local testing |
| CloudFormation | YAML/JSON | What CDK and SAM generate; worth reading, rarely worth writing by hand |

```ts
// CDK (TypeScript): serverless API in a few lines
const table = new dynamodb.TableV2(this, 'Orders', {
  partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
  billing: dynamodb.Billing.onDemand(),
  removalPolicy: RemovalPolicy.DESTROY,          // fine for demos, never for real data
});
const fn = new nodejs.NodejsFunction(this, 'Api', {
  entry: 'src/handler.ts', runtime: lambda.Runtime.NODEJS_24_X,
  architecture: lambda.Architecture.ARM_64, environment: { TABLE: table.tableName },
});
table.grantReadWriteData(fn);                     // least-privilege IAM generated for you
new apigwv2.HttpApi(this, 'Http', {
  defaultIntegration: new integrations.HttpLambdaIntegration('Int', fn),
});
```

Check the latest Lambda runtime identifiers in the CDK docs; Node 26 support on Lambda may arrive after this doc. `cdk deploy` creates it; `cdk destroy` removes it.

### CI/CD with GitHub Actions (free for public repos)

1. An IAM OIDC provider for GitHub and a deploy role that trusts only your repository and branch — no access keys stored in GitHub.
2. On push to `main`: test → build the image or bundle → push to ECR (container path) → `cdk deploy` or update the ECS service.
3. Front end: `npm run build`, `aws s3 sync dist/ s3://bucket --delete`, then a CloudFront invalidation for `index.html`.
4. Preview environments per pull request are cheap with serverless, and destroyed on merge.

The Docker masterclass (Part 8) has a complete workflow for building and pushing to ECR.

### Monitoring for pennies

CloudWatch’s always-free allowance covers a handful of metrics, alarms and a few GB of logs a month. Add one alarm on 5xx errors and one on Lambda errors or ECS task restarts, sent to email via SNS. Use X-Ray or OpenTelemetry only when you need traces.

**Connects to:** practice Q18–Q20; bank Q36–40.

## Interview playbook

Cost awareness is a strong signal in interviews because few developers have it. When you propose an AWS design, name the billing model of each piece and say what it costs at zero traffic. Pair that with your Solutions Architect Associate knowledge and a project you actually deployed.

- **Design questions:** start serverless for spiky or low traffic; switch to containers when you need long-running processes, existing Spring Boot code or steady load where per-request pricing gets expensive.
- **“How would you reduce this bill?”** Per-hour idle resources first, then right-sizing, Graviton, Savings Plans, storage lifecycle and log retention.
- **Security basics:** root locked, Identity Center, roles not keys, OIDC for CI, least-privilege policies (CDK `grant*` methods).
- **Your own story:** describe what you really deployed (for example your portfolio’s planned move to S3 with CI/CD) and what it costs. Use only real experience.

## Practice questions

- Q1. How should a new AWS account be secured?

  Root with MFA and no keys; IAM Identity Center users; no long-lived keys; budgets and anomaly detection; CloudTrail. (Part 1)
- Q2. How do you get an alert before a bill gets large?

  AWS Budgets with actual and forecast thresholds, Cost Anomaly Detection, and optionally budget actions that stop resources. (Part 1)
- Q3. How should CI deploy to AWS without stored keys?

  GitHub Actions OIDC federation to an IAM role scoped to the repo and branch. (Part 1, Part 5)
- Q4. What do you do if an access key leaks?

  Deactivate and delete it, audit CloudTrail and all regions, delete unknown resources, contact AWS support. (Part 1)
- Q5. Lambda vs Fargate vs EC2 for an API?

  Lambda: per request, no idle cost, cold starts, 15-minute limit. Fargate: containers without servers, steady hourly cost. EC2: cheapest always-on, you manage it. (Part 2)
- Q6. DynamoDB vs RDS on a budget?

  DynamoDB on-demand has no idle cost but needs access-pattern design; RDS gives SQL and joins but bills hourly. (Part 2)
- Q7. API Gateway HTTP API vs REST API?

  HTTP API is cheaper and simpler; REST API adds features like usage plans, request validation and caching. (Part 2)
- Q8. Why put CloudFront in front of S3 and APIs?

  Lower latency, a generous free allowance, cheaper egress, TLS, caching, and S3 stays private via origin access control. (Part 2)
- Q9. Secrets Manager vs Parameter Store?

  Secrets Manager adds rotation and costs per secret; Parameter Store SecureString is free for standard parameters. (Part 2)
- Q10. Design the cheapest production-like stack for a React + API + DB app.

  S3 + CloudFront, API Gateway + Lambda, DynamoDB on-demand, Cognito; all near zero at low traffic. (Part 3)
- Q11. How do you run Spring Boot on AWS cheaply?

  Fargate via ECS Express Mode with Graviton tasks, public subnets (no NAT), single-AZ RDS; or one EC2/Lightsail box with Compose. (Part 3)
- Q12. What replaced App Runner for new customers?

  App Runner closed to new customers in April 2026; AWS recommends ECS Express Mode. (Part 2, Part 3)
- Q13. When is a single server the right answer?

  Small always-on workloads where low fixed cost matters more than availability, and you accept patching and backups. (Part 3)
- Q14. Why do NAT gateways cause surprise bills?

  Hourly charge per gateway plus per-GB processing; templates often create one per AZ. Use endpoints, public subnets or NAT instances. (Part 4)
- Q15. What costs money at zero traffic?

  NAT gateways, load balancers, RDS/Aurora provisioned, EKS control planes, public IPv4, EBS volumes and snapshots. (Part 4)
- Q16. How do you keep CloudWatch Logs costs down?

  Lower log levels, set retention, avoid logging payloads, sample high-volume logs. (Part 4)
- Q17. How do you find which project is costing money?

  Cost allocation tags and Cost Explorer grouped by tag, plus per-service and per-region bill views. (Part 4)
- Q18. CDK vs Terraform?

  CDK: AWS-only, real programming languages, high-level constructs. Terraform: multi-cloud HCL, very common in industry. (Part 5)
- Q19. How do you deploy a React SPA to S3 and CloudFront?

  Build, sync to the bucket, invalidate index.html; keep hashed assets long-cached. (Part 5)
- Q20. Why does IaC save money?

  You can create environments only when needed and destroy them completely, with no forgotten resources. (Part 5)

## Cheat sheet

| Topic | Remember |
| --- | --- |
| New accounts | US$100 + up to US$100 credits; free plan up to 6 months, then upgrade or close |
| Safety | root MFA, Identity Center, no keys, budgets + anomaly detection |
| Per request (cheap idle) | Lambda, API Gateway, DynamoDB on-demand, S3, CloudFront, SQS |
| Per hour (costs when idle) | NAT gateway, ALB, RDS, EKS, EC2, public IPv4 |
| Cheapest shapes | A serverless \~$0–5 · B containers \~$25–45 · C one server \~$5–15 |
| Containers | ECS Express Mode (App Runner closed to new customers) |
| Traps | NAT, idle DBs, logs, leftovers in other regions |
| Deploy | CDK or Terraform, GitHub OIDC, destroy when done |

## Sources

- [AWS Free Tier](https://aws.amazon.com/free/) and [Free Tier FAQs](https://aws.amazon.com/free/faqs/)
- [AWS Free Tier update, July 2025](https://aws.amazon.com/about-aws/whats-new/2025/07/aws-free-tier-credits-month-free-plan)
- [AWS App Runner availability change](https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html)
- [Amazon ECS Express Mode](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/express-service-overview.html)
- [AWS Pricing Calculator](https://calculator.aws/)

The [GCP on a small budget masterclass](https://claude.ai/artifact/QNWUhkquKnZPsy4mFFP9jR) covers the same ground on Google Cloud.
