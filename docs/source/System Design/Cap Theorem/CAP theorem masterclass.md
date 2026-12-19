# CAP theorem masterclass

Dec 17, 2026 · @Ashish Dongol

Source Document for the CAP Theorem Module (System Design → CAP Theorem). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: The CAP Theorem (up to why “pick 2 of 3” misleads), CP and AP in Real Systems, PACELC and the Consistency Spectrum, and Designing with CAP (worked examples and the interview playbook).

## Why CAP matters

Once your data lives on more than one machine, the network between those machines can fail. When it does, every replica has to make one choice per request: answer now with what it knows, or refuse until it can confirm it has the latest data. CAP is the formal statement of that choice.

That’s why CAP shows up the moment you scale past one database box: read replicas, multi-AZ or multi-region setups, caches, queues and microservices that each own their own data. It also explains behaviour you’ve already seen:

- A read replica returns a value that is a few hundred milliseconds old.
- A ZooKeeper or etcd cluster refuses writes when it loses quorum.
- DynamoDB makes you choose between an eventually consistent read and a strongly consistent read that costs twice as much.

**The core idea in one line:** when the network splits, a distributed system can’t be both always correct and always responsive. You decide in advance which one to give up, and for which data.

Eric Brewer proposed CAP as a conjecture in 2000. Seth Gilbert and Nancy Lynch proved it formally in 2002.

## The three properties, defined precisely

Most confusion about CAP comes from using everyday meanings of the three words. The theorem uses narrow, strict ones.

| Letter | Name | What it means in the proof | What it does NOT mean |
| --- | --- | --- | --- |
| C | Consistency | **Linearizability.** Every read returns the most recent completed write, as if there were one copy of the data and every operation happened at a single instant. | The “C” in ACID (which means constraints and invariants hold). |
| A | Availability | Every request sent to a node that hasn’t crashed gets a non-error response. There’s no time limit, but the node must not refuse or wait forever. | “99.99% uptime” or “most users are served”. One working node that refuses a request breaks A. |
| P | Partition tolerance | The system keeps working by its rules even when the network drops or delays any number of messages between nodes. | Something you can opt out of. Networks fail: switches die, AZ links flap, GC pauses look like dead nodes. |

**Common misreadings**

- **“Consistency” here is not ACID consistency.** A system can be fully ACID on one node and still not be linearizable across replicas.
- **“Available” here is stricter than an SLA.** A CP system can still hit 99.99% uptime. It only gives up availability for the minority side during a partition.
- **A partition isn’t just a cable cut.** A node too slow to reply within your timeout is indistinguishable from one that’s cut off. Long GC pauses, overloaded NICs and asymmetric routing all count.
- **CAP says nothing about latency or performance in normal operation.** PACELC (below) covers that.

## What the theorem actually says

When the network splits the replicas apart, a node that can’t reach the latest data has two options. It can refuse to answer, which keeps the system consistent but makes that node unavailable. Or it can answer with what it has, which keeps it available but risks returning stale data. There’s no third option, because the node can’t tell “no new write has happened” apart from “a new write happened and I can’t see it”.

*Diagram: During a partition, node C must refuse or answer with stale data (partition scenario · 3 replicas, 2 possible outcomes)*

Gilbert and Lynch’s proof is this exact scenario: any algorithm that answers C’s read must sometimes return x = 1 after x = 2 was acknowledged, and that breaks linearizability.

## Why “pick 2 of 3” is misleading

The Venn-diagram version (“choose any two of C, A and P”) is the most common way CAP gets taught, and it’s wrong in three ways. Brewer himself argued against it in his 2012 follow-up article, *CAP Twelve Years Later*.

1. **P isn’t optional, so “CA” isn’t a real option.** If data is on more than one machine connected by a network, partitions will happen. A “CA” system is really a single-node system, or a cluster that silently breaks its guarantees when the network fails. Once data is distributed, you get exactly one choice: C or A during a partition.
2. **The choice applies only while a partition is happening.** When the network is healthy, which is nearly all the time, a well-built system gives you both C and A. Calling a system “AP” doesn’t mean it’s inconsistent all day. It means that during a split it keeps answering and reconciles afterwards.
3. **The choice can be made per operation, not per database.** Real systems mix them: strongly consistent writes for payments, eventually consistent reads for a product catalogue, in the same app and sometimes the same table. Many databases let you pick per request (DynamoDB read mode, Cassandra consistency level, MongoDB read and write concerns).

**Better framing for interviews:** “In a distributed system, partitions are a given. During one, each operation chooses between refusing to answer (CP) and answering with possibly stale data (AP). Outside a partition, the real trade-off is latency against consistency. That’s PACELC.”

## CP vs AP in real systems

Most production databases aren’t purely CP or AP. They have a default lean and settings you can change per request. The question to ask about any data store is: “what happens to a client on the minority side of a split?”

| System | Default lean | What the minority side does during a partition | The setting you can change |
| --- | --- | --- | --- |
| etcd, ZooKeeper | CP | Rejects writes (and linearizable reads) until it rejoins a quorum, which is a majority of nodes | None in practice. That’s why they’re used for locks, leader election and config. |
| [Google Spanner](https://cloud.google.com/blog/products/databases/inside-cloud-spanner-and-the-cap-theorem) | CP | Brewer says Spanner gives up A during some partitions, so it’s technically CP. A private network keeps partitions rare enough that availability is still very high. | Stale reads at a chosen past timestamp trade freshness for latency |
| [MongoDB](https://www.mongodb.com/docs/manual/reference/read-concern/) (replica set) | CP-leaning | Only the side with a majority can elect a primary. The minority’s old primary steps down, and any writes it accepted that weren’t majority-acknowledged roll back. | Read concern (local, majority, linearizable) and write concern (w:1, w:majority) |
| [DynamoDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html) | AP by default | Eventually consistent reads keep working. Strongly consistent reads need the current leader for that partition. | ConsistentRead=true on table and LSI reads. GSIs and streams are always eventually consistent. |
| [DynamoDB global tables](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/V2globaltables_HowItWorks.html) | AP (MREC, the default) or CP (MRSC) | MREC: every Region keeps taking writes, and last-writer-wins resolves conflicts. MRSC: a Region cut off from the others can serve only eventually consistent reads. | Consistency mode, chosen when you create the table and fixed after that |
| [Apache Cassandra](https://docs.datastax.com/en/cassandra-oss/3.0/cassandra/dml/dmlAboutDataConsistency.html) | AP | Keeps answering at level ONE. A request fails only if it can’t reach the number of replicas its consistency level needs. | Consistency level per request: ONE, QUORUM, LOCAL\_QUORUM, ALL. Lightweight transactions (SERIAL) give linearizability. |
| RDS / Aurora with read replicas | CP for writes, stale reads | There’s one writer, and failover promotes a replica. Replicas replicate asynchronously, so reads from them can lag. | Send read-your-writes traffic to the writer endpoint |

**Quorum rule worth memorising:** with N replicas, a write quorum W and a read quorum R, R + W > N guarantees every read overlaps the latest write. Cassandra with N = 3, QUORUM writes and QUORUM reads gives 2 + 2 > 3. On its own, though, quorum overlap still doesn’t guarantee linearizability. You also need read repair, or lightweight transactions.

## PACELC: the trade-off when nothing is broken

PACELC extends CAP to cover normal operation: if there’s a **P**artition, choose **A**vailability or **C**onsistency, **E**lse choose **L**atency or **C**onsistency. Daniel Abadi proposed it in 2010 and published it in IEEE Computer in 2012. Partitions are rare, but you pay the latency cost of consistency on every request, so in practice the E half drives most design decisions.

*Diagram: PACELC: even on a healthy network you trade latency for consistency (PACELC decision tree · 4 outcomes)*

Strong consistency costs latency because a write has to wait for a quorum or the leader, often across availability zones or Regions. A 1 ms local read can become an 80 ms cross-Region round trip. Some systems mix the halves: Abadi classed MongoDB as PA/EC, and DynamoDB global tables in MRSC mode behave as PC/EC.

## The consistency spectrum

Consistency isn’t a switch between “strong” and “eventual”. There are well-defined levels in between, and most features need one of those rather than full linearizability.

*Diagram: Consistency is a spectrum: stronger guarantees cost latency and availability (consistency models · strongest to weakest)*

The level users notice most is read-your-writes, part of session consistency. After someone edits their profile they must see the change, even if other users see it a second later. You can get it by routing that user’s reads to the leader for a short window, by using sticky sessions, or with session tokens such as MongoDB causal sessions or Cosmos DB session consistency.

## Worked design examples

The skill is deciding per piece of data, not per system. For each piece, ask: “if two replicas disagree for a few seconds, what’s the worst thing that happens to a user or to the business?”

| Scenario | Choice in a partition | Why | How you’d build it |
| --- | --- | --- | --- |
| Bank balance or payment debit | CP | A double-spend or overdraft costs real money and can’t be undone. Refusing the request is safer. | Single-leader or consensus store. Conditional writes (`balance >= amount`), idempotency keys, and a 503 with retry on the minority side. |
| Shopping cart | AP | Losing an “add to cart” loses a sale. A duplicate item is cheap to fix at checkout. | Accept writes everywhere and merge on reconnect: union of items, or a CRDT such as an OR-set. This is the case the Amazon Dynamo paper was built around. |
| Like or view counter | AP | Nobody can tell 10,482 from 10,487. Being available and fast matters more. | Sharded counters or per-node increments (a G-counter CRDT) that are summed asynchronously. Cache the total, and stream increments through Kafka or SQS. |
| Seat booking or last-item inventory | CP for the commit, AP for browsing | Overselling the last seat is a real failure, but showing “3 left” when it’s really 2 is fine. | Eventually consistent catalogue reads, then a strongly consistent reservation (a conditional write or a short-lived lock) at checkout |
| Username uniqueness | CP | Two users with the same handle breaks invariants everywhere else in the system. | A unique constraint on a single leader, or a conditional put (`attribute_not_exists`) |
| Social feed or timeline | AP | A post that shows up two seconds late is invisible to users. | Fan-out on write to per-user timelines, with read-your-writes for the author |

**The pattern:** money, identity and scarce resources go CP. Engagement, browsing and analytics go AP. Most real products have both, often in the same request flow.

**AP isn’t free.** When you choose availability, you inherit conflict resolution. The main options are last-writer-wins (simple, but silently drops writes), version vectors that hand siblings to the app to merge, and CRDTs, which merge automatically and can’t conflict. Pick one on purpose.

## Interview playbook

In a system design round, CAP should come up as a decision you make about specific data. Reciting the theorem earns little; applying it earns a lot.

**A four-step script for any design question**

1. **Name the data that matters.** “We have three kinds of state: account balances, the product catalogue, and view counts.”
2. **Say what a partition means here.** “If us-east loses contact with ap-southeast-2, both sides still get traffic.”
3. **Choose per kind of data and give the reason.** “Balances go CP. The minority side returns 503 with retry, because a double debit is worse than a failed payment. The catalogue goes AP, because stale prices for a few seconds are acceptable and we re-check the price at checkout.”
4. **Cover the healthy-network case (PACELC).** “Without a partition, catalogue reads come from local replicas for low latency. Balance reads go to the leader.”

**Model answer to “Explain the CAP theorem” (about 30 seconds)**

> In a distributed system the network can partition, so partition tolerance isn’t optional. While a partition is happening, each operation has to choose between consistency, meaning every read sees the latest write and some requests get refused, and availability, meaning every node answers but some answers may be stale. When there’s no partition you can have both, but you still trade latency for consistency, which is what PACELC adds. In practice I choose per kind of data: CP for money and uniqueness, AP for feeds and counters.

**Traps that cost points**

- Calling a distributed database “CA”. Say instead that CA only exists on a single node.
- Using “consistency” to mean ACID consistency. Say “linearizable” to show you know the difference.
- Labelling a product “MongoDB is CP, Cassandra is AP” and stopping there. Mention the settings you can change.
- Treating CAP as a design for the healthy-network case. Partitions are rare, and latency is the everyday trade-off.
- Choosing AP without explaining how conflicts get resolved.

**Follow-ups to be ready for:** split brain and fencing tokens, quorum maths (R + W > N), how Raft elects a leader, read-your-writes on a replica, and how you’d test partition behaviour (chaos testing such as AWS Fault Injection Service, Toxiproxy or Jepsen).

## Self-check

Answer each question out loud before you open it.

- 1\. Your team says the new Postgres primary-plus-replica setup is "CA". What's wrong with that?

  Once there’s a replica on the other end of a network, partitions can happen. During one, a replica either serves possibly stale reads (choosing A) or refuses them (choosing C). Asynchronous replicas usually pick A for reads. The writer is a single point, so on the minority side writes simply aren’t available. “CA” really just describes the healthy-network case.
- 2\. A ZooKeeper ensemble of 5 nodes splits 3 and 2. What happens on each side?

  The side with 3 still has a majority. It keeps or elects a leader and serves writes. The side with 2 can’t form a quorum, so it rejects writes. This is CP behaviour: the 2-node side gives up availability to keep the data consistent.
- 3\. Cassandra with N = 3. You write at ONE and read at ONE. Can a read miss a write that just succeeded? What fixes it?

  Yes. R + W = 2, which isn’t greater than 3, so the read can land on a replica the write hasn’t reached. Use QUORUM for both (2 + 2 > 3), or write at ALL and read at ONE. The cost is higher latency and lower availability.
- 4\. Why is DynamoDB global tables in its default mode (MREC) AP, and what do you give up?

  Every Region accepts writes locally and replicates asynchronously, so a Region cut off from the others keeps serving traffic. You give up cross-Region strong consistency, and concurrent writes are settled by last-writer-wins, which can silently lose one of them.
- 5\. A like counter receives 50k increments a minute on one post. Why does `UPDATE posts SET likes = likes + 1` fall over, and what's the AP redesign?

  Every increment fights for the same row lock on one leader. That’s a hot key: throughput is capped by a single row, and replicas lag behind. The redesign is to shard the counter into N sub-counters, or buffer increments in a stream and add them up asynchronously, then cache the displayed total. You give up an exact real-time count, which nobody needs.
- 6\. Under PACELC, how would you classify Cassandra at consistency level ONE, and an etcd cluster?

  Cassandra at ONE is PA/EL: available during a partition, and low latency otherwise. etcd is PC/EC: consistent during a partition, and it accepts extra latency to stay consistent otherwise.

## Sources

- [Inside Cloud Spanner and the CAP Theorem](https://cloud.google.com/blog/products/databases/inside-cloud-spanner-and-the-cap-theorem), Eric Brewer, 2017
- [DynamoDB read consistency](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html), AWS docs
- [How DynamoDB global tables work](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/V2globaltables_HowItWorks.html), AWS docs
- [How are consistent read and write operations handled?](https://docs.datastax.com/en/cassandra-oss/3.0/cassandra/dml/dmlAboutDataConsistency.html), DataStax Cassandra docs
- [Read concern](https://www.mongodb.com/docs/current/reference/read-concern/), MongoDB manual
