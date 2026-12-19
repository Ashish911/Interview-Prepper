# System Design Interview 17 — Collaborative docs

Dec 18, 2026 · @Ashish Dongol

Source Document for the Collaborative Docs Topic (System Design → Design Interviews → Collaborative Docs). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design a real-time collaborative editor like Google Docs, Notion or Figma: many people edit the same document at once, see each other’s changes and cursors instantly, and everyone ends up with the same document. The core problem is merging concurrent edits so that all copies converge without losing anyone’s work.

**Functional requirements**

- Create, open and edit rich-text documents.
- Multiple concurrent editors; changes appear for others within \~100–300 ms.
- Live cursors and selections (presence).
- Version history and restore; comments; sharing and permissions.
- Offline editing that merges when back online (nice to have).

**Non-functional requirements:** convergence (all replicas reach the same state); no lost edits; responsive local typing (edits apply locally first); durable history.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Documents open concurrently | 10M | 10M active sessions across the fleet |
| Editors per document | Usually 1–5; rarely 100+ | Most documents have tiny fan-out |
| Operations | \~2 per second per active typist | Millions of small ops/s overall |
| Document size | Typically 10 KB–1 MB | Operation logs grow; need snapshots |

**Takeaway:** each document is an independent small universe. Route all editors of one document to the same server, merge operations there, and persist an operation log plus snapshots.

## API and data model

Editing traffic flows over a WebSocket as small operations, each tagged with the document version it was based on. Storage keeps an append-only operation log plus periodic snapshots, which also gives you version history for free.

```json
// client → server: insert "hi" at position 120, based on server revision 4031
{ "type": "op", "docId": "d_77", "clientId": "c_9", "clientSeq": 58, "baseRev": 4031,
  "ops": [{ "retain": 120 }, { "insert": "hi" }] }
// server → all clients: transformed op with its assigned revision
{ "type": "op", "rev": 4032, "author": "u_12", "ops": [...] }
// presence (ephemeral, never stored)
{ "type": "cursor", "user": "u_12", "anchor": 122, "head": 122 }
```

**REST:** `GET /docs/{id}` (latest snapshot + revision), `GET /docs/{id}/history`, `POST /docs/{id}/restore`, sharing and comments.

| Data | Store | Notes |
| --- | --- | --- |
| Operation log | Append-only, partitioned by `doc_id` (Cassandra, DynamoDB, or Postgres) | `(doc_id, rev)` → op, author, timestamp |
| Snapshots | Object storage / DB | Full document state every N ops or minutes |
| Document metadata and ACLs | Relational DB | Owner, sharing, title |
| Session routing | Redis / coordination service | `doc_id → collaboration server` |
| Presence | In memory on the collaboration server | Ephemeral |

**Loading a document:** fetch the latest snapshot plus any operations after it, replay them, and open the WebSocket from that revision.

## High-level architecture

Each open document is owned by exactly one collaboration server, which serialises its operations, assigns revisions and broadcasts them. That single owner per document makes ordering simple without global coordination.

```mermaid
flowchart LR
    E1[Editor A] <-->|WebSocket| LB[Load balancer\nroute by doc_id]
    E2[Editor B] <-->|WebSocket| LB
    LB --> CS[Collaboration server\nowns doc d_77: transform, assign rev, broadcast]
    CS --> OL[(Operation log)]
    CS --> SN[Snapshotter] --> SS[(Snapshots)]
    CS --> REG[(Doc → server registry\nleases)]
    API[Doc API: open, history, share] --> SS
    API --> OL
    API --> ACL[(Metadata + ACLs)]
```

**Edit flow**

1. The user types; the client applies the edit locally right away (optimistic), so typing never waits for the network.
2. The client sends the operation with its `baseRev`.
3. The collaboration server transforms it against any operations that arrived since `baseRev` (OT), or merges it (CRDT), assigns the next revision, appends to the log, and broadcasts.
4. The author receives an ack; other clients receive the operation and transform their own pending local edits against it.
5. Every few hundred operations, a snapshot is written.

**Routing.** All editors of a document must reach the same server: consistent hashing on `doc_id` at the load balancer, or a registry lookup with a lease (the server holds a lease on the document; if it dies, another server takes the lease and reloads from snapshot + log).

## Deep dives

**1. Why naive merging fails.** The document is “abc”. Alice inserts “X” at position 2 (“abXc”). At the same moment Bob deletes position 0 (“bc”). Alice applies Bob’s delete and gets “bXc”. Bob applies Alice’s raw insert at position 2 to “bc” and gets “bcX”. The copies have diverged. Bob’s copy needed the insert shifted to position 1, because a character before it was deleted. Adjusting positions for concurrent edits is exactly what OT and CRDTs do.

**2. Operational Transformation (OT) vs CRDTs**

|  | OT | CRDT |
| --- | --- | --- |
| Idea | Transform an operation against concurrent ones, adjusting positions | Give every character a unique, ordered ID; merges are commutative by construction |
| Needs a central server? | Usually yes, to order operations | No; works peer-to-peer and offline |
| Metadata overhead | Low | Higher (IDs and tombstones per character; modern libraries compress well) |
| Complexity | Transformation functions are notoriously hard to get right for rich text | Data structures are subtle, but libraries handle it |
| Used by | Google Docs (OT with a central server) | Figma (CRDT-inspired, server-authoritative), Notion offline, apps built on Yjs or Automerge |

In an interview, either is acceptable. Say why: OT with a central server is proven for online-first editors; CRDTs shine for offline-first and peer-to-peer. In practice you’d use a library (Yjs, Automerge, ShareDB) rather than write your own.

**3. Presence.** Cursors and selections are broadcast through the same server but never stored, are throttled (\~10 updates per second), and are transformed through operations so cursors stay in the right place as text shifts.

**4. Version history.** The operation log is the history. Show versions by grouping operations into sessions by author and time; restore by computing a new forward operation that reverts to an old snapshot, never by rewriting history.

**5. Permissions during a session.** Check access on connect and on every operation (a viewer can’t send edits). When access is revoked, close the session.

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| Millions of open docs | Shard documents across collaboration servers by `doc_id`; each server holds thousands of active docs in memory |
| Collaboration server crash | Lease expires; another server loads snapshot + log; clients reconnect and resend unacknowledged ops (idempotent by `clientId` + `clientSeq`) |
| Hot document (1,000 viewers at an all-hands) | Separate editors from viewers; viewers receive batched updates through a fan-out tier; limit active editors |
| Op log growth | Snapshot and compact; archive old ops but keep history checkpoints |
| Offline edits | Client queues ops; on reconnect they’re transformed/merged; CRDTs make long offline periods easier |
| Large docs | Load lazily by section or block; split into sub-documents (Notion’s block model) |
| Network blips | Local-first editing; the UI never blocks on the server |
| Regions | Route a document’s session to one region (the first opener’s or the owner’s); cross-region editors accept extra latency |

**Trade-offs to state:** a single owner per document simplifies ordering but caps one document’s throughput (fine, since humans type slowly) and needs fast failover; OT keeps metadata small but needs a central server, while CRDTs allow offline and peer-to-peer at the cost of more metadata.

## Interview tips and follow-ups

Show the divergence problem with a tiny example, name OT and CRDTs and when each fits, then explain single-owner routing per document, optimistic local edits, and the operation log with snapshots.

**Likely follow-ups**

- [ ] Two users type at the same position at the same time. What does each see?
- [ ] Why route all editors of a document to one server?
- [ ] The server holding a document crashes. What happens to in-flight edits?
- [ ] How does version history work, and how do you restore an old version?
- [ ] How would you support offline editing for a week?
- [ ] 500 people open the same doc during a company meeting. What changes?

**Common mistakes:** last-write-wins on the whole document; locking paragraphs; waiting for the server before showing a keystroke; storing presence.

**Related docs:** Masterclass 5 (Real-time updates), Interview 6 (Chat messaging), Interview 21 (File sync).
