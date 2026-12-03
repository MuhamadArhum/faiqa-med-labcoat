import { useEffect, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import {
  CheckCircle2,
  FileText,
  Heart,
  LogOut,
  MailCheck,
  MapPin,
  MessageCircle,
  Package,
  RefreshCw,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useFirebaseAuth } from "../context/FirebaseContext";
import type {
  GarmentColor,
  GarmentSize,
  Order,
  Product,
  UserProfile,
  WishlistItem,
} from "../types";
import { resolveWishlistProducts } from "../utils/storeLogic";
import { buildProductWhatsAppUrl, formatPKR } from "../utils/whatsapp";
import { InvoiceModal } from "./InvoiceModal";
import { ProductVisual } from "./ProductVisual";

export type AccountModalTab = "orders" | "favorites" | "profile";

interface CustomerAccountModalProps {
  open: boolean;
  initialTab?: AccountModalTab;
  onClose: () => void;
  user: User;
  profile: UserProfile | null;
  orders: Order[];
  products: Product[];
  wishlist: WishlistItem[];
  onSaveProfile: (
    profileData: {
      displayName: string;
      email: string;
      phone: string;
      city: string;
      address: string;
    },
    isNew: boolean
  ) => Promise<void>;
  onRemoveWishlist: (productId: string) => Promise<void>;
  onAddFromWishlist: (selection: {
    product: Product;
    color: GarmentColor;
    size: GarmentSize;
    embroidery: string;
  }) => void;
  onBrowseCatalog?: () => void;
  onTrackOrder: (orderId: string) => void;
  whatsappNumber?: string;
}

export function CustomerAccountModal({
  open,
  initialTab = "orders",
  onClose,
  user,
  profile,
  orders,
  products,
  wishlist,
  onSaveProfile,
  onRemoveWishlist,
  onAddFromWishlist,
  onBrowseCatalog,
  onTrackOrder,
  whatsappNumber,
}: CustomerAccountModalProps) {
  const { signOutUser, resendVerificationEmail, refreshAuthUser } =
    useFirebaseAuth();

  const [activeTab, setActiveTab] = useState<AccountModalTab>(initialTab);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [wishlistOverrides, setWishlistOverrides] = useState<
    Record<string, { color?: GarmentColor; size?: GarmentSize }>
  >({});

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    setDisplayName(profile?.displayName || user.displayName || "");
    setPhone(profile?.phone || "");
    setCity(profile?.city || "");
    setAddress(profile?.address || "");
  }, [profile, user]);

  if (!open) return null;

  const resolvedWishlist = resolveWishlistProducts(wishlist, products);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaveFeedback(null);
    if (displayName.trim().length < 2) {
      setSaveFeedback("Please enter your full name.");
      return;
    }
    setSaving(true);
    try {
      await onSaveProfile(
        {
          displayName: displayName.trim(),
          email: user.email ?? "",
          phone: phone.trim(),
          city: city.trim(),
          address: address.trim(),
        },
        !profile
      );
      setSaveFeedback(
        "Delivery profile saved! Your details will auto-fill at checkout."
      );
    } catch {
      setSaveFeedback(
        "Could not save profile. Please ensure your email is verified."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerification = async () => {
    setVerifyFeedback(null);
    const ok = await resendVerificationEmail();
    setVerifyFeedback(
      ok
        ? "Verification link sent! Check your inbox, then click Refresh Status."
        : "Could not send verification email right now."
    );
  };

  const handleRefreshStatus = async () => {
    setVerifyFeedback(null);
    const verified = await refreshAuthUser();
    setVerifyFeedback(
      verified
        ? "Email verified! You can now save your delivery profile."
        : "Email still shows unverified — click the link in your inbox first."
    );
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E191B]/50 p-4 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-label="Customer Account"
      >
        <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#5A1628]/15 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-start justify-between border-b border-[#5A1628]/10 bg-[#FAF6F7] px-6 py-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A1C32]">
                  MY ACCOUNT
                </p>
                {user.emailVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                    Email Verification Pending
                  </span>
                )}
              </div>
              <h2 className="font-display mt-0.5 text-2xl font-bold text-[#1E191B]">
                {profile?.displayName || user.displayName || "FAIQORA Member"}
              </h2>
              <p className="text-xs text-[#1E191B]/65">{user.email}</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await signOutUser();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#5A1628]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#5A1628] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close account modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#1E191B]/60 hover:bg-[#F8ECEF] hover:text-[#5A1628]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Unverified Email Notice */}
          {!user.emailVerified && (
            <div className="border-b border-amber-200 bg-amber-50 px-6 py-3 text-xs text-amber-900">
              <p className="font-semibold">
                Please verify your email address ({user.email})
              </p>
              <p className="mt-0.5 text-amber-800">
                Verify your inbox link to unlock saving your default delivery
                address. You can still place and track orders anytime.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleResendVerification()}
                  className="inline-flex items-center gap-1 rounded-md bg-[#5A1628] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#7A1C32]"
                >
                  <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Resend Verification Email</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleRefreshStatus()}
                  className="inline-flex items-center gap-1 rounded-md border border-[#5A1628]/25 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#5A1628] hover:bg-[#F8ECEF]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>I&apos;ve Verified — Refresh</span>
                </button>
              </div>
              {verifyFeedback && (
                <p className="mt-1.5 font-medium text-[#5A1628]">
                  {verifyFeedback}
                </p>
              )}
            </div>
          )}

          {/* Tabs */}
          <div className="border-b border-[#5A1628]/10 px-6 pt-3">
            <div className="flex flex-wrap gap-4" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "orders"}
                onClick={() => setActiveTab("orders")}
                className={`inline-flex items-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition-colors ${
                  activeTab === "orders"
                    ? "border-[#5A1628] text-[#5A1628]"
                    : "border-transparent text-[#1E191B]/60 hover:text-[#5A1628]"
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>My Orders ({orders.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "favorites"}
                onClick={() => setActiveTab("favorites")}
                className={`inline-flex items-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition-colors ${
                  activeTab === "favorites"
                    ? "border-[#5A1628] text-[#5A1628]"
                    : "border-transparent text-[#1E191B]/60 hover:text-[#5A1628]"
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    resolvedWishlist.length > 0 ? "fill-[#5A1628]" : ""
                  }`}
                  aria-hidden="true"
                />
                <span>Saved Favorites ({resolvedWishlist.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "profile"}
                onClick={() => setActiveTab("profile")}
                className={`inline-flex items-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition-colors ${
                  activeTab === "profile"
                    ? "border-[#5A1628] text-[#5A1628]"
                    : "border-transparent text-[#1E191B]/60 hover:text-[#5A1628]"
                }`}
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Saved Delivery Details</span>
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === "favorites" ? (
              resolvedWishlist.length === 0 ? (
                <div className="rounded-xl border border-[#5A1628]/12 bg-[#FAF6F7] p-8 text-center">
                  <Heart
                    className="mx-auto h-9 w-9 text-[#5A1628]/60"
                    aria-hidden="true"
                  />
                  <p className="font-display mt-3 text-xl font-semibold text-[#1E191B]">
                    No saved favorites yet
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-xs text-[#1E191B]/65">
                    Tap the heart icon on any designer labcoat or scrub set to
                    save it here and order anytime from your account.
                  </p>
                  {onBrowseCatalog && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onBrowseCatalog();
                      }}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#5A1628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7A1C32]"
                    >
                      <span>Browse Collection</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {resolvedWishlist.map(({ item, product }) => {
                    const chosenColor =
                      wishlistOverrides[product.id]?.color ??
                      (product.colors.includes(item.preferredColor)
                        ? item.preferredColor
                        : product.colors[0] ?? "White");
                    const chosenSize =
                      wishlistOverrides[product.id]?.size ??
                      (product.sizes.includes(item.preferredSize)
                        ? item.preferredSize
                        : product.sizes[0] ?? "M");
                    const waUrl = buildProductWhatsAppUrl({
                      productName: product.name,
                      color: chosenColor,
                      size: chosenSize,
                      embroidery: "",
                      pricePKR: product.pricePKR,
                      whatsappNumber,
                    });

                    return (
                      <div
                        key={product.id}
                        className="flex flex-col gap-3 rounded-xl border border-[#5A1628]/12 bg-white p-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="h-24 w-full shrink-0 overflow-hidden rounded-lg bg-[#FAF6F7] sm:h-24 sm:w-28">
                          <ProductVisual
                            src={product.image}
                            alt={`${product.name} in ${chosenColor}`}
                            selectedColor={chosenColor}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[10px] font-semibold tracking-wider text-[#7A1C32] uppercase">
                                {product.category}
                              </p>
                              <h3 className="font-display truncate text-lg font-semibold text-[#1E191B]">
                                {product.name}
                              </h3>
                            </div>
                            <span className="font-mono-num shrink-0 text-sm font-bold text-[#5A1628]">
                              {formatPKR(product.pricePKR)}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            <label className="inline-flex items-center gap-1 text-[#1E191B]/70">
                              <span>Color:</span>
                              <select
                                aria-label={`Preferred color for ${product.name}`}
                                value={chosenColor}
                                onChange={(e) =>
                                  setWishlistOverrides((prev) => ({
                                    ...prev,
                                    [product.id]: {
                                      ...prev[product.id],
                                      color: e.target.value as GarmentColor,
                                    },
                                  }))
                                }
                                className="rounded border border-[#5A1628]/20 bg-[#FAF6F7] px-1.5 py-0.5 text-xs font-medium text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                              >
                                {product.colors.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="inline-flex items-center gap-1 text-[#1E191B]/70">
                              <span>Size:</span>
                              <select
                                aria-label={`Preferred size for ${product.name}`}
                                value={chosenSize}
                                onChange={(e) =>
                                  setWishlistOverrides((prev) => ({
                                    ...prev,
                                    [product.id]: {
                                      ...prev[product.id],
                                      size: e.target.value as GarmentSize,
                                    },
                                  }))
                                }
                                className="rounded border border-[#5A1628]/20 bg-[#FAF6F7] px-1.5 py-0.5 text-xs font-medium text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                              >
                                {product.sizes.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={!product.inStock}
                              onClick={() => {
                                onAddFromWishlist({
                                  product,
                                  color: chosenColor,
                                  size: chosenSize,
                                  embroidery: "",
                                });
                                onClose();
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5A1628] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7A1C32] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <ShoppingBag
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                {product.inStock ? "Add to Bag" : "Out of Stock"}
                              </span>
                            </button>

                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#5A1628]/20 bg-[#F8ECEF] px-2.5 py-1.5 text-xs font-semibold text-[#5A1628] hover:bg-[#F3DCE2]"
                            >
                              <MessageCircle
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>WhatsApp</span>
                            </a>

                            <button
                              type="button"
                              disabled={removingId === product.id}
                              onClick={async () => {
                                setRemovingId(product.id);
                                try {
                                  await onRemoveWishlist(product.id);
                                } finally {
                                  setRemovingId(null);
                                }
                              }}
                              aria-label={`Remove ${product.name} from favorites`}
                              className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-[#1E191B]/55 hover:bg-[#FEF2F2] hover:text-[#991B1B] disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : activeTab === "orders" ? (
              orders.length === 0 ? (
                <div className="rounded-xl border border-[#5A1628]/12 bg-[#FAF6F7] p-8 text-center">
                  <Package
                    className="mx-auto h-9 w-9 text-[#5A1628]/60"
                    aria-hidden="true"
                  />
                  <p className="font-display mt-3 text-xl font-semibold text-[#1E191B]">
                    No orders linked to this account yet
                  </p>
                  <p className="mt-1 text-xs text-[#1E191B]/65">
                    Any order you place while signed in will appear here with live
                    tailoring and dispatch updates.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-xl border border-[#5A1628]/12 bg-white p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5A1628]/10 pb-2.5">
                        <div>
                          <span className="font-mono-num text-sm font-bold text-[#5A1628]">
                            #{order.id}
                          </span>
                          <span className="ml-2 text-xs text-[#1E191B]/60">
                            {new Date(order.createdAt).toLocaleDateString(
                              "en-PK",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              }
                            )}
                          </span>
                        </div>
                        <span className="rounded-full bg-[#F8ECEF] px-2.5 py-0.5 text-[11px] font-semibold text-[#5A1628]">
                          {order.status}
                        </span>
                      </div>

                      <ul className="mt-2.5 space-y-1 text-xs text-[#1E191B]/80">
                        {order.items.map((item) => (
                          <li
                            key={item.cartItemId}
                            className="flex justify-between gap-2"
                          >
                            <span>
                              {item.quantity}× {item.name} ({item.color},{" "}
                              {item.size})
                              {item.embroidery
                                ? ` · "${item.embroidery}"`
                                : ""}
                            </span>
                            <span className="font-mono-num font-medium text-[#5A1628]">
                              {formatPKR(item.pricePKR * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {(order.courierName || order.trackingNumber) && (
                        <p className="font-mono-num mt-2 inline-block rounded-md border border-[#5A1628]/15 bg-[#FAF6F7] px-2.5 py-1 text-[11px] font-medium text-[#5A1628]">
                          Dispatch: {order.courierName || "Assigned"}{" "}
                          {order.trackingNumber
                            ? `· Tracking #${order.trackingNumber}`
                            : ""}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#5A1628]/10 pt-2.5 text-xs">
                        <span className="font-mono-num font-bold text-[#1E191B]">
                          Total: {formatPKR(order.totalPKR)} ·{" "}
                          {order.customer.paymentMethod}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(order)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#5A1628]/20 px-2.5 py-1 text-[11px] font-semibold text-[#5A1628] hover:bg-[#F8ECEF]"
                          >
                            <FileText
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            <span>Invoice</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onTrackOrder(order.id);
                            }}
                            className="rounded-lg bg-[#5A1628] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#7A1C32]"
                          >
                            Track Live
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <form
                onSubmit={(e) => void handleSave(e)}
                className="space-y-3.5"
              >
                <p className="text-xs text-[#1E191B]/65">
                  Save your default shipping address so future checkouts fill in
                  automatically.
                </p>

                <div>
                  <label
                    htmlFor="profile-name"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Full Name *
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-phone"
                      className="mb-1 block text-xs font-semibold text-[#1E191B]"
                    >
                      WhatsApp Phone
                    </label>
                    <input
                      id="profile-phone"
                      type="tel"
                      maxLength={20}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="03001234567"
                      className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-city"
                      className="mb-1 block text-xs font-semibold text-[#1E191B]"
                    >
                      City
                    </label>
                    <input
                      id="profile-city"
                      type="text"
                      maxLength={60}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Lahore"
                      className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-address"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Default Delivery Address
                  </label>
                  <textarea
                    id="profile-address"
                    rows={2}
                    maxLength={300}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / Hostel / Street / Campus"
                    className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>

                {saveFeedback && (
                  <p className="rounded-lg border border-[#5A1628]/15 bg-[#F8ECEF] px-3 py-2 text-xs font-medium text-[#5A1628]">
                    {saveFeedback}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving || !user.emailVerified}
                  className="w-full rounded-xl bg-[#5A1628] py-2.5 text-sm font-semibold text-white hover:bg-[#7A1C32] disabled:opacity-55"
                >
                  {saving ? "Saving..." : "Save Delivery Details"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <InvoiceModal
        order={invoiceOrder}
        whatsappNumber={whatsappNumber}
        onClose={() => setInvoiceOrder(null)}
      />
    </>
  );
}
