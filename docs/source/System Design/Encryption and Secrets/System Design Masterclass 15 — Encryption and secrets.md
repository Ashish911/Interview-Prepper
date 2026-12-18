# System Design Masterclass 15 — Encryption and secrets

Dec 17, 2026 · @Ashish Dongol

Source Document for the Encryption and Secrets Module (System Design → Encryption and Secrets). Its Topics are built from it and may never contradict it, and any fact a Topic adds is written back here (ADR-0001). Topics, in order: Crypto Basics and TLS, Encryption at Rest and KMS, Secrets Management, and Hashing, Signing and Key Rotation (with the interview playbook).

## Fundamentals

Never invent your own cryptography. Use well-reviewed libraries and managed services, and spend your design effort on key management: who can use which key, where keys live, and how they rotate. That’s where real systems fail.

**Building blocks**

| Primitive | What it does | Use | Examples |
| --- | --- | --- | --- |
| Symmetric encryption | Same key encrypts and decrypts | Bulk data | AES-256-GCM, ChaCha20-Poly1305 |
| Asymmetric encryption | Public key encrypts, private key decrypts | Key exchange, wrapping small secrets | RSA-OAEP, ECDH (X25519) |
| Digital signature | Private key signs, public key verifies | JWTs, software releases, certificates | ECDSA (P-256), Ed25519, RSA-PSS |
| Hash | One-way fingerprint | Integrity, deduplication | SHA-256, SHA-3, BLAKE3 |
| MAC | Keyed hash proving integrity and origin | Webhooks, API request signing | HMAC-SHA256 |
| Password hash | Deliberately slow hash | Storing passwords | Argon2id, bcrypt |

**Use authenticated encryption.** Modes like AES-GCM provide confidentiality *and* detect tampering. Never reuse a nonce with the same GCM key, or security collapses.

**Three states of data**

- **In transit:** moving over a network → TLS.
- **At rest:** on disk, in a database, in backups → storage encryption plus key management.
- **In use:** in memory while processing → hardest; confidential computing (AWS Nitro Enclaves) for very sensitive workloads.

**Threat model first.** Disk encryption protects against stolen disks and decommissioned hardware. It does *not* protect against someone who compromises the running application or a database user, because they see decrypted data. Know which threat each layer addresses.

## Encryption in transit

Use TLS 1.2 or 1.3 everywhere, including inside your private network, since zero trust assumes the network is hostile. TLS gives confidentiality, integrity and server authentication; mTLS adds client authentication.

**How TLS 1.3 works, in brief**

1. Client sends supported cipher suites and a key share.
2. Server replies with its key share and its certificate, signed by a CA the client trusts.
3. Both derive the same session keys (ECDHE), giving *forward secrecy*: recording traffic today and stealing the server’s private key later doesn’t decrypt it.
4. Application data flows encrypted with AES-GCM or ChaCha20.

TLS 1.3 completes the handshake in one round trip (and can resume with zero), compared with two for TLS 1.2.

**Certificates**

- Public endpoints: certificates from AWS Certificate Manager (free, auto-renewing on ALB and CloudFront) or Let’s Encrypt.
- Internal mTLS: a private CA (AWS Private CA, HashiCorp Vault PKI, or the service mesh’s built-in CA) issuing short-lived certificates, rotated automatically.
- Monitor expiry. Expired certificates have caused many high-profile outages.

**Where TLS terminates.** Often at the load balancer or CDN, with plain HTTP behind it. For sensitive data or compliance (PCI DSS, healthcare), re-encrypt from the load balancer to the targets, or terminate in the service mesh sidecar.

**Hardening:** HSTS (`Strict-Transport-Security`) so browsers never use HTTP, disable old protocols (SSLv3, TLS 1.0/1.1), and prefer AEAD cipher suites.

## Encryption at rest and KMS

Cloud services encrypt at rest with one checkbox. The design question is whose keys, who can use them, and whether some fields need an extra layer that even database admins can’t read. Envelope encryption is the pattern that makes this scale.

**Envelope encryption**

```mermaid
flowchart LR
    KMS[KMS key\nnever leaves the HSM] -->|encrypts| DEK[Data key]
    DEK -->|AES-GCM encrypts| D[Your data]
    D --> S[(Store: ciphertext\n+ encrypted data key)]
```

1. Ask KMS for a data key (the `GenerateDataKey` call). It returns the key in plaintext *and* encrypted under your KMS key.
2. Encrypt the data locally with the plaintext data key, then wipe it from memory.
3. Store the ciphertext together with the *encrypted* data key.
4. To decrypt, send the encrypted data key to KMS (an access-controlled, logged call), get the plaintext key back, and decrypt locally.

The big data never travels to KMS, the master key never leaves the HSM, and every decryption is authorised and audited in CloudTrail. Rotating the master key doesn’t require re-encrypting all the data.

**Layers of at-rest encryption**

| Layer | Protects against | AWS example |
| --- | --- | --- |
| Storage / volume | Stolen disks, hardware disposal | EBS, RDS, S3 SSE-KMS, DynamoDB encryption |
| Database TDE | Database files copied off the server | RDS encryption, SQL Server TDE |
| Application / field-level | DB admins, SQL injection dumps, backups seen by too many people | Encrypt SSNs or card data in the app with the AWS Encryption SDK before storing |
| Tokenisation | Systems that only need a reference | Replace a card number with a token; the real value lives in a vault (keeps systems out of PCI scope) |

**Key choices.** AWS-managed keys are easiest. Customer-managed KMS keys give you control of key policies, rotation and the ability to revoke access (crypto-shredding). External or hold-your-own keys suit strict regulators.

**Searchable encrypted fields.** Store a keyed HMAC of the value (a “blind index”) next to the ciphertext so you can look up exact matches without decrypting.

## Secrets management

A secret is any credential that grants access: database passwords, API keys, signing keys, OAuth client secrets. The goal is no long-lived secrets at all where possible, and where they’re unavoidable, secrets that are stored centrally, fetched at runtime, scoped tightly and rotated automatically.

**Never do this**

- Hard-code secrets in source code or commit them to Git (even private repos; history keeps them forever).
- Bake them into Docker images or AMIs.
- Put them in plain environment variables in CI logs or Terraform state without protection.
- Share one credential across environments or services.

**Do this instead**

| Practice | How |
| --- | --- |
| Central secret store | AWS Secrets Manager, SSM Parameter Store (SecureString), HashiCorp Vault, Kubernetes Secrets with KMS encryption + External Secrets Operator |
| Identity instead of secrets | IAM roles for ECS tasks, EKS pod identity / IRSA, IAM database authentication; GitHub Actions OIDC to AWS instead of stored access keys |
| Dynamic secrets | Vault or Secrets Manager rotation creates short-lived DB credentials per service |
| Automatic rotation | Secrets Manager rotation Lambdas; apps fetch fresh values and handle reconnect |
| Least privilege | Each service can read only its own secrets (resource policies, Vault policies) |
| Detection | Secret scanning in CI and repos (GitHub secret scanning, gitleaks, trufflehog); pre-commit hooks |

**Fetching secrets at runtime in Spring Boot.** Spring Cloud AWS can load Secrets Manager and Parameter Store values as properties (`spring.config.import=aws-secretsmanager:...`). Cache them and refresh on rotation. In Node, use the AWS SDK with an in-memory cache, or the Parameters and Secrets Lambda extension.

**When a secret leaks:** revoke and rotate immediately (assume it’s already used), check audit logs for misuse, then remove it from history. Rotation first, clean-up second.

## Hashing, signing and key rotation

Hashing proves integrity, signing proves origin, and rotation limits the damage when a key leaks. Design every key so it can be rotated without downtime, which means storing a key identifier alongside everything it protects.

**Pick the right tool**

- **Is this file unchanged?** SHA-256 checksum.
- **Did this webhook come from us and stay unmodified?** HMAC-SHA256 with a shared secret.
- **Can anyone verify this came from us without being able to forge it?** Digital signature (Ed25519, ECDSA). Used for JWTs, software artefacts (Sigstore cosign), and document signing.
- **Store a password?** Argon2id or bcrypt, never a plain hash.
- **Pseudonymise an email for analytics?** Keyed HMAC, so outsiders can’t brute-force it from a list of emails.

**Zero-downtime rotation pattern**

1. Tag everything with a key ID (`kid` in JWT headers, a key version stored with ciphertext).
2. Add the new key; verifiers and decryptors accept both old and new.
3. Switch signers and encryptors to the new key.
4. Re-encrypt old data lazily on access, or in a background job, if required.
5. Retire the old key once nothing uses it, keeping it for decryption only if old backups need it.

Publish JWT verification keys through a JWKS endpoint listing current and next keys, so clients pick up new keys automatically.

**Crypto-shredding.** Encrypt each user’s or tenant’s data with its own key. Deleting the key makes all copies (including backups and logs) unreadable, which helps with GDPR erasure in immutable stores.

**Post-quantum note.** Large quantum computers would break RSA and elliptic-curve key exchange. NIST standardised ML-KEM and ML-DSA in 2024, and hybrid post-quantum key exchange is being rolled out in TLS. For design interviews it’s enough to mention crypto-agility: design so algorithms can be swapped.

## Interview playbook and cheat sheet

One sentence covers most designs: “TLS everywhere with mTLS inside, KMS-backed encryption at rest, field-level encryption for PII, secrets in Secrets Manager fetched by IAM role and rotated automatically.” Be ready to explain envelope encryption if asked.

**Questions to practise**

- [ ] Explain envelope encryption and why it’s used.
- [ ] A developer committed an AWS key to GitHub. What do you do, in order?
- [ ] How do you store credit card numbers? How do you reduce PCI scope?
- [ ] Encrypt-at-rest is on. Is the data safe from a compromised app server? Why not?
- [ ] How do you rotate a JWT signing key with no downtime?
- [ ] How can you delete one user’s data from immutable backups?

**Cheat sheet**

| Need | Answer |
| --- | --- |
| Data in transit | TLS 1.3, HSTS; mTLS internally |
| Data at rest | KMS-backed storage encryption |
| Highly sensitive fields | Application-level encryption or tokenisation |
| Bulk encryption with managed keys | Envelope encryption |
| App credentials | Secrets Manager / Vault, fetched at runtime |
| Even better | No secrets: IAM roles, OIDC federation, dynamic credentials |
| Integrity + origin | HMAC (shared) or signatures (public) |
| Key compromise readiness | Key IDs + rotation runbook |
| Erasure in immutable data | Per-user keys + crypto-shredding |
