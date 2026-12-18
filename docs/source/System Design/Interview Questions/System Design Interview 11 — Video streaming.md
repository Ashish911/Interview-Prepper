# System Design Interview 11 — Video streaming

Dec 18, 2026 · @Ashish Dongol

Source Document for the Video Streaming Topic (System Design → Design Interviews → Video Streaming). Its Topic is built from it and may never contradict it, and any fact the Topic adds is written back here (ADR-0001).

## Requirements and estimates

Design a video platform like YouTube or Netflix: creators upload videos, the system processes them into streamable formats, and viewers watch smoothly on any device and network. Bandwidth, not compute, dominates the cost, so the design revolves around a CDN.

**Functional requirements**

- Upload videos (up to several GB), with resumable uploads.
- Process: transcode into several resolutions and bitrates, generate thumbnails.
- Stream with adaptive quality; seek anywhere; resume where you left off.
- Metadata, search, view counts (recommendations out of scope).

**Non-functional requirements:** playback starts within \~2 s and rarely rebuffers; videos are durable; uploads become watchable within minutes; global audience.

**Estimates**

| Item | Assumption | Result |
| --- | --- | --- |
| Uploads | 500 hours of video per minute | Transcoding is a large, parallel batch workload |
| Storage | \~1 GB per hour per rendition, \~6 renditions | 500 × 60 × 24 × 6 GB ≈ 4.3 PB per day |
| Daily viewers | 100M watching 30 min at \~3 Mbps average | Peak egress in the hundreds of Tbps |
| Read:write | Each video watched many times | Massively read-heavy; CDN serves the vast majority |

**Takeaway:** two separate problems, an asynchronous processing pipeline for uploads and a CDN-centric delivery system for playback.

## API and data model

Uploads go straight to object storage via pre-signed, multipart URLs; the API only coordinates. Playback fetches a manifest that lists the video’s segments at every quality level.

```http
POST /api/v1/videos                     { title, description, sizeBytes }
→ { videoId, uploadId, partUrls: [pre-signed S3 multipart URLs] }
POST /api/v1/videos/{id}/complete       → 202 (processing starts)
GET  /api/v1/videos/{id}                → { title, status, durationSec, manifestUrl, thumbnails }
GET  https://cdn.example/v/{id}/master.m3u8   → HLS manifest (or DASH .mpd)
POST /api/v1/videos/{id}/progress       { positionSec }   (resume point)
```

| Data | Store | Notes |
| --- | --- | --- |
| Video metadata | Relational DB (sharded by `video_id`) + cache | title, owner, status (`UPLOADING → PROCESSING → READY / FAILED`), duration |
| Raw uploads | S3 (originals bucket) | Kept for re-encoding with better codecs later |
| Encoded segments | S3 (renditions bucket) → CDN | `v/{id}/{rendition}/seg_00042.m4s` |
| Manifests | S3 → CDN | Master playlist lists renditions; each lists segments |
| Watch progress | KV (DynamoDB / Cassandra) | `(user_id, video_id) → position` |
| View counts | Stream → aggregated counters | Approximate, batched |

## High-level architecture

The upload side is an event-driven pipeline that splits each video into chunks and transcodes them in parallel. The playback side is almost entirely CDN: your servers hand out metadata and manifests; the CDN serves the bytes.

```mermaid
flowchart LR
    subgraph Upload and processing
      C[Creator] -->|multipart upload| S3R[(S3 originals)]
      S3R -->|ObjectCreated| Q[(Job queue)]
      Q --> SPL[Splitter\nsplit into GOP-aligned chunks]
      SPL --> TX[Transcode workers\nchunk × rendition in parallel]
      TX --> S3E[(S3 renditions)]
      TX --> PK[Packager\nHLS / DASH manifests, DRM]
      PK --> S3E
      PK -->|READY| MD[(Metadata DB)]
    end
    subgraph Playback
      V[Viewer] --> API[Video API] --> MD
      V -->|manifest + segments| CDN[CDN edge] -->|miss| S3E
    end
```

**Processing pipeline**

1. Upload completes; an S3 event enqueues a job.
2. Validate the file and probe its format; scan for policy violations.
3. Split into chunks of a few seconds, aligned to keyframes.
4. Transcode every chunk into every rendition in parallel (for example 240p to 4K, H.264 plus AV1 or HEVC for supported devices). A 2-hour film finishes in minutes instead of hours.
5. Package into HLS/DASH segments with manifests, apply DRM if needed, and generate thumbnails.
6. Mark the video `READY`. Optionally pre-warm the CDN for expected hits.

Managed alternatives: AWS Elemental MediaConvert for transcoding, MediaPackage for packaging, and CloudFront as the CDN.

## Deep dives

**1. Adaptive bitrate streaming (ABR).** The video is cut into segments of a few seconds, each encoded at several bitrates. The player downloads the manifest, measures throughput and buffer level, and picks the best rendition for each next segment, switching up or down seamlessly. This is why a stream drops to lower quality instead of freezing. Protocols: HLS (Apple, universal) and MPEG-DASH; CMAF lets one set of segments serve both.

**2. CDN strategy.** Popularity is extremely skewed: a small share of videos gets most views.

- Popular content is cached at edge locations near viewers.
- Long-tail content is fetched from origin (with an origin shield layer to protect S3) on first request.
- Large streaming companies place caching appliances inside ISPs (Netflix Open Connect) and pre-position popular titles overnight.
- Use multiple CDNs with traffic steering for resilience and cost.

**3. Resumable uploads.** Multipart upload with parts of 5–100 MB; the client retries failed parts only and can resume after a network drop. Validate the final checksum.

**4. Transcoding cost.** Encoding is CPU- or GPU-heavy. Use spot instances for the queue-driven workers (they’re retry-safe), encode popular videos in more efficient codecs (AV1) to cut bandwidth, and use per-title encoding (bitrate ladders tuned to each video’s complexity; cartoons need far fewer bits than sport).

**5. View counts.** Players send heartbeat events to a stream; aggregate in near real time with deduplication to filter bots and repeated refreshes. Exact counts can be reconciled later in batch.

## Scaling, failures and trade-offs

| Concern | Approach |
| --- | --- |
| Egress cost | The biggest bill: CDN with high cache hit ratio, efficient codecs, ISP-embedded caches at large scale |
| Transcode backlog | Queue-driven, autoscaled workers; priority for popular creators; chunk-level retries |
| Worker crash mid-chunk | Chunk jobs are idempotent: rerun the chunk; assemble only when all chunks succeed |
| Origin overload on viral video | Origin shield, request collapsing at the CDN, pre-warming |
| CDN outage | Multi-CDN; players fail over to another manifest host |
| Storage growth | Petabytes per day: lifecycle unpopular renditions to cheaper tiers; re-generate rare renditions on demand |
| Live streaming variant | Ingest RTMP/SRT → real-time transcoding → short segments (low-latency HLS) → CDN; latency of a few seconds |

**Trade-offs to state:** more renditions give smoother playback but cost more storage and encoding; shorter segments cut latency but increase requests and overhead; encoding everything up front is simpler, while just-in-time packaging saves storage for rarely watched content.

## Interview tips and follow-ups

Split the answer into upload/processing and playback straight away. Name adaptive bitrate streaming and the CDN as the heart of playback, and parallel chunked transcoding as the heart of processing.

**Likely follow-ups**

- [ ] How does the player decide which quality to play?
- [ ] A 3-hour 4K upload must be watchable within 10 minutes. How?
- [ ] How do you keep bandwidth costs under control?
- [ ] A video goes viral in one country. What happens at the CDN and origin?
- [ ] How would you add live streaming?
- [ ] How do you resume a 10 GB upload after the connection drops?

**Common mistakes:** streaming video through application servers; transcoding a whole video on one machine; ignoring CDN and egress cost; storing video in a database.

**Related docs:** Interview 3 (Pastebin: object storage pattern), Interview 26 (Live stream chat), Masterclass 12 (Batch and stream processing).
