import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateCartTotals,
  computeOrderMetrics,
  filterAndSortProducts,
  filterOrders,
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
});

test("buildAdminStatusWhatsAppUrl addresses customer phone and includes order status", () => {
  const url = buildAdminStatusWhatsAppUrl(SEED_ORDERS[0]);
  assert.ok(url.startsWith("https://wa.me/923004128891?text="));
  const decoded = decodeURIComponent(url.split("?text=")[1]);
  assert.match(decoded, /Ayesha Siddiqui/);
  assert.match(decoded, /#FM-1001/);
  assert.match(decoded, /In Embroidery\/Tailoring/);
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

test("calculateCartTotals applies delivery threshold and promo codes accurately", () => {
  const oneItem = [SEED_ORDERS[0].items[0]]; // 5950 PKR
  const standardTotals = calculateCartTotals(oneItem, null);
  assert.equal(standardTotals.subtotalPKR, 5950);
  assert.equal(standardTotals.deliveryFeePKR, 250);
  assert.equal(standardTotals.totalPKR, 6200);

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
