# Kubernetes interview questions (60)

Dec 21, 2026 · @Ashish Dongol

Source Document for the Questions of the Kubernetes Module (Tech Stack → Kubernetes), beside `Kubernetes masterclass.md` (ADR-0001). Each Topic’s Questions draw on the range its masterclass part names.

## How to use this bank

60 Kubernetes questions tagged **B**, **I** or **A**, each ending with the [Kubernetes masterclass](https://claude.ai/artifact/Tg5ZTkuEeynepZKfjqsuLF) part that answers it. Q1–6 cover Part 1, Q7–13 Part 2, Q14–20 Part 3, Q21–25 Part 4, Q26–34 Part 5, Q35–40 Part 6, Q41–46 Part 7, Q47–53 Part 8, Q54–60 Part 9.

## Architecture, workloads and networking (Q1–20)

- Q1 · B · What problem does Kubernetes solve?

  Running containers across many machines with scheduling, self-healing, scaling, service discovery and rolling updates, driven by declared desired state. → Intro, Part 1
- Q2 · B · Name the control plane components.

  API server, etcd, scheduler, controller manager, cloud controller manager. → Part 1
- Q3 · B · What runs on a worker node?

  kubelet, container runtime (containerd), kube-proxy or an eBPF CNI. → Part 1
- Q4 · I · What is the reconcile loop?

  Controllers repeatedly compare desired with actual state and act to close the gap. → Part 1
- Q5 · I · What happens step by step after kubectl apply of a Deployment?

  API server stores it → Deployment controller makes a ReplicaSet → pods created → scheduler binds nodes → kubelets start containers. → Part 1
- Q6 · I · What is etcd and why does it matter?

  The consistent key-value store holding all cluster state; managed services back it up for you. → Part 1
- Q7 · B · What is a pod?

  One or more containers sharing network and volumes; the smallest schedulable unit. → Part 2
- Q8 · B · Deployment vs ReplicaSet vs Pod?

  Deployment manages ReplicaSets for rollouts; a ReplicaSet keeps N pods; pods run containers. → Part 2
- Q9 · B · How do labels and selectors work?

  Key-value tags on objects; selectors pick the objects a controller or Service manages. → Part 2
- Q10 · I · Explain maxSurge and maxUnavailable.

  How many extra pods may be created and how many may be unavailable during a rolling update. → Part 2
- Q11 · I · How do you do canary or blue-green deployments?

  Argo Rollouts or Flagger, or weighted routes with the Gateway API. → Parts 2, 3
- Q12 · I · Init containers vs sidecars?

  Init runs to completion first; sidecars run alongside (native sidecars use restartPolicy: Always on an init container). → Part 2
- Q13 · I · How do you roll back?

  kubectl rollout undo, or git revert with GitOps. → Parts 2, 9
- Q14 · B · What is a Service?

  A stable virtual IP and DNS name load-balancing to ready pods matching a selector. → Part 3
- Q15 · B · ClusterIP vs NodePort vs LoadBalancer vs headless?

  Internal; node ports; cloud load balancer; DNS returns pod IPs directly. → Part 3
- Q16 · I · How does DNS work for Services?

  CoreDNS: name, name.namespace, name.namespace.svc.cluster.local. → Part 3
- Q17 · I · Ingress vs Gateway API?

  Ingress: older, annotation-heavy. Gateway API: role-oriented, portable, traffic splitting built in; the community ingress-nginx controller was retired in 2026. → Part 3
- Q18 · I · What are the Kubernetes networking rules?

  Every pod has an IP, pods reach each other without NAT, Services give stable names. → Part 3
- Q19 · I · What is a CNI plugin?

  The component wiring pod networking (VPC CNI, Cilium, Calico); some also enforce network policies. → Parts 3, 8
- Q20 · A · Trace a request from the internet to a container.

  DNS → cloud LB → Gateway/Ingress controller → Service → kube-proxy/CNI picks a ready pod → container port. → Part 3

## Configuration, health, resources and scaling (Q21–40)

- Q21 · B · ConfigMap vs Secret?

  Non-sensitive vs sensitive config; Secrets are base64-encoded with separate RBAC and optional encryption. → Part 4
- Q22 · I · Env vars vs mounted files for config?

  Env vars are read at start and need a restart to change; mounted files update in place but the app must reload them. → Part 4
- Q23 · I · Are Kubernetes Secrets secure by default?

  No; add etcd encryption, tight RBAC, an external secret manager or workload identity. → Part 4
- Q24 · I · How do External Secrets Operator and the Secrets Store CSI driver differ?

  ESO syncs cloud secrets into Kubernetes Secrets; the CSI driver mounts them directly as files. → Part 4
- Q25 · B · What are namespaces for?

  Scoping names, RBAC, quotas and policies per team or environment; not a hard security boundary. → Part 4
- Q26 · B · Liveness vs readiness vs startup probes?

  Restart stuck containers; control traffic; protect slow starts. → Part 5
- Q27 · I · Why shouldn't liveness check dependencies?

  A database blip would restart every pod at once. → Part 5
- Q28 · B · Requests vs limits?

  Requests reserve capacity for scheduling; limits cap usage. → Part 5
- Q29 · I · What happens over a memory limit vs a CPU limit?

  Memory: OOMKilled. CPU: throttled. → Part 5
- Q30 · I · What are QoS classes?

  Guaranteed, Burstable, BestEffort; they set eviction order under node pressure. → Part 5
- Q31 · I · Taints and tolerations vs node affinity?

  Taints repel pods unless tolerated; affinity attracts pods to matching nodes. → Part 5
- Q32 · I · How do you spread replicas across zones?

  topologySpreadConstraints or anti-affinity, plus a PodDisruptionBudget. → Part 5
- Q33 · I · What is a PodDisruptionBudget?

  A limit on voluntary evictions (drains, upgrades) so enough replicas stay up. → Part 5
- Q34 · A · Why might requests fail briefly during pod termination?

  Endpoint removal and SIGTERM happen concurrently; handle SIGTERM gracefully and add a short preStop delay. → Part 5
- Q35 · B · How does the HPA work?

  Compares a metric (e.g. CPU % of requests) to a target and adjusts replicas between min and max. → Part 6
- Q36 · I · Why might an HPA never scale?

  No CPU requests, metrics-server missing, or the metric unavailable. → Part 6
- Q37 · I · HPA vs VPA?

  HPA changes replica count; VPA changes pod requests/limits. → Part 6
- Q38 · I · Cluster Autoscaler vs Karpenter?

  CA scales node groups; Karpenter provisions right-sized instances directly and consolidates. → Part 6
- Q39 · I · What is KEDA?

  Event-driven autoscaling from sources like SQS or Kafka lag, including to zero. → Part 6
- Q40 · A · Scaling to 20 pods broke the database. Why?

  Each pod’s connection pool multiplied past the database limit; size pools or add a proxy. → Part 6

## State, security, delivery and debugging (Q41–60)

- Q41 · B · Deployment vs StatefulSet?

  Interchangeable pods vs stable names, ordering and per-pod volumes. → Part 7
- Q42 · B · What are DaemonSets, Jobs and CronJobs?

  One pod per node; run-to-completion tasks; scheduled Jobs. → Part 7
- Q43 · I · Explain PV, PVC and StorageClass.

  A claim requests storage, a class says how to provision it, the PV is the result. → Part 7
- Q44 · I · ReadWriteOnce vs ReadWriteMany?

  One node (block disks like EBS) vs many nodes (EFS, Filestore). → Part 7
- Q45 · I · Why can a pod with an EBS volume get stuck Pending?

  Block volumes are zonal; the pod can only run in the volume’s zone. → Part 7
- Q46 · A · Should you run databases on Kubernetes?

  Possible with mature operators; most app teams choose managed databases to avoid operating backups and failover. → Part 7
- Q47 · B · Role vs ClusterRole and their bindings?

  Namespaced vs cluster-wide permissions; bindings attach them to users, groups or service accounts. → Part 8
- Q48 · I · What is a service account?

  The identity a pod runs as for API access, mappable to cloud IAM. → Part 8
- Q49 · I · How do pods get AWS or GCP permissions without keys?

  EKS Pod Identity/IRSA or GKE Workload Identity Federation. → Part 8
- Q50 · I · What does a restricted securityContext include?

  runAsNonRoot, no privilege escalation, read-only root fs, drop all capabilities, RuntimeDefault seccomp. → Part 8
- Q51 · I · What is Pod Security Admission?

  Namespace labels enforcing privileged, baseline or restricted pod standards. → Part 8
- Q52 · I · How do network policies work?

  Once a pod is selected, only explicitly allowed traffic passes; needs an enforcing CNI. → Part 8
- Q53 · A · What do Kyverno or OPA Gatekeeper add?

  Custom admission policies: trusted registries, required limits, banned settings. → Part 8
- Q54 · B · Helm vs Kustomize?

  Templated charts with values vs overlays patching plain YAML. → Part 9
- Q55 · I · What is GitOps?

  Git is the source of truth; Argo CD or Flux syncs the cluster to it and corrects drift. → Part 9
- Q56 · I · How do you observe a cluster?

  Prometheus/Grafana metrics, logs shipped by a DaemonSet, OpenTelemetry traces, alerts on user-facing symptoms. → Part 9
- Q57 · B · A pod is in CrashLoopBackOff. First steps?

  describe for events and exit code, logs --previous, then config, secrets, probes and memory. → Part 9
- Q58 · I · ImagePullBackOff?

  Wrong image name/tag or missing registry permissions. → Part 9
- Q59 · I · A Service has no traffic reaching pods. Why?

  Selector doesn’t match pod labels, readiness failing, or wrong targetPort; check EndpointSlices. → Parts 3, 9
- Q60 · A · When would you not choose Kubernetes?

  Few services, small team, tight budget: Cloud Run, ECS or a single VM are simpler and cheaper. → Intro
