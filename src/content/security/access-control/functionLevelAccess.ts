import type { TechnicalTopic } from '../../../catalogue/types'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 6 (reaching functions you shouldn't) and its practice
 * question Q30 (ADR-0001). Nothing here may contradict it; new facts go back
 * into the masterclass.
 */

export const secFunctionLevelAccess: TechnicalTopic = {
  kind: 'technical',
  id: 'function-level-access',
  title: 'Reaching Functions You Shouldn’t',
  summary: 'Deny everything, open what you mean to, and repeat it on the method.',
  steps: [
    {
      id: 'deny-then-open',
      heading: 'Deny, then open',
      explanation:
        'Deny everything, then open what you mean to open. Products are public, `/admin/**` needs the admin role, and **everything else needs login**: the safety net for the endpoint someone forgets.\n\nThis stops a normal user calling `/admin/refunds`, broken function level authorisation.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    http
        .authorizeHttpRequests(auth -> auth
            .requestMatchers(HttpMethod.GET, "/products/**").permitAll()
            .requestMatchers("/admin/**").hasRole("ADMIN")
            .anyRequest().authenticated())          // the safety net
        .oauth2ResourceServer(oauth -> oauth.jwt(Customizer.withDefaults()));
    return http.build();
}`,
      },
    },
    {
      id: 'jwt-roles',
      heading: 'JWTs and roles',
      explanation:
        'By default, Spring reads the token’s `scope` claim and turns it into `SCOPE_...` authorities, so `hasRole("ADMIN")` **never matches**.\n\nAdd a `JwtAuthenticationConverter` that reads your login provider’s roles claim, or check a scope with `hasAuthority("SCOPE_admin")`.',
    },
    {
      id: 'method-security',
      heading: 'Repeat it on the method',
      explanation:
        'Repeat important rules on the service method. A new controller or a message listener could call it without passing through the URL rule.\n\n`@PreAuthorize` does nothing until you add `@EnableMethodSecurity`. It also doesn’t run when a class calls its own method, because the call skips the Spring proxy: the same trap as `@Transactional`.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@PreAuthorize("hasRole('ADMIN')")
public Refund refund(long orderId, Money amount) { ... }`,
      },
    },
  ],
  questions: [
    {
      id: 'sec-function-level-access-q1',
      prompt: 'Your `@PreAuthorize` rule isn’t running. Why?',
      options: [
        'The method is too long',
        'Method security isn’t enabled, or the method was called from inside the same class',
        'The JWT is too short',
        'It only runs in tests',
      ],
      answer: 'Method security isn’t enabled, or the method was called from inside the same class',
      explanation: 'It needs @EnableMethodSecurity, and a self-call skips the Spring proxy.',
      stepId: 'method-security',
    },
    {
      id: 'sec-function-level-access-q2',
      prompt: 'What does `.anyRequest().authenticated()` at the end of the rules give you?',
      options: [
        'Faster requests',
        'A safety net: any endpoint not listed needs login',
        'Admin access for everyone',
        'CSRF protection',
      ],
      answer: 'A safety net: any endpoint not listed needs login',
      explanation: 'Deny by default: a forgotten endpoint isn’t left open.',
      stepId: 'deny-then-open',
    },
    {
      id: 'sec-function-level-access-q3',
      prompt: 'With a JWT resource server, why might `hasRole("ADMIN")` never match?',
      options: [
        'Roles aren’t allowed in JWTs',
        'The token is expired',
        'Spring turns the scope claim into SCOPE_ authorities by default, not roles',
        'hasRole only works with sessions',
      ],
      answer: 'Spring turns the scope claim into SCOPE_ authorities by default, not roles',
      explanation: 'Add a JwtAuthenticationConverter for your roles claim, or check hasAuthority("SCOPE_admin").',
      stepId: 'jwt-roles',
    },
    {
      id: 'sec-function-level-access-q4',
      prompt: 'The URL rule protects `/admin/refunds`. Why repeat the check on the `refund` service method?',
      options: [
        'It’s required by Spring',
        'A new controller or message listener could call the method without passing the URL rule',
        'For logging',
        'To make it faster',
      ],
      answer: 'A new controller or message listener could call the method without passing the URL rule',
      explanation: 'Put important rules where the action happens.',
      stepId: 'method-security',
    },
    {
      id: 'sec-function-level-access-q5',
      prompt: 'A normal user calls `/admin/refunds` and it works. Which OWASP API risk is this?',
      options: [
        'Broken function level authorisation',
        'Broken object level authorisation',
        'Unrestricted resource consumption',
        'Server-side request forgery',
      ],
      answer: 'Broken function level authorisation',
      explanation: 'API5: a role reaching a function it shouldn’t.',
      stepId: 'deny-then-open',
    },
  ],
}
