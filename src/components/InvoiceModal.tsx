import { Printer, X } from "lucide-react";
import { BRAND_INFO, BUSINESS_WHATSAPP } from "../config";
import type { Order } from "../types";
import { formatPKR } from "../utils/whatsapp";
import { BrandLogo } from "./BrandLogo";

interface InvoiceModalProps {
  order: Order | null;
  whatsappNumber?: string;
  onClose: () => void;
}

export function InvoiceModal({
  order,
  whatsappNumber = BUSINESS_WHATSAPP,
  onClose,
}: InvoiceModalProps) {
  if (!order) return null;

  const formattedDate = new Date(order.createdAt).toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E191B]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice for order ${order.id}`}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#5A1628]/15 bg-white shadow-2xl">
        {/* Non-print Action Bar */}
        <div className="no-print flex items-center justify-between border-b border-[#5A1628]/10 bg-[#FAF6F7] px-6 py-3.5">
          <span className="text-xs font-semibold text-[#5A1628]">
            Order Invoice &amp; Atelier Packing Slip
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5A1628] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#7A1C32]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print Slip</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice modal"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#1E191B]/65 hover:bg-[#F3DCE2] hover:text-[#5A1628]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Content */}
        <div id="printable-invoice" className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#5A1628]/15 pb-5">
            <div>
              <BrandLogo
                size="md"
                showSubtitle
                subtitleText={`${BRAND_INFO.subLabel} · ${BRAND_INFO.tagline}`}
              />
              <p className="mt-2 text-xs text-[#1E191B]/65">
                WhatsApp Atelier: +{whatsappNumber}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs font-semibold tracking-wider text-[#1E191B]/55">
                INVOICE NO.
              </p>
              <p className="font-mono-num text-xl font-bold text-[#5A1628]">
                #{order.id}
              </p>
              <p className="mt-0.5 text-xs text-[#1E191B]/65">{formattedDate}</p>
              <p className="mt-1 inline-block rounded border border-[#5A1628]/20 bg-[#F8ECEF] px-2 py-0.5 text-[11px] font-semibold text-[#5A1628]">
                {order.status}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 rounded-xl border border-[#5A1628]/10 bg-[#FAF6F7] p-4 text-xs sm:grid-cols-2">
            <div>
              <p className="font-semibold text-[#5A1628]">Billed &amp; Shipped To</p>
              <p className="mt-1 font-semibold text-[#1E191B]">
                {order.customer.fullName}
              </p>
              <p className="text-[#1E191B]/75">{order.customer.phone}</p>
              <p className="text-[#1E191B]/75">
                {order.customer.address}, {order.customer.city}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#5A1628]">Payment &amp; Notes</p>
              <p className="mt-1 text-[#1E191B]">
                Method: <strong>{order.customer.paymentMethod}</strong>
              </p>
              {order.customer.notes && (
                <p className="mt-1 text-[#1E191B]/75">
                  Notes: {order.customer.notes}
                </p>
              )}
              {(order.courierName || order.trackingNumber) && (
                <p className="font-mono-num mt-1 font-medium text-[#5A1628]">
                  Courier: {order.courierName || "Assigned"}{" "}
                  {order.trackingNumber ? `· #${order.trackingNumber}` : ""}
                </p>
              )}
            </div>
          </div>

          <table className="mt-6 w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#5A1628]/20 text-[#5A1628]">
                <th className="py-2.5 font-semibold">Item &amp; Tailoring Spec</th>
                <th className="py-2.5 text-center font-semibold">Qty</th>
                <th className="py-2.5 text-right font-semibold">Unit Price</th>
                <th className="py-2.5 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#5A1628]/10">
              {order.items.map((item) => (
                <tr key={item.cartItemId}>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-[#1E191B]">{item.name}</p>
                    <p className="text-[#1E191B]/70">
                      Color: {item.color} · Size: {item.size}
                    </p>
                    {item.embroidery && (
                      <p className="font-medium text-[#7A1C32]">
                        Custom Embroidery: &ldquo;{item.embroidery}&rdquo;
                      </p>
                    )}
                  </td>
                  <td className="font-mono-num py-3 text-center">
                    {item.quantity}
                  </td>
                  <td className="font-mono-num py-3 text-right">
                    {formatPKR(item.pricePKR)}
                  </td>
                  <td className="font-mono-num py-3 text-right font-semibold text-[#5A1628]">
                    {formatPKR(item.pricePKR * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-5 ml-auto max-w-xs space-y-1.5 border-t border-[#5A1628]/15 pt-4 text-xs">
            <div className="flex justify-between">
              <span className="text-[#1E191B]/70">Subtotal</span>
              <span className="font-mono-num font-medium">
                {formatPKR(order.subtotalPKR)}
              </span>
            </div>
            {order.discountPKR > 0 && (
              <div className="flex justify-between text-[#7A1C32]">
                <span>Promo ({order.promoCode})</span>
                <span className="font-mono-num">
                  -{formatPKR(order.discountPKR)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#1E191B]/70">Delivery</span>
              <span className="font-mono-num font-medium">
                {order.deliveryFeePKR === 0
                  ? "Free"
                  : formatPKR(order.deliveryFeePKR)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#5A1628]/15 pt-2 text-sm font-bold text-[#5A1628]">
              <span>Total Payable</span>
              <span className="font-mono-num">{formatPKR(order.totalPKR)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
