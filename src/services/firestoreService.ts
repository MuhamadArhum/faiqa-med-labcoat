import {
  collection,
  collectionGroup,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { BRAND_INFO, BUSINESS_WHATSAPP, PROMO_CODES } from "../config";
import { SEED_ORDERS, SEED_PRODUCTS } from "../data/seedData";
import { db, handleFirestoreError, OperationType } from "../firebase";
import type {
  AdminMember,
  CartItem,
  CustomerDetails,
  GarmentColor,
  GarmentSize,
  Order,
  OrderStatus,
  OrderTrackingInfo,
  Product,
  PromoCodeRule,
  StoreSettings,
  UserProfile,
  WishlistItem,
} from "../types";
import { calculateCartTotals } from "../utils/storeLogic";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  whatsappNumber: BUSINESS_WHATSAPP,
  freeDeliveryThresholdPKR: BRAND_INFO.freeDeliveryThresholdPKR,
  standardDeliveryFeePKR: BRAND_INFO.standardDeliveryFeePKR,
  bankTransferDetails:
    "Meezan Bank / JazzCash IBAN details are shared on WhatsApp upon order confirmation.",
  announcementText: "",
};

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === "string" && val) {
    return val;
  }
  return new Date().toISOString();
}

export function generateFirestoreOrderId(): string {
  const num = 100000 + Math.floor(Math.random() * 899999);
  return `FM-${num}`;
}

/**
 * Real-time subscription strictly to Firestore `/products`.
 * Returns `[]` if Firestore has no products published yet — no dummy fallback.
 */
export function subscribeProducts(
  onData: (products: Product[]) => void
): Unsubscribe {
  const path = "products";
  const q = query(
    collection(db, path),
    where("inStock", "in", [true, false])
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Product[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id ?? docSnap.id),
          name: String(d.name ?? ""),
          category: d.category as Product["category"],
          pricePKR: Number(d.pricePKR ?? 0),
          description: String(d.description ?? ""),
          fabricNote: String(d.fabricNote ?? ""),
          colors: Array.isArray(d.colors) ? d.colors : ["White"],
          sizes: Array.isArray(d.sizes) ? d.sizes : ["M"],
          image: String(d.image ?? "svg:ward-short-coat"),
          popularity: Number(d.popularity ?? 80),
          inStock: Boolean(d.inStock),
          ...(typeof d.badge === "string" && d.badge
            ? { badge: d.badge }
            : {}),
        };
      });
      list.sort((a, b) => b.popularity - a.popularity);
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeOrders(
  onData: (orders: Order[]) => void
): Unsubscribe {
  const path = "orders";
  const q = query(collection(db, path), orderBy("createdAt", "desc"));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Order[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id ?? docSnap.id),
          customerUid:
            typeof d.customerUid === "string" ? d.customerUid : null,
          createdAt: timestampToIso(d.createdAt),
          items: (Array.isArray(d.items) ? d.items : []) as CartItem[],
          customer: d.customer as CustomerDetails,
          subtotalPKR: Number(d.subtotalPKR ?? 0),
          discountPKR: Number(d.discountPKR ?? 0),
          promoCode: typeof d.promoCode === "string" ? d.promoCode : null,
          deliveryFeePKR: Number(d.deliveryFeePKR ?? 0),
          totalPKR: Number(d.totalPKR ?? 0),
          status: (d.status ?? "Pending") as OrderStatus,
          ...(typeof d.adminNote === "string" && d.adminNote
            ? { adminNote: d.adminNote }
            : {}),
          ...(typeof d.courierName === "string" && d.courierName
            ? { courierName: d.courierName }
            : {}),
          ...(typeof d.trackingNumber === "string" && d.trackingNumber
            ? { trackingNumber: d.trackingNumber }
            : {}),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Subscribe to a signed-in customer's own orders (sorted newest-first in JS
 * to avoid requiring a composite Firestore index).
 */
export function subscribeCustomerOrders(
  customerUid: string,
  onData: (orders: Order[]) => void
): Unsubscribe {
  const path = "orders";
  const q = query(
    collection(db, path),
    where("customerUid", "==", customerUid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Order[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id ?? docSnap.id),
          customerUid:
            typeof d.customerUid === "string" ? d.customerUid : null,
          createdAt: timestampToIso(d.createdAt),
          items: (Array.isArray(d.items) ? d.items : []) as CartItem[],
          customer: d.customer as CustomerDetails,
          subtotalPKR: Number(d.subtotalPKR ?? 0),
          discountPKR: Number(d.discountPKR ?? 0),
          promoCode: typeof d.promoCode === "string" ? d.promoCode : null,
          deliveryFeePKR: Number(d.deliveryFeePKR ?? 0),
          totalPKR: Number(d.totalPKR ?? 0),
          status: (d.status ?? "Pending") as OrderStatus,
          ...(typeof d.adminNote === "string" && d.adminNote
            ? { adminNote: d.adminNote }
            : {}),
          ...(typeof d.courierName === "string" && d.courierName
            ? { courierName: d.courierName }
            : {}),
          ...(typeof d.trackingNumber === "string" && d.trackingNumber
            ? { trackingNumber: d.trackingNumber }
            : {}),
        };
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, "users", uid),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(null);
        return;
      }
      const d = docSnap.data();
      onData({
        uid: String(d.uid ?? uid),
        displayName: String(d.displayName ?? ""),
        email: String(d.email ?? ""),
        phone: String(d.phone ?? ""),
        city: String(d.city ?? ""),
        address: String(d.address ?? ""),
        createdAt: timestampToIso(d.createdAt),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function upsertUserProfileInFirestore(
  uid: string,
  profile: {
    displayName: string;
    email: string;
    phone: string;
    city: string;
    address: string;
  },
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}`;
  const payload = {
    uid,
    displayName: profile.displayName.trim().slice(0, 80),
    email: profile.email.trim().slice(0, 120),
    phone: profile.phone.trim().slice(0, 20),
    city: profile.city.trim().slice(0, 60),
    address: profile.address.trim().slice(0, 300),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, "users", uid), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, "users", uid), payload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export function subscribeWishlist(
  uid: string,
  onData: (items: WishlistItem[]) => void
): Unsubscribe {
  const path = `users/${uid}/wishlist`;
  return onSnapshot(
    collection(db, "users", uid, "wishlist"),
    (snapshot) => {
      const list: WishlistItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          uid: String(d.uid ?? uid),
          productId: String(d.productId ?? docSnap.id),
          preferredColor: (d.preferredColor ?? "White") as GarmentColor,
          preferredSize: (d.preferredSize ?? "M") as GarmentSize,
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
        };
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveWishlistItemInFirestore(
  uid: string,
  input: {
    productId: string;
    preferredColor: GarmentColor;
    preferredSize: GarmentSize;
    isExisting: boolean;
  }
): Promise<void> {
  const cleanProductId = input.productId.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 128);
  const path = `users/${uid}/wishlist/${cleanProductId}`;
  try {
    if (input.isExisting) {
      await updateDoc(doc(db, "users", uid, "wishlist", cleanProductId), {
        preferredColor: input.preferredColor,
        preferredSize: input.preferredSize,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, "users", uid, "wishlist", cleanProductId), {
        uid,
        productId: cleanProductId,
        preferredColor: input.preferredColor,
        preferredSize: input.preferredSize,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      input.isExisting ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function removeWishlistItemInFirestore(
  uid: string,
  productId: string
): Promise<void> {
  const cleanProductId = productId.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 128);
  const path = `users/${uid}/wishlist/${cleanProductId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "wishlist", cleanProductId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribePromoCodes(
  onData: (promos: PromoCodeRule[]) => void
): Unsubscribe {
  const path = "promoCodes";
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: PromoCodeRule[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          code: String(d.code ?? docSnap.id),
          type: d.type === "fixed" ? "fixed" : "percent",
          value: Number(d.value ?? 0),
          label: String(d.label ?? ""),
          active: Boolean(d.active),
        };
      });
      list.sort((a, b) => a.code.localeCompare(b.code));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAdmins(
  onData: (admins: AdminMember[]) => void
): Unsubscribe {
  const path = "admins";
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: AdminMember[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          uid: String(d.uid ?? docSnap.id),
          email: String(d.email ?? ""),
          label: String(d.label ?? "Admin"),
          addedBy: String(d.addedBy ?? ""),
          createdAt: timestampToIso(d.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function lookupPromoCodeFromFirestore(
  codeInput: string
): Promise<PromoCodeRule | null> {
  const normalized = codeInput.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,24}$/.test(normalized)) {
    return null;
  }

  const path = `promoCodes/${normalized}`;
  try {
    const snap = await getDoc(doc(db, "promoCodes", normalized));
    if (snap.exists()) {
      const d = snap.data();
      if (!d.active) return null;
      return {
        code: String(d.code ?? normalized),
        type: d.type === "fixed" ? "fixed" : "percent",
        value: Number(d.value ?? 0),
        label: String(d.label ?? ""),
        active: Boolean(d.active),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const builtIn = PROMO_CODES[normalized];
  if (builtIn) {
    return {
      code: builtIn.code,
      type: builtIn.type,
      value: builtIn.value,
      label: builtIn.label,
      active: true,
    };
  }
  return null;
}

export async function placeOrderInFirestore({
  items,
  customer,
  promoCode,
  promoRule,
  customerUid = null,
  deliveryConfig,
}: {
  items: CartItem[];
  customer: CustomerDetails;
  promoCode: string | null;
  promoRule: PromoCodeRule | null;
  customerUid?: string | null;
  deliveryConfig?: {
    freeDeliveryThresholdPKR: number;
    standardDeliveryFeePKR: number;
  };
}): Promise<Order> {
  const orderId = generateFirestoreOrderId();
  const totals = calculateCartTotals(items, promoCode, promoRule, deliveryConfig);

  const cleanCustomer: CustomerDetails = {
    fullName: customer.fullName.trim().slice(0, 80),
    phone: customer.phone.trim().slice(0, 20),
    city: customer.city.trim().slice(0, 60),
    address: customer.address.trim().slice(0, 300),
    notes: customer.notes.trim().slice(0, 300),
    paymentMethod: customer.paymentMethod,
  };

  const cleanItems: CartItem[] = items.slice(0, 25).map((item) => ({
    cartItemId: item.cartItemId.slice(0, 220),
    productId: item.productId.slice(0, 128),
    name: item.name.slice(0, 120),
    category: item.category,
    pricePKR: Math.round(item.pricePKR),
    color: item.color,
    size: item.size,
    embroidery: item.embroidery.trim().slice(0, 40),
    quantity: Math.max(1, Math.min(50, Math.round(item.quantity))),
    image: item.image.slice(0, 150000),
  }));

  const nowIso = new Date().toISOString();
  const orderDocPayload = {
    id: orderId,
    customerUid: customerUid ?? null,
    items: cleanItems,
    customer: cleanCustomer,
    subtotalPKR: Math.round(totals.subtotalPKR),
    discountPKR: Math.round(totals.discountPKR),
    promoCode: totals.appliedPromoCode
      ? totals.appliedPromoCode.slice(0, 32)
      : null,
    deliveryFeePKR: Math.round(totals.deliveryFeePKR),
    totalPKR: Math.round(totals.totalPKR),
    status: "Pending" as OrderStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const trackingDocPayload = {
    orderId,
    city: cleanCustomer.city,
    paymentMethod: cleanCustomer.paymentMethod,
    status: "Pending" as OrderStatus,
    totalPKR: Math.round(totals.totalPKR),
    itemCount: Math.max(1, Math.min(100, totals.itemCount)),
    itemsSummary: cleanItems.map((item) => ({
      name: item.name,
      color: item.color,
      size: item.size,
      quantity: item.quantity,
      pricePKR: item.pricePKR,
    })),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, "orders", orderId), orderDocPayload);
  batch.set(doc(db, "orderTracking", orderId), trackingDocPayload);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }

  return {
    id: orderId,
    customerUid: customerUid ?? null,
    createdAt: nowIso,
    items: cleanItems,
    customer: cleanCustomer,
    subtotalPKR: orderDocPayload.subtotalPKR,
    discountPKR: orderDocPayload.discountPKR,
    promoCode: orderDocPayload.promoCode,
    deliveryFeePKR: orderDocPayload.deliveryFeePKR,
    totalPKR: orderDocPayload.totalPKR,
    status: "Pending",
  };
}

export async function lookupOrderTracking(
  orderIdInput: string
): Promise<OrderTrackingInfo | null> {
  const normalized = orderIdInput.trim().replace(/^#/, "").toUpperCase();
  if (!/^FM-[0-9]{4,8}$/.test(normalized)) {
    return null;
  }
  const path = `orderTracking/${normalized}`;
  try {
    const snap = await getDoc(doc(db, "orderTracking", normalized));
    if (!snap.exists()) {
      return null;
    }
    const d = snap.data();
    return {
      orderId: String(d.orderId ?? normalized),
      city: String(d.city ?? ""),
      paymentMethod: d.paymentMethod as OrderTrackingInfo["paymentMethod"],
      status: d.status as OrderStatus,
      totalPKR: Number(d.totalPKR ?? 0),
      itemCount: Number(d.itemCount ?? 0),
      itemsSummary: (Array.isArray(d.itemsSummary)
        ? d.itemsSummary
        : []) as OrderTrackingInfo["itemsSummary"],
      ...(typeof d.courierName === "string" && d.courierName
        ? { courierName: d.courierName }
        : {}),
      ...(typeof d.trackingNumber === "string" && d.trackingNumber
        ? { trackingNumber: d.trackingNumber }
        : {}),
      createdAt: timestampToIso(d.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateOrderInFirestore(
  orderId: string,
  updates: {
    status: OrderStatus;
    adminNote?: string;
    courierName?: string;
    trackingNumber?: string;
  }
): Promise<void> {
  const batch = writeBatch(db);
  const cleanNote = updates.adminNote?.trim().slice(0, 300);
  const cleanCourier = updates.courierName?.trim().slice(0, 40);
  const cleanTracking = updates.trackingNumber?.trim().slice(0, 60);

  const orderPatch: Record<string, unknown> = {
    status: updates.status,
    updatedAt: serverTimestamp(),
  };
  if (updates.adminNote !== undefined) {
    orderPatch.adminNote = cleanNote ? cleanNote : deleteField();
  }
  if (updates.courierName !== undefined) {
    orderPatch.courierName = cleanCourier ? cleanCourier : deleteField();
  }
  if (updates.trackingNumber !== undefined) {
    orderPatch.trackingNumber = cleanTracking ? cleanTracking : deleteField();
  }

  const trackingPatch: Record<string, unknown> = {
    status: updates.status,
    updatedAt: serverTimestamp(),
  };
  if (updates.courierName !== undefined) {
    trackingPatch.courierName = cleanCourier ? cleanCourier : deleteField();
  }
  if (updates.trackingNumber !== undefined) {
    trackingPatch.trackingNumber = cleanTracking ? cleanTracking : deleteField();
  }

  batch.update(doc(db, "orders", orderId), orderPatch);
  batch.update(doc(db, "orderTracking", orderId), trackingPatch);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function deleteOrderInFirestore(orderId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, "orders", orderId));
  batch.delete(doc(db, "orderTracking", orderId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orders/${orderId}`);
  }
}

export async function upsertProductInFirestore(
  product: Product,
  isNew: boolean
): Promise<void> {
  const cleanId = product.id.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 128);
  const path = `products/${cleanId}`;
  const cleanBadge = product.badge?.trim().slice(0, 40);

  const payload = {
    id: cleanId,
    name: product.name.trim().slice(0, 100),
    category: product.category,
    pricePKR: Math.max(100, Math.min(500000, Math.round(product.pricePKR))),
    description: product.description.trim().slice(0, 600),
    fabricNote: product.fabricNote.trim().slice(0, 140),
    colors: product.colors.length > 0 ? product.colors.slice(0, 6) : ["White"],
    sizes: product.sizes.length > 0 ? product.sizes.slice(0, 8) : ["M"],
    image: product.image.trim().slice(0, 150000),
    popularity: Math.max(0, Math.min(1000, Math.round(product.popularity))),
    inStock: Boolean(product.inStock),
    ...(cleanBadge ? { badge: cleanBadge } : {}),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, "products", cleanId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, "products", cleanId), payload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function toggleProductStockInFirestore(
  productId: string,
  nextInStock: boolean
): Promise<void> {
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, "products", productId), {
      inStock: nextInStock,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProductPriceInFirestore(
  productId: string,
  newPricePKR: number
): Promise<void> {
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, "products", productId), {
      pricePKR: Math.max(100, Math.min(500000, Math.round(newPricePKR))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductInFirestore(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, "products", productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertPromoCodeInFirestore(
  promo: PromoCodeRule,
  isNew: boolean
): Promise<void> {
  const cleanCode = promo.code
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 24);
  const path = `promoCodes/${cleanCode}`;
  const payload = {
    code: cleanCode,
    type: promo.type,
    value: Math.max(1, Math.min(100000, Math.round(promo.value))),
    label: promo.label.trim().slice(0, 80),
    active: Boolean(promo.active),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, "promoCodes", cleanCode), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, "promoCodes", cleanCode), payload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deletePromoCodeInFirestore(code: string): Promise<void> {
  const path = `promoCodes/${code}`;
  try {
    await deleteDoc(doc(db, "promoCodes", code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addAdminMemberInFirestore(member: {
  uid: string;
  email: string;
  label: string;
  addedBy: string;
}): Promise<void> {
  const cleanUid = member.uid.trim().slice(0, 128);
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, "admins", cleanUid), {
      uid: cleanUid,
      email: member.email.trim().slice(0, 120),
      label: member.label.trim().slice(0, 60),
      addedBy: member.addedBy.trim().slice(0, 120),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminMemberInFirestore(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, "admins", uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeStoreSettings(
  onData: (settings: StoreSettings) => void
): Unsubscribe {
  const path = "settings/storefront";
  return onSnapshot(
    doc(db, "settings", "storefront"),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(DEFAULT_STORE_SETTINGS);
        return;
      }
      const d = docSnap.data();
      onData({
        whatsappNumber:
          typeof d.whatsappNumber === "string" && /^[0-9]{10,15}$/.test(d.whatsappNumber)
            ? d.whatsappNumber
            : DEFAULT_STORE_SETTINGS.whatsappNumber,
        freeDeliveryThresholdPKR: Number(
          d.freeDeliveryThresholdPKR ??
            DEFAULT_STORE_SETTINGS.freeDeliveryThresholdPKR
        ),
        standardDeliveryFeePKR: Number(
          d.standardDeliveryFeePKR ??
            DEFAULT_STORE_SETTINGS.standardDeliveryFeePKR
        ),
        bankTransferDetails:
          typeof d.bankTransferDetails === "string" && d.bankTransferDetails
            ? d.bankTransferDetails
            : DEFAULT_STORE_SETTINGS.bankTransferDetails,
        announcementText:
          typeof d.announcementText === "string" ? d.announcementText : "",
        updatedAt: timestampToIso(d.updatedAt),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveStoreSettingsInFirestore(
  settings: Omit<StoreSettings, "updatedAt">
): Promise<void> {
  const path = "settings/storefront";
  const digits = settings.whatsappNumber.replace(/\D/g, "");
  const cleanWhatsapp =
    digits.startsWith("03") && digits.length === 11
      ? `92${digits.slice(1)}`
      : digits.startsWith("3") && digits.length === 10
      ? `92${digits}`
      : digits;

  if (!/^[0-9]{10,15}$/.test(cleanWhatsapp)) {
    throw new Error("WhatsApp number must contain 10–15 digits (e.g. 923456772217).");
  }

  const payload = {
    whatsappNumber: cleanWhatsapp,
    freeDeliveryThresholdPKR: Math.max(
      0,
      Math.min(100000, Math.round(settings.freeDeliveryThresholdPKR))
    ),
    standardDeliveryFeePKR: Math.max(
      0,
      Math.min(10000, Math.round(settings.standardDeliveryFeePKR))
    ),
    bankTransferDetails:
      settings.bankTransferDetails.trim().slice(0, 240) ||
      DEFAULT_STORE_SETTINGS.bankTransferDetails,
    announcementText: settings.announcementText.trim().slice(0, 140),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "settings", "storefront"), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchWishlistDemandSummary(): Promise<
  Record<string, number>
> {
  const counts: Record<string, number> = {};
  try {
    const snap = await getDocs(collectionGroup(db, "wishlist"));
    for (const docSnap of snap.docs) {
      const d = docSnap.data();
      const pid = String(d.productId ?? docSnap.id);
      if (!pid) continue;
      counts[pid] = (counts[pid] ?? 0) + 1;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "wishlist");
  }
  return counts;
}

/**
 * Publishes any missing curated FAIQORA MED garments + default promo codes into
 * Firestore by document ID, without overwriting existing customized products.
 */
export async function seedStarterCatalogToFirestore(): Promise<{
  productsAdded: number;
  promosAdded: number;
}> {
  let productsAdded = 0;
  let promosAdded = 0;

  try {
    const [existingProductsSnap, existingPromosSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, "products"),
          where("inStock", "in", [true, false])
        )
      ),
      getDocs(collection(db, "promoCodes")),
    ]);

    const existingProductIds = new Set(
      existingProductsSnap.docs.map((docSnap) => docSnap.id)
    );
    const existingPromoIds = new Set(
      existingPromosSnap.docs.map((docSnap) => docSnap.id)
    );

    const batch = writeBatch(db);

    for (const prod of SEED_PRODUCTS) {
      if (existingProductIds.has(prod.id)) continue;
      batch.set(doc(db, "products", prod.id), {
        id: prod.id,
        name: prod.name,
        category: prod.category,
        pricePKR: prod.pricePKR,
        description: prod.description,
        fabricNote: prod.fabricNote,
        colors: prod.colors,
        sizes: prod.sizes,
        image: prod.image,
        popularity: prod.popularity,
        inStock: prod.inStock,
        ...(prod.badge ? { badge: prod.badge } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      productsAdded += 1;
    }

    for (const promo of Object.values(PROMO_CODES)) {
      if (existingPromoIds.has(promo.code)) continue;
      batch.set(doc(db, "promoCodes", promo.code), {
        code: promo.code,
        type: promo.type,
        value: promo.value,
        label: promo.label,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      promosAdded += 1;
    }

    if (productsAdded > 0 || promosAdded > 0) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "seedStarterCatalog");
  }

  return { productsAdded, promosAdded };
}

/**
 * Optional demo helper: seeds 4 sample orders if `/orders` is completely empty.
 */
export async function seedSampleOrdersToFirestore(): Promise<{
  ordersAdded: number;
}> {
  let ordersAdded = 0;

  try {
    const existingOrdersSnap = await getDocs(collection(db, "orders"));
    if (!existingOrdersSnap.empty) {
      return { ordersAdded: 0 };
    }

    const batch = writeBatch(db);
    for (const ord of SEED_ORDERS) {
      batch.set(doc(db, "orders", ord.id), {
        id: ord.id,
        customerUid: null,
        items: ord.items,
        customer: ord.customer,
        subtotalPKR: ord.subtotalPKR,
        discountPKR: ord.discountPKR,
        promoCode: ord.promoCode,
        deliveryFeePKR: ord.deliveryFeePKR,
        totalPKR: ord.totalPKR,
        status: ord.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, "orderTracking", ord.id), {
        orderId: ord.id,
        city: ord.customer.city,
        paymentMethod: ord.customer.paymentMethod,
        status: ord.status,
        totalPKR: ord.totalPKR,
        itemCount: ord.items.reduce((sum, i) => sum + i.quantity, 0),
        itemsSummary: ord.items.map((item) => ({
          name: item.name,
          color: item.color,
          size: item.size,
          quantity: item.quantity,
          pricePKR: item.pricePKR,
        })),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      ordersAdded += 1;
    }

    if (ordersAdded > 0) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, "seedSampleOrders");
  }

  return { ordersAdded };
}
