# System Design Masterclass 10 — Monolith vs microservices

Dec 17, 2026 · @Ashish Dongol

Source Document for the Monolith vs Microservices Module (System Design → Monolith vs Microservices). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: The Architecture Spectrum, Microservices: Benefits and Costs, Drawing Service Boundaries, and Migrating with the Strangler Fig (with the interview playbook). The closing personal-story prompt names an employer, so it stays out of the site.

## The architecture spectrum

Monolith vs microservices is not a binary choice. It’s a spectrum, and the right point depends on team size, domain clarity and operational maturity, not on what large tech companies do. The common expert advice is: start with a well-structured monolith and split only where you have a concrete reason.

| Style | What it is | Fits |
| --- | --- | --- |
| Monolith | One deployable unit, one codebase, usually one database | Small teams, new products, unclear domains |
| Modular monolith | One deployable, internally split into modules with enforced boundaries | Growing teams that want structure without distributed-systems cost |
| Service-oriented (a few services) | A handful of coarse services split by major domain | Several teams, clear domain seams |
| Microservices | Many small, independently deployable services, each owning its data | Many autonomous teams, high scale, differing scaling needs |
| Serverless / functions | Fine-grained functions triggered by events | Spiky, event-driven workloads, glue code |

**Conway’s law.** Systems mirror the communication structure of the organisation that builds them. Microservices are mainly an *organisational* scaling tool: they let many teams ship independently. If you have one team of six, you don’t have that problem.

**The real question to ask.** “What is hurting us now?” Slow builds, merge conflicts between teams, one component needing 50× the scale of the rest, or a risky deploy that couples everything are legitimate reasons. “It’s modern” is not.

## Monoliths and modular monoliths

A monolith is simple to build, test, deploy and debug: one process, in-memory calls, one database transaction across everything. Its problems appear with size: slow builds, tangled code and many teams stepping on each other.

**Strengths**

- One deploy, one log stream, one debugger, one set of infrastructure.
- Function calls instead of network calls: fast, and no partial failures.
- ACID transactions across the whole domain.
- Easy refactoring across module lines, since the IDE sees everything.
- Scales further than people expect: run many identical copies behind a load balancer, add caching and read replicas. Shopify and Stack Overflow ran very large monoliths for years.

**Weaknesses as it grows**

- Every change redeploys everything, so deploys get riskier and rarer.
- One memory leak or bad query can take down unrelated features.
- You must scale the whole app even if only one part is hot.
- Without discipline the code becomes a “big ball of mud” with no boundaries.
- One technology stack for everything.

**The modular monolith: the underrated middle ground.** Keep one deployable, but split the code into modules aligned with business domains (orders, billing, catalogue). Each module exposes a small public API and owns its own tables. Other modules can’t reach into its internals or query its tables directly. Enforce this with tooling: Spring Modulith or ArchUnit tests in Java, Nx module boundaries or dependency-cruiser in TypeScript.

You get most of the clarity of microservices with none of the network cost. And if a module later needs to become a service, its boundary is already clean, which makes extraction far easier.

## Microservices: benefits and costs

Microservices trade code complexity for operational and distributed-systems complexity. They pay off when many teams need to ship independently, and hurt when a small team adopts them early.

| Benefit | Cost that comes with it |
| --- | --- |
| Teams deploy independently, many times a day | Every team needs CI/CD, monitoring, on-call and infrastructure skills |
| Scale hot services alone | Network calls are slower and can fail partially |
| Fault isolation: one service down, others keep working | Only if you add timeouts, circuit breakers and fallbacks |
| Technology freedom per service | Polyglot sprawl makes hiring and support harder |
| Smaller codebases, easier to understand | The *system* becomes harder to understand; you need tracing |
| Clear data ownership | No cross-service joins or ACID transactions; sagas and eventual consistency |

**Non-negotiable prerequisites before going micro:** automated deployments, centralised logging, metrics and distributed tracing, service discovery, an API gateway, contract testing, and teams that own their services end to end (“you build it, you run it”).

**Anti-patterns to name in an interview**

- **Distributed monolith:** services that must be deployed together or share a database. All of the cost, none of the benefit.
- **Nano-services:** services so small that one feature needs ten network hops.
- **Shared database:** two services writing the same tables. Coupling moves from code into the schema, where it’s harder to see.
- **Chatty synchronous chains:** A → B → C → D in series. Latency adds up and availability multiplies down (four services at 99.9% each give about 99.6%).
- **Shared “common” library holding business logic**, which forces lock-step upgrades.

## Drawing service boundaries

Split by business capability, not by technical layer. A good service owns a whole business concept (its data, rules and API) and can change without coordinating with other teams.

**Domain-driven design in brief**

- **Bounded context:** a boundary within which a term has one meaning. “Product” means something different to the catalogue (description, images), to inventory (stock, location) and to pricing (price rules). Each is a candidate service with its own model.
- **Aggregate:** a cluster of objects changed together in one transaction (an Order with its OrderLines). Keep aggregates inside one service.
- **Context map:** how contexts relate: customer–supplier, shared kernel, anti-corruption layer (a translator protecting your model from a messy upstream one).

**Good vs bad splits**

| Bad split | Why it’s bad | Better |
| --- | --- | --- |
| `UserService`, `DatabaseService`, `EmailService` by layer | Every feature touches all of them | Split by capability: Ordering, Billing, Catalogue |
| Order header and order lines in different services | Can’t update an order atomically | Keep the aggregate together |
| One service per database table | Chatty, anaemic services | One service per bounded context |

**Database per service.** Each service owns its data and others access it only through its API or its events. Read-only copies elsewhere are fine if they’re fed by events. This is what makes independent deployment real.

**Heuristics for a boundary**

- Changes usually stay inside it.
- It maps to one team (the “two-pizza team”).
- It has different scaling, availability or security needs from its neighbours (payments, search).
- It can work, perhaps degraded, when its neighbours are down.

## Migrating: the strangler fig pattern

Never rewrite a working monolith from scratch in one go. Grow new services around it, route traffic to them one capability at a time, and let the old code shrink until it can be removed, the way a strangler fig grows around a tree.

```mermaid
flowchart LR
    C[Clients] --> P[API gateway / routing layer]
    P -->|"/orders/*" moved| O[New Orders service]
    P -->|everything else| M[Monolith]
    O -.->|events or API| M
    O --> ODB[(Orders DB)]
    M --> MDB[(Monolith DB)]
```

**Step by step**

1. **Put a routing layer in front** (API gateway, NGINX, or a proxy route in the monolith). Clients don’t notice.
2. **Pick the first service carefully:** valuable, loosely coupled, and well understood. Notifications or search are common first picks; core billing usually isn’t.
3. **Modularise it inside the monolith first.** Clean its boundary before moving it.
4. **Build the new service** with its own database. Sync data during transition with CDC or dual writes behind the outbox pattern.
5. **Shift traffic gradually:** shadow traffic, then 1%, 10%, 100%, comparing results. Keep an instant rollback.
6. **Delete the old code and tables.** Skipping this step leaves you with two systems to maintain.

**Anti-corruption layer.** When the new service must talk to the monolith, put a translation layer between them so the monolith’s legacy model doesn’t leak into the new design.

**Going back is allowed.** Some teams merge over-split services back together (Amazon Prime Video’s monitoring team publicly described moving a distributed pipeline into a single process and cutting cost substantially). Architecture should follow the current pain.

## Interview playbook and cheat sheet

In interviews, don’t default to drawing 15 microservices. Say what the team size and scale are, propose the simplest structure that fits, and name the trigger that would make you split further. That shows judgement, which is what’s being tested.

**Questions to practise**

- [ ] A startup with 5 engineers wants microservices from day one. What do you advise?
- [ ] How would you break up a 10-year-old monolith? Where do you start?
- [ ] What is a distributed monolith and how do you spot one?
- [ ] How do two services keep data consistent without a shared database?
- [ ] Where would you draw boundaries for a food delivery platform?

**Cheat sheet**

| Situation | Answer |
| --- | --- |
| Small team, new product | Modular monolith |
| Many teams blocked on one deploy | Split by bounded context |
| One component needs 50× scale | Extract that component |
| Cross-service transaction | Saga + outbox |
| Legacy migration | Strangler fig behind a routing layer |
| Shared DB between services | Anti-pattern: give each service its own data |
| Long sync call chains | Async events, or merge the services |

**From your own experience.** You moved from developer to interim lead of 12 at Cedar Gate. If you were involved in deciding service boundaries or how teams split work, that’s a strong Conway’s-law story. Only use it if it actually happened as you’d describe it.
