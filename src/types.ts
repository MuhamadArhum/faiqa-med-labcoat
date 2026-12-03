export type ProductCategory =
  | "Designer Labcoats"
  | "Scrub Sets"
  | "Pharm-D Edition";

export type CategoryFilter = "All Products" | ProductCategory;

export type GarmentColor = "White" | "Burgundy" | "Blush" | "Navy";

export type GarmentSize = "XS" | "S" | "M" | "L" | "XL";

export type EmbroideryThreadColor = "Burgundy" | "Gold" | "Navy" | "White";

export type EmbroideryFontStyle = "Serif" | "Block";

export type SortOption = "popular" | "price-asc" | "price-desc";

export type PaymentMethod = "Cash on Delivery" | "Bank Transfer";

export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "In Embroidery/Tailoring"
  | "Dispatched"
  | "Delivered"
  | "Cancelled";

export const ORDER_STATUS_LIST: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "In Embroidery/Tailoring",
  "Dispatched",
  "Delivered",
  "Cancelled",
];

export const GARMENT_SIZES: GarmentSize[] = ["XS", "S", "M", "L", "XL"];
export const GARMENT_COLORS: GarmentColor[] = [
  "White",
  "Burgundy",
  "Blush",
  "Navy",
];

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  pricePKR: number;
  description: string;
  fabricNote: string;
  colors: GarmentColor[];
  sizes: GarmentSize[];
  image: string;
  popularity: number;
  inStock: boolean;
  badge?: string;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  name: string;
  category: ProductCategory;
  pricePKR: number;
  color: GarmentColor;
  size: GarmentSize;
  embroidery: string;
  quantity: number;
  image: string;
}

export interface CustomerDetails {
  fullName: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
  paymentMethod: PaymentMethod;
}

export interface Order {
  id: string;
  customerUid?: string | null;
  createdAt: string;
  items: CartItem[];
  customer: CustomerDetails;
  subtotalPKR: number;
  discountPKR: number;
  promoCode: string | null;
  deliveryFeePKR: number;
  totalPKR: number;
  status: OrderStatus;
  adminNote?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  createdAt?: string;
}

export interface WishlistItem {
  uid: string;
  productId: string;
  preferredColor: GarmentColor;
  preferredSize: GarmentSize;
  createdAt: string;
  updatedAt?: string;
}

export interface TrackingItemSummary {
  name: string;
  color: GarmentColor;
  size: GarmentSize;
  quantity: number;
  pricePKR: number;
}

export interface OrderTrackingInfo {
  orderId: string;
  city: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  totalPKR: number;
  itemCount: number;
  itemsSummary: TrackingItemSummary[];
  createdAt: string;
}

export interface PromoCodeRule {
  code: string;
  type: "percent" | "fixed";
  value: number;
  label: string;
  active: boolean;
}

export interface AdminMember {
  uid: string;
  email: string;
  label: string;
  addedBy: string;
  createdAt: string;
}

export interface OrderMetrics {
  totalOrders: number;
  pendingCount: number;
  processingCount: number;
  dispatchedCount: number;
  deliveredCount: number;
  cancelledCount: number;
  totalRevenuePKR: number;
}
