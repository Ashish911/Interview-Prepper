# System Design Masterclass 11 — Service discovery

Dec 17, 2026 · @Ashish Dongol

Source Document for the Service Discovery Module (System Design → Service Discovery). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: How Service Discovery Works, Registries and Health Checks, Load Balancing and Service Mesh, and Discovery Failure Modes (with the interview playbook).

## The problem

In the cloud, service instances come and go constantly: autoscaling adds them, deploys replace them, failures kill them, and each gets a new IP address. Service discovery is how a caller finds a healthy instance of `payments` right now, without anyone hard-coding addresses.

**What a discovery system must do**

1. **Register:** record each instance and its address when it starts.
2. **Health-check:** notice when an instance is unhealthy and stop sending it traffic.
3. **Deregister:** remove instances that shut down or vanish.
4. **Resolve:** answer “where is `payments`?” quickly, from every caller, at high volume.

**Registration styles**

- **Self-registration:** the instance registers itself on startup and sends heartbeats (Netflix Eureka client, Consul agent API). Simple, but couples the app to the registry.
- **Third-party registration:** the platform registers instances for you. Kubernetes updates Endpoints as pods become ready; ECS registers tasks in AWS Cloud Map or with a load balancer target group. Preferred today, because the app knows nothing about discovery.

**Discovery is often invisible.** On Kubernetes you call `http://payments.prod.svc.cluster.local` and the platform handles the rest. Interviews still ask about it because you need to understand what happens underneath when something breaks.

## Client-side vs server-side discovery

The difference is who picks the instance. In client-side discovery the caller queries the registry and load-balances itself. In server-side discovery the caller hits one stable address, and a load balancer or proxy picks the instance.

```mermaid
flowchart LR
    subgraph Client-side
      A1[Orders] -->|1. lookup payments| R1[(Registry)]
      A1 -->|2. call chosen instance| P1[payments #2]
    end
    subgraph Server-side
      A2[Orders] -->|call payments.internal| LB[Load balancer / proxy]
      LB --> P2[payments #1]
      LB --> P3[payments #2]
      LB -.->|watches| R2[(Registry)]
    end
```

|  | Client-side | Server-side |
| --- | --- | --- |
| Examples | Eureka + Spring Cloud LoadBalancer, gRPC client balancing | AWS ALB/NLB, Kubernetes Service (kube-proxy), Envoy |
| Extra network hop | No | Yes (usually small) |
| Smart balancing (least-loaded, zone-aware) | Yes, in the client | Yes, in the balancer |
| Client complexity | Each language needs a discovery library | Clients just use a hostname |
| Single point of failure | Registry (clients usually cache) | The balancer (made redundant by the platform) |

**DNS-based discovery** sits in between: the name resolves to instance IPs (Kubernetes headless services, AWS Cloud Map, Consul DNS). It works with any client, but DNS caching can keep stale IPs alive, and DNS gives little control over load balancing.

**The modern default** is server-side via the platform (a Kubernetes Service or an AWS load balancer), or a service mesh sidecar, which gives the smart balancing of client-side discovery without putting any discovery code in your app.

## Registries and health checks

The registry is the source of truth for “what’s running where”. Because every call depends on it, it must be highly available. Registries are usually built on consensus (Raft) clusters of 3 or 5 nodes, and clients cache results so a registry blip doesn’t stop traffic.

| Registry | Model | Notes |
| --- | --- | --- |
| Kubernetes (etcd + Endpoints/EndpointSlices + CoreDNS) | Platform-managed | Pods register when their readiness probe passes; Services give stable virtual IPs and DNS names |
| AWS Cloud Map | Managed | DNS or API discovery for ECS, EKS, Lambda; integrates with App Mesh/ECS Service Connect |
| HashiCorp Consul | CP (Raft), agent per node | Health checks, DNS and HTTP interfaces, key–value config, service mesh |
| Netflix Eureka | AP, peer replication | Favours availability; clients cache the registry; common in older Spring Cloud stacks |
| etcd / ZooKeeper | Consensus key–value stores | Building blocks for custom discovery and leader election |

**AP vs CP registries.** A CP registry (Consul, etcd) refuses updates without a quorum, so data is never inconsistent but may be unavailable during a partition. An AP registry (Eureka) keeps answering with possibly stale data. For discovery, slightly stale is usually better than nothing, which is why clients cache.

**Health checks done right**

- **Liveness:** “is the process stuck?” Failing it restarts the instance. Keep it trivial.
- **Readiness:** “can it take traffic now?” Failing it removes the instance from rotation without killing it, for example during warm-up or while it drains connections before shutdown.
- **Startup probes** for slow-starting JVM apps, so liveness doesn’t kill them mid-boot.
- Don’t make readiness depend on every downstream service. If the database blips, every instance would go unready at once and you’d turn a partial outage into a total one.

**Graceful shutdown.** On SIGTERM: fail readiness, wait for the load balancer to stop sending traffic, finish in-flight requests, then exit. Spring Boot supports this with `server.shutdown=graceful`.

## Load balancing and service mesh

Once you know the healthy instances, you still have to choose one for each request. The balancing algorithm matters more than people think, especially when instances or requests vary in cost.

**Algorithms**

| Algorithm | How | Good for |
| --- | --- | --- |
| Round robin | Next instance in turn | Uniform requests and instances |
| Weighted round robin | More traffic to bigger instances | Mixed instance sizes, canaries |
| Least connections / least outstanding requests | Instance with fewest in-flight requests | Variable request cost (ALB supports least outstanding requests) |
| Power of two choices | Pick two at random, send to the less loaded | Near-optimal with little coordination (Envoy, many proxies) |
| Consistent hashing | Same key → same instance | Cache affinity, sticky state |
| Zone-aware | Prefer instances in the caller’s AZ | Lower latency and cross-AZ data transfer cost |

**Layer 4 vs layer 7.** L4 (NLB, kube-proxy) balances TCP connections and can’t see HTTP. L7 (ALB, Envoy, NGINX) sees requests, so it can route by path or header, retry, and balance each HTTP/2 or gRPC request separately. gRPC needs L7 or client-side balancing, since L4 pins a long-lived connection to one backend.

**Service mesh.** A sidecar proxy (Envoy in Istio, linkerd2-proxy in Linkerd) or a node-level proxy sits next to every service. A control plane pushes it the live list of endpoints and policies. You get, without code changes:

- Discovery and L7 load balancing for every call.
- mTLS between services, with automatic certificate rotation.
- Retries, timeouts, circuit breaking and outlier ejection.
- Traffic splitting for canaries.
- Uniform metrics and traces.

The cost is extra latency per hop (usually around a millisecond), more moving parts, and a steep learning curve. Worth it with dozens of services; overkill with five.

## Failure modes

Discovery failures are sneaky: everything looks healthy, yet traffic goes to the wrong place or nowhere. These are the ones to know.

| Failure | What happens | Defence |
| --- | --- | --- |
| Stale DNS / cached endpoints | Calls go to terminated instances for minutes | Short TTLs, honour them (JVM `networkaddress.cache.ttl`), retry on connection errors |
| Registry outage | New instances can’t register; lookups fail | Consensus cluster across AZs; clients keep the last known list |
| Too-eager health checks | Every instance marked unhealthy during a shared dependency blip | Shallow readiness checks; “fail open” when all instances look unhealthy (Envoy panic threshold) |
| Deploy without draining | In-flight requests cut off with 502s | Graceful shutdown, deregistration delay on the target group |
| Zombie instances | Network-partitioned instance still registered | Heartbeat TTLs, outlier detection on real traffic errors |
| Thundering herd on new instance | A cold JVM gets full traffic and times out | Slow start / warm-up in the balancer (ALB slow start mode) |
| Cross-AZ imbalance | One AZ overloaded after a failure | Zone-aware balancing with spill-over |

**Outlier detection** complements health checks. The proxy watches real responses and temporarily ejects an instance returning lots of 5xx errors, even if its health endpoint says “OK”.

## Interview playbook and cheat sheet

When services call each other in your design, spend one sentence on discovery: “Services run on EKS, so callers use Kubernetes Service DNS; readiness probes gate traffic, and Envoy sidecars handle mTLS, retries and outlier ejection.”

**Questions to practise**

- [ ] How does a request from Orders find a healthy Payments instance on Kubernetes? Walk through each component.
- [ ] Client-side vs server-side discovery: trade-offs?
- [ ] Why might gRPC traffic all land on one pod, and how do you fix it?
- [ ] Liveness vs readiness: what goes wrong if you mix them up?
- [ ] When is a service mesh worth it?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Discovery on Kubernetes | Service + DNS; EndpointSlices updated on readiness |
| Discovery on ECS / Lambda | Load balancer target groups, Cloud Map, ECS Service Connect |
| Non-container or hybrid | Consul |
| Smart balancing for gRPC | L7 proxy, mesh, or client-side |
| Zero-downtime deploys | Readiness gating, graceful shutdown, draining |
| mTLS + retries without code | Service mesh |
| Bad instance passing health checks | Outlier detection |
