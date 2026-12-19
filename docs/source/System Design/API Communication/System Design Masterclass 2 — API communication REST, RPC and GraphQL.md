# System Design Masterclass 2 — API communication: REST, RPC and GraphQL

Dec 17, 2026 · @Ashish Dongol

Source Document for the API Communication Module (System Design → API Communication). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: REST (with the mental model), RPC and gRPC, GraphQL, and Choosing and Running APIs (comparison, cross-cutting concerns, interview playbook).

## The mental model: how services talk

REST, RPC and GraphQL are three ways to answer one question: how does a caller ask a service for data or an action? None is “best”. Each optimises for a different caller.

- **REST** models the system as *resources* (nouns) and uses HTTP verbs on them. Best for public APIs and simple CRUD.
- **RPC** models the system as *functions* (verbs) you call remotely. gRPC is the modern standard. Best for fast internal service-to-service calls.
- **GraphQL** exposes one *typed graph*. The client sends a query describing exactly the shape it wants. Best for rich UIs that aggregate many sources.

**Synchronous vs asynchronous.** All three are usually *synchronous* request/response: the caller waits. That couples the caller’s latency and availability to the callee’s. When the caller doesn’t need an answer right away, use asynchronous messaging instead (see the message queue and pub/sub masterclasses).

**Where each sits in a typical architecture.** Browsers and mobile apps call a BFF (backend for frontend) or API gateway over REST or GraphQL. The gateway calls internal microservices over gRPC or REST. Services notify each other of changes through events on Kafka, SNS or SQS.

**The fallacies of distributed computing still apply.** The network is not reliable, latency is not zero, bandwidth is not infinite. Every remote call needs a timeout, a retry policy and a plan for failure, whichever style you choose.

## REST in depth

REST (Representational State Transfer) treats everything as a resource with a URL, and uses standard HTTP verbs and status codes on it. Its strength is that the whole web already understands it: caches, proxies, browsers, CDNs and every language’s HTTP client.

**The constraints that make it REST:** client–server separation, statelessness (each request carries everything needed, such as a JWT), cacheability, a uniform interface, and a layered system. HATEOAS (links in responses that tell the client what it can do next) is part of the original definition but rare in practice.

**Verbs and their properties**

| Verb | Use | Safe | Idempotent |
| --- | --- | --- | --- |
| GET | Read a resource | Yes | Yes |
| POST | Create, or trigger an action | No | No (use an idempotency key) |
| PUT | Replace a resource completely | No | Yes |
| PATCH | Partially update | No | Not guaranteed |
| DELETE | Remove | No | Yes |

Idempotent means repeating the call has the same effect as calling once. That decides whether a client can safely retry.

**Resource design**

- Nouns, plural, nested only one level: `GET /customers/42/orders`, not `/getOrdersForCustomer`.
- Actions that aren’t CRUD become sub-resources: `POST /orders/42/cancellation`.
- Filtering, sorting and paging in query strings: `GET /orders?status=OPEN&sort=-createdAt&limit=50&cursor=abc`.

**Status codes to use precisely:** 200 OK, 201 Created (with a `Location` header), 202 Accepted (async work started), 204 No Content, 400 Bad Request, 401 Unauthenticated, 403 Forbidden, 404 Not Found, 409 Conflict, 412 Precondition Failed, 422 Validation failed, 429 Too Many Requests, 500, 502, 503 (with `Retry-After`), 504 Gateway Timeout.

**HTTP caching, REST’s superpower.** `Cache-Control: max-age=60` lets browsers and CloudFront serve the response without touching your servers. `ETag` plus `If-None-Match` returns 304 Not Modified when nothing changed. `ETag` plus `If-Match` gives optimistic concurrency on updates, returning 412 when someone else changed the resource first.

**Errors.** Use one consistent error body across services. RFC 9457 Problem Details (`application/problem+json`) is the standard, and Spring Boot 3 supports it via `ProblemDetail`.

**Weaknesses.** Over-fetching (you get fields you don’t need), under-fetching (a screen needs five calls), chatty mobile clients, and text JSON is bigger and slower to parse than binary formats.

## RPC and gRPC in depth

RPC (Remote Procedure Call) makes a call to another service look like a local function call: `inventory.reserve(sku, qty)`. gRPC, from Google, is the dominant modern implementation. It is the usual choice for high-volume internal traffic between microservices.

**How gRPC works**

- You define services and messages in a `.proto` file (Protocol Buffers).
- Code generators produce typed client stubs and server interfaces for Java, Node, Go and others.
- Messages are binary protobuf, typically several times smaller and faster to parse than the same JSON.
- It runs over HTTP/2: many concurrent calls share one long-lived connection, with header compression.

```protobuf
syntax = "proto3";
service Inventory {
  rpc Reserve (ReserveRequest) returns (ReserveReply);
  rpc WatchStock (StockQuery) returns (stream StockLevel); // server streaming
}
message ReserveRequest { string sku = 1; int32 qty = 2; string idempotency_key = 3; }
message ReserveReply { bool ok = 1; string reservation_id = 2; }
```

**Four call types:** unary (one request, one response), server streaming (one request, many responses: live prices), client streaming (many requests, one response: uploading sensor readings), and bidirectional streaming (chat, real-time sync).

**Built-in features worth naming in interviews:** deadlines that propagate across hops, cancellation, standard status codes (`UNAVAILABLE`, `DEADLINE_EXCEEDED`, `RESOURCE_EXHAUSTED`), metadata for auth and trace headers, and interceptors for logging and metrics.

**Schema evolution rules.** Field *numbers* are the contract, not names. Add new fields with new numbers. Never reuse or renumber a field. Mark removed fields `reserved`. Old clients ignore fields they don’t know, which gives backward and forward compatibility.

**Load balancing gotcha.** Because HTTP/2 keeps one long connection open, a plain layer-4 load balancer pins all calls from a client to one server. Use layer-7 balancing (Envoy, a service mesh such as Istio or Linkerd, an ALB with gRPC support) or client-side balancing.

**Limitations.** Browsers can’t call gRPC directly (you need gRPC-Web and a proxy). Binary payloads are hard to inspect with curl (use grpcurl). Clients and servers are tightly coupled through shared proto files, so you need a process for publishing them.

**Other RPC styles you may meet:** JSON-RPC (Ethereum nodes, the Language Server Protocol), Apache Thrift (older Facebook stack), tRPC (TypeScript end to end, popular in Next.js monorepos), and SOAP (enterprise and legacy banking).

## GraphQL in depth

GraphQL exposes one endpoint and a strongly typed schema. The client asks for exactly the fields it needs, across related objects, in a single request. It was built at Facebook to stop mobile apps making many round trips and downloading fields they never used.

**Core pieces**

- **Schema (SDL):** types, fields and relationships. It is the contract, and it can be introspected, so tools like GraphiQL autocomplete it.
- **Queries** read, **mutations** write, **subscriptions** push live updates (usually over WebSockets).
- **Resolvers:** one function per field that fetches its data from a database, a REST service or a gRPC service.

```graphql
query OrderPage($id: ID!) {
  order(id: $id) {
    id
    status
    customer { name email }
    items { qty product { name price } }
  }
}
```

One request returns the order, customer and products in exactly that shape. With REST this screen might need three or four calls.

**The N+1 problem, GraphQL edition.** Resolving `product` for each of 50 items naively fires 50 queries. Fix it with DataLoader, which batches every `product` lookup in one tick into a single `WHERE id IN (...)` query and caches within the request. Spring for GraphQL has `@BatchMapping` for the same purpose.

**Hard parts to raise in an interview**

- **Caching:** everything is a POST to `/graphql`, so CDN and HTTP caching don’t work out of the box. Use persisted queries (send a hash and allow GET), client caches (Apollo, urql, Relay) and per-resolver server caching.
- **Abuse and cost:** a client can write a deeply nested, very expensive query. Enforce depth limits, query cost analysis, timeouts and, for public APIs, an allow-list of persisted queries.
- **Authorization per field:** checks belong in the business layer or resolvers, not just at the endpoint.
- **Errors:** responses often return HTTP 200 with an `errors` array, so monitoring must read the body, not only the status code.
- **Pagination:** use the Relay cursor connection pattern (`edges`, `node`, `pageInfo`).

**Federation for many teams.** Each team owns a subgraph. A router (Apollo Router, GraphQL Mesh, AWS AppSync merged APIs) combines them into one supergraph for clients. It suits large organisations where many services feed one product UI.

## Comparison and how to choose

Use REST for public and partner APIs, gRPC between internal services, and GraphQL for complex client screens. Most mature systems use all three, each at its own layer.

|  | REST | gRPC | GraphQL |
| --- | --- | --- | --- |
| Model | Resources + HTTP verbs | Remote functions | Typed graph, client-shaped queries |
| Payload | JSON (usually) | Binary protobuf | JSON |
| Transport | HTTP/1.1 or 2 | HTTP/2 | HTTP (WebSocket for subscriptions) |
| Contract | OpenAPI (optional) | .proto (required) | SDL schema (required) |
| Browser support | Native | Needs gRPC-Web proxy | Native |
| HTTP / CDN caching | Excellent | None | Hard (persisted queries help) |
| Streaming | SSE or WebSocket on the side | Built in, both directions | Subscriptions |
| Over/under-fetching | Common | Fixed by method design | Solved |
| Performance | Good | Best | Good; resolver cost can bite |
| Tooling and debugging | curl, Postman, everywhere | grpcurl, generated stubs | GraphiQL, Apollo Studio |
| Best fit | Public APIs, CRUD, webhooks | Internal microservices, low latency, polyglot | Rich UIs, mobile, many backends |

**Decision rules**

- External developers will consume it → REST with OpenAPI.
- Service-to-service, high call volume, latency-sensitive → gRPC.
- One screen needs data from many services, or web and mobile need different shapes → GraphQL (often as the BFF layer).
- The caller doesn’t need an immediate answer → none of these; publish an event or enqueue a job.
- Small team, simple CRUD app → REST. Don’t add GraphQL or gRPC complexity you don’t need.

**Common hybrid.** Mobile and web call a GraphQL BFF. The BFF calls internal services over gRPC. Partners get a REST API. Services publish domain events to Kafka.

*Diagram: Each caller gets the protocol that fits it (hybrid API architecture · GraphQL at the edge, gRPC inside, events async)*

User-facing apps go through a GraphQL BFF, partners use a versioned REST API, services call each other over gRPC, and changes fan out as events.

## Cross-cutting concerns for any API

Whichever style you pick, the same handful of concerns decide whether an API survives real traffic. Interviewers often probe these more than the style itself.

**Versioning**

- REST: URL (`/v1/orders`) is the simplest and most visible. A header (`Accept: application/vnd.acme.v2+json`) is cleaner but harder to test.
- gRPC: version the package (`acme.inventory.v1`) and follow additive field rules.
- GraphQL: no versions. Add fields and mark old ones `@deprecated`, then track usage before removing them.
- Rule for all: additive changes only. Breaking change → new version, run both, migrate clients, retire the old one.

**Pagination**

| Style | How | Use |
| --- | --- | --- |
| Offset | `?offset=1000&limit=50` | Small data, page numbers in the UI |
| Cursor / keyset | `?after=<opaque cursor>&limit=50` | Large or changing data, infinite scroll |

Offset pagination gets slower on deep pages and can skip or repeat rows when data changes. Prefer cursors.

**Idempotency.** Clients will retry. For any non-idempotent call (payments, orders), accept an `Idempotency-Key` header. Store the key with the result. A repeat with the same key returns the stored result instead of acting twice. Stripe’s API is the reference design.

**Authentication and authorization.** OAuth 2.0 and OpenID Connect for users, with short-lived JWT access tokens validated at the gateway. Between services, use mTLS (often via a service mesh) or signed service tokens. Check authorization on every resource, not only at the edge.

**API gateway responsibilities:** routing, TLS termination, authentication, rate limiting, request validation, response caching, and protocol translation (REST to gRPC). Examples: AWS API Gateway, Kong, Spring Cloud Gateway, Envoy.

**Payload discipline.** Compress responses (gzip or Brotli). Don’t return unbounded lists. Use ISO 8601 UTC timestamps. Use strings for money with an explicit currency, or integer minor units, never floats: binary floating point can’t represent most decimal amounts exactly.

**Contracts and testing.** Publish OpenAPI, proto or SDL from code. Generate clients. Use consumer-driven contract tests (Pact, Spring Cloud Contract) so a provider can’t break consumers silently.

## Interview playbook and cheat sheet

When you draw an arrow between two boxes, say which protocol it is and why. An unexplained arrow is a missed chance to score.

**How to talk about it**

1. Name who the caller is: a browser, a mobile app, a partner, or an internal service.
2. Say whether it needs the answer now (sync) or can wait (async).
3. Pick the style and give one reason tied to the caller.
4. Cover failure: timeout, retry with an idempotency key, and what the caller does if it fails.

**Questions to practise**

- [ ] Design the API for a ride-hailing app: endpoints, verbs, status codes, pagination.
- [ ] Why might a team move internal calls from REST to gRPC? What do they give up?
- [ ] A mobile home screen makes 7 REST calls and is slow on 4G. Options?
- [ ] How do you stop a malicious GraphQL query from taking down your database?
- [ ] How would you make `POST /payments` safe to retry?
- [ ] How do you version an API used by 300 external clients?
- [ ] PUT vs PATCH vs POST: which is idempotent and why does it matter?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Public API | REST + OpenAPI, cursor pagination, idempotency keys |
| Fast internal calls | gRPC with deadlines and L7 load balancing |
| Many data sources for one screen | GraphQL BFF + DataLoader |
| Server pushes data to the client | SSE, WebSocket, gRPC streaming or GraphQL subscriptions |
| Fire-and-forget work | Queue or event, return 202 Accepted |
| Safe retries | Idempotent verbs, `Idempotency-Key` |
| Concurrent updates | `ETag` + `If-Match` → 412 |
| Breaking change | New version, run both, deprecate |

**Connect to your stack.** You’ve built Spring Boot and Node/TypeScript services, so be ready to explain how you’d expose REST with Spring Web, add gRPC with `grpc-spring-boot-starter` or `@grpc/grpc-js`, and add GraphQL with Spring for GraphQL or Apollo Server. Only claim the ones you’ve actually used.
