# iJobConnect Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: Private account data (`email`, `phone`, `verificationDocNote`, `address`) in `/users/{userId}` can only be read by `userId` or a verified admin.
2. **No Self-Admin or Self-Verification**: A user creating or updating `/users/{userId}` cannot assign `role: 'admin'` or set `verificationStatus: 'verified'`.
3. **Owner-Bound Jobs & Matches**: Employers can only create/update jobs where `employerId == request.auth.uid`, and can only create matches for jobs they own.
4. **Action-Based State Transitions**: Matches transition strictly along `offered -> accepted/declined`, `accepted -> confirmed`, `confirmed -> completed`. Workers can only accept/decline their own offers or rate the employer once completed; employers can only confirm/complete or rate the worker once completed.
5. **Terminal State Locking**: Completed/closed/expired jobs and completed matches cannot have core terms mutated by non-admins.
6. **Strict Schema & Size Bounds**: Every write validates required/allowed keys (`hasAll` + `hasOnly`), types, string lengths, array limits, and server timestamps (`request.time`).
7. **Admin Bootstrapping**: Admin privileges require `email == 'mondayodoh94@gmail.com' && email_verified == true` or an existing `/admins/{uid}` document.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation**: `create /users/{uid}` with `role: 'admin'`.
2. **Self-Verification Spoof**: `update /users/{uid}` changing `verificationStatus` from `'unverified'` to `'verified'`.
3. **Shadow Ghost Field**: `create /jobs/{jobId}` with extra unexpected key `isVerified: true`.
4. **PII Cross-Read**: Signed-in non-admin user calling `get /users/{otherUid}`.
5. **Unscoped List Query**: Non-admin user calling `list /users` or `list /auditLogs`.
6. **ID Poisoning**: `create /jobs/{1500_char_id}` failing `isValidId()`.
7. **Employer Spoofing**: User A creating a job with `employerId: 'userB'`.
8. **Orphaned/Forged Match**: User A creating a match for a `jobId` owned by User B.
9. **Match Worker Hijack**: User A accepting a match where `workerId == 'userB'`.
10. **State Shortcut**: Worker directly updating match `status` from `'offered'` to `'confirmed'`.
11. **Timestamp Forgery**: Creating a job with client-forged `createdAt` instead of `request.time`.
12. **Unverified Email Write**: Signed-in user with `email_verified: false` attempting a write.
