# Amber Pulse Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: `/users/{uid}` contains email addresses and master account state. Only the owning `uid` or a verified Admin may read or write it.
2. **Owner-Scoped Sub-Accounts**: Every `/characters/{characterId}` document carries an immutable `ownerUid`. Non-admins may only create characters with `ownerUid == request.auth.uid`, and may never reassign `ownerUid`.
3. **No Self-Promotion to Admin or Founder**: Non-admins cannot write to `/admins/{uid}`, cannot set `isFounder: true` or `vipPermanentFree: true` on `/users/{uid}`, and cannot assign `jobSlots` directly on character creation.
4. **Job Pay Cap**: Admin-created custom job roles (`isCoreRole == false`) must have `weeklyPay >= 0 && weeklyPay <= 100`.
5. **Club Launch Gate**: Player-submitted clubs MUST be created with `status == 'pending'`. Only Admins may transition a club to `'approved'` or `'rejected'`.
6. **Mutual Relationship Approval**: Relationship requests must start as `'pending'` from the sender (`fromOwnerUid == request.auth.uid`), and only the recipient (`toOwnerUid == request.auth.uid`) or an Admin may approve or reject them.
7. **Strict Timestamps & Size Bounds**: Every string field has a `.size()` limit; every array field has a `.size()` bound; document IDs are validated via `isValidId()`.
8. **Private Mail**: `/messages/{messageId}` documents are readable only by `fromOwnerUid`, `toOwnerUid`, or an Admin.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/victim_uid`.
2. Non-owner reading `/users/other_uid` containing email PII.
3. Creating `/users/{uid}` with `isFounder: true` and `vipPermanentFree: true` by a non-founder email.
4. Creating `/admins/{uid}` by a regular authenticated user.
5. Creating `/characters/{id}` with `ownerUid` set to another player's UID (Identity Spoofing).
6. Updating `/characters/{id}` to overwrite `ownerUid` or inject a ghost field `isAdmin: true` (Shadow Update).
7. Updating `/characters/{id}` with a 2,000-character string in `name` (Resource Poisoning).
8. Creating a `/clubs/{id}` document with `status: 'approved'` as a regular user (State Shortcutting).
9. Creating a `/jobRoles/{id}` non-core role with `weeklyPay: 250` (violates $100/wk cap).
10. Approving a `/relationships/{id}` request by the sender (`fromOwnerUid`) instead of recipient (`toOwnerUid`).
11. Reading another user's private `/messages/{id}` document.
12. Creating `/divisionMessages/{id}` with a forged `authorOwnerUid`.
