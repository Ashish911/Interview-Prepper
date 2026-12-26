import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 4, with Questions from its interview bank,
 * Q36–55 (ADR-0001). Nothing here may contradict them; new facts go back into
 * them.
 */

const stack = stackVisual({
  'request-flow': {
    title: 'GET /api/orders/42',
    layers: [
      { id: 'filters', name: 'Servlet filters', note: 'Security, CORS, your own', tone: 'paper' },
      { id: 'dispatcher', name: 'DispatcherServlet', note: 'The front controller', tone: 'violet' },
      { id: 'mapping', name: 'Handler mapping', note: 'Path, method, headers, version', tone: 'blue' },
      { id: 'interceptors', name: 'Interceptors', note: 'preHandle', tone: 'orange' },
      { id: 'controller', name: 'Your method', note: 'Arguments resolved, body converted, @Valid', tone: 'green', focus: true },
      { id: 'resolvers', name: 'Exception resolvers', note: 'Your @ExceptionHandler', tone: 'rose' },
    ],
    caption: 'The return value goes back through a message converter, in the format the Accept header asked for.',
  },
})

const board = boardVisual({
  status: {
    title: 'Status codes',
    items: [
      { id: '2xx', name: '200, 201, 202, 204', detail: 'Read; created + Location; async; deleted', tone: 'green' },
      { id: '400', name: '400', detail: 'Malformed or invalid input', tone: 'orange' },
      { id: '401', name: '401, 403', detail: 'Missing or insufficient credentials', tone: 'violet' },
      { id: '404', name: '404, 409, 422', detail: 'Unknown; stale version; business rule broken', tone: 'blue' },
      { id: '429', name: '429, 5xx', detail: 'Rate limited; server or downstream failure', tone: 'rose' },
    ],
    caption: 'Return DTOs, never JPA entities: entities leak fields, invite mass assignment and lazy-load during JSON.',
  },
  'wrap-levels': {
    title: 'Three ways to wrap',
    items: [
      { id: 'filter', name: 'Servlet filter', detail: 'Before MVC, every request: security, CORS, ids', tone: 'blue' },
      { id: 'interceptor', name: 'HandlerInterceptor', detail: 'Around the chosen controller method', tone: 'violet' },
      { id: 'aspect', name: 'AOP aspect', detail: 'Any bean method; knows nothing of HTTP', tone: 'green' },
    ],
    caption: 'Enable CORS in the security chain, or Spring Security rejects the unauthenticated preflight first.',
  },
  clients: {
    title: 'Calling other services',
    items: [
      { id: 'resttemplate', name: 'RestTemplate', detail: 'The original: maintenance mode', mark: 'OLD', markTone: 'muted', tone: 'paper', dim: true },
      { id: 'restclient', name: 'RestClient', detail: 'Fluent and synchronous; great with virtual threads', mark: 'USE', markTone: 'green', tone: 'green' },
      { id: 'webclient', name: 'WebClient', detail: 'Reactive, for WebFlux', tone: 'violet' },
      { id: 'exchange', name: 'HTTP service clients', detail: '@HttpExchange interfaces: built-in Feign', mark: 'NEW CODE', markTone: 'blue', tone: 'blue' },
    ],
    caption: 'Every outbound call needs connect and read timeouts. Retry only idempotent, transient failures, with backoff.',
  },
})

export const springWebLayer: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-web-layer',
  title: 'Building the Web Layer',
  summary: 'The MVC request path, controllers and DTOs, validation, Problem Details errors, API design and HTTP clients.',
  steps: [
    {
      id: 'request-flow',
      heading: 'How a request travels',
      explanation:
        'Tomcat runs the **servlet filters**, then the `DispatcherServlet` finds the matching controller method. **Argument resolvers** fill its parameters, Jackson converts the JSON body, and `@Valid` validates it. If anything throws, **exception resolvers** take over.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'controllers',
      heading: 'Controllers',
      explanation:
        'A `@RestController` writes return values straight to the response body. `@PathVariable` reads a URL segment, `@RequestParam` the query string, `@RequestBody` the body. Keep controllers **thin**: translate HTTP and DTOs, validate, and delegate to a service where rules and transactions live.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
class OrderController {
    private final OrderService orders;

    @GetMapping("/{id}")
    OrderResponse get(@PathVariable long id) { return orders.get(id); }

    @PostMapping
    ResponseEntity<OrderResponse> place(@Valid @RequestBody PlaceOrderRequest request,
                                        UriComponentsBuilder uri) {
        OrderResponse created = orders.place(request);
        return ResponseEntity.created(uri.path("/api/orders/{id}").build(created.id()))
                .body(created);
    }

    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void cancel(@PathVariable long id) { orders.cancel(id); }
}`,
      },
    },
    {
      id: 'status',
      heading: 'Responses and JSON',
      explanation:
        'Use `ResponseEntity` to choose status and headers, or `@ResponseStatus` for a fixed one. Boot 4 upgrades to **Jackson 3**: its packages moved to `tools.jackson.databind`, while the annotations kept theirs.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'validation',
      heading: 'Validating input',
      explanation:
        '`@Valid` on the parameter validates the body; a failure becomes a **400**. `@Validated` on a class switches on **method-level** validation through a proxy, covering path variables, request params and service methods.\n\nFor custom rules, write a constraint annotation plus a `ConstraintValidator`, which can inject beans.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public record PlaceOrderRequest(
        @NotBlank @Size(max = 100) String customerName,
        @Email String email,
        @NotEmpty List<@Valid OrderLineRequest> lines) {}

public record OrderLineRequest(@NotBlank String sku, @Positive int quantity) {}`,
      },
    },
    {
      id: 'errors',
      heading: 'Errors in one place',
      explanation:
        'A `@RestControllerAdvice` maps exceptions to responses for every controller, in the standard **Problem Details** format (RFC 9457), as `application/problem+json`. Extending `ResponseEntityExceptionHandler` puts Spring’s own errors, validation included, in the same shape.\n\nExceptions in **filters**, including Spring Security’s, happen before the `DispatcherServlet`, so they’re handled separately.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@RestControllerAdvice
class ApiErrors extends ResponseEntityExceptionHandler {
    @ExceptionHandler(OrderNotFoundException.class)
    ProblemDetail notFound(OrderNotFoundException e) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
        problem.setTitle("Order not found");
        problem.setProperty("orderId", e.orderId());
        return problem;
    }
}`,
      },
    },
    {
      id: 'api-design',
      heading: 'Designing the API',
      explanation:
        'PUT and DELETE are **idempotent**; POST isn’t, so order creation takes an `Idempotency-Key`. `Pageable` reads `?page=0&size=20&sort=createdAt,desc`; cap the size, and use **keyset pagination** for deep paging, where `OFFSET` gets slow.\n\nSpring Framework 7 builds in **API versioning**. The hard part is policy: additive changes only, notice before removal, few versions alive.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@GetMapping(path = "/{id}", version = "1.0")  OrderV1 getV1(@PathVariable long id) { ... }
@GetMapping(path = "/{id}", version = "2.0+") OrderV2 getV2(@PathVariable long id) { ... }`,
      },
    },
    {
      id: 'wrap-levels',
      heading: 'Filters, interceptors and CORS',
      explanation:
        'A **filter** sees every raw request before MVC; a **HandlerInterceptor** wraps the chosen controller method and can see its annotations; an **aspect** wraps any bean method.\n\n**CORS** lets a browser front end on another origin read your responses. It protects users’ browsers only, not your API from other servers.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'clients',
      heading: 'Calling other services',
      explanation:
        'Build clients from Boot’s pre-configured builders so they inherit JSON, SSL, metrics and tracing. **HTTP service clients** generate the implementation from an annotated interface; Spring Cloud treats OpenFeign as feature-complete and recommends these for new code.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'files',
      heading: 'Files and API docs',
      explanation:
        'Cap uploads with `spring.servlet.multipart.max-file-size`. Never trust a file’s declared name or type, and never build paths from user input. On AWS, let the client upload straight to S3 with a **presigned URL**.\n\n`springdoc-openapi` generates an OpenAPI description and Swagger UI from your controllers and DTOs; protect or disable the UI in production.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@PostMapping("/{id}/attachments")
ResponseEntity<Void> attach(@PathVariable long id, @RequestParam MultipartFile file) {
    attachments.store(id, file);     // check the real content; stream, don't buffer
    return ResponseEntity.noContent().build();
}

// application.yml
// spring.servlet.multipart.max-file-size: 10MB   (over it: map to 413)`,
      },
    },
  ],
  questions: [
    {
      id: 'spring-web-dispatcher',
      prompt: 'What is the DispatcherServlet?',
      options: ['A Jackson converter', 'Spring MVC’s single front controller that routes requests to handlers', 'A servlet filter', 'Tomcat’s thread pool'],
      answer: 'Spring MVC’s single front controller that routes requests to handlers',
      explanation: 'Filters run before it; handler mappings find the method.',
      stepId: 'request-flow',
    },
    {
      id: 'spring-web-pathvar',
      prompt: 'Which annotation reads ?status=PAID from the URL?',
      options: ['@PathVariable', '@RequestParam', '@RequestBody', '@RequestHeader'],
      answer: '@RequestParam',
      explanation: '@PathVariable reads a segment such as /orders/42.',
      stepId: 'controllers',
    },
    {
      id: 'spring-web-dto',
      prompt: 'Why return DTOs rather than JPA entities from controllers?',
      options: ['DTOs are faster to query', 'Spring forbids entities', 'Entities can’t be serialised', 'Entities leak fields, allow mass assignment and can lazy-load or recurse during JSON'],
      answer: 'Entities leak fields, allow mass assignment and can lazy-load or recurse during JSON',
      explanation: 'They also tie the public contract to the schema.',
      stepId: 'status',
    },
    {
      id: 'spring-web-422',
      prompt: 'A client tries to cancel a shipped order. Which status fits?',
      options: ['500', '422', '400', '404'],
      answer: '422',
      explanation: '422 is for business-rule violations; 400 for malformed input.',
      stepId: 'status',
    },
    {
      id: 'spring-web-validated',
      prompt: 'What does @Validated on a class enable?',
      options: ['Body validation only', 'Method-level validation through a proxy, including path variables and params', 'Nothing in Boot', 'Transaction management'],
      answer: 'Method-level validation through a proxy, including path variables and params',
      explanation: '@Valid on a parameter validates the request body.',
      stepId: 'validation',
    },
    {
      id: 'spring-web-problem',
      prompt: 'What content type does a ProblemDetail response use?',
      options: ['application/error', 'application/json', 'application/problem+json', 'text/plain'],
      answer: 'application/problem+json',
      explanation: 'It’s the RFC 9457 standard format.',
      stepId: 'errors',
    },
    {
      id: 'spring-web-filter-errors',
      prompt: 'Why doesn’t @RestControllerAdvice catch Spring Security’s authentication errors?',
      options: ['It does', 'Advice only handles 404s', 'Security errors are unchecked', 'They’re thrown in filters, before the DispatcherServlet'],
      answer: 'They’re thrown in filters, before the DispatcherServlet',
      explanation: 'They need security’s own entry point and handlers.',
      stepId: 'errors',
    },
    {
      id: 'spring-web-keyset',
      prompt: 'Why use keyset pagination for deep paging through a large table?',
      options: ['It needs no index', 'Pageable can’t sort', 'OFFSET gets slow the deeper you go', 'It returns more rows'],
      answer: 'OFFSET gets slow the deeper you go',
      explanation: 'Keyset pages from a cursor, such as created before a given time.',
      stepId: 'api-design',
    },
    {
      id: 'spring-web-cors',
      prompt: 'CORS works in tests, but browsers fail the preflight in production behind Spring Security. Why?',
      options: ['CORS only works on GET', 'The DTO is wrong', 'Browsers block OPTIONS', 'CORS isn’t enabled in the security chain, so the unauthenticated preflight is rejected first'],
      answer: 'CORS isn’t enabled in the security chain, so the unauthenticated preflight is rejected first',
      explanation: 'Configure a CorsConfigurationSource and enable it in the chain.',
      stepId: 'wrap-levels',
    },
    {
      id: 'spring-web-restclient',
      prompt: 'Which client should new synchronous Spring code use to call another service?',
      options: ['WebClient with block()', 'RestTemplate', 'RestClient, or an HTTP service client built on it', 'HttpURLConnection'],
      answer: 'RestClient, or an HTTP service client built on it',
      explanation: 'RestTemplate is in maintenance mode; WebClient is for reactive apps.',
      stepId: 'clients',
    },
  ],
}
