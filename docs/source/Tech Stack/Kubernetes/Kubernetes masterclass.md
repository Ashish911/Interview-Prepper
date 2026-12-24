# Kubernetes masterclass

Dec 21, 2026 · @Ashish Dongol

Source Document for the Kubernetes Module (Tech Stack → Kubernetes). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Parts 1–9 each have a Topic of their own, in order. The closing “Interview playbook” joins the last Topic, Part 9’s. Its companion, `Kubernetes interview questions (60).md`, is the Module’s other Source Document: the Topics’ Questions draw on it. The playbook’s “Your own story” prompt, if any, stays out of the site.

## How to use this masterclass

Kubernetes is a control system: you declare the state you want (“three replicas of orders-api, version 1.4.2, reachable on port 80”) and controllers work continuously to make the cluster match it — restarting crashed containers, rescheduling pods from dead nodes, rolling out new versions. Every feature below is a resource you declare plus a controller that reconciles it.

It assumes the [Docker masterclass](https://claude.ai/artifact/GLdpkYWXzCqv7aaTEUuQpP). Each part has YAML you can apply to a local cluster, the trap interviewers use, and a “Connects to” line.

### What Kubernetes gives you, and what it doesn’t

| Gives you | Doesn’t give you |
| --- | --- |
| Scheduling containers across many machines | Building images or CI pipelines |
| Self-healing: restarts, rescheduling, replacing failed pods | Application-level resilience (retries, timeouts) |
| Service discovery and load balancing between pods | A database you don’t have to operate carefully |
| Rolling updates and rollbacks | Simplicity: it is a lot of moving parts |
| Horizontal scaling on metrics | Cheapness for one small app (a control plane costs money) |
| Config and secret injection | Strong secret encryption by default |

### A local lab

```bash
kind create cluster --name lab        # Kubernetes in Docker; or minikube, k3d, Docker Desktop's cluster
kubectl get nodes
kubectl create deployment hello --image=nginx --replicas=2
kubectl expose deployment hello --port=80
kubectl port-forward svc/hello 8080:80
```

Kubernetes releases three minor versions a year (v1.36 shipped in April 2026), each supported for about 14 months. Managed services — EKS on AWS, GKE on GCP, AKS on Azure — run the control plane for you and are how most teams use it.

### Is Kubernetes the right tool?

For one or two services, Cloud Run, ECS or a single VM is cheaper and simpler. Kubernetes earns its keep with many services, a platform team, portability needs, or workloads that need its scheduling features. Saying this in an interview shows judgement.

Parts 1, 2, 3 and 5 carry most interview weight.

The companion [Kubernetes interview questions (60)](https://claude.ai/artifact/R258Y3iQcB8sdRyF9VKks4) maps each question to a part here.

## Part 1 — Architecture: control plane, nodes and the reconcile loop

A cluster has a control plane that stores and decides, and worker nodes that run your containers. All communication goes through the API server; no component talks to another directly.

*Diagram: Everything goes through the API server; controllers and kubelets react (cluster architecture · control plane and worker nodes)*

### What happens on `kubectl apply`

1. kubectl sends the Deployment to the **API server**, which authenticates, authorises, validates and stores it in **etcd**.
2. The Deployment **controller** sees a Deployment with no ReplicaSet and creates one; the ReplicaSet controller creates three Pod objects.
3. The **scheduler** sees unscheduled pods and assigns each to a node with enough free resources.
4. The **kubelet** on each chosen node sees its new pod, asks containerd to pull the image and start the containers, and reports status back.
5. If a node dies, its pods are marked lost and the ReplicaSet controller creates replacements, which the scheduler places elsewhere.

### The reconcile loop

Every controller runs the same loop: observe actual state, compare with desired state, act to close the gap, repeat. This is why Kubernetes is declarative: you never say “start a container”; you say “there should be three” and the system keeps it true. Operators extend the same idea to your own resources (a `PostgresCluster`, a `Certificate`).

### Components at a glance

| Component | Runs on | Job |
| --- | --- | --- |
| kube-apiserver | Control plane | REST API, authn/authz, admission, the only door to etcd |
| etcd | Control plane | Consistent key-value store (Raft); losing it loses the cluster state |
| kube-scheduler | Control plane | Assigns pods to nodes by resources, affinity, taints |
| kube-controller-manager | Control plane | Built-in controllers: Deployments, ReplicaSets, Jobs, nodes, endpoints |
| cloud-controller-manager | Control plane | Creates cloud load balancers, routes, volumes |
| kubelet | Every node | Runs and health-checks the pods assigned to its node |
| Container runtime (containerd) | Every node | Pulls images, runs containers |
| kube-proxy / CNI plugin | Every node | Service routing and pod networking |

On EKS and GKE the provider runs the control plane; you see only the API endpoint and your nodes (or no nodes at all with EKS Auto Mode, Fargate or GKE Autopilot).

**Interview trap:** “What happens if the control plane goes down?” — running pods keep running and serving traffic; the kubelets keep containers alive. But nothing new can be scheduled, scaled or healed across nodes, and `kubectl` stops working until it returns.

**Connects to:** practice Q1–Q4 below; bank Q1–6.

## Part 2 — Pods, Deployments and ReplicaSets

A Pod is the smallest unit Kubernetes runs: one or more containers that share a network namespace (one IP, talk over `localhost`) and can share volumes. You almost never create Pods directly; a Deployment creates them through a ReplicaSet and replaces them when they die.

### The hierarchy

Deployment (desired version and replica count) → ReplicaSet (keeps N identical pods for one version) → Pods (ephemeral, get new IPs each time). Labels tie them together: the ReplicaSet owns every pod whose labels match its selector.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders-api
  labels: { app: orders-api }
spec:
  replicas: 3
  selector:
    matchLabels: { app: orders-api }
  strategy:
    type: RollingUpdate
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }   # never drop below 3 ready pods
  template:
    metadata:
      labels: { app: orders-api }
    spec:
      containers:
        - name: api
          image: 123456789012.dkr.ecr.ap-southeast-2.amazonaws.com/orders-api:4f2c9a1
          ports: [{ containerPort: 8080 }]
          resources:
            requests: { cpu: 250m, memory: 512Mi }
            limits: { memory: 512Mi }
          readinessProbe:
            httpGet: { path: /actuator/health/readiness, port: 8080 }
```

### Rolling updates and rollbacks

Changing the pod template (usually the image tag) creates a new ReplicaSet; the Deployment scales it up and the old one down within `maxSurge` and `maxUnavailable`, waiting for each new pod to become ready. A pod that never becomes ready halts the rollout, so a bad version doesn’t take everything down.

```bash
kubectl set image deployment/orders-api api=...orders-api:7b1d3e0
kubectl rollout status deployment/orders-api
kubectl rollout history deployment/orders-api
kubectl rollout undo deployment/orders-api          # back to the previous ReplicaSet
```

Canary and blue-green need extra tooling: Argo Rollouts, Flagger, or traffic splitting with the Gateway API (Part 3).

### Multi-container pods

- **Init containers** run to completion before the app starts (wait for a dependency, run migrations, fetch config).
- **Sidecars** run alongside the app for its whole life (log shipper, proxy). Native sidecars — init containers with `restartPolicy: Always` — start before and stop after the main container.
- Put two containers in one pod only if they must share a lifecycle and network; otherwise use two Deployments.

### Pods are cattle

Pods get a new name and IP on every restart, may be evicted from a node at any time, and lose their filesystem when they go. Keep state outside, and never hard-code a pod’s IP — that is what Services are for.

**Interview trap:** “Why not create pods directly?” — a bare pod isn’t recreated if it dies or its node fails, and has no rolling update or rollback. Controllers (Deployment, StatefulSet, Job) provide that.

**Connects to:** practice Q5–Q9; bank Q7–13.

## Part 3 — Services, Ingress and the Gateway API

Kubernetes networking has three rules: every pod gets its own IP, every pod can reach every other pod without NAT, and a Service gives a changing set of pods one stable virtual IP and DNS name. External traffic enters through a load balancer and a Gateway (or Ingress) that routes by host and path.

*Diagram: Traffic enters through one Gateway; Services give pods a stable name (request path · load balancer, Gateway, Services, pods)*

### Service types

| Type | Reachable from | Use for |
| --- | --- | --- |
| `ClusterIP` (default) | Inside the cluster only | Service-to-service calls |
| `NodePort` | Each node’s IP on a high port (30000–32767) | Rarely directly; building block for load balancers |
| `LoadBalancer` | A cloud load balancer the cloud controller creates | Exposing one service, or the Gateway itself |
| `ExternalName` | DNS alias to an outside name | Pointing at a managed database by a cluster-local name |
| Headless (`clusterIP: None`) | DNS returns each pod’s IP | StatefulSets, client-side load balancing |

```yaml
apiVersion: v1
kind: Service
metadata: { name: orders-api, namespace: shop }
spec:
  selector: { app: orders-api }       # every ready pod with this label is a backend
  ports: [{ port: 80, targetPort: 8080 }]
```

Only pods that pass their **readiness probe** receive traffic. The Service’s backends are tracked in EndpointSlices; kube-proxy (iptables/IPVS/nftables) or an eBPF CNI such as Cilium routes the virtual IP to a pod.

### DNS

CoreDNS gives every Service a name: `orders-api` within the same namespace, `orders-api.shop` from another, `orders-api.shop.svc.cluster.local` in full. This replaces Eureka-style service discovery from the Spring Cloud world.

### Ingress vs Gateway API

**Ingress** is the original HTTP routing resource; it needs an ingress controller and relies on controller-specific annotations for anything advanced. The community ingress-nginx controller was retired in 2026, which pushed many teams to migrate.

**Gateway API** is the successor: role-oriented (platform team owns the `Gateway`, app teams own their `HTTPRoute`s), portable, with header matching and weighted traffic splitting built in.

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: orders, namespace: shop }
spec:
  parentRefs: [{ name: public-gateway, namespace: infra }]
  hostnames: ["api.example.com"]
  rules:
    - matches: [{ path: { type: PathPrefix, value: /orders } }]
      backendRefs:
        - { name: orders-api, port: 80, weight: 90 }
        - { name: orders-api-canary, port: 80, weight: 10 }   # canary by weight
```

On AWS the AWS Load Balancer Controller provisions ALBs; on GKE the GKE Gateway controller provisions Google load balancers.

**Interview trap:** “How does a request reach a pod?” — DNS resolves to the cloud load balancer → Gateway/Ingress controller matches host and path → Service → kube-proxy or the CNI picks a ready pod IP → the container port. Name each hop.

**Connects to:** practice Q10–Q13; bank Q14–20.

## Part 4 — Configuration: ConfigMaps, Secrets and namespaces

The same image runs in every environment; ConfigMaps hold non-sensitive settings, Secrets hold credentials, and namespaces separate teams or environments inside one cluster. Kubernetes Secrets are only base64-encoded by default, so real secret management needs encryption and usually an external store.

### ConfigMaps and Secrets

```yaml
apiVersion: v1
kind: ConfigMap
metadata: { name: orders-config }
data:
  SPRING_PROFILES_ACTIVE: prod
  application.yaml: |
    orders:
      max-items: 50
---
apiVersion: v1
kind: Secret
metadata: { name: orders-db }
type: Opaque
stringData:
  SPRING_DATASOURCE_PASSWORD: change-me      # stored base64-encoded, not encrypted
```

```yaml
# in the Deployment's container spec
envFrom:
  - configMapRef: { name: orders-config }
  - secretRef: { name: orders-db }
volumeMounts:
  - { name: config, mountPath: /config }      # files update in place when the ConfigMap changes
volumes:
  - name: config
    configMap: { name: orders-config }
```

Environment variables are read once at start-up, so changing a ConfigMap doesn’t affect running pods until they restart (`kubectl rollout restart deployment/orders-api`). Mounted files update eventually, but the app must re-read them.

### Handling secrets properly

| Approach | How it works |
| --- | --- |
| Encryption at rest | Turn on etcd encryption with a KMS key (default on EKS and GKE for secrets) |
| RBAC | Few people and service accounts may `get` Secrets |
| External Secrets Operator | Syncs from AWS Secrets Manager / GCP Secret Manager into Kubernetes Secrets |
| Secrets Store CSI driver | Mounts secrets from the cloud store directly as files |
| Workload identity | Pods get cloud IAM roles (EKS Pod Identity / IRSA, GKE Workload Identity), so many credentials aren’t needed at all |
| Sealed Secrets / SOPS | Encrypted secrets that are safe to commit for GitOps |

Never commit plain Secret manifests to git.

### Namespaces

Namespaces scope names, RBAC, resource quotas and network policies. Common layouts: one namespace per team or per app per environment (`shop-dev`, `shop-prod`), with production often in its own cluster. Namespaces are not a hard security boundary between untrusted tenants.

```bash
kubectl create namespace shop
kubectl config set-context --current --namespace=shop
kubectl get all -n shop
```

**Interview trap:** “Are Kubernetes Secrets secure?” — by themselves, not very: base64 is encoding, and anyone who can read Secrets or exec into the pod can see them. Make them acceptable with etcd encryption, tight RBAC and an external secret manager or workload identity.

**Connects to:** practice Q14–Q16; bank Q21–25.

## Part 5 — Health, resources and scheduling

Probes tell Kubernetes when to send traffic and when to restart; resource requests tell the scheduler where a pod fits; limits stop one pod starving its neighbours. Getting these three right prevents most production incidents in a new cluster.

### Probes

| Probe | Question | On failure | Typical Spring Boot endpoint |
| --- | --- | --- | --- |
| `startupProbe` | Has the app finished starting? | Keeps checking; liveness waits until it passes | `/actuator/health/liveness` with a generous threshold |
| `readinessProbe` | Can it take traffic right now? | Removed from Service endpoints, not restarted | `/actuator/health/readiness` |
| `livenessProbe` | Is it stuck beyond recovery? | Container restarted | `/actuator/health/liveness` |

```yaml
startupProbe:
  httpGet: { path: /actuator/health/liveness, port: 8080 }
  periodSeconds: 5
  failureThreshold: 30            # up to 150 s to start
readinessProbe:
  httpGet: { path: /actuator/health/readiness, port: 8080 }
  periodSeconds: 5
livenessProbe:
  httpGet: { path: /actuator/health/liveness, port: 8080 }
  periodSeconds: 10
  failureThreshold: 3
```

The classic mistake: a liveness probe that checks the database. When the database blips, every pod is restarted at once and the outage gets worse. Liveness checks only the process itself; dependencies belong in readiness, if anywhere.

### Requests, limits and QoS

- **Requests** reserve capacity: the scheduler places a pod only on a node with that much unreserved CPU and memory. HPA percentages are relative to requests.
- **Limits** cap usage. Over the memory limit → OOMKilled. Over the CPU limit → throttled (slower, not killed).
- Common practice: set memory request = limit; set a CPU request but often no CPU limit, to avoid needless throttling.

| QoS class | When | Evicted under node pressure |
| --- | --- | --- |
| Guaranteed | Requests = limits for CPU and memory in every container | Last |
| Burstable | Some requests set | Middle |
| BestEffort | Nothing set | First |

### Scheduling controls

| Tool | Effect | Example |
| --- | --- | --- |
| `nodeSelector` / node affinity | Run only on matching nodes | GPU or arm64 nodes |
| Pod anti-affinity | Keep replicas apart | One replica per zone |
| `topologySpreadConstraints` | Spread pods evenly across zones/nodes | Survive a zone outage |
| Taints and tolerations | Nodes repel pods unless tolerated | Dedicated nodes for batch jobs |
| PriorityClass | Higher priority pods can preempt lower ones | Keep critical services scheduled |
| PodDisruptionBudget | Limit voluntary evictions during drains/upgrades | `minAvailable: 2` |

### Shutdown inside Kubernetes

On termination a pod is removed from endpoints and sent SIGTERM at roughly the same time, so a few requests may still arrive. Handle SIGTERM gracefully (Spring Boot `server.shutdown=graceful`, Node per its masterclass Part 6), optionally add a short `preStop` sleep, and keep `terminationGracePeriodSeconds` (default 30) longer than your drain time.

**Interview trap:** “A pod is stuck in `Pending`.” — the scheduler can’t place it: requests larger than any node’s free capacity, a node selector or affinity nothing matches, taints without tolerations, or an unbound PersistentVolumeClaim. `kubectl describe pod` shows the reason in Events.

**Connects to:** practice Q17–Q21; bank Q26–34.

## Part 6 — Scaling: pods, nodes and events

Kubernetes scales on two levels: the Horizontal Pod Autoscaler adds pods when load rises, and a node autoscaler adds machines when pods can’t be scheduled. They work together: HPA creates pending pods; the node autoscaler sees them and adds capacity.

### Horizontal Pod Autoscaler

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: orders-api }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: orders-api }
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource: { name: cpu, target: { type: Utilization, averageUtilization: 70 } }  # % of the CPU request
  behavior:
    scaleDown: { stabilizationWindowSeconds: 300 }   # avoid flapping
```

The HPA needs metrics-server (or a Prometheus adapter for custom metrics such as requests per second or queue depth), and it needs CPU requests set, because utilisation is a percentage of the request.

### The other autoscalers

| Scaler | Scales | Notes |
| --- | --- | --- |
| HPA | Pod count | CPU, memory, custom and external metrics |
| VPA | Pod requests/limits | Recommends or applies right-sizing; don’t combine with HPA on the same metric: they fight, because VPA changes the requests that HPA’s utilisation is measured against |
| KEDA | Pod count, including to zero | Event-driven: SQS, Kafka lag, Pub/Sub, cron; builds on HPA |
| Cluster Autoscaler | Nodes in node groups | Adds nodes for pending pods, removes underused ones |
| Karpenter | Nodes, choosing instance types | Fast, picks cheapest fitting instance, consolidates; default on EKS Auto Mode |
| GKE Autopilot | Nodes are invisible | You pay per pod request; Google manages nodes |

### Scaling well

- Scale on the signal that tracks user pain: queue depth for workers, request rate or latency for APIs; CPU is a decent default for CPU-bound services only.
- Startup time limits how fast you can absorb a spike: slow JVM starts mean higher `minReplicas` or faster start-up (CDS, CRaC, GraalVM native).
- Spread replicas across zones (Part 5) and keep a PodDisruptionBudget so scaling down and node upgrades never take every replica.
- Downstream limits still apply: 20 pods × 10 database connections may exceed what the database accepts.

**Interview trap:** “HPA is configured but never scales.” — usually no CPU requests on the containers (utilisation can’t be computed), metrics-server missing, or the target metric isn’t available. `kubectl describe hpa` shows the reason.

**Connects to:** practice Q22–Q24; bank Q35–40.

## Part 7 — State, storage and other workload types

Deployments suit stateless services. For pods that need a stable identity and their own disk, a run-to-completion task, a cron schedule, or one pod per node, Kubernetes has a dedicated controller.

### Workload types

| Controller | Pods are | Use for |
| --- | --- | --- |
| Deployment | Interchangeable, any name, any node | APIs, web front ends, stateless workers |
| StatefulSet | Ordered, stable names (`db-0`, `db-1`), each with its own volume | Databases, Kafka, Elasticsearch, ZooKeeper |
| DaemonSet | One per node (or per matching node) | Log shippers, monitoring agents, CNI and CSI plugins |
| Job | Run until success, with retries and parallelism | Migrations, batch processing, one-off tasks |
| CronJob | A Job on a schedule | Nightly reports, cleanups |

```yaml
apiVersion: batch/v1
kind: CronJob
metadata: { name: nightly-report }
spec:
  schedule: "0 2 * * *"
  timeZone: Australia/Melbourne
  concurrencyPolicy: Forbid             # don't start if yesterday's run is still going
  jobTemplate:
    spec:
      backoffLimit: 3
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: report
              image: ...reports:2.1.0
              args: ["--date=yesterday"]
```

### Persistent storage

- A **PersistentVolumeClaim (PVC)** asks for storage (“20 GiB, ReadWriteOnce”).
- A **StorageClass** says how to create it (EBS gp3, GCE Persistent Disk balanced) — dynamic provisioning creates a **PersistentVolume** to satisfy the claim.
- Access modes: `ReadWriteOnce` (one node; block disks), `ReadWriteMany` (many nodes; EFS, Filestore, NFS).
- Block volumes are zonal: a pod bound to an EBS volume in one zone can only be rescheduled in that zone.
- StatefulSets use `volumeClaimTemplates`, so each replica keeps its own PVC across restarts.

### Should you run databases in Kubernetes?

You can, with mature operators (CloudNativePG, Strimzi for Kafka), and some teams do it well. For most application teams a managed service — RDS, Aurora, Cloud SQL, MemoryStore, MSK — is cheaper in engineering time: backups, failover, patching and storage durability are someone else’s job.

**Interview trap:** “Deployment vs StatefulSet?” — Deployment pods are interchangeable and share nothing; StatefulSet pods have stable network identities, start and stop in order, and each keeps its own persistent volume when rescheduled.

**Connects to:** practice Q25–Q27; bank Q41–46.

## Part 8 — Security: RBAC, identities, pod security and network policies

A default cluster is permissive: any pod can talk to any other, and containers may run as root. Securing it means controlling who can call the API (RBAC), what each pod’s identity can do (service accounts and cloud IAM), what pods may do on the node (pod security), and which pods may talk to which (network policies).

### RBAC

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: { name: read-pods, namespace: shop }
rules:
  - apiGroups: [""]
    resources: ["pods", "pods/log"]
    verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata: { name: devs-read-pods, namespace: shop }
subjects: [{ kind: Group, name: shop-developers, apiGroup: rbac.authorization.k8s.io }]
roleRef: { kind: Role, name: read-pods, apiGroup: rbac.authorization.k8s.io }
```

Role/RoleBinding are namespaced; ClusterRole/ClusterRoleBinding are cluster-wide. Grant least privilege, avoid `cluster-admin`, and check with `kubectl auth can-i delete pods -n shop --as alice`.

### Workload identity

Every pod runs as a ServiceAccount. Map it to a cloud identity so the pod gets short-lived credentials instead of stored keys: **EKS Pod Identity** (or IRSA) on AWS, **Workload Identity Federation for GKE** on GCP. Then an orders pod can read its S3 bucket and nothing else.

### Pod security

```yaml
securityContext:                      # container level
  runAsNonRoot: true
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities: { drop: ["ALL"] }
  seccompProfile: { type: RuntimeDefault }
```

Pod Security Admission enforces the `baseline` or `restricted` standard per namespace with a label (`pod-security.kubernetes.io/enforce: restricted`). Policy engines such as Kyverno or OPA Gatekeeper add custom rules (only images from our registry, every Deployment has limits).

### Network policies

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: payments-ingress, namespace: shop }
spec:
  podSelector: { matchLabels: { app: payments } }
  policyTypes: [Ingress]
  ingress:
    - from: [{ podSelector: { matchLabels: { app: orders-api } } }]
      ports: [{ port: 8080 }]
```

Once a pod is selected by any policy, everything not explicitly allowed is denied. A common pattern is default-deny per namespace, then allow specific flows. Policies only work if the CNI enforces them (Cilium, Calico, the VPC CNI with network policy enabled, GKE Dataplane V2).

### The rest of the checklist

- Private API endpoint or authorised networks; short-lived kubeconfig credentials via cloud IAM.
- Image scanning and admission control for trusted registries (Docker masterclass, Part 7).
- Upgrade the cluster regularly; minor versions leave support after about 14 months.
- Audit logs on; alert on `exec` into production pods and on RBAC changes.

**Interview trap:** “Two pods in different namespaces — can they talk?” — yes, by default; namespaces don’t isolate network traffic. You need NetworkPolicies and a CNI that enforces them.

**Connects to:** practice Q28–Q30; bank Q47–53.

## Part 9 — Deploying and operating: Helm, Kustomize, GitOps, observability and debugging

In production nobody types `kubectl apply` by hand. Manifests are templated or patched per environment, stored in git, and applied by a GitOps controller that keeps the cluster in sync with the repository — the reconcile loop again, one level up.

### Packaging manifests

| Tool | Approach | Good for |
| --- | --- | --- |
| Plain YAML | One file per resource | Learning, tiny apps |
| Kustomize (built into kubectl) | A base plus per-environment overlays that patch it | Your own services across dev/staging/prod |
| Helm | Templated charts with a `values.yaml`, versioned releases | Installing third-party software (ingress, Prometheus, cert-manager); complex apps |

```bash
kubectl apply -k overlays/prod                  # Kustomize
helm upgrade --install orders ./chart -f values-prod.yaml --namespace shop
```

### GitOps

Argo CD or Flux watches a git repository and applies it to the cluster continuously. CI builds and pushes the image, then commits the new tag to the config repo; the GitOps controller deploys it. Benefits: every change is a reviewed commit, drift is corrected automatically, and rollback is `git revert`.

### Observability

- **Metrics:** Prometheus scraping pods (kube-state-metrics, node-exporter), Grafana dashboards; or the managed versions (Amazon Managed Prometheus, Google Cloud Managed Service for Prometheus).
- **Logs:** apps log JSON to stdout; a DaemonSet (Fluent Bit) ships them to CloudWatch, Cloud Logging, Loki or Elasticsearch.
- **Traces:** OpenTelemetry SDKs plus a collector.
- Alert on symptoms users feel (error rate, latency, saturation), not on every pod restart.

### The debugging playbook

```bash
kubectl get pods -o wide                       # status, restarts, node
kubectl describe pod <pod>                     # Events: scheduling, image pulls, probe failures, OOMKilled
kubectl logs <pod> --previous                  # logs from the crashed container
kubectl get events --sort-by=.lastTimestamp
kubectl exec -it <pod> -- sh
kubectl debug -it <pod> --image=busybox --target=api   # ephemeral debug container for distroless images
kubectl top pods                               # CPU/memory (needs metrics-server)
kubectl get endpointslices -l kubernetes.io/service-name=orders-api   # does the Service have backends?
```

| Symptom | Usual cause |
| --- | --- |
| `ImagePullBackOff` | Wrong image name or tag, or no permission to pull from the registry |
| `CrashLoopBackOff` | App exits on start: bad config, missing secret, failing migration, liveness probe too strict |
| `OOMKilled` | Memory limit too low or a leak; JVM heap not sized to the limit |
| `Pending` | No node fits the requests, affinity or taints; PVC not bound |
| Running but no traffic | Readiness failing, or Service selector doesn’t match pod labels |
| `CreateContainerConfigError` | Referenced ConfigMap or Secret doesn’t exist |

**Connects to:** practice Q31–Q33; bank Q54–60.

## Interview playbook

For developer roles, Kubernetes questions check that you can deploy and debug your own service: write or read a Deployment and Service, explain probes and resources, trace a request, and diagnose a broken pod. Platform roles go deeper into the control plane, networking and security.

- **Explain in loops:** desired state → controller notices → acts → repeats. It answers “how does self-healing work” and “how does a rollout work”.
- **Debugging answers:** always start with `kubectl describe` and events, then logs (`--previous`), then probes, resources and selectors.
- **Judgement:** be ready to say when you would *not* use Kubernetes (one service, small team, tight budget — use Cloud Run or ECS).
- **Your own story:** describe what you have actually run on Kubernetes or ECS and one problem you solved. Use only real experience.

## Practice questions

- Q1. What are the control plane components?

  API server, etcd, scheduler, controller manager, cloud controller manager. (Part 1)
- Q2. What runs on every worker node?

  kubelet, a container runtime (containerd), kube-proxy or an eBPF CNI. (Part 1)
- Q3. Walk through kubectl apply of a Deployment.

  API server validates and stores in etcd → Deployment controller creates a ReplicaSet → ReplicaSet creates pods → scheduler assigns nodes → kubelets start containers. (Part 1)
- Q4. What happens to running apps if the control plane fails?

  They keep running; nothing new is scheduled or healed until it returns. (Part 1)
- Q5. What is a pod, and why can it hold several containers?

  The smallest deployable unit; containers share network and volumes, e.g. app plus sidecar. (Part 2)
- Q6. Deployment vs ReplicaSet?

  A ReplicaSet keeps N identical pods; a Deployment manages ReplicaSets to provide rolling updates and rollbacks. (Part 2)
- Q7. How does a rolling update work? maxSurge vs maxUnavailable?

  New ReplicaSet scaled up, old down; maxSurge = extra pods allowed, maxUnavailable = pods allowed below desired. Waits on readiness. (Part 2)
- Q8. How do you roll back?

  kubectl rollout undo, or revert the commit with GitOps. (Part 2, Part 9)
- Q9. Init container vs sidecar?

  Init runs to completion before the app; sidecar runs alongside for the pod’s life. (Part 2)
- Q10. Why do we need Services?

  Pods are ephemeral with changing IPs; a Service gives a stable IP and DNS name and load-balances to ready pods. (Part 3)
- Q11. ClusterIP vs NodePort vs LoadBalancer?

  Internal only; a port on every node; a cloud load balancer. (Part 3)
- Q12. Ingress vs Gateway API?

  Ingress: older HTTP routing with controller-specific annotations. Gateway API: role-oriented, portable, traffic splitting built in. (Part 3)
- Q13. How does service discovery work in Kubernetes?

  CoreDNS names each Service (name.namespace.svc.cluster.local); EndpointSlices track ready pods. (Part 3)
- Q14. ConfigMap vs Secret?

  Both inject config; Secrets are for sensitive data, are base64 encoded, and get separate RBAC and optional encryption. (Part 4)
- Q15. How do you manage secrets securely?

  etcd encryption, least-privilege RBAC, External Secrets or CSI driver from a cloud secret manager, workload identity. (Part 4)
- Q16. Why didn't my ConfigMap change take effect?

  Env vars are read at start; restart the pods (rollout restart). (Part 4)
- Q17. Liveness vs readiness vs startup probes?

  Liveness restarts stuck containers; readiness controls traffic; startup protects slow starts. (Part 5)
- Q18. Why shouldn't liveness check the database?

  A DB blip would restart every pod at once, worsening the outage. (Part 5)
- Q19. Requests vs limits?

  Requests reserve capacity for scheduling; limits cap usage (memory → OOMKill, CPU → throttle). (Part 5)
- Q20. What are QoS classes?

  Guaranteed, Burstable, BestEffort, based on requests/limits; decides eviction order. (Part 5)
- Q21. How do you spread replicas across zones?

  topologySpreadConstraints or pod anti-affinity, plus a PodDisruptionBudget. (Part 5)
- Q22. How does the HPA work?

  Polls metrics, compares to target (e.g. 70% of CPU request), adjusts replicas between min and max. (Part 6)
- Q23. HPA vs Cluster Autoscaler/Karpenter?

  HPA adds pods; node autoscalers add nodes when pods are pending. (Part 6)
- Q24. How would you scale a queue consumer to zero?

  KEDA on queue length (SQS, Kafka lag, Pub/Sub). (Part 6)
- Q25. Deployment vs StatefulSet?

  Interchangeable pods vs stable identity, ordering and per-pod volumes. (Part 7)
- Q26. What are PV, PVC and StorageClass?

  PVC requests storage; StorageClass defines how to provision; PV is the provisioned volume. (Part 7)
- Q27. When would you use a DaemonSet or a CronJob?

  DaemonSet: one agent per node (logs, monitoring). CronJob: scheduled batch tasks. (Part 7)
- Q28. How does RBAC work?

  Roles list allowed verbs on resources; bindings attach them to users, groups or service accounts, namespaced or cluster-wide. (Part 8)
- Q29. How does a pod get cloud permissions without keys?

  Service account mapped to an IAM role: EKS Pod Identity/IRSA, GKE Workload Identity. (Part 8)
- Q30. Do namespaces isolate network traffic?

  No; use NetworkPolicies with an enforcing CNI. (Part 8)
- Q31. Helm vs Kustomize?

  Helm templates and packages charts with values; Kustomize patches plain YAML with overlays. (Part 9)
- Q32. What is GitOps?

  Git is the source of truth; a controller (Argo CD, Flux) syncs the cluster to it continuously. (Part 9)
- Q33. A pod is in CrashLoopBackOff. What do you do?

  describe for events and exit codes, logs --previous, check config/secrets, probes and memory limits, reproduce with the same image. (Part 9)

## Cheat sheet

| Topic | Remember |
| --- | --- |
| Model | declare desired state; controllers reconcile |
| Hierarchy | Deployment → ReplicaSet → Pods; labels and selectors connect them |
| Networking | Service = stable name; Gateway/Ingress = HTTP routing; DNS `svc.ns.svc.cluster.local` |
| Probes | startup (slow start), readiness (traffic), liveness (restart, no dependencies) |
| Resources | requests for scheduling, memory limit = request, CPU limit optional |
| Scaling | HPA pods, Karpenter/CA nodes, KEDA events |
| State | StatefulSet + PVC, or a managed database |
| Security | RBAC least privilege, workload identity, restricted PSA, default-deny NetworkPolicy |
| Delivery | Kustomize/Helm + Argo CD/Flux |
| Debug | describe → events → logs --previous → exec/debug |
