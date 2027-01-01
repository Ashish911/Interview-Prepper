import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 3, with Questions from its interview bank,
 * Q19–35 (ADR-0001). Nothing here may contradict them; new facts go back into
 * them.
 */

const board = boardVisual({
  'what-boot-adds': {
    title: 'What Boot adds',
    items: [
      { id: 'starters', name: 'Starters', detail: 'Compatible dependencies; Boot 4: modular', tone: 'blue' },
      { id: 'auto', name: 'Auto-configuration', detail: 'Beans from the classpath and properties', tone: 'violet' },
      { id: 'server', name: 'Embedded server', detail: 'A runnable jar: Tomcat by default', tone: 'green' },
      { id: 'config', name: 'External config, profiles', detail: 'One build for every environment', tone: 'orange' },
      { id: 'actuator', name: 'Actuator', detail: 'Health, metrics, operational endpoints', tone: 'paper' },
    ],
    caption: 'In Boot 4 the web starter is spring-boot-starter-webmvc, bringing MVC, Tomcat and Jackson 3.',
  },
  'auto-config': {
    title: 'Auto-config conditions',
    items: [
      { id: 'class', name: '@ConditionalOnClass', detail: 'A class is on the classpath', tone: 'blue' },
      { id: 'missing', name: '@ConditionalOnMissingBean', detail: 'You haven’t defined one: Boot backs off', mark: 'KEY', markTone: 'green', tone: 'green' },
      { id: 'property', name: '@ConditionalOnProperty', detail: 'A property value: feature switches', tone: 'violet' },
      { id: 'web', name: '@ConditionalOnWebApplication', tone: 'orange' },
    ],
    caption: 'See what happened and why with --debug’s conditions report, or /actuator/conditions.',
  },
  versions: {
    title: 'Boot 2 → 3 → 4',
    items: [
      { id: 'java', name: 'Java baseline', detail: '8 → 17 → 17 (21 or 25 recommended)', tone: 'blue' },
      { id: 'jakarta', name: 'Enterprise APIs', detail: 'javax.* → jakarta.* → Jakarta EE 11', tone: 'orange' },
      { id: 'obs', name: 'Observability', detail: 'Sleuth → Micrometer → OpenTelemetry starter', tone: 'violet' },
      { id: 'boot4', name: 'Boot 4', detail: 'Modular starters, Jackson 3, API versioning', tone: 'green' },
    ],
    caption: 'Reach the latest 3.5.x and clear every deprecation first, then upgrade to 4.',
  },
})

const timeline = timelineVisual({
  startup: {
    title: 'SpringApplication.run',
    ends: ['main()', 'ready'],
    events: [
      { id: 'type', at: 0.04, label: 'app type', detail: 'servlet, reactive…', tone: 'paper' },
      { id: 'env', at: 0.22, label: 'Environment', detail: 'props, profiles', tone: 'blue' },
      { id: 'context', at: 0.4, label: 'create context', tone: 'violet' },
      { id: 'refresh', at: 0.6, label: 'refresh', detail: 'beans, server', tone: 'green' },
      { id: 'runners', at: 0.78, label: 'runners', tone: 'orange' },
      { id: 'ready', at: 0.96, label: 'ReadyEvent', tone: 'green' },
    ],
    caption: 'If startup fails, failure analysers explain why, such as “Port 8080 was already in use”.',
  },
})

const stack = stackVisual({
  config: {
    title: 'Property sources',
    layers: [
      { id: 'inside', name: 'Config inside the jar', note: 'application-prod.yml, then application.yml', tone: 'paper' },
      { id: 'outside', name: 'Config outside the jar', note: 'Profile-specific first', tone: 'blue' },
      { id: 'env', name: 'Environment variables', note: 'SERVER_PORT=9090: how ECS and k8s configure', tone: 'green', focus: true },
      { id: 'sysprops', name: 'System properties', note: '-Dserver.port=9090', tone: 'violet' },
      { id: 'cli', name: 'Command-line arguments', note: '--server.port=9090: highest', tone: 'orange' },
    ],
    caption: 'Higher sources override lower ones. Package defaults in application.yml; override with environment variables.',
  },
})

export const springBootAdds: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-boot-adds',
  title: 'What Spring Boot Adds',
  summary: 'Starters, startup, auto-configuration, externalised config and profiles, the executable jar and versions.',
  steps: [
    {
      id: 'what-boot-adds',
      heading: 'From Spring to Spring Boot',
      explanation:
        'The Spring Framework gives you the container, MVC, data access and transactions, but leaves you to pick compatible versions, configure each piece and deploy to a server. **Spring Boot** is an opinionated layer that removes that work.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'startup',
      heading: 'What happens at startup',
      explanation:
        '`@SpringBootApplication` combines `@SpringBootConfiguration`, `@EnableAutoConfiguration` and `@ComponentScan`, which scans this package and **below**. That’s why the main class belongs in the root package: a bean in a sibling package won’t be found.\n\n`run` prepares the Environment, creates and refreshes the context (starting the embedded server), runs the runners and publishes `ApplicationReadyEvent`.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'auto-config',
      heading: 'How auto-configuration works',
      explanation:
        'Boot reads every jar’s `AutoConfiguration.imports` file. Each listed class is an ordinary configuration whose beans are guarded by **conditions**. It runs **after** your configuration, and most beans are `@ConditionalOnMissingBean`: **declare a bean yourself and Boot backs off**.\n\nSteer it with your own beans, properties, **customizers**, or `exclude`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'own-starter',
      heading: 'Writing your own starter',
      explanation:
        'A company starter, say one that sets up a standard audit client, is an auto-configuration module with conditional beans, a `@ConfigurationProperties` class and the imports file, plus an empty starter module depending on it. Test it with `ApplicationContextRunner`.\n\nName it `acme-audit-spring-boot-starter`: the `spring-boot-starter-` prefix is reserved for Spring.',
      illustration: {
        kind: 'code',
        language: 'text',
        source: `acme-audit-spring-boot-autoconfigure/
  AuditAutoConfiguration.java       // @AutoConfiguration, conditional beans
  AuditProperties.java              // @ConfigurationProperties("acme.audit")
  META-INF/spring/
    org.springframework.boot.autoconfigure.AutoConfiguration.imports
acme-audit-spring-boot-starter/     // empty: depends on the module above`,
      },
    },
    {
      id: 'config',
      heading: 'Externalised configuration',
      explanation:
        'Settings live **outside** the code so one build runs everywhere. **Relaxed binding** maps `payments.max-retries`, `payments.maxRetries` and `PAYMENTS_MAXRETRIES` to the same property.\n\nIn YAML, watch indentation and quote values like `on`, `no` or `010`.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'properties',
      heading: 'Typed, validated properties',
      explanation:
        '`@ConfigurationProperties` binds a whole group with type conversion, autocompletion and validation, so a missing or invalid value **stops startup**. `@Value` suits a single value.\n\nSecrets never go in the repository: inject them as environment variables or load them from AWS Secrets Manager, Parameter Store or Vault, and prefer IAM roles to access keys.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@ConfigurationProperties("payments")
@Validated
public record PaymentProperties(
        @NotBlank String apiUrl,
        @DefaultValue("5s") Duration timeout,
        @Min(1) @DefaultValue("3") int maxRetries) {}`,
      },
    },
    {
      id: 'profiles',
      heading: 'Profiles, the server and logging',
      explanation:
        'Activate a profile with `SPRING_PROFILES_ACTIVE=prod`; `@Profile("!prod")` keeps a fake gateway out of production. Keep profiles few, differing in **values**, not code paths.\n\nThe executable jar nests dependencies in `BOOT-INF/lib`, read by a launcher. Tomcat’s pool defaults to 200 threads. Logging is SLF4J over Logback, with built-in structured JSON since 3.4 and levels changeable at runtime.',
      illustration: {
        kind: 'code',
        language: 'yaml',
        source: `spring:
  profiles:
    group:
      prod: aws,postgres          # activate several at once
server:
  tomcat:
    threads:
      max: 200                    # the default
logging:
  structured:
    format:
      console: ecs                # JSON logs (Boot 3.4+)`,
      },
    },
    {
      id: 'versions',
      heading: 'How Boot has changed',
      explanation:
        'Boot 3 moved to Java 17 and `jakarta.*`, and added native images, `RestClient`, virtual threads and `@MockitoBean`. Boot 4 brings modular starters, Jackson 3, built-in API versioning, HTTP service clients and JSpecify null-safety, and drops Undertow.\n\nOpenRewrite recipes and `spring-boot-properties-migrator` automate much of an upgrade.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'spring-boot-sibling',
      prompt: 'A @Service in a sibling package of the main class isn’t found. Why?',
      options: ['Services need @Component', 'Sibling packages are private', '@ComponentScan scans the main class’s package and below only', 'Auto-configuration excluded it'],
      answer: '@ComponentScan scans the main class’s package and below only',
      explanation: 'Put the main class in the root package.',
      stepId: 'startup',
    },
    {
      id: 'spring-boot-backs-off',
      prompt: 'You declare your own DataSource bean. What does auto-configuration do?',
      options: ['Fails at startup', 'Backs off: its bean is @ConditionalOnMissingBean', 'Overrides yours', 'Creates a second DataSource'],
      answer: 'Backs off: its bean is @ConditionalOnMissingBean',
      explanation: 'Auto-configuration runs after your configuration.',
      stepId: 'auto-config',
    },
    {
      id: 'spring-boot-debug',
      prompt: 'How do you see why an auto-configuration did or didn’t apply?',
      options: ['Start with --debug for the conditions report, or call /actuator/conditions', 'You can’t', 'Read the jar manifest', 'Set logging to TRACE for everything'],
      answer: 'Start with --debug for the conditions report, or call /actuator/conditions',
      explanation: 'The report lists each condition and its outcome.',
      stepId: 'auto-config',
    },
    {
      id: 'spring-boot-starter-name',
      prompt: 'What should a company name its own starter?',
      options: ['acme-audit-spring-boot-starter', 'starter-acme', 'spring-boot-starter-acme-audit', 'Anything'],
      answer: 'acme-audit-spring-boot-starter',
      explanation: 'The spring-boot-starter- prefix is reserved for Spring’s own.',
      stepId: 'own-starter',
    },
    {
      id: 'spring-boot-precedence',
      prompt: 'server.port is 8080 in application.yml and SERVER_PORT=9090 is set. Which wins?',
      options: ['Neither: startup fails', '8080', '9090: environment variables beat packaged config files', 'Whichever was read last'],
      answer: '9090: environment variables beat packaged config files',
      explanation: 'Command-line arguments and system properties rank higher still.',
      stepId: 'config',
    },
    {
      id: 'spring-boot-relaxed',
      prompt: 'Which environment variable sets payments.max-retries?',
      options: ['PAYMENTS-MAX-RETRIES', 'PAYMENTS_MAXRETRIES', 'MAX_RETRIES', 'payments.max-retries'],
      answer: 'PAYMENTS_MAXRETRIES',
      explanation: 'Relaxed binding maps the spellings to one property.',
      stepId: 'config',
    },
    {
      id: 'spring-boot-config-props',
      prompt: 'Why prefer @ConfigurationProperties over many @Value annotations?',
      options: ['Typed, validated binding: an invalid value stops startup', 'It is faster at runtime', 'It is the only way to read YAML', '@Value is deprecated'],
      answer: 'Typed, validated binding: an invalid value stops startup',
      explanation: 'It also gives IDE autocompletion.',
      stepId: 'properties',
    },
    {
      id: 'spring-boot-secrets',
      prompt: 'Where should a production database password live?',
      options: ['In a @Value default', 'In the Dockerfile', 'In a secret store, injected at runtime', 'In application-prod.yml in the repo'],
      answer: 'In a secret store, injected at runtime',
      explanation: 'Never in the repository, not even in a prod profile file.',
      stepId: 'properties',
    },
    {
      id: 'spring-boot-undertow',
      prompt: 'Which embedded server did Boot 4 drop?',
      options: ['Undertow', 'Reactor Netty', 'Tomcat', 'Jetty'],
      answer: 'Undertow',
      explanation: 'It has no Servlet 6.1 implementation.',
      stepId: 'versions',
    },
  ],
}
