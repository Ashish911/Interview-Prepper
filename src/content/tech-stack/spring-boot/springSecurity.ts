import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 6, with Questions from its interview bank,
 * Q81–96 (ADR-0001). Nothing here may contradict them; new facts go back into
 * them.
 */

const stack = stackVisual({
  'filter-chain': {
    title: 'The security filter chain',
    layers: [
      { id: 'context', name: 'Load security context', tone: 'paper' },
      { id: 'cors', name: 'CORS, CSRF', tone: 'violet' },
      { id: 'authn', name: 'Authentication filters', note: 'Bearer JWT, form login…', tone: 'blue' },
      { id: 'exceptions', name: 'Exception translation', note: 'Security errors → 401 / 403', tone: 'orange' },
      { id: 'authz', name: 'Authorisation', note: 'The last check', tone: 'green', focus: true },
    ],
    caption: 'DelegatingFilterProxy hands requests to FilterChainProxy, which runs the first SecurityFilterChain that matches.',
  },
})

const flow = cacheFlowVisual({
  authentication: {
    title: 'Authenticating',
    nodes: [
      { id: 'filter', name: 'Filter', sub: 'wraps creds', tone: 'blue' },
      { id: 'manager', name: 'Auth manager', tone: 'violet' },
      { id: 'provider', name: 'Provider', sub: 'checks', tone: 'green' },
      { id: 'holder', name: 'Context', sub: 'per thread', holds: 'user', tone: 'orange' },
    ],
    arrows: [
      { from: 'filter', to: 'manager', label: 'unauthenticated Authentication' },
      { from: 'manager', to: 'provider', label: 'first that supports it' },
      { from: 'provider', to: 'holder', label: 'authenticated: store it', later: true, tone: 'green' },
    ],
    caption: 'A password provider loads the user and checks the hash; a JWT provider validates the token instead.',
  },
  jwt: {
    title: 'Validating a JWT',
    nodes: [
      { id: 'client', name: 'Client', sub: 'Bearer token', tone: 'blue' },
      { id: 'service', name: 'Orders API', sub: 'resource srv', tone: 'violet' },
      { id: 'idp', name: 'Identity', sub: 'JWKS keys', tone: 'green' },
    ],
    arrows: [
      { from: 'service', to: 'idp', label: 'fetch public keys at startup', later: true },
      { from: 'client', to: 'service', label: 'Authorization: Bearer …' },
      { from: 'service', to: 'service', label: 'verify locally: sig, exp, iss, aud' },
    ],
    caption: 'No session and no database lookup per request, so any instance can serve any request.',
  },
})

const board = boardVisual({
  authorisation: {
    title: '401 or 403',
    items: [
      { id: '401', name: 'Authentication fails', detail: 'Who are you? Unknown: 401', holds: '401', tone: 'orange' },
      { id: '403', name: 'Authorisation fails', detail: 'Known, but not allowed: 403', holds: '403', tone: 'rose' },
      { id: 'role', name: 'hasRole("ADMIN")', detail: 'Adds the ROLE_ prefix for you', tone: 'blue' },
      { id: 'authority', name: 'hasAuthority', detail: 'The exact string: order:refund, SCOPE_…', tone: 'violet' },
    ],
    caption: 'Storing roles without the ROLE_ prefix and then using hasRole is a classic bug.',
  },
  'oauth-flows': {
    title: 'OAuth2 flows',
    items: [
      { id: 'pkce', name: 'Code + PKCE', detail: 'For users: the app never sees the password', tone: 'blue' },
      { id: 'client', name: 'Client credentials', detail: 'For machines: narrow scopes', tone: 'green' },
      { id: 'oidc', name: 'OpenID Connect', detail: 'Adds an ID token: who the user is', tone: 'violet' },
      { id: 'old', name: 'Implicit, password', detail: 'Deprecated', mark: 'AVOID', markTone: 'rose', tone: 'paper', dim: true },
    ],
    caption: 'Zero trust between services: mutual TLS, narrow-scope tokens, IAM roles. Being inside the network proves nothing.',
  },
  csrf: {
    title: 'When CSRF matters',
    items: [
      { id: 'cookies', name: 'Cookie authentication', detail: 'The browser attaches it automatically', mark: 'KEEP ON', markTone: 'rose', tone: 'rose' },
      { id: 'bearer', name: 'Bearer tokens in code', detail: 'Attached deliberately, never automatic', mark: 'CAN DISABLE', markTone: 'green', tone: 'green' },
      { id: 'errors', name: 'Security errors', detail: 'Entry point (401) and access-denied (403) handlers', tone: 'blue' },
    ],
    caption: '@RestControllerAdvice never sees security failures: they happen in the filter chain.',
  },
})

export const springSecurity: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-security',
  title: 'Securing the Service',
  summary: 'The filter chain, authentication and password hashing, authorisation, JWTs, OAuth2, CSRF and the OWASP list.',
  steps: [
    {
      id: 'filter-chain',
      heading: 'Where Spring Security sits',
      explanation:
        'Spring Security is a chain of servlet **filters** that runs before Spring MVC. Several chains can coexist: `/api/**` with tokens and `/admin/**` with a login form. Turning on `TRACE` logging for `org.springframework.security` shows which filter rejected a request.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'config',
      heading: 'Configuring a stateless API',
      explanation:
        'Rules are checked **top to bottom** and the first match wins, so specific rules come first and `anyRequest()` last: **deny by default**. This bean style replaced `WebSecurityConfigurerAdapter`, removed in Spring Security 6.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http
        .securityMatcher("/api/**")
        .csrf(csrf -> csrf.disable())                  // stateless, bearer tokens
        .cors(Customizer.withDefaults())
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(auth -> auth
            .requestMatchers(HttpMethod.GET, "/api/products/**").permitAll()
            .requestMatchers("/api/admin/**").hasRole("ADMIN")
            .anyRequest().authenticated())             // deny by default
        .oauth2ResourceServer(rs -> rs.jwt(Customizer.withDefaults()))
        .build();
}`,
      },
    },
    {
      id: 'authentication',
      heading: 'How authentication works',
      explanation:
        'The `AuthenticationManager` tries each `AuthenticationProvider` until one supports the credential. On success, the authenticated `Authentication` goes into the thread-bound `SecurityContextHolder`; on failure, 401.\n\nStore passwords with a **slow, salted** hash: BCrypt, Argon2id or PBKDF2. `DelegatingPasswordEncoder` records the algorithm (`{bcrypt}…`) so you can upgrade later.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'authorisation',
      heading: 'Authorisation',
      explanation:
        'Authentication is **who**; authorisation is **what they may do**. URL rules protect endpoints; **method security** protects operations wherever they’re called from, and can use the arguments for ownership checks.\n\nOwnership checks prevent **insecure direct object reference**: changing `/orders/42` to read someone else’s order.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'method-security',
      heading: 'Method security',
      explanation: 'Complex rules live in a bean. Method security is proxy-based, so the self-invocation trap applies here too.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@PreAuthorize("hasRole('ADMIN') or #customerId == authentication.name")
public List<OrderSummary> ordersFor(String customerId) { ... }

@PreAuthorize("@orderAccess.canRefund(#orderId, authentication)")
public void refund(long orderId) { ... }`,
      },
    },
    {
      id: 'jwt',
      heading: 'JWTs and the resource server',
      explanation:
        'A JWT is a header, a payload of **claims** (`iss`, `sub`, `aud`, `exp`, scopes) and a signature. The payload is **encoded, not encrypted**: never put secrets in it. One property, the issuer URI, configures the resource server; Spring caches the issuer’s JWKS keys and validates each token locally.\n\nAccess tokens are short-lived; refresh tokens rotate. In browsers, keep tokens server-side and give the browser an `HttpOnly` cookie.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'oauth-flows',
      heading: 'OAuth2 and OpenID Connect',
      explanation:
        '**Authorization code with PKCE** is for users: the app sends a hash of a random verifier, gets a one-time code back, and exchanges code plus verifier for tokens, so an intercepted code is useless. **Client credentials** is for machines. **OpenID Connect** adds authentication: use the ID token to sign in, the access token to call APIs.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'csrf',
      heading: 'CSRF, sessions and errors',
      explanation:
        'CSRF tricks a logged-in browser into sending a request, cookies attached. Disable protection **only** when the browser doesn’t authenticate automatically, as with bearer tokens added by code. Form login keeps the context in the HTTP session; a stateless API creates none.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'owasp',
      heading: 'Common vulnerabilities',
      explanation:
        'Parameterised queries prevent SQL injection, but the danger remains wherever strings are concatenated into native queries or `ORDER BY`: validate sort columns against an allow-list.\n\nThe rest of OWASP in Spring terms: deny by default, lock down Actuator and Swagger, patch dependencies, never deserialise untrusted Java objects, and block cloud metadata endpoints from server-side fetches.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `// Unsafe: user input in the SQL text
jdbc.sql("SELECT * FROM orders ORDER BY " + sort).query(Order.class).list();

// Safe: values as parameters, sort columns from an allow-list
var allowed = Set.of("created_at", "total");
if (!allowed.contains(sort)) throw new IllegalArgumentException("sort");`,
      },
    },
  ],
  questions: [
    {
      id: 'spring-sec-where',
      prompt: 'Where does Spring Security run relative to Spring MVC?',
      options: ['Before it, as a chain of servlet filters', 'Inside controllers', 'After the response is written', 'In the repository layer'],
      answer: 'Before it, as a chain of servlet filters',
      explanation: 'DelegatingFilterProxy bridges Tomcat’s filters to Spring beans.',
      stepId: 'filter-chain',
    },
    {
      id: 'spring-sec-order',
      prompt: 'Why must anyRequest().authenticated() come last?',
      options: ['Rules are checked top to bottom and the first match wins', 'It is required syntax', 'It is the fastest rule', 'It doesn’t matter'],
      answer: 'Rules are checked top to bottom and the first match wins',
      explanation: 'Specific rules first, deny-by-default last.',
      stepId: 'config',
    },
    {
      id: 'spring-sec-bcrypt',
      prompt: 'Why hash passwords with BCrypt rather than SHA-256?',
      options: ['BCrypt is slow and salted, so leaked hashes resist brute force and lookup tables', 'SHA-256 is reversible', 'BCrypt is shorter', 'SHA-256 isn’t supported in Java'],
      answer: 'BCrypt is slow and salted, so leaked hashes resist brute force and lookup tables',
      explanation: 'A fast hash lets attackers try billions of guesses a second on a GPU.',
      stepId: 'authentication',
    },
    {
      id: 'spring-sec-401-403',
      prompt: 'A logged-in customer requests an admin endpoint. Which status?',
      options: ['403', '401', '404', '400'],
      answer: '403',
      explanation: '401 means not authenticated; 403 means authenticated but not allowed.',
      stepId: 'authorisation',
    },
    {
      id: 'spring-sec-idor',
      prompt: 'A customer changes /orders/42 to /orders/43 and sees another customer’s order. What is this?',
      options: ['Insecure direct object reference: a missing ownership check', 'CSRF', 'SQL injection', 'XSS'],
      answer: 'Insecure direct object reference: a missing ownership check',
      explanation: 'Method security can check ownership using the arguments.',
      stepId: 'method-security',
    },
    {
      id: 'spring-sec-jwt-secret',
      prompt: 'Is it safe to put a secret in a JWT’s payload?',
      options: ['No: the payload is only encoded, so anyone can read it', 'Yes: it is signed', 'Yes: it is encrypted', 'Only for short-lived tokens'],
      answer: 'No: the payload is only encoded, so anyone can read it',
      explanation: 'The signature proves who issued it, not secrecy.',
      stepId: 'jwt',
    },
    {
      id: 'spring-sec-revoke',
      prompt: 'How do you “revoke” a JWT that is validated locally?',
      options: ['Keep access tokens short-lived and revoke the refresh token, or check a denylist', 'Delete it from the database', 'Change its signature', 'You can’t limit it at all'],
      answer: 'Keep access tokens short-lived and revoke the refresh token, or check a denylist',
      explanation: 'Per-user issued-before cutoffs and introspection are other options.',
      stepId: 'jwt',
    },
    {
      id: 'spring-sec-pkce',
      prompt: 'What does PKCE protect against?',
      options: ['An intercepted authorisation code being exchanged for tokens', 'SQL injection', 'Stolen refresh tokens', 'CSRF on APIs'],
      answer: 'An intercepted authorisation code being exchanged for tokens',
      explanation: 'The exchange needs the original verifier, which only the app has.',
      stepId: 'oauth-flows',
    },
    {
      id: 'spring-sec-csrf',
      prompt: 'When is it safe to disable CSRF protection?',
      options: ['When the API authenticates with bearer tokens attached by code, not cookies', 'Always for REST APIs', 'Never', 'When using HTTPS'],
      answer: 'When the API authenticates with bearer tokens attached by code, not cookies',
      explanation: 'Cookie-authenticated APIs need it on.',
      stepId: 'csrf',
    },
    {
      id: 'spring-sec-orderby',
      prompt: 'Your queries use parameters everywhere. Where can SQL injection still creep in?',
      options: ['Strings concatenated into native queries or ORDER BY clauses', 'Derived query methods', 'JPQL named parameters', 'JdbcClient parameters'],
      answer: 'Strings concatenated into native queries or ORDER BY clauses',
      explanation: 'Validate sort columns against an allow-list.',
      stepId: 'owasp',
    },
  ],
}
