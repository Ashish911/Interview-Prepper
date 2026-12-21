# AWS on a budget interview questions (40)

Dec 21, 2026 · @Ashish Dongol

Source Document for the Questions of the AWS Module (Tech Stack → AWS), beside `AWS on a small budget masterclass.md` (ADR-0001). Each Topic’s Questions draw on the range its masterclass part names.

## How to use this bank

40 questions on running AWS safely and cheaply, tagged **B**, **I** or **A**, each ending with the [AWS on a small budget masterclass](https://claude.ai/artifact/2LJNWSpAdo51HmSuf5w2M8) part that answers it. Q1–7 cover Part 1, Q8–20 Part 2, Q21–27 Part 3, Q28–35 Part 4, Q36–40 Part 5. Prices are approximate us-east-1 figures from that doc.

## Account safety and services (Q1–20)

- Q1 · B · What do new AWS accounts get today?

  US$100 credits at sign-up plus up to US$100 for activities; a free plan for up to 6 months; 30+ always-free services. → Intro
- Q2 · B · How do you secure the root user?

  MFA, a strong unique password, no access keys, used only for account and billing tasks. → Part 1
- Q3 · B · Why IAM Identity Center instead of IAM users with keys?

  Central sign-in with short-lived credentials (aws configure sso), no long-lived keys to leak. → Part 1
- Q4 · B · How do you get warned before a large bill?

  AWS Budgets on actual and forecast spend, plus Cost Anomaly Detection. → Part 1
- Q5 · I · Can a budget stop spending?

  With budget actions: apply a deny policy or stop EC2/RDS instances at a threshold. → Part 1
- Q6 · I · Why tag every resource?

  Cost allocation tags let Cost Explorer show spend per project and find leftovers. → Part 1
- Q7 · I · An access key leaked on GitHub. What do you do?

  Deactivate and delete it, review CloudTrail and every region, delete unknown resources, contact support. → Part 1
- Q8 · B · Per-request vs per-hour services: give examples.

  Per request: Lambda, API Gateway, DynamoDB on-demand, S3. Per hour: EC2, RDS, ALB, NAT gateway. → Part 2
- Q9 · B · What does Lambda's always-free tier include?

  1 million requests and 400,000 GB-seconds a month. → Intro, Part 2
- Q10 · I · Lambda vs Fargate vs EC2 for an API?

  Lambda for spiky low traffic; Fargate for containers without servers; EC2 for the cheapest always-on box you manage. → Part 2
- Q11 · I · How do you reduce Java cold starts on Lambda?

  SnapStart, smaller dependencies, tiered compilation settings, or Node for latency-sensitive functions. → Part 2
- Q12 · I · What is ECS Express Mode?

  A simplified ECS that creates a Fargate service, HTTPS ALB, scaling and URL from an image; up to 25 services share one ALB. → Part 2
- Q13 · I · What happened to App Runner?

  Closed to new customers from 30 April 2026; AWS recommends ECS Express Mode. → Part 2
- Q14 · B · When is Lightsail a good choice?

  A small predictable VPS for side projects with a flat monthly price. → Part 2
- Q15 · I · DynamoDB on-demand vs RDS for a budget app?

  DynamoDB: no idle cost, access-pattern design. RDS: SQL and joins, hourly billing. → Part 2
- Q16 · I · What is Aurora Serverless v2 good for on a budget?

  Bursty dev databases that can scale to 0 ACU and pause when idle. → Part 2
- Q17 · B · Why put CloudFront in front of S3?

  Generous free allowance, lower latency, cheaper egress, TLS, private bucket via origin access control. → Part 2
- Q18 · I · HTTP API vs REST API in API Gateway?

  HTTP API is cheaper and simpler; REST API adds usage plans, caching and request validation. → Part 2
- Q19 · I · Secrets Manager vs Parameter Store?

  Secrets Manager adds rotation at $0.40 per secret-month; standard Parameter Store SecureStrings are free. → Part 2
- Q20 · I · Why do public IPv4 addresses matter for cost?

  Each costs about $3.60 a month, including idle Elastic IPs and those on ALBs and NAT gateways. → Parts 2, 4

## Architectures, cost traps and deployment (Q21–40)

- Q21 · B · Design the cheapest stack for React + API + database.

  S3 + CloudFront, API Gateway HTTP API + Lambda, DynamoDB on-demand: roughly $0–5 a month at low traffic. → Part 3
- Q22 · I · How would you run an existing Spring Boot app cheaply?

  Fargate via ECS Express Mode with Graviton, public subnets (no NAT), single-AZ RDS stopped when idle: roughly $25–45. → Part 3
- Q23 · I · When is one EC2 or Lightsail box with Compose the right answer?

  Small always-on workloads where low fixed cost beats availability, accepting patching and backups. → Part 3
- Q24 · I · How do you host a static portfolio site?

  S3 behind CloudFront (or Amplify Hosting) with Route 53 and an ACM certificate. → Part 3
- Q25 · I · Why can Fargate tasks run in public subnets safely?

  Security groups still limit inbound traffic to the load balancer; it avoids a NAT gateway’s cost. → Parts 3, 4
- Q26 · I · What happens if you stop an RDS instance for a long time?

  It restarts automatically after 7 days; stop it again or use a scheduled stop. → Part 3
- Q27 · A · When does serverless become more expensive than containers?

  At steady high throughput, where per-request and GB-second charges exceed an always-on task or instance. → Part 3
- Q28 · B · Why is a NAT gateway a common surprise bill?

  About $33 a month each plus $0.045/GB, often one per AZ in templates. → Part 4
- Q29 · I · How do you avoid NAT costs?

  Public subnets for budget workloads, free gateway endpoints for S3 and DynamoDB, or a small NAT instance. → Part 4
- Q30 · I · What costs money at zero traffic?

  NAT gateways, ALBs, provisioned databases, EKS control planes, EC2, EBS, snapshots, public IPv4. → Part 4
- Q31 · I · How do you control CloudWatch Logs cost?

  Lower log levels, retention policies, avoid logging payloads, sample noisy logs. → Part 4
- Q32 · I · Why is EKS a poor choice for a personal budget?

  The control plane costs about $73 a month before nodes. → Part 4
- Q33 · I · Why can a Lambda in a VPC cost more?

  Reaching the internet needs a NAT gateway; keep functions out of a VPC unless they need private resources. → Part 4
- Q34 · A · A dev account costs $400 a month with no traffic. How do you investigate?

  Bills by service and region, Cost Explorer by tag; look for NAT gateways, Multi-AZ databases, load balancers, EKS and log ingestion. → Part 4
- Q35 · A · Which levers cut steady compute cost?

  Graviton, right-sizing, Compute Savings Plans, Spot for interruptible work. → Part 4
- Q36 · B · CDK vs Terraform vs SAM?

  CDK: AWS in TypeScript/Java. Terraform: multi-cloud HCL. SAM: serverless-focused CloudFormation. → Part 5
- Q37 · I · How does IaC save money?

  Create environments only when needed and destroy them completely. → Part 5
- Q38 · I · How does GitHub Actions deploy without stored keys?

  OIDC federation to an IAM role trusted only for the repo and branch. → Part 5
- Q39 · I · How do you deploy a React SPA to S3 and CloudFront?

  Build, aws s3 sync --delete, invalidate index.html; long-cache hashed assets. → Part 5
- Q40 · I · What minimum monitoring would you set up?

  CloudWatch alarms on 5xx and Lambda errors or ECS restarts, emailed through SNS. → Part 5
