export type ProductCategory =
  | "Designer Labcoats"
  | "Scrub Sets"
  | "Pharm-D Edition";

export type CategoryFilter = "All Products" | ProductCategory;

export type GarmentColor = "White" | "Burgundy" | "Blush" | "Navy";

export type GarmentSize = "XS" | "S" | "M" | "L" | "XL";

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
  createdAt: string;
  items: CartItem[];
  customer: CustomerDetails;
  subtotalPKR: number;
  discountPKR: number;
  promoCode: string | null;
  deliveryFeePKR: number;
  totalPKR: number;
  status: OrderStatus;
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
