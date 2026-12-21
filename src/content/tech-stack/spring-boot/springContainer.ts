import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 1, with Questions from its interview bank,
 * Q1–18 (ADR-0001). Nothing here may contradict them; new facts go back into
 * them.
 */

const flow = cacheFlowVisual({
  ioc: {
    title: 'Inversion of Control',
    nodes: [
      { id: 'container', name: 'Container', sub: 'decides', tone: 'violet' },
      { id: 'service', name: 'OrderService', sub: 'declares needs', tone: 'blue' },
      { id: 'gateway', name: 'Gateway', sub: 'Stripe, fake…', tone: 'green' },
    ],
    arrows: [
      { from: 'container', to: 'gateway', label: 'builds one' },
      { from: 'container', to: 'service', label: 'passes it to the constructor' },
    ],
    caption: 'The class stops creating its collaborators. Production gets Stripe, a test passes a mock straight in.',
  },
  events: {
    title: 'Events after commit',
    nodes: [
      { id: 'service', name: 'OrderService', tone: 'blue' },
      { id: 'tx', name: 'Transaction', holds: 'commit', tone: 'green' },
      { id: 'listener', name: 'Email', sub: '@Async', tone: 'violet' },
    ],
    arrows: [
      { from: 'service', to: 'tx', label: 'save + publish OrderPlaced' },
      { from: 'tx', to: 'listener', label: 'AFTER_COMMIT only', later: true, tone: 'green' },
    ],
    caption: 'No email for an order that rolled back. In-memory events are lost on a crash: use an outbox for guarantees.',
  },
})

const board = boardVisual({
  candidates: {
    title: 'Two PaymentGateways',
    items: [
      { id: 'primary', name: '@Primary', detail: 'The default choice', tone: 'blue' },
      { id: 'qualifier', name: '@Qualifier("paypal")', detail: 'Ask for one by name: beats @Primary', tone: 'violet' },
      { id: 'map', name: 'Map<String, PaymentGateway>', detail: 'Every one, keyed by bean name: Strategy', tone: 'green' },
      { id: 'provider', name: 'ObjectProvider<T>', detail: 'Lazy, optional access', tone: 'orange' },
    ],
    caption: 'Injection is by type. Two candidates and no hint: NoUniqueBeanDefinitionException.',
  },
  scopes: {
    title: 'Bean scopes',
    items: [
      { id: 'singleton', name: 'singleton', detail: 'One per context: the default', mark: 'STATELESS!', markTone: 'rose', tone: 'blue' },
      { id: 'prototype', name: 'prototype', detail: 'New on every request for one', tone: 'violet' },
      { id: 'web', name: 'request, session', detail: 'Plus application and websocket', tone: 'green' },
      { id: 'trap', name: 'Prototype in a singleton', detail: 'Injected once: use ObjectProvider', mark: 'TRAP', markTone: 'orange', tone: 'orange' },
    ],
    caption: 'One singleton serves every request thread at once, so request data belongs in locals, not fields.',
  },
  cycles: {
    title: 'Breaking a cycle',
    items: [
      { id: 'extract', name: 'Extract a third bean', detail: 'Both depend on it', mark: 'BEST', markTone: 'green', tone: 'green' },
      { id: 'event', name: 'Publish an event', detail: 'Instead of calling back', tone: 'blue' },
      { id: 'lazy', name: 'ObjectProvider or @Lazy', detail: 'On one side', tone: 'violet' },
      { id: 'allow', name: 'allow-circular-references', detail: 'Only hides the problem', mark: 'AVOID', markTone: 'rose', tone: 'rose' },
    ],
    caption: 'Since Spring Boot 2.6, circular references are refused by default.',
  },
})

const timeline = timelineVisual({
  lifecycle: {
    title: 'A singleton’s life',
    ends: ['definitions', 'in service'],
    events: [
      { id: 'bfpp', at: 0.04, label: 'BFPP', detail: 'edit definitions', tone: 'paper' },
      { id: 'construct', at: 0.22, label: 'construct', tone: 'blue' },
      { id: 'inject', at: 0.38, label: 'inject', detail: 'fields, setters', tone: 'blue' },
      { id: 'init', at: 0.58, label: '@PostConstruct', tone: 'green' },
      { id: 'proxy', at: 0.78, label: 'BPP after-init', detail: 'proxy made here', tone: 'violet' },
      { id: 'ready', at: 0.96, label: 'ready', tone: 'orange' },
    ],
    caption: 'BeanFactoryPostProcessors edit definitions before any bean exists; BeanPostProcessors work on instances.',
  },
})

export const springContainer: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-container',
  title: 'The Spring Container',
  summary: 'IoC and dependency injection, the ApplicationContext, beans, scopes, the lifecycle, cycles and events.',
  steps: [
    {
      id: 'ioc',
      heading: 'Inversion of Control',
      explanation:
        'Without a framework, `OrderService` would build its own repository and payment gateway, hard-wiring production credentials into the class. **Inversion of Control** reverses that: something outside supplies the collaborators. **Dependency injection** is how Spring does it: the class declares what it needs, and the **container** decides.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'context',
      heading: 'The ApplicationContext',
      explanation:
        'Spring’s container is the `ApplicationContext`, built on a `BeanFactory`. It creates singletons **eagerly at startup**, so a missing dependency fails immediately; delivers events; holds the `Environment` of properties and profiles; and registers the post-processors behind annotations and AOP.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Service
public class OrderService {
    private final OrderRepository orders;
    private final PaymentGateway payments;

    public OrderService(OrderRepository orders, PaymentGateway payments) { // Spring calls this
        this.orders = orders;
        this.payments = payments;
    }
}`,
      },
    },
    {
      id: 'declaring',
      heading: 'Declaring beans',
      explanation:
        '**Component scanning** finds `@Component` and its specialisations: `@Service`, `@Repository` (which adds exception translation) and `@RestController`. `@Bean` methods in a `@Configuration` class build beans you can’t annotate.\n\nIn **lite mode** (`proxyBeanMethods = false`) there’s no CGLIB proxy, so one `@Bean` method calling another builds a new object: take dependencies as parameters instead.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Configuration(proxyBeanMethods = false)
class InfrastructureConfig {
    @Bean Clock clock() { return Clock.systemUTC(); }    // tests swap in a fixed clock
    @Bean S3Client s3(AwsProperties aws) {               // dependency as a parameter
        return S3Client.builder().region(Region.of(aws.region())).build();
    }
}`,
      },
    },
    {
      id: 'candidates',
      heading: 'Constructor injection and candidates',
      explanation:
        '**Constructor injection** is the one to use: `final` fields, no half-wired objects, plain `new` in tests, and a long parameter list is an honest warning. With one constructor, `@Autowired` isn’t needed. Avoid field injection.\n\nWhen two beans implement one interface, Spring needs a hint.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'scopes',
      heading: 'Scopes and thread safety',
      explanation:
        'Singletons are **not thread-safe** automatically: one `OrderService` serves every request thread at once. It is safe only if **stateless**. Storing “the current customer” or a running total in a field is a race condition.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'lifecycle',
      heading: 'The bean lifecycle',
      explanation:
        'Definitions are read and post-processed, the bean is constructed and injected, `@PostConstruct` runs, and **BeanPostProcessors** run their after-initialisation step: **where proxies are created**. `@Autowired`, `@Transactional`, `@Async` and `@Scheduled` are all implemented by BeanPostProcessors.\n\n`@Lazy` delays a bean until first use; global lazy initialisation moves errors to the first request.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'cycles',
      heading: 'Circular dependencies',
      explanation:
        'If `OrderService` needs `CustomerService` and back again, constructor injection can build neither, and startup fails with `BeanCurrentlyInCreationException`. A cycle is a **design** problem: tangled responsibilities.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'events',
      heading: 'Application events',
      explanation:
        'Events decouple “an order was placed” from everything that follows. A plain `@EventListener` runs **synchronously**, inside the publisher’s transaction, so it can roll the order back. `@TransactionalEventListener` waits for the commit, which is what emails need; `@Async` moves the work off the request thread.',
      illustration: { kind: 'visual', visual: flow },
    },
  ],
  questions: [
    {
      id: 'spring-cont-ioc',
      prompt: 'What does Inversion of Control mean in Spring?',
      options: ['A class declares its dependencies and the container supplies them', 'Controllers call services', 'The database controls the app', 'Beans create their own collaborators'],
      answer: 'A class declares its dependencies and the container supplies them',
      explanation: 'Dependency injection is how Spring implements it.',
      stepId: 'ioc',
    },
    {
      id: 'spring-cont-eager',
      prompt: 'Why does the ApplicationContext create singletons eagerly at startup?',
      options: ['A missing dependency or bad setting fails at startup, not on the first request', 'To save memory', 'Lazy creation is impossible', 'For faster requests only'],
      answer: 'A missing dependency or bad setting fails at startup, not on the first request',
      explanation: '@Lazy delays specific beans when needed.',
      stepId: 'context',
    },
    {
      id: 'spring-cont-repository',
      prompt: 'What does @Repository add over @Component?',
      options: ['Exception translation into Spring’s DataAccessException hierarchy', 'Transactions', 'Caching', 'Nothing'],
      answer: 'Exception translation into Spring’s DataAccessException hierarchy',
      explanation: '@Service behaves exactly like @Component.',
      stepId: 'declaring',
    },
    {
      id: 'spring-cont-lite',
      prompt: 'In lite mode (proxyBeanMethods = false), one @Bean method calls another. What happens?',
      options: ['A new object is created: there’s no proxy to return the singleton', 'The existing singleton is returned', 'Startup fails', 'The call is ignored'],
      answer: 'A new object is created: there’s no proxy to return the singleton',
      explanation: 'Take dependencies as method parameters instead.',
      stepId: 'declaring',
    },
    {
      id: 'spring-cont-constructor',
      prompt: 'Why prefer constructor injection?',
      options: ['Fields can be final, objects are never half-wired, and tests can use plain new', 'It’s the only kind Spring supports', 'It is faster at runtime', 'It avoids proxies'],
      answer: 'Fields can be final, objects are never half-wired, and tests can use plain new',
      explanation: 'Field injection hides dependencies and ties tests to Spring.',
      stepId: 'candidates',
    },
    {
      id: 'spring-cont-qualifier',
      prompt: 'One gateway is @Primary and a constructor asks for @Qualifier("paypal"). Which is injected?',
      options: ['PayPal: @Qualifier overrides @Primary', 'The @Primary one', 'Both', 'Startup fails'],
      answer: 'PayPal: @Qualifier overrides @Primary',
      explanation: '@Primary is only the default.',
      stepId: 'candidates',
    },
    {
      id: 'spring-cont-singleton-state',
      prompt: 'A singleton service stores the current customer in a field. What’s wrong?',
      options: ['Every request thread shares that field: a race condition', 'Nothing', 'Singletons can’t have fields', 'It leaks memory only'],
      answer: 'Every request thread shares that field: a race condition',
      explanation: 'Request data belongs in local variables and parameters.',
      stepId: 'scopes',
    },
    {
      id: 'spring-cont-prototype',
      prompt: 'A prototype bean is injected into a singleton. How many prototype instances does the singleton use?',
      options: ['One: it is injected once', 'A new one per call', 'One per thread', 'None'],
      answer: 'One: it is injected once',
      explanation: 'Use ObjectProvider.getObject(), @Lookup or a scoped proxy for fresh ones.',
      stepId: 'scopes',
    },
    {
      id: 'spring-cont-bpp',
      prompt: 'At which lifecycle step are @Transactional proxies created?',
      options: ['BeanPostProcessor after-initialisation', 'BeanFactoryPostProcessor', 'Constructor', '@PreDestroy'],
      answer: 'BeanPostProcessor after-initialisation',
      explanation: 'Other beans then receive the proxy rather than your object.',
      stepId: 'lifecycle',
    },
    {
      id: 'spring-cont-tx-listener',
      prompt: 'Why send confirmation emails from a @TransactionalEventListener?',
      options: ['It runs after commit, so no email goes out for a rolled-back order', 'It is faster', 'It retries automatically', 'It guarantees delivery after a crash'],
      answer: 'It runs after commit, so no email goes out for a rolled-back order',
      explanation: 'In-memory events still vanish on a crash; use an outbox for guarantees.',
      stepId: 'events',
    },
  ],
}
