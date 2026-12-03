import { useEffect, useState } from "react";
import {
  BarChart3,
  Heart,
  Loader2,
  MapPin,
  RefreshCw,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import type { Order, Product } from "../types";
import { computeStoreAnalytics } from "../utils/storeLogic";
import { formatPKR } from "../utils/whatsapp";

interface AdminAnalyticsTabProps {
  orders: Order[];
  products: Product[];
  onFetchWishlistSummary: () => Promise<Record<string, number>>;
}

export function AdminAnalyticsTab({
  orders,
  products,
  onFetchWishlistSummary,
}: AdminAnalyticsTabProps) {
  const [wishlistCounts, setWishlistCounts] = useState<Record<string, number>>(
    {}
  );
  const [loadingWishlist, setLoadingWishlist] = useState(true);
  const [wishlistError, setWishlistError] = useState<string | null>(null);

  const loadWishlistCounts = async () => {
    setLoadingWishlist(true);
    setWishlistError(null);
    try {
      const counts = await onFetchWishlistSummary();
      setWishlistCounts(counts);
    } catch {
      setWishlistError(
        "Could not fetch live wishlist insights right now."
      );
    } finally {
      setLoadingWishlist(false);
    }
  };

  useEffect(() => {
    void loadWishlistCounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const analytics = computeStoreAnalytics(orders, products, wishlistCounts);
  const totalPaymentOrders =
    analytics.paymentBreakdown.codCount + analytics.paymentBreakdown.bankCount;
  const codPercent =
    totalPaymentOrders > 0
      ? Math.round(
          (analytics.paymentBreakdown.codCount / totalPaymentOrders) * 100
        )
      : 0;
  const bankPercent = totalPaymentOrders > 0 ? 100 - codPercent : 0;

  return (
    <section className="mt-8 space-y-6" aria-label="Store analytics">
      {/* Top Split Row: Payment Split & Cities */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Payment Method Breakdown */}
        <div className="rounded-xl border border-[#5A1628]/12 bg-white p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#5A1628]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-[#1E191B]">
              Payment Method Split
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#1E191B]/60">
            Active revenue split excluding cancelled orders.
          </p>

          {totalPaymentOrders === 0 ? (
            <p className="mt-6 text-xs text-[#1E191B]/55">
              No active orders recorded yet.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="h-3 w-full overflow-hidden rounded-full bg-[#F8ECEF]">
                <div
                  className="h-full bg-[#5A1628]"
                  style={{ width: `${codPercent}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-[#5A1628]/15 bg-[#FAF6F7] p-3">
                  <p className="font-semibold text-[#5A1628]">
                    Cash on Delivery
                  </p>
                  <p className="font-mono-num mt-1 text-lg font-bold text-[#1E191B]">
                    {analytics.paymentBreakdown.codCount}{" "}
                    <span className="text-xs font-medium text-[#1E191B]/60">
                      ({codPercent}%)
                    </span>
                  </p>
                  <p className="font-mono-num mt-0.5 text-[11px] text-[#7A1C32]">
                    {formatPKR(analytics.paymentBreakdown.codRevenuePKR)}
                  </p>
                </div>

                <div className="rounded-lg border border-[#5A1628]/15 bg-white p-3">
                  <p className="font-semibold text-[#5A1628]">Bank Transfer</p>
                  <p className="font-mono-num mt-1 text-lg font-bold text-[#1E191B]">
                    {analytics.paymentBreakdown.bankCount}{" "}
                    <span className="text-xs font-medium text-[#1E191B]/60">
                      ({bankPercent}%)
                    </span>
                  </p>
                  <p className="font-mono-num mt-0.5 text-[11px] text-[#7A1C32]">
                    {formatPKR(analytics.paymentBreakdown.bankRevenuePKR)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* City Demand Breakdown */}
        <div className="rounded-xl border border-[#5A1628]/12 bg-white p-5 lg:col-span-7">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#5A1628]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-[#1E191B]">
              Top Delivery Cities
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#1E191B]/60">
            Cities ranked by completed and active order volume.
          </p>

          {analytics.cityBreakdown.length === 0 ? (
            <p className="mt-6 text-xs text-[#1E191B]/55">
              No city delivery data yet.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {analytics.cityBreakdown.slice(0, 6).map((cityRow) => {
                const maxOrders = analytics.cityBreakdown[0]?.orderCount || 1;
                const barPct = Math.max(
                  10,
                  Math.round((cityRow.orderCount / maxOrders) * 100)
                );
                return (
                  <div key={cityRow.city} className="text-xs">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#1E191B]">
                        {cityRow.city}
                      </span>
                      <span className="font-mono-num text-[#5A1628]">
                        {cityRow.orderCount}{" "}
                        {cityRow.orderCount === 1 ? "order" : "orders"} ·{" "}
                        {formatPKR(cityRow.revenuePKR)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F8ECEF]">
                      <div
                        className="h-full rounded-full bg-[#5A1628]"
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Top-Selling & Most Wishlisted */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Top-Selling Garments */}
        <div className="rounded-xl border border-[#5A1628]/12 bg-white p-5 lg:col-span-6">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#5A1628]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-[#1E191B]">
              Top-Selling Garments
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#1E191B]/60">
            Best-performing coats and scrubs by units ordered.
          </p>

          {analytics.topSelling.length === 0 ? (
            <p className="mt-6 text-xs text-[#1E191B]/55">
              No garment sales recorded yet.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#5A1628]/12 text-[#5A1628]">
                    <th className="py-2 font-semibold">Garment</th>
                    <th className="py-2 text-center font-semibold">Units</th>
                    <th className="py-2 text-right font-semibold">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5A1628]/10">
                  {analytics.topSelling.slice(0, 8).map((item, idx) => (
                    <tr key={`${item.productId}-${idx}`}>
                      <td className="py-2.5 pr-2 font-medium text-[#1E191B]">
                        <span className="font-mono-num mr-1.5 text-[11px] text-[#7A1C32]">
                          #{idx + 1}
                        </span>
                        {item.name}
                      </td>
                      <td className="font-mono-num py-2.5 text-center font-semibold text-[#5A1628]">
                        {item.unitsSold}
                      </td>
                      <td className="font-mono-num py-2.5 text-right font-semibold text-[#1E191B]">
                        {formatPKR(item.revenuePKR)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Most Wishlisted Garments */}
        <div className="rounded-xl border border-[#5A1628]/12 bg-white p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Heart
                  className="h-4 w-4 fill-[#5A1628] text-[#5A1628]"
                  aria-hidden="true"
                />
                <h2 className="font-display text-2xl font-semibold text-[#1E191B]">
                  Most Wishlisted Demand
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-[#1E191B]/60">
                Coats customers saved to Favorites for upcoming restocks.
              </p>
            </div>
            <button
              type="button"
              disabled={loadingWishlist}
              onClick={() => void loadWishlistCounts()}
              className="inline-flex items-center gap-1 rounded-lg border border-[#5A1628]/20 bg-[#FAF6F7] px-2.5 py-1.5 text-[11px] font-semibold text-[#5A1628] hover:bg-[#F8ECEF] disabled:opacity-55"
            >
              {loadingWishlist ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
              )}
              <span>Refresh</span>
            </button>
          </div>

          {wishlistError && (
            <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              {wishlistError}
            </p>
          )}

          {loadingWishlist ? (
            <div className="mt-6 flex items-center gap-2 text-xs text-[#5A1628]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Aggregating customer wishlist demand...</span>
            </div>
          ) : analytics.mostWishlisted.length === 0 ? (
            <div className="mt-5 rounded-lg border border-[#5A1628]/10 bg-[#FAF6F7] p-5 text-center text-xs text-[#1E191B]/65">
              <BarChart3
                className="mx-auto h-6 w-6 text-[#5A1628]/45"
                aria-hidden="true"
              />
              <p className="mt-1.5">
                No wishlist saves recorded across customer accounts yet.
              </p>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#5A1628]/12 text-[#5A1628]">
                    <th className="py-2 font-semibold">Garment</th>
                    <th className="py-2 font-semibold">Category</th>
                    <th className="py-2 text-right font-semibold">Saves</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5A1628]/10">
                  {analytics.mostWishlisted.slice(0, 8).map((entry) => (
                    <tr key={entry.productId}>
                      <td className="py-2.5 pr-2 font-medium text-[#1E191B]">
                        {entry.name}
                      </td>
                      <td className="py-2.5 text-[#7A1C32]">{entry.category}</td>
                      <td className="font-mono-num py-2.5 text-right font-bold text-[#5A1628]">
                        {entry.savesCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
