# CDN masterclass

Dec 17, 2026 · @Ashish Dongol

Source Document for the CDN Module (System Design → CDN). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: How a CDN Works (distance and the request path), Cache Keys and Headers, Invalidation and Versioned Assets, and Security and Edge Compute (with the interview playbook).

## What a CDN is and why distance matters

A content delivery network (CDN) is a fleet of caching servers in hundreds of cities that serves content from close to the user, so most requests never travel to your origin. It cuts latency, offloads your servers, and absorbs traffic spikes and attacks.

**Why distance dominates:** light in fibre covers about 200 km per millisecond. A round trip from Melbourne to US East is roughly 200 ms before your server does any work. A new HTTPS connection needs several round trips (TCP, then TLS, then the request), so a page with dozens of assets pays that cost many times over. An edge location in Melbourne answers in a few milliseconds.

**What a CDN gives you**

| Benefit | How |
| --- | --- |
| Lower latency | Content cached near users. TCP and TLS end at the edge, and long-haul connections back to the origin are kept open and reused. |
| Less load on the origin | A 95% cache hit ratio means the origin sees only 1 in 20 requests |
| Absorbs spikes | A viral post or product launch is served from cache, so it doesn’t melt the origin |
| Security | DDoS absorption at the edge, a WAF, TLS, and the origin hidden from the public internet |
| Lower cost | Data transfer out from a CDN is usually cheaper than serving it from the origin |

**The metric to watch is the cache hit ratio.** Everything below (cache keys, headers, versioning) exists to push it up without serving users stale or wrong content.

## How a request flows

DNS sends the viewer to the nearest edge location, also called a point of presence (POP). On CloudFront, a miss there goes to a larger regional edge cache, then optionally to Origin Shield, and only then to your origin.

*Diagram: Most requests end at the edge; each miss goes one layer deeper (CDN request path · edge, regional cache, Origin Shield, origin)*

Each layer collapses duplicate requests. Many POPs share one regional cache, and with Origin Shield every regional cache shares one extra layer, so a popular object is fetched from the origin about once rather than once per city.

## What to cache and how cache keys work

The cache key decides when two requests count as “the same”. By default it’s usually the host plus the path. Every header, cookie or query string you add to the key splits the cache into more variants and lowers the hit ratio.

| Content | Cache it? | Typical TTL | Notes |
| --- | --- | --- | --- |
| Versioned static assets (`app.3f9c2a.js`, images, fonts) | Yes, at the edge and in the browser | 1 year, `immutable` | The filename changes whenever the content does, so it never needs invalidating |
| HTML for a static or SSG site | Yes, briefly | Seconds to minutes, plus `stale-while-revalidate` | Gives instant updates without a purge on every deploy |
| Public API responses (product catalogue, prices shown to everyone) | Yes | 10–60 seconds | “Micro-caching” absorbs huge spikes. Recheck the price at checkout. |
| Personalised responses (a cart, `/me`) | No, or only per user in the browser | — | Mark them `private`. Caching them in a shared cache leaks one user’s data to another. |
| Video segments (HLS, DASH) | Yes | Long for VOD, seconds for live | Large objects with a high hit ratio |
| POST, PUT, DELETE | No | — | The CDN just proxies them, though they still benefit from the edge connection |

**Cache key hygiene**

- Forward only the query strings, headers and cookies the origin actually uses. `?utm_source=` should never split the cache.
- Normalise the inputs: sort query parameters, lowercase them, and collapse `Accept-Encoding` to a few values.
- Don’t vary on the whole `User-Agent`. Vary on a device class (mobile or desktop) if you must.
- Origin request policy and cache policy are separate in CloudFront. You can forward a header to the origin without adding it to the cache key.

## HTTP caching headers

The origin controls caching through response headers. Get them right and both the CDN and the browser cache behave correctly. Get them wrong and you either serve stale data or cache nothing.

| Header or directive | Meaning | Example |
| --- | --- | --- |
| `Cache-Control: max-age=N` | Browsers and shared caches may reuse the response for N seconds | `max-age=31536000, immutable` for hashed assets |
| `s-maxage=N` | A TTL for shared caches (the CDN) only, overriding `max-age` there | `max-age=0, s-maxage=60`: the browser always rechecks, the CDN caches for 60 s |
| `private` | Only the user’s browser may store it, never a CDN | Account pages |
| `no-cache` | May be stored, but must be revalidated with the origin before each use | HTML that must always be current |
| `no-store` | Never store it anywhere | Banking responses, one-time tokens |
| `stale-while-revalidate=N` | Serve the stale copy for up to N seconds while fetching a fresh one in the background | Users never wait on a refresh |
| `stale-if-error=N` | Serve the stale copy if the origin is failing | Keeps the site up during an outage |
| `ETag` and `If-None-Match` | A content fingerprint for conditional requests. An unchanged resource returns `304 Not Modified` with no body. | Saves bandwidth on revalidation |
| `Last-Modified` and `If-Modified-Since` | The same idea, using a timestamp | A weaker fallback to `ETag` |
| `Vary: Accept-Encoding` | Store a separate copy per value of that request header | Gzip vs Brotli. Avoid `Vary: Cookie`, which effectively disables caching. |
| `Age` (response) | How long the copy has sat in the cache | Useful for debugging hits |

**Rule of thumb:** use long TTLs on immutable, versioned URLs and short TTLs plus `stale-while-revalidate` on anything with a stable URL. Mark anything user-specific `private`.

## Invalidation and versioned assets

The best invalidation is one you never have to do. Put a content hash in the filename (`main.3f9c2a.css`) so every change produces a new URL. Cache it forever, and let the HTML, which has a short TTL, point to the new name.

**Options from best to worst**

1. **Versioned URLs.** Build tools (Vite, webpack, Next.js) hash file names automatically. A deploy needs no purge, and rolling back is instant.
2. **A short TTL plus `stale-while-revalidate`.** Content updates within seconds without any purge calls.
3. **Tag-based purge** (surrogate keys in Fastly and Cloudflare Enterprise). Purges every object tagged `product-123` when that product changes, without knowing every URL.
4. **Path invalidation** (CloudFront `CreateInvalidation` on `/index.html` or `/images/*`). It works, but propagation isn’t instant, it costs money beyond a free tier, and if you rely on it you’ll eventually forget a path.

**Deploy order matters.** Upload new hashed assets first, then publish the HTML that references them. The reverse order makes users load HTML that points to files that don’t exist yet.

## Security and edge compute

The edge is now also where you block attacks and run small pieces of logic, before a request ever reaches your Region.

**Security at the edge**

- **DDoS absorption:** large volumetric attacks are spread across the whole edge network instead of landing on your origin. On AWS, CloudFront includes Shield Standard.
- **WAF rules:** block SQL injection and XSS patterns, rate-limit by IP, and apply geo-blocking and bot control, all at the edge.
- **Lock down the origin:** only the CDN should reach it. For S3, use Origin Access Control (OAC) and a bucket policy that allows only your distribution. For an ALB, restrict it to CloudFront’s managed prefix list and require a secret header.
- **Signed URLs and signed cookies:** time-limited access to private content such as paid videos and downloads.
- **TLS everywhere:** HTTPS from the viewer to the edge and from the edge to the origin, with modern protocols (HTTP/2, HTTP/3).

**Edge compute on CloudFront**

|  | [CloudFront Functions](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/edge-functions-choosing.html) | [Lambda@Edge](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/edge-functions-choosing.html) |
| --- | --- | --- |
| Runs at | Every edge location (POP) | Regional edge caches |
| Duration and size | Under a millisecond. 2 MB memory, 10 KB of code. | Several milliseconds or more. Up to 10 GB memory on origin events, 50 MB of code. |
| Scale | Millions of requests per second | Up to 10,000 requests per second per Region |
| Language | JavaScript | Node.js and Python |
| Good for | URL rewrites and redirects, header changes, JWT checks, A/B bucketing, cache-key normalisation | Calling other services, reading request bodies, image resizing, dynamic origin selection |

Use CloudFront Functions by default for request tweaks. Reach for Lambda@Edge only when you need network calls, larger code or more time.

## Interview playbook and self-check

**When a CDN comes up in a design round, cover:** what is cacheable and for how long, the cache key, how you invalidate (ideally with versioned URLs), how the origin is protected (OAC, WAF), how you handle personalised content (`private`, or edge logic plus API calls), and which metric you watch (the cache hit ratio, and origin requests per second).

**Traps:** caching a response that sets cookies or carries user data, `Vary: Cookie`, a cache key that includes tracking parameters, relying on purges for every deploy, and leaving the origin publicly reachable around the CDN.

- 1\. After a deploy, some users get a blank page for 10 minutes. The HTML references `main.abc.js`, which returns 404. What happened, and how do you prevent it?

  The HTML went live before the new hashed assets were uploaded, or the old assets were deleted while cached HTML still pointed to them. Upload assets first, publish HTML last, and keep old assets for a while after each deploy.
- 2\. Your cache hit ratio is 30% on product pages that rarely change. Where do you look first?

  At the cache key. Something is probably splitting it: tracking query strings, a forwarded cookie or `User-Agent`, or `Vary` headers. Strip what the origin doesn’t need. Then check the TTLs, and whether the origin sends `no-cache` or `Set-Cookie` on those pages.
- 3\. User A sees user B's account page. What went wrong?

  A shared cache stored a personalised response: it was missing `Cache-Control: private` or `no-store`, and the cache key ignored the auth cookie or header. Mark user-specific responses `private` and bypass the CDN cache for authenticated paths.
- 4\. A flash sale expires a hot page, and the origin gets 20,000 requests in one second. Which CDN features protect it?

  Request collapsing at regional edge caches, which sends one origin fetch per object, plus Origin Shield as a single extra cache layer in front of the origin, and `stale-while-revalidate` so users get the stale copy while one request refreshes it.

**Sources:** [How CloudFront delivers content](https://docs.aws.amazon.com/nl_nl/AmazonCloudFront/latest/DeveloperGuide/HowCloudFrontWorks.html) · [Use CloudFront Origin Shield](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/origin-shield.html) · [CloudFront Functions vs Lambda@Edge](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/edge-functions-choosing.html)
