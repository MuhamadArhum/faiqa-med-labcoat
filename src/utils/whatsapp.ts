import { BUSINESS_WHATSAPP } from "../config";
import type { GarmentColor, GarmentSize, Order } from "../types";

export function normalizeWhatsAppPhone(rawPhone: string): string {
  let digits = rawPhone.replace(/\D/g, "");
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  if (digits.startsWith("03") && digits.length === 11) {
    return `92${digits.slice(1)}`;
  }
  if (digits.startsWith("3") && digits.length === 10) {
    return `92${digits}`;
  }
  return digits;
}

export function formatPKR(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString("en-PK")}`;
}

export function resolveStoreWhatsApp(whatsappNumber?: string | null): string {
  const cleaned = whatsappNumber ? normalizeWhatsAppPhone(whatsappNumber) : "";
  return cleaned.length >= 10 ? cleaned : BUSINESS_WHATSAPP;
}

export function buildGeneralWhatsAppUrl(whatsappNumber?: string | null): string {
  const message =
    "Assalam-o-Alaikum FAIQORA MED! I would like to inquire about your Designer Labcoats.";
  return `https://wa.me/${resolveStoreWhatsApp(whatsappNumber)}?text=${encodeURIComponent(message)}`;
}

export function buildSupportWhatsAppUrl(whatsappNumber?: string | null): string {
  const message =
    "Assalam-o-Alaikum FAIQORA MED! I need help with an order.";
  return `https://wa.me/${resolveStoreWhatsApp(whatsappNumber)}?text=${encodeURIComponent(message)}`;
}

export function buildProductWhatsAppUrl(params: {
  productName: string;
  size: GarmentSize;
  color: GarmentColor;
  embroidery?: string;
  pricePKR: number;
  whatsappNumber?: string | null;
}): string {
  const embroideryText = params.embroidery?.trim()
    ? params.embroidery.trim()
    : "None";

  const lines = [
    "Assalam-o-Alaikum FAIQORA MED! I would like to order:",
    `• Product: ${params.productName}`,
    `• Size: ${params.size}`,
    `• Color: ${params.color}`,
    `• Custom Embroidery: ${embroideryText}`,
    `• Price: ${formatPKR(params.pricePKR)}`,
  ];

  return `https://wa.me/${resolveStoreWhatsApp(params.whatsappNumber)}?text=${encodeURIComponent(
    lines.join("\n")
  )}`;
}

export function buildOrderCheckoutWhatsAppUrl(
  order: Order,
  whatsappNumber?: string | null
): string {
  const itemLines = order.items.map((item, idx) => {
    const emb = item.embroidery.trim()
      ? ` | Embroidery: "${item.embroidery.trim()}"`
      : "";
    return `${idx + 1}. ${item.name} x${item.quantity} (${item.size}, ${item.color}${emb}) — ${formatPKR(item.pricePKR * item.quantity)}`;
  });

  const lines = [
    `Assalam-o-Alaikum FAIQORA MED! New Order Confirmed`,
    `Order ID: #${order.id}`,
    `Customer: ${order.customer.fullName}`,
    `Phone: ${order.customer.phone}`,
    `City: ${order.customer.city}`,
    `Delivery Address: ${order.customer.address}`,
    order.customer.notes.trim()
      ? `Notes: ${order.customer.notes.trim()}`
      : null,
    ``,
    `Items:`,
    ...itemLines,
    ``,
    `Subtotal: ${formatPKR(order.subtotalPKR)}`,
    order.discountPKR > 0
      ? `Promo (${order.promoCode}): -${formatPKR(order.discountPKR)}`
      : null,
    `Delivery: ${
      order.deliveryFeePKR === 0 ? "Free" : formatPKR(order.deliveryFeePKR)
    }`,
    `Payment Method: ${order.customer.paymentMethod}`,
    `Total Payable: ${formatPKR(order.totalPKR)}`,
  ].filter((line): line is string => line !== null);

  return `https://wa.me/${resolveStoreWhatsApp(whatsappNumber)}?text=${encodeURIComponent(
    lines.join("\n")
  )}`;
}

export function buildAdminStatusWhatsAppUrl(order: Order): string {
  const customerPhone = normalizeWhatsAppPhone(order.customer.phone);
  const trackingParts: string[] = [];
  if (order.courierName?.trim()) {
    trackingParts.push(`Courier: ${order.courierName.trim()}`);
  }
  if (order.trackingNumber?.trim()) {
    trackingParts.push(`Tracking ID: ${order.trackingNumber.trim()}`);
  }
  const trackingSentence =
    trackingParts.length > 0 ? ` ${trackingParts.join(" · ")}.` : "";
  const message = `Assalam-o-Alaikum ${order.customer.fullName}, your FAIQORA MED™ order #${order.id} status is now: ${order.status}.${trackingSentence} Thank you for shopping with us!`;
  return `https://wa.me/${customerPhone}?text=${encodeURIComponent(message)}`;
}
