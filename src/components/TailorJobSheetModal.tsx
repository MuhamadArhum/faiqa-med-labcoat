import { useState } from "react";
import { Printer, Scissors, X } from "lucide-react";
import type { Order } from "../types";
import { BrandLogo } from "./BrandLogo";

interface TailorJobSheetModalProps {
  open: boolean;
  orders: Order[];
  onClose: () => void;
}

export function TailorJobSheetModal({
  open,
  orders,
  onClose,
}: TailorJobSheetModalProps) {
  const [includePending, setIncludePending] = useState(false);

  if (!open) return null;

  const jobOrders = orders.filter((order) => {
    if (
      order.status === "Confirmed" ||
      order.status === "In Embroidery/Tailoring"
    ) {
      return true;
    }
    return includePending && order.status === "Pending";
  });

  const jobRows = jobOrders.flatMap((order) =>
    order.items.map((item) => ({
      orderId: order.id,
      status: order.status,
      city: order.customer.city,
      customerName: order.customer.fullName,
      customerNotes: order.customer.notes,
      adminNote: order.adminNote ?? "",
      item,
    }))
  );

  const totalUnits = jobRows.reduce((sum, row) => sum + row.item.quantity, 0);
  const embroideredUnits = jobRows.reduce(
    (sum, row) => sum + (row.item.embroidery.trim() ? row.item.quantity : 0),
    0
  );

  const generatedAt = new Date().toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E191B]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Atelier Tailor and Embroidery Job Sheet"
    >
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#5A1628]/15 bg-white shadow-2xl">
        {/* Non-print Action Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#5A1628]/10 bg-[#FAF6F7] px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A1628]">
              <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Karigar &amp; Embroidery Batch Job Sheet</span>
            </span>

            <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#5A1628]/15 bg-white px-2.5 py-1 text-[11px] font-medium text-[#1E191B]">
              <input
                type="checkbox"
                checked={includePending}
                onChange={(e) => setIncludePending(e.target.checked)}
                className="accent-[#5A1628]"
              />
              <span>Include Pending orders</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={jobRows.length === 0}
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5A1628] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#7A1C32] disabled:opacity-50"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print Job Sheet</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close tailor job sheet"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#1E191B]/65 hover:bg-[#F3DCE2] hover:text-[#5A1628]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Sheet Content */}
        <div id="printable-job-sheet" className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#5A1628]/15 pb-4">
            <div>
              <BrandLogo
                size="md"
                showSubtitle
                subtitleText="TAILORING & EMBROIDERY PRODUCTION SHEET"
              />
              <p className="mt-1.5 text-xs text-[#1E191B]/65">
                Queue: {includePending ? "Pending, Confirmed & In Tailoring" : "Confirmed & In Embroidery/Tailoring"}
              </p>
            </div>

            <div className="text-left text-xs sm:text-right">
              <p className="font-semibold text-[#5A1628]">
                Generated: {generatedAt}
              </p>
              <p className="font-mono-num mt-1 text-[#1E191B]">
                Orders: <strong>{jobOrders.length}</strong> · Total Pieces:{" "}
                <strong>{totalUnits}</strong> · Embroidered:{" "}
                <strong>{embroideredUnits}</strong>
              </p>
            </div>
          </div>

          {jobRows.length === 0 ? (
            <div className="mt-6 rounded-xl border border-[#5A1628]/12 bg-[#FAF6F7] p-8 text-center">
              <p className="font-display text-2xl font-semibold text-[#5A1628]">
                No tailoring queue right now
              </p>
              <p className="mt-1 text-xs text-[#1E191B]/65">
                Move orders to <strong>Confirmed</strong> or{" "}
                <strong>In Embroidery/Tailoring</strong>, or toggle &ldquo;Include
                Pending orders&rdquo; above.
              </p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b-2 border-[#5A1628]/20 bg-[#FAF6F7] text-[#5A1628]">
                    <th className="px-3 py-2.5 font-semibold">Order</th>
                    <th className="px-3 py-2.5 font-semibold">Garment</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Qty</th>
                    <th className="px-3 py-2.5 font-semibold">Color / Size</th>
                    <th className="px-3 py-2.5 font-semibold">
                      Pocket Embroidery Spec
                    </th>
                    <th className="px-3 py-2.5 font-semibold">
                      Customer / Atelier Notes
                    </th>
                    <th className="px-3 py-2.5 text-center font-semibold">
                      QC
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5A1628]/12">
                  {jobRows.map((row, idx) => (
                    <tr key={`${row.orderId}-${row.item.cartItemId}-${idx}`}>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <p className="font-mono-num font-bold text-[#5A1628]">
                          #{row.orderId}
                        </p>
                        <p className="text-[11px] text-[#1E191B]/65">
                          {row.city}
                        </p>
                        <p className="text-[10px] font-medium text-[#7A1C32]">
                          {row.status}
                        </p>
                      </td>
                      <td className="px-3 py-3 align-top font-semibold text-[#1E191B]">
                        {row.item.name}
                      </td>
                      <td className="font-mono-num px-3 py-3 align-top text-center font-bold text-[#5A1628]">
                        {row.item.quantity}
                      </td>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <span className="font-medium text-[#1E191B]">
                          {row.item.color}
                        </span>{" "}
                        ·{" "}
                        <span className="font-bold text-[#5A1628]">
                          {row.item.size}
                        </span>
                      </td>
                      <td className="px-3 py-3 align-top">
                        {row.item.embroidery.trim() ? (
                          <span className="inline-block rounded border border-[#5A1628]/25 bg-[#F8ECEF] px-2 py-1 font-semibold text-[#5A1628]">
                            &ldquo;{row.item.embroidery.trim()}&rdquo;
                          </span>
                        ) : (
                          <span className="text-[#1E191B]/45">Plain (None)</span>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top max-w-[220px]">
                        {row.customerNotes.trim() && (
                          <p className="font-medium text-[#92400E]">
                            Customer: {row.customerNotes.trim()}
                          </p>
                        )}
                        {row.adminNote.trim() && (
                          <p className="mt-0.5 text-[11px] text-[#5A1628]">
                            Admin: {row.adminNote.trim()}
                          </p>
                        )}
                        {!row.customerNotes.trim() && !row.adminNote.trim() && (
                          <span className="text-[#1E191B]/40">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top text-center">
                        <span
                          className="inline-block h-4 w-4 rounded border border-[#5A1628]/40"
                          aria-hidden="true"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
