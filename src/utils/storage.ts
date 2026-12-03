import { SEED_ORDERS, SEED_PRODUCTS } from "../data/seedData";
import type { CartItem, Order, Product } from "../types";

const KEYS = {
  products: "faiqora_med_products_v1",
  orders: "faiqora_med_orders_v1",
  cart: "faiqora_med_cart_v1",
  promo: "faiqora_med_promo_v1",
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or storage restriction errors silently
  }
}

export function loadProducts(): Product[] {
  const stored = safeRead<Product[] | null>(KEYS.products, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  return SEED_PRODUCTS;
}

export function saveProducts(products: Product[]): void {
  safeWrite(KEYS.products, products);
}

export function loadOrders(): Order[] {
  const stored = safeRead<Order[] | null>(KEYS.orders, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  return SEED_ORDERS;
}

export function saveOrders(orders: Order[]): void {
  safeWrite(KEYS.orders, orders);
}

export function loadCart(): CartItem[] {
  const stored = safeRead<CartItem[] | null>(KEYS.cart, null);
  return Array.isArray(stored) ? stored : [];
}

export function saveCart(cart: CartItem[]): void {
  safeWrite(KEYS.cart, cart);
}

export function loadPromo(): string | null {
  return safeRead<string | null>(KEYS.promo, null);
}

export function savePromo(promo: string | null): void {
  safeWrite(KEYS.promo, promo);
}

export function loadRecentOrderIds(): string[] {
  const stored = safeRead<string[] | null>("faiqora_med_recent_orders_v1", null);
  return Array.isArray(stored) ? stored : [];
}

export function saveRecentOrderIds(ids: string[]): void {
  safeWrite("faiqora_med_recent_orders_v1", ids.slice(0, 8));
}
