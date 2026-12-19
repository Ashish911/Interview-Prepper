# Load balancing masterclass

Dec 17, 2026 · @Ashish Dongol

Source Document for the Load Balancing Module (System Design → Load Balancing). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: What a Load Balancer Does (with the request path), Layer 4 vs Layer 7 (with load balancing on AWS), Load Balancing Algorithms, and Health Checks and Deploys.

## What a load balancer does

A load balancer is the single front door that spreads incoming requests across a pool of healthy servers. It’s what makes horizontal scaling and zero-downtime deploys possible.

**Its five jobs**

1. **Distribution:** spreads requests so no single instance is overwhelmed.
2. **Health management:** stops sending traffic to instances that fail health checks, and brings them back when they recover.
3. **One stable entry point:** clients see one DNS name while instances come and go behind it with autoscaling and deploys.
4. **Offloading work:** terminates TLS, compresses responses, and handles HTTP/2 or gRPC so the app doesn’t have to.
5. **Routing and security:** sends `/api` to one service and `/images` to another, can authenticate users (OIDC, Cognito), and works with a WAF to block bad traffic.

**Where load balancers appear in a typical system:** DNS (between Regions), the edge or CDN (between points of presence), the public load balancer (between services and instances), the service mesh or internal load balancer (between microservices), and client-side balancing in database drivers and gRPC clients.

## Architecture: the request path

A request resolves a DNS name, reaches the load balancer, and goes to one healthy instance in any availability zone. Because instances are stateless, any of them can serve any request.

*Diagram: One load balancer spreads requests across healthy instances in three AZs (request path · DNS, load balancer, 3 AZs, database)*

The load balancer runs a node in each AZ, so losing a whole zone removes capacity but not the entry point. The database is the shared stateful tier behind the app, which is why the scaling doc treats it separately.

## Layer 4 vs layer 7

A layer 4 load balancer routes by IP address and port, without reading the request. A layer 7 load balancer reads the HTTP request and routes on its content. Use L7 for web apps and APIs, and L4 for raw speed, non-HTTP protocols or static IPs.

|  | Layer 4 (transport) | Layer 7 (application) |
| --- | --- | --- |
| Sees | Source and destination IP and port, TCP or UDP | URL path, host, headers, cookies, method, query string |
| Routing options | By connection, using a hash of the 5-tuple | Path-based (`/api/*`), host-based (`admin.example.com`), header-based, weighted canary |
| TLS | Pass-through, or terminate at the load balancer | Terminates TLS and inspects the request |
| Latency and throughput | Very low overhead, millions of connections | More processing per request |
| Protocols | Any TCP or UDP: databases, MQTT, game servers, gRPC as opaque TCP | HTTP/1.1, HTTP/2, gRPC, WebSockets |
| Features | Static IPs, preserves the client IP | Redirects, fixed responses, authentication, WAF, sticky cookies |
| AWS example | Network Load Balancer (NLB) | Application Load Balancer (ALB) |
| Self-hosted example | HAProxy in TCP mode, LVS, Envoy in TCP mode | NGINX, HAProxy in HTTP mode, Envoy, Traefik |

## Algorithms

The algorithm decides which healthy target gets the next request. Round robin is fine when requests cost about the same. Choose something smarter when they don’t.

| Algorithm | How it picks | Best when | Weak when |
| --- | --- | --- | --- |
| Round robin | The next target in turn | Requests are similar and instances are identical (the ALB default) | Some requests are 100x heavier, or instances differ in size |
| Weighted round robin | In turn, proportional to weight | Mixed instance sizes, or canary releases (90/10 between versions) | Load still varies by request |
| Least connections or least outstanding requests | The target with the fewest in-flight requests | Request durations vary widely, or connections are long-lived | Slightly more state to track. A new instance can be flooded (use slow start). |
| Random with two choices | Picks two at random and sends to the less loaded | Large fleets and distributed balancers | Needs load information |
| IP hash or source affinity | `hash(client IP) % N` | Simple stickiness without cookies | Clients behind one NAT all land on one target. Uneven spread. |
| Consistent hashing | Maps keys onto a ring, so each key goes to the nearest node | Cache clusters and sharded state, where adding a node should move only about 1/N of keys | Needs virtual nodes to spread load evenly |
| Latency or geo-based | The fastest or nearest endpoint | Multi-Region routing (Route 53 latency records) | Depends on DNS TTLs and caching |

**Slow start:** a new instance with a cold JVM, empty caches and filling connection pools shouldn’t get a full share at once. ALB slow start ramps traffic up over a configured window.

## Health checks, draining and failure handling

A load balancer is only as good as its picture of which targets are healthy. Bad health checks cause most load-balancer incidents.

**Health checks done right**

- **Use separate liveness and readiness checks.** Liveness asks “is the process alive?” Readiness asks “can it serve traffic now?” The load balancer should use readiness. Spring Boot Actuator exposes both: `/actuator/health/liveness` and `/actuator/health/readiness`.
- **Keep checks shallow.** If the health endpoint checks the shared database and the database blips, every instance fails at once and the load balancer has nothing to route to. Check local dependencies only, and report degraded rather than dead.
- **Tune the thresholds.** The interval, timeout, and the number of consecutive passes or failures before a target’s status changes set how fast failures are detected versus how often healthy targets get flagged by mistake.
- **Know what fail-open does.** If every target in a target group is unhealthy, ALB routes to all of them anyway, on the reasoning that something is better than nothing.

**Deploys without dropped requests**

- **Connection draining** (the deregistration delay) lets in-flight requests finish before a target is removed. Match it to your longest normal request.
- **Graceful shutdown in the app:** stop accepting new work when you receive SIGTERM, and finish the requests already in flight (`server.shutdown=graceful` in Spring Boot).
- **Rolling, blue/green and canary deploys** all rely on the load balancer: shift weights between target groups and roll back by shifting them back.

**Timeouts and retries:** your app’s keep-alive timeout must be longer than the load balancer’s idle timeout, so the load balancer always closes an idle connection first. The other way round, the load balancer reuses a connection the app has already closed, and users see 502s (self-check question 5). Retry only idempotent requests, with backoff and jitter, and use a retry budget so retries don’t multiply load during an outage.

**The load balancer itself must not be a single point of failure.** Managed load balancers run across several availability zones. Self-hosted ones need an active/passive pair with a floating IP (keepalived/VRRP) or DNS across several nodes.

## Load balancing on AWS

Use an ALB for web apps and APIs, an NLB for raw TCP or UDP speed or fixed IPs, and a GWLB only to send traffic through firewall or inspection appliances. Across Regions, use Route 53 for DNS-based routing or Global Accelerator for anycast routing.

| Service | Layer | Use it for | Key facts |
| --- | --- | --- | --- |
| [Application Load Balancer](https://aws.amazon.com/elasticloadbalancing/details/) | 7 | HTTP, HTTPS, HTTP/2, gRPC and WebSockets in front of EC2, ECS, EKS or Lambda | Path, host and header routing, redirects, fixed responses, user authentication, WAF |
| [Network Load Balancer](https://aws.amazon.com/elasticloadbalancing/details/) | 4 | TCP, UDP and TLS at very high throughput, and PrivateLink services | A static or Elastic IP per AZ, very low latency, preserves the client IP. Can sit in front of an ALB. |
| [Gateway Load Balancer](https://aws.amazon.com/elasticloadbalancing/details/) | 3 gateway + 4 | Inserting third-party firewalls and inspection appliances | Transparent and works through route tables, so apps never address it directly |
| Classic Load Balancer | 4/7 | Legacy only | Not recommended for new applications |
| Route 53 routing policies | DNS | Choosing a Region by latency, geography, weight or failover | Clients cache answers for the TTL, so failover is only as fast as that |
| [Global Accelerator](https://aws.amazon.com/global-accelerator/faqs) | 4, anycast | Multi-Region entry with fast failover | Two static anycast IPs. Traffic joins the AWS backbone at the nearest edge, and failover doesn’t wait for DNS TTLs. |

**A typical production setup:** Route 53 alias, then CloudFront with WAF, then a public ALB across three availability zones, then ECS services or an Auto Scaling group. An internal ALB or service discovery sits between microservices, and RDS Proxy pools database connections.

## Interview playbook and self-check

**When a load balancer comes up in a design round, cover:** L4 or L7 and why, the algorithm and why, health checks (readiness, kept shallow), what’s left of state (sessions external, stickiness only if forced), TLS termination point, how the load balancer avoids being a single point of failure (multiple AZs), and how deploys use it (draining, canary weights).

**Traps:** a health check that calls the shared database, sticky sessions as a scaling strategy, assuming DNS failover is instant (TTLs and client caching), retrying non-idempotent POSTs, and forgetting that the load balancer’s idle timeout can cut off long-lived connections.

- 1\. Your API mixes 5 ms lookups with 3-second report exports. Round robin gives some instances long queues. What would you change?

  Switch to least outstanding requests, so busy instances get fewer new requests. Better still, move exports to an async job (queue plus worker, then poll or notify), or give them their own target group with path-based routing.
- 2\. A database blip makes every instance fail its health check, and the site goes down even though the app could serve cached pages. Why, and what's the fix?

  The health check was deep: it depended on the shared database, so a single dependency failure marked every target unhealthy. Make readiness reflect only what the instance itself needs, degrade gracefully when the database is down, and alert on dependency health separately.
- 3\. A client insists on allow-listing fixed IP addresses for your HTTPS API, but you need path-based routing. What do you build?

  An NLB with Elastic IPs in front of an ALB (an ALB-type target group), or Global Accelerator’s static anycast IPs in front of the ALB. The ALB keeps the L7 routing.
- 4\. A cache cluster goes from 4 to 5 nodes and the hit rate collapses. Which balancing choice caused it, and what fixes it?

  Plain `hash(key) % N` remaps about 80% of keys when N changes from 4 to 5. Consistent hashing with virtual nodes moves only about 1/N of keys.
- 5\. During a deploy, users see 502 errors for a few seconds. Name two likely causes.

  The instance stopped before in-flight requests finished (no graceful shutdown, or a deregistration delay that’s too short). Or the app’s keep-alive timeout is shorter than the load balancer’s idle timeout, so the load balancer reuses a connection the app has already closed.

**Sources:** [Elastic Load Balancing features](https://aws.amazon.com/elasticloadbalancing/details/) · [Global Accelerator FAQs](https://aws.amazon.com/global-accelerator/faqs)
