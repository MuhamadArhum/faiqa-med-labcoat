# FAIQORA MED™ Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Admin Authority & Email Verification**: Only verified Google accounts (`request.auth.token.email_verified == true`) matching the bootstrapped owner (`muhamadarhum425@gmail.com`) or listed in `/admins/{uid}` satisfy `isAdmin()`.
2. **Product Catalog Integrity**: Anyone may read `/products/{productId}`, but only `isAdmin()` may create, update, or delete products. All product strings, arrays, prices, and server timestamps (`request.time`) are strictly bounded and validated.
3. **PII Isolation (Split Collection)**: Customer PII (`fullName`, `phone`, `address`, `notes`) exists ONLY in `/orders/{orderId}`. Reading or listing `/orders` is strictly `isAdmin()`. Public order tracking uses `/orderTracking/{orderId}` with `allow list: if false` and single-document `get` by exact ID, containing zero phone numbers, addresses, or recipient names.
4. **Atomic Order Creation (`existsAfter`)**: Creating `/orders/{orderId}` requires `/orderTracking/{orderId}` to exist after the batch (`existsAfter`), ensuring order records and public tracking projections stay synchronized.
5. **Immutable Checkout Status & Server Timestamps**: Public order creation MUST have `status == 'Pending'`, `createdAt == request.time`, and `updatedAt == request.time`. Only `isAdmin()` may transition order statuses or add `adminNote`.
6. **Promo Code Scraping Prevention**: Storefront customers may `get` `/promoCodes/{code}` by exact code only (`allow list: if isAdmin()`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Admin Email Spoof**: Auth token `{ email: "muhamadarhum425@gmail.com", email_verified: false }` attempts to `list /orders` -> `PERMISSION_DENIED`.
2. **Non-Admin Authenticated User**: Signed-in verified customer `{ email: "customer@gmail.com" }` attempts to `list /orders` or `update /products/{id}` -> `PERMISSION_DENIED`.
3. **Self-Assigned Admin Escalation**: Non-admin user attempts `setDoc(/admins/{uid}, { uid, email, label: "Hacker", ... })` -> `PERMISSION_DENIED`.
4. **Order PII Scraping via List**: Unauthenticated or non-admin user attempts `getDocs(collection(db, "orders"))` -> `PERMISSION_DENIED`.
5. **Tracking Collection Enumeration**: Unauthenticated user attempts `getDocs(collection(db, "orderTracking"))` -> `PERMISSION_DENIED`.
6. **Promo Code Enumeration**: Unauthenticated user attempts `getDocs(collection(db, "promoCodes"))` -> `PERMISSION_DENIED`.
7. **Status Shortcutting on Order Create**: Customer submits `status: "Delivered"` on `create /orders/FM-9999` -> `PERMISSION_DENIED`.
8. **Shadow Ghost Field Injection**: Customer submits `{ ..., isPaid: true }` or `isAdmin: true` on `create /orders/FM-9999` -> `PERMISSION_DENIED` (`hasOnly` rejection).
9. **Orphaned Order Without Tracking Sync**: Client submits `create /orders/FM-9999` without batch-creating `/orderTracking/FM-9999` -> `PERMISSION_DENIED` (`existsAfter` rejection).
10. **Forged Timestamp Manipulation**: Client sends `createdAt: new Date("2020-01-01")` instead of `serverTimestamp()` (`request.time`) -> `PERMISSION_DENIED`.
11. **Path ID Poisoning / Oversized String**: Client submits a 500-char ID or invalid characters (`../bad`) as `productId` or `orderId` -> `PERMISSION_DENIED`.
12. **Customer Status Tampering After Creation**: Customer attempts `update /orders/FM-1001` to change `totalPKR` or `status` -> `PERMISSION_DENIED`.
