# Spring Boot interview questions (150)

Dec 19, 2026 · @Ashish Dongol

Source Document for the Questions of the Spring Boot Module (Tech Stack → Spring Boot), beside `Spring Boot masterclass (topic-led edition).md` (ADR-0001). Each Topic’s Questions draw on the range its masterclass part names.

There are 150 questions in 10 sections. Each section matches one module of the Spring Boot masterclass, and the masterclass column (for example 4.8) points to where each answer is taught. The questions target Spring Boot 4.x on Spring Framework 7 and Java 17+ (Boot 4.2.0 is the current stable release, per the [Spring Boot docs](https://docs.spring.io/spring-boot/3.3.9/upgrading.html)). Most interviewers still accept Boot 3 answers.

Answers are taught in the [Spring Boot masterclass](https://claude.ai/artifact/F6eLnntiXUCf3ks8Cynhpu). The companion bank is [Java interview questions (150)](https://claude.ai/artifact/WmJu9SRdg9YECF8gHs6eS2).

**Level key:** B = basic. I = intermediate, typical for 2–5 years of experience. A = advanced or design-level.

**How to practise:** for each answer, give the concept, the annotation or config, a short code sketch, and one production pitfall you have seen or would watch for.

## 1. Spring Core: IoC, DI, beans and AOP (Q1–18)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 1 | What are Inversion of Control and Dependency Injection? Why do they matter? | B | 1.1 |
| 2 | BeanFactory vs ApplicationContext. | B | 1.2 |
| 3 | `@Component` vs `@Service` vs `@Repository` vs `@Controller`. Is there any functional difference? | B | 1.3 |
| 4 | `@Bean` vs `@Component`: when must you use `@Bean`? | B | 1.3 |
| 5 | What is the difference between full `@Configuration` and lite mode (`proxyBeanMethods = false`)? | A | 1.3 |
| 6 | Constructor vs setter vs field injection. Why is constructor injection recommended? | B | 1.4 |
| 7 | Two beans implement the same interface. How do `@Qualifier` and `@Primary` resolve it? How do you inject all of them? | I | 1.4 |
| 8 | List the bean scopes. Singleton vs prototype. | B | 1.5 |
| 9 | What goes wrong when you inject a prototype bean into a singleton? How do `ObjectProvider` and `@Lookup` fix it? | A | 1.5 |
| 10 | Walk through the bean lifecycle, from instantiation to destruction. | I | 1.6 |
| 11 | BeanPostProcessor vs BeanFactoryPostProcessor. | A | 1.6 |
| 12 | What is a circular dependency? Why does Spring Boot reject it by default, and how do you fix it? | I | 1.7 |
| 13 | What is AOP? Explain aspect, advice types, pointcut and join point. | I | 1.8 |
| 14 | JDK dynamic proxy vs CGLIB proxy. Why can’t Spring proxy final classes or methods? | A | 1.8 |
| 15 | Why does `@Transactional` or `@Async` not work when a method calls another method in the same class? | I | 1.8 |
| 16 | Are singleton beans thread-safe? | I | 1.5 |
| 17 | How do application events, `@EventListener` and `@TransactionalEventListener` work? | I | 1.9 |
| 18 | What do `@Lazy`, `@DependsOn` and `spring.main.lazy-initialization` do, and what are the trade-offs? | I | 1.6 |

## 2. Spring Boot fundamentals (Q19–35)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 19 | What is Spring Boot, and how is it different from the Spring Framework? | B | 2.1 |
| 20 | What are starters? What does `spring-boot-starter-web` pull in? | B | 2.1 |
| 21 | Which three annotations make up `@SpringBootApplication`? | B | 2.2 |
| 22 | What happens, step by step, when `SpringApplication.run()` executes? | I | 2.2 |
| 23 | How does auto-configuration work internally? Where does Boot find the auto-configuration classes? | A | 2.3 |
| 24 | Explain `@ConditionalOnClass`, `@ConditionalOnMissingBean` and `@ConditionalOnProperty` with examples. | I | 2.3 |
| 25 | How do you exclude or override an auto-configuration? How do you see which ones were applied? | I | 2.3 |
| 26 | How would you write your own Spring Boot starter? | A | 2.3 |
| 27 | In what order does Boot read property sources? Which one wins? | I | 2.4 |
| 28 | `@Value` vs `@ConfigurationProperties`. How do you validate configuration at startup? | I | 2.4 |
| 29 | `application.properties` vs `application.yml`. What is relaxed binding? | B | 2.4 |
| 30 | How do profiles work? How do you activate one, and what are profile-specific files? | B | 2.5 |
| 31 | How do you manage secrets such as database passwords in a Spring Boot app? | I | 2.4 |
| 32 | How does the embedded server work? How do you switch from Tomcat to Jetty? What is inside the executable jar? | I | 2.6 |
| 33 | CommandLineRunner vs ApplicationRunner. What other startup hooks exist? | B | 2.7 |
| 34 | How does logging work in Boot? How do you change levels and enable structured (JSON) logs? | I | 2.7 |
| 35 | What changed from Boot 2 to 3 to 4 (javax to jakarta, Java 17 baseline, modular jars, Jackson 3)? | I | 2.8 |

## 3. Web and REST APIs (Q36–55)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 36 | Walk through how the DispatcherServlet handles a request. | I | 3.1 |
| 37 | `@Controller` vs `@RestController`. | B | 3.2 |
| 38 | `@PathVariable` vs `@RequestParam` vs `@RequestBody`. | B | 3.2 |
| 39 | Explain GET, POST, PUT, PATCH and DELETE. Which are safe, and which are idempotent? | B | 3.6 |
| 40 | How do you return the correct HTTP status codes with `ResponseEntity`? | B | 3.3 |
| 41 | How does JSON serialisation work (Jackson, message converters)? Why return DTOs instead of entities? | I | 3.3 |
| 42 | How does Bean Validation work? `@Valid` vs `@Validated`. What are validation groups? | I | 3.4 |
| 43 | Write a custom validation annotation. | I | 3.4 |
| 44 | How do you handle exceptions globally with `@RestControllerAdvice`? | B | 3.5 |
| 45 | What is `ProblemDetail` (RFC 9457), and how does Spring support it? | I | 3.5 |
| 46 | Compare API versioning strategies. How does Spring Framework 7’s built-in versioning work? | A | 3.6 |
| 47 | How do you implement pagination and sorting with `Pageable`? | I | 3.6 |
| 48 | Filter vs HandlerInterceptor vs AOP aspect: when do you use each? | I | 3.7 |
| 49 | What is CORS, and how do you configure it in Spring? | I | 3.7 |
| 50 | RestTemplate vs RestClient vs WebClient. Which would you choose today? | I | 3.8 |
| 51 | What are HTTP service clients (`@HttpExchange`)? How do they compare with OpenFeign? | A | 3.8 |
| 52 | How do you set timeouts and retries on outbound HTTP calls? | I | 3.8 |
| 53 | How do you handle file upload and download? How do you set multipart size limits? | I | 3.9 |
| 54 | How do you document an API with OpenAPI (springdoc)? | B | 3.9 |
| 55 | Design a REST API for orders: endpoints, status codes and error model. | I | 3.6 |

## 4. Data access: JPA, Hibernate and transactions (Q56–80)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 56 | JPA vs Hibernate vs Spring Data JPA: how do they relate? | B | 4.2 |
| 57 | When would you choose JdbcTemplate or JdbcClient over JPA? | I | 4.1 |
| 58 | What does an entity need? Compare `@GeneratedValue` IDENTITY and SEQUENCE, including their effect on batch inserts. | I | 4.3 |
| 59 | Explain the entity states: transient, managed, detached, removed. | I | 4.5 |
| 60 | What is the persistence context (first-level cache)? How does dirty checking work? | I | 4.5 |
| 61 | `save()` vs `saveAndFlush()`. `persist()` vs `merge()`. | I | 4.5 |
| 62 | Map a bidirectional `@OneToMany`/`@ManyToOne`. What is the owning side, and what does `mappedBy` mean? | I | 4.4 |
| 63 | What are the default fetch types? What causes `LazyInitializationException`? | I | 4.4 |
| 64 | What is the N+1 query problem? Give three ways to fix it. | I | 4.7 |
| 65 | Explain the cascade types and `orphanRemoval`. | I | 4.4 |
| 66 | How do derived query methods work? `@Query` with JPQL vs a native query. | B | 4.6 |
| 67 | Interface, class (DTO) and record projections: when do you use each? | I | 4.6 |
| 68 | Pagination with `Pageable`. Page vs Slice. | I | 4.6 |
| 69 | How do you build dynamic search queries (Specifications, Criteria API, Querydsl)? | A | 4.6 |
| 70 | How does `@Transactional` work under the hood? | I | 4.8 |
| 71 | Explain the propagation types. REQUIRED vs REQUIRES\_NEW, with a real use case. | I | 4.8 |
| 72 | Explain the isolation levels and the anomalies each one prevents. | A | 4.8 |
| 73 | Why doesn’t a checked exception roll back a transaction by default? How do you change that? | I | 4.8 |
| 74 | What does `@Transactional(readOnly = true)` actually do? | I | 4.8 |
| 75 | Optimistic vs pessimistic locking. How does `@Version` work? | A | 4.9 |
| 76 | How do you size and tune the HikariCP connection pool? | I | 4.10 |
| 77 | Why use Flyway or Liquibase? Why should `ddl-auto` never be `update` in production? | I | 4.10 |
| 78 | What is Open Session in View? Why do many teams turn it off? | A | 4.10 |
| 79 | How should you implement `equals`/`hashCode` on JPA entities? Why is Lombok `@Data` risky on entities? | A | 4.3 |
| 80 | How do you add auditing (`@CreatedDate`, `@LastModifiedBy`) and soft delete? | I | 4.11 |

## 5. Spring Security, JWT and OAuth2 (Q81–97)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 81 | Explain the Spring Security architecture: DelegatingFilterProxy, FilterChainProxy and SecurityFilterChain. | I | 5.1 |
| 82 | Walk through what happens internally when a user logs in (AuthenticationManager, providers, SecurityContext). | I | 5.2 |
| 83 | Configure a `SecurityFilterChain` bean with the lambda DSL. What replaced `WebSecurityConfigurerAdapter`? | B | 5.1 |
| 84 | What do `UserDetailsService` and `PasswordEncoder` do? Why BCrypt and not SHA-256? | B | 5.2 |
| 85 | Authentication vs authorisation. | B | 5.3 |
| 86 | Roles vs authorities. Why does `hasRole("ADMIN")` check for `ROLE_ADMIN`? | I | 5.3 |
| 87 | How does method security work with `@PreAuthorize`? Give an example that uses method arguments. | I | 5.3 |
| 88 | What is inside a JWT? How do you implement stateless JWT authentication? | I | 5.4 |
| 89 | How does a resource server validate a JWT using the issuer’s JWKS endpoint? | I | 5.4 |
| 90 | Access tokens vs refresh tokens. How can you revoke a JWT before it expires? | A | 5.4 |
| 91 | Explain the OAuth2 authorization code flow with PKCE, and the client credentials flow. | I | 5.5 |
| 92 | OAuth2 vs OpenID Connect. | I | 5.5 |
| 93 | What is CSRF? When is it safe to disable CSRF protection? | I | 5.6 |
| 94 | How do sessions work in Spring Security? How do you make an API stateless? | I | 5.6 |
| 95 | How do you secure service-to-service calls between microservices? | A | 5.5 |
| 96 | How do you prevent SQL injection and other OWASP Top 10 issues in a Spring app? | I | 5.7 |
| 97 | How do you test secured endpoints (`@WithMockUser`, JWT test support)? | I | 6.4 |

## 6. Testing (Q98–110)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 98 | Unit vs integration vs end-to-end tests in a Spring app. What does your test pyramid look like? | B | 6.1 |
| 99 | What is included in `spring-boot-starter-test`? | B | 6.1 |
| 100 | Mock vs spy. How do `when`, `verify` and `ArgumentCaptor` work in Mockito? | B | 6.2 |
| 101 | What does `@SpringBootTest` load? Explain its `webEnvironment` options. | I | 6.3 |
| 102 | How do you test a controller with `@WebMvcTest` and MockMvc? | I | 6.4 |
| 103 | What does `@DataJpaTest` set up? Why is H2 risky, and how do Testcontainers help? | I | 6.5 |
| 104 | Why was `@MockBean` replaced by `@MockitoBean`? How do you use it? | I | 6.6 |
| 105 | How does test context caching work? Why does a test suite get slow? | A | 6.3 |
| 106 | How do you test validation errors and exception responses? | I | 6.4 |
| 107 | How do you test endpoints protected by Spring Security? | I | 6.4 |
| 108 | How do you mock an external HTTP API (WireMock, MockRestServiceServer)? | I | 6.7 |
| 109 | `@Transactional` on a test rolls back by default. Which bugs can that hide? | A | 6.3 |
| 110 | What is consumer-driven contract testing (Spring Cloud Contract, Pact)? | A | 6.7 |

## 7. Actuator and observability (Q111–120)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 111 | What is Spring Boot Actuator? Name the endpoints you use most. | B | 7.1 |
| 112 | How do you expose and secure Actuator endpoints safely? | I | 7.1 |
| 113 | Liveness vs readiness probes. How does Boot support them in Kubernetes? | I | 7.2 |
| 114 | Write a custom `HealthIndicator`. | I | 7.2 |
| 115 | What is Micrometer? Add a custom counter and timer. | I | 7.3 |
| 116 | How does distributed tracing work (trace id, span, context propagation, OpenTelemetry)? | I | 7.4 |
| 117 | How do you put a correlation id into every log line with MDC? | I | 7.5 |
| 118 | How does graceful shutdown work in Spring Boot? | I | 7.6 |
| 119 | How do you enable structured JSON logging in Boot, and why would you? | I | 7.5 |
| 120 | One endpoint is slow in production. How do you find out why? | A | 7.4 |

## 8. Microservices, Spring Cloud and messaging (Q121–135)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 121 | Monolith vs microservices: when is each the right choice? | B | 8.1 |
| 122 | How do services find each other (Eureka vs Kubernetes DNS)? | I | 8.2 |
| 123 | What does an API gateway do? How does Spring Cloud Gateway fit in? | I | 8.2 |
| 124 | How do you centralise configuration across services (Config Server, AWS Parameter Store)? | I | 8.3 |
| 125 | Explain the circuit breaker pattern and its three states. Configure one with Resilience4j. | I | 8.4 |
| 126 | How do you retry safely? Why do retries need backoff, jitter and idempotency? | I | 8.4 |
| 127 | Synchronous REST vs asynchronous messaging between services. | I | 8.5 |
| 128 | Explain Kafka with Spring: producers, consumers, consumer groups, partitions and ordering. | I | 8.6 |
| 129 | At-most-once, at-least-once and exactly-once delivery. How do you build an idempotent consumer and a dead-letter queue? | A | 8.6 |
| 130 | What is the Saga pattern? Choreography vs orchestration. | A | 8.7 |
| 131 | What is the transactional outbox pattern, and which problem does it solve? | A | 8.7 |
| 132 | Database per service: how do you report across services? | I | 8.8 |
| 133 | How do you stop one slow service from taking down the others (timeouts, bulkheads, fallbacks)? | I | 8.4 |
| 134 | How would you break a monolith into services (strangler fig)? | A | 8.1 |
| 135 | Design an order flow across order, payment and inventory services. | A | 8.7 |

## 9. Caching, async, scheduling, reactive and performance (Q136–145)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 136 | How does the Spring cache abstraction work? `@Cacheable` vs `@CachePut` vs `@CacheEvict`. | I | 9.1 |
| 137 | How do you invalidate caches and run a distributed cache with Redis? | A | 9.1 |
| 138 | How does `@Async` work? Which return types does it support, and what happens to exceptions? | I | 9.2 |
| 139 | How does `@Scheduled` work? What goes wrong when three instances run the same job, and how do you fix it? | I | 9.3 |
| 140 | How do you enable virtual threads in Spring Boot, and what changes when you do? | I | 9.4 |
| 141 | Spring MVC vs WebFlux: when is reactive worth it? | I | 9.5 |
| 142 | Mono vs Flux. What happens if you make a blocking call inside a reactive pipeline? | A | 9.5 |
| 143 | How do you cut startup time and memory (lazy init, CDS/AOT cache, GraalVM native image)? | A | 9.6 |
| 144 | How would you rate-limit an API? | I | 9.6 |
| 145 | Memory keeps growing and latency is rising. How do you profile and fix a Boot app? | A | 9.6 |

## 10. Deployment and production (Q146–150)

| Q | Question | Level | Masterclass |
| --- | --- | --- | --- |
| 146 | How do you containerise a Boot app? Dockerfile vs Buildpacks, and layered jars. | I | 10.1 |
| 147 | What are your options for deploying a Boot app on AWS (ECS Fargate, EKS, Elastic Beanstalk, Lambda)? | I | 10.2 |
| 148 | Describe a CI/CD pipeline for a Spring Boot service. | I | 10.3 |
| 149 | How do you deploy with zero downtime when the release includes a database migration? | A | 10.3 |
| 150 | What is on your production-readiness checklist for a new service? | I | 10.4 |
