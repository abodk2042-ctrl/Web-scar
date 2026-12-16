# Security Specification — SCAR7 Social Hub & Admin Studio

## 1. Data Invariants
1. **No PII Storage**: Public collections (`siteConfig`, `socialLinks`, `siteMetrics`) never store user emails, phone numbers, or private identifiers.
2. **Admin-Only Configuration & Link Publishing**: Only verified admin accounts (`request.auth.token.email_verified == true` and either the bootstrapped owner email `ii3179050@gmail.com` or an existing UID in `/admins/{uid}`) may create, update, or delete `/siteConfig`, `/socialLinks`, or `/admins`.
3. **Public Read & Scoped List**: Public visitors can read `/siteConfig/main`, `/siteMetrics/views`, and list `/socialLinks` strictly where `resource.data.enabled == true`. Disabled links remain hidden from non-admin list queries.
4. **Atomic View Counter Guard**: Unauthenticated visitors may increment `/siteMetrics/views` by exactly `+1` (`incoming().count == existing().count + 1`) with `incoming().updatedAt == request.time`. Arbitrary count jumps or extra fields are denied.
5. **Strict Schema & Size Bounds**: Every document write validates exact allowed/required keys (`hasAll` + `hasOnly`), string length bounds, enum allowlists, URL regex (`^https?://.+`), and server timestamps (`request.time`).

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated write to `/siteConfig/main` -> `PERMISSION_DENIED`.
2. Authenticated non-admin (`random@gmail.com`) creating a link in `/socialLinks` -> `PERMISSION_DENIED`.
3. Email spoofing (`ii3179050@gmail.com` with `email_verified: false`) updating `/siteConfig/main` -> `PERMISSION_DENIED`.
4. Self-privilege escalation writing `/admins/{attackerUid}` as non-admin -> `PERMISSION_DENIED`.
5. Shadow field injection (`isVerified: true`) into `/siteConfig/main` -> `PERMISSION_DENIED`.
6. Ghost field injection into `/socialLinks/{id}` update -> `PERMISSION_DENIED`.
7. Malicious `javascript:alert(1)` URL injected into `/socialLinks/{id}` -> `PERMISSION_DENIED`.
8. Oversized 1MB string injected into `displayName` or `bioLine1` -> `PERMISSION_DENIED`.
9. Client-spoofed `updatedAt` timestamp not equal to `request.time` -> `PERMISSION_DENIED`.
10. Overwriting immutable `createdAt` during `/socialLinks/{id}` update -> `PERMISSION_DENIED`.
11. View counter tampering (`count: 999999`) on `/siteMetrics/views` by public visitor -> `PERMISSION_DENIED`.
12. Unscoped `list` query attempting to read disabled `/socialLinks` as a public user -> `PERMISSION_DENIED`.
