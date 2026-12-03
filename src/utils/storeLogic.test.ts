import test from "node:test";
import assert from "node:assert/strict";
import {
  buildOrdersCsv,
  calculateCartTotals,
  computeOrderMetrics,
  computePromoUsageCounts,
  computeStoreAnalytics,
  filterAdminProducts,
  filterAndSortProducts,
  filterOrders,
  filterOrdersByDateRange,
  formatEmbroiderySpec,
  generateNextOrderId,
  getDefaultThreadForCoatColor,
  isProductWishlisted,
  parseEmbroideryLines,
  resolveWishlistProducts,
  validateCheckoutForm,
  validatePromoCode,
} from "./storeLogic";
import {
  buildAdminStatusWhatsAppUrl,
  buildGeneralWhatsAppUrl,
  buildOrderCheckoutWhatsAppUrl,
  buildProductWhatsAppUrl,
  normalizeWhatsAppPhone,
} from "./whatsapp";
import { SEED_ORDERS, SEED_PRODUCTS } from "../data/seedData";
import { BUSINESS_WHATSAPP } from "../config";

test("normalizeWhatsAppPhone formats Pakistani numbers consistently", () => {
  assert.equal(normalizeWhatsAppPhone("0300-1234567"), "923001234567");
  assert.equal(normalizeWhatsAppPhone("+92 345 6772217"), "923456772217");
  assert.equal(normalizeWhatsAppPhone("3456772217"), "923456772217");
  assert.equal(normalizeWhatsAppPhone("00923219874512"), "923219874512");
});

test("buildProductWhatsAppUrl includes BUSINESS_WHATSAPP and customization fields", () => {
  const url = buildProductWhatsAppUrl({
    productName: "Aurelia Signature Labcoat",
    size: "M",
    color: "Burgundy",
    embroidery: "Dr. Ayesha / Pharm-D",
    pricePKR: 5400,
  });

  assert.ok(url.startsWith(`https://wa.me/${BUSINESS_WHATSAPP}?text=`));
  const decoded = decodeURIComponent(url.split("?text=")[1]);
  assert.match(decoded, /Aurelia Signature Labcoat/);
  assert.match(decoded, /Size: M/);
  assert.match(decoded, /Color: Burgundy/);
  assert.match(decoded, /Dr\. Ayesha \/ Pharm-D/);
  assert.match(decoded, /Rs\. 5,400/);

  const customWaUrl = buildGeneralWhatsAppUrl("0321-9988776");
  assert.ok(customWaUrl.startsWith("https://wa.me/923219988776?text="));
});

test("buildAdminStatusWhatsAppUrl addresses customer phone and includes courier tracking when provided", () => {
  const url = buildAdminStatusWhatsAppUrl({
    ...SEED_ORDERS[0],
    courierName: "TCS",
    trackingNumber: "TCS-9988112",
  });
  assert.ok(url.startsWith("https://wa.me/923004128891?text="));
  const decoded = decodeURIComponent(url.split("?text=")[1]);
  assert.match(decoded, /Ayesha Siddiqui/);
  assert.match(decoded, /#FM-1001/);
  assert.match(decoded, /In Embroidery\/Tailoring/);
  assert.match(decoded, /Courier: TCS/);
  assert.match(decoded, /Tracking ID: TCS-9988112/);
});

test("buildOrderCheckoutWhatsAppUrl includes full order breakdown", () => {
  const url = buildOrderCheckoutWhatsAppUrl(SEED_ORDERS[1]);
  assert.ok(url.startsWith(`https://wa.me/${BUSINESS_WHATSAPP}?text=`));
  const decoded = decodeURIComponent(url.split("?text=")[1]);
  assert.match(decoded, /#FM-1002/);
  assert.match(decoded, /Zara Malik/);
  assert.match(decoded, /Bank Transfer/);
  assert.match(decoded, /Rs\. 8,280/);
});

test("calculateCartTotals applies default and custom dynamic delivery thresholds accurately", () => {
  const oneItem = [SEED_ORDERS[0].items[0]]; // 5950 PKR
  const standardTotals = calculateCartTotals(oneItem, null);
  assert.equal(standardTotals.subtotalPKR, 5950);
  assert.equal(standardTotals.deliveryFeePKR, 250);
  assert.equal(standardTotals.totalPKR, 6200);

  const customThresholdTotals = calculateCartTotals(oneItem, null, null, {
    freeDeliveryThresholdPKR: 5000,
    standardDeliveryFeePKR: 350,
  });
  assert.equal(customThresholdTotals.deliveryFeePKR, 0);
  assert.equal(customThresholdTotals.totalPKR, 5950);

  const promoTotals = calculateCartTotals(oneItem, "pharmd10");
  assert.equal(promoTotals.discountPKR, 595);
  assert.equal(promoTotals.appliedPromoCode, "PHARMD10");
  assert.equal(promoTotals.deliveryFeePKR, 250);
  assert.equal(promoTotals.totalPKR, 5605);

  const freeDeliveryTotals = calculateCartTotals(SEED_ORDERS[2].items, null); // 10250 PKR
  assert.equal(freeDeliveryTotals.deliveryFeePKR, 0);
  assert.equal(freeDeliveryTotals.totalPKR, 10250);
});

test("validatePromoCode rejects unknown codes and accepts valid ones", () => {
  assert.equal(validatePromoCode("PHARMD10").valid, true);
  assert.equal(validatePromoCode("FAKECODE").valid, false);
});

test("filterAndSortProducts filters by category/search and sorts by price", () => {
  const pharmD = filterAndSortProducts(SEED_PRODUCTS, {
    category: "Pharm-D Edition",
    searchQuery: "",
    sort: "popular",
  });
  assert.equal(pharmD.length, 4);

  const asc = filterAndSortProducts(SEED_PRODUCTS, {
    category: "All Products",
    searchQuery: "",
    sort: "price-asc",
  });
  assert.ok(asc[0].pricePKR <= asc[1].pricePKR);
});

test("generateNextOrderId increments cleanly beyond highest FM number", () => {
  assert.equal(generateNextOrderId([]), "FM-1001");
  assert.equal(generateNextOrderId(SEED_ORDERS), "FM-1005");
});

test("computeOrderMetrics aggregates counts and non-cancelled revenue", () => {
  const metrics = computeOrderMetrics(SEED_ORDERS);
  assert.equal(metrics.totalOrders, 4);
  assert.equal(metrics.pendingCount, 1);
  assert.equal(metrics.processingCount, 2);
  assert.equal(metrics.dispatchedCount, 1);
  assert.equal(metrics.deliveredCount, 0);
  assert.equal(metrics.totalRevenuePKR, 6200 + 8280 + 10250 + 5200);
});

test("filterOrders matches Order ID, customer name, and status", () => {
  assert.equal(
    filterOrders(SEED_ORDERS, { searchQuery: "FM-1003", status: "All" }).length,
    1
  );
  assert.equal(
    filterOrders(SEED_ORDERS, { searchQuery: "", status: "Pending" }).length,
    1
  );
});

test("validateCheckoutForm flags empty required fields", () => {
  const errors = validateCheckoutForm({
    fullName: "",
    phone: "123",
    city: "",
    address: "short",
    notes: "",
    paymentMethod: "Cash on Delivery",
  });
  assert.ok(errors.fullName);
  assert.ok(errors.phone);
  assert.ok(errors.city);
  assert.ok(errors.address);
});

test("embroidery helpers split lines, pick contrasting thread, and respect 40-char limit", () => {
  assert.deepEqual(parseEmbroideryLines("  "), { primary: "", secondary: null });
  assert.deepEqual(parseEmbroideryLines("Dr. Ayesha / Pharm-D"), {
    primary: "Dr. Ayesha",
    secondary: "Pharm-D",
  });
  assert.deepEqual(parseEmbroideryLines("Dr. Sara | MBBS"), {
    primary: "Dr. Sara",
    secondary: "MBBS",
  });
  assert.deepEqual(parseEmbroideryLines("Dr. Hamza"), {
    primary: "Dr. Hamza",
    secondary: null,
  });

  assert.equal(getDefaultThreadForCoatColor("Burgundy"), "Gold");
  assert.equal(getDefaultThreadForCoatColor("Navy"), "Gold");
  assert.equal(getDefaultThreadForCoatColor("White"), "Burgundy");
  assert.equal(getDefaultThreadForCoatColor("Blush"), "Burgundy");

  assert.equal(formatEmbroiderySpec("   ", "Gold", "Serif"), "");
  assert.equal(
    formatEmbroiderySpec("Dr. Ayesha / Pharm-D", "Gold", "Serif"),
    "Dr. Ayesha / Pharm-D [Gold/Serif]"
  );
  const medium = formatEmbroiderySpec(
    "Dr. Ayesha Siddiqui / Pharm-D",
    "Gold",
    "Serif"
  );
  assert.equal(medium, "Dr. Ayesha Siddiqui / Pharm-D [Gold]");
  assert.ok(medium.length <= 40);

  const longest = formatEmbroiderySpec(
    "Dr. Muhammad Arhum Farooq MBBS Pharm-D",
    "Burgundy",
    "Block"
  );
  assert.ok(longest.length <= 40);
});

test("wishlist helpers match product IDs and join live catalog entries", () => {
  const wishlist = [
    {
      uid: "user-1",
      productId: SEED_PRODUCTS[0].id,
      preferredColor: "Burgundy" as const,
      preferredSize: "M" as const,
      createdAt: "2026-12-03T12:00:00.000Z",
    },
    {
      uid: "user-1",
      productId: "removed-product-id",
      preferredColor: "White" as const,
      preferredSize: "S" as const,
      createdAt: "2026-12-03T11:00:00.000Z",
    },
  ];

  assert.equal(isProductWishlisted(wishlist, SEED_PRODUCTS[0].id), true);
  assert.equal(isProductWishlisted(wishlist, SEED_PRODUCTS[1].id), false);

  const resolved = resolveWishlistProducts(wishlist, SEED_PRODUCTS);
  assert.equal(resolved.length, 1);
  assert.equal(resolved[0].product.id, SEED_PRODUCTS[0].id);
  assert.equal(resolved[0].item.preferredColor, "Burgundy");
});

test("filterOrdersByDateRange filters today, 7d, 30d, and all accurately", () => {
  const now = new Date("2026-12-03T15:00:00.000Z").getTime();
  const orders = [
    { ...SEED_ORDERS[0], id: "FM-2001", createdAt: "2026-12-03T10:00:00.000Z" },
    { ...SEED_ORDERS[0], id: "FM-2002", createdAt: "2026-11-30T10:00:00.000Z" },
    { ...SEED_ORDERS[0], id: "FM-2003", createdAt: "2026-11-15T10:00:00.000Z" },
    { ...SEED_ORDERS[0], id: "FM-2004", createdAt: "2026-09-01T10:00:00.000Z" },
  ];

  assert.equal(filterOrdersByDateRange(orders, "all", now).length, 4);
  assert.deepEqual(
    filterOrdersByDateRange(orders, "today", now).map((o) => o.id),
    ["FM-2001"]
  );
  assert.deepEqual(
    filterOrdersByDateRange(orders, "7d", now).map((o) => o.id),
    ["FM-2001", "FM-2002"]
  );
  assert.deepEqual(
    filterOrdersByDateRange(orders, "30d", now).map((o) => o.id),
    ["FM-2001", "FM-2002", "FM-2003"]
  );
});

test("filterAdminProducts filters by search query, category, and stock availability", () => {
  const modified = SEED_PRODUCTS.map((p, i) =>
    i === 0 ? { ...p, inStock: false } : p
  );
  const outOnly = filterAdminProducts(modified, {
    searchQuery: "",
    category: "All Products",
    stock: "outOfStock",
  });
  assert.equal(outOnly.length, 1);
  assert.equal(outOnly[0].id, modified[0].id);

  const pharmSearch = filterAdminProducts(modified, {
    searchQuery: "pharm",
    category: "Pharm-D Edition",
    stock: "inStock",
  });
  assert.ok(pharmSearch.length >= 1);
  assert.ok(pharmSearch.every((p) => p.category === "Pharm-D Edition" && p.inStock));
});

test("computeStoreAnalytics & computePromoUsageCounts exclude cancelled orders and rank demand", () => {
  const sampleOrders = [
    ...SEED_ORDERS,
    {
      ...SEED_ORDERS[0],
      id: "FM-9999",
      promoCode: "PHARMD10",
      status: "Cancelled" as const,
      totalPKR: 99999,
    },
  ];

  const promoCounts = computePromoUsageCounts(sampleOrders);
  assert.equal(promoCounts.PHARMD10, 1); // SEED_ORDERS[1] has PHARMD10; cancelled FM-9999 excluded

  const analytics = computeStoreAnalytics(sampleOrders, SEED_PRODUCTS, {
    [SEED_PRODUCTS[0].id]: 4,
    [SEED_PRODUCTS[2].id]: 9,
  });

  assert.equal(analytics.mostWishlisted[0].productId, SEED_PRODUCTS[2].id);
  assert.equal(analytics.mostWishlisted[0].savesCount, 9);
  assert.ok(analytics.topSelling.length >= 3);
  assert.ok(analytics.cityBreakdown.some((c) => c.city === "Lahore"));
  assert.equal(analytics.paymentBreakdown.bankCount, 1);
  assert.equal(analytics.paymentBreakdown.codCount, 3);
});

test("buildOrdersCsv escapes commas, quotes, and includes courier tracking columns", () => {
  const csv = buildOrdersCsv([
    {
      ...SEED_ORDERS[0],
      courierName: "Leopards",
      trackingNumber: "LEO-12345",
      customer: {
        ...SEED_ORDERS[0].customer,
        address: 'House 12, "Main" Block, Lahore',
        notes: "Ring bell, call first",
      },
    },
  ]);

  const lines = csv.split("\n");
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^Order ID,Date,Status,Courier,Tracking Number/);
  assert.match(lines[1], /Leopards,LEO-12345/);
  assert.match(lines[1], /"House 12, ""Main"" Block, Lahore"/);
  assert.match(lines[1], /"Ring bell, call first"/);
});
