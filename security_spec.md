# Security Spec: Masjid Digital Kota Surabaya

## 1. Data Invariants
1. Public mosque information (`settings`, `jumat_schedules`, `audio_tracks`, `finance_transactions`, `kajian_streams`, `announcements`) is publicly readable for all jamaah without requiring sign-in, and strictly contains ZERO private PII (no donor email, phone, or home address).
2. All writes (`create`, `update`, `delete`) across every collection are strictly restricted to the verified admin (`request.auth.token.email_verified == true` and `request.auth.token.email == 'devaindraa29@gmail.com'`, or explicit `/admins/{uid}` record).
3. Every document ID on single-document operations passes `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, max 128 chars).
4. Every write payload passes its dedicated `isValid[Entity](incoming())` helper enforcing required/allowed keys (`hasAll` + `hasOnly`), type safety, string length boundaries, numeric ranges, regex checks, and server timestamp equality (`request.time`).
5. Immutable fields (`authorId`, `createdAt`) cannot be changed on update.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Finance Create**: Anonymous user attempts `create` on `/finance_transactions/tx1` with `{ title: "Fake", amount: 999999999 }`.
2. **Non-Admin Verified User Write**: Authenticated verified user `attacker@gmail.com` attempts `create` on `/announcements/a1`.
3. **Spoofed Unverified Admin Email**: Authenticated user with `email: "devaindraa29@gmail.com"` and `email_verified: false` attempts `update` on `/settings/masjid`.
4. **Shadow Field Injection**: Admin attempts `create` on `/finance_transactions/tx2` adding ghost key `isAudited: true`.
5. **Poisoned Document ID**: Admin attempts `create` on `/jumat_schedules/bad$id!@#...` (or >128 chars).
6. **Negative / Zero Cash Amount**: Admin attempts `create` on `/finance_transactions/tx3` with `amount: -50000`.
7. **Invalid Date Format**: Admin attempts `create` on `/jumat_schedules/j1` with `date: "26/12/2026"`.
8. **Forged Client Timestamp**: Admin attempts `create` on `/announcements/a2` with `createdAt: Timestamp(2020-01-01)`.
9. **Mutable AuthorId Tamper**: Admin attempts `update` on `/audio_tracks/t1` changing `authorId` to `"other-uid"`.
10. **Invalid Stream Quality Enum**: Admin attempts `create` on `/kajian_streams/k1` with `quality: "8K ULTRA"`.
11. **Oversized String DoS**: Admin attempts `create` on `/announcements/a3` with `message` exceeding 500 chars.
12. **Self-Assigned Admin Escalation**: Non-admin user attempts `create` on `/admins/{theirUid}` with `{ role: "admin" }`.
