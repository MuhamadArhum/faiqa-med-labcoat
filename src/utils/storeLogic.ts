import { BRAND_INFO, PROMO_CODES } from "../config";
import type {
  CartItem,
  CategoryFilter,
  CustomerDetails,
  EmbroideryFontStyle,
  EmbroideryThreadColor,
  GarmentColor,
  Order,
  OrderMetrics,
  OrderStatus,
  Product,
  SortOption,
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
  } | null
): CartTotals {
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
      : netSubtotal >= BRAND_INFO.freeDeliveryThresholdPKR
      ? 0
      : BRAND_INFO.standardDeliveryFeePKR;

  const amountToFreeDeliveryPKR =
    items.length === 0
      ? BRAND_INFO.freeDeliveryThresholdPKR
      : Math.max(0, BRAND_INFO.freeDeliveryThresholdPKR - netSubtotal);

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
