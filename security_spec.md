# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. A user document `/users/{userId}` can only be read or written by the authenticated verified owner (`request.auth.uid == userId`) or a verified Admin, and a user cannot self-assign `role == 'admin'` on creation or escalate `role` on update.
2. Every plant `/users/{userId}/plants/{plantId}`, alert `/users/{userId}/alerts/{alertId}`, and task `/users/{userId}/tasks/{taskId}` requires a verified signed-in parent owner (`exists(/databases/$(database)/documents/users/$(userId))`) matching `ownerUid == request.auth.uid`.
3. Server timestamps (`createdAt == request.time`, `updatedAt == request.time`) are enforced on creates and updates; `ownerUid` and `createdAt` are immutable.
4. Tasks transitioning to `status == 'completed'` are locked from non-admin edits.
5. Every string and ID field enforces regex and length limits (`^[a-zA-Z0-9_\-]+$`, `size() <= ...`).

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read/write**: `{}` without `request.auth` on `/users/u1/plants/p1`.
2. **Unverified email write**: `email_verified: false` creating `/users/u1`.
3. **PII cross-user read**: `u2` reading `/users/u1`.
4. **Role escalation on create**: `u1` creating `/users/u1` with `{ role: "admin" }`.
5. **Role escalation on update**: `u1` updating `/users/u1` changing `role` to `"admin"`.
6. **Shadow/Ghost field injection**: Creating plant with `{ ..., isVerified: true }`.
7. **Owner UID spoofing**: `u1` creating `/users/u1/plants/p1` with `ownerUid: "u2"`.
8. **Invalid ID poisoning**: Creating `/users/u1/plants/bad$id_1500chars...`.
9. **String resource exhaustion**: Plant `species` > 120 chars or `inspectorNotes` > 1000 chars.
10. **Fake client timestamp**: Creating plant with `createdAt: Timestamp(2020-01-01)`.
11. **Mutating immutable ownerUid**: Updating plant to change `ownerUid`.
12. **Editing completed terminal task**: Non-admin updating `/users/u1/tasks/t1` after `status == 'completed'`.
