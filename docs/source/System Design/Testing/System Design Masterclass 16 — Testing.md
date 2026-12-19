# System Design Masterclass 16 — Testing

Dec 17, 2026 · @Ashish Dongol

Source Document for the Testing Module (System Design → Testing). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: Test Strategy, Unit and Integration Tests, Contract and End-to-End Tests, and Load, Chaos and Production Testing (with the interview playbook).

## Test strategy

A good test strategy gives the most confidence per minute of pipeline time. Lots of fast, focused tests at the bottom; fewer slow, broad tests at the top; and production monitoring as the final safety net, because no test suite catches everything.

**The test pyramid (and its variants)**

| Level | Scope | Speed | How many | Catches |
| --- | --- | --- | --- | --- |
| Unit | One class or function, dependencies faked | Milliseconds | Many | Logic errors, edge cases |
| Integration | Your code + a real DB, queue or HTTP layer | Seconds | Some | Wiring, SQL, serialisation, config |
| Contract | The API agreement between two services | Seconds | Per consumer–provider pair | Breaking API changes |
| End-to-end | Whole system through the UI or public API | Minutes | Few, critical journeys only | Cross-service failures |
| Non-functional | Load, security, resilience, accessibility | Varies | Targeted | Performance and robustness problems |

For microservices, many teams favour a “testing honeycomb”: more integration tests that use real infrastructure in containers, and fewer mock-heavy unit tests, since most bugs sit at the boundaries.

**What good tests have in common**

- **Fast and deterministic.** A flaky test is worse than none: people learn to ignore red builds.
- **Test behaviour, not implementation,** so refactoring doesn’t break them.
- **Independent:** each test sets up its own data; order doesn’t matter.
- **Readable:** Arrange–Act–Assert or Given–When–Then; the name says what should happen.
- **Run in CI on every change,** with results in minutes.

**Coverage is a guide, not a goal.** 80% line coverage with no assertions is worthless. Mutation testing (PIT for Java, Stryker for JavaScript) checks whether your tests actually catch injected bugs.

## Unit and integration tests

Unit tests pin down business logic. Integration tests prove your code works with real infrastructure. The biggest modern improvement here is running real databases and brokers in throwaway containers instead of mocking them.

**Unit tests**

- Java: JUnit 5 + AssertJ + Mockito. Node/TypeScript: Jest or Vitest.
- Mock only what you don’t own or what’s slow (HTTP clients, clocks, random IDs). Don’t mock the class under test’s own collaborators so heavily that the test just restates the code.
- Inject the clock (`java.time.Clock`) and ID generators so time-dependent logic is testable.
- Property-based tests (jqwik, fast-check) generate hundreds of inputs and find edge cases you wouldn’t think of.

**Integration tests with Testcontainers**

```java
@SpringBootTest
@Testcontainers
class OrderRepositoryIT {
  @Container @ServiceConnection
  static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16-alpine");

  @Autowired OrderRepository repo;

  @Test
  void findsOpenOrdersForTenant() {
    repo.save(new Order("acme", Status.OPEN));
    repo.save(new Order("other", Status.OPEN));
    assertThat(repo.findOpenByTenant("acme")).hasSize(1);
  }
}
```

The same approach works for Kafka, Redis, LocalStack (AWS services), and WireMock for third-party HTTP APIs. Use real Postgres rather than an in-memory H2 database, because H2 behaves differently (SQL dialect, locking, JSON types).

**Spring test slices** start only part of the app for speed: `@WebMvcTest` (controllers), `@DataJpaTest` (repositories), `@JsonTest`. Use full `@SpringBootTest` sparingly.

**Test data.** Builders or factories (`anOrder().withStatus(OPEN).build()`) keep tests readable. Each test creates what it needs and cleans up, or runs in a rolled-back transaction.

## Contract and end-to-end tests

In a microservice system, full end-to-end environments are slow and flaky, and they block everyone. Contract tests give most of the same confidence by checking each service against the agreed API on its own. Keep end-to-end tests for a handful of business-critical journeys.

**Consumer-driven contract testing (Pact)**

1. The consumer (Orders) writes tests describing the requests it makes and the responses it relies on. These produce a contract file.
2. The contract is published to a broker (Pact Broker or PactFlow).
3. The provider (Payments) runs the contract against its real code in its own CI.
4. Before deploying either side, `can-i-deploy` checks that the versions about to go live are compatible.

The provider learns exactly which fields consumers use, so it can change everything else freely. Spring Cloud Contract offers a provider-driven alternative. For events, use schema-registry compatibility checks or Pact message contracts.

**End-to-end tests**

- Use Playwright (or Cypress) for web UIs, and REST Assured, Postman/Newman or k6 for API journeys.
- Cover only the critical paths: sign-up, login, search, checkout, payment.
- Make them resilient: stable selectors (`data-testid`, accessible roles), auto-waiting rather than `sleep`, isolated test accounts and data.
- Run them against a production-like staging environment after deploy, and quarantine flaky tests quickly instead of letting them erode trust.

**Other useful kinds**

- **Snapshot / approval tests** for large outputs such as generated documents or API responses.
- **Security tests:** SAST (Semgrep, CodeQL), dependency scanning (Dependabot, Snyk), DAST (OWASP ZAP) and container image scanning (Trivy) in CI.
- **Migration tests:** run database migrations against a copy of production-shaped data.

## Performance, load and chaos testing

Functional tests prove it works for one user. Performance tests prove it works for a million, and chaos tests prove it keeps working when parts break. Both need a clear target, such as “p99 under 300 ms at 2,000 requests per second”, or results can’t be judged.

| Test | Question | Shape |
| --- | --- | --- |
| Load | Do we meet SLOs at expected peak? | Ramp to expected peak, hold |
| Stress | Where and how do we break? | Keep increasing until failure |
| Spike | Can we survive a sudden surge? | Jump from 10% to 500% instantly |
| Soak / endurance | Do we leak memory or connections over hours? | Moderate load for 8–24 h |
| Capacity | How many requests per instance? | Fixed resources, increasing load |

**Tools:** k6 (JavaScript scripts, CI-friendly), Gatling (Scala/Java DSL), JMeter, Locust (Python), and Distributed Load Testing on AWS for very large runs.

**Doing it well**

- Use realistic traffic mixes and data volumes; a test against an empty database is meaningless.
- Generate load from outside the system under test, and watch the load generator’s own CPU.
- Measure percentiles and error rates, not averages, together with server-side metrics, so you find the bottleneck (DB CPU, connection pool, GC, a downstream limit).
- Watch for coordinated omission: tools that wait for slow responses before sending the next request under-report latency. k6 and Gatling have open-model executors that avoid this.
- Automate a small performance check in CI to catch regressions early.

**Chaos engineering.** Form a hypothesis (“if one AZ’s database replica fails, checkout p99 stays under 1 s”), inject the fault in a controlled way, observe, and limit the blast radius. Start in staging, graduate to production game days. Tools: AWS Fault Injection Service, Chaos Mesh, LitmusChaos, Gremlin, Toxiproxy for network faults in tests.

## Testing in production

Staging never exactly matches production’s traffic, data and scale, so mature teams validate safely in production too. That doesn’t replace pre-production tests: you add controlled, observable, reversible exposure on top of them.

**Techniques**

- **Canary releases:** send 1–5% of traffic to the new version, compare error rates and latency automatically, and roll back on regression (see the CI/CD masterclass).
- **Feature flags:** deploy code dark, then enable it for internal users, then 1%, then everyone. Turn it off instantly without redeploying.
- **Shadow / dark traffic:** copy real requests to the new version and discard its responses, comparing them with the old version’s. Ideal for rewrites and migrations. Side effects (emails, payments) must be stubbed.
- **Synthetic monitoring:** scripted user journeys run against production every minute from several regions.
- **A/B tests:** measure the business effect of a change on real users.
- **Chaos game days** (previous section).

**Guardrails**

- Tag test traffic and test accounts so analytics and billing exclude them.
- Never let tests touch real customers’ money or data.
- Automatic rollback triggers tied to SLO metrics.
- Observability good enough to tell canary and baseline apart.

## Interview playbook and cheat sheet

In design interviews, testing usually comes up as “how would you make sure this works?” or “how do you ship safely?”. Answer in layers: unit and integration in CI, contract tests between services, a load test against the stated scale, then canary and monitoring in production.

**Questions to practise**

- [ ] How would you test a payment service that calls Stripe?
- [ ] Your E2E suite takes 90 minutes and fails randomly. What do you change?
- [ ] How do you stop one team’s API change breaking another team’s service?
- [ ] How would you load test a flash-sale system before the event?
- [ ] Mocks vs Testcontainers: trade-offs?
- [ ] What does testing in production mean, and how do you do it safely?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Business logic | Unit tests (JUnit / Jest), property-based tests |
| DB, queue, cache wiring | Testcontainers / LocalStack integration tests |
| Third-party APIs | WireMock stubs + a few sandbox tests |
| Service compatibility | Consumer-driven contracts (Pact) |
| Critical user journeys | Few E2E tests (Playwright) |
| Scale | k6 / Gatling load, stress, soak tests |
| Resilience | Fault injection, chaos game days |
| Safe rollout | Canary + feature flags + synthetic checks |
| Test quality | Mutation testing, flake tracking |
