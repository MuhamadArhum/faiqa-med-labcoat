import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { BRAND_INFO } from "../config";
import type {
  CartItem,
  CustomerDetails,
  Order,
  PaymentMethod,
  PromoCodeRule,
  StoreSettings,
  UserProfile,
} from "../types";
import {
  calculateCartTotals,
  validateCheckoutForm,
} from "../utils/storeLogic";
import { buildOrderCheckoutWhatsAppUrl, formatPKR } from "../utils/whatsapp";
import { ProductVisual } from "./ProductVisual";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  promoCode: string | null;
  promoRule: PromoCodeRule | null;
  storeSettings?: StoreSettings;
  userEmail?: string | null;
  userDisplayName?: string | null;
  savedProfile?: UserProfile | null;
  onOpenAuth?: () => void;
  onValidateAndApplyPromo: (code: string) => Promise<{
    valid: boolean;
    rule: PromoCodeRule | null;
    error?: string;
  }>;
  onClearPromoCode: () => void;
  onUpdateQuantity: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onPlaceOrder: (customer: CustomerDetails) => Promise<Order>;
  onTrackOrder: (orderId: string) => void;
}

type DrawerStep = "cart" | "checkout" | "confirmed";

const INITIAL_CUSTOMER: CustomerDetails = {
  fullName: "",
  phone: "",
  city: "",
  address: "",
  notes: "",
  paymentMethod: "Cash on Delivery",
};

export function CartDrawer({
  open,
  onClose,
  items,
  promoCode,
  promoRule,
  storeSettings,
  userEmail,
  userDisplayName,
  savedProfile,
  onOpenAuth,
  onValidateAndApplyPromo,
  onClearPromoCode,
  onUpdateQuantity,
  onRemoveItem,
  onPlaceOrder,
  onTrackOrder,
}: CartDrawerProps) {
  const [step, setStep] = useState<DrawerStep>("cart");
  const [promoInput, setPromoInput] = useState(promoCode ?? "");
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [customer, setCustomer] = useState<CustomerDetails>(INITIAL_CUSTOMER);
  const [errors, setErrors] = useState<
    Partial<Record<keyof CustomerDetails, string>>
  >({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!open) return null;

  const freeThreshold =
    storeSettings?.freeDeliveryThresholdPKR ??
    BRAND_INFO.freeDeliveryThresholdPKR;
  const standardFee =
    storeSettings?.standardDeliveryFeePKR ??
    BRAND_INFO.standardDeliveryFeePKR;
  const totals = calculateCartTotals(items, promoCode, promoRule, {
    freeDeliveryThresholdPKR: freeThreshold,
    standardDeliveryFeePKR: standardFee,
  });

  const handleClose = () => {
    if (step === "confirmed") {
      setStep("cart");
      setConfirmedOrder(null);
    }
    setSubmitError(null);
    onClose();
  };

  const handleEnterCheckout = () => {
    setErrors({});
    setSubmitError(null);
    setCustomer((prev) => ({
      ...prev,
      fullName:
        prev.fullName ||
        savedProfile?.displayName ||
        userDisplayName ||
        "",
      phone: prev.phone || savedProfile?.phone || "",
      city: prev.city || savedProfile?.city || "",
      address: prev.address || savedProfile?.address || "",
    }));
    setStep("checkout");
  };

  const handlePromoSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) {
      setPromoFeedback("Enter a promo code.");
      return;
    }
    setCheckingPromo(true);
    try {
      const res = await onValidateAndApplyPromo(promoInput);
      if (!res.valid || !res.rule) {
        setPromoFeedback(
          res.error ?? "Invalid or inactive code. Try PHARMD10 or FAIQORA500."
        );
        return;
      }
      setPromoFeedback(`Applied: ${res.rule.label}`);
    } catch {
      setPromoFeedback("Could not verify promo code right now.");
    } finally {
      setCheckingPromo(false);
    }
  };

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const validation = validateCheckoutForm(customer);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    setIsSubmitting(true);
    try {
      const createdOrder = await onPlaceOrder(customer);
      setConfirmedOrder(createdOrder);
      setCustomer(INITIAL_CUSTOMER);
      setPromoInput("");
      setPromoFeedback(null);
      setStep("confirmed");
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? "Could not save your order. Please check your details and try again."
          : "Order submission failed."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1E191B]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag and Checkout"
    >
      {/* Backdrop click closes */}
      <button
        type="button"
        aria-label="Close bag overlay"
        onClick={handleClose}
        className="flex-1 cursor-default"
      />

      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#5A1628]/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            {step === "checkout" && (
              <button
                type="button"
                onClick={() => setStep("cart")}
                aria-label="Back to shopping bag"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5A1628] hover:bg-[#F8ECEF]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h2 className="font-display text-2xl font-semibold text-[#1E191B]">
              {step === "cart" && `Your Bag (${totals.itemCount})`}
              {step === "checkout" && "Delivery & Checkout"}
              {step === "confirmed" && "Order Confirmed"}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close shopping bag"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#1E191B]/65 hover:bg-[#F8ECEF] hover:text-[#5A1628]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {step === "cart" && (
            <>
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F8ECEF] text-[#5A1628]">
                    <ShoppingBag className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <p className="font-display mt-4 text-2xl font-semibold text-[#1E191B]">
                    Your bag is empty
                  </p>
                  <p className="mt-1.5 max-w-xs text-sm text-[#1E191B]/60">
                    Explore our tailored designer labcoats and scrubs with custom
                    pocket embroidery.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-6 rounded-lg bg-[#5A1628] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#7A1C32]"
                  >
                    Browse Collection
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Free delivery threshold hint */}
                  <div className="rounded-lg border border-[#5A1628]/12 bg-[#F8ECEF]/65 px-3.5 py-2.5 text-xs text-[#5A1628]">
                    {totals.amountToFreeDeliveryPKR === 0 ? (
                      <span className="font-semibold">
                        You have unlocked complimentary nationwide delivery.
                      </span>
                    ) : (
                      <span>
                        Add{" "}
                        <strong className="font-mono-num">
                          {formatPKR(totals.amountToFreeDeliveryPKR)}
                        </strong>{" "}
                        more for complimentary delivery (Free over{" "}
                        {formatPKR(freeThreshold)}).
                      </span>
                    )}
                  </div>

                  {/* Line Items */}
                  <ul className="divide-y divide-[#5A1628]/10">
                    {items.map((item) => (
                      <li key={item.cartItemId} className="flex gap-3.5 py-4">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#5A1628]/10 bg-[#FAF6F7]">
                          <ProductVisual
                            src={item.image}
                            alt={item.name}
                            selectedColor={item.color}
                          />
                        </div>

                        <div className="flex flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-semibold text-[#1E191B]">
                                {item.name}
                              </h3>
                              <p className="mt-0.5 text-xs text-[#1E191B]/65">
                                {item.color} · Size {item.size}
                              </p>
                              {item.embroidery && (
                                <p className="mt-0.5 text-xs font-medium text-[#7A1C32]">
                                  Embroidery: &ldquo;{item.embroidery}&rdquo;
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.cartItemId)}
                              aria-label={`Remove ${item.name}`}
                              className="rounded p-1 text-[#1E191B]/45 hover:bg-[#F8ECEF] hover:text-[#5A1628]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-2.5 flex items-center justify-between">
                            <div className="inline-flex items-center rounded-lg border border-[#5A1628]/15">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(item.cartItemId, -1)
                                }
                                aria-label={`Decrease quantity of ${item.name}`}
                                className="inline-flex h-7 w-7 items-center justify-center text-[#5A1628] hover:bg-[#F8ECEF]"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-7 text-center text-xs font-semibold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(item.cartItemId, 1)
                                }
                                aria-label={`Increase quantity of ${item.name}`}
                                className="inline-flex h-7 w-7 items-center justify-center text-[#5A1628] hover:bg-[#F8ECEF]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <span className="font-mono-num text-sm font-semibold text-[#5A1628]">
                              {formatPKR(item.pricePKR * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Promo Code Box */}
                  <form
                    onSubmit={(e) => void handlePromoSubmit(e)}
                    className="rounded-xl border border-[#5A1628]/12 bg-[#FAF6F7] p-3.5"
                  >
                    <label
                      htmlFor="promo-code-input"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#5A1628]"
                    >
                      <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                      Promo Code (e.g. PHARMD10)
                    </label>
                    <div className="mt-2 flex gap-2">
                      <input
                        id="promo-code-input"
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="Enter code"
                        className="flex-1 rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs uppercase text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={checkingPromo}
                        className="rounded-lg border border-[#5A1628] bg-white px-3.5 py-2 text-xs font-semibold text-[#5A1628] hover:bg-[#F8ECEF] disabled:opacity-60"
                      >
                        {checkingPromo ? "..." : "Apply"}
                      </button>
                      {promoCode && (
                        <button
                          type="button"
                          onClick={() => {
                            onClearPromoCode();
                            setPromoInput("");
                            setPromoFeedback(null);
                          }}
                          className="rounded-lg px-2 text-xs text-[#1E191B]/60 hover:text-[#5A1628]"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    {promoFeedback && (
                      <p className="mt-1.5 text-xs font-medium text-[#7A1C32]">
                        {promoFeedback}
                      </p>
                    )}
                  </form>
                </div>
              )}
            </>
          )}

          {step === "checkout" && (
            <form
              id="checkout-form"
              onSubmit={(e) => void handleCheckoutSubmit(e)}
              noValidate
              className="space-y-4"
            >
              {/* Signed-in / Guest Checkout Banner */}
              {userEmail ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                  <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Ordering as <strong>{userEmail}</strong> — saved directly to
                    your <strong>My Orders</strong> history.
                  </span>
                </div>
              ) : (
                onOpenAuth && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#5A1628]/15 bg-[#F8ECEF]/60 px-3.5 py-2.5 text-xs text-[#5A1628]">
                    <span>
                      Sign in to save this order to your account &amp; auto-fill
                      your address.
                    </span>
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="shrink-0 rounded-lg bg-[#5A1628] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#7A1C32]"
                    >
                      Sign In
                    </button>
                  </div>
                )
              )}

              <div>
                <label
                  htmlFor="checkout-name"
                  className="mb-1 block text-xs font-semibold text-[#1E191B]"
                >
                  Full Name *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  maxLength={80}
                  value={customer.fullName}
                  onChange={(e) =>
                    setCustomer({ ...customer, fullName: e.target.value })
                  }
                  placeholder="Dr. Ayesha Khan"
                  className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2.5 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.fullName}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Phone Number (WhatsApp) *
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    maxLength={20}
                    value={customer.phone}
                    onChange={(e) =>
                      setCustomer({ ...customer, phone: e.target.value })
                    }
                    placeholder="03001234567"
                    className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2.5 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{errors.phone}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-city"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    City *
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    maxLength={60}
                    value={customer.city}
                    onChange={(e) =>
                      setCustomer({ ...customer, city: e.target.value })
                    }
                    placeholder="Lahore"
                    className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2.5 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                  {errors.city && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{errors.city}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="checkout-address"
                  className="mb-1 block text-xs font-semibold text-[#1E191B]"
                >
                  Complete Delivery Address *
                </label>
                <textarea
                  id="checkout-address"
                  rows={2}
                  maxLength={300}
                  value={customer.address}
                  onChange={(e) =>
                    setCustomer({ ...customer, address: e.target.value })
                  }
                  placeholder="House / Hostel / Street / Sector / University Campus"
                  className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.address}</p>
                )}
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#1E191B]">
                  Payment Method *
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    ["Cash on Delivery", "Bank Transfer"] as PaymentMethod[]
                  ).map((method) => {
                    const active = customer.paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() =>
                          setCustomer({ ...customer, paymentMethod: method })
                        }
                        aria-pressed={active}
                        className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                          active
                            ? "border-[#5A1628] bg-[#F8ECEF] text-[#5A1628]"
                            : "border-[#5A1628]/15 bg-white text-[#1E191B]/75 hover:bg-[#F8ECEF]/40"
                        }`}
                      >
                        {method}
                      </button>
                    );
                  })}
                </div>
                {customer.paymentMethod === "Bank Transfer" && (
                  <p className="mt-2 rounded-lg bg-[#F8ECEF] px-3 py-2 text-xs text-[#5A1628]">
                    {storeSettings?.bankTransferDetails ||
                      "Our team will share Meezan Bank / JazzCash IBAN details when you send your order summary on WhatsApp."}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-notes"
                  className="mb-1 block text-xs font-semibold text-[#1E191B]"
                >
                  Order Notes{" "}
                  <span className="font-normal text-[#1E191B]/50">
                    (Optional)
                  </span>
                </label>
                <input
                  id="checkout-notes"
                  type="text"
                  maxLength={300}
                  value={customer.notes}
                  onChange={(e) =>
                    setCustomer({ ...customer, notes: e.target.value })
                  }
                  placeholder="Thread color preference, delivery timing..."
                  className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2.5 text-sm text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                />
              </div>

              {submitError && (
                <div className="rounded-lg border border-[#B91C1C]/25 bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                  {submitError}
                </div>
              )}
            </form>
          )}

          {step === "confirmed" && confirmedOrder && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#5A1628]/15 bg-[#F8ECEF]/65 p-5 text-center">
                <CheckCircle2
                  className="mx-auto h-11 w-11 text-[#5A1628]"
                  aria-hidden="true"
                />
                <p className="mt-2.5 text-xs font-semibold tracking-[0.18em] text-[#7A1C32]">
                  THANK YOU FOR YOUR ORDER
                </p>
                <h3 className="font-display mt-1 text-3xl font-bold text-[#5A1628]">
                  Order #{confirmedOrder.id}
                </h3>
                <p className="mt-1 text-xs text-[#1E191B]/70">
                  Status:{" "}
                  <strong className="text-[#5A1628]">
                    {confirmedOrder.status}
                  </strong>{" "}
                  · {confirmedOrder.customer.paymentMethod}
                </p>
              </div>

              {/* Prominent WhatsApp Confirmation Action */}
              <a
                href={buildOrderCheckoutWhatsAppUrl(
                  confirmedOrder,
                  storeSettings?.whatsappNumber
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5A1628] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#7A1C32]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Send Order Details on WhatsApp</span>
              </a>

              <div className="rounded-xl border border-[#5A1628]/12 bg-white p-4 text-xs">
                <p className="font-semibold text-[#1E191B]">
                  Recipient: {confirmedOrder.customer.fullName}
                </p>
                <p className="mt-0.5 text-[#1E191B]/70">
                  {confirmedOrder.customer.phone} ·{" "}
                  {confirmedOrder.customer.city}
                </p>
                <p className="mt-0.5 text-[#1E191B]/70">
                  {confirmedOrder.customer.address}
                </p>

                <ul className="mt-3 divide-y divide-[#5A1628]/10 border-t border-[#5A1628]/10 pt-2">
                  {confirmedOrder.items.map((item) => (
                    <li
                      key={item.cartItemId}
                      className="flex items-start justify-between gap-2 py-2"
                    >
                      <div>
                        <p className="font-medium text-[#1E191B]">
                          {item.name} × {item.quantity}
                        </p>
                        <p className="text-[#1E191B]/60">
                          {item.color} / {item.size}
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

                <div className="mt-2 flex items-center justify-between border-t border-[#5A1628]/10 pt-2.5 text-sm font-bold text-[#5A1628]">
                  <span>Total Payable</span>
                  <span className="font-mono-num">
                    {formatPKR(confirmedOrder.totalPKR)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const id = confirmedOrder.id;
                    handleClose();
                    onTrackOrder(id);
                  }}
                  className="rounded-lg border border-[#5A1628]/25 bg-[#F8ECEF] py-2.5 text-xs font-semibold text-[#5A1628] hover:bg-[#F3DCE2]"
                >
                  Track Order
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-lg border border-[#5A1628]/15 bg-white py-2.5 text-xs font-semibold text-[#1E191B] hover:bg-[#FAF6F7]"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer for Cart & Checkout */}
        {step !== "confirmed" && items.length > 0 && (
          <div className="border-t border-[#5A1628]/10 bg-[#FAF6F7] px-5 py-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#1E191B]/75">
                <span>Subtotal</span>
                <span className="font-mono-num font-medium">
                  {formatPKR(totals.subtotalPKR)}
                </span>
              </div>
              {totals.discountPKR > 0 && (
                <div className="flex justify-between text-[#7A1C32]">
                  <span>Discount ({totals.appliedPromoCode})</span>
                  <span className="font-mono-num font-medium">
                    -{formatPKR(totals.discountPKR)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#1E191B]/75">
                <span>Delivery</span>
                <span className="font-mono-num font-medium">
                  {totals.deliveryFeePKR === 0
                    ? "Free"
                    : formatPKR(totals.deliveryFeePKR)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#5A1628]/10 pt-2 text-sm font-bold text-[#1E191B]">
                <span>Total Payable</span>
                <span className="font-mono-num text-[#5A1628]">
                  {formatPKR(totals.totalPKR)}
                </span>
              </div>
            </div>

            {step === "cart" ? (
              <button
                key="cart-proceed-btn"
                type="button"
                onClick={handleEnterCheckout}
                className="mt-4 w-full rounded-xl bg-[#5A1628] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#7A1C32]"
              >
                Proceed to Checkout
              </button>
            ) : (
              <button
                key="checkout-submit-btn"
                type="submit"
                form="checkout-form"
                disabled={isSubmitting}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5A1628] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#7A1C32] disabled:opacity-65"
              >
                {isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {isSubmitting
                    ? "Placing Order..."
                    : `Place Order (${formatPKR(totals.totalPKR)})`}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
