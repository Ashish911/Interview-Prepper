# Serverless masterclass

Dec 17, 2026 · @Ashish Dongol

Source Document for the Serverless Module (System Design → Serverless). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: What Serverless Means (with the typical architecture), How Lambda Scales (with cold starts), Serverless vs Containers vs VMs, and Serverless Patterns and Pitfalls (with the interview playbook).

## What serverless means

Serverless means you write the business logic and the cloud provider runs, scales and patches everything underneath. You pay per request or per unit of work, not for idle servers. It is a scaling model as much as a hosting model: capacity follows demand automatically, down to zero.

**Four properties define it**

1. **No servers to manage:** no OS patching, capacity planning or instance sizing.
2. **Automatic scaling:** from zero to thousands of concurrent executions with no autoscaling policy.
3. **Pay for use:** billed per request and per millisecond of compute (Lambda), or per read and write (DynamoDB on-demand). Idle costs close to nothing.
4. **Built-in availability:** the service runs across several AZs by default.

**It’s more than functions.** Functions as a service (FaaS) such as AWS Lambda are the compute part. A serverless system is mostly managed services wired together: API Gateway, DynamoDB, S3, SQS, SNS, EventBridge, Step Functions, Cognito and Aurora Serverless. Containers can be serverless too: Fargate and Cloud Run remove server management while keeping the container model.

**The trade:** you give up control (runtime limits, cold starts, vendor-specific APIs) in exchange for less operational work and elastic scaling. It suits spiky or unpredictable traffic, event-driven work and small teams best.

## A typical serverless architecture

A serverless app is a set of small functions, each triggered by an event and each writing to a managed service. How a function is invoked determines how it retries and how errors surface.

*Diagram: Serverless apps are events wired to functions and managed services (serverless architecture · 4 event sources and their invocation types)*

**Sync** invocations (API Gateway) return errors straight to the caller, so the client retries. **Async** invocations (S3, EventBridge) are queued by Lambda and retried twice, then sent to an on-failure destination or DLQ. **Polled** sources (SQS, Kinesis, DynamoDB Streams) are read in batches by Lambda’s event source mapping, which retries until the message succeeds or expires.

## How Lambda scales

Lambda scales by creating more execution environments. Each environment handles one request at a time, so concurrency equals the number of environments in use. Little’s law applies directly:

```latex
\text{concurrency} = \text{requests per second} \times \text{average duration (s)}
```

For example, 5,000 requests per second at 200 ms needs 1,000 concurrent executions. That’s the whole default account quota in a Region.

**Limits that shape designs** (from the [Lambda quotas](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html) and [scaling behaviour](https://docs.aws.amazon.com/lambda/latest/dg/burst-concurrency.html) docs)

| Limit | Value | What it means for you |
| --- | --- | --- |
| Account concurrency per Region | 1,000 by default, can be raised to tens of thousands | One runaway function can starve every other function. New accounts start lower. |
| Scaling rate | Each function can add 1,000 execution environments every 10 seconds | A sudden spike to 10,000 concurrent executions takes about 100 seconds to absorb. Requests over the limit are throttled (HTTP 429). |
| Timeout | 15 minutes | Long jobs belong in Step Functions, Fargate or AWS Batch |
| Memory | 128 MB to 10,240 MB. CPU scales with memory, and 1,769 MB equals one vCPU. | Giving a function more memory often makes it faster and cheaper |
| Payload | 6 MB each way for synchronous calls, 1 MB for asynchronous | Pass large data by S3 reference, not inline |
| Deployment package | 250 MB unzipped, or a 10 GB container image | Fat Spring Boot JARs push this limit |

**Controls you can set**

- **Reserved concurrency** guarantees a function a slice of the pool and also caps it. Use it to protect a database from a flood of functions.
- **Provisioned concurrency** keeps N environments initialised and warm, so there are no cold starts. You pay for them even when they’re idle.

**Cold starts.** A new environment must download the code, start the runtime and run your init code before it handles its first request. For Java with Spring, that can take several seconds. Mitigations:

- **SnapStart:** snapshots the initialised environment and restores from it. It supports [Java 11+, Python 3.12+ and .NET 8+](https://docs.aws.amazon.com/lambda/latest/dg/snapstart.html), and as of July 2026 container images too. There’s no extra charge for Java.
- **Lighter frameworks:** Micronaut, Quarkus or Spring Cloud Function in place of full Spring Boot, or GraalVM native images.
- **Initialise in the handler’s outer scope**, so SDK clients and connections are reused across invocations.
- **Provisioned concurrency** for strict latency targets.
- **Choose language and runtime with care:** Node.js and Python start fast.

## Serverless vs containers vs VMs

No option wins outright. Choose by traffic shape, runtime needs and how much operational work your team can take on.

|  | Lambda (FaaS) | Fargate, Cloud Run (serverless containers) | ECS or EKS on EC2, or plain VMs |
| --- | --- | --- | --- |
| You manage | Code and configuration | A container image plus CPU and memory settings | Instances, OS, patching, cluster capacity |
| Scales to zero | Yes | Cloud Run yes. ECS on Fargate usually keeps a minimum task count. | No |
| Scaling speed | Seconds, per request | Tens of seconds per task | Minutes per instance |
| Max duration | 15 minutes | Unlimited | Unlimited |
| Cold starts | Yes, mitigated by SnapStart or provisioned concurrency | On scale-out only | None once running |
| Pricing | Per request plus GB-seconds | Per vCPU and GB per second while running | Per instance-hour, with Savings Plans or Spot |
| Best for | Spiky, event-driven or low traffic; glue code; scheduled jobs | Containerised APIs with steady traffic; long-running work | High steady utilisation, special hardware (GPU), full control |

**The cost crossover.** Serverless costs almost nothing at low or spiky load, because you pay nothing while idle. At high, steady utilisation, a function billed per millisecond around the clock costs more than a reserved container or instance doing the same work. A common path is to start on Lambda, then move the hot, steady paths to Fargate or ECS once their traffic is predictable. Run the numbers for your own workload with the AWS Pricing Calculator.

**Lock-in is real but often overstated.** Keep business logic in plain Java or TypeScript classes, behind a thin handler adapter, so you can move it to a container later.

## Patterns and pitfalls

Serverless removes servers, not distributed-systems problems. Most serverless incidents come from the same handful of mistakes.

| Pitfall | What goes wrong | Fix |
| --- | --- | --- |
| Too many database connections | 1,000 concurrent functions each open a Postgres connection and exhaust RDS | RDS Proxy, a Data API, DynamoDB, or reserved concurrency as a cap |
| Duplicate processing | Asynchronous invocations and SQS deliver at least once, so a payment is charged twice | Idempotency keys (Powertools for AWS Lambda has an idempotency utility) and conditional writes |
| Retry storms | A failing downstream API gets retried by Lambda, SQS and your SDK together | Set retry limits and backoff, use a DLQ or on-failure destination, and add circuit breakers |
| Recursive loops | A function writes to the same S3 bucket that triggers it, and the bill explodes | Use separate input and output prefixes or buckets. Lambda’s recursive loop detection stops some loops. |
| Orchestrating in code | One function calls another and waits, paying for both while idle | Step Functions for workflows, EventBridge or SNS for fan-out |
| Unexpected throttling | A burst exceeds account concurrency, and unrelated functions start failing | Reserved concurrency for critical functions, quota increases, and a queue in front |
| Timeouts that don’t match | API Gateway times out before Lambda finishes, or the SQS visibility timeout is shorter than the function timeout | Align them. Set SQS visibility to at least 6x the function timeout. |

**Patterns that work well**

- **API backend:** API Gateway or a Lambda function URL, then Lambda, then DynamoDB, with Cognito or JWT authorisers.
- **Queue-based load levelling:** API to SQS to Lambda workers, with batch size and maximum concurrency set to protect downstream systems.
- **Event-driven fan-out:** EventBridge rules route domain events (`OrderPlaced`) to several consumers that don’t know about each other.
- **File pipelines:** an S3 upload triggers a Lambda that processes or resizes the file and writes it to another bucket.
- **Workflows:** Step Functions for multi-step processes with retries, timeouts, compensation (sagas) and waits for human approval.

## Interview playbook and self-check

**When serverless comes up, cover:** why serverless fits this traffic shape, how it scales (concurrency maths, quotas, throttling), cold starts and how you’d mitigate them, how state and database connections are handled, idempotency and failure paths (DLQs, retries), and when you’d move off it (steady high load, long jobs).

**Traps:** calling Lambda “infinitely scalable” (it’s limited by quotas and by whatever sits downstream), forgetting cold starts in a latency-sensitive Java service, direct RDS connections from many functions, and chaining functions synchronously.

- 1\. A Spring Boot API on Lambda has p99 latency of 6 seconds but p50 of 80 ms. What's happening, and what would you do?

  Cold starts: JVM startup plus Spring context initialisation on new environments. Turn on SnapStart, slim the framework (Spring Cloud Function, Micronaut or Quarkus), move initialisation outside the handler, and use provisioned concurrency for strict latency targets. Or move the API to Fargate if its traffic is steady.
- 2\. A marketing email sends 50,000 users to a Lambda-backed endpoint within a minute. What limits do you hit, and how do you design for it?

  Account concurrency (1,000 by default) and the scaling rate of 1,000 new environments per function every 10 seconds, then the database behind it. Raise the quotas, give the function reserved concurrency, put SQS in front of writes for load levelling, cache reads at the CDN, and use RDS Proxy or DynamoDB.
- 3\. An SQS-triggered Lambda sometimes charges a customer twice. Why, and what's the fix?

  SQS delivers at least once. A message whose visibility timeout runs out during a slow run, or a partial batch failure, gets processed again. Make the handler idempotent with an idempotency key stored by conditional write, report partial batch failures, and set visibility to well over the function timeout.
- 4\. When would you move a workload off Lambda?

  When it runs at high, steady utilisation (containers or reserved instances become cheaper), when jobs exceed 15 minutes, when it needs GPUs or special hardware, when it needs long-lived connections or in-memory state, or when cold starts can’t be engineered away within the latency budget.

**Sources:** [Lambda quotas](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html) · [Lambda scaling behavior](https://docs.aws.amazon.com/lambda/latest/dg/burst-concurrency.html) · [Understanding Lambda function scaling](https://docs.aws.amazon.com/lambda/latest/dg/lambda-concurrency) · [Lambda SnapStart](https://docs.aws.amazon.com/lambda/latest/dg/snapstart.html) · [SnapStart for container images](https://aws.amazon.com/about-aws/whats-new/2026/07/aws-lambda-snapstart-container/)
