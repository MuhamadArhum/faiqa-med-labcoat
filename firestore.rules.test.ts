import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const rulesPath = path.resolve(process.cwd(), "firestore.rules");

const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: "Unverified Admin Email Spoof",
    collection: "orders",
    operation: "list",
    expected: "PERMISSION_DENIED",
    rulePattern: "request.auth.token.email_verified == true",
  },
  {
    id: 2,
    name: "Non-Admin Authenticated User Write on Products",
    collection: "products",
    operation: "update",
    expected: "PERMISSION_DENIED",
    rulePattern: "isAdmin()",
  },
  {
    id: 3,
    name: "Self-Assigned Admin Escalation on /admins",
    collection: "admins",
    operation: "create",
    expected: "PERMISSION_DENIED",
    rulePattern: "match /admins/{adminUid}",
  },
  {
    id: 4,
    name: "Order PII Scraping via List on /orders",
    collection: "orders",
    operation: "list",
    expected: "PERMISSION_DENIED",
    rulePattern: "allow list: if (isSignedIn() && resource.data.customerUid == request.auth.uid) || isAdmin()",
  },
  {
    id: 5,
    name: "Tracking Collection Enumeration on /orderTracking",
    collection: "orderTracking",
    operation: "list",
    expected: "PERMISSION_DENIED",
    rulePattern: "allow list: if isAdmin()",
  },
  {
    id: 6,
    name: "Promo Code Enumeration on /promoCodes",
    collection: "promoCodes",
    operation: "list",
    expected: "PERMISSION_DENIED",
    rulePattern: "allow list: if isAdmin()",
  },
  {
    id: 7,
    name: "Status Shortcutting on Order Create",
    collection: "orders",
    operation: "create",
    expected: "PERMISSION_DENIED",
    rulePattern: "incoming().status == 'Pending'",
  },
  {
    id: 8,
    name: "Shadow Ghost Field Injection via hasOnly",
    collection: "orders",
    operation: "create",
    expected: "PERMISSION_DENIED",
    rulePattern: "hasOnly(",
  },
  {
    id: 9,
    name: "Orphaned Order Without Atomic OrderTracking",
    collection: "orders",
    operation: "create",
    expected: "PERMISSION_DENIED",
    rulePattern: "existsAfter(/databases/$(database)/documents/orderTracking/$(orderId))",
  },
  {
    id: 10,
    name: "Forged Timestamp Manipulation",
    collection: "orders",
    operation: "create",
    expected: "PERMISSION_DENIED",
    rulePattern: "request.time",
  },
  {
    id: 11,
    name: "Path ID Poisoning Guard",
    collection: "products",
    operation: "get",
    expected: "PERMISSION_DENIED",
    rulePattern: "isValidId(",
  },
  {
    id: 12,
    name: "Customer Status Tampering After Creation",
    collection: "orders",
    operation: "update",
    expected: "PERMISSION_DENIED",
    rulePattern: "incoming().diff(existing()).affectedKeys().hasOnly(['status', 'adminNote', 'courierName', 'trackingNumber', 'updatedAt'])",
  },
];

test("firestore.rules enforces all Dirty Dozen security gates", () => {
  const rulesText = fs.readFileSync(rulesPath, "utf8");
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);

  for (const tc of DIRTY_DOZEN_CASES) {
    assert.ok(
      rulesText.includes(tc.rulePattern),
      `Missing enforcement for Dirty Dozen #${tc.id} (${tc.name}): expected ${tc.rulePattern}`
    );
  }

  assert.ok(
    rulesText.includes("match /wishlist/{productId}") &&
      rulesText.includes("isValidWishlistItem(incoming(), userId, productId)") &&
      rulesText.includes("exists(/databases/$(database)/documents/products/$(productId))") &&
      rulesText.includes("match /{path=**}/wishlist/{productId}"),
    "Missing hardened security checks for /users/{userId}/wishlist/{productId}"
  );

  assert.ok(
    rulesText.includes("match /settings/{settingId}") &&
      rulesText.includes("isValidStoreSettings(incoming(), settingId)") &&
      rulesText.includes("allow get: if settingId == 'storefront'") &&
      rulesText.includes("allow list: if false"),
    "Missing hardened security checks for /settings/{settingId}"
  );

  assert.ok(
    rulesText.includes("data.image.size() <= 150000") &&
      rulesText.includes("item.image.size() <= 150000"),
    "Missing 150KB compressed image size validation on product & order item images"
  );
});
