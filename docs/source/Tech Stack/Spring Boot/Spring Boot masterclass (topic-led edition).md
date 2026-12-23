# Spring Boot masterclass (topic-led edition)

Dec 19, 2026 · @Ashish Dongol

Source Document for the Spring Boot Module (Tech Stack → Spring Boot). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Parts 1–10 each have a Topic of their own, in order, except the long parts, which split at section boundaries: Part 5 into 5.1–5.6 and 5.7–5.9, Part 8 into 8.1–8.6 and 8.7–8.10, and Part 9 into 9.1–9.4 and 9.5–9.8. Its companion, `Spring Boot interview questions (150).md`, is the Module’s other Source Document: the Topics’ Questions draw on it. The playbook’s “Your own story” prompt, if any, stays out of the site.

This is a course on Spring and Spring Boot, taught by building one application from start to finish: an **orders service** for an online shop, which takes orders, stores them, secures them, talks to inventory and payment services, and runs in production on AWS. Each part adds a layer and explains how that part of Spring works underneath.

At the end of each chapter, a **Connects to** line lists the questions in [Spring Boot interview questions (150)](https://claude.ai/artifact/CohP8aGg1oCH4qsjrciNGJ) that the chapter prepares you for, and the **Question finder** at the bottom maps every question back to its chapter. Java fundamentals that Spring relies on, such as proxies, reflection, ThreadLocals and virtual threads, are covered in the [Java masterclass (topic-led edition)](https://claude.ai/artifact/UFaUsJU1Tn2rfie3MUi7zu).

The course targets Spring Boot 4.x on Spring Framework 7 and Java 21 or 25. Spring Boot 4.2.0 is the current stable release, per the [Spring Boot docs](https://docs.spring.io/spring-boot/3.3.9/upgrading.html). Where Boot 3 differs in a way you’re likely to meet, the text says so.

## Part 1 — The Spring container

### 1.1 Inversion of Control and dependency injection

The orders service needs a repository to store orders, a payment gateway to charge customers and an event publisher to announce new orders. Without a framework, `OrderService` would construct those itself, hard-wiring the production payment gateway, its credentials and its configuration into the class. Testing it would mean talking to a real payment provider.

**Inversion of Control** reverses that: the class stops creating its collaborators, and something outside supplies them. **Dependency injection** is how Spring does it. The class simply declares what it needs, usually as constructor parameters, and the **container** decides which implementations to provide:

```java
@Service
public class OrderService {
    private final OrderRepository orders;
    private final PaymentGateway payments;

    public OrderService(OrderRepository orders, PaymentGateway payments) {   // Spring calls this
        this.orders = orders;
        this.payments = payments;
    }
}
```

Now `OrderService` depends only on interfaces. Production gets the real Stripe gateway, a local profile gets a fake, and a unit test passes a mock straight into the constructor with no Spring at all. The container also becomes the single place where cross-cutting behaviour, such as transactions and security, can be attached (Part 2).

**Connects to:** Q1

### 1.2 The ApplicationContext

Spring’s container is the **`ApplicationContext`**. At its core is a `BeanFactory`, which creates objects (beans) and wires them together. The `ApplicationContext` builds on that with what an application needs:

- it creates singleton beans **eagerly at startup**, so a missing dependency or bad setting fails immediately rather than on the first request;
- it publishes and delivers **events** (1.7);
- it holds the **`Environment`**: properties and active profiles;
- it loads resources, resolves messages for internationalisation, and registers the post-processors that power annotations and AOP.

Spring Boot creates the right kind of context for you, a servlet web context for an MVC application, when `SpringApplication.run` starts.

**Connects to:** Q2

### 1.3 Declaring beans

Spring finds beans in two main ways.

**Component scanning** looks for classes annotated with `@Component` or one of its specialisations, in the main application’s package and below:

- `@Service` for business logic. It behaves exactly like `@Component`, but tells readers what the class is;
- `@Repository` for data access. Spring adds **exception translation**, turning database-specific exceptions into its own `DataAccessException` hierarchy;
- `@Controller` and `@RestController` for the web layer, which Spring MVC scans for request mappings.

**`@Bean` methods** in a `@Configuration` class create beans in code. You need them for classes you can’t annotate, which come from libraries, and for objects that need logic to build:

```java
@Configuration(proxyBeanMethods = false)
class InfrastructureConfig {
    @Bean Clock clock() { return Clock.systemUTC(); }                  // tests can swap in a fixed clock
    @Bean S3Client s3(AwsProperties aws) {                             // dependencies arrive as parameters
        return S3Client.builder().region(Region.of(aws.region())).build();
    }
}
```

By default, `@Configuration` classes are **proxied** with CGLIB (`proxyBeanMethods = true`). If one `@Bean` method calls another, the proxy intercepts the call and returns the existing singleton rather than building a second object. With `proxyBeanMethods = false` (**lite mode**), there’s no proxy: startup is faster and native images are simpler, but calling one `@Bean` method from another really does create a new object. So in lite mode, take dependencies as method parameters, as above. Spring Boot’s own auto-configuration classes all use lite mode.

**Connects to:** Q3, Q4, Q5

### 1.4 How injection works, and choosing between candidates

Spring can inject through a constructor, a setter or a field. **Constructor injection** is the one to use. It lets fields be `final`, so the object is immutable and safe to share between threads. It makes it impossible to create a half-wired object. It lets tests build the class with plain `new`. And a constructor with eight parameters is an honest signal that the class does too much. With a single constructor, `@Autowired` isn’t even needed, and Lombok’s `@RequiredArgsConstructor` can generate it. Setter injection suits the rare optional dependency. Field injection hides dependencies and makes tests depend on Spring, so avoid it.

Injection works **by type**. When the shop supports two payment providers, two beans implement `PaymentGateway`, and Spring can’t choose on its own (`NoUniqueBeanDefinitionException`). There are several ways to resolve that:

```java
@Component @Primary class StripeGateway implements PaymentGateway { }   // the default choice
@Component("paypal") class PaypalGateway implements PaymentGateway { }

OrderService(PaymentGateway gateway) { }                                 // receives Stripe
RefundService(@Qualifier("paypal") PaymentGateway gateway) { }           // asks for one by name
PaymentRouter(Map<String, PaymentGateway> gatewaysByName) { }            // receives all of them, keyed by bean name
ReportService(ObjectProvider<PaymentGateway> gateways) { }              // lazy, optional access
```

`@Qualifier` overrides `@Primary`. Injecting a `List` or `Map` of every implementation is a neat way to implement the Strategy pattern: adding a provider means adding a bean, and no `switch` statement changes.

**Connects to:** Q6, Q7

### 1.5 Bean scopes and thread safety

A bean’s **scope** decides how many instances exist. The default, **singleton**, means one instance per application context. **Prototype** creates a new instance every time one is requested, and Spring doesn’t manage its destruction. Web applications add **request** and **session** scopes, plus `application` and `websocket`.

Mixing scopes has a classic trap. A singleton is created once, so a prototype injected into it is also injected **once**, and every call then uses the same “prototype”. To get a fresh instance each time, inject an `ObjectProvider<T>` and call `getObject()`, use a `@Lookup` method, or give the prototype a scoped proxy.

Singletons are **not thread-safe** automatically. One `OrderService` instance serves every request thread at the same moment. That is safe only if the bean is **stateless**: its fields hold only other thread-safe beans and configuration, and anything about a particular request lives in local variables and method parameters. Storing “the current customer” or a running total in a field is a race condition. Genuinely shared state needs concurrent data structures or locks (Java masterclass Part 6), or belongs in the database or a cache.

**Connects to:** Q8, Q9, Q16

### 1.6 The bean lifecycle

When the context starts, each singleton goes through the same sequence:

1. Spring reads the **bean definitions** from scanning, `@Bean` methods and auto-configuration.
2. **`BeanFactoryPostProcessor`s** may modify those definitions before any bean exists. This is where `${...}` placeholders are resolved.
3. The bean is **instantiated**, through its constructor.
4. Remaining dependencies are **injected** into fields and setters.
5. *Aware* callbacks run (`BeanNameAware`, `ApplicationContextAware`).
6. **`BeanPostProcessor`s** run their before-initialisation step.
7. **Initialisation** callbacks run: `@PostConstruct`, then `afterPropertiesSet()`, then any custom init method.
8. `BeanPostProcessor`s run their after-initialisation step. **This is where proxies are created**, so the object other beans receive may be a proxy wrapping yours (Part 2).
9. The bean is in service. When every singleton is ready, Spring publishes `ApplicationReadyEvent`.
10. At shutdown, `@PreDestroy` and other destroy callbacks run.

The two kinds of post-processor are easy to confuse. A `BeanFactoryPostProcessor` works on **definitions**, the metadata, before any bean is created. A `BeanPostProcessor` works on **instances** as they are initialised, and can return a different object, such as a proxy. Much of Spring’s annotation magic, including `@Autowired`, `@Transactional`, `@Async` and `@Scheduled`, is implemented by `BeanPostProcessor`s.

By default every singleton is created at startup. `@Lazy` delays a bean until first use (and at an injection point, injects a proxy that resolves it later). `@DependsOn` forces an ordering that injection doesn’t express. `spring.main.lazy-initialization=true` makes every bean lazy, which speeds up startup but moves configuration errors from startup to the first request, so it is mainly useful in development.

**Connects to:** Q10, Q11, Q18

### 1.7 Circular dependencies

Suppose `OrderService` needs `CustomerService` and `CustomerService` needs `OrderService`. With constructor injection neither can be built first, and Spring fails at startup with a `BeanCurrentlyInCreationException` that shows the cycle. Field injection used to hide such cycles by handing out half-built beans. **Since Spring Boot 2.6, circular references are refused by default.**

A cycle is a design problem: two classes have tangled responsibilities. The best fix is to extract the shared logic into a third bean that both depend on. Alternatives are to replace the call back with an event (1.8), or to inject `ObjectProvider<T>` or a `@Lazy` reference on one side. Setting `spring.main.allow-circular-references=true` brings back the old behaviour, but only hides the problem.

**Connects to:** Q12

### 1.8 Application events

When an order is placed, several things should follow: a confirmation email, a loyalty-points update, an analytics record. If `OrderService` called each of those services directly, it would depend on all of them. **Events** decouple them: the service publishes what happened, and any number of listeners react.

```java
public record OrderPlaced(long orderId, String customerEmail) {}

@Service
class OrderService {
    private final ApplicationEventPublisher events;
    @Transactional
    public Order place(PlaceOrder command) {
        Order order = orders.save(Order.from(command));
        events.publishEvent(new OrderPlaced(order.getId(), command.email()));
        return order;
    }
}

@Component
class ConfirmationEmailListener {
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Async
    void send(OrderPlaced event) { mailer.sendConfirmation(event); }
}
```

A plain `@EventListener` runs **synchronously**, on the publisher’s thread and inside its transaction, so an exception in the listener can roll back the order. `@TransactionalEventListener` holds the event until the transaction reaches a phase, by default after a successful commit, which is what side effects like emails need: no email for an order that was rolled back. Adding `@Async` (Part 8) moves the work off the request thread.

These events live in memory. If the application crashes between the commit and the listener running, the email is never sent. When delivery must be guaranteed, and especially between services, use the transactional outbox pattern (Part 9).

**Connects to:** Q17

## Part 2 — How Spring adds behaviour: proxies and AOP

This short part explains the single mechanism behind `@Transactional`, `@Async`, `@Cacheable`, `@PreAuthorize`, `@Retryable` and more. Understanding it explains most of the surprising behaviour people meet in Spring.

### 2.1 Aspect-oriented programming

Some concerns cut across many classes: transactions, security checks, logging, timing, retries, caching. Writing them into every method would bury the business logic. **Aspect-oriented programming** keeps them separate:

- an **aspect** is a class containing the cross-cutting logic;
- a **join point** is a place it can apply, which in Spring always means a method call on a bean;
- a **pointcut** is an expression choosing join points, such as every method in a package, or every method carrying an annotation;
- **advice** is the code that runs: `@Before`, `@AfterReturning`, `@AfterThrowing`, `@After` (like `finally`), or `@Around`, which wraps the call and controls whether, and with what arguments, it proceeds.

For example, timing every method marked `@Timed` in the orders service:

```java
@Aspect @Component
class TimingAspect {
    @Around("@annotation(com.acme.orders.Timed)")
    Object time(ProceedingJoinPoint call) throws Throwable {
        long start = System.nanoTime();
        try { return call.proceed(); }
        finally { log.info("{} took {} ms", call.getSignature().toShortString(), (System.nanoTime() - start) / 1_000_000); }
    }
}
```

**Connects to:** Q13

### 2.2 Proxies

Spring applies aspects at runtime by wrapping a bean in a **proxy**. When a `BeanPostProcessor` sees that a bean needs advice, for example because a method has `@Transactional`, it returns a proxy instead of the original object, and **every other bean receives the proxy**. A call to `orderService.place(...)` goes to the proxy, which runs the advice (begin a transaction), calls the real method, then runs the rest of the advice (commit or roll back).

There are two ways to build the proxy:

- a **JDK dynamic proxy** implements the bean’s **interfaces**. Other beans can then inject it only by the interface type;
- a **CGLIB proxy** generates a **subclass** of the bean’s class at runtime and overrides its methods. This is Spring Boot’s default.

Because CGLIB works by subclassing and overriding, it cannot proxy a `final` class, and it silently cannot intercept `final`, `private` or `static` methods. Putting `@Transactional` on one of those does nothing at all, with no warning.

**Connects to:** Q14

### 2.3 The self-invocation trap

The proxy only sees calls that come **through** it. When a method inside the bean calls another method on `this`, the call goes directly to the real object and bypasses the proxy, so annotations on the inner method are ignored:

```java
@Service
class OrderImportService {
    public void importAll(List<PlaceOrder> commands) {
        commands.forEach(this::importOne);          // calls on 'this' skip the proxy
    }
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void importOne(PlaceOrder command) { }   // so no new transaction is started per order
}
```

The clean fix is to move `importOne` into a separate bean and inject it. Alternatives are injecting the bean into itself lazily, using `TransactionTemplate` to manage the transaction in code, or switching to AspectJ weaving, which modifies the bytecode itself. The same trap affects every proxy-based annotation: `@Async`, `@Cacheable`, `@PreAuthorize`, `@Retryable` and your own aspects.

**Connects to:** Q15

## Part 3 — What Spring Boot adds

### 3.1 From Spring to Spring Boot

The Spring Framework gives you the container, Spring MVC, data access, transactions and much more, but on its own you choose compatible library versions, configure each piece, and deploy to an application server. **Spring Boot** is an opinionated layer that removes that work:

- **starters** bundle compatible dependencies, with versions managed by Boot;
- **auto-configuration** creates sensible beans based on what is on the classpath and in your properties;
- an **embedded web server** makes the application a runnable jar;
- **externalised configuration** and **profiles** adapt one build to every environment;
- **Actuator** adds health checks, metrics and operational endpoints.

To start the orders service you add a handful of starters. In **Boot 4 the starters are modular**: one per technology, each with a matching test starter, and the web starter is now called `spring-boot-starter-webmvc` (previously `spring-boot-starter-web`). It brings in Spring MVC, embedded Tomcat, Jackson 3 for JSON and validation support. Boot 4 also offers deprecated “classic” starters as a temporary migration bridge ([Spring Boot 4.0 Migration Guide](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide/Antora)).

**Connects to:** Q19, Q20

### 3.2 What happens when the application starts

The orders service’s entry point is a single class:

```java
@SpringBootApplication
public class OrdersApplication {
    public static void main(String[] args) { SpringApplication.run(OrdersApplication.class, args); }
}
```

`@SpringBootApplication` combines three annotations: `@SpringBootConfiguration` (this is a configuration class), `@EnableAutoConfiguration` (switch on auto-configuration) and `@ComponentScan` (scan this class’s package and every package below it). That is why the main class belongs in the root package: a bean in a sibling package won’t be found.

`SpringApplication.run` then:

1. works out the application type (servlet, reactive or neither) from the classpath;
2. prepares the **`Environment`** by reading command-line arguments, environment variables, system properties and `application.yml`, and activating profiles;
3. creates the matching `ApplicationContext`;
4. **refreshes** the context: loads bean definitions from scanning and auto-configuration, runs the post-processors, and creates every singleton (Part 1.6). The embedded web server is created and started during this step;
5. runs every `CommandLineRunner` and `ApplicationRunner`;
6. publishes `ApplicationReadyEvent`, and the service now reports itself ready for traffic.

If startup fails, **failure analysers** print a readable explanation, such as “Port 8080 was already in use”.

**Connects to:** Q21, Q22

### 3.3 How auto-configuration works

Add the JPA starter and a PostgreSQL driver, set `spring.datasource.url`, and a working `DataSource`, `EntityManagerFactory` and transaction manager appear without you writing any configuration. That is auto-configuration, and its mechanism is simple once you see it:

1. `@EnableAutoConfiguration` makes Boot read every jar’s `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` file, which lists auto-configuration classes.
2. Each is an ordinary configuration class whose beans are guarded by **conditions**.
3. Auto-configuration runs **after** your own configuration, and most of its beans are marked `@ConditionalOnMissingBean`, so **if you declare a bean yourself, Boot backs off**.

The common conditions are `@ConditionalOnClass` (a class is on the classpath), `@ConditionalOnMissingBean` (you haven’t defined one), `@ConditionalOnProperty` (a property has a given value; ideal for feature switches), `@ConditionalOnWebApplication`, and `@ConditionalOnThreading` (virtual threads on or off).

You can steer it in four ways: define your own bean to replace Boot’s; set properties (`spring.jackson.*`, `spring.datasource.hikari.*`); register **customizer** beans that adjust Boot’s beans without replacing them; or **exclude** an auto-configuration entirely with `@SpringBootApplication(exclude = ...)` or `spring.autoconfigure.exclude`. To see what happened and why, start with `--debug` to print the **conditions evaluation report**, or call `/actuator/conditions` at runtime.

The same mechanism lets a company write its **own starter**, for example one that sets up a standard audit client and error format for every service: an auto-configuration module with conditional beans, a `@ConfigurationProperties` class, and the imports file, plus an empty starter module that depends on it. Test it with `ApplicationContextRunner`, and name it `acme-audit-spring-boot-starter`, since the `spring-boot-starter-` prefix is reserved for Spring’s own.

**Connects to:** Q23, Q24, Q25, Q26

### 3.4 Externalised configuration

The orders service must run unchanged on a laptop, in a test environment and in production, so its settings live **outside the code**. Boot reads properties from many sources and lets higher-priority sources override lower ones. From highest to lowest, the ones you’ll use most are:

1. command-line arguments (`--server.port=9090`);
2. Java system properties (`-Dserver.port=9090`);
3. **operating-system environment variables** (`SERVER_PORT=9090`);
4. config files **outside** the jar, profile-specific ones first;
5. config files **inside** the jar, profile-specific (`application-prod.yml`) before plain (`application.yml`).

The usual practice is to package sensible defaults in `application.yml` and override them per environment with environment variables. That is how ECS and Kubernetes pass configuration.

**Relaxed binding** maps different spellings to one property: `payments.max-retries` in YAML, `payments.maxRetries`, and the environment variable `PAYMENTS_MAXRETRIES` all mean the same thing. YAML and `.properties` files both work; YAML reads better for nested values, but watch indentation and quote values like `on`, `no` or `010`.

The orders service reads its payment settings into a typed, validated object rather than scattering `@Value` annotations:

```java
@ConfigurationProperties("payments")
@Validated
public record PaymentProperties(
        @NotBlank String apiUrl,
        @DefaultValue("5s") Duration timeout,
        @Min(1) @DefaultValue("3") int maxRetries) {}
```

`@ConfigurationProperties` binds a whole group of settings with type conversion, IDE autocompletion and validation, so a missing or invalid value **stops startup** with a clear message. `@Value("${...}")` suits a single value or a SpEL expression.

**Secrets** never go into the repository, not even in `application-prod.yml`. Inject them at runtime as environment variables from a secret store, or load them directly from **AWS Secrets Manager** or **Parameter Store** with Spring Cloud AWS (`spring.config.import=aws-secretsmanager:...`), or from HashiCorp Vault. Prefer IAM roles over access keys entirely, and keep the `env` and `configprops` Actuator endpoints unexposed in production.

**Connects to:** Q27, Q28, Q29, Q31

### 3.5 Profiles

**Profiles** switch configuration and beans per environment. Activate one with `SPRING_PROFILES_ACTIVE=prod` (or any property source), or with `@ActiveProfiles` in tests. A profile-specific file such as `application-prod.yml` loads on top of `application.yml`. `@Profile("!prod")` on a bean registers it everywhere except production, which suits a fake payment gateway for local development. Profile groups (`spring.profiles.group.prod=aws,postgres`) activate several at once.

Keep the number of profiles small, and let them differ in **values** rather than in code paths, so what you test is what you run.

**Connects to:** Q30

### 3.6 The embedded server and the executable jar

Boot runs the web server **inside** your application: **Tomcat** by default, or Jetty; reactive applications use Reactor Netty. Boot 4 dropped Undertow, which has no Servlet 6.1 implementation. Server settings live under `server.*`: the port, Tomcat’s thread pool (`server.tomcat.threads.max`, 200 by default), compression, TLS and graceful shutdown.

The Maven or Gradle plugin builds an **executable jar**. Your classes and `application.yml` go in `BOOT-INF/classes`, every dependency goes in `BOOT-INF/lib` as a **nested jar**, and a small launcher (`JarLauncher`) at the root sets up a class loader that can read jars inside a jar, then calls your `main` method. A `layers.idx` file describes how to split the jar into Docker layers (Part 10).

**Connects to:** Q32

### 3.7 Startup hooks and logging

To run code once at startup, implement `CommandLineRunner` (raw arguments) or `ApplicationRunner` (parsed arguments); order several with `@Order`. Listening for `ApplicationReadyEvent` is the best place to start background work such as message consumers, because by then the whole application is ready. Keep startup work quick, because it delays readiness.

Boot logs through **SLF4J**, with **Logback** underneath by default. Set levels per package in configuration, and change them **at runtime** through the Actuator `loggers` endpoint, which is invaluable while investigating a production issue. Since Boot 3.4, **structured JSON logging** is built in (`logging.structured.format.console=ecs`), so log platforms can search by field instead of parsing text (Part 8). Use parameterised messages (`log.info("Order {} placed", id)`), pass exceptions as the last argument so stack traces print, and never log secrets or full personal data.

**Connects to:** Q33, Q34

### 3.8 How Boot has changed

Interviewers often ask about versions, because many companies are migrating:

|  | Boot 2 | Boot 3 | Boot 4 |
| --- | --- | --- | --- |
| Java baseline | 8 | 17 | 17 (21 or 25 recommended) |
| Spring Framework | 5 | 6 | 7 |
| Enterprise APIs | `javax.*` | `jakarta.*` | Jakarta EE 11 |
| Observability | Sleuth | Micrometer Observation and Tracing | OpenTelemetry starter |
| Notable |  | Native images, `RestClient`, virtual threads, `@MockitoBean`, structured logging | Modular starters, Jackson 3, built-in API versioning, HTTP service clients, JSpecify null-safety annotations, Undertow removed |

The recommended path is to reach the latest 3.5.x and clear every deprecation warning first, then upgrade to 4. OpenRewrite recipes and `spring-boot-properties-migrator` automate much of the mechanical work.

**Connects to:** Q35

## Part 4 — Building the web layer

### 4.1 How a request travels through Spring MVC

When a client sends `GET /api/orders/42`, the request passes through these stages:

1. Tomcat accepts the connection and runs the **servlet filters**, including Spring Security’s (Part 6), CORS handling and any of your own.
2. The **`DispatcherServlet`**, Spring MVC’s single front controller, receives the request.
3. A **handler mapping** finds the controller method whose path, HTTP method, headers, content types (and, in Framework 7, API version) match.
4. **Interceptors** run their `preHandle` step.
5. A **handler adapter** invokes the method. **Argument resolvers** fill its parameters from the path, query string, headers or body; a **message converter** (Jackson) turns a JSON body into an object; and `@Valid` triggers validation.
6. The return value goes back through a message converter, which serialises it in the format the client asked for in its `Accept` header (content negotiation).
7. Interceptors run `postHandle` and `afterCompletion`.
8. If anything throws along the way, **exception resolvers** take over, including the one that calls your `@ExceptionHandler` methods (4.5).

**Connects to:** Q36

### 4.2 Controllers

A `@RestController` is a `@Controller` whose methods all return data written straight to the response body (as JSON), rather than the name of a server-side view. Here is the orders API:

```java
@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
class OrderController {
    private final OrderService orders;

    @GetMapping("/{id}")
    OrderResponse get(@PathVariable long id) { return orders.get(id); }

    @GetMapping
    Page<OrderSummary> search(@RequestParam(required = false) OrderStatus status, Pageable page) {
        return orders.search(status, page);
    }

    @PostMapping
    ResponseEntity<OrderResponse> place(@Valid @RequestBody PlaceOrderRequest request, UriComponentsBuilder uri) {
        OrderResponse created = orders.place(request);
        return ResponseEntity.created(uri.path("/api/orders/{id}").build(created.id())).body(created);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void cancel(@PathVariable long id) { orders.cancel(id); }
}
```

`@PathVariable` reads a segment of the URL that identifies a resource. `@RequestParam` reads the query string, for filters and options. `@RequestBody` converts the whole body. `@RequestHeader` reads a header. Keep controllers thin: translate between HTTP and DTOs, validate, and delegate to a service where the business rules and transactions live.

**Connects to:** Q37, Q38

### 4.3 Responses, status codes and JSON

Return `ResponseEntity` when you need to choose the status or headers, and `@ResponseStatus` for a fixed status. The codes the orders API uses: **200** for successful reads; **201 Created** with a `Location` header for a new order; **202 Accepted** for work that continues asynchronously; **204** for a successful delete; **400** for malformed or invalid input; **401** and **403** for missing or insufficient credentials; **404** for an unknown order; **409** for conflicts such as a stale version; **422** for business-rule violations such as cancelling a shipped order; **429** for rate limiting; and 5xx for server and downstream failures.

JSON conversion is done by Jackson, which Boot 4 upgrades to **Jackson 3** (its packages moved from `com.fasterxml.jackson.databind` to `tools.jackson.databind`; the annotations kept their old package). Configure it with `spring.jackson.*` properties or a customizer bean.

The API returns **DTOs**, usually records, never JPA entities. Entities would leak internal fields, let clients set fields they shouldn’t (*mass assignment*), tie the public contract to the database schema, and trigger lazy-loading queries or infinite recursion during serialisation.

**Connects to:** Q40, Q41

### 4.4 Validating input

The request body declares its rules with Bean Validation annotations:

```java
public record PlaceOrderRequest(
        @NotBlank @Size(max = 100) String customerName,
        @Email String email,
        @NotEmpty List<@Valid OrderLineRequest> lines) {}
public record OrderLineRequest(@NotBlank String sku, @Positive int quantity) {}
```

`@Valid` on the controller parameter triggers validation; a failure becomes a **400** response (4.5). `@Validated` on a class switches on **method-level validation** through a proxy, which covers constraints on `@PathVariable` and `@RequestParam` parameters and on service methods, and supports **validation groups** when the same object needs different rules for different operations. Many teams find separate request records for create and update simpler than groups.

For rules the built-in annotations don’t cover, write a constraint annotation plus a `ConstraintValidator`, for example `@AustralianPostcode`. Validators are Spring beans and can inject other beans. A class-level constraint handles rules that span fields, such as an end date after a start date.

**Connects to:** Q42, Q43

### 4.5 Handling errors in one place

Controllers shouldn’t be full of `try`/`catch` blocks. A `@RestControllerAdvice` maps exceptions to responses for every controller, so every error has the same shape. Spring supports the standard **Problem Details** format (RFC 9457) through the `ProblemDetail` class:

```java
@RestControllerAdvice
class ApiErrors extends ResponseEntityExceptionHandler {
    @ExceptionHandler(OrderNotFoundException.class)
    ProblemDetail notFound(OrderNotFoundException e) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
        problem.setTitle("Order not found");
        problem.setProperty("orderId", e.orderId());
        return problem;
    }

    @ExceptionHandler(Exception.class)
    ProblemDetail unexpected(Exception e) {
        log.error("Unhandled error", e);
        return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected error");
    }
}
```

The response uses the content type `application/problem+json`, with standard fields (`type`, `title`, `status`, `detail`, `instance`) plus your own. Extending `ResponseEntityExceptionHandler` makes Spring’s built-in errors, including validation failures, use the same format, and you can override its methods to add the list of invalid fields. One limit to remember: exceptions raised in **filters**, including Spring Security’s, happen before the `DispatcherServlet`, so they are handled separately (Part 6).

**Connects to:** Q44, Q45

### 4.6 Designing the API

**HTTP methods** carry meaning. GET reads and is *safe* (no side effects). PUT replaces a resource and DELETE removes it, and both are **idempotent**: repeating them leaves the same state. POST creates or runs an action and is **not** idempotent, and PATCH partially updates. Idempotency matters because clients, proxies and retry libraries resend requests after timeouts. The orders API makes order creation safe to retry by accepting an **`Idempotency-Key`** header, storing it with the result, and returning the stored result for a repeat.

**Pagination:** Spring Data’s `Pageable` reads `?page=0&size=20&sort=createdAt,desc` automatically. Cap the page size, return a stable page DTO rather than Spring’s internal page class, and use **keyset pagination** (“orders created before this cursor”) for deep paging through large tables, where `OFFSET` gets slow.

**Versioning** keeps old clients working while the API evolves. The options are the path (`/api/v2/orders`: simple and visible), a header, the media type, or a query parameter. Spring Framework 7 builds versioning in: you configure once how the version is read, then map versions on handlers, and Boot 4 configures it through `spring.mvc.apiversion.*`:

```java
@GetMapping(path = "/{id}", version = "1.0")  OrderV1 getV1(@PathVariable long id) { ... }
@GetMapping(path = "/{id}", version = "2.0+") OrderV2 getV2(@PathVariable long id) { ... }
```

The harder part is policy: only additive changes within a version, advance notice before removing one, and few versions alive at once.

Put together, the orders API looks like this: `POST /api/v1/orders` (with an idempotency key) returns 201; `GET /api/v1/orders/{id}` returns 200 or 404; `GET /api/v1/orders?status=PAID&page=0` searches the caller’s own orders; `PATCH /api/v1/orders/{id}` updates the address with an `If-Match` version check; and `POST /api/v1/orders/{id}/cancellation` models cancelling as an action. Errors use `ProblemDetail`, money travels as a decimal string with a currency, and timestamps are ISO-8601 in UTC.

**Connects to:** Q39, Q46, Q47, Q55

### 4.7 Filters, interceptors and CORS

Three tools wrap request handling at different levels. A servlet **filter** runs before Spring MVC for every request, and sees the raw request and response; use it for security, CORS, compression, request logging and correlation ids. A **`HandlerInterceptor`** runs inside Spring MVC around the chosen controller method, so it can see that method and its annotations. An **AOP aspect** (Part 2) wraps any bean method, with no knowledge of HTTP, and suits business-level concerns.

The orders service uses a filter to give every request a correlation id:

```java
@Component
class CorrelationIdFilter extends OncePerRequestFilter {
    @Override protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String id = Optional.ofNullable(req.getHeader("X-Correlation-Id")).orElse(UUID.randomUUID().toString());
        MDC.put("correlationId", id);
        res.setHeader("X-Correlation-Id", id);
        try { chain.doFilter(req, res); } finally { MDC.remove("correlationId"); }
    }
}
```

**CORS** matters once a browser front end on another origin calls the API. Browsers block JavaScript from reading cross-origin responses unless the server sends `Access-Control-Allow-*` headers, and for most API calls they first send a preflight `OPTIONS` request. Configure allowed origins, methods and headers in a `CorsConfigurationSource` bean, and enable it **in the security chain**; otherwise Spring Security rejects the unauthenticated preflight before CORS handling sees it. CORS protects users’ browsers only; it does nothing against other servers or tools calling your API.

**Connects to:** Q48, Q49

### 4.8 Calling other services

The orders service must ask the inventory service whether items are in stock. Spring offers three HTTP clients. `RestTemplate` is the original, now in maintenance mode. **`RestClient`** (Spring 6.1+) is the modern, fluent, synchronous client, and works especially well with virtual threads. `WebClient` is the reactive client for WebFlux applications. Build clients from Boot’s pre-configured builders so they inherit its JSON settings, SSL configuration and metrics and tracing:

```java
@Bean RestClient inventoryRestClient(RestClient.Builder builder) {
    return builder.baseUrl("https://inventory.internal").build();
}
```

**HTTP service clients** go a step further: declare a Java interface, and Spring generates the implementation, much like OpenFeign but built into the framework:

```java
@HttpExchange("/stock")
public interface InventoryClient {
    @GetExchange("/{sku}") Stock check(@PathVariable String sku);
    @PostExchange("/reservations") Reservation reserve(@RequestBody ReserveRequest request);
}

@Bean InventoryClient inventoryClient(RestClient inventoryRestClient) {
    return HttpServiceProxyFactory.builderFor(RestClientAdapter.create(inventoryRestClient)).build()
            .createClient(InventoryClient.class);
}
```

Boot 4 can auto-configure these clients in groups, registered with `@ImportHttpServices`. OpenFeign remains popular, but the Spring Cloud team treats it as feature-complete and recommends HTTP service clients for new code.

**Every outbound call needs timeouts.** Without them, one hung dependency ties up request threads until the whole service stops responding. Set a connect timeout and a read timeout based on the dependency’s real latency (the exact property names moved between Boot 3 and 4, so check your version’s reference). Retry only idempotent requests, only on transient errors such as timeouts, 502, 503 and 429, a small number of times, with exponential backoff plus random jitter, and combine retries with a circuit breaker (Part 9).

**Connects to:** Q50, Q51, Q52

### 4.9 Files and API documentation

Customers can attach a PDF to an order. A `MultipartFile` parameter receives the upload, and `spring.servlet.multipart.max-file-size` and `max-request-size` cap it (exceeding them should map to HTTP 413). Never trust the file’s declared name or type; check its real content, and never build file paths from user input. Stream large files rather than reading them into memory. On AWS, the better design is to let the client upload directly to S3 with a **presigned URL**, so the service never handles the bytes. For downloads, return a `Resource` with a `Content-Disposition` header.

Adding `springdoc-openapi-starter-webmvc-ui` (version 3 for Boot 4) generates an **OpenAPI** description at `/v3/api-docs` and an interactive Swagger UI, built from your controllers, DTOs and validation annotations. Enrich it with `@Operation` and `@Schema`, and disable or protect the UI in production. Some teams work API-first instead, writing the OpenAPI file and generating server interfaces and clients from it.

**Connects to:** Q53, Q54

## Part 5 — Persistence

### 5.1 The layers of data access

Java talks to relational databases through **JDBC**: open a connection, run SQL, read rows, close everything. Spring builds layers on top of it:

- **`JdbcTemplate`** and the fluent **`JdbcClient`** handle connections, cleanup, exception translation and transactions; you write SQL and map rows;
- **JPA** (Jakarta Persistence) is a *specification* for mapping objects to tables, with an `EntityManager` API and a query language, JPQL;
- **Hibernate** is the *implementation* of JPA that Spring Boot uses;
- **Spring Data JPA** sits above JPA and generates repository implementations, queries from method names, paging and auditing.

At runtime a call flows from your repository interface, through Spring Data’s generated proxy, to JPA’s `EntityManager`, implemented by Hibernate, which generates SQL and runs it through JDBC on a pooled connection.

JPA isn’t always the right tool. For reports, aggregations, window functions or bulk updates, plain SQL through `JdbcClient` is clearer and faster:

```java
List<DailyRevenue> revenue = jdbcClient.sql("""
        SELECT date_trunc('day', created_at) AS day, SUM(total) AS revenue
        FROM orders WHERE status = 'PAID' AND created_at >= :since
        GROUP BY 1 ORDER BY 1""")
        .param("since", since).query(DailyRevenue.class).list();
```

Many services use both: JPA for the domain’s writes and `JdbcClient` for heavy reads.

**Connects to:** Q56, Q57

### 5.2 Mapping entities

An entity is a class mapped to a table. Hibernate instantiates entities through reflection and creates proxy subclasses for lazy loading, so an entity needs a no-argument constructor (it can be `protected`) and must not be `final`.

```java
@Entity @Table(name = "orders")
public class Order {
    @Id @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "order_seq")
    @SequenceGenerator(name = "order_seq", sequenceName = "order_seq", allocationSize = 50)
    private Long id;

    @Version private long version;
    @Enumerated(EnumType.STRING) private OrderStatus status;
    private BigDecimal total;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Customer customer;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderLine> lines = new ArrayList<>();

    protected Order() {}
    public void addLine(OrderLine line) { lines.add(line); line.setOrder(this); }
}
```

**How ids are generated** affects performance. With `IDENTITY` (an auto-increment column) the id exists only after the INSERT runs, so Hibernate must insert each row immediately, which disables JDBC batch inserts. With `SEQUENCE` and an `allocationSize`, Hibernate reserves blocks of ids in advance (50 per database round trip here), so inserts can be batched. `allocationSize` must match the sequence’s increment in the database. UUIDs avoid the database entirely; prefer time-ordered UUIDv7 values so the index stays compact.

Store enums by name, never by ordinal, which breaks if constants are reordered.

**Equality on entities** is subtle: a new entity has no id until it is saved, and Hibernate may hand you a proxy subclass. Comparing every field is wrong (it touches lazy collections, and the hash code changes as fields change). Use an immutable business key, or compare ids with a constant hash code, using `instanceof` rather than `getClass()` so proxies still match. That is also why Lombok’s `@Data` is a bad fit for entities: it generates `equals`, `hashCode` and `toString` over every field, and `toString` can recurse forever across a two-way relationship.

**Connects to:** Q58, Q79

### 5.3 Relationships, fetching and cascades

In the database, the order–line relationship is a single foreign-key column, `order_lines.order_id`. In Java it has two sides, and JPA needs to know which one controls that column. The **owning side** is the `@ManyToOne` on `OrderLine`. The other side is marked `mappedBy = "order"`, which means “this list is mapped by the `order` field over there; don’t write anything from here”. Leave out `mappedBy` and Hibernate treats them as two separate relationships and creates an extra join table. Because only the owning side is saved, keep both sides consistent with helper methods such as `addLine`.

**Fetching.** `@ManyToOne` and `@OneToOne` load their target **eagerly** by default, while collections load **lazily**. Eager loading fetches related rows every time, often as extra queries, and can’t be turned off for a particular query, so the good default is to make **every association lazy** and fetch what each use case needs explicitly (5.6). Touching a lazy association after the transaction has ended throws `LazyInitializationException`, typically in a controller or during JSON serialisation. The cure is to load the data inside the transaction and return DTOs, not to switch to eager loading.

**Cascades** pass operations from a parent to its children. `CascadeType.ALL` from `Order` to `OrderLine` means saving or deleting an order does the same to its lines. Cascade only from an aggregate root to the parts it owns, never towards shared entities such as `Product`. `orphanRemoval = true` deletes a line as soon as it is removed from the order’s list, whereas cascading `REMOVE` only acts when the order itself is deleted.

**Connects to:** Q62, Q63, Q65

### 5.4 The persistence context

Inside a transaction, JPA keeps a **persistence context**: a first-level cache that holds **one Java object per database row**. Loading the same order twice returns the same object and runs one query.

Entities move between four states: **transient** (new, unknown to JPA), **managed** (tracked by the persistence context), **detached** (it has a row, but its context has closed) and **removed** (scheduled for deletion).

Managed entities are watched by **dirty checking**. Hibernate keeps a snapshot of each one, and when it **flushes** (before commit, before a query that touches the same tables, or when asked), it compares each entity with its snapshot and writes an UPDATE for anything that changed. So this updates the database with no `save()` call:

```java
@Transactional
public void markPaid(long orderId) {
    Order order = orders.findById(orderId).orElseThrow(() -> new OrderNotFoundException(orderId));
    order.markPaid();          // written to the database at commit
}
```

Those snapshots cost memory and comparison time, so a batch job that loads 100,000 entities in one transaction should flush and clear the context every few hundred rows.

Spring Data’s `save()` calls `persist()` for a new entity and `merge()` otherwise. `persist` makes the object you pass managed. `merge` copies a detached object’s state onto a managed instance and **returns that instance**, so always use the return value. If you assign ids yourself, `save()` can’t tell the entity is new and runs an extra SELECT before every INSERT; implementing `Persistable` or adding a `@Version` field fixes it. `saveAndFlush()` sends the SQL immediately (still uncommitted), which is useful when a constraint violation must surface at that exact point.

**Connects to:** Q59, Q60, Q61

### 5.5 Repositories and queries

A Spring Data repository is an interface; Spring generates the implementation at startup.

```java
public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {
    List<Order> findByStatusAndCreatedAtAfter(OrderStatus status, Instant after);        // derived from the name

    @Query("select o from Order o join fetch o.lines where o.id = :id")                  // JPQL
    Optional<Order> findWithLines(@Param("id") long id);

    @Query(value = "SELECT * FROM orders WHERE status = 'PENDING' ORDER BY created_at LIMIT 50 FOR UPDATE SKIP LOCKED",
           nativeQuery = true)                                                           // database-specific SQL
    List<Order> claimNextBatch();

    @Modifying(clearAutomatically = true)
    @Query("update Order o set o.status = 'EXPIRED' where o.status = 'PENDING' and o.createdAt < :cutoff")
    int expireStale(@Param("cutoff") Instant cutoff);                                    // bulk update

    List<OrderSummary> findByCustomerId(long customerId);                               // record projection
    Slice<OrderSummary> findByStatus(OrderStatus status, Pageable page);
}
```

Derived queries suit simple lookups; switch to `@Query` when a method name gets long. JPQL works with entities and is portable across databases, while native SQL unlocks database-specific features at the cost of portability. A bulk `@Modifying` update goes straight to the database, so clear the persistence context afterwards or managed entities will be stale.

**Projections** load only the columns you need, through an interface, a record, or a `select new ...` constructor expression. They are the best choice for read-only screens and API responses. Load entities only when you intend to change them.

A **`Page`** runs an extra COUNT query to report totals, which suits numbered pages. A **`Slice`** only checks whether another page exists, which suits infinite scrolling and large tables.

For search screens where any combination of filters may be present, **Specifications** compose type-safe conditions, with null meaning “ignore this filter”, instead of string-building JPQL:

```java
Page<Order> results = orders.findAll(Specification.allOf(
        OrderSpecs.hasStatus(filter.status()),
        OrderSpecs.createdAfter(filter.from()),
        OrderSpecs.customerNameContains(filter.name())), pageable);
```

Querydsl and Query by Example are alternatives.

**Connects to:** Q66, Q67, Q68, Q69

### 5.6 The N+1 query problem

The most common JPA performance problem: one query loads N orders, then reading each order’s lazy customer fires **one more query per order**. A page of 100 orders becomes 101 queries. It often hides inside JSON serialisation of entities, or behind an eager `@ManyToOne`.

You can see it by logging SQL in development (`logging.level.org.hibernate.SQL=DEBUG`), by asserting query counts in tests, or as hundreds of identical database spans in a production trace. The fixes:

1. **`JOIN FETCH`** in JPQL loads the orders and their customers in a single query;
2. **`@EntityGraph(attributePaths = {"customer", "lines"})`** on a repository method does the same declaratively;
3. **batch fetching** (`hibernate.default_batch_fetch_size=50`) groups lazy loads into `WHERE id IN (...)` queries, turning 101 queries into 3;
4. **DTO projections** select exactly the joined columns the screen needs.

Beware combining `JOIN FETCH` of a collection with pagination: Hibernate then pages in memory and logs a warning. Page the parent ids first, then fetch their children, or rely on batch fetching.

**Connects to:** Q64

### 5.7 Transactions

`@Transactional` is applied through a proxy (Part 2). When a call reaches the proxy, Spring’s transaction interceptor asks the **transaction manager** to begin or join a transaction. The transaction manager takes a connection from the pool, turns off auto-commit, and **binds the connection and the `EntityManager` to the current thread**, so every repository called further down uses the same ones. When the method returns, Spring flushes and commits; when it throws a qualifying exception, Spring rolls back. Because it is proxy-based and thread-bound, self-invocation, `private` methods and work started on other threads all fall outside the transaction. Put `@Transactional` on **service** methods, which define a business unit of work.

**Propagation** decides what happens when one transactional method calls another:

| Propagation | Existing transaction | No transaction |
| --- | --- | --- |
| `REQUIRED` (default) | Join it | Start one |
| `REQUIRES_NEW` | Suspend it and start an independent one | Start one |
| `NESTED` | Create a savepoint inside it (JDBC only) | Start one |
| `SUPPORTS` / `NOT_SUPPORTED` | Join it / suspend it | Run without one |
| `MANDATORY` / `NEVER` | Join it / throw | Throw / run without one |

The orders service uses `REQUIRES_NEW` for an audit record of every payment attempt, which must be kept even when the payment fails and the order transaction rolls back. It holds two connections at once, so use it sparingly. A related trap: if an inner `REQUIRED` method throws and the outer method catches the exception and carries on, the commit still fails with `UnexpectedRollbackException`, because both methods share one transaction and it has already been marked for rollback.

**Rollback rules:** by default Spring rolls back on unchecked exceptions and errors, and **commits on checked exceptions**, a convention inherited from EJB. Use `rollbackFor = Exception.class` to change that, or make domain exceptions unchecked. An exception caught inside the method never triggers a rollback.

**Isolation levels** control how concurrent transactions see each other’s changes:

| Level | Prevents | Default in |
| --- | --- | --- |
| `READ_UNCOMMITTED` | Nothing | (rarely used) |
| `READ_COMMITTED` | Dirty reads (seeing uncommitted data) | PostgreSQL, Oracle, SQL Server |
| `REPEATABLE_READ` | Also non-repeatable reads (a row changing between two reads) | MySQL InnoDB |
| `SERIALIZABLE` | Also phantom rows (new rows appearing in a repeated range query) | (opt in; retry serialisation failures) |

Lost updates, where two transactions read and then overwrite the same value, usually need locking (5.8) or an atomic `UPDATE ... SET x = x - :n`, whatever the isolation level.

**`readOnly = true`** puts Hibernate’s session into read-only mode, so it skips dirty-checking snapshots and never flushes, hints the driver, and lets routing data sources send the work to a read replica. A common pattern is `@Transactional(readOnly = true)` on the service class with plain `@Transactional` on writing methods. Finally, keep transactions **short**: never call remote services or send email while holding a transaction, because that holds a database connection and its locks while you wait on the network.

**Connects to:** Q70, Q71, Q72, Q73, Q74

### 5.8 Optimistic and pessimistic locking

Two customer-service agents edit the same order at once. **Optimistic locking** assumes conflicts are rare and detects them when saving. The `@Version` field makes Hibernate write `UPDATE orders SET ..., version = 6 WHERE id = 42 AND version = 5`. If another transaction already bumped the version, no row matches, and Hibernate throws an optimistic-locking exception, which the API maps to **409 Conflict**. Across HTTP requests, expose the version as an ETag and require `If-Match`, so a stale edit is rejected. Optimistic locking holds no locks and scales well, so it suits most web applications.

**Pessimistic locking** locks the row when it is read (`@Lock(LockModeType.PESSIMISTIC_WRITE)`, which issues `SELECT ... FOR UPDATE`), so other transactions wait. Use it when conflicts are frequent and retrying is costly, such as decrementing scarce stock or moving money. Keep the transaction short, set a lock timeout, and lock rows in a consistent order to avoid deadlocks. For work queues, `FOR UPDATE SKIP LOCKED` lets several workers each claim different rows without waiting for one another.

**Connects to:** Q75

### 5.9 Running the database layer in production

**Connection pool.** Boot’s default pool is **HikariCP**. Opening a database connection takes tens of milliseconds, so connections are reused. Bigger pools are not faster: the database can only run so many queries in parallel, and the sensible size for a whole service is often 10 to 20 connections. Remember to multiply: pool size times the number of instances must stay well below the database’s connection limit. Set a short `connection-timeout` (a few seconds) so a pool that runs dry fails fast, and watch the pending-connection metric. With virtual threads, the pool becomes the intended limit on database concurrency.

**Schema migrations.** Use **Flyway** (versioned SQL files) or **Liquibase** (changesets with rollback support) so every environment’s schema comes from the same reviewed, versioned scripts. Never edit a migration that has already run. Set `spring.jpa.hibernate.ddl-auto=validate` in production; `update` only ever adds, has no history or review, and can lock large tables at startup.

**Open Session in View.** Boot enables `spring.jpa.open-in-view` by default and logs a warning. It keeps the persistence context open until the response is written, so lazy loading “works” in controllers and serialisation. It also hides N+1 problems and holds a database connection for the whole request. Most teams set it to `false`, fetch what they need inside service transactions, and return DTOs.

**Auditing and soft delete.** `@EnableJpaAuditing` with `@CreatedDate`, `@LastModifiedDate`, `@CreatedBy` and `@LastModifiedBy` (backed by an `AuditorAware` bean reading the current user) records who changed what, on each entity that registers `@EntityListeners(AuditingEntityListener.class)`. Hibernate Envers keeps a full history table. For soft delete, `@SQLDelete` turns deletes into an update of a `deleted_at` column, and `@SQLRestriction` filters deleted rows out of every query (Hibernate 6.4+ also provides `@SoftDelete`). Mind unique constraints, which must ignore deleted rows, and privacy obligations that may require real deletion.

**Connects to:** Q76, Q77, Q78, Q80

## Part 6 — Securing the service

### 6.1 Where Spring Security sits

Spring Security is a chain of servlet **filters** that runs before Spring MVC. Servlet filters are created by Tomcat, not by Spring, so a bridge filter, **`DelegatingFilterProxy`**, hands each request to a Spring bean called **`FilterChainProxy`**. That bean holds one or more `SecurityFilterChain`s and runs the first whose request matcher fits the URL, which lets an application secure `/api/**` with tokens and `/admin/**` with a login form. Each chain is an ordered list of filters: loading the security context, CORS, CSRF, the authentication filters, a filter that turns security exceptions into 401 and 403 responses, and finally the **authorisation** check.

The orders service, a stateless API, configures its chain like this:

```java
@Configuration
@EnableMethodSecurity
class SecurityConfig {
    @Bean
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        return http
            .securityMatcher("/api/**")
            .csrf(csrf -> csrf.disable())                         // stateless, bearer tokens (6.6)
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.GET, "/api/products/**").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())                    // deny by default
            .oauth2ResourceServer(rs -> rs.jwt(Customizer.withDefaults()))
            .build();
    }
}
```

Rules are checked from top to bottom and the first match wins, so specific rules come first and `anyRequest()` comes last. This bean style replaced `WebSecurityConfigurerAdapter`, which was removed in Spring Security 6. Turning on `TRACE` logging for `org.springframework.security` shows exactly which filter rejected a request and why.

**Connects to:** Q81, Q83

### 6.2 How authentication works

When credentials arrive, an authentication filter wraps them in an unauthenticated **`Authentication`** object and hands it to the **`AuthenticationManager`**. Its standard implementation tries each **`AuthenticationProvider`** until one supports that kind of credential. For a username and password, the provider loads the user through a **`UserDetailsService`**, checks the password with a **`PasswordEncoder`**, and checks that the account isn’t locked or disabled. For a JWT, a different provider validates the token instead. On success the result, an authenticated `Authentication` holding the user and their **authorities**, is stored in the **`SecurityContextHolder`**, which is bound to the current thread. On failure the client receives 401. Controllers can then receive the current user with `@AuthenticationPrincipal`.

Passwords must be stored with a **slow, salted** hash. A fast hash like SHA-256 lets an attacker with a leaked database try billions of guesses a second on a GPU. **BCrypt** adds a random salt to each password, so identical passwords give different hashes and precomputed tables are useless, and a tunable work factor that keeps each check deliberately slow. Argon2id and PBKDF2 are also good choices. Spring’s `DelegatingPasswordEncoder` stores the algorithm name with each hash (`{bcrypt}...`), so you can move to a stronger algorithm later and re-hash each user at their next login.

**Connects to:** Q82, Q84

### 6.3 Authorisation: who may do what

**Authentication** establishes *who* the caller is; a failure is a **401**. **Authorisation** decides *what they may do*; a failure is a **403**.

Permissions are `GrantedAuthority` strings. By convention, **roles** are coarse groups stored with a `ROLE_` prefix (`ROLE_ADMIN`), and **authorities** are fine-grained permissions such as `order:refund`, or OAuth2 scopes, which Spring maps to `SCOPE_orders.read`. `hasRole("ADMIN")` adds the prefix for you, while `hasAuthority("ROLE_ADMIN")` checks the exact string; storing roles without the prefix and then using `hasRole` is a classic bug. Checking permissions in code, and mapping roles to permissions separately, makes access rules easier to change.

URL rules protect endpoints. **Method security** protects business operations wherever they are called from, and can use the arguments, which makes ownership checks easy:

```java
@PreAuthorize("hasRole('ADMIN') or #customerId == authentication.name")
public List<OrderSummary> ordersFor(String customerId) { ... }

@PreAuthorize("@orderAccess.canRefund(#orderId, authentication)")      // complex rules live in a bean
public void refund(long orderId) { ... }
```

Ownership checks prevent the most common real-world API weakness, **insecure direct object reference**: a customer changing the id in `/orders/42` to read someone else’s order. Method security is proxy-based, so the self-invocation trap from Part 2 applies.

**Connects to:** Q85, Q86, Q87

### 6.4 Tokens: JWT and the resource server

The orders service doesn’t handle passwords at all. Customers sign in with an **identity provider** (Amazon Cognito, Keycloak, Auth0, Okta or Entra ID), which issues an **access token**, and the browser or app sends `Authorization: Bearer <token>` with every request. The service acts as an OAuth2 **resource server**: it validates each token locally, with no session and no database lookup, so any instance can serve any request.

A **JWT** has three Base64URL-encoded parts: a header (the algorithm and key id), a payload of **claims** (`iss` issuer, `sub` subject, `aud` audience, `exp` expiry, scopes or roles), and a signature made with the issuer’s private key. The payload is encoded, **not encrypted**, so anyone can read it; never put secrets in it. The signature proves who issued it and that nobody altered it.

Configuring the resource server takes one property:

```yaml
spring.security.oauth2.resourceserver.jwt.issuer-uri: https://cognito-idp.ap-southeast-2.amazonaws.com/ap-southeast-2_AbC123
```

At startup Spring reads the issuer’s discovery document, finds its **JWKS** endpoint (its public signing keys) and caches them. For each request it picks the key named in the token’s header, verifies the signature (rejecting unexpected algorithms), checks expiry, issuer and audience, and converts the claims into authorities. A `JwtAuthenticationConverter` can map provider-specific claims, such as Cognito’s groups, into roles.

**Access tokens are short-lived** (minutes) so that a stolen one expires quickly. **Refresh tokens** last longer, are sent only to the identity provider to get new access tokens, and are rotated on every use. Because a JWT is validated locally, you can’t simply “delete” it. Revocation works by keeping access tokens short and revoking the refresh token, by a denylist of token ids checked on each request, by introspection with opaque tokens, or by rejecting tokens issued before a per-user cutoff time. In browsers, the safest pattern keeps tokens on the server (backend-for-frontend) and gives the browser an `HttpOnly`, `Secure`, `SameSite` cookie, since tokens in `localStorage` are readable by any injected script.

**Connects to:** Q88, Q89, Q90

### 6.5 OAuth2, OpenID Connect and service-to-service calls

**OAuth2** is about delegated **authorisation**: a client gets a token to call an API on someone’s behalf. Two flows matter most.

The **authorization code flow with PKCE** is for users. The app creates a random secret (the code verifier) and sends a hash of it to the identity provider when redirecting the user there to log in. The user signs in on the provider’s own page, so the app never sees the password. The provider redirects back with a one-time **code**, and the app exchanges the code **plus the original verifier** for tokens. An attacker who intercepts the code can’t use it without the verifier. The older implicit and password flows are deprecated. In Spring, `oauth2Login()` implements this flow for you.

The **client credentials flow** is for machines. The orders service authenticates to the identity provider as itself and receives a token with narrow scopes, such as `inventory:reserve`. Spring’s OAuth2 client support can fetch, cache and refresh these tokens automatically for `RestClient`.

**OpenID Connect** adds **authentication** on top of OAuth2: an **ID token** describing the user, a standard user-info endpoint, standard scopes and discovery. Use the ID token to sign the user into the app, and the access token to call APIs.

Securing calls between services takes several layers: private networking and security groups; TLS everywhere, ideally **mutual TLS**, often provided by a service mesh; tokens from the client credentials flow with narrow scopes, or exchanged tokens that carry the original user’s identity downstream; and, on AWS, IAM roles with signed requests instead of long-lived secrets. The principle is zero trust: being inside the network proves nothing.

**Connects to:** Q91, Q92, Q95

### 6.6 CSRF, sessions and security errors

**Cross-site request forgery** tricks a logged-in user’s browser into sending a request to your site from a malicious page. The browser attaches the user’s cookies automatically, so the request looks authenticated. Spring Security’s defence, on by default, requires a CSRF token on state-changing requests, which the attacker’s page can’t read. It is safe to disable CSRF protection **only** when the browser doesn’t authenticate automatically: an API that receives bearer tokens attached deliberately by code, as the orders API does. If an API authenticates with **cookies**, keep CSRF protection on.

With form login, Spring keeps the security context in the **HTTP session**; scaling that across instances needs sticky sessions or Spring Session with Redis. A stateless API sets `SessionCreationPolicy.STATELESS`, so no session is created and each request authenticates from its token.

Security failures happen in the filter chain, before controllers, so `@RestControllerAdvice` never sees them. Configure an `AuthenticationEntryPoint` (for 401s) and an `AccessDeniedHandler` (for 403s) to return the same `ProblemDetail` format as the rest of the API.

**Connects to:** Q93, Q94

### 6.7 Common vulnerabilities

**SQL injection** happens when user input becomes part of SQL text. Parameterised queries, which send values separately from the SQL, prevent it, and Spring Data derived queries, JPQL with named parameters and `JdbcClient` parameters all work that way. The danger remains wherever strings are concatenated into native queries or `ORDER BY` clauses; validate sort columns against an allow-list.

The rest of the OWASP Top 10, in Spring terms: deny by default and check ownership (**broken access control**); TLS, slow password hashing and a key management service (**cryptographic failures**); validation and output encoding (**injection**); rate limits and idempotency (**insecure design**); locked-down Actuator endpoints, no Swagger UI or stack traces in production, and security headers (**misconfiguration**); patched dependencies with automated scanning (**vulnerable components**); an identity provider with MFA (**authentication failures**); no deserialisation of untrusted Java objects and signed webhooks (**integrity failures**); audit logs and alerts on spikes in 401s and 403s (**logging and monitoring**); and an allow-list of hosts for any URL the server fetches, with cloud metadata endpoints blocked (**server-side request forgery**).

**Connects to:** Q96

## Part 7 — Testing the service

### 7.1 A testing strategy

Good test suites are shaped like a pyramid. At the bottom are many fast **unit tests** of plain classes with mocked collaborators, which run in milliseconds and need no Spring at all; constructor injection (Part 1.4) is what makes that easy. In the middle are **slice tests** of one layer, and **integration tests** that start the whole application against real infrastructure in containers. At the top are a few **end-to-end** smoke tests against a deployed environment. **Contract tests** (7.6) protect the agreements between services.

`spring-boot-starter-test` brings JUnit, Mockito, AssertJ, Hamcrest, JSON assertion libraries, Awaitility for asynchronous code, and Spring’s own test support. In Boot 4, each technology also has its own test starter (`spring-boot-starter-webmvc-test`, `spring-boot-starter-data-jpa-test`, and so on).

**Connects to:** Q98, Q99

### 7.2 Unit tests with Mockito

A **mock** is a stand-in whose methods do nothing unless you tell them what to return. A **spy** wraps a real object and runs its real methods unless you override specific ones. Mock collaborators; rarely spy.

```java
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
    @Mock OrderRepository orders;
    @Mock PaymentGateway payments;
    @InjectMocks OrderService service;

    @Test
    void chargesTheCustomerAndSavesThePaidOrder() {
        when(orders.save(any())).thenAnswer(call -> call.getArgument(0));
        when(payments.charge(any())).thenReturn(new Charge("tx-1"));

        Order order = service.place(aValidCommand());

        assertThat(order.status()).isEqualTo(OrderStatus.PAID);
        verify(payments).charge(argThat(c -> c.amount().compareTo(new BigDecimal("40.00")) == 0));
    }

    @Test
    void doesNotSaveWhenPaymentIsDeclined() {
        when(payments.charge(any())).thenThrow(new PaymentDeclinedException("insufficient funds"));
        assertThatThrownBy(() -> service.place(aValidCommand())).isInstanceOf(PaymentDeclinedException.class);
        verify(orders, never()).save(any());
    }
}
```

`when` sets up behaviour, `verify` checks an interaction happened, and an `ArgumentCaptor` captures what was passed so you can assert on it. Test outcomes and important interactions rather than verifying every call, which makes refactoring painful.

**Connects to:** Q100

### 7.3 Slice tests

Slice annotations start only the beans for one layer:

- **`@WebMvcTest(OrderController.class)`** loads the controller, its advice, filters, JSON conversion, validation and security configuration, plus **MockMvc** for sending requests without a real server. Services are replaced with mocks;
- **`@DataJpaTest`** loads entities, repositories and migrations, and wraps each test in a transaction that is rolled back;
- **`@JsonTest`**, **`@RestClientTest`** and others cover narrower pieces.

```java
@WebMvcTest(OrderController.class)
class OrderControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean OrderService orders;

    @Test @WithMockUser
    void returnsTheOrder() throws Exception {
        when(orders.get(42L)).thenReturn(new OrderResponse(42L, "PAID", new BigDecimal("99.50")));
        mvc.perform(get("/api/orders/42"))
           .andExpect(status().isOk())
           .andExpect(jsonPath("$.status").value("PAID"));
    }

    @Test @WithMockUser
    void rejectsAnOrderWithNoLines() throws Exception {
        mvc.perform(post("/api/orders").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("""{"customerName": "Sam", "lines": []}"""))
           .andExpect(status().isBadRequest())
           .andExpect(jsonPath("$.errors[0].field").value("lines"));
        verifyNoInteractions(orders);
    }

    @Test
    void rejectsAnonymousCallers() throws Exception {
        mvc.perform(get("/api/orders/42")).andExpect(status().isUnauthorized());
    }

    @Test
    void acceptsAJwtWithTheRightScope() throws Exception {
        when(orders.get(42L)).thenReturn(sampleResponse());
        mvc.perform(get("/api/orders/42").with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_orders.read"))))
           .andExpect(status().isOk());
    }
}
```

`@WithMockUser` and the `jwt()` helper simulate authenticated callers without a real identity provider. Test the denied cases as carefully as the allowed ones; access-control bugs are usually missing denials. Spring Framework 6.2 also added `MockMvcTester`, an AssertJ-style alternative to these matchers.

`@MockitoBean` (Spring Framework 6.2) replaced Boot’s `@MockBean`, which Boot 4 removed. It, `@MockitoSpyBean` and `@TestBean` replace beans in the test’s context.

**Connects to:** Q102, Q104, Q106, Q107, Q97

### 7.4 Integration tests with real infrastructure

`@SpringBootTest` starts the whole application. With `webEnvironment = RANDOM_PORT` it starts a real server, so HTTP, filters, security and serialisation are all exercised; the default, `MOCK`, pairs with MockMvc instead; `NONE` suits non-web code.

The database in these tests should be the **same database as production**. An in-memory H2 database differs in SQL dialect, features, locking and constraints, so tests can pass against H2 and fail in production. **Testcontainers** starts the real database in Docker for the test run, and `@ServiceConnection` wires its address into Boot automatically:

```java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class PlaceOrderIT {
    @Container @ServiceConnection
    static PostgreSQLContainer<?> db = new PostgreSQLContainer<>("postgres:17-alpine");

    @Autowired TestRestTemplate http;

    @Test
    void placesAndFetchesAnOrder() {
        var created = http.postForEntity("/api/orders", aValidRequest(), OrderResponse.class);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(http.getForObject(created.getHeaders().getLocation(), OrderResponse.class).status()).isEqualTo("PENDING");
    }
}
```

The same approach runs Kafka, Redis or LocalStack (AWS services) in containers. `@DataJpaTest` needs `@AutoConfigureTestDatabase(replace = NONE)` so it doesn’t swap the container for H2.

**Connects to:** Q101, Q103

### 7.5 Keeping test suites fast and honest

Starting a Spring context takes seconds, so Spring **caches** contexts and reuses one for every test class with the same configuration. Each different combination of configuration classes, profiles, properties and bean overrides starts **another** context. Suites get slow when bean overrides differ from class to class, when `@DirtiesContext` throws contexts away, or when `@SpringBootTest` is used where a slice or unit test would do. Share common mocks in a base class, keep configurations consistent, and reuse containers across classes.

Putting `@Transactional` on a test rolls back its changes afterwards, which keeps tests isolated, but it can hide real bugs. Nothing is ever committed, so after-commit listeners never run and deferred constraints never fire. The test shares a persistence context with the code under test, so a `LazyInitializationException` that would occur in production can’t happen. And code on other threads, such as an `@Async` method or the server thread in a `RANDOM_PORT` test, runs in its own transaction, can’t see the uncommitted test data, and isn’t rolled back. For genuine integration tests, let the code commit, and clean up explicitly.

**Connects to:** Q105, Q109

### 7.6 Other services: stubs and contracts

When the orders service calls the inventory service, tests need a stand-in. `MockRestServiceServer` intercepts `RestClient` calls inside the JVM, which is fast. **WireMock** runs a real HTTP server with stubbed responses, so it also exercises timeouts, retries and error handling: stub a six-second delay and check that your two-second timeout fires.

Stubs only reflect what *you* believe the other service does. **Consumer-driven contract tests** check that belief against the real provider. With **Pact**, the consumer’s tests record a contract (this request should get a response of this shape), it is published to a broker, and the provider’s build replays every consumer’s contracts and fails if any would break. **Spring Cloud Contract** works the other way round: the provider writes the contracts, which generate both provider tests and stubs for consumers. Contract testing pays off when many teams deploy services independently.

**Connects to:** Q108, Q110

## Part 8 — Running in production

### 8.1 Actuator

**Spring Boot Actuator** adds operational endpoints under `/actuator`: `health` (is it working?), `info` (which version is deployed?), `metrics` and `prometheus` (numbers to graph and alert on), `loggers` (view and change log levels at runtime), plus diagnostic endpoints such as `env`, `configprops`, `beans`, `conditions`, `mappings`, `threaddump` and `heapdump`.

Those diagnostic endpoints are dangerous in the wrong hands: a heap dump can contain passwords and personal data, and exposed Actuator endpoints have caused real breaches. Expose only what you need (only `health` is exposed by default), serve Actuator on a **separate management port** reachable only inside the network, show health details only to authorised callers, and protect anything else with Spring Security.

```yaml
management:
  server.port: 8081
  endpoints.web.exposure.include: health,info,prometheus
  endpoint.health:
    show-details: when-authorized
    probes.enabled: true
```

**Connects to:** Q111, Q112

### 8.2 Health checks and probes

Orchestrators ask two different questions, and mixing them up causes outages.

- **Liveness** (`/actuator/health/liveness`): is the process broken beyond repair? If not, it is restarted. This should reflect only the application’s internal state.
- **Readiness** (`/actuator/health/readiness`): can it serve traffic right now? If not, it is taken out of the load balancer, but not restarted. Readiness becomes true after startup and false at the start of shutdown.

The classic mistake is putting a **database check into liveness**. When the database blips, every instance fails liveness and restarts at once, turning a brief problem into an outage. Put dependencies in readiness only if the service is useless without them.

Custom indicators report on your own dependencies:

```java
@Component("paymentProvider")
class PaymentProviderHealth implements HealthIndicator {
    public Health health() {
        try { return Health.up().withDetail("latencyMs", gateway.ping().toMillis()).build(); }
        catch (Exception e) { return Health.down(e).build(); }
    }
}
```

Health checks run often, so keep them fast and cache expensive results. On AWS, point the load balancer’s health check at the readiness endpoint.

**Connects to:** Q113, Q114

### 8.3 Metrics

**Micrometer** is to metrics what SLF4J is to logging: you record measurements once, and **registries** export them to Prometheus, CloudWatch, Datadog or OpenTelemetry. Boot records many automatically: HTTP request latency and counts by endpoint and status, JVM memory and GC pauses, thread counts, connection pool usage, cache hits, and messaging listener activity.

The orders service adds business metrics of its own:

```java
Counter ordersPlaced = Counter.builder("orders.placed").tag("channel", "web").register(registry);
Timer paymentTime = Timer.builder("payments.charge").publishPercentileHistogram().register(registry);
Gauge.builder("orders.pending", pendingQueue, Queue::size).register(registry);
```

A **counter** only goes up, a **gauge** samples a current value, a **timer** records durations with percentiles, and a **distribution summary** records sizes or amounts. The annotations `@Timed`, `@Counted` and `@Observed` do the same declaratively, and `@Observed` produces a trace span as well.

Tags must have **bounded** values (status, region, the URI template `/orders/{id}`), never user ids or raw URLs: every distinct tag combination is a separate time series, and unbounded tags can overwhelm the monitoring system. Track **rate, errors and duration** for each endpoint, and alert on percentile latency against your service-level objectives.

**Connects to:** Q115

### 8.4 Distributed tracing

When an order request passes through a gateway, the orders service, the inventory service and a database, a **trace** records the whole journey. Each step is a **span** with a start time, a duration and a parent. The trace context travels between services in the W3C **`traceparent`** header, and in message headers for Kafka. Spans are exported to a tracing backend (Grafana Tempo, Jaeger, AWS X-Ray or Datadog), which draws a timeline of the request. Sampling keeps the volume down; Boot samples 10% by default.

Spring Boot 3 replaced Spring Cloud Sleuth with **Micrometer Tracing**, with an OpenTelemetry bridge, and Boot 4 adds an OpenTelemetry starter. Incoming requests, `RestClient` calls made through Boot’s builder, JDBC, messaging and `@Observed` methods are traced automatically, and the **trace id is added to every log line**.

Traces are how you answer “why is this endpoint slow?”:

1. use metrics to scope it: which percentile, since when, after which deploy, on every instance or one;
2. open a slow trace and read its timeline. Many identical database spans mean an N+1 problem; one long query span means a slow query (check its plan and indexes); a gap before the first query means waiting for a pooled connection; a long outbound call means a slow dependency (check your timeouts); and time with no spans at all means CPU work or lock contention in your own code;
3. read that request’s logs by trace id;
4. check JVM and host signals: GC pauses, CPU throttling, thread and connection pool saturation;
5. if still unclear, profile the instance with JFR or a flame graph, and take thread dumps.

**Connects to:** Q116, Q120

### 8.5 Logs that help

Two practices make logs useful at scale. First, every line should carry a **correlation id**, so all the lines for one request can be found together. SLF4J’s **MDC** is a per-thread map that the log format includes on every line. A filter can put an id there at the start of each request (Part 4.7), though with tracing enabled Boot already adds the trace id and span id. Because the MDC uses thread-local storage, it must be cleared after each request, and it must be copied explicitly to `@Async` or executor threads; Boot’s task decorators and Micrometer’s context propagation do that.

Second, write **structured logs**. Since Boot 3.4, JSON output is built in (`logging.structured.format.console=ecs`, or `logstash` or `gelf`). Log platforms can then filter and aggregate on fields such as level, service, trace id and order id, and multi-line stack traces stay in a single event. Add business fields with SLF4J’s fluent API: `log.atWarn().addKeyValue("orderId", id).log("Payment declined")`.

**Connects to:** Q117, Q119

### 8.6 Shutting down gracefully

Deployments and scale-in events stop instances all the time. With `server.shutdown=graceful`, the default since Boot 3.4, a SIGTERM makes the service report itself not ready, stop accepting new connections, and wait for in-flight requests to complete, up to `spring.lifecycle.timeout-per-shutdown-phase` (30 seconds by default). Message listeners stop consuming, executors drain, and `@PreDestroy` methods and connection pools close.

The platform’s grace period, such as Kubernetes’ `terminationGracePeriodSeconds` or ECS’s stop timeout, must be longer than Spring’s, or the process is killed partway through. Because load balancers deregister an instance asynchronously, add a short pre-stop delay or match the target group’s deregistration delay, so requests aren’t sent to a stopping instance. Long-running jobs should be resumable, because shutdown can always be forced.

**Connects to:** Q118

### 8.7 Background work: @Async and @Scheduled

Sending the confirmation email shouldn’t make the customer wait. With `@EnableAsync`, a method annotated `@Async` is submitted to an executor through a proxy, and the caller continues immediately:

```java
@Async("mailExecutor")
public CompletableFuture<Receipt> sendConfirmation(Order order) {
    return CompletableFuture.completedFuture(mailer.send(order));
}
```

Return `CompletableFuture` when the caller needs the result or the failure. With a `void` method, exceptions go to an `AsyncUncaughtExceptionHandler`, which by default only logs, so register one that records a metric too. Give important work its own **bounded** executor; Boot’s default task executor has an unbounded queue unless you configure it. Remember that async work runs outside the caller’s transaction and security context, that self-invocation bypasses `@Async` (Part 2), and that in-memory work is lost on a crash. Work that must not be lost belongs on a durable queue (Part 9).

`@Scheduled` runs methods on a timer: `fixedRate` (start to start), `fixedDelay` (end to start) or `cron`, always with an explicit `zone` so daylight-saving changes behave predictably. By default all scheduled methods share one thread. The bigger issue arrives with scaling: **every instance runs every job**, so three instances send the nightly report three times. Common fixes are **ShedLock**, which takes a lock in a shared database so only one instance runs each execution; designing jobs to be idempotent and to claim work with `SKIP LOCKED`; or moving the schedule out of the application to Amazon EventBridge Scheduler or a Kubernetes `CronJob`.

**Connects to:** Q138, Q139

### 8.8 Caching

Product details change rarely but are read on every order page. Spring’s cache abstraction caches method results behind a proxy:

```java
@Cacheable(cacheNames = "products", key = "#sku")
public ProductView product(String sku) { return catalogue.load(sku); }      // runs only on a cache miss

@CachePut(cacheNames = "products", key = "#result.sku")
public ProductView update(UpdateProduct command) { ... }                     // always runs, then refreshes the entry

@CacheEvict(cacheNames = "products", key = "#sku")
public void delete(String sku) { ... }                                       // removes the entry
```

The store is pluggable. **Caffeine** keeps data in each instance’s memory; it is very fast, but ten instances hold ten separate copies that can disagree after an update. **Redis** (on AWS, ElastiCache) gives every instance one shared cache, at the cost of a network hop. A short-lived local cache in front of Redis combines the two.

The hard part is **invalidation**. Always set a time-to-live, so mistakes correct themselves; evict or update entries when the data changes; and when several services cache the same data, publish change events so each one evicts its copy. Cache immutable DTOs rather than entities, use `sync = true` so that a burst of misses doesn’t stampede the database, and decide what happens when Redis is unavailable: usually, fall back to the database.

**Connects to:** Q136, Q137

### 8.9 Concurrency models: virtual threads and WebFlux

By default, Tomcat serves each request on one of 200 platform threads. A service that spends most of its time waiting on databases and other services runs out of threads long before it runs out of CPU. There are two answers.

**Virtual threads** keep the familiar blocking style and remove the thread limit (Java masterclass 6.11). Turning them on is one property:

```yaml
spring.threads.virtual.enabled: true     # Boot 3.2+, Java 21+
```

Requests then run on virtual threads, as do `@Async` tasks, `@Scheduled` jobs and message listeners. The bottleneck moves to downstream limits, chiefly the database connection pool, so size pools deliberately and keep timeouts tight. On Java 25 the old problem of `synchronized` blocks pinning carrier threads is gone.

**Spring WebFlux** is the reactive alternative: a few event-loop threads, and non-blocking code from end to end, written with Reactor’s **`Mono`** (zero or one value) and **`Flux`** (a stream of values). Nothing runs until something subscribes, and in WebFlux the framework subscribes to whatever your controller returns. Its strengths are streaming (server-sent events, WebSockets), back-pressure, and gateways that proxy huge numbers of connections. Its rule is strict: **never block** inside a reactive pipeline. A blocking call stalls an event-loop thread and every request sharing it, so data access must be reactive too (R2DBC rather than JPA). If you must call blocking code, move it to `Schedulers.boundedElastic()`.

For most business APIs, Spring MVC with virtual threads is the simpler choice. Choose WebFlux when you genuinely need streaming or back-pressure.

**Connects to:** Q140, Q141, Q142

### 8.10 Performance: start-up, rate limiting and memory

**Start-up time and memory** matter for autoscaling and serverless. In increasing order of effort and effect: trim dependencies; consider lazy initialisation (with its trade-offs, Part 1.6); use **Class Data Sharing and the JDK’s AOT cache** (supported since Boot 3.3; the JDK’s Project Leyden work in Java 24 and 25 extends it), which records class loading from a training run and typically cuts start-up substantially; use Spring’s **AOT processing**, which precomputes bean definitions at build time; or compile a **GraalVM native image**, which starts in tens of milliseconds with a much smaller footprint, at the cost of long builds, reflection configuration and some library limits. The `/actuator/startup` endpoint shows which beans are slow to start.

**Rate limiting** protects the service and the services behind it. Coarse limits belong at the edge (API Gateway throttling, WAF rules); per-customer limits can live in the gateway or the service. The **token bucket** algorithm, which allows bursts up to a capacity and refills at a steady rate, is the usual choice. Counters must be **shared across instances** (Bucket4j or Spring Cloud Gateway with Redis), otherwise ten instances allow ten times the limit. Reject with **429 Too Many Requests** and a `Retry-After` header.

**Memory that keeps growing** with latency rising alongside it is usually a leak plus the garbage collector working harder. Confirm it with metrics (heap after GC rising, GC pauses growing), capture heap dumps over time, and analyse them (Java masterclass 7.8). In Spring applications, the usual culprits are caches with no size limit or TTL, very large persistence contexts in long transactions or batch jobs, unbounded executor queues, `ThreadLocal` or MDC values left behind, metric tags with unbounded values, clients such as `RestClient` or `ObjectMapper` created per request instead of shared, and large payloads read into memory instead of streamed.

**Connects to:** Q143, Q144, Q145

## Part 9 — From one service to many

### 9.1 Monolith or microservices

So far the shop has been one application. Splitting it into services (orders, payments, inventory, notifications) brings **independent deployment and scaling**, failure isolation, and teams that own their services end to end. It also brings network calls that are slow and can fail, a database per service and therefore eventual consistency, distributed tracing, versioned contracts, and far more to operate.

For a new product, a small team or an unclear domain, a **well-modularised monolith** is usually the better start; Spring Modulith can verify the module boundaries, which keeps a later split cheap. Split when there is a real driver: parts that need to scale independently, many teams blocking each other, very different reliability or technology needs. Avoid the **distributed monolith**: services that must be deployed together and call each other synchronously in long chains, with the costs of both styles and the benefits of neither.

To break up an existing monolith, use the **strangler fig** pattern. Put a gateway in front, choose one bounded context with clear ownership and few dependencies, build it as a service, route its traffic there, migrate its data (often with change data capture during the transition), and repeat. An anti-corruption layer stops the new model inheriting the old one’s quirks. CI/CD, observability and tests around the extracted code come first.

**Connects to:** Q121, Q134

### 9.2 Finding services and the edge

Instances come and go, so services find each other by name rather than address. In the older Spring Cloud style, each instance registers with **Eureka** and clients balance across instances themselves. On today’s platforms, discovery is built in: a Kubernetes `Service` has a stable DNS name, and on AWS, ECS Service Connect, Cloud Map, internal load balancers or VPC Lattice play the same role. The application simply calls `http://inventory`.

An **API gateway** is the single entry point for clients. It routes requests to services, validates tokens once at the edge, applies rate limits and quotas, handles CORS, TLS termination and request logging, and can combine calls for a particular client (the backend-for-frontend pattern). **Spring Cloud Gateway** builds routes from predicates (such as a path) and filters (such as rate limiting or a circuit breaker); AWS API Gateway, Kong and Apigee are managed alternatives. Keep business logic out of the gateway.

**Connects to:** Q122, Q123

### 9.3 Configuration across services

Twenty services in three environments need consistent, auditable configuration. **Spring Cloud Config Server** serves configuration from a Git repository, so changes are versioned and reviewed, and `@RefreshScope` beans can reload without a restart. On AWS, **Parameter Store** and **Secrets Manager**, loaded through Spring Cloud AWS, are the natural choice, and AppConfig adds controlled rollout of feature flags. On Kubernetes, ConfigMaps and Secrets fill the same role. Whatever the tool, the principles are the same: the **same image runs in every environment**, configuration is validated at startup, secrets live in a secret manager, and feature flags handle changes that shouldn’t need a deployment.

**Connects to:** Q124

### 9.4 Resilience

In a distributed system, something is always failing. The orders service must keep working, or fail gracefully, when the inventory service is slow.

**Timeouts** come first: every call needs one (Part 4.8). Without them, waiting threads pile up until the caller fails too. That is how one slow service causes a **cascading failure**.

A **circuit breaker** stops calling a dependency that is clearly failing. It watches the failure rate (and slow-call rate) over a sliding window. In the **closed** state calls pass through. Past a threshold it **opens**: calls fail immediately, or run a fallback, giving the dependency time to recover. After a wait it goes **half-open** and lets a few trial calls through, closing again if they succeed and reopening if they don’t. **Resilience4j** is the standard library:

```java
@CircuitBreaker(name = "inventory", fallbackMethod = "availabilityUnknown")
@Retry(name = "inventory")
public Stock checkStock(String sku) { return inventory.check(sku); }

private Stock availabilityUnknown(String sku, Throwable cause) { return Stock.unknown(sku); }   // degrade, don't fail
```

Spring Framework 7 also added simple built-in resilience annotations, `@Retryable` and `@ConcurrencyLimit`, enabled with `@EnableResilientMethods`.

**Retries** help with brief glitches but can make an outage worse. Retry only operations that are safe to repeat, with **exponential backoff** so the dependency has time to recover, and **jitter** (random variation) so clients don’t all retry at the same instant. Make writes idempotent with idempotency keys, because a retried request may already have succeeded and only its response was lost. Keep attempts few, and retry in **one layer only**: three layers each retrying three times turn one failure into 27 calls.

Two more techniques complete the picture. **Bulkheads** give each dependency its own limited share of threads or connections, so one slow dependency can’t consume everything. **Fallbacks and graceful degradation** keep the core flow working: if recommendations fail, checkout still works.

**Connects to:** Q125, Q126, Q133

### 9.5 Synchronous calls and asynchronous messages

A **synchronous** REST or gRPC call is simple and returns an answer immediately, but couples the two services in time: both must be up, and a failure propagates straight back. An **asynchronous** message through Kafka, SQS or RabbitMQ decouples them: the producer carries on if the consumer is down, the broker absorbs spikes, and many consumers can react to the same event. The price is **eventual consistency**, duplicate and out-of-order messages to handle, and harder tracing.

Most systems use both: synchronous calls for queries and for commands that need an immediate answer, and **events** to tell other domains that something happened, such as “order placed”.

**Connects to:** Q127

### 9.6 Kafka and delivery guarantees

Kafka stores **topics** as append-only logs, split into **partitions** for parallelism and replicated across brokers. A producer chooses the partition from the record’s **key**, so every event for one order, keyed by order id, lands on the same partition and stays **in order**; there is no ordering across partitions. A **consumer group** shares a topic’s partitions, with each partition read by exactly one member at a time, so parallelism is limited to the number of partitions. Separate groups, such as billing and analytics, each receive every message. Consumers commit **offsets** to record their progress, and messages are retained for a set time, so consumers can replay them.

```java
kafka.send("orders.placed", order.id().toString(), new OrderPlaced(order.id(), order.total()));

@KafkaListener(topics = "orders.placed", groupId = "inventory")
void reserveStock(OrderPlaced event) { inventory.reserve(event); }
```

If offsets are committed **before** processing, a crash loses the message (**at-most-once**). If they are committed **after** processing, a crash between the two reprocesses it (**at-least-once**, the normal choice). Kafka’s transactions give **exactly-once** within Kafka, but as soon as a consumer writes to a database or calls an API, you’re back to at-least-once. So the practical goal is **at-least-once delivery with idempotent consumers**. One way is to record each processed event id in a table with a unique constraint, in the same transaction as the work, and skip duplicates; another is to make the operation naturally idempotent (“set status to PAID where it is PENDING”).

A message that fails every time would block its partition forever. Spring Kafka’s error handler retries a few times with backoff, then sends the record to a **dead-letter topic** with the error details, so processing continues. Monitor the dead-letter topic and have a way to replay messages once the bug is fixed. SQS offers similar dead-letter queues, and suits simpler managed work queues.

**Connects to:** Q128, Q129

### 9.7 Consistency across services: sagas and the outbox

With a database per service there is no single transaction spanning orders, payments and inventory, and two-phase commit across services is slow and fragile. A **saga** replaces it with a sequence of local transactions, each in its own service, where a failure triggers **compensating actions** that undo earlier steps (refund the payment, release the stock).

Sagas come in two styles. In **choreography**, services react to each other’s events with no coordinator; it is loosely coupled and simple for two or three steps, but the overall flow is hard to see. In **orchestration**, a coordinator, such as AWS Step Functions, Temporal or a state machine in the orders service, sends commands and tracks progress; the flow, timeouts and compensations are explicit in one place, which scales better to complex processes.

Every step faces the **dual-write problem**. If the orders service saves an order and then publishes an event, a crash between the two leaves an order nobody hears about; publishing first risks announcing an order that was never saved. The **transactional outbox** solves it: write the event into an `outbox` table **in the same local transaction** as the order, so both commit or neither does. A relay then publishes outbox rows to the broker, either a polling job or change data capture with **Debezium** reading the database’s transaction log. The relay can publish twice, so consumers stay idempotent. Spring Modulith’s event publication registry and externalisation provide this pattern for Spring applications.

The shop’s full order flow brings it all together:

1. the client posts the order with an idempotency key; the orders service saves it as `PENDING` together with an `OrderPlaced` outbox row, and returns 202 with the order id;
2. the relay publishes the event, keyed by order id;
3. an orchestrated saga reserves stock (with an expiry), then charges the payment, passing the idempotency key to the payment provider;
4. on success the order becomes `CONFIRMED`; on failure the saga compensates in reverse order, releasing the stock and cancelling with a reason, and checks the payment provider’s status before compensating after a timeout;
5. every consumer is idempotent, failures go to dead-letter topics, and trace ids travel in message headers;
6. the client polls the order or receives a notification, and the notification service emails the customer when the order is confirmed.

**Connects to:** Q130, Q131, Q135

### 9.8 Data that spans services

Each service owns its data, and others reach it only through its API or events, never its tables. That makes cross-service queries harder. **API composition** calls several services and joins the results, which is fine for small reads. **CQRS read models** subscribe to other services’ events and maintain a denormalised view built for a particular query, such as an order history that includes customer and product names. **Analytics** use a separate path: stream changes into a data lake or warehouse rather than running reports against operational databases. Small reference data, such as a product name, can simply be copied into the event at the time it happened, which is often what the business wants (“the price when ordered”). Letting one service read another’s database “just for reporting” recreates the coupling the split was meant to remove.

**Connects to:** Q132

## Part 10 — Shipping it

### 10.1 Container images

The orders service ships as a container image. The simplest route is **Cloud Native Buildpacks**: `./mvnw spring-boot:build-image` produces a non-root, layered image with a suitable JRE and a bill of materials, with no Dockerfile to maintain. A hand-written Dockerfile works too, ideally multi-stage, using Boot’s layer extraction:

```dockerfile
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY . .
RUN ./mvnw -q -DskipTests package && \
    java -Djarmode=tools -jar target/orders.jar extract --layers --launcher --destination extracted

FROM eclipse-temurin:25-jre
RUN useradd --system --uid 1001 spring
USER spring
WORKDIR /app
COPY --from=build /app/extracted/dependencies/ ./
COPY --from=build /app/extracted/spring-boot-loader/ ./
COPY --from=build /app/extracted/snapshot-dependencies/ ./
COPY --from=build /app/extracted/application/ ./
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
```

**Layers** are the important idea. Dependencies change rarely while your own code changes on every commit, so copying them into separate image layers, dependencies first, means each new build re-uploads only the small application layer. Beyond that: use a JRE base image, run as a non-root user, pin and regularly rebuild base images, scan images in CI, size the heap as a share of container memory, keep secrets out of the image, and use the exec form of `ENTRYPOINT` so the JVM receives SIGTERM for graceful shutdown.

**Connects to:** Q146

### 10.2 Running on AWS

The main options:

| Option | Good for | Watch out for |
| --- | --- | --- |
| **ECS on Fargate** | Most Spring Boot services: containers with no servers to manage | Cost at very large scale |
| **EKS** | Organisations already standardised on Kubernetes and its tooling | Much more operational complexity |
| **Elastic Beanstalk** | Simple applications and fast starts | Less flexibility |
| **App Runner** | Simple HTTP services | Fewer networking options; check its current status |
| **Lambda** | Spiky, event-driven workloads that can scale to zero | Cold starts (use SnapStart or native images), time limits, and database connection storms (use RDS Proxy) |

A typical production layout for the orders service on ECS Fargate is: Route 53 and CloudFront with WAF in front; an Application Load Balancer with an ACM certificate; ECS tasks in private subnets across three Availability Zones; RDS PostgreSQL or Aurora in Multi-AZ mode, ElastiCache for Redis, and MSK or SQS and SNS for messaging; images in ECR; secrets from Secrets Manager; a least-privilege IAM role per task, so no access keys exist; logs, metrics and traces to CloudWatch, Managed Prometheus and X-Ray through the OpenTelemetry collector; autoscaling on CPU or requests per target; health checks on the readiness endpoint; and all of it defined as infrastructure as code with Terraform or the CDK.

**Connects to:** Q147

### 10.3 CI/CD and safe releases

A pipeline for the orders service:

1. a pull request or merge to `main` triggers the build;
2. `./mvnw verify` runs unit, slice and Testcontainers integration tests;
3. quality gates check coverage, static analysis and contract tests;
4. security checks scan dependencies, secrets and code;
5. the image is built, tagged with the Git commit, scanned, signed and pushed to ECR;
6. the image is deployed automatically to a test environment, migrations run, and smoke, end-to-end and performance tests follow;
7. the **same image** is promoted to production through a blue/green or canary release, with automatic rollback if error rates or latency breach their thresholds;
8. deployments are marked on dashboards, and delivery metrics such as deployment frequency and change failure rate are tracked.

**Zero-downtime releases** have one hard rule: during a rolling or blue/green deployment, the old and new versions run against **the same database at the same time**, so every schema change must work with both. The **expand and contract** pattern spreads a breaking change across releases. First **expand**: add the new column as nullable, and write to both old and new. Then **migrate**: backfill in batches, and read from the new column. Then **switch**: read and write only the new column, and add constraints. Finally **contract**: drop the old column once no running version uses it. Avoid locking large tables (create indexes concurrently in PostgreSQL, use online schema-change tools for MySQL), run long migrations as a separate step before deployment, treat rollback as rolling forward with a fix, and apply the same additive thinking to APIs and events. Feature flags separate **deploying** code from **releasing** behaviour.

**Connects to:** Q148, Q149

### 10.4 Production readiness

Before the orders service takes real traffic, check each area:

| Area | Ready when |
| --- | --- |
| Configuration | Externalised and validated at startup; one image for every environment; secrets in a secret manager |
| Health | Liveness and readiness wired to the platform; graceful shutdown tested |
| Observability | JSON logs with trace ids; request, JVM and pool metrics; distributed tracing; dashboards; SLO-based alerts with runbooks |
| Resilience | Timeouts everywhere; careful retries; circuit breakers, bulkheads and fallbacks; idempotent consumers with dead-letter handling; rate limits |
| Data | Versioned migrations; `ddl-auto=validate`; Open Session in View off; pools sized against database limits; backups with tested restores |
| Security | Deny by default; ownership checks; validated input; scanned, patched dependencies; least-privilege IAM; TLS; Actuator locked down; no secrets or personal data in logs |
| Performance | Load-tested at two to three times expected peak; latency targets met; no N+1 queries; caches with TTLs; memory sized for the container; autoscaling tested |
| Delivery | Automated pipeline with quality gates; immutable images; canary or blue/green with automatic rollback; infrastructure as code; at least two instances across zones |
| API | OpenAPI documentation; a versioning policy; consistent errors; pagination limits; idempotency keys |
| Operations | An owning team and on-call rota; runbooks; known dependencies; cost estimates; log retention; compliance reviewed |

Readiness isn’t a one-off: game days, failure-injection and restore drills, and blameless post-incident reviews keep this list true over time.

**Connects to:** Q150

## Question finder

Start from a question number in [Spring Boot interview questions (150)](https://claude.ai/artifact/CohP8aGg1oCH4qsjrciNGJ) and go to the chapter that explains it.

| Questions | Chapters |
| --- | --- |
| Q1 | 1.1 |
| Q2 | 1.2 |
| Q3–Q5 | 1.3 |
| Q6–Q7 | 1.4 |
| Q8, Q9, Q16 | 1.5 |
| Q10, Q11, Q18 | 1.6 |
| Q12 | 1.7 |
| Q13 | 2.1 |
| Q14 | 2.2 |
| Q15 | 2.3 |
| Q17 | 1.8 |
| Q19–Q20 | 3.1 |
| Q21–Q22 | 3.2 |
| Q23–Q26 | 3.3 |
| Q27–Q29, Q31 | 3.4 |
| Q30 | 3.5 |
| Q32 | 3.6 |
| Q33–Q34 | 3.7 |
| Q35 | 3.8 |
| Q36 | 4.1 |
| Q37–Q38 | 4.2 |
| Q39, Q46, Q47, Q55 | 4.6 |
| Q40–Q41 | 4.3 |
| Q42–Q43 | 4.4 |
| Q44–Q45 | 4.5 |
| Q48–Q49 | 4.7 |
| Q50–Q52 | 4.8 |
| Q53–Q54 | 4.9 |
| Q56–Q57 | 5.1 |
| Q58, Q79 | 5.2 |
| Q59–Q61 | 5.4 |
| Q62, Q63, Q65 | 5.3 |
| Q64 | 5.6 |
| Q66–Q69 | 5.5 |
| Q70–Q74 | 5.7 |
| Q75 | 5.8 |
| Q76–Q78, Q80 | 5.9 |
| Q81, Q83 | 6.1 |
| Q82, Q84 | 6.2 |
| Q85–Q87 | 6.3 |
| Q88–Q90 | 6.4 |
| Q91, Q92, Q95 | 6.5 |
| Q93–Q94 | 6.6 |
| Q96 | 6.7 |
| Q97, Q102, Q104, Q106, Q107 | 7.3 |
| Q98–Q99 | 7.1 |
| Q100 | 7.2 |
| Q101, Q103 | 7.4 |
| Q105, Q109 | 7.5 |
| Q108, Q110 | 7.6 |
| Q111–Q112 | 8.1 |
| Q113–Q114 | 8.2 |
| Q115 | 8.3 |
| Q116, Q120 | 8.4 |
| Q117, Q119 | 8.5 |
| Q118 | 8.6 |
| Q121, Q134 | 9.1 |
| Q122–Q123 | 9.2 |
| Q124 | 9.3 |
| Q125, Q126, Q133 | 9.4 |
| Q127 | 9.5 |
| Q128–Q129 | 9.6 |
| Q130, Q131, Q135 | 9.7 |
| Q132 | 9.8 |
| Q136–Q137 | 8.8 |
| Q138–Q139 | 8.7 |
| Q140–Q142 | 8.9 |
| Q143–Q145 | 8.10 |
| Q146 | 10.1 |
| Q147 | 10.2 |
| Q148–Q149 | 10.3 |
| Q150 | 10.4 |
