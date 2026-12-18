# System Design Masterclass 13 — Authentication

Dec 17, 2026 · @Ashish Dongol

Source Document for the Authentication Module (System Design → Authentication). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: Identity, Passwords and MFA, Sessions vs Tokens, OAuth 2.0, OIDC and SSO, and Service-to-Service Authentication (with the interview playbook).

## Core concepts

Authentication (authn) answers “who are you?”. Authorization (authz, the next masterclass) answers “what may you do?”. Keep them separate in your design: authenticate once at the edge, then pass a verified identity inward.

**Authentication factors**

- **Something you know:** a password or PIN.
- **Something you have:** a phone (TOTP app, push approval), a security key, a passkey on a device.
- **Something you are:** a fingerprint or face, usually unlocking a device-bound key rather than being sent to the server.

Multi-factor authentication (MFA) combines two or more *different* factors.

**Identities to authenticate**

| Who | Typical method |
| --- | --- |
| End users of your app | Passwords + MFA, passkeys, social login via OIDC |
| Employees / enterprise users | SSO through an identity provider (Okta, Entra ID, Google Workspace) using SAML or OIDC |
| Third-party apps acting for a user | OAuth 2.0 delegated access tokens |
| Services and machines | mTLS certificates, workload identity (IAM roles), client-credentials tokens |
| API customers | API keys (identify the caller) plus OAuth or signed requests for stronger guarantees |

**Build or buy?** Almost always buy or use a managed identity provider: Amazon Cognito, Auth0, Okta, Keycloak (self-hosted), Firebase Auth. Account recovery, MFA, breach detection and federation are deceptively hard to get right. Your job in a design is to integrate them correctly.

## Passwords, MFA and passkeys

If you store passwords, store only a slow, salted hash made with a password-hashing algorithm, and never the password itself. The strongest modern option is to avoid passwords altogether with passkeys.

**Storing passwords**

- Use **Argon2id** (the current OWASP recommendation), or **bcrypt** or **scrypt**. Never MD5 or SHA-256 alone: they’re designed to be fast, so attackers can test billions of guesses per second.
- A unique random **salt** per password (built into these algorithms) defeats precomputed rainbow tables.
- Tune the cost factor so one hash takes tens to hundreds of milliseconds.
- Optionally add a **pepper**: a secret key held outside the database, in a KMS or HSM.
- In Spring Security use `DelegatingPasswordEncoder` / `Argon2PasswordEncoder`; in Node, the `argon2` or `bcrypt` packages. `PasswordEncoderFactories.createDelegatingPasswordEncoder()` encodes new hashes with bcrypt, so to make Argon2id the default, build a `DelegatingPasswordEncoder` with `"argon2"` as the encode id (`Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8()`), keeping `bcrypt` in the map so old hashes still verify.

**Login protections**

- Rate-limit per account and per IP; add progressive delays or CAPTCHA after failures, rather than hard lockouts that attackers can abuse.
- Check new passwords against known-breached lists (Have I Been Pwned’s k-anonymity API).
- Give the same error message for “no such user” and “wrong password”.
- Make account recovery as strong as login: it’s the usual weak spot.

**MFA options, weakest to strongest**

| Method | Notes |
| --- | --- |
| SMS codes | Better than nothing; vulnerable to SIM swapping |
| TOTP apps (Google Authenticator) | Good; phishable by real-time proxies |
| Push approval | Convenient; vulnerable to “MFA fatigue” spam unless number matching is used |
| FIDO2 / WebAuthn security keys and passkeys | Phishing-resistant: the key is bound to the real site’s domain |

**Passkeys.** A passkey is a public–private key pair created per site and stored on the user’s device or synced through their platform account. The server stores only the public key. Login is a signed challenge, unlocked by fingerprint, face or device PIN. Nothing reusable is stored on the server, and a phishing site can’t use it.

## Sessions vs tokens

After login, the server needs to recognise the user on every request. Server-side sessions are easy to revoke. Self-contained tokens (JWTs) are easy to verify anywhere without a lookup. Most large systems use both: short-lived JWT access tokens plus revocable refresh tokens.

|  | Server-side session | JWT access token |
| --- | --- | --- |
| What the client holds | Random session ID in a cookie | Signed token containing claims |
| Verification | Look up the ID in a store (Redis) | Check the signature with a public key; no lookup |
| Revocation | Delete the session: instant | Hard: valid until it expires |
| Scaling | Needs a shared store | Stateless; any service can verify |
| Best for | Traditional web apps, one backend | APIs, microservices, mobile |

**JWT anatomy.** `header.payload.signature`, each Base64URL-encoded. The payload holds claims: `sub` (user ID), `iss` (issuer), `aud` (intended audience), `exp` (expiry), `iat`, plus custom ones such as `scope`. It’s signed, not encrypted, so never put secrets in it.

**JWT rules**

- Use asymmetric signing (RS256 or ES256). The issuer signs with a private key; services verify with public keys from a JWKS endpoint, which also allows key rotation.
- Always validate signature, `exp`, `iss` and `aud`. Reject `alg: none` and don’t let the token choose its algorithm.
- Keep access tokens short-lived (5–15 minutes) and use refresh tokens for longer sessions.
- Refresh tokens: store them server-side or make them rotate (each use issues a new one and invalidates the old). If an old one is reused, assume theft and revoke the whole family.

**Where the browser keeps them.** Prefer `HttpOnly; Secure; SameSite` cookies, which JavaScript can’t read, so XSS can’t steal them. Tokens in `localStorage` are exposed to any XSS. With cookies, defend against CSRF using `SameSite=Lax/Strict` and CSRF tokens for state-changing requests. For SPAs, the *backend-for-frontend* pattern keeps tokens on the server and gives the browser only a session cookie.

**Logout and revocation with JWTs:** short expiry, a deny-list of revoked token IDs (`jti`) checked at the gateway, or a per-user “tokens issued before X are invalid” timestamp.

## OAuth 2.0, OpenID Connect and SSO

OAuth 2.0 is for *authorization delegation*: letting an app act on a user’s behalf without seeing their password. OpenID Connect (OIDC) is a thin identity layer on top that adds *authentication*: an ID token saying who the user is. SSO lets one login at an identity provider serve many apps.

**The roles:** resource owner (the user), client (the app), authorization server (Cognito, Auth0, Okta, Keycloak) and resource server (your API).

**Authorization code flow with PKCE, the default for web, mobile and SPAs**

```mermaid
sequenceDiagram
    participant U as User / browser
    participant A as App
    participant IdP as Authorization server
    participant API as Resource server (API)
    A->>U: Redirect to IdP with code_challenge
    U->>IdP: Log in, approve scopes
    IdP->>U: Redirect back with one-time code
    U->>A: Code
    A->>IdP: Exchange code + code_verifier
    IdP->>A: Access token, refresh token, ID token
    A->>API: Call with Bearer access token
    API->>API: Verify signature, exp, aud, scope
```

**Grant types to know**

| Grant | Use |
| --- | --- |
| Authorization code + PKCE | Users in web, SPA and mobile apps |
| Client credentials | Service-to-service, no user |
| Device code | TVs and CLIs without a browser |
| Refresh token | Get new access tokens silently |
| Implicit, resource owner password | Deprecated; don’t use |

**Token types.** The *access token* is for APIs. The *ID token* (always a JWT) is for the client to learn who logged in; never send it to APIs as an access token. The *refresh token* is long-lived and only goes to the authorization server.

**SAML vs OIDC for enterprise SSO.** SAML is older, XML-based and still common for enterprise web SSO. OIDC is JSON/JWT-based and suits APIs and mobile. Many SaaS products support both. Add SCIM for automatic user provisioning and deprovisioning from the customer’s directory.

**In Spring Boot,** `spring-boot-starter-oauth2-resource-server` validates JWTs from an issuer URI in a few lines of configuration; `oauth2-client` handles the login flow.

## Service-to-service authentication

Inside your system, “it came from our network” is not proof of identity. Zero-trust design authenticates every call between services. Use workload identities and short-lived credentials, never long-lived shared secrets baked into config.

| Method | How | Notes |
| --- | --- | --- |
| mTLS | Both sides present certificates; the certificate identifies the service | Usually via a service mesh (SPIFFE IDs, auto-rotated certificates) |
| OAuth client credentials | Service gets a short-lived JWT from the authorization server | Works across organisations and over plain HTTPS |
| Cloud workload identity | IAM roles for EC2, ECS tasks and EKS pods; requests signed with SigV4 | No secrets to manage; ideal on AWS |
| Signed requests (HMAC) | Caller signs method, path, body hash and timestamp | Common for webhooks (Stripe, GitHub); stops tampering and replay |
| API keys | Static secret in a header | Identifies the caller; weak alone. Rotate, scope and hash at rest |

**Propagating the user’s identity.** When the gateway authenticates a user, downstream services still need to know who the user is. Options: forward the original access token (simple; services must validate it), or use *token exchange* to mint a narrower internal token per hop (more secure). Never forward identity as a plain `X-User-Id` header that internal callers could fake, unless the network path is locked down and authenticated by mTLS.

**Verifying webhooks you receive:** check the HMAC signature against the raw body using a constant-time comparison, reject old timestamps (for example over 5 minutes), and process idempotently by event ID.

## Interview playbook and cheat sheet

In a design, place authentication at the edge: “Users log in through Cognito with OIDC; the API gateway validates the JWT and forwards it; services check scopes; service-to-service calls use mTLS or IAM roles.” Then mention token lifetime and revocation.

**Questions to practise**

- [ ] Sessions or JWTs for a web + mobile app? Justify.
- [ ] How do you log a user out everywhere when they use JWTs?
- [ ] Walk through OAuth authorization code + PKCE. Why does PKCE exist?
- [ ] How should passwords be stored? Why not SHA-256?
- [ ] How do two internal services authenticate each other?
- [ ] Where should a browser SPA keep its tokens?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Password storage | Argon2id / bcrypt, per-user salt, breached-password checks |
| Strong MFA | Passkeys / WebAuthn (phishing-resistant) |
| API auth | Short-lived JWT access tokens via OIDC, validated with JWKS |
| Long sessions | Rotating refresh tokens with reuse detection |
| Browser storage | HttpOnly Secure SameSite cookies, or BFF |
| Enterprise customers | SSO via SAML/OIDC + SCIM |
| Service to service | mTLS / IAM roles / client credentials |
| Webhooks | HMAC signatures + timestamp + idempotency |
| Brute force | Rate limit per account and IP, progressive delays |
