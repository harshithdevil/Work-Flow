# TeamFlow Firestore Security Specification

## 1. Data Invariants
1. Default deny catch-all rejects every unauthenticated or unlisted path.
2. `users/{uid}` documents are readable by signed-in users (to support owner email lookup and teammate display names/avatars) and writable exclusively by `request.auth.uid == uid`, with immutable `uid` and server `createdAt == request.time`.
3. `projects/{projectId}` documents are readable and queryable (`list`) ONLY when `request.auth.uid in resource.data.memberIds`.
4. `projects/{projectId}` creation requires `ownerId == request.auth.uid`, `request.auth.uid in memberIds`, bounded `memberIds` (1..25 strings), valid `color`, non-empty bounded `name` and `description`, and `createdAt == request.time`.
5. Only the project `ownerId` can delete a project or modify `memberIds`; `ownerId` and `createdAt` are immutable after creation; `ownerId` must remain inside `memberIds`.
6. `projects/{projectId}/tasks/{taskId}` access is strictly gated by `get(/databases/$(database)/documents/projects/$(projectId))` checking `request.auth.uid in project.data.memberIds`.
7. Tasks require non-empty `title` (1..120), `status in ['Pending', 'In Progress', 'Completed']`, `deadline is timestamp`, immutable `createdBy` and `createdAt`, and `assigneeId` belonging to the parent project's `memberIds` (or `''` / unchanged on member removal cleanup).
8. Only the parent project `ownerId` or the task `createdBy` may delete a task.

## 2. Adversarial ("Dirty Dozen") Payloads
1. Unauthenticated read of `/users/{uid}` or `/projects/{projectId}` -> PERMISSION_DENIED.
2. Signed-in user writing `/users/{otherUid}` -> PERMISSION_DENIED.
3. Shadow field injection `{ uid, displayName, email, photoURL, createdAt, isAdmin: true }` on `/users/{uid}` -> PERMISSION_DENIED.
4. Client-spoofed `createdAt` timestamp (not `request.time`) on project create -> PERMISSION_DENIED.
5. Creating project with `ownerId != request.auth.uid` -> PERMISSION_DENIED.
6. Non-member reading `/projects/{projectId}` or querying `/projects` without membership -> PERMISSION_DENIED.
7. Non-owner member modifying `memberIds` or deleting `/projects/{projectId}` -> PERMISSION_DENIED.
8. Owner removing themselves from `memberIds` -> PERMISSION_DENIED.
9. Creating task in a project where `request.auth.uid` is not in parent `memberIds` -> PERMISSION_DENIED.
10. Creating task with empty `title` (`""`) or invalid `status` (`"Overdue"`) -> PERMISSION_DENIED.
11. Creating task with oversized `title` (> 120 chars) or invalid document ID (`"../bad"`) -> PERMISSION_DENIED.
12. Non-owner non-creator member deleting another member's task -> PERMISSION_DENIED.
