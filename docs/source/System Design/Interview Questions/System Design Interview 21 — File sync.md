# System Design Interview 21 — File sync

Dec 18, 2026 · @Ashish Dongol

Source Document for the File Sync Topic (System Design → Design Interviews → File Sync). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design a file sync service like Dropbox, Google Drive or OneDrive: a desktop client watches a folder, uploads changes, and keeps every device’s copy in sync. The key ideas are splitting files into content-addressed blocks (so only changed parts move), a metadata service that tracks versions, and a change feed that tells devices what to download.

**Functional requirements**

- Upload, download, update and delete files and folders; sync across all a user’s devices.
- Work offline; sync when reconnected.
- File version history and restore; deleted-file recovery.
- Sharing folders with other users.
- Handle conflicts when the same file changes on two devices.

**Non-functional requirements:** never lose or corrupt data (durability above all); efficient bandwidth (big files, small edits); changes appear on other devices within seconds to a minute; scale to billions of files.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Users | 100M, 20M daily active | — |
| Storage | 50 GB average per user (much less after dedup) | \~5 EB raw before dedup |
| Changes | 20 file changes per DAU per day | \~400M changes/day ≈ 4,600/s |
| Metadata | \~1 KB per file version, 500 files per user | Tens of TB of metadata |

**Takeaway:** blocks go to object storage (huge, immutable, deduplicated); metadata goes to a strongly consistent database (smaller, but the system’s source of truth).

## API and data model

A file is described by metadata (path, version, size) and an ordered list of block hashes. Blocks are stored by their hash, so identical blocks are stored once, uploads skip blocks the server already has, and an edited file only uploads the blocks that changed.

```http
POST /api/v1/blocks/check     { "hashes": ["h1","h2","h3"] } → { "missing": ["h3"] }
PUT  /api/v1/blocks/{hash}    (or pre-signed S3 URL) ← 4 MB block
POST /api/v1/files/commit
{ "path": "/Projects/plan.docx", "blocks": ["h1","h2","h3"], "size": 11534336,
  "parentRevision": 17, "deviceId": "laptop-01" }
→ 200 { "revision": 18 }  |  409 conflict (someone else committed rev 18 first)
GET  /api/v1/changes?cursor=abc   (long poll) → { changes: [...], cursor: "abd" }
```

| Data | Store | Notes |
| --- | --- | --- |
| Blocks | S3, key = SHA-256 of content | Immutable; reference-counted for garbage collection |
| File metadata | Strongly consistent DB, sharded by namespace (user or shared folder) | `namespace_id`, path, revision, block list, size, deleted flag |
| Journal (change log) | Per-namespace ordered log | Every commit appended with a sequence number; devices sync from their cursor |
| Devices | DB | Device ID, last cursor, last seen |
| Sharing | DB | Namespace membership and permissions |

**Why a per-namespace journal?** Each device only needs "what changed in my namespaces since cursor X", an ordered, append-only list that's easy to page through and resume after being offline.

## High-level architecture

The desktop client does a lot of the work: it watches the file system, chunks and hashes files, and uploads only missing blocks. The server side splits into a block service (bytes) and a metadata service (truth about which version is current), plus a notification channel that tells devices to pull.

```mermaid
flowchart LR
    subgraph Device
      W[File watcher] --> CH[Chunker + hasher\n4 MB blocks, SHA-256]
      CH --> LDB[(Local index DB\npath → blocks, revision)]
    end
    CH -->|upload missing blocks| BS[Block service] --> S3[(Block store\nS3, content-addressed)]
    CH -->|commit new revision| MS[Metadata service]
    MS --> MDB[(Metadata DB + journal\nsharded by namespace)]
    MS -->|new change in namespace| NS[Notification service\nlong-poll / WebSocket]
    NS -->|something changed| D2[Other devices]
    D2 -->|GET changes since cursor| MS
    D2 -->|download missing blocks| BS
```

**Upload flow**

1. The watcher sees `plan.docx` changed; the client splits it into blocks and hashes each.
2. It asks which hashes the server lacks and uploads only those (often one or two blocks for a small edit).
3. It commits the new block list with `parentRevision`. The metadata service accepts it only if the current revision still equals the parent (optimistic concurrency), then appends to the journal.
4. Other devices are nudged, fetch changes since their cursor, download missing blocks, and rebuild the file locally (write to a temp file, then atomically rename).

## Deep dives

**1. Chunking strategy.** Fixed-size blocks (4 MB) are simple, but inserting one byte at the start of a file shifts every block boundary, so every block hash changes. *Content-defined chunking* (boundaries chosen by a rolling hash such as Rabin fingerprints or FastCDC) keeps most boundaries stable after insertions, so far fewer blocks change. Mention the trade-off: more CPU on the client, much less bandwidth.

**2. Conflicts.** Laptop and phone both edit `notes.txt` offline from revision 17. The first to sync commits revision 18. The second’s commit fails (parent 17 ≠ current 18). Generic file sync can’t merge arbitrary binary files, so keep both: save the second as `notes (Ashish's phone conflicted copy 2026-12-18).txt` and tell the user. Never silently overwrite.

**3. Deduplication.** Content addressing gives dedup for free: within one user (copies, renames), and optionally across users. Cross-user dedup saves huge storage but has a privacy leak (an attacker can test whether a known file exists by checking whether its upload is skipped), so many services only dedup per user or per account. Encrypted-at-rest blocks complicate cross-user dedup further.

**4. Garbage collection.** When versions are deleted, blocks may become unreferenced. Track references and delete blocks only after a grace period and a mark-and-sweep pass. Deleting a block still in use corrupts files, so this job must be extremely careful.

**5. Large folders and the first sync.** A new device with 500,000 files must sync from a snapshot of the namespace and then follow the journal, not replay years of history. Download in priority order (recently used files first).

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| Block storage scale | S3 (11 nines of durability by design); at exabyte scale some companies build their own store (Dropbox moved to its own Magic Pocket) |
| Metadata hot spots | Shard by namespace; a huge shared team folder can still be hot, so cache aggressively and rate-limit |
| Interrupted uploads | Blocks are independent; resume by re-checking which hashes are missing |
| Partial commit | A commit references only blocks already stored; orphan blocks are GC’d later |
| Notification storms | One change in a folder shared by 10,000 people: notify lazily, coalesce, let devices pull |
| Corruption | Verify block hashes on upload and download; client keeps the old file until the new one is complete |
| Bandwidth | Delta blocks, compression, LAN sync between devices on the same network |

**Trade-offs to state:** small blocks give better dedup and smaller deltas but more metadata and requests; strong consistency for metadata (correctness) vs eventual for notifications (efficiency); conflict copies are crude but safe compared with automatic merging.

## Interview tips and follow-ups

The winning ideas: content-addressed blocks (dedup and delta uploads), a strongly consistent metadata service with optimistic concurrency, a per-namespace journal with cursors for sync, and conflict copies rather than silent overwrites.

**Likely follow-ups**

- [ ] A user changes one paragraph in a 2 GB file. What gets uploaded?
- [ ] Two devices edit the same file offline. What happens when both come online?
- [ ] How does a phone that’s been off for a month catch up?
- [ ] Why might cross-user deduplication be a privacy problem?
- [ ] How do you safely delete blocks no longer referenced?
- [ ] How do you sync a folder shared with 10,000 people?

**Common mistakes:** uploading whole files on every change; last-writer-wins without conflict handling; polling the server constantly from every device; storing file bytes in the metadata DB.

**Related docs:** Interview 3 (Pastebin: object storage), Interview 17 (Collaborative docs), Masterclass 1 (Databases).
