import { BRAND_INFO, PROMO_CODES } from "../config";
import type {
  CartItem,
  CategoryFilter,
  CustomerDetails,
  EmbroideryFontStyle,
  EmbroideryThreadColor,
  GarmentColor,
  Order,
  OrderDateRange,
  OrderMetrics,
  OrderStatus,
  Product,
  SortOption,
  StoreAnalyticsSummary,
  WishlistItem,
} from "../types";

export interface CartTotals {
  itemCount: number;
  subtotalPKR: number;
  discountPKR: number;
  appliedPromoCode: string | null;
  promoLabel: string | null;
  deliveryFeePKR: number;
  totalPKR: number;
  amountToFreeDeliveryPKR: number;
}

export function validatePromoCode(codeInput: string): {
  valid: boolean;
  code: string | null;
  label: string | null;
  error?: string;
} {
  const normalized = codeInput.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, code: null, label: null, error: "Enter a promo code." };
  }
  const entry = PROMO_CODES[normalized];
  if (!entry) {
    return {
      valid: false,
      code: null,
      label: null,
      error: "Invalid code. Try PHARMD10 or FAIQORA500.",
    };
  }
  return { valid: true, code: entry.code, label: entry.label };
}

export function calculateCartTotals(
  items: CartItem[],
  promoCodeInput?: string | null,
  customPromoRule?: {
    code: string;
    type: "percent" | "fixed";
    value: number;
    label: string;
    active?: boolean;
  } | null,
  deliveryConfig?: {
    freeDeliveryThresholdPKR: number;
    standardDeliveryFeePKR: number;
  }
): CartTotals {
  const freeThreshold =
    deliveryConfig?.freeDeliveryThresholdPKR ?? BRAND_INFO.freeDeliveryThresholdPKR;
  const standardFee =
    deliveryConfig?.standardDeliveryFeePKR ?? BRAND_INFO.standardDeliveryFeePKR;

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalPKR = items.reduce(
    (sum, item) => sum + item.pricePKR * item.quantity,
    0
  );

  let discountPKR = 0;
  let appliedPromoCode: string | null = null;
  let promoLabel: string | null = null;

  if (promoCodeInput && subtotalPKR > 0) {
    const normalized = promoCodeInput.trim().toUpperCase();
    const promo =
      customPromoRule &&
      customPromoRule.code.toUpperCase() === normalized &&
      customPromoRule.active !== false
        ? customPromoRule
        : PROMO_CODES[normalized];
    if (promo) {
      appliedPromoCode = promo.code;
      promoLabel = promo.label;
      discountPKR =
        promo.type === "percent"
          ? Math.round((subtotalPKR * promo.value) / 100)
          : Math.min(subtotalPKR, promo.value);
    }
  }

  const netSubtotal = Math.max(0, subtotalPKR - discountPKR);
  const deliveryFeePKR =
    items.length === 0
      ? 0
      : netSubtotal >= freeThreshold
      ? 0
      : standardFee;

  const amountToFreeDeliveryPKR =
    items.length === 0
      ? freeThreshold
      : Math.max(0, freeThreshold - netSubtotal);

  const totalPKR = netSubtotal + deliveryFeePKR;

  return {
    itemCount,
    subtotalPKR,
    discountPKR,
    appliedPromoCode,
    promoLabel,
    deliveryFeePKR,
    totalPKR,
    amountToFreeDeliveryPKR,
  };
}

export function filterAndSortProducts(
  products: Product[],
  options: {
    category: CategoryFilter;
    searchQuery: string;
    sort: SortOption;
  }
): Product[] {
  const query = options.searchQuery.trim().toLowerCase();

  const filtered = products.filter((product) => {
    const matchesCategory =
      options.category === "All Products" ||
      product.category === options.category;

    if (!matchesCategory) return false;
    if (!query) return true;

    return (
      product.name.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query) ||
      product.description.toLowerCase().includes(query) ||
      product.colors.some((c) => c.toLowerCase().includes(query))
    );
  });

  const sorted = [...filtered];
  if (options.sort === "price-asc") {
    sorted.sort((a, b) => a.pricePKR - b.pricePKR);
  } else if (options.sort === "price-desc") {
    sorted.sort((a, b) => b.pricePKR - a.pricePKR);
  } else {
    sorted.sort((a, b) => b.popularity - a.popularity);
  }
  return sorted;
}

export function generateNextOrderId(orders: Order[]): string {
  let maxNumber = 1000;
  for (const order of orders) {
    const match = /^FM-(\d+)$/i.exec(order.id.trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }
  return `FM-${maxNumber + 1}`;
}

export function computeOrderMetrics(orders: Order[]): OrderMetrics {
  let pendingCount = 0;
  let processingCount = 0;
  let dispatchedCount = 0;
  let deliveredCount = 0;
  let cancelledCount = 0;
  let totalRevenuePKR = 0;

  for (const order of orders) {
    if (order.status === "Pending") pendingCount += 1;
    else if (
      order.status === "Confirmed" ||
      order.status === "In Embroidery/Tailoring"
    ) {
      processingCount += 1;
    } else if (order.status === "Dispatched") dispatchedCount += 1;
    else if (order.status === "Delivered") deliveredCount += 1;
    else if (order.status === "Cancelled") cancelledCount += 1;

    if (order.status !== "Cancelled") {
      totalRevenuePKR += order.totalPKR;
    }
  }

  return {
    totalOrders: orders.length,
    pendingCount,
    processingCount,
    dispatchedCount,
    deliveredCount,
    cancelledCount,
    totalRevenuePKR,
  };
}

export function filterOrders(
  orders: Order[],
  options: {
    searchQuery: string;
    status: "All" | OrderStatus;
  }
): Order[] {
  const q = options.searchQuery.trim().toLowerCase();
  return orders.filter((order) => {
    const matchesStatus =
      options.status === "All" || order.status === options.status;
    if (!matchesStatus) return false;
    if (!q) return true;

    return (
      order.id.toLowerCase().includes(q) ||
      order.customer.fullName.toLowerCase().includes(q) ||
      order.customer.phone.toLowerCase().includes(q) ||
      order.customer.city.toLowerCase().includes(q)
    );
  });
}

export function validateCheckoutForm(
  customer: CustomerDetails
): Partial<Record<keyof CustomerDetails, string>> {
  const errors: Partial<Record<keyof CustomerDetails, string>> = {};

  if (!customer.fullName.trim() || customer.fullName.trim().length < 2) {
    errors.fullName = "Please enter your full name.";
  }

  const digits = customer.phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    errors.phone = "Enter a valid WhatsApp phone number (e.g. 03001234567).";
  }

  if (!customer.city.trim()) {
    errors.city = "Please enter your delivery city.";
  }

  if (!customer.address.trim() || customer.address.trim().length < 8) {
    errors.address = "Please provide a complete street/house delivery address.";
  }

  return errors;
}

export function createCartItemId(
  productId: string,
  color: string,
  size: string,
  embroidery: string
): string {
  const cleanEmb = embroidery.trim().toLowerCase();
  return `${productId}__${color}__${size}__${cleanEmb}`;
}

export function getDefaultThreadForCoatColor(
  coatColor: GarmentColor
): EmbroideryThreadColor {
  return coatColor === "Burgundy" || coatColor === "Navy"
    ? "Gold"
    : "Burgundy";
}

export function parseEmbroideryLines(rawText: string): {
  primary: string;
  secondary: string | null;
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { primary: "", secondary: null };
  }
  const match = /^([^/|·]+)\s*[/|·]\s*(.+)$/.exec(trimmed);
  if (match) {
    return {
      primary: match[1].trim(),
      secondary: match[2].trim() || null,
    };
  }
  return { primary: trimmed, secondary: null };
}

export function formatEmbroiderySpec(
  rawText: string,
  threadColor: EmbroideryThreadColor,
  fontStyle: EmbroideryFontStyle
): string {
  const clean = rawText.trim();
  if (!clean) return "";
  const suffix = ` [${threadColor}/${fontStyle}]`;
  if (clean.length + suffix.length <= 40) {
    return `${clean}${suffix}`;
  }
  const shortSuffix = ` [${threadColor}]`;
  if (clean.length + shortSuffix.length <= 40) {
    return `${clean}${shortSuffix}`;
  }
  return clean.slice(0, 40);
}

export function isProductWishlisted(
  wishlist: WishlistItem[],
  productId: string
): boolean {
  return wishlist.some((item) => item.productId === productId);
}

export function resolveWishlistProducts(
  wishlist: WishlistItem[],
  products: Product[]
): Array<{ item: WishlistItem; product: Product }> {
  const byId = new Map(products.map((product) => [product.id, product]));
  const resolved: Array<{ item: WishlistItem; product: Product }> = [];
  for (const item of wishlist) {
    const product = byId.get(item.productId);
    if (product) {
      resolved.push({ item, product });
    }
  }
  return resolved;
}

export function filterOrdersByDateRange(
  orders: Order[],
  range: OrderDateRange,
  nowMs = Date.now()
): Order[] {
  if (range === "all") return orders;

  const nowDate = new Date(nowMs);
  const startOfTodayMs = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate()
  ).getTime();

  const cutoffMs =
    range === "today"
      ? startOfTodayMs
      : range === "7d"
      ? nowMs - 7 * 24 * 60 * 60 * 1000
      : nowMs - 30 * 24 * 60 * 60 * 1000;

  return orders.filter((order) => {
    const orderMs = Date.parse(order.createdAt);
    if (Number.isNaN(orderMs)) return false;
    return orderMs >= cutoffMs;
  });
}

export function filterAdminProducts(
  products: Product[],
  options: {
    searchQuery: string;
    category: CategoryFilter;
    stock: "all" | "inStock" | "outOfStock";
  }
): Product[] {
  const q = options.searchQuery.trim().toLowerCase();
  return products.filter((product) => {
    if (
      options.category !== "All Products" &&
      product.category !== options.category
    ) {
      return false;
    }
    if (options.stock === "inStock" && !product.inStock) {
      return false;
    }
    if (options.stock === "outOfStock" && product.inStock) {
      return false;
    }
    if (!q) return true;
    return (
      product.name.toLowerCase().includes(q) ||
      product.category.toLowerCase().includes(q) ||
      product.fabricNote.toLowerCase().includes(q) ||
      (product.badge ?? "").toLowerCase().includes(q)
    );
  });
}

export function computePromoUsageCounts(orders: Order[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const order of orders) {
    if (order.status === "Cancelled" || !order.promoCode) continue;
    const normalized = order.promoCode.trim().toUpperCase();
    if (!normalized) continue;
    counts[normalized] = (counts[normalized] ?? 0) + 1;
  }
  return counts;
}

export function computeStoreAnalytics(
  orders: Order[],
  products: Product[],
  wishlistCountsByProductId: Record<string, number> = {}
): StoreAnalyticsSummary {
  const productSalesMap = new Map<
    string,
    { productId: string; name: string; unitsSold: number; revenuePKR: number }
  >();
  const cityMap = new Map<
    string,
    { city: string; orderCount: number; revenuePKR: number }
  >();

  let codCount = 0;
  let codRevenuePKR = 0;
  let bankCount = 0;
  let bankRevenuePKR = 0;

  for (const order of orders) {
    if (order.status === "Cancelled") continue;

    if (order.customer.paymentMethod === "Bank Transfer") {
      bankCount += 1;
      bankRevenuePKR += order.totalPKR;
    } else {
      codCount += 1;
      codRevenuePKR += order.totalPKR;
    }

    const rawCity = order.customer.city.trim() || "Unspecified";
    const cityKey = rawCity.toLowerCase();
    const existingCity = cityMap.get(cityKey);
    if (existingCity) {
      existingCity.orderCount += 1;
      existingCity.revenuePKR += order.totalPKR;
    } else {
      cityMap.set(cityKey, {
        city: rawCity,
        orderCount: 1,
        revenuePKR: order.totalPKR,
      });
    }

    for (const item of order.items) {
      const key = item.productId || item.name;
      const itemRev = item.pricePKR * item.quantity;
      const existingProd = productSalesMap.get(key);
      if (existingProd) {
        existingProd.unitsSold += item.quantity;
        existingProd.revenuePKR += itemRev;
      } else {
        productSalesMap.set(key, {
          productId: item.productId,
          name: item.name,
          unitsSold: item.quantity,
          revenuePKR: itemRev,
        });
      }
    }
  }

  const topSelling = Array.from(productSalesMap.values()).sort(
    (a, b) => b.unitsSold - a.unitsSold || b.revenuePKR - a.revenuePKR
  );

  const productById = new Map(products.map((p) => [p.id, p]));
  const mostWishlisted = Object.entries(wishlistCountsByProductId)
    .filter(([, count]) => count > 0)
    .map(([productId, savesCount]) => {
      const prod = productById.get(productId);
      return {
        productId,
        name: prod?.name ?? productId,
        category: prod?.category ?? "Catalog",
        savesCount,
      };
    })
    .sort((a, b) => b.savesCount - a.savesCount || a.name.localeCompare(b.name));

  const cityBreakdown = Array.from(cityMap.values()).sort(
    (a, b) => b.orderCount - a.orderCount || b.revenuePKR - a.revenuePKR
  );

  return {
    topSelling,
    mostWishlisted,
    cityBreakdown,
    paymentBreakdown: {
      codCount,
      codRevenuePKR,
      bankCount,
      bankRevenuePKR,
    },
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildOrdersCsv(orders: Order[]): string {
  const headers = [
    "Order ID",
    "Date",
    "Status",
    "Courier",
    "Tracking Number",
    "Customer Name",
    "Phone",
    "City",
    "Address",
    "Customer Notes",
    "Items",
    "Subtotal PKR",
    "Discount PKR",
    "Promo Code",
    "Delivery PKR",
    "Total PKR",
    "Payment Method",
    "Admin Note",
  ];

  const rows = orders.map((order) => {
    const itemsSummary = order.items
      .map((item) => {
        const emb = item.embroidery.trim()
          ? `, Emb: ${item.embroidery.trim()}`
          : "";
        return `${item.quantity}x ${item.name} (${item.size}, ${item.color}${emb})`;
      })
      .join("; ");

    return [
      order.id,
      order.createdAt,
      order.status,
      order.courierName ?? "",
      order.trackingNumber ?? "",
      order.customer.fullName,
      order.customer.phone,
      order.customer.city,
      order.customer.address,
      order.customer.notes,
      itemsSummary,
      order.subtotalPKR,
      order.discountPKR,
      order.promoCode ?? "",
      order.deliveryFeePKR,
      order.totalPKR,
      order.customer.paymentMethod,
      order.adminNote ?? "",
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
}
