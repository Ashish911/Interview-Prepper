# Security masterclass

Dec 29, 2026 · @Ashish Dongol

Almost every security bug comes from trusting something you shouldn’t have: an input, a caller, a dependency or a default setting. This masterclass teaches you to spot that misplaced trust, fix it in code, and explain the fix in an interview.

**One example runs through every part.** It is an online shop with a React front end, a Spring Boot orders API (with some Node.js services), PostgreSQL, S3 for uploads, and GitHub Actions deploying to AWS. Each part covers how that system gets attacked, the unsafe code next to the safe code, and the traps people fall into.

**How to work through it**

1. Read Parts 1 and 2 first. They give you the way of thinking and the map.
2. Do Parts 3 to 8 in order. This is the code you write every day, and most interview questions come from here.
3. Read Parts 9 to 14 for everything around the code: dependencies, cloud, AI, privacy, incidents and delivery.
4. After each part, answer the questions on its “Connects to” line without looking.
5. Use the engineer’s checklist on your own projects. That gives you real examples to talk about.

**Only have two hours?** Read Parts 3, 4, 5 and 6, then the cheat sheet.

**Only test systems you own or have written permission to test.** Trying these attacks on someone else’s site can be a crime, even if you mean well. The hands-on practice plan lists legal places to practise.

## Part 1: The security mindset

Security means protecting three things: **confidentiality** (only the right people can read the data), **integrity** (only the right people can change it) and **availability** (it works when people need it). These are called the CIA triad. Every attack in this masterclass breaks at least one of them.

### Trust boundaries

A trust boundary is any place where data or a request passes from something you don’t control to something you do. That is where checks belong.

**Java mental model:** a trust boundary is like a public method on a library. You can’t assume anything about the caller, so you validate the arguments. Private methods can assume more, because you control every caller.

**The browser is always on the untrusted side.** React code runs on the user’s machine, so a user can edit it, skip it, or call your API directly with `curl`. Checks in React help honest users. Only checks on the server give you security.

![Diagram: Requests, partner messages and packages all cross your trust boundary (The shop and its trust boundary, with the part that covers each piece)](images/chart-ee2550792c1c5107.png)

+ Outside your control · Inside your control
+ Trust boundary: check everything here
+ Browser · React code users can edit · Part 4 (Outside your control)
+ Partner services · Payment webhooks, APIs · Parts 7 and 8 (Outside your control)
+ Open source packages · npm and Maven code · Part 9 (Outside your control)
+ Orders API (Inside your control) (highlighted)
  + Safe input: Part 3
  + Login: Part 5
  + Permissions: Part 6
  + Limits and abuse: Part 8
  + Logs: Part 13
+ CI/CD pipeline · Builds and deploys · Part 9 (Inside your control)
+ PostgreSQL · Limited database user · Parts 3 and 6 (Inside your control)
+ S3 uploads · Private bucket · Parts 8 and 10 (Inside your control)
+ Secrets manager · No keys in the code · Part 7 (Inside your control)
+ Browser → Orders API
+ Partner services → Orders API
+ Open source packages → CI/CD pipeline
+ CI/CD pipeline → Orders API
+ Orders API → PostgreSQL
+ Orders API → S3 uploads
+ Orders API → Secrets manager

Three arrows come in from outside: user requests, partner messages and other people’s code. Each one needs its own check.

### Five principles to keep reusing

| Principle | What it means | In the shop |
| --- | --- | --- |
| Least privilege | Give each person and process only the access it needs | The orders API’s database user can’t drop tables |
| Defence in depth | Assume any single control will fail | Parameterised queries, plus a limited database user, plus alerts |
| Deny by default | Access is refused unless a rule allows it | A new endpoint needs login until someone opens it |
| Fail closed | An error means “no”, never “yes” | If the permission service times out, reject the request |
| Keep it small | Code, ports and data you don’t have can’t be attacked | Remove unused endpoints; don’t store dates of birth you never use |

### Threat modelling in 30 minutes

Threat modelling means asking “how could this go wrong?” while the design is still cheap to change. Draw the system, mark the trust boundaries, then walk through STRIDE at each one.

| STRIDE letter | The question | Example in the shop | Main defence |
| --- | --- | --- | --- |
| Spoofing | Can someone pretend to be another user or service? | A fake “payment succeeded” webhook | Authentication, signatures |
| Tampering | Can someone change data they shouldn’t? | Editing the price in the request body | Server-side checks, integrity checks |
| Repudiation | Can someone deny what they did? | An admin says they never issued a refund | Audit logs |
| Information disclosure | Can someone read data they shouldn’t? | Opening another customer’s order | Authorisation, encryption |
| Denial of service | Can someone make it unavailable? | A search query that scans the whole table | Limits, timeouts |
| Elevation of privilege | Can someone gain more access? | Sending `"role": "ADMIN"` at sign-up | Explicit input DTOs, role checks |

Then rank each threat by **likelihood × impact**. For each one, choose to fix it, reduce it, hand it to someone else (for example, let a payment provider hold card data), or accept it and write down who agreed.

### Traps

- **“It’s an internal API, so it’s fine.”** Attackers who get in anywhere move sideways through internal services. Internal calls still need authentication. This idea is called zero trust.
- **“Nobody would guess that URL.”** Hiding something isn’t protecting it. URLs leak through logs, browser history and JavaScript bundles.
- **Adding security at the end.** A missing permission model can’t be patched in during the last sprint.

**Connects to:** Q1 to Q4.

## Part 2: The risk map

Two lists from OWASP, a non-profit that studies software security, cover most of what goes wrong. Interviewers often ask about the first one by name, so learn the 2025 version and not the older 2021 one.

### OWASP Top 10, 2025 edition

| Rank | Category ([source](https://top10.owasp.org/2025/0x00_2025-Introduction/)) | In plain words | Covered in |
| --- | --- | --- | --- |
| A01 | Broken Access Control | Users reach data or actions that aren’t theirs; now includes SSRF | Parts 6 and 8 |
| A02 | Security Misconfiguration | Unsafe defaults, open buckets, debug pages left on | Parts 4 and 10 |
| A03 | Software Supply Chain Failures | A dependency, build tool or pipeline is compromised | Part 9 |
| A04 | Cryptographic Failures | Weak or missing encryption, exposed secrets | Part 7 |
| A05 | Injection | Input gets run as code; includes XSS | Parts 3 and 4 |
| A06 | Insecure Design | The plan itself was unsafe | Part 1 |
| A07 | Authentication Failures | Weak login, sessions or tokens | Part 5 |
| A08 | Software or Data Integrity Failures | Trusting data or updates without checking them | Parts 8 and 9 |
| A09 | Security Logging and Alerting Failures | Nobody notices the attack | Part 13 |
| A10 | Mishandling of Exceptional Conditions | Errors that leak details or fail open | Parts 1 and 8 |

**What changed since 2021:** Misconfiguration rose from fifth to second. Supply chain grew out of the old “vulnerable components” entry. A10 is new, and server-side request forgery moved into A01.

### OWASP API Security Top 10, 2023 edition

The orders API needs this second list, because API bugs are mostly about permissions and limits.

| Rank | Risk | Plain example | Covered in |
| --- | --- | --- | --- |
| API1 | Broken object level authorisation | `GET /orders/1002` returns someone else’s order | Part 6 |
| API2 | Broken authentication | Login has no limit on attempts | Part 5 |
| API3 | Broken object property level authorisation | The response includes `passwordHash`, or the request can set `role` | Part 6 |
| API4 | Unrestricted resource consumption | `?limit=1000000` | Part 8 |
| API5 | Broken function level authorisation | A normal user can call `/admin/refunds` | Part 6 |
| API6 | Unrestricted access to sensitive business flows | Bots buy all the stock | Part 8 |
| API7 | Server-side request forgery | “Import from URL” fetches an internal address | Part 8 |
| API8 | Security misconfiguration | CORS that trusts every site | Part 4 |
| API9 | Improper inventory management | Old `/v1` is still live and unpatched | Parts 10 and 15 |
| API10 | Unsafe consumption of APIs | Trusting a partner’s response without checking it | Part 8 |

### Words you’ll meet

- **CWE:** a type of weakness, such as CWE-89 for SQL injection.
- **CVE:** one specific bug in one specific product, such as CVE-2021-44228 for Log4Shell.
- **CVSS:** a severity score from 0 to 10. It measures how bad a bug could be, not how likely it is to hit you.
- **EPSS and CISA KEV:** EPSS estimates how likely a bug is to be exploited soon. KEV lists bugs already being exploited. Fix KEV items first.

**Trap:** treating the Top 10 as a checklist that proves you are secure. It is an awareness list. For a proper list of requirements to test against, use the OWASP Application Security Verification Standard (ASVS).

**Connects to:** Q5 and Q6.

## Part 3: Injection

Injection happens when input that should be plain data ends up being run as code. The fix is the same every time: keep the code and the data in separate channels, so the interpreter never has to guess which is which.

### SQL injection

This search endpoint builds its query by joining strings:

```java
// UNSAFE: the input becomes part of the SQL
String sql = "SELECT * FROM orders WHERE customer_id = " + customerId
           + " AND status = '" + status + "'";
return jdbcTemplate.query(sql, orderMapper);
```

If `status` is `x' OR '1'='1`, the quote closes the string early and the rest runs as SQL. The filter is now always true, so the query returns every customer’s orders.

With a parameterised query, the database receives the SQL first and the values separately. The value can never change the shape of the query.

```java
// SAFE: values travel separately from the SQL
return jdbcClient.sql("""
        SELECT id, customer_id, status, total
        FROM orders
        WHERE customer_id = :customerId AND status = :status
        """)
    .param("customerId", customerId)
    .param("status", status)
    .query(OrderRow.class)
    .list();
```

```typescript
// SAFE in Node with the pg library
const { rows } = await pool.query(
  "SELECT id, status, total FROM orders WHERE customer_id = $1 AND status = $2",
  [customerId, status],
);
```

**JPA doesn’t protect you automatically.** Derived queries and `:named` parameters are safe. A `@Query` or `createNativeQuery` call built with `+` is exactly as unsafe as raw JDBC.

### When you can’t use a parameter

Column names, table names and `ASC`/`DESC` can’t be parameters. Map the user’s choice to a value you wrote yourself:

```java
private static final Map<String, String> SORTS = Map.of(
    "newest", "created_at DESC",
    "oldest", "created_at ASC",
    "total",  "total DESC");

String orderBy = SORTS.getOrDefault(sort, "created_at DESC"); // user text never reaches the SQL
```

This is an **allowlist**: you name what is allowed and refuse everything else. Blocking known bad characters (a denylist) fails, because someone always finds one you missed.

### Command injection

```typescript
// UNSAFE: exec starts a shell, and the shell interprets ; | && and $( )
exec(`convert ${fileName} out.png`);

// SAFE: no shell, and each argument stays one argument
execFile("convert", [safePath, "out.png"]);
```

In Java, pass a list to `ProcessBuilder` and avoid `sh -c`. Also check that the value can’t start with `-`, or the program may read it as an option. Best of all, use a library so no command runs.

### Other kinds

| Kind | How it happens | Prevention |
| --- | --- | --- |
| NoSQL | A JSON body sends `{"password": {"$ne": null}}` where you expected a string | Check types with a schema before querying |
| Template | User text is placed in the template itself, not passed in as a value | Never build templates from input; pass values as variables |
| Expression language | User input is evaluated as a Spring Expression (SpEL) | Never evaluate input |
| Log | Input with a line break writes a fake log line | Structured JSON logs, which escape line breaks |
| CSV | A cell starting with `=` runs as a formula in Excel | Prefix risky cells with a single quote on export |
| HTML and JavaScript | Input runs in another user’s browser | Covered in Part 4 as XSS |
| Prompts | Text is read as an instruction by an AI model | Covered in Part 11 |

### Validate at the edge as well

Validation doesn’t replace parameterised queries, because a valid name like `O'Brien` still contains a quote. It does shrink what an attacker can send.

```java
public record CreateOrder(
    @NotNull UUID productId,
    @Min(1) @Max(100) int quantity,
    @Size(max = 500) String note) {}

@PostMapping("/orders")
OrderView create(@Valid @RequestBody CreateOrder body) { ... }
```

TypeScript types disappear at runtime, so `body as CreateOrder` checks nothing. Use a runtime schema library such as Zod at the edge of a Node service.

### Limit the damage

The orders API’s database user should have only `SELECT`, `INSERT` and `UPDATE` on the tables it needs. Run migrations with a separate user. Then a missed injection bug can’t drop tables or read the payroll schema.

### Traps

- **“We escape the quotes.”** Escaping by hand misses number fields, character sets and edge cases. Use parameters.
- **“It came from our own database, so it’s safe.”** Stored data was input once. Using it unsafely later is called second-order injection.
- **“The web application firewall catches it.”** A firewall is a useful extra layer, but it can be bypassed. The bug is still in the code.

**Connects to:** Q7 to Q11.

## Part 4: Browser security

The browser runs code from many sites while the user is logged in to yours. This part covers how other people’s code or requests can borrow your user’s login, and how to stop it.

### The same-origin policy

An **origin** is scheme + host + port, such as `https://shop.example:443`. By default, JavaScript on one origin can’t read responses from another. Everything below is either a way around that rule or a way to relax it safely.

### Cross-site scripting (XSS)

XSS means an attacker’s JavaScript runs on your page. It can do anything the user can do: read the page, send requests and change what they see.

| Type | Where the script comes from | Example |
| --- | --- | --- |
| Stored | Saved in your database, shown to others | A product review containing a script |
| Reflected | In the request, echoed straight back | A search page that prints the search term |
| DOM-based | Your own front-end code handles input unsafely | `element.innerHTML = location.hash` |

**React escapes text for you**, so `{review.text}` is safe. These are the gaps:

```tsx
// UNSAFE: skips React's escaping
<div dangerouslySetInnerHTML={{ __html: review.html }} />

// SAFE when you truly need HTML: clean it first
<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(review.html) }} />

// RISKY: older React versions let this link carry script instead of a web address
<a href={profile.website}>Website</a>

// SAFE: allow only web addresses
const isWebUrl = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};
```

The rule is **encode on output, for the place it will appear**. HTML text, an attribute, a URL and a script block each need different handling. Your framework does this well, so stay inside it.

### Content Security Policy (CSP)

CSP is a response header that tells the browser which scripts may run. If an XSS bug slips through, CSP can stop the injected script. It is your second layer, not your first.

```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-R4nd0m';
  object-src 'none'; base-uri 'none'; frame-ancestors 'none'
```

The nonce is a fresh random value for each response, and only script tags carrying it will run. Avoid `'unsafe-inline'` for scripts, because it switches off most of the protection. Start with `Content-Security-Policy-Report-Only` to see what would break. [Spring Security doesn’t add a CSP by default](https://docs.spring.io/spring-security/reference/7.0/servlet/exploits/headers.html), so you must set one.

### Cross-site request forgery (CSRF)

The browser attaches cookies to requests automatically. So a malicious page can make a logged-in user’s browser send `POST /account/email` to your shop, and the session cookie goes with it. The attacker never sees the response, but the change still happens.

**Ask one question: does the browser attach the login automatically?**

- Session cookie: yes, so you need CSRF protection.
- Token your JavaScript adds in an `Authorization` header: no, so classic CSRF doesn’t apply.

The [OWASP guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) in short:

1. Use your framework’s protection first.
2. Never change data on a `GET`.
3. Set `SameSite` on cookies as an extra layer. It isn’t enough alone.
4. If you only support modern browsers, checking the `Sec-Fetch-Site` header is now an accepted defence, with an Origin check as the fallback.

Spring Security 7 has [a setting made for React-style front ends](https://docs.spring.io/spring-security/reference/7.0/servlet/exploits/csrf.html):

```java
http.csrf(csrf -> csrf.spa());
```

**Trap:** copying `csrf.disable()` from a tutorial while using cookie sessions. It is only reasonable for an API that never logs in through cookies.

### CORS

CORS **relaxes** the same-origin policy. It is not a wall around your API. It tells browsers which other origins may read your responses, and `curl` ignores it completely.

```java
var config = new CorsConfiguration();
config.setAllowedOrigins(List.of("https://shop.example")); // exact origins only
config.setAllowedMethods(List.of("GET", "POST", "PATCH", "DELETE"));
config.setAllowCredentials(true);
```

The dangerous mistake is copying whatever `Origin` header arrives into the response while also allowing credentials. That lets any site read your users’ private data.

### Clickjacking

An attacker loads your page in an invisible frame and tricks the user into clicking it. Stop it with `frame-ancestors 'none'` in your CSP. Keep `X-Frame-Options: DENY` for old browsers.

### Safe cookies and headers

```http
Set-Cookie: __Host-session=...; Secure; HttpOnly; SameSite=Lax; Path=/
```

| Setting | What it does |
| --- | --- |
| `HttpOnly` | JavaScript can’t read the cookie, so XSS can’t steal it |
| `Secure` | Sent over HTTPS only |
| `SameSite=Lax` | Not sent on most cross-site requests |
| `__Host-` prefix | The cookie is locked to this exact host, so a sibling subdomain can’t overwrite it |
| `Strict-Transport-Security` | The browser refuses to use plain HTTP for your site |
| `X-Content-Type-Options: nosniff` | The browser won’t guess file types |
| `Referrer-Policy: strict-origin-when-cross-origin` | Full URLs don’t leak to other sites |
| `Permissions-Policy` | Switches off features you don’t use, such as the camera |

### More front-end risks

- **Third-party scripts** run with full access to your page. Load few of them, and add a Subresource Integrity hash when the file is fixed.
- **Secrets in the bundle.** Anything in React code or a `VITE_` variable is public.
- **Open redirects.** `?next=https://evil.example` sends users from your trusted link to a fake login page. Allow only relative paths or known hosts.
- **`postMessage`.** Always check `event.origin` before using the message.

**Connects to:** Q12 to Q18.

## Part 5: Authentication

Authentication answers “who are you?”. Authorisation, in Part 6, answers “what may you do?”. A `401` response means we don’t know who you are. A `403` means we know, and the answer is no.

**The best advice is not to build login yourself.** Use a provider such as Cognito, Auth0, Entra ID or Keycloak. You still need to know what follows, because most mistakes happen in how apps connect to one.

### Storing passwords

Never store a password, not even encrypted. Store a slow, salted hash, so that a stolen database is expensive to crack. Fast hashes such as SHA-256 are the wrong tool, because a graphics card can try billions a second.

[OWASP recommends Argon2id](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) with at least 19 MiB of memory, 2 iterations and 1 thread. It treats bcrypt as the choice for older systems, with a work factor of 10 or more.

```java
// salt bytes, hash bytes, parallelism, memory in KiB, iterations
PasswordEncoder encoder = new Argon2PasswordEncoder(16, 32, 1, 19456, 2);

String stored = encoder.encode(rawPassword);        // a new random salt every time
boolean ok = encoder.matches(rawPassword, stored);
```

The built-in `defaultsForSpringSecurity_v5_8()` uses [16 MiB](https://docs.spring.io/spring-security/reference/7.0/api/java/org/springframework/security/crypto/argon2/Argon2PasswordEncoder.html), slightly under that minimum, so set the numbers yourself. This encoder also needs the Bouncy Castle library.

### Password rules have changed

Many sites still follow old advice. The current [NIST guidance](https://pages.nist.gov/800-63-4/sp800-63b.html) says:

| Old habit | Current guidance |
| --- | --- |
| At least 8 characters | At least 15 if the password is the only factor; 8 if there is a second factor |
| Must contain a symbol, number and capital | No composition rules |
| Change it every 90 days | Change it only when there is evidence it leaked |
| Block pasting | Allow password managers and paste |
| Security questions | Don’t use them |
| Accept anything long enough | Check it against lists of leaked and common passwords |

### Attacks on login

| Attack | What happens | Prevention |
| --- | --- | --- |
| Credential stuffing | Passwords leaked from other sites are tried on yours | Second factor or passkeys, leaked-password check, rate limits |
| Password spraying | One common password is tried on many accounts | Alert on failures across accounts, not only per account |
| User enumeration | “No such email” reveals who has an account | The same message and the same timing either way |
| MFA fatigue | Repeated push prompts until the user taps yes | Number matching, limits, passkeys |
| SIM swap | The attacker takes over the phone number | Avoid SMS for anything valuable |
| Session fixation | The attacker plants a known session ID before login | Issue a new session ID at login (Spring Security does this) |

### Second factors, strongest first

1. **Passkeys and security keys.** The browser ties the key to your real domain, so a fake site gets nothing. This is what “phishing-resistant” means.
2. **Authenticator app codes.** Good, but a user can still be tricked into typing one on a fake site.
3. **SMS codes.** Better than nothing, but weak against SIM swaps.

### Sessions or JWTs?

|  | Server-side session | JWT access token |
| --- | --- | --- |
| What the client holds | A random ID | Signed claims that anyone can read |
| Logging out | Delete the session, effective at once | Still valid until it expires |
| Cost per request | A lookup, usually in Redis | A signature check only |
| Best for | Web apps with a browser | Service-to-service calls and APIs across teams |

**A simple default:** use a session in an `HttpOnly` cookie between the browser and your server, and short-lived JWTs between services. When a server sits between the browser and the APIs like this and holds the tokens, it is called a backend for frontend (BFF).

### JWT mistakes

- **Skipping checks.** Verify the signature with a fixed algorithm, then the issuer, audience and expiry. Never let the token’s own header choose the algorithm.
- **Decoding instead of verifying.** `jwt.decode()` only reads the token. `jwt.verify()` checks it.
- **Putting secrets inside.** The payload is encoded, not encrypted.
- **Long lifetimes.** Keep access tokens to about 5 to 15 minutes. Use refresh tokens that change on every use, so a reused one signals theft.
- **Storing them in `localStorage`.** Any XSS bug can then read them.

In Spring Boot, [two settings cover the issuer and the audience](https://docs.spring.io/spring-security/reference/7.0/servlet/oauth2/resource-server/jwt.html):

```yaml
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://login.shop.example
          audiences: orders-api
```

Without the audience check, a token issued for a different service at your company would also work here.

### Logging in through a provider

OAuth 2.0 lets an app act on a user’s behalf. OpenID Connect (OIDC) adds identity on top, which gives you “Log in with Google”. Use the **authorization code flow with PKCE** for web, mobile and single-page apps.

![Diagram: The browser never holds the tokens, only a session cookie (Logging in with the authorization code flow and PKCE)](images/chart-c28d5360330db3d5.png)

+ Browser
+ Shop server
+ Login provider
+ Browser → Shop server: 1. Click Log in
+ Shop server → Browser: 2. Redirect: hash of a secret, state
+ Browser → Login provider: 3. User signs in at the provider
+ Login provider → Browser: 4. Redirect back: one-time code, state
+ Browser → Shop server: 5. Code arrives; shop checks state
+ Shop server → Login provider: 6. Code and the original secret
+ Login provider → Shop server: 7. ID token and access token
+ Shop server → Browser: 8. HttpOnly session cookie (highlighted)

PKCE is the pair in steps 2 and 6. The provider compares the secret with the hash it saw at the start.

- **PKCE** proves that the app finishing the login is the one that started it. A stolen code is useless without the verifier.
- **`state`** ties the reply to this browser, which stops login CSRF.
- **Redirect addresses** must match exactly. A wildcard can send the code to an attacker.
- **ID token or access token?** The ID token tells the app who logged in. The access token is what you send to an API. Don’t swap them.
- Avoid the older implicit and password grants.

### Password reset is a login too

Create a random token of at least 128 bits, store only its hash, let it work once, and expire it within an hour. Show the same message whether or not the email exists. After a reset, end every other session.

**Go deeper:** [System Design Masterclass 13, Authentication](https://claude.ai/artifact/8Xeb6jNm1vk2GDdryf6Mdp).

**Connects to:** Q19 to Q25.

## Part 6: Access control

Broken access control is first on both OWASP lists. It is also the bug scanners find least, because only you know who should be allowed to see what. If you learn one part of this masterclass well, make it this one.

### Reading someone else’s data (IDOR)

This endpoint checks that you are logged in. It never checks that the order is yours:

```java
// UNSAFE: change the number in the URL and read anyone's order
@GetMapping("/orders/{id}")
OrderView get(@PathVariable long id) {
    return OrderView.from(orders.findById(id).orElseThrow(NotFound::new));
}
```

This is an insecure direct object reference (IDOR). The API list calls it broken object level authorisation. The fix is to make ownership part of the query:

```java
// SAFE: an order that isn't yours is never loaded
@GetMapping("/orders/{id}")
OrderView get(@PathVariable long id, @AuthenticationPrincipal Jwt user) {
    return orders.findByIdAndCustomerId(id, user.getSubject())
        .map(OrderView::from)
        .orElseThrow(NotFound::new);
}
```

Returning `404` instead of `403` also avoids confirming that the order exists.

**Random IDs aren’t the fix.** UUIDs make guessing harder, but they leak through links, logs and emails. The ownership check is the fix.

### Reaching functions you shouldn’t

Deny everything, then open what you mean to open:

```java
@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    http
        .authorizeHttpRequests(auth -> auth
            .requestMatchers(HttpMethod.GET, "/products/**").permitAll()
            .requestMatchers("/admin/**").hasRole("ADMIN")
            .anyRequest().authenticated())          // the safety net
        .oauth2ResourceServer(oauth -> oauth.jwt(Customizer.withDefaults()));
    return http.build();
}
```

**Watch out with JWTs and roles.** By default, Spring reads the token’s `scope` claim and turns it into `SCOPE_...` authorities, so `hasRole("ADMIN")` never matches. Add a `JwtAuthenticationConverter` that reads your login provider’s roles claim, or check a scope with `hasAuthority("SCOPE_admin")`.

Then repeat important rules on the service method. A new controller or a message listener could call it without passing through the URL rule.

```java
@PreAuthorize("hasRole('ADMIN')")
public Refund refund(long orderId, Money amount) { ... }
```

`@PreAuthorize` does nothing until you add `@EnableMethodSecurity`. It also doesn’t run when a class calls its own method, because the call skips the Spring proxy. That is the same trap as `@Transactional`.

### Changing fields you shouldn’t (mass assignment)

```typescript
// UNSAFE: a user can send { "role": "ADMIN" } or { "creditBalance": 9999 }
await db.user.update({ where: { id }, data: req.body });

// SAFE: name the fields a user may change
const { displayName, phone } = UpdateProfile.parse(req.body);
await db.user.update({ where: { id: req.user.id }, data: { displayName, phone } });
```

In Spring, never use a JPA entity as a `@RequestBody`. Use a record with only the allowed fields. Do the same for responses, so that `passwordHash` or an internal note can’t slip out.

### Trusting values the client sends

The shop must look up the price itself. If the request includes `"total": 1.00` and the server believes it, someone buys a laptop for a dollar. The same goes for discounts, user IDs, roles and “payment completed” flags.

### Keeping customers of a shared system apart

In a multi-tenant system, a missing `WHERE tenant_id = ?` shows one company another company’s data. Take the tenant from the verified token, never from a header or the URL alone. Then let the database enforce it too:

```sql
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders FORCE ROW LEVEL SECURITY;  -- applies to the table owner as well

CREATE POLICY tenant_only ON orders
  USING (tenant_id = current_setting('app.tenant_id')::uuid);

-- at the start of each transaction; true means "this transaction only"
SELECT set_config('app.tenant_id', $1, true);
```

The “this transaction only” part matters. With a connection pool, a setting that outlives the transaction would leak into the next user’s request.

### Four questions for every endpoint

1. Must the caller be logged in?
2. Is this role allowed to use this function?
3. Is this caller allowed to touch this record?
4. Which fields may they read and change?

### Test it, because scanners won’t

```java
@Test
void cannotReadAnotherCustomersOrder() throws Exception {
    mvc.perform(get("/orders/{id}", bobsOrderId)
            .with(jwt().jwt(token -> token.subject("alice"))))
        .andExpect(status().isNotFound());
}
```

Write one of these for each kind of record. Your Playwright skills fit here too: log in as Alice, open Bob’s URL, and expect a “not found” page.

### Traps

- **Hiding the button.** The API still answers if someone calls it directly.
- **Checking only at the gateway.** The gateway can check the token, but it doesn’t know who owns order 1002.
- **Checking the main path only.** Exports, file downloads, search results, WebSocket messages and GraphQL fields need the same check.
- **Roles cached in a token.** Removing someone’s admin role takes effect only when the token expires.

**Go deeper:** [System Design Masterclass 14, Authorization](https://claude.ai/artifact/AaTqGP1xg9xBAecEKR1CzX) covers role, attribute and relationship models.

**Connects to:** Q26 to Q30.

## Part 7: Cryptography and secrets

You will almost never design encryption. You will choose the right tool, call it correctly and look after the keys. The keys are where real systems fail.

### Four things people mix up

| Tool | What it does | Can it be reversed? | Use it for |
| --- | --- | --- | --- |
| Encoding (Base64) | Changes the format | Yes, by anyone | Moving binary data as text; it gives no security |
| Hashing (SHA-256) | Makes a fingerprint | No | Checking a file hasn’t changed |
| Encryption (AES-GCM) | Hides data | Yes, with the key | Data you need to read again |
| Signing (HMAC, Ed25519) | Proves who made it and that it’s unchanged | Not applicable | Webhooks, tokens, releases |

Passwords need a special slow hash, covered in Part 5.

### Data in transit

- Use HTTPS everywhere, including calls between your own services. Allow TLS 1.2 and 1.3 only.
- Redirect HTTP to HTTPS and send the `Strict-Transport-Security` header.
- **Never switch off certificate checks** to fix an error. `rejectUnauthorized: false` in Node, or a trust-all manager in Java, lets anyone in the middle read the traffic.
- Automate renewal. The maximum lifetime of public certificates is shrinking in steps, down to 47 days in 2029, so renewing by hand will stop working.

### Data at rest

Turning on disk encryption for RDS or S3 protects you if someone steals the disk. It does **not** help against SQL injection or a leaked database password, because the database decrypts the data for anyone who logs in.

For very sensitive fields, such as a tax file number, encrypt the field in the application too. Use **envelope encryption**: a data key encrypts the data, and a master key inside a service such as AWS KMS encrypts the data key.

```java
static byte[] encrypt(SecretKey key, byte[] plaintext, byte[] context)
        throws GeneralSecurityException {
    byte[] iv = new byte[12];
    new SecureRandom().nextBytes(iv);                       // must be new every time
    Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(128, iv));
    cipher.updateAAD(context);                              // for example, the customer ID
    byte[] sealed = cipher.doFinal(plaintext);
    return ByteBuffer.allocate(iv.length + sealed.length).put(iv).put(sealed).array();
}
```

GCM mode also detects tampering. Passing the customer ID as context means one customer’s encrypted value can’t be pasted into another customer’s row.

### Checking a webhook signature

Anyone on the internet can call your webhook address. The signature proves the call came from the payment provider.

```typescript
import { createHmac, timingSafeEqual } from "node:crypto";

export function isGenuine(rawBody: Buffer, timestamp: string, signature: string, secret: string) {
  const ageSeconds = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!(ageSeconds < 300)) return false; // too old (or not a number): maybe a replay

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
```

Three details matter. Use the raw body, because parsing and rebuilding JSON changes the bytes. Check the time, so an old message can’t be replayed. Compare in constant time, so the response time gives nothing away. Follow your provider’s exact format, or use its library.

### Looking after secrets

| Place | Verdict |
| --- | --- |
| Source code, or a `.env` file in Git | Never. Git keeps it forever, even after you delete the file |
| React code or a mobile app | Never. Users can read it |
| A Docker image layer or build argument | Never. Anyone with the image can extract it |
| Environment variables set at deploy time | Acceptable, but they can leak through crash reports and debug pages |
| AWS Secrets Manager, SSM Parameter Store or Vault | Good. Access is controlled, logged and can be rotated |
| No stored secret at all | Best. Use an IAM role, or let GitHub Actions log in to AWS with OIDC |

**If a secret reaches Git, rotate it first.** Cleaning the history comes second, because bots scan public repositories and may find a key within minutes. Part 13 has the full runbook.

Prevent repeats with secret scanning before each commit (Gitleaks, for example) and GitHub push protection.

### Quantum computers

A large enough quantum computer could break RSA and elliptic-curve cryptography. Attackers can record encrypted traffic today and decrypt it later. As an engineer, keep TLS libraries current, since modern ones already support hybrid key exchange, and keep algorithm names in configuration so you can change them.

### Traps

- `Math.random()` or `java.util.Random` for tokens. Use `SecureRandom` or `crypto.randomBytes`.
- AES in ECB mode, which leaves visible patterns. In Java, plain `"AES"` gives you ECB.
- Reusing an IV with GCM. That breaks the encryption completely.
- Comparing signatures with `equals`. Use `MessageDigest.isEqual`.
- One key for everything. Separate keys by purpose and environment.

**Go deeper:** [System Design Masterclass 15, Encryption and secrets](https://claude.ai/artifact/8GjDMheyrW3D1wUXd9VR3F).

**Connects to:** Q31 to Q35.

## Part 8: Server-side and API attacks

These attacks make your server do something you never planned: fetch the wrong address, open the wrong file, or do the same thing twice. Most of them come from features that look harmless.

### Server-side request forgery (SSRF)

The shop lets sellers import a product photo from a URL. An attacker gives it an internal address instead. The request now comes from your server, which is trusted inside your network.

![Diagram: SSRF borrows your server and its place inside the network (How SSRF works, and the three places to stop it)](images/chart-22a782921c16fee7.png)

+ Attacker · Can only reach the public website
+ Shop server (highlighted) · Fetches the address for them · 1. Allow only known hosts
+ Partner photo host · The only place it should go
+ Cloud metadata · Gives out cloud credentials · 2. Require IMDSv2
+ Internal services · Admin pages, databases · 3. Block outgoing traffic
+ Attacker → Shop server: sends a URL
+ Shop server → Partner photo host (What you intended)
+ Shop server → Cloud metadata (What the attacker wants)
+ Shop server → Internal services (What the attacker wants)

The numbered lines are the three defences. The first one in code:

```typescript
const ALLOWED_HOSTS = new Set(["images.partner.example"]);

export async function importImage(input: string) {
  const url = new URL(input);
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) {
    throw new Error("That image host isn't supported");
  }
  return fetch(url, { redirect: "error", signal: AbortSignal.timeout(5000) });
}
```

- **Best:** allow only known hosts, as above, and refuse redirects.
- **If users may enter any address:** resolve the name, reject private and link-local ranges, and connect to the exact address you checked. Otherwise the name can point somewhere new a moment later.
- **Always:** block outgoing traffic you don’t need at the network level, and require IMDSv2 on AWS (Part 10).

Other features with the same risk are webhooks, PDF generators, link previews and image resizers.

### File uploads

1. Limit the size before reading the whole file.
2. Check the real content, not only the extension or the `Content-Type` header. The sender controls both.
3. Generate your own file name. Keep the original only as text.
4. Store files in S3, never in a folder the web server can run code from.
5. Serve them from a separate domain with `Content-Disposition: attachment` where you can. An SVG or HTML file can contain script.
6. Re-encode images, scan documents for malware, and limit how far archives may expand.

A short-lived S3 presigned upload keeps large files away from your API.

### Path traversal

```java
Path base = Path.of("/data/invoices").toRealPath();
Path file = base.resolve(requestedName).normalize();
if (!file.startsWith(base)) {          // blocks ../../etc/passwd
    throw new NotFound();
}
```

Better still, never accept a file name. Accept an ID, and look up the stored path after the ownership check.

### Unsafe deserialisation

Turning incoming bytes into objects is dangerous when the sender can choose which class or behaviour is created. It can lead to **remote code execution**, where the attacker runs their own code on your server.

- **Java:** don’t use `ObjectInputStream` on outside data. In Jackson, don’t turn on default typing. Parse JSON into plain records.
- **React:** the [React2Shell bug](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components) of December 2025 was exactly this, in how React Server Components decoded requests. It needed no login and scored 10 out of 10. The fix was to upgrade.
- **XML:** a document can ask the parser to read local files (XXE). Turn off document type declarations:

```java
var factory = DocumentBuilderFactory.newInstance();
factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
```

- **JavaScript:** merging untrusted JSON into an object can change every object through `__proto__`. This is called prototype pollution. Validate with a schema, and use a `Map` for keys that users choose.

### Race conditions

Two requests arrive together, and both read “voucher unused” before either writes “used”. The customer gets the discount twice.

```java
// SAFE: checking and changing are one step, so only one request wins
int changed = jdbcClient.sql("""
        UPDATE vouchers SET used_by = :user
        WHERE code = :code AND used_by IS NULL
        """)
    .param("user", userId).param("code", code)
    .update();
if (changed == 0) throw new VoucherAlreadyUsed();
```

Unique constraints, row locks and idempotency keys solve the same problem elsewhere. A `synchronized` block doesn’t, because you run more than one server.

### Business logic abuse

Here every request is valid, but the combination isn’t. Ask “what if someone does this backwards, twice, or with a negative number?” Examples are ordering a quantity of -5, refunding more than was paid, skipping the payment step, or stacking ten discount codes. No scanner finds these. Tests and threat modelling do.

### Using up your resources

| Limit | Example |
| --- | --- |
| Request size | Reject JSON bodies over 1 MB |
| Page size | Cap at 100, whatever the client asks for |
| Time | Set timeouts on every database and HTTP call |
| Rate | Limit by user, by API key and by IP address; be stricter on login, reset and search |
| GraphQL | Limit query depth and cost |
| Regular expressions | Nested repeats such as `(a+)+$` can freeze a Node process on a crafted string |
| Money | Set billing alerts and maximum scaling limits |

Large floods need help upstream, such as a CDN or AWS Shield. Your code can’t absorb them alone.

### Errors that leak or fail open

Return a short message and a reference number. Keep the stack trace, SQL and server details in your logs.

```java
@ExceptionHandler(Exception.class)
ProblemDetail unexpected(Exception e) {
    String ref = UUID.randomUUID().toString();
    log.error("Unexpected error ref={}", ref, e);
    return ProblemDetail.forStatusAndDetail(
        HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong. Reference: " + ref);
}
```

Then look for `catch` blocks that carry on. If the fraud check throws an exception and the code continues to “approved”, an attacker only has to make it fail.

### Two more to know

- **Caching private data.** If a CDN caches `/account`, the next visitor may see someone else’s page. Send `Cache-Control: private, no-store` on personal responses.
- **Trusting partner APIs.** Validate their responses, set timeouts and escape their text, as you would for a user.

**Connects to:** Q36 to Q41.

## Part 9: Supply chain and CI/CD

Most of the code you ship was written by strangers, and your pipeline holds the keys to production. Attackers now go after both. This risk is third on the 2025 OWASP list.

![Diagram: Every stage from package to production has its own attack and control (The software supply chain, with one attack and one control at each stage)](images/chart-f40885b1398b82e0.png)

+ Stage
+ Package registry
+ Your laptop
+ Pull request
+ Build and release
+ Production
+ What attackers do
+ Publish a harmful new version 🔴
+ Steal tokens at install time 🔴
+ Run their code with your secrets 🔴
+ Poison a cache, move an action tag 🔴
+ Swap the image behind a tag 🔴
+ What stops it
+ Lockfile, wait a few days 🟢
+ No install scripts, passkeys 🟢
+ No secrets for fork builds 🟢
+ Separate jobs, pin by SHA 🟢
+ Signed images, use digests 🟢
+ Package registry → Your laptop
+ Your laptop → Pull request
+ Pull request → Build and release
+ Build and release → Production
+ Package registry ┄ Publish a harmful new version
+ Publish a harmful new version ┄ Lockfile, wait a few days
+ Your laptop ┄ Steal tokens at install time
+ Steal tokens at install time ┄ No install scripts, passkeys
+ Pull request ┄ Run their code with your secrets
+ Run their code with your secrets ┄ No secrets for fork builds
+ Build and release ┄ Poison a cache, move an action tag
+ Poison a cache, move an action tag ┄ Separate jobs, pin by SHA
+ Production ┄ Swap the image behind a tag
+ Swap the image behind a tag ┄ Signed images, use digests

A weakness at any stage reaches everything below it, so work from the top down.

### What an attack looks like

In May 2026, attackers [compromised TanStack](https://tanstack.com/blog/npm-supply-chain-compromise-postmortem), a popular set of React libraries.

- They opened a pull request that a badly configured workflow built with trusted permissions.
- That build poisoned a cache, which the real release job later used.
- In about six minutes, 84 harmful versions of 42 packages were published. They stole cloud, npm and GitHub credentials from people who installed them.
- An outside researcher noticed 26 minutes after the first one appeared.

No npm tokens were stolen. The release pipeline itself was used against them.

### Safer dependencies

1. **Need it?** Every package is code you now trust. A ten-line helper may be better written yourself.
2. **Commit the lockfile** and install with `npm ci`, so every build gets the same versions.
3. **Wait a few days before taking new releases.** Most harmful versions are found quickly. In `.npmrc`, `min-release-age=3` makes npm wait three days.
4. **Block install scripts.** [npm 12 does this by default](https://github.blog/changelog/2026-07-07-npm-install-time-security-and-gat-bypass2fa-deprecation) since July 2026. Approve the few you need with `npm approve-scripts`.
5. **Scan for known bugs** with Dependabot, `npm audit`, OWASP Dependency-Check or Trivy. Fix the ones being exploited first.
6. **Check the name.** Typosquatting uses near-identical names, and AI assistants sometimes suggest packages that don’t exist, which attackers then register.

Waiting applies to routine updates. When a serious fix comes out, install it straight away.

**In Java:** Maven has no lockfile by default. Pin exact versions, avoid ranges, let the Spring Boot BOM manage most of them, and run `mvn dependency:tree` to see what you really ship.

### Know what you ship

A **software bill of materials (SBOM)** lists every component in a build. When the next Log4Shell arrives, it answers “are we affected?” in minutes instead of days. CycloneDX and Syft can generate one in CI.

### Harden the pipeline

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read                      # read-only unless a job asks for more

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@FULL_COMMIT_SHA    # a tag can be moved, a SHA can't
        with:
          persist-credentials: false
      - run: npm ci --ignore-scripts
      - run: npm test

  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production           # can require a person to approve
    permissions:
      contents: read
      id-token: write                 # only this job may log in to AWS
    steps:
      - uses: aws-actions/configure-aws-credentials@FULL_COMMIT_SHA
        with:
          role-to-assume: arn:aws:iam::111122223333:role/shop-deploy
          aws-region: ap-southeast-2
```

- **Use OIDC, not stored AWS keys.** In the AWS trust policy, name the exact repository and branch or environment. A loose `repo:my-org/*` lets any repository in.
- **Avoid `pull_request_target`** with code from forks. It runs strangers’ code with your secrets.
- **Don’t paste event text into scripts.** A pull request title inside `run:` is command injection. Pass it through `env:` first.
- **Protect `main`.** Require a review and passing checks, with no force pushes.
- **Require two-factor login** for everyone on GitHub, npm and AWS.

### Check that what you deploy is what you built

Sign container images (with Cosign, for example) and deploy by digest (`image@sha256:...`), not by a tag that can be moved. Provenance records say which workflow built a file. They help, but they aren’t proof of safety: the TanStack versions came from the project’s own trusted publishing setup.

**Go deeper:** the CI/CD lesson in your System Design set, and the [Node.js masterclass](https://claude.ai/artifact/C56QiLi2L99TD4zRaaf12w).

**Connects to:** Q42 to Q45.

## Part 10: Cloud and containers

Most cloud breaches come from settings, not clever hacking: a public bucket, a key with too much power, or a port left open. The cloud provider secures the buildings and hardware. You secure what you configure and the code you run. This split is called the **shared responsibility model**.

### Identity comes first

In the cloud, permissions are your real perimeter. A leaked key with admin rights skips every firewall you have.

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject", "s3:PutObject"],
    "Resource": "arn:aws:s3:::shop-invoices/*"
  }]
}
```

- Give servers and functions a **role**, which hands out short-lived credentials. Avoid long-lived access keys.
- Avoid `"Action": "*"` and `"Resource": "*"`. IAM Access Analyzer can suggest a tighter policy from real usage.
- Watch `iam:PassRole` and policy-editing rights. They let a small role turn itself into an admin.
- Lock away the root account with a hardware key or passkey, and don’t use it day to day.
- Use separate AWS accounts for development and production.

### Common AWS mistakes

| Mistake | Prevention |
| --- | --- |
| Public S3 bucket | Keep Block Public Access on; share files with short presigned URLs or CloudFront |
| Database open to the internet | Private subnet; allow only the API’s security group |
| SSH open to `0.0.0.0/0` | Use Session Manager, with no open port |
| SSRF reads the server’s credentials | Require IMDSv2, with a hop limit of 1 |
| Nobody knows who changed what | CloudTrail in every region, stored in a separate account |
| A stolen key mines cryptocurrency for a week | GuardDuty and billing alerts |
| Settings drift from the plan | Infrastructure as code, scanned with Checkov or Trivy |

### Spring Boot settings that leak

Actuator is useful, and risky when it’s open to everyone. `/actuator/heapdump` hands out a copy of memory, including passwords and tokens.

```yaml
management:
  server:
    port: 9090                 # a separate port, not exposed to the internet
  endpoints:
    web:
      exposure:
        include: health,prometheus   # never "*"
```

Also turn off the H2 console, Swagger UI, debug logging and developer tools in production, unless you mean to offer them.

### Containers

```dockerfile
FROM eclipse-temurin:25-jdk AS build
WORKDIR /src
COPY . .
RUN ./mvnw -q package -DskipTests

FROM eclipse-temurin:25-jre
RUN useradd --system --uid 10001 app
WORKDIR /app
COPY --from=build /src/target/orders.jar app.jar
USER 10001
ENTRYPOINT ["java", "-jar", "app.jar"]
```

- **Don’t run as root.** If someone breaks into the app, they get less.
- **Keep the final image small.** With no compiler and few tools, an attacker has less to use.
- **Add a `.dockerignore`** so that `.env` and `.git` never get copied in.
- **Use BuildKit secrets** for private registries, never `ARG`.
- **Scan and rebuild often.** An image goes stale even if your code doesn’t change.
- **Never mount the Docker socket** into a container. It gives control of the whole host.

### Kubernetes

```yaml
spec:
  automountServiceAccountToken: false
  containers:
    - name: orders
      image: registry.example/orders@sha256:...
      securityContext:
        runAsNonRoot: true
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities:
          drop: ["ALL"]
        seccompProfile:
          type: RuntimeDefault
      resources:
        limits: { memory: "512Mi" }
```

- **Secrets are only Base64-encoded by default.** Turn on encryption at rest, restrict who can read them, or load them from a secrets manager.
- **By default, every pod can talk to every other pod.** Add network policies that deny first, then allow.
- **Enforce the “restricted” Pod Security Standard** on each namespace.
- **Give people and pods narrow roles.** Almost nothing needs `cluster-admin`.

### Keep an inventory

You can’t patch what you’ve forgotten. List every API, version, subdomain and environment, and switch off old ones. A dormant API is at the centre of the Optus case in Part 15. Remove DNS records that point to deleted services too, or someone else can claim the address. That is called a subdomain takeover.

**Go deeper:** your [Docker](https://claude.ai/artifact/GLdpkYWXzCqv7aaTEUuQpP), [Kubernetes](https://claude.ai/artifact/Tg5ZTkuEeynepZKfjqsuLF) and [AWS](https://claude.ai/artifact/2LJNWSpAdo51HmSuf5w2M8) masterclasses.

**Connects to:** Q46 to Q49.

## Part 11: AI security

An AI feature adds a component that can be talked into things. You can’t fully prevent that, so design the system around it so that a fooled model can’t do much harm. The [leaders of the 2026 OWASP list](https://www.helpnetsecurity.com/2026/08/06/owasp-2026-llm-top-10-released/) give the same advice.

### Prompt injection

Prompt injection is text that the model treats as an instruction when it should be plain data.

- **Direct:** the user types it in the chat.
- **Indirect:** it hides in something the model reads, such as a web page, an email, a PDF or a product review.

SQL injection has a real fix, because parameters keep code and data apart. **Prompts have no such separation.** Filters and careful wording lower the risk, but they don’t remove it.

### The dangerous combination

Data theft becomes possible when one agent has all three of these:

1. Access to private data
2. Exposure to content that strangers can write
3. A way to send data out, such as email, a web request or an image link

Remove any one of them and that route closes. This is the first thing to check when you review an agent design.

### Controls that work

Put the security in your code, not in the prompt:

```typescript
// The model chooses the tool and the order ID. It never chooses the user.
async function getOrder(args: unknown, session: Session) {
  const { orderId } = GetOrderArgs.parse(args);              // check the shape
  const order = await orders.findForCustomer(orderId, session.customerId);
  if (!order) throw new NotFoundError();
  return toPublicOrder(order);                               // only safe fields
}
```

- **Act as the user.** Tools run with the logged-in user’s permissions, never with an admin key.
- **Ask a person** before anything that costs money, deletes data or sends a message.
- **Treat the model’s output as untrusted input.** Escape it before showing it as HTML. Never run it as SQL or shell commands.
- **Set limits** on steps, tokens and money, or one loop can become a very large bill.
- **Keep secrets out of prompts.** Assume users can get the system prompt to leak.
- **Filter search results by permission** before the model sees them, not after.
- **Treat MCP servers and plugins as dependencies.** Check who made them, pin versions and give them few rights.

### The OWASP list for AI applications, 2026

The current [order](https://realpython.com/ref/ai-coding-glossary/owasp-llm-top-10/) is:

1. Prompt injection
2. Sensitive information disclosure
3. Excessive agency (the model can do too much)
4. Supply chain
5. Data and model poisoning
6. Unbounded consumption
7. Misinformation
8. Hidden context exposure (leaked system prompts and similar)
9. Vector and embedding weaknesses
10. Improper output handling

There is a separate [list for agents](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/).

### Coding with an AI assistant

AI writes code that looks finished, which makes the gaps easy to miss. Check these every time:

| Look for | Why |
| --- | --- |
| A missing ownership check | The assistant doesn’t know your permission rules |
| String-built SQL or shell commands | Old tutorials are full of them |
| `csrf.disable()`, `cors("*")`, `verify: false` | These make errors go away by removing protection |
| A package you’ve never heard of | It may not exist, or may be a trap |
| Hard-coded keys and default passwords | Copied from examples |
| Tests that only cover the normal path | The attack path is untested |

Run coding agents with limited rights: a container or a separate user, no production credentials, and approval before risky commands. Text in a repository, an issue or a web page can carry instructions for your agent.

**Go deeper:** Part 8 of your [AI interview masterclass](https://claude.ai/artifact/BHhxMSy49Puf8eV4guS747).

**Connects to:** Q50 to Q52.

## Part 12: Data privacy and Australian rules

The safest data is data you never collected. Engineers decide what gets stored, logged, copied and deleted, so privacy is partly your job. Knowing the local rules also stands out in an Australian interview. This part is general information, not legal advice.

### Habits that prevent trouble

1. **Collect less.** If you only need to know someone is over 18, store “over 18: yes”, not the date of birth.
2. **Delete on a schedule.** Give each kind of data an end date and a job that enforces it.
3. **Keep personal data out of logs, URLs and analytics.** Log a customer ID, not an email address.
4. **Never copy production data into test systems.** Generate fake data instead.
5. **Record who looked.** Staff access to customer records should leave an audit trail.
6. **Plan for “show me” and “delete me” requests.** Know every place a person’s data lives, including backups and partners.

**Pseudonymised isn’t anonymous.** Replacing names with IDs still leaves personal data if someone can link it back.

### Rules you may meet in Australia

| Rule | What it means for an engineer |
| --- | --- |
| Privacy Act 1988, principle 11 | Take reasonable steps to protect personal information, and delete or de-identify it when it’s no longer needed |
| Notifiable Data Breaches scheme | If a breach is likely to cause serious harm, tell the regulator (OAIC) and the people affected as soon as practicable. A suspected breach must be assessed within 30 days |
| Right to sue for serious invasions of privacy | In force [since 10 June 2025](https://www.pinsentmasons.com/out-law/news/australian-privacy-law-reforms-consultation-tranche-two-bill) |
| Automated decisions | [Since 10 December 2026](https://www.whitecase.com/insight-alert/technology-and-data-australia-2026-review), privacy policies must explain computer-made decisions that could significantly affect people |
| CPS 234 | Security standard for banks, insurers and super funds, and in practice for their suppliers |
| PCI DSS | Applies if you handle card data. Use your payment provider’s hosted fields so card numbers never reach your servers |
| GDPR | Applies if you offer services to people in the EU; breaches must be reported to the regulator within 72 hours |
| New Zealand Privacy Act 2020 | Serious breaches must be reported there as well |

**More change is coming.** A [draft bill released in August 2026](https://www.pinsentmasons.com/out-law/news/australian-privacy-law-reforms-consultation-tranche-two-bill) proposes a fixed 72-hour deadline for reporting breaches. When this was checked on 29 December 2026, there was no sign it had become law, so check its status before you quote it.

**The courts are now issuing penalties.** Australian Clinical Labs was [ordered to pay $5.8 million](https://www.minterellison.com/articles/australian-clinical-labs-to-pay-penalties) in the first civil penalty case under the Privacy Act.

### The Essential Eight, and what follows it

The Essential Eight is the Australian Signals Directorate’s baseline for organisations, scored by maturity level from 0 to 3:

1. Patch applications
2. Patch operating systems
3. Multi-factor authentication
4. Restrict administrator rights
5. Application control (only approved programs run)
6. Restrict Microsoft Office macros
7. Harden user applications, such as browsers
8. Regular backups

In October 2026 the agency released a broader successor, the [ASD Essentials](https://www.cyber.gov.au/news/asd-essentials-evolving-our-approach-to-cyber-security-resilience). Both are being kept during the changeover, and job ads may still say “Essential Eight”. Knowing both names is an easy way to show you’re up to date.

You may also see **ISO 27001** and **SOC 2**. These are ways for a company to prove its security practices to customers. For engineers they mean evidence: reviewed pull requests, access reviews and logged changes.

**Connects to:** Q53 and Q54.

## Part 13: Detect and respond

Prevention will fail at some point. What matters then is how quickly you notice and how well you respond.

### What to log

| Log it | Never log it |
| --- | --- |
| Logins, failures, resets and MFA changes | Passwords, even wrong ones |
| Refused access (`403`, or someone else’s record) | Session IDs, tokens and API keys |
| Admin actions and permission changes | Full card numbers or tax file numbers |
| Exports and bulk reads of personal data | Whole request bodies by default |
| Changes to payment or bank details | Private messages |

Each entry needs **who, what, which record, when, from where, and whether it worked**, plus a request ID. Send logs to a central place that the application can’t edit, because an attacker’s first move is often to delete them.

### Alerts worth waking up for

- Many failed logins across many accounts
- One user reading far more records than normal
- A new admin, a new access key, or logging being switched off
- Your servers calling an address they’ve never called before
- Production secrets being read by an unusual identity

**Trap:** logging without alerting. In the Medibank case, the regulator says warnings were raised but weren’t escalated until weeks later. A log that nobody reads only helps the investigation afterwards.

### Handling an incident

1. **Prepare.** Know who to call, who decides, and where the runbooks are. Practise once or twice a year.
2. **Confirm.** Is it real, what is affected, and is it still happening?
3. **Contain.** Cut off access: disable the account, revoke the key, isolate the server.
4. **Remove.** Fix the hole and clear anything left behind.
5. **Recover.** Restore from a known good state and watch closely.
6. **Learn.** Write a blameless review: what happened, why it was possible, and what will change.

**In the first hour,** don’t delete or rebuild the affected machine. Take a snapshot first, because it’s your evidence. Don’t discuss it in an account the attacker may control. Tell your security or legal contact early, because reporting deadlines may already be running.

### Runbook: a key was pushed to GitHub

1. **Revoke or rotate the key now.** Assume it has been copied.
2. Put the new key in the secrets manager and redeploy.
3. Check the provider’s logs (CloudTrail, for AWS) for any use since the commit.
4. Look for what an attacker leaves behind: new users, keys, servers or permissions, in every region.
5. Clean the Git history if you need to. Remember that forks and clones still have it.
6. Add secret scanning so the same mistake gets blocked.
7. Tell the team. Someone who reports their own mistake quickly should be thanked, or the next one will be hidden.

A common wrong answer in interviews is to start with step 5.

### Be ready to recover

- Keep backups in a separate account, in a form that can’t be changed or deleted for a set time. Ransomware goes after backups first.
- **Test restoring them.** An untested backup is only a hope.
- Have quick switches: turn off a feature, sign everyone out, block a client.
- Publish a `security.txt` file so that outside researchers know how to reach you.

**Connects to:** Q55 to Q57.

## Part 14: Building security into delivery

Fixing a problem in design takes a conversation. Fixing it after release can take an incident. So check a little at every step, and let tools do the repetitive part.

### What each tool finds and misses

| Check | Finds | Misses | Examples |
| --- | --- | --- | --- |
| Secret scanning | Keys in code and history | Secrets with no clear pattern | Gitleaks, GitHub push protection |
| Static analysis (SAST) | Injection, unsafe functions | Permission and logic bugs | Semgrep, CodeQL |
| Dependency scanning (SCA) | Known bugs in libraries | Brand-new malicious releases | Dependabot, Trivy |
| Container and infrastructure scanning | Open ports, root containers, public buckets | Settings changed by hand later | Trivy, Checkov |
| Dynamic testing (DAST) | Missing headers, some XSS and injection | Anything behind complex flows | ZAP |
| Your own security tests | Broken access rules | What you didn’t think of | JUnit, Playwright |
| Penetration test | Chains of small weaknesses, logic flaws | Anything added next week | People |

**Tools are weakest where the risk is highest.** Access control and business logic depend on your rules, so they need tests and human review.

### Where to run them

1. **Before commit:** secret scanning and linting, in a few seconds.
2. **On each pull request:** static analysis, dependency scan and your security tests. Block only on serious new findings.
3. **Every night:** image rescans and a dynamic scan of the test site.
4. **Before a big release:** a threat model review, and a penetration test for high-risk features.

### When a scanner reports 200 problems

Don’t start at the top of the list. Ask, in this order:

1. Is it being exploited in the real world now?
2. Is our affected system reachable from the internet?
3. Do we actually use the vulnerable code?
4. What could an attacker reach from there?

Then set deadlines, such as 48 hours for an exploited, internet-facing bug and 30 days for a high one. If you accept a risk, write down who agreed and when to look again.

### Reviewing code for security

When you review a pull request, look for these ten things:

- [ ] New endpoint: does it check login, role and ownership?
- [ ] Does input reach SQL, a shell, a file path, a URL or HTML?
- [ ] Are request and response fields listed explicitly?
- [ ] Are there limits on size, page length, time and rate?
- [ ] What happens on an error: does it leak, or carry on?
- [ ] Could two requests at the same moment break it?
- [ ] Is a secret or personal detail being logged or returned?
- [ ] Has a protection been switched off to make something work?
- [ ] New dependency: is it needed, maintained and correctly named?
- [ ] Is there a test for the person who should be refused?

### Write abuse stories

Next to “As a customer, I can view my order”, write “As another customer, I can’t view it”. Each abuse story becomes a test. With your QA experience, this is a natural strength to talk about: you already think in terms of what shouldn’t happen.

**Go deeper:** the Testing and CI/CD lessons in your System Design set.

**Connects to:** Q58 and Q59.

## Part 15: Real breaches and what they teach

Most large breaches come from ordinary gaps that someone could have closed earlier. Learn two or three of these well enough to tell in a minute.

| Case | What went wrong | Lesson for an engineer | Part |
| --- | --- | --- | --- |
| [Optus](https://www.techrepublic.com/article/optus-medibank-data-breaches-australia/), 2022 (9.5 million people) | Regulators allege that a coding error in 2018 broke the access control on an API. It was later exposed to the internet and left unused. The same error was fixed on the main site in 2021 but missed here | Test that access is refused. When you fix a bug, search for its copies. Switch off what you don’t use | 6, 10 |
| [Medibank](https://www.techrepublic.com/article/optus-medibank-data-breaches-australia/), 2022 (520 GB of data) | The regulator alleges that a contractor’s saved work password was stolen from a home computer. The VPN didn’t ask for a second factor, and alerts weren’t acted on | Second factor everywhere, small admin rights, alerts that someone owns | 5, 13 |
| [TanStack](https://tanstack.com/blog/npm-supply-chain-compromise-postmortem), 2026 (42 packages) | An unsafe workflow let a stranger’s pull request poison the release build | Separate untrusted builds from releases; wait before installing new versions | 9 |
| [React2Shell](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components), 2025 | React Server Components decoded requests unsafely, so attackers could run code without logging in | Know what you run, and be able to patch within hours | 8, 9 |
| Log4Shell, 2021 | A popular Java logging library fetched and ran remote code named in a logged string | Data must never become code. An SBOM tells you where a library is used | 3, 9 |
| xz Utils, 2024 | Someone spent about two years earning trust as a maintainer, then added a back door. An engineer noticed logins were half a second slow | Open source trust can be attacked; be curious about odd behaviour | 9 |
| Capital One, 2019 (about 100 million people) | SSRF through a misconfigured firewall got the server’s cloud credentials, and its role could read far too much storage | Least-privilege roles and IMDSv2 | 8, 10 |
| Equifax, 2017 (about 147 million people) | A known Struts bug wasn’t patched for months, and an expired certificate had blinded the monitoring tool | Keep an inventory, set patch deadlines, and monitor the monitoring | 9, 13 |

The Optus and Medibank causes are allegations from court filings. Both cases were still before the courts at last report, so say “the regulator alleges” in an interview.

### Three patterns to notice

1. **Forgotten things.** Old APIs, unpatched libraries and unused accounts appear again and again.
2. **Too much power in one place.** One password, role or pipeline opened everything.
3. **Slow noticing.** The warnings often existed. Nobody was responsible for acting on them.

**Connects to:** Q60.

## The engineer’s security checklist

Copy this into a project and work through it. The review stage has its own list in Part 14.

### When you design

- [ ] Draw the system and mark every trust boundary (Part 1)
- [ ] Write down who may see and change each kind of data (Part 6)
- [ ] Remove any personal data you don’t need, and set a deletion date for the rest (Part 12)
- [ ] Choose a login provider instead of building one (Part 5)
- [ ] List three ways someone could abuse the feature (Part 1)

### When you code

- [ ] Use parameterised queries everywhere, with no string-built SQL (Part 3)
- [ ] Validate input with a schema or DTO at the edge (Part 3)
- [ ] Check ownership inside the query, for every record (Part 6)
- [ ] List request and response fields explicitly (Part 6)
- [ ] Avoid raw HTML, or clean it first (Part 4)
- [ ] Set timeouts, size limits and page limits (Part 8)
- [ ] Handle errors by refusing, not by continuing (Part 8)
- [ ] Keep secrets out of code, logs and the front end (Part 7)
- [ ] Write a test for the person who should be refused (Part 6)

### When you deploy

- [ ] HTTPS only, with security headers and a CSP (Part 4)
- [ ] Cookies set to `HttpOnly`, `Secure` and `SameSite` (Part 4)
- [ ] No default passwords, debug pages or open Actuator endpoints (Part 10)
- [ ] Database in a private network, with a limited user (Parts 3 and 10)
- [ ] Narrow IAM roles, and no long-lived keys (Part 10)
- [ ] Containers not running as root, images scanned (Part 10)
- [ ] Lockfile committed, install scripts blocked, actions pinned by SHA (Part 9)
- [ ] Two-factor login on GitHub, AWS and npm (Part 9)

### When it’s running

- [ ] Login, refusal and admin events are logged centrally (Part 13)
- [ ] Alerts exist, and a named person receives them (Part 13)
- [ ] Dependencies are updated on a schedule, with a fast path for urgent fixes (Part 9)
- [ ] Backups are locked, and a restore has been tested (Part 13)
- [ ] Old versions, accounts and keys are removed (Part 10)
- [ ] The team knows the leaked-key runbook (Part 13)

## Hands-on practice plan

You remember an attack you’ve carried out yourself. This two-week plan takes about an hour a day, and it uses only systems built for practice or systems you own.

### Legal places to practise

| Place | Good for |
| --- | --- |
| [PortSwigger Web Security Academy](https://portswigger.net/web-security) | Free browser labs for nearly everything in Parts 3 to 8 |
| [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/) | A deliberately unsafe online shop built with Node, which you run in Docker |
| [OWASP WebGoat](https://owasp.org/www-project-webgoat/) | The same idea in Java and Spring |
| [flaws.cloud](http://flaws.cloud) | AWS mistakes, one level at a time |

Run the unsafe apps on your own machine only, never on a public address.

### Two weeks

| Days | Learn | Practise |
| --- | --- | --- |
| 1 | Parts 1 and 2 | Threat model one of your projects on paper |
| 2 to 3 | Part 3 | Two SQL injection labs, then fix the same bug in Java |
| 4 to 5 | Part 4 | Three XSS labs and one CSRF lab |
| 6 to 7 | Parts 5 and 6 | The JWT and access control labs |
| 8 | Part 7 | Write and test the webhook check |
| 9 | Part 8 | One SSRF lab and one race condition lab |
| 10 | Part 9 | Harden one of your GitHub repositories |
| 11 | Part 10 | flaws.cloud, levels 1 to 3 |
| 12 | Parts 11 to 13 | Say the leaked-key runbook out loud |
| 13 | Parts 14 and 15 | Tell two breach stories in a minute each |
| 14 | Review | Answer all 60 questions, and repeat the ones you miss |

### Use your own projects

These give you true stories to tell, which is worth more than any certificate line.

- **Project management app.** With Super Admin, Client Admin and User roles, it is ideal for access control. Make a table of role by action, then write a test for every “no” in it. Check that one client’s admin can’t reach another client’s data.
- **Interview-Prepper.** The repository is public, so run Gitleaks over its full history. Then add security headers and a CSP in the Vercel settings, and pin its GitHub Actions if it has any.
- **Portfolio site moving to S3.** Set up the pipeline with OIDC and a role limited to that one bucket, with no stored AWS keys.
- **Ozil.** Before adding tools, list which sub-agents have private data, outside content and a way to send data out. Split them so that none has all three.
- **StudyNet tests.** You can add “should be refused” tests to your own suite. Get written permission before trying anything that looks like an attack on that site.

Keep a short note for each one: what you checked, what you found, what you fixed and how you proved it.

## Interview playbook

Interviewers don’t expect you to be a security specialist. They want to see that you notice risks, know the standard fix and can explain why it works.

### A shape for any security answer

1. **What’s at risk?** Name the data or action.
2. **How does the attack work?** One sentence, with a concrete example.
3. **What’s the main fix?** Be specific to your stack.
4. **What’s the second layer?** Show that you don’t rely on one thing.
5. **How would you know?** Say the test or the alert.

**Example: “How do you prevent SQL injection?”**

> The risk is an attacker reading or changing the whole database. It happens when input is joined into the SQL text, so a quote can end the string and add new SQL. I use parameterised queries, so the values are sent separately from the SQL. For things like sort columns, which can’t be parameters, I map the input to a fixed list. As a second layer, the application’s database user has only the rights it needs. I’d add a Semgrep rule for string-built queries, so it can’t creep back in.

### “How would you secure this API?”

This is the most common open question. Walk from the outside in:

1. HTTPS, a CDN or firewall, and rate limits at the edge
2. Token checks: signature, issuer, audience, expiry
3. Role check for the function, then ownership check for the record
4. Input validated by a schema, output limited to named fields
5. Parameterised queries with a limited database user
6. Secrets from a manager, encryption in transit and at rest
7. Logs, alerts, dependency scanning, and tests for refused access

If you have time for only one, spend it on step 3. It’s the top risk and the one people forget.

### In a system design round

You don’t need a long security section. One sentence at each boundary is enough: “The gateway checks the token, and the orders service checks that this customer owns the order.” Then name the most sensitive data and how you would protect it.

### “Tell me about a security issue you’ve handled”

**Use only something that really happened.** Good places to look are a permission bug you found in testing, a secret that was committed, a dependency you had to upgrade, or a deployment you locked down. If you have nothing yet, say so and describe what you did on your own project using the practice plan. That is honest, and it still shows how you think.

### Common mistakes

- Listing tools without saying what risk they reduce
- Saying “we use HTTPS and JWT” as a complete answer
- Mixing up authentication and authorisation, or hashing and encryption
- Claiming that something is “100% secure”
- Suggesting a check in React as the fix

### Good questions to ask them

- How do security findings reach developers, and who decides what gets fixed first?
- Do you do threat modelling for new features?
- What happens when someone accidentally commits a secret?

## 60 practice questions

Answer out loud first, then open the answer. Each question is marked B (basic), I (intermediate) or A (advanced).

### Mindset and the risk map (Parts 1 and 2)

- Q1 (B). What is the CIA triad?

  Confidentiality, integrity and availability: only the right people can read data, only the right people can change it, and it’s there when needed.
- Q2 (B). What is a trust boundary? Give an example.

  A place where data or a request passes from something you don’t control to something you do. Browser to API is the classic one. Validate and authorise there.
- Q3 (I). Explain STRIDE and how you'd use it.

  Spoofing, tampering, repudiation, information disclosure, denial of service and elevation of privilege. Draw the system, mark the trust boundaries, ask each question at each one, then rank the answers by likelihood and impact.
- Q4 (I). What do "defence in depth" and "fail closed" mean?

  Defence in depth means assuming any one control will fail, so you add another behind it. Fail closed means an error leads to “no”. If the permission service is down, refuse the request.
- Q5 (B). What is the OWASP Top 10, and what is number one?

  An awareness list of the most serious web application risks. Broken access control is first in the 2025 edition. The new entries are software supply chain failures and mishandling of exceptional conditions.
- Q6 (I). A bug has a CVSS score of 9.8. Do you fix it first?

  Not automatically. CVSS measures how severe it could be. Check whether it’s being exploited, whether your system is exposed, and whether you use the affected code. An exploited 7.5 on the internet beats an unreachable 9.8.

### Injection (Part 3)

- Q7 (B). Why does a parameterised query stop SQL injection?

  The database receives the SQL and the values separately. The structure is fixed before the value arrives, so the value can’t change it.
- Q8 (I). Does using JPA or Hibernate make you safe?

  Only if you use parameters. A JPQL or native query built by joining strings is still injectable.
- Q9 (I). Users choose the sort column. How do you handle it safely?

  Column names can’t be parameters. Map the user’s choice to a fixed list of values you wrote, with a default for anything else.
- Q10 (I). How do you run a system command safely with user input?

  Avoid it and use a library if you can. Otherwise skip the shell: use `execFile` or a `ProcessBuilder` list, and make sure the value can’t be read as an option.
- Q11 (A). What is second-order injection?

  Harmful input is stored safely, then used unsafely later, for example in a report that joins the stored name into SQL. So treat data from your own database as input too.

### Browser security (Part 4)

- Q12 (B). What are the three types of XSS?

  Stored comes from your database, reflected comes from the request, and DOM-based comes from your own front-end code handling input unsafely.
- Q13 (I). React escapes output. How can a React app still have XSS?

  Through `dangerouslySetInnerHTML`, unchecked links, direct DOM changes, unsafe libraries, or server-rendered data placed in a script tag.
- Q14 (I). What does a Content Security Policy do?

  It tells the browser which scripts and other content may load. If an XSS bug slips through, a nonce-based policy can stop the injected script. It’s a second layer.
- Q15 (B). XSS or CSRF: what's the difference?

  XSS runs the attacker’s code on your page. CSRF makes the user’s browser send a request from another page, using cookies it attaches automatically. XSS also defeats CSRF protection.
- Q16 (I). When is it reasonable to turn off CSRF protection?

  When the API never logs in through something the browser attaches by itself, for example if it only accepts a token in the `Authorization` header. With session cookies, keep it on.
- Q17 (I). Does CORS protect your API?

  No. It relaxes the browser’s rule about reading responses from other origins. Tools like `curl` ignore it. Authentication and authorisation protect the API.
- Q18 (B). What do HttpOnly, Secure and SameSite do?

  `HttpOnly` hides the cookie from JavaScript, `Secure` sends it over HTTPS only, and `SameSite` limits sending it on cross-site requests.

### Authentication (Part 5)

- Q19 (B). How should passwords be stored?

  As a slow, salted hash, with Argon2id preferred. A salt is random and different for each user, so equal passwords get different hashes and precomputed tables don’t work.
- Q20 (B). Why not SHA-256 for passwords?

  It’s too fast. Attackers can try billions of guesses a second. Argon2id is deliberately slow and uses a lot of memory.
- Q21 (I). Sessions or JWTs for a normal web app?

  Sessions in an `HttpOnly` cookie are the simpler choice, and logging out works at once. JWTs suit calls between services, where avoiding a lookup matters.
- Q22 (I). What must you check on a JWT?

  The signature with a fixed algorithm, then issuer, audience and expiry. Decoding it isn’t checking it.
- Q23 (A). A user logs out, but their JWT still works. What are your options?

  Keep access tokens very short and revoke the refresh token. If you need it to be immediate, keep a list of revoked token IDs until they expire, or use sessions instead.
- Q24 (A). What does PKCE protect against?

  A stolen authorisation code. The app sends a hash of a random secret at the start and the secret itself at the end, so a code is useless to anyone else.
- Q25 (I). Why are passkeys better than authenticator codes?

  The browser ties the key to your real domain, so a fake site can’t use it. A user can still be tricked into typing a code on a fake site.

### Access control (Part 6)

- Q26 (B). What is an IDOR?

  Changing an ID in a request gives you someone else’s record, because the server checks that you’re logged in but not that the record is yours. Fix it by including the owner in the query.
- Q27 (I). We switched to UUIDs. Is the IDOR fixed?

  No. IDs are harder to guess but still leak through links and logs. You still need the ownership check.
- Q28 (I). What is mass assignment?

  Copying a whole request body onto a record lets users set fields you never meant to expose, such as `role`. Accept a DTO or schema with only the allowed fields.
- Q29 (A). How do you guarantee one tenant never sees another's data?

  Take the tenant from the verified token, apply it automatically to every query, and enforce it again with row-level security in PostgreSQL. Then test it with two tenants.
- Q30 (A). Your `@PreAuthorize` rule isn't running. Why?

  Method security may not be enabled, or the method was called from inside the same class, which skips the Spring proxy.

### Cryptography and secrets (Part 7)

- Q31 (B). Encoding, hashing, encryption: what's the difference?

  Encoding changes the format and anyone can undo it. Hashing is one-way. Encryption can be undone with the key.
- Q32 (I). Our database disk is encrypted. Are we safe from SQL injection?

  No. Disk encryption protects a stolen disk. The database decrypts the data for any valid connection, including one being abused.
- Q33 (A). What is envelope encryption?

  A data key encrypts the data, and a master key in a service such as KMS encrypts the data key. The master key never leaves the service, and changing it doesn’t mean re-encrypting everything.
- Q34 (I). How do you check that a webhook is genuine?

  Recalculate the HMAC over the raw body and timestamp with the shared secret, compare in constant time, and reject old timestamps to stop replays.
- Q35 (I). Where should production secrets live?

  In a secrets manager, read through an IAM role. Better still, avoid stored secrets by using roles and OIDC. Never in Git, images or front-end code.

### Server-side and API attacks (Part 8)

- Q36 (I). What is SSRF, and why is it worse in the cloud?

  An attacker makes your server request an address they choose. In the cloud, the internal metadata address can hand out the server’s credentials. Allow only known hosts, refuse redirects, restrict outgoing traffic and require IMDSv2.
- Q37 (I). How do you handle file uploads safely?

  Limit the size, check the real content, generate the file name, store in S3, serve from a separate domain as a download, and scan or re-encode.
- Q38 (A). Two requests use the same voucher at the same moment. How do you stop it?

  Make the check and the change one step: an `UPDATE` with `used_by IS NULL` in the condition, then check how many rows changed. A unique constraint also works. An in-memory lock doesn’t, with several servers.
- Q39 (A). Why is deserialising untrusted data dangerous?

  The bytes can choose what gets created, which may run the attacker’s code. Parse plain JSON into fixed types and avoid Java’s native serialisation. React2Shell is a recent example.
- Q40 (B). What should an API return when something unexpected fails?

  A generic message and a reference number. The stack trace and details stay in the logs. The operation must be refused, not continued.
- Q41 (I). How can one regular expression take down a Node service?

  Nested repeats can take exponential time on a crafted string, and Node runs your JavaScript on one thread. Limit input length, simplify the pattern or use a linear-time engine such as RE2.

### Supply chain and CI/CD (Part 9)

- Q42 (B). Why use npm ci instead of npm install in a pipeline?

  It installs exactly what the lockfile says and fails if the lockfile and `package.json` disagree. Every build gets the same versions.
- Q43 (I). How do you reduce the risk of a compromised npm package?

  Fewer dependencies, a committed lockfile, a wait of a few days before new versions, no install scripts, scanning, and builds that hold no production secrets.
- Q44 (A). Why pin a GitHub Action to a commit SHA?

  A tag can be moved to different code. A full commit SHA can’t, so you always run what you reviewed.
- Q45 (A). How should GitHub Actions log in to AWS?

  With OIDC. AWS trusts a short-lived token from GitHub and returns temporary credentials. Limit the role to one repository and branch or environment, so there is no stored key to steal.

### Cloud and containers (Part 10)

- Q46 (B). What is least privilege in IAM? Give an example.

  Only the actions and resources a job needs. An invoice service gets read and write on one bucket, not `s3:*` on everything.
- Q47 (I). An EC2 app needs S3. How should it get credentials?

  From an attached IAM role, which gives temporary credentials that rotate by themselves. No access keys in the code or environment.
- Q48 (I). How do you harden a container?

  Use a small image and a multi-stage build, a non-root user, a read-only file system, dropped capabilities, no secrets in layers, and regular scans and rebuilds.
- Q49 (I). Are Kubernetes Secrets encrypted?

  By default they’re only Base64-encoded. Turn on encryption at rest, restrict who can read them, or use an external secrets manager.

### AI security (Part 11)

- Q50 (I). How is prompt injection different from SQL injection?

  SQL has parameters that separate code from data. Prompts have no such separation, so you can’t fix it completely. Limit what a fooled model can reach and do.
- Q51 (A). An AI support agent can look up orders. How do you secure it?

  Take the user from the session, never from the model. Check ownership in the tool code, return only safe fields, ask before refunds, and set limits and logs.
- Q52 (I). What do you check in AI-written code?

  Ownership checks, string-built queries, protections switched off to clear an error, packages that don’t exist, hard-coded keys, and missing tests for refused access.

### Privacy and rules (Part 12)

- Q53 (I). What does the Notifiable Data Breaches scheme require?

  If a breach is likely to cause serious harm, tell the OAIC and the affected people as soon as practicable. A suspected breach must be assessed within 30 days. A draft law would set a fixed 72 hours.
- Q54 (B). How does an engineer reduce privacy risk?

  Collect less, delete on schedule, keep personal data out of logs and test systems, limit who can see it, and record access.

### Detect, respond and deliver (Parts 13 and 14)

- Q55 (B). You pushed an AWS key to a public repository. What do you do first?

  Revoke it. Then replace it, check CloudTrail for use, look for anything left behind, clean the history, add scanning and tell the team.
- Q56 (I). What would you log and alert on for a login service?

  Log successes, failures, resets and MFA changes with user, IP address and time, but never passwords. Alert on many failures across accounts and on logins from unusual places followed by sensitive changes.
- Q57 (A). A server looks compromised. Why not just rebuild it?

  You’d destroy the evidence and may leave the hole open. Isolate it, take a snapshot, find out how they got in and what they touched, then rebuild from a clean source.
- Q58 (I). What do SAST, DAST and SCA each do?

  SAST reads your source code, DAST tests the running app from outside, and SCA finds known bugs in your dependencies. None of them reliably finds broken access control.
- Q59 (I). The scanner reports 200 vulnerabilities. What now?

  Sort by what is being exploited, what is exposed, whether you use the affected code, and what it could reach. Set deadlines, and record any risk you accept with an owner and a review date.

### Real breaches (Part 15)

- Q60 (A). Describe a real breach and what you'd have done differently.

  Pick one you know well. For Optus: the regulator alleges a coding error left an API without working access control, and an unused copy stayed exposed for years. I’d test refused access automatically, search for copies of any bug I fix, and keep an inventory so unused APIs are switched off.

## Cheat sheet

| Problem | Main fix | Second layer | Part |
| --- | --- | --- | --- |
| SQL injection | Parameterised queries | Limited database user | 3 |
| Command injection | No shell; pass a list of arguments | Allowlist, sandbox | 3 |
| XSS | Framework escaping; clean any raw HTML | CSP with nonces, `HttpOnly` cookies | 4 |
| CSRF | Framework CSRF protection | `SameSite` cookies, Origin check | 4 |
| Weak password storage | Argon2id | Second factor, leaked-password check | 5 |
| Stolen or forged token | Check signature, issuer, audience, expiry | Short life, rotating refresh tokens | 5 |
| IDOR | Put the owner in the query | Row-level security, refusal tests | 6 |
| Mass assignment | DTO with named fields | Schema validation | 6 |
| Leaked secret | Revoke and rotate | Secrets manager, scanning, OIDC | 7, 13 |
| SSRF | Allow only known hosts | Block outgoing traffic, IMDSv2 | 8 |
| Unsafe upload | Check, rename, store in S3 | Separate domain, scanning | 8 |
| Race condition | One atomic update or a unique constraint | Idempotency key | 8 |
| Bad dependency | Lockfile, waiting period, no install scripts | Builds without secrets, SBOM | 9 |
| Public bucket or open port | Block public access, private subnets | Infrastructure scanning, alerts | 10 |
| Prompt injection | Limit data, tools and ways out | Human approval | 11 |
| Unnoticed attack | Central logs with owned alerts | Practised runbooks | 13 |

**Five sentences to remember**

1. Never trust the client.
2. Keep code and data apart.
3. Check ownership on every record.
4. Give everything the least power it needs.
5. Assume it will fail, and make sure you’d notice.

**Related masterclasses:** [Spring Boot](https://claude.ai/artifact/STJ5vXPXpSNDRqAGWZTPEk) · [Node.js](https://claude.ai/artifact/C56QiLi2L99TD4zRaaf12w) · [React](https://claude.ai/artifact/RDqqq5bfonsczr6XYPioR2) · [Authentication](https://claude.ai/artifact/8Xeb6jNm1vk2GDdryf6Mdp) · [Authorization](https://claude.ai/artifact/AaTqGP1xg9xBAecEKR1CzX) · [Encryption and secrets](https://claude.ai/artifact/8GjDMheyrW3D1wUXd9VR3F) · [AI interview](https://claude.ai/artifact/BHhxMSy49Puf8eV4guS747)

### Sources

Checked on 29 December 2026. Versions, laws and court cases change, so check again before you quote one. Statements without a link, including Log4Shell, xz Utils, Capital One and Equifax, are from general knowledge and weren’t looked up for this document.

- [OWASP Top 10, 2025](https://top10.owasp.org/2025/0x00_2025-Introduction/)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) and [CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [NIST SP 800-63B-4, passwords and authenticators](https://pages.nist.gov/800-63-4/sp800-63b.html)
- [Spring Security 7.0 reference](https://docs.spring.io/spring-security/reference/7.0/servlet/exploits/csrf.html)
- [How to release an npm package securely in 2026](https://evilmartians.com/chronicles/the-secure-way-to-release-an-npm-package), source for the waiting-period setting and the pipeline advice
- [npm 12 security defaults](https://github.blog/changelog/2026-07-07-npm-install-time-security-and-gat-bypass2fa-deprecation) and the [TanStack postmortem](https://tanstack.com/blog/npm-supply-chain-compromise-postmortem)
- [OWASP 2026 list for LLM applications](https://realpython.com/ref/ai-coding-glossary/owasp-llm-top-10/), as listed by Real Python
- [Draft privacy bill, summary by Pinsent Masons](https://www.pinsentmasons.com/out-law/news/australian-privacy-law-reforms-consultation-tranche-two-bill)
- [Optus and Medibank court filings, summary by TechRepublic](https://www.techrepublic.com/article/optus-medibank-data-breaches-australia/)
