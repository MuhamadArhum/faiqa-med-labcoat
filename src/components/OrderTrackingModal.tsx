import { useEffect, useState, type FormEvent } from "react";
import { Check, MessageCircle, PackageSearch, Search, X } from "lucide-react";
import type { Order, OrderStatus } from "../types";
import { buildSupportWhatsAppUrl, formatPKR } from "../utils/whatsapp";

interface OrderTrackingModalProps {
  open: boolean;
  onClose: () => void;
  orders: Order[];
  initialOrderId?: string;
}

const PROGRESS_STEPS: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "In Embroidery/Tailoring",
  "Dispatched",
  "Delivered",
];

export function OrderTrackingModal({
  open,
  onClose,
  orders,
  initialOrderId = "",
}: OrderTrackingModalProps) {
  const [queryId, setQueryId] = useState(initialOrderId);
  const [searchedId, setSearchedId] = useState(initialOrderId);

  useEffect(() => {
    if (open && initialOrderId) {
      setQueryId(initialOrderId);
      setSearchedId(initialOrderId);
    }
  }, [open, initialOrderId]);

  if (!open) return null;

  const normalizedQuery = searchedId.trim().replace(/^#/, "").toUpperCase();
  const matchedOrder = normalizedQuery
    ? orders.find((o) => o.id.toUpperCase() === normalizedQuery) ?? null
    : null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearchedId(queryId);
  };

  const activeStepIndex = matchedOrder
    ? PROGRESS_STEPS.indexOf(matchedOrder.status)
    : -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E191B]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Track your order"
    >
      <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#5A1628]/15 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#5A1628]/10 pb-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#7A1C32]">
              ORDER STATUS LOOKUP
            </p>
            <h2 className="font-display mt-0.5 text-2xl font-semibold text-[#1E191B]">
              Track Your FAIQORA MED™ Order
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order tracking"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#1E191B]/60 hover:bg-[#F8ECEF] hover:text-[#5A1628]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Lookup Form */}
        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A1628]/55"
              aria-hidden="true"
            />
            <label htmlFor="track-order-id" className="sr-only">
              Order ID
            </label>
            <input
              id="track-order-id"
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
              placeholder="Enter Order ID (e.g. FM-1001)"
              className="w-full rounded-lg border border-[#5A1628]/20 py-2.5 pl-9 pr-3 text-sm uppercase text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#5A1628] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#7A1C32]"
          >
            Track
          </button>
        </form>

        {/* Quick-sample IDs for convenience */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#1E191B]/60">
          <span>Recent orders:</span>
          {orders.slice(0, 4).map((ord) => (
            <button
              key={ord.id}
              type="button"
              onClick={() => {
                setQueryId(ord.id);
                setSearchedId(ord.id);
              }}
              className="font-mono-num rounded-md border border-[#5A1628]/15 bg-[#F8ECEF]/60 px-2 py-0.5 text-[11px] font-medium text-[#5A1628] hover:bg-[#F3DCE2]"
            >
              {ord.id}
            </button>
          ))}
        </div>

        {/* Results */}
        {!normalizedQuery ? (
          <div className="mt-6 rounded-xl border border-[#5A1628]/10 bg-[#FAF6F7] p-6 text-center">
            <PackageSearch
              className="mx-auto h-8 w-8 text-[#5A1628]/70"
              aria-hidden="true"
            />
            <p className="mt-2 text-sm font-medium text-[#1E191B]">
              Enter your Order ID above to view live tailoring &amp; dispatch status.
            </p>
          </div>
        ) : !matchedOrder ? (
          <div className="mt-6 rounded-xl border border-[#5A1628]/15 bg-[#F8ECEF]/45 p-5 text-center">
            <p className="text-sm font-semibold text-[#5A1628]">
              No order found for &ldquo;{normalizedQuery}&rdquo;
            </p>
            <p className="mt-1 text-xs text-[#1E191B]/65">
              Double-check your Order ID (for example FM-1001) or reach out on
              WhatsApp for assistance.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#5A1628]/12 bg-[#F8ECEF]/55 p-4">
              <div>
                <p className="font-mono-num text-sm font-bold text-[#5A1628]">
                  Order #{matchedOrder.id}
                </p>
                <p className="mt-0.5 text-xs text-[#1E191B]/70">
                  {matchedOrder.customer.fullName} · {matchedOrder.customer.city}
                </p>
              </div>
              <span className="rounded-md bg-[#5A1628] px-3 py-1 text-xs font-semibold text-white">
                {matchedOrder.status}
              </span>
            </div>

            {matchedOrder.status === "Cancelled" ? (
              <div className="rounded-xl border border-[#B91C1C]/25 bg-[#FEF2F2] p-4 text-xs text-[#991B1B]">
                This order has been marked as <strong>Cancelled</strong>. Please
                contact our WhatsApp atelier if you would like to reinstate it.
              </div>
            ) : (
              <ol className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                {PROGRESS_STEPS.map((stepName, index) => {
                  const completed = index <= activeStepIndex;
                  const current = index === activeStepIndex;
                  return (
                    <li
                      key={stepName}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 sm:flex-col sm:items-start sm:gap-1.5 ${
                        current
                          ? "border-[#5A1628] bg-[#F8ECEF]"
                          : completed
                          ? "border-[#5A1628]/25 bg-white"
                          : "border-[#5A1628]/10 bg-[#FAF6F7] opacity-60"
                      }`}
                    >
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          completed
                            ? "bg-[#5A1628] text-white"
                            : "bg-[#5A1628]/15 text-[#5A1628]"
                        }`}
                      >
                        {completed ? (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span className="text-[11px] font-semibold leading-tight text-[#1E191B]">
                        {stepName}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="rounded-xl border border-[#5A1628]/12 bg-white p-4">
              <p className="text-xs font-semibold text-[#5A1628]">
                Garment Breakdown
              </p>
              <ul className="mt-2 divide-y divide-[#5A1628]/10 text-xs">
                {matchedOrder.items.map((item) => (
                  <li
                    key={item.cartItemId}
                    className="flex items-start justify-between gap-3 py-2"
                  >
                    <div>
                      <p className="font-semibold text-[#1E191B]">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="text-[#1E191B]/65">
                        Color: {item.color} · Size: {item.size}
                        {item.embroidery
                          ? ` · Embroidery: "${item.embroidery}"`
                          : ""}
                      </p>
                    </div>
                    <span className="font-mono-num font-semibold text-[#5A1628]">
                      {formatPKR(item.pricePKR * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-2 flex items-center justify-between border-t border-[#5A1628]/10 pt-2.5 text-xs font-bold text-[#1E191B]">
                <span>
                  Total ({matchedOrder.customer.paymentMethod})
                </span>
                <span className="font-mono-num text-sm text-[#5A1628]">
                  {formatPKR(matchedOrder.totalPKR)}
                </span>
              </div>
            </div>

            <div className="flex justify-end">
              <a
                href={buildSupportWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#5A1628]/25 bg-[#F8ECEF] px-4 py-2 text-xs font-semibold text-[#5A1628] hover:bg-[#F3DCE2]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Need Help on WhatsApp</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
