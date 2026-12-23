import type { ModuleDesign } from '../design'

/**
 * What docs/Design ("Interview-Prepper") adds to each System Design Module
 * beyond its Source Documents: the playable scene that heads its page, the
 * Design Interviews that use it, which Step's picture goes on each Topic's
 * card, and the Steps that open a playable scene as well as their diagram.
 * Generated from the design's lesson data, so the next design drop diffs
 * cleanly. Scaling keeps its own designed Topic scenes.
 */
export const SYSTEM_DESIGN: Readonly<Record<string, ModuleDesign>> = {
  // Scaling has its own designed pages; the design gives it a scene only for its card.
  scaling: { scene: 'scale', topics: {} },
  'load-balancing': {
    scene: 'lb',
    topicBanks: true,
    topics: {
      'what-a-load-balancer-does': {
        card: 'request-path',
        tryIt: {
          'front-door': { module: 'lb', set: {} },
          'health': { module: 'lb', set: { dead: true } },
        },
      },
      'layer-4-vs-layer-7': {
        card: 'fixed-ips',
        tryIt: {
          'l7-routing': { module: 'lb', set: { l7: true } },
        },
      },
      'load-balancing-algorithms': {
        card: 'round-robin',
        tryIt: {
          'round-robin': { module: 'lb', set: { how: 'turns', slow: true } },
          'least-outstanding': { module: 'lb', set: { how: 'busy', slow: true } },
        },
      },
      'health-checks-and-deploys': { card: 'deep-check' },
    },
  },
  'databases': {
    scene: 'db',
    topicBanks: true,
    usedIn: ['sharding', 'unique-ids', 'search-autocomplete', 'multi-region'],
    topics: {
      'database-scaling-ladder': {
        card: 'breaks-first',
        tryIt: {
          'ladder': { scaling: 'database', step: 1 },
          'replication': { module: 'db', set: { how: 'copy' } },
          'sharding': { module: 'db', set: { how: 'shard' } },
        },
      },
      'indexes-and-connection-pools': {
        card: 'two-layers',
        tryIt: {
          'b-tree': { module: 'db', set: { how: 'scan' } },
          'n-plus-one': { scaling: 'database', step: 3 },
          'pool-trap': { scaling: 'database', step: 4 },
        },
      },
      'database-caching-and-replication': {
        card: 'quorums',
        tryIt: {
          'sync-async': { module: 'db', set: { how: 'copy', w: true, wait: true } },
          'lag': { scaling: 'database', step: 6 },
        },
      },
      'partitioning-and-sharding': {
        card: 'scatter-gather',
        tryIt: {
          'shard-key': { scaling: 'database', step: 7 },
          'rebalancing': { scaling: 'database', step: 9 },
        },
      },
      'consistency-and-choosing-a-store': { card: 'polyglot' },
      'transactions-across-services': {
        card: 'outbox-flow',
        tryIt: {
          'dual-write': { scaling: 'caching', step: 8 },
        },
      },
    },
  },
  'caching': {
    scene: 'cache',
    topicBanks: true,
    usedIn: ['url-shortener', 'url-shortener-launch-day', 'game-leaderboard', 'rate-limiter'],
    topics: {
      'caching-fundamentals': {
        card: 'layers',
        tryIt: {
          'hit': { module: 'cache', set: { log: 'ABA' } },
          'miss': { module: 'cache', set: { log: 'ABC' } },
          'hit-ratio': { scaling: 'caching', step: 1 },
          'layers': { scaling: 'caching', step: 2 },
        },
      },
      'caching-strategies': { card: 'cache-aside' },
      'eviction-policies': { card: 'memory-runs-out' },
      'cache-invalidation': {
        card: 'update-on-write',
        tryIt: {
          'two-copies': { module: 'cache', set: { log: 'ABCB', old: true } },
        },
      },
      'cache-failure-modes': {
        card: 'hot-key-fixes',
        tryIt: {
          'stampede': { scaling: 'caching', step: 3, setup: { w: 'st', fix: false } },
          'coalescing': { scaling: 'caching', step: 3, setup: { w: 'st', fix: true } },
          'penetration': { scaling: 'caching', step: 3, setup: { w: 'pe', fix: false } },
          'penetration-fixes': { scaling: 'caching', step: 3, setup: { w: 'pe', fix: true } },
        },
      },
      'redis-fundamentals': { card: 'why-fast' },
      'redis-persistence-and-scaling': { card: 'replication' },
      'spring-boot-caching': { card: 'through-the-proxy' },
      'http-cdn-frontend-caching': {
        card: 'cdn',
        tryIt: {
          'cdn': { module: 'cdn', set: { edge: true } },
        },
      },
      'caching-in-system-design': { card: 'right-question' },
    },
  },
  'cdn': {
    scene: 'cdn',
    topicBanks: true,
    usedIn: ['video-streaming', 'url-shortener-launch-day', 'pastebin'],
    topics: {
      'how-a-cdn-works': {
        card: 'tiers',
        tryIt: {
          'what-a-cdn-is': { module: 'cdn', set: { edge: true } },
          'distance': { module: 'cdn', set: { edge: false } },
        },
      },
      'cdn-cache-keys-and-headers': {
        card: 'key-hygiene',
        tryIt: {
          'key-hygiene': { module: 'cdn', set: { edge: true, clean: false } },
        },
      },
      'cdn-invalidation': { card: 'never-invalidate' },
      'cdn-security-and-edge-compute': {
        card: 'locked-origin',
        tryIt: {
          'edge-blocks': { module: 'cdn', set: { edge: true, atk: true } },
        },
      },
    },
  },
  'cap-theorem': {
    scene: 'cap',
    topicBanks: true,
    usedIn: ['ticket-flash-sale', 'hotel-booking', 'file-sync'],
    topics: {
      'cap-theorem': {
        card: 'core-idea',
        tryIt: {
          'partition': { module: 'cap', set: { cut: true } },
          'choose-c': { module: 'cap', set: { cut: true, side: 'cp' } },
          'choose-a': { module: 'cap', set: { cut: true, side: 'ap' } },
        },
      },
      'cp-and-ap-in-real-systems': { card: 'quorum-overlap' },
      'pacelc-and-consistency': {
        card: 'read-your-writes',
        tryIt: {
          'latency-cost': { module: 'cap', set: { cut: false, all: true } },
        },
      },
      'designing-with-cap': { card: 'sharded-counter' },
    },
  },
  'monolith-vs-microservices': {
    scene: 'mono',
    topicBanks: true,
    topics: {
      'architecture-spectrum': {
        card: 'strengths',
        tryIt: {
          'strengths': { module: 'mono', set: { out: 0 } },
          'weaknesses': { module: 'mono', set: { out: 0, die: true } },
        },
      },
      'microservices-trade-offs': {
        card: 'chatty-chain',
        tryIt: {
          'distributed-monolith': { module: 'mono', set: { out: 6, one: true } },
          'chatty-chain': { module: 'mono', set: { out: 6 } },
        },
      },
      'service-boundaries': {
        card: 'bounded-context',
        tryIt: {
          'database-per-service': { module: 'mono', set: { out: 6, one: false } },
        },
      },
      'strangler-fig': {
        card: 'shift',
        tryIt: {
          'shift': { module: 'mono', set: { out: 3 } },
        },
      },
    },
  },
  'service-discovery': {
    scene: 'disc',
    topicBanks: true,
    usedIn: ['chat-messaging', 'job-scheduler'],
    topics: {
      'how-discovery-works': {
        card: 'client-side',
        tryIt: {
          'client-side': { module: 'disc', set: { who: 'own' } },
          'server-side': { module: 'disc', set: { who: 'lb' } },
        },
      },
      'registries-and-health-checks': {
        card: 'shutdown',
        tryIt: {
          'registry': { module: 'disc', set: {} },
        },
      },
      'balancing-and-mesh': { card: 'l7-fix' },
      'discovery-failure-modes': {
        card: 'outlier',
        tryIt: {
          'stale': { module: 'disc', set: { old: true, up: [1,0,0,1,1,0], reg: [1,0,0,1,1,0] } },
          'outlier': { module: 'disc', set: { up: [1,0,1,0,0,0], reg: [1,1,1,0,0,0] } },
        },
      },
    },
  },
  'api-communication': {
    scene: 'api',
    topicBanks: true,
    usedIn: ['social-news-feed', 'ride-sharing', 'url-shortener'],
    topics: {
      'rest-apis': {
        card: 'if-match',
        tryIt: {
          'three-styles': { module: 'api', set: { how: 'rest' } },
        },
      },
      'rpc-and-grpc': {
        card: 'l7-balancing',
        tryIt: {
          'rpc': { module: 'api', set: { how: 'grpc', rtt: 5 } },
        },
      },
      'graphql': {
        card: 'dataloader',
        tryIt: {
          'n-plus-one': { module: 'api', set: { how: 'gql', n1: true } },
          'dataloader': { module: 'api', set: { how: 'gql', n1: false } },
        },
      },
      'choosing-and-running-apis': { card: 'hybrid' },
    },
  },
  'message-queues': {
    scene: 'queue',
    topicBanks: true,
    usedIn: ['notifications', 'job-scheduler', 'ticket-flash-sale'],
    topics: {
      'how-message-queues-work': {
        card: 'redelivery',
        tryIt: {
          'buffer': { module: 'queue', set: { into: 10, w: 2 } },
          'load-levelling': { module: 'queue', set: { into: 20, w: 1 } },
          'redelivery': { module: 'queue', set: { into: 10, w: 2, crash: true } },
        },
      },
      'delivery-and-ordering': {
        card: 'per-key',
        tryIt: {
          'guarantees': { scaling: 'caching', step: 6 },
        },
      },
      'queue-failures-and-choices': {
        card: 'dlq',
        tryIt: {
          'dlq': { module: 'queue', set: { into: 10, w: 2, bad: true, dlq: true } },
        },
      },
    },
  },
  'events-pub-sub': {
    scene: 'pubsub',
    topicBanks: true,
    usedIn: ['package-tracking', 'social-news-feed', 'live-stream-chat'],
    topics: {
      'events-and-pub-sub': {
        card: 'why-pubsub',
        tryIt: {
          'why-pubsub': { module: 'pubsub', set: { ev: true } },
        },
      },
      'event-driven-patterns': {
        card: 'cqrs',
        tryIt: {
          'notification': { module: 'pubsub', set: { ev: true, thin: true } },
          'state-transfer': { module: 'pubsub', set: { ev: true, thin: false } },
        },
      },
      'event-design-and-hard-problems': { card: 'out-of-order' },
    },
  },
  'batch-and-stream': {
    scene: 'batch',
    topicBanks: true,
    usedIn: ['package-tracking', 'metrics-pipeline', 'url-shortener'],
    topics: {
      'batch-processing': { card: 'mapreduce' },
      'stream-processing': {
        card: 'watermarks',
        tryIt: {
          'watermarks': { module: 'batch', set: { how: 'stream', w: 3, wait: 2 } },
        },
      },
      'pipeline-architectures': {
        card: 'lambda',
        tryIt: {
          'lambda': { module: 'batch', set: { how: 'both', w: 3, wait: 0 } },
        },
      },
    },
  },
  'real-time': {
    scene: 'rt',
    topicBanks: true,
    usedIn: ['chat-messaging', 'live-stream-chat', 'new-years-countdown'],
    topics: {
      'real-time-techniques': {
        card: 'speak-first',
        tryIt: {
          'short-polling': { module: 'rt', set: { how: 'poll' } },
          'sse': { module: 'rt', set: { how: 'sse' } },
          'websocket': { module: 'rt', set: { how: 'ws' } },
        },
      },
      'scaling-connections': {
        card: 'backplane',
        tryIt: {
          'backplane': { module: 'rt', set: { how: 'ws', n: 100, two: true, bus: true } },
        },
      },
      'fan-out-and-reliability': { card: 'persist-then-push' },
    },
  },
  'serverless': {
    scene: 'less',
    topicBanks: true,
    topics: {
      'what-serverless-means': { card: 'sync' },
      'how-lambda-scales': {
        card: 'environments',
        tryIt: {
          'environments': { module: 'less', set: { rps: 1000 } },
          'cold-starts': { module: 'less', set: { rps: 5000, ms: 200, jump: true } },
        },
      },
      'serverless-vs-containers': {
        card: 'cost-crossover',
        tryIt: {
          'cost-crossover': { module: 'less', set: { rps: 4750, ms: 200 } },
        },
      },
      'serverless-patterns-and-pitfalls': {
        card: 'load-levelling',
        tryIt: {
          'db-connections': { module: 'less', set: { rps: 3000, ms: 200, db: true } },
        },
      },
    },
  },
  'failover': {
    scene: 'fail',
    topicBanks: true,
    usedIn: ['multi-region', 'famous-outages'],
    topics: {
      'availability-and-nines': {
        card: 'parallel',
        tryIt: {
          'redundancy-failover': { module: 'fail', set: { st: 'act', down: true } },
        },
      },
      'redundancy-and-failover': {
        card: 'detect-decide-redirect',
        tryIt: {
          'split-brain': { module: 'fail', set: { st: 'warm', split: true } },
          'fencing': { module: 'fail', set: { st: 'warm', split: true, q: true } },
        },
      },
      'multi-az-and-multi-region': {
        card: 'multi-az',
        tryIt: {
          'dr-strategies': { module: 'fail', set: { st: 'pilot', down: true } },
        },
      },
      'failover-pitfalls-and-testing': { card: 'cascade' },
    },
  },
  'rate-limiting': {
    scene: 'rate',
    topicBanks: true,
    usedIn: ['rate-limiter', 'serving-an-ai-app', 'url-shortener-launch-day'],
    topics: {
      'rate-limiting-algorithms': {
        card: 'fixed-window',
        tryIt: {
          'token-bucket': { module: 'rate', set: { how: 'token' } },
          'empty-bucket': { module: 'rate', set: { log: [["s",14]], how: 'token' } },
          'fixed-window': { module: 'rate', set: { log: [["w",9],["s",10],["w",1],["s",10]], how: 'fixed' } },
        },
      },
      'where-and-how-to-rate-limit': {
        card: 'race',
        tryIt: {
          'central-store': { module: 'rate', set: { log: [["s",10]], srv: 3, how: 'token' } },
        },
      },
      'designing-a-rate-limiter': { card: 'request-flow' },
    },
  },
  'timeouts-and-retries': {
    scene: 'retry',
    topicBanks: true,
    usedIn: ['payments', 'job-scheduler', 'notifications'],
    topics: {
      'timeouts': {
        card: 'cascade',
        tryIt: {
          'cascade': { module: 'retry', set: { lat: 4, to: 0 } },
        },
      },
      'retries-and-idempotency': {
        card: 'amplification',
        tryIt: {
          'amplification': { module: 'retry', set: { lat: 3, to: 2, re: 3 } },
        },
      },
      'circuit-breakers-and-bulkheads': {
        card: 'one-sentence',
        tryIt: {
          'open': { module: 'retry', set: { lat: 4, to: 2, re: 3, br: true } },
        },
      },
    },
  },
  'observability': {
    scene: 'obs',
    topicBanks: true,
    usedIn: ['metrics-pipeline', 'url-shortener-launch-day', 'design-review'],
    topics: {
      'observability-and-logs': {
        card: 'incident',
        tryIt: {
          'incident': { module: 'obs', set: { v: 'metrics', slow: 3600 } },
        },
      },
      'metrics': {
        card: 'types',
        tryIt: {
          'percentiles': { module: 'obs', set: { v: 'metrics' } },
        },
      },
      'distributed-tracing': {
        card: 'propagation',
        tryIt: {
          'trace-span': { module: 'obs', set: { v: 'trace' } },
        },
      },
      'slos-and-alerting': { card: 'pipeline' },
    },
  },
  'authentication': {
    scene: 'authn',
    topicBanks: true,
    topics: {
      'passwords-and-mfa': {
        card: 'passkeys',
        tryIt: {
          'mfa': { module: 'authn', set: { how: 'otp', atk: 'phish' } },
          'passkeys': { module: 'authn', set: { how: 'pk', atk: 'phish' } },
        },
      },
      'sessions-and-tokens': { card: 'refresh' },
      'oauth-and-oidc': { card: 'code-flow' },
      'service-to-service-auth': { card: 'edge-auth' },
    },
  },
  'authorization': {
    scene: 'authz',
    topicBanks: true,
    usedIn: ['serving-an-ai-app', 'collaborative-docs'],
    topics: {
      'authorization-models': {
        card: 'rebac',
        tryIt: {
          'four-parts': { module: 'authz', set: { id: 1, act: 'delete', role: 'viewer' } },
        },
      },
      'enforcement-architecture': { card: 'pdp-pep' },
      'multi-tenancy-and-bugs': {
        card: 'idor',
        tryIt: {
          'idor': { module: 'authz', set: { id: 2, act: 'read', chk: false } },
          'idor-fix': { module: 'authz', set: { id: 2, act: 'read', chk: true } },
        },
      },
    },
  },
  'encryption-and-secrets': {
    scene: 'enc',
    topicBanks: true,
    usedIn: ['payments', 'chat-messaging', 'file-sync'],
    topics: {
      'encryption-in-transit': { card: 'keys' },
      'encryption-at-rest': {
        card: 'envelope',
        tryIt: {
          'envelope': { module: 'enc', set: { k: 2, thief: true } },
        },
      },
      'secrets-management': { card: 'runtime' },
      'signing-and-rotation': { card: 'add-key' },
    },
  },
  'testing': {
    scene: 'test',
    topicBanks: true,
    usedIn: ['url-shortener-launch-day', 'new-years-countdown', 'holiday-checkout'],
    topics: {
      'test-strategy': {
        card: 'goal',
        tryIt: {
          'pyramid': { module: 'test', set: { sh: 'pyr', bug: 'logic' } },
          'honeycomb': { module: 'test', set: { sh: 'honey', bug: 'wiring' } },
        },
      },
      'unit-and-integration-tests': { card: 'unit' },
      'contract-and-e2e-tests': { card: 'can-i-deploy' },
      'load-chaos-and-production': { card: 'shadow' },
    },
  },
  'ci-cd': {
    scene: 'cicd',
    topicBanks: true,
    usedIn: ['sharding', 'famous-outages'],
    topics: {
      'pipeline-and-ci': { card: 'pipeline' },
      'deployment-strategies': {
        card: 'canary',
        tryIt: {
          'options': { module: 'cicd', set: { how: 'roll', p: 2 } },
          'blue-green': { module: 'cicd', set: { how: 'bg', p: 4 } },
          'canary': { module: 'cicd', set: { how: 'can', p: 1, bug: true } },
        },
      },
      'flags-and-migrations': {
        card: 'expand',
        tryIt: {
          'deploy-vs-release': { module: 'cicd', set: { how: 'bg', p: 4, bug: true, flag: true } },
        },
      },
      'iac-and-gitops': { card: 'gitops' },
    },
  },
  'design-interviews': {
    scene: 'iv',
    topicBanks: true,
    topics: {
      'url-shortener': {
        card: 'read-path',
        tryIt: {
          'read-path': { module: 'iv', set: { sys: 'url', k: 0 } },
        },
      },
      'rate-limiter': { card: 'architecture' },
      'pastebin': { card: 'create' },
      'url-shortener-launch-day': { card: 'edge-cache' },
      'social-news-feed': { card: 'write-path' },
      'chat-messaging': {
        card: 'persist',
        tryIt: {
          'route': { module: 'iv', set: { sys: 'chat', k: 0 } },
        },
      },
      'notifications': { card: 'pipeline' },
      'ticket-flash-sale': {
        card: 'admission',
        tryIt: {
          'admission': { module: 'iv', set: { sys: 'tix', k: 0 } },
        },
      },
      'search-autocomplete': { card: 'building' },
      'unique-ids': { card: 'lease' },
      'video-streaming': { card: 'pipeline' },
      'ride-sharing': { card: 'firehose' },
      'web-crawler': { card: 'loop' },
      'payments': { card: 'charge' },
      'metrics-pipeline': { card: 'write-path' },
      'sharding': { card: 'cutover' },
      'collaborative-docs': { card: 'edit-flow' },
      'game-leaderboard': { card: 'write-path' },
      'multi-region': { card: 'routing' },
      'job-scheduler': { card: 'firing' },
      'file-sync': { card: 'upload' },
      'holiday-checkout': { card: 'saga' },
      'package-tracking': { card: 'ingest' },
      'famous-outages': { card: 'global-change' },
      'hotel-booking': { card: 'split' },
      'live-stream-chat': { card: 'fanout' },
      'serving-an-ai-app': { card: 'flow' },
      'order-matching': { card: 'pipeline' },
      'design-review': { card: 'worked-example' },
      'new-years-countdown': { card: 'accept-queue' },
    },
  },
}
