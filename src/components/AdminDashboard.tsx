import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Database,
  Edit3,
  FileText,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  Search,
  Shield,
  ShoppingBag,
  Tag,
  Trash2,
  UserPlus,
} from "lucide-react";
import firebaseConfig from "../../firebase-applet-config.json";
import { BOOTSTRAPPED_ADMIN_EMAIL } from "../context/FirebaseContext";
import {
  GARMENT_COLORS,
  GARMENT_SIZES,
  ORDER_STATUS_LIST,
  type AdminMember,
  type Order,
  type OrderStatus,
  type Product,
  type ProductCategory,
  type PromoCodeRule,
} from "../types";
import { computeOrderMetrics, filterOrders } from "../utils/storeLogic";
import { buildAdminStatusWhatsAppUrl, formatPKR } from "../utils/whatsapp";
import { InvoiceModal } from "./InvoiceModal";
import { ProductVisual } from "./ProductVisual";

interface AdminDashboardProps {
  adminEmail: string;
  adminUid: string;
  orders: Order[];
  products: Product[];
  promoCodes: PromoCodeRule[];
  adminMembers: AdminMember[];
  onUpdateOrder: (
    orderId: string,
    updates: { status: OrderStatus; adminNote?: string }
  ) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onToggleProductStock: (productId: string, nextInStock: boolean) => Promise<void>;
  onUpdateProductPrice: (productId: string, newPricePKR: number) => Promise<void>;
  onSaveProduct: (product: Product, isNew: boolean) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onSavePromoCode: (promo: PromoCodeRule, isNew: boolean) => Promise<void>;
  onDeletePromoCode: (code: string) => Promise<void>;
  onAddAdminMember: (member: {
    uid: string;
    email: string;
    label: string;
  }) => Promise<void>;
  onRemoveAdminMember: (uid: string) => Promise<void>;
  onSeedStarterCatalog: () => Promise<{
    productsAdded: number;
    promosAdded: number;
  }>;
  onSeedSampleOrders: () => Promise<{ ordersAdded: number }>;
  onSignOut: () => Promise<void>;
  onBackToStorefront: () => void;
}

type AdminTab = "orders" | "products" | "promos" | "team";

const IMAGE_PRESETS: { label: string; value: string }[] = [
  {
    label: "Atelier Sketch Illustration",
    value: "svg:ward-short-coat",
  },
  {
    label: "Aurelia White Labcoat Photo",
    value: "/src/assets/images/product_aurelia_labcoat_1796294701868.jpg",
  },
  {
    label: "Seraphina Burgundy Labcoat Photo",
    value: "/src/assets/images/product_burgundy_labcoat_1796305218419.jpg",
  },
  {
    label: "Celeste Long Ward Coat Photo",
    value: "/src/assets/images/product_long_ward_coat_1796305236360.jpg",
  },
  {
    label: "Pharm-D Belted Coat Photo",
    value: "/src/assets/images/product_pharmd_coat_1796294701283.jpg",
  },
  {
    label: "Pharm-D Pearl Piped Coat Photo",
    value: "/src/assets/images/product_ivory_pharmd_coat_1796305218519.jpg",
  },
  {
    label: "Burgundy Scrub Set Photo",
    value: "/src/assets/images/product_burgundy_scrub_1796294701620.jpg",
  },
  {
    label: "Blush Scrub Set Photo",
    value: "/src/assets/images/product_blush_scrub_1796294701523.jpg",
  },
  {
    label: "Midnight Navy Scrub Set Photo",
    value: "/src/assets/images/product_navy_scrub_set_1796305219145.jpg",
  },
  {
    label: "Alabaster White Scrub Set Photo",
    value: "/src/assets/images/product_white_scrub_set_1796305236467.jpg",
  },
  {
    label: "Navy Consultation Coat Photo",
    value: "/src/assets/images/product_navy_blazer_coat_1796294702255.jpg",
  },
];

export function AdminDashboard({
  adminEmail,
  adminUid,
  orders,
  products,
  promoCodes,
  adminMembers,
  onUpdateOrder,
  onDeleteOrder,
  onToggleProductStock,
  onUpdateProductPrice,
  onSaveProduct,
  onDeleteProduct,
  onSavePromoCode,
  onDeletePromoCode,
  onAddAdminMember,
  onRemoveAdminMember,
  onSeedStarterCatalog,
  onSeedSampleOrders,
  onSignOut,
  onBackToStorefront,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("orders");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | OrderStatus>("All");
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Order note & delete confirm state
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(
    null
  );
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<
    string | null
  >(null);

  // Seeding feedback
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  // Price editing state per product
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  // Add / Edit Product form state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] =
    useState<ProductCategory>("Designer Labcoats");
  const [newPrice, setNewPrice] = useState("");
  const [newBadge, setNewBadge] = useState("");
  const [newFabricNote, setNewFabricNote] = useState(
    "210 GSM Breathable Clinical Blend"
  );
  const [newDescription, setNewDescription] = useState("");
  const [newImage, setNewImage] = useState("svg:ward-short-coat");
  const [productFormError, setProductFormError] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);

  // Promo Code form state
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [promoType, setPromoType] = useState<"percent" | "fixed">("percent");
  const [promoValue, setPromoValue] = useState("10");
  const [promoLabel, setPromoLabel] = useState("");
  const [promoError, setPromoError] = useState<string | null>(null);

  // Team Admin form state
  const [memberUid, setMemberUid] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberLabel, setMemberLabel] = useState("");
  const [memberError, setMemberError] = useState<string | null>(null);

  const metrics = computeOrderMetrics(orders);
  const filteredOrders = filterOrders(orders, {
    searchQuery,
    status: statusFilter,
  });

  const handleSeedCatalogClick = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      const res = await onSeedStarterCatalog();
      setSeedMessage(
        `Catalog synced to Firestore: ${res.productsAdded} garments and ${res.promosAdded} promo codes added.`
      );
    } catch {
      setSeedMessage("Could not publish catalog. Check Firestore permissions.");
    } finally {
      setSeeding(false);
    }
  };

  const handleSeedOrdersClick = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      const res = await onSeedSampleOrders();
      setSeedMessage(
        res.ordersAdded > 0
          ? `Added ${res.ordersAdded} sample demo orders to Firestore.`
          : "Orders collection already has existing orders."
      );
    } catch {
      setSeedMessage("Could not add sample orders.");
    } finally {
      setSeeding(false);
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setNewName("");
    setNewCategory("Designer Labcoats");
    setNewPrice("");
    setNewBadge("");
    setNewFabricNote("210 GSM Breathable Clinical Blend");
    setNewDescription("");
    setNewImage("svg:ward-short-coat");
    setProductFormError(null);
  };

  const startEditProduct = (product: Product) => {
    setEditingProductId(product.id);
    setNewName(product.name);
    setNewCategory(product.category);
    setNewPrice(String(product.pricePKR));
    setNewBadge(product.badge ?? "");
    setNewFabricNote(product.fabricNote);
    setNewDescription(product.description);
    setNewImage(product.image);
    setProductFormError(null);
  };

  const handleCreateOrUpdateProduct = async (e: FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number.parseInt(newPrice, 10);
    if (!newName.trim() || Number.isNaN(parsedPrice) || parsedPrice < 100) {
      setProductFormError(
        "Please enter a product name and a valid price (min Rs. 100)."
      );
      return;
    }

    const existing = editingProductId
      ? products.find((p) => p.id === editingProductId)
      : null;

    const payload: Product = {
      id: editingProductId ?? `fm-custom-${Date.now()}`,
      name: newName.trim(),
      category: newCategory,
      pricePKR: parsedPrice,
      description:
        newDescription.trim() ||
        "Tailored FAIQORA MED clinical garment with breathable fabric and custom embroidery option.",
      fabricNote: newFabricNote.trim() || "210 GSM Breathable Clinical Blend",
      colors: existing ? existing.colors : [...GARMENT_COLORS],
      sizes: existing ? existing.sizes : [...GARMENT_SIZES],
      image: newImage,
      popularity: existing ? existing.popularity : 90,
      inStock: existing ? existing.inStock : true,
      ...(newBadge.trim() ? { badge: newBadge.trim() } : {}),
    };

    setSavingProduct(true);
    try {
      await onSaveProduct(payload, !editingProductId);
      resetProductForm();
    } catch {
      setProductFormError("Failed to save product to Firestore.");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSavePrice = async (product: Product) => {
    const draft = priceDrafts[product.id];
    const parsed = Number.parseInt(draft ?? "", 10);
    if (!Number.isNaN(parsed) && parsed >= 100) {
      await onUpdateProductPrice(product.id, parsed);
    }
  };

  const handleCreatePromo = async (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = promoCodeInput.trim().toUpperCase().replace(/\s+/g, "");
    const parsedVal = Number.parseInt(promoValue, 10);
    if (!/^[A-Z0-9_-]{3,24}$/.test(cleanCode)) {
      setPromoError("Code must be 3–24 uppercase letters/numbers (e.g. EID15).");
      return;
    }
    if (Number.isNaN(parsedVal) || parsedVal <= 0) {
      setPromoError("Enter a valid discount amount or percentage.");
      return;
    }
    setPromoError(null);
    await onSavePromoCode(
      {
        code: cleanCode,
        type: promoType,
        value: parsedVal,
        label:
          promoLabel.trim() ||
          (promoType === "percent"
            ? `${parsedVal}% Off Atelier Offer`
            : `Rs. ${parsedVal} Off Atelier Credit`),
        active: true,
      },
      true
    );
    setPromoCodeInput("");
    setPromoLabel("");
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[a-zA-Z0-9_-]{4,128}$/.test(memberUid.trim())) {
      setMemberError("Enter a valid Firebase Auth UID.");
      return;
    }
    if (!memberEmail.includes("@")) {
      setMemberError("Enter a valid Google account email.");
      return;
    }
    setMemberError(null);
    await onAddAdminMember({
      uid: memberUid.trim(),
      email: memberEmail.trim(),
      label: memberLabel.trim() || "Store Manager",
    });
    setMemberUid("");
    setMemberEmail("");
    setMemberLabel("");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Admin Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#5A1628]/12 pb-6 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold tracking-[0.2em] text-[#7A1C32]">
              ATELIER OPERATIONS
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Firestore Live
            </span>
          </div>
          <h1 className="font-display mt-0.5 text-3xl font-bold text-[#1E191B]">
            Admin Order &amp; Store Management
          </h1>
          <p className="mt-1 text-xs text-[#1E191B]/65">
            Signed in as{" "}
            <strong className="text-[#5A1628]">{adminEmail}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex flex-wrap items-center rounded-xl bg-[#F8ECEF] p-1"
            role="tablist"
            aria-label="Admin sections"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "orders"}
              onClick={() => setActiveTab("orders")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === "orders"
                  ? "bg-[#5A1628] text-white"
                  : "text-[#5A1628] hover:bg-white/60"
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Orders ({orders.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "products"}
              onClick={() => setActiveTab("products")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === "products"
                  ? "bg-[#5A1628] text-white"
                  : "text-[#5A1628] hover:bg-white/60"
              }`}
            >
              <Package className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Products ({products.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "promos"}
              onClick={() => setActiveTab("promos")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === "promos"
                  ? "bg-[#5A1628] text-white"
                  : "text-[#5A1628] hover:bg-white/60"
              }`}
            >
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Promos ({promoCodes.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "team"}
              onClick={() => setActiveTab("team")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === "team"
                  ? "bg-[#5A1628] text-white"
                  : "text-[#5A1628] hover:bg-white/60"
              }`}
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Team &amp; DB</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onBackToStorefront}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs font-semibold text-[#5A1628] hover:bg-[#F8ECEF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Storefront</span>
          </button>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs font-semibold text-[#1E191B]/75 hover:bg-[#FEF2F2] hover:text-[#991B1B]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* First-time Firestore Catalog Bootstrap Banner */}
      {products.length === 0 && (
        <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-[#5A1628]/20 bg-[#F8ECEF]/80 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <Database
              className="mt-0.5 h-4 w-4 shrink-0 text-[#5A1628]"
              aria-hidden="true"
            />
            <div className="text-xs">
              <p className="font-semibold text-[#5A1628]">
                Your Firestore Product Catalog is Empty
              </p>
              <p className="mt-0.5 text-[#1E191B]/75">
                Add your real garments under the <strong>Products</strong> tab,
                or publish all 12 curated FAIQORA MED™ designs + promo codes to
                Cloud Firestore with one click.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedCatalogClick()}
            className="shrink-0 rounded-lg bg-[#5A1628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7A1C32] disabled:opacity-60"
          >
            {seeding ? "Publishing..." : "Publish All 12 Garments"}
          </button>
        </div>
      )}

      {seedMessage && (
        <div className="mt-3 rounded-lg border border-[#5A1628]/20 bg-white px-4 py-2.5 text-xs font-medium text-[#5A1628]">
          {seedMessage}
        </div>
      )}

      {/* Metrics Summary Strip */}
      <section
        aria-label="Order metrics summary"
        className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        <div className="rounded-xl border border-[#5A1628]/12 bg-white p-4">
          <p className="text-xs font-medium text-[#1E191B]/60">Total Orders</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#1E191B]">
            {metrics.totalOrders}
          </p>
        </div>
        <div className="rounded-xl border border-[#5A1628]/12 bg-[#F8ECEF]/55 p-4">
          <p className="text-xs font-medium text-[#5A1628]/80">Pending</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#5A1628]">
            {metrics.pendingCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#5A1628]/12 bg-white p-4">
          <p className="text-xs font-medium text-[#1E191B]/60">
            Confirmed / Tailoring
          </p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#1E191B]">
            {metrics.processingCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#5A1628]/12 bg-white p-4">
          <p className="text-xs font-medium text-[#1E191B]/60">Dispatched</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#1E191B]">
            {metrics.dispatchedCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#5A1628]/12 bg-white p-4">
          <p className="text-xs font-medium text-[#1E191B]/60">Delivered</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#1E191B]">
            {metrics.deliveredCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#5A1628]/20 bg-[#5A1628] p-4 text-white">
          <p className="text-xs font-medium text-[#F3DCE2]">Total Revenue</p>
          <p className="font-mono-num mt-1 text-xl font-bold">
            {formatPKR(metrics.totalRevenuePKR)}
          </p>
        </div>
      </section>

      {activeTab === "orders" && (
        <section className="mt-8">
          {/* Search & Status Filters */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A1628]/55"
                aria-hidden="true"
              />
              <label htmlFor="admin-order-search" className="sr-only">
                Search orders by Order ID, customer name, or phone
              </label>
              <input
                id="admin-order-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Order ID, customer, city, or phone..."
                className="w-full rounded-lg border border-[#5A1628]/20 bg-white py-2 pl-9 pr-3 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(["All", ...ORDER_STATUS_LIST] as const).map((status) => {
                const active = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? "border-[#5A1628] bg-[#5A1628] text-white"
                        : "border-[#5A1628]/15 bg-white text-[#1E191B]/75 hover:bg-[#F8ECEF]"
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[#5A1628]/12 bg-[#FAF6F7] p-10 text-center">
              <p className="font-display text-2xl font-semibold text-[#5A1628]">
                {orders.length === 0
                  ? "No live orders in Firestore yet"
                  : "No orders match this filter"}
              </p>
              <p className="mt-1 text-xs text-[#1E191B]/65">
                {orders.length === 0
                  ? "Customer checkouts from the storefront will appear here in real time."
                  : "Clear the search bar or switch to All statuses."}
              </p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto rounded-xl border border-[#5A1628]/12 bg-white">
              <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#5A1628]/12 bg-[#FAF6F7] text-[#5A1628]">
                    <th className="px-4 py-3 font-semibold">Order ID</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">
                      Customer &amp; Delivery
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      Items (Size / Color / Embroidery)
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Total
                    </th>
                    <th className="px-4 py-3 font-semibold">Payment</th>
                    <th className="px-4 py-3 font-semibold">
                      Status &amp; Atelier Note
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5A1628]/10">
                  {filteredOrders.map((order) => {
                    const dateLabel = new Date(
                      order.createdAt
                    ).toLocaleDateString("en-PK", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    });
                    const draftNote =
                      noteDrafts[order.id] ?? order.adminNote ?? "";

                    return (
                      <tr
                        key={order.id}
                        className="align-top transition-colors hover:bg-[#F8ECEF]/30"
                      >
                        <td className="font-mono-num px-4 py-3.5 font-bold text-[#5A1628] whitespace-nowrap">
                          {order.id}
                        </td>
                        <td className="px-4 py-3.5 text-[#1E191B]/70 whitespace-nowrap">
                          {dateLabel}
                        </td>
                        <td className="px-4 py-3.5 max-w-[220px]">
                          <p className="font-semibold text-[#1E191B]">
                            {order.customer.fullName}
                          </p>
                          <p className="font-mono-num text-[11px] text-[#1E191B]/70">
                            {order.customer.phone}
                          </p>
                          <p className="text-[11px] font-medium text-[#5A1628]">
                            {order.customer.city}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#1E191B]/55 line-clamp-2">
                            {order.customer.address}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <ul className="space-y-1.5">
                            {order.items.map((item) => (
                              <li key={item.cartItemId}>
                                <span className="font-medium text-[#1E191B]">
                                  {item.quantity}× {item.name}
                                </span>{" "}
                                <span className="text-[#1E191B]/65">
                                  ({item.size}, {item.color})
                                </span>
                                {item.embroidery && (
                                  <p className="text-[11px] font-medium text-[#7A1C32]">
                                    Embroidery: &ldquo;{item.embroidery}&rdquo;
                                  </p>
                                )}
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="font-mono-num px-4 py-3.5 text-right font-semibold text-[#5A1628] whitespace-nowrap">
                          {formatPKR(order.totalPKR)}
                        </td>
                        <td className="px-4 py-3.5 text-[#1E191B]/75 whitespace-nowrap">
                          {order.customer.paymentMethod}
                        </td>
                        <td className="px-4 py-3.5">
                          <label
                            htmlFor={`status-${order.id}`}
                            className="sr-only"
                          >
                            Update status for order {order.id}
                          </label>
                          <select
                            id={`status-${order.id}`}
                            value={order.status}
                            onChange={(e) =>
                              void onUpdateOrder(order.id, {
                                status: e.target.value as OrderStatus,
                                adminNote: draftNote,
                              })
                            }
                            className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                          >
                            {ORDER_STATUS_LIST.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          <div className="mt-1.5 flex items-center gap-1">
                            <input
                              type="text"
                              maxLength={300}
                              value={draftNote}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: e.target.value,
                                }))
                              }
                              placeholder="Courier / tailor note..."
                              className="w-32 rounded border border-[#5A1628]/15 px-2 py-1 text-[11px] text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                            />
                            {draftNote !== (order.adminNote ?? "") && (
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateOrder(order.id, {
                                    status: order.status,
                                    adminNote: draftNote,
                                  })
                                }
                                className="rounded bg-[#5A1628] px-2 py-1 text-[10px] font-semibold text-white hover:bg-[#7A1C32]"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInvoiceOrder(order)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#5A1628]/20 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5A1628] whitespace-nowrap hover:bg-[#F8ECEF]"
                            >
                              <FileText
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              <span>View Invoice</span>
                            </button>
                            <a
                              href={buildAdminStatusWhatsAppUrl(order)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md bg-[#5A1628] px-2.5 py-1 text-[11px] font-semibold text-white whitespace-nowrap hover:bg-[#7A1C32]"
                            >
                              <MessageCircle
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              <span>Notify Customer on WhatsApp</span>
                            </a>
                            {confirmDeleteOrderId === order.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void onDeleteOrder(order.id);
                                    setConfirmDeleteOrderId(null);
                                  }}
                                  className="rounded bg-[#991B1B] px-2 py-1 text-[10px] font-semibold text-white"
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteOrderId(null)}
                                  className="rounded border border-[#5A1628]/20 px-2 py-1 text-[10px] text-[#1E191B]"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteOrderId(order.id)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1E191B]/50 hover:text-[#991B1B]"
                              >
                                <Trash2
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === "products" && (
        <section className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Add / Edit Product Form */}
          <div className="lg:col-span-4">
            <form
              onSubmit={(e) => void handleCreateOrUpdateProduct(e)}
              className="rounded-xl border border-[#5A1628]/15 bg-[#FAF6F7] p-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#1E191B]">
                  {editingProductId ? "Edit Garment" : "Add New Product"}
                </h2>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs font-semibold text-[#7A1C32] hover:underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#1E191B]/65">
                {editingProductId
                  ? "Updates sync immediately to the live storefront."
                  : "New garments publish immediately to Cloud Firestore."}
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="new-product-name"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Product Name *
                  </label>
                  <input
                    id="new-product-name"
                    type="text"
                    maxLength={100}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Celeste Pleated Labcoat"
                    className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="new-product-category"
                      className="mb-1 block text-xs font-semibold text-[#1E191B]"
                    >
                      Category
                    </label>
                    <select
                      id="new-product-category"
                      value={newCategory}
                      onChange={(e) =>
                        setNewCategory(e.target.value as ProductCategory)
                      }
                      className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-2.5 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                    >
                      <option value="Designer Labcoats">
                        Designer Labcoats
                      </option>
                      <option value="Scrub Sets">Scrub Sets</option>
                      <option value="Pharm-D Edition">Pharm-D Edition</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="new-product-price"
                      className="mb-1 block text-xs font-semibold text-[#1E191B]"
                    >
                      Price (PKR) *
                    </label>
                    <input
                      id="new-product-price"
                      type="number"
                      min={100}
                      max={500000}
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="5500"
                      className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="new-product-badge"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Badge (Optional)
                  </label>
                  <input
                    id="new-product-badge"
                    type="text"
                    maxLength={40}
                    value={newBadge}
                    onChange={(e) => setNewBadge(e.target.value)}
                    placeholder="e.g. New Arrival"
                    className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>

                <div className="space-y-2 rounded-lg border border-[#5A1628]/12 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="new-product-image"
                      className="text-xs font-semibold text-[#1E191B]"
                    >
                      Garment Photo / Preset
                    </label>
                    <div className="h-9 w-11 overflow-hidden rounded border border-[#5A1628]/15 bg-[#FAF6F7]">
                      <ProductVisual
                        src={newImage}
                        alt={newName || "Garment preview"}
                      />
                    </div>
                  </div>
                  <select
                    id="new-product-image"
                    value={
                      IMAGE_PRESETS.some((p) => p.value === newImage)
                        ? newImage
                        : "__custom__"
                    }
                    onChange={(e) => {
                      if (e.target.value !== "__custom__") {
                        setNewImage(e.target.value);
                      }
                    }}
                    className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-2 py-1.5 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  >
                    {IMAGE_PRESETS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                    <option value="__custom__">
                      Custom Image URL (Paste below)
                    </option>
                  </select>
                  <input
                    type="url"
                    maxLength={500}
                    aria-label="Custom product image URL"
                    value={newImage}
                    onChange={(e) => setNewImage(e.target.value)}
                    placeholder="https://... or keep studio preset"
                    className="w-full rounded-lg border border-[#5A1628]/20 bg-[#FAF6F7]/50 px-2.5 py-1.5 text-[11px] text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-product-fabric"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Fabric Specification
                  </label>
                  <input
                    id="new-product-fabric"
                    type="text"
                    maxLength={140}
                    value={newFabricNote}
                    onChange={(e) => setNewFabricNote(e.target.value)}
                    className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-product-desc"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Description
                  </label>
                  <textarea
                    id="new-product-desc"
                    rows={2}
                    maxLength={600}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Tailoring silhouette, lapel cut, pocket details..."
                    className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>

                {productFormError && (
                  <p className="text-xs font-medium text-[#B91C1C]">
                    {productFormError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingProduct}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#5A1628] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#7A1C32] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {savingProduct
                      ? "Saving..."
                      : editingProductId
                      ? "Update Garment"
                      : "Add Product to Catalog"}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Product Inventory List */}
          <div className="lg:col-span-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#5A1628]/12 bg-[#FAF6F7] px-4 py-2.5">
              <p className="text-xs text-[#1E191B]/75">
                Need to add the new curated designs without touching existing items?
              </p>
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedCatalogClick()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5A1628] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7A1C32] disabled:opacity-60"
              >
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {seeding
                    ? "Syncing..."
                    : "Publish Missing Curated Garments (12 Total)"}
                </span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#5A1628]/12 bg-white">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#5A1628]/12 bg-[#FAF6F7] text-[#5A1628]">
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Price (PKR)</th>
                    <th className="px-4 py-3 font-semibold">Stock Status</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Manage
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5A1628]/10">
                  {products.map((product) => {
                    const draftVal =
                      priceDrafts[product.id] ?? String(product.pricePKR);
                    const isDirty =
                      draftVal !== String(product.pricePKR) &&
                      Number.parseInt(draftVal, 10) >= 100;

                    return (
                      <tr key={product.id} className="hover:bg-[#F8ECEF]/25">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-14 shrink-0 overflow-hidden rounded-md border border-[#5A1628]/10 bg-[#FAF6F7]">
                              <ProductVisual
                                src={product.image}
                                alt={product.name}
                                selectedColor={product.colors[0]}
                              />
                            </div>
                            <div>
                              <p className="font-semibold text-[#1E191B]">
                                {product.name}
                              </p>
                              <p className="text-[11px] text-[#1E191B]/55">
                                {product.fabricNote}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium text-[#7A1C32] whitespace-nowrap">
                          {product.category}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <label
                              htmlFor={`price-${product.id}`}
                              className="sr-only"
                            >
                              Price in PKR for {product.name}
                            </label>
                            <input
                              id={`price-${product.id}`}
                              type="number"
                              min={100}
                              value={draftVal}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({
                                  ...prev,
                                  [product.id]: e.target.value,
                                }))
                              }
                              className="font-mono-num w-24 rounded-md border border-[#5A1628]/20 px-2 py-1 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                            />
                            {isDirty && (
                              <button
                                type="button"
                                onClick={() => void handleSavePrice(product)}
                                className="rounded-md bg-[#5A1628] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#7A1C32]"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              void onToggleProductStock(
                                product.id,
                                !product.inStock
                              )
                            }
                            aria-label={`Toggle stock for ${product.name}, currently ${
                              product.inStock ? "In Stock" : "Out of Stock"
                            }`}
                            className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                              product.inStock
                                ? "border-[#5A1628]/25 bg-[#F8ECEF] text-[#5A1628] hover:bg-[#F3DCE2]"
                                : "border-[#B91C1C]/25 bg-[#FEF2F2] text-[#991B1B] hover:bg-[#FEE2E2]"
                            }`}
                          >
                            {product.inStock ? "In Stock" : "Out of Stock"}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => startEditProduct(product)}
                              className="inline-flex items-center gap-1 rounded border border-[#5A1628]/20 px-2 py-1 text-[11px] font-medium text-[#5A1628] hover:bg-[#F8ECEF]"
                            >
                              <Edit3 className="h-3 w-3" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            {confirmDeleteProductId === product.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void onDeleteProduct(product.id);
                                    setConfirmDeleteProductId(null);
                                  }}
                                  className="rounded bg-[#991B1B] px-2 py-1 text-[10px] font-semibold text-white"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDeleteProductId(null)
                                  }
                                  className="rounded border px-1.5 py-1 text-[10px]"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteProductId(product.id)
                                }
                                aria-label={`Delete ${product.name}`}
                                className="rounded p-1 text-[#1E191B]/45 hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {activeTab === "promos" && (
        <section className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <form
              onSubmit={(e) => void handleCreatePromo(e)}
              className="rounded-xl border border-[#5A1628]/15 bg-[#FAF6F7] p-5"
            >
              <h2 className="font-display text-2xl font-semibold text-[#1E191B]">
                Create Promo Code
              </h2>
              <p className="mt-0.5 text-xs text-[#1E191B]/65">
                Shoppers can apply active codes during cart checkout.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="promo-new-code"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Code *
                  </label>
                  <input
                    id="promo-new-code"
                    type="text"
                    maxLength={24}
                    value={promoCodeInput}
                    onChange={(e) =>
                      setPromoCodeInput(e.target.value.toUpperCase())
                    }
                    placeholder="PHARMD20"
                    className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs uppercase text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="promo-new-type"
                      className="mb-1 block text-xs font-semibold text-[#1E191B]"
                    >
                      Discount Type
                    </label>
                    <select
                      id="promo-new-type"
                      value={promoType}
                      onChange={(e) =>
                        setPromoType(e.target.value as "percent" | "fixed")
                      }
                      className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-2.5 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                    >
                      <option value="percent">Percent (%)</option>
                      <option value="fixed">Fixed (PKR)</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="promo-new-val"
                      className="mb-1 block text-xs font-semibold text-[#1E191B]"
                    >
                      Value *
                    </label>
                    <input
                      id="promo-new-val"
                      type="number"
                      min={1}
                      max={100000}
                      value={promoValue}
                      onChange={(e) => setPromoValue(e.target.value)}
                      className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="promo-new-label"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Campaign Label
                  </label>
                  <input
                    id="promo-new-label"
                    type="text"
                    maxLength={80}
                    value={promoLabel}
                    onChange={(e) => setPromoLabel(e.target.value)}
                    placeholder="e.g. 20% Convocation Offer"
                    className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>

                {promoError && (
                  <p className="text-xs font-medium text-[#B91C1C]">
                    {promoError}
                  </p>
                )}

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#5A1628] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#7A1C32]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Save Promo Code</span>
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-8">
            <div className="overflow-x-auto rounded-xl border border-[#5A1628]/12 bg-white">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#5A1628]/12 bg-[#FAF6F7] text-[#5A1628]">
                    <th className="px-4 py-3 font-semibold">Code</th>
                    <th className="px-4 py-3 font-semibold">Discount</th>
                    <th className="px-4 py-3 font-semibold">Label</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Remove
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5A1628]/10">
                  {promoCodes.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-[#1E191B]/60"
                      >
                        No custom promo codes in Firestore yet. Built-in defaults
                        (PHARMD10, WELCOME15, FAIQORA500) remain active until you
                        seed or create custom ones.
                      </td>
                    </tr>
                  ) : (
                    promoCodes.map((promo) => (
                      <tr key={promo.code} className="hover:bg-[#F8ECEF]/25">
                        <td className="font-mono-num px-4 py-3 font-bold text-[#5A1628]">
                          {promo.code}
                        </td>
                        <td className="font-mono-num px-4 py-3">
                          {promo.type === "percent"
                            ? `${promo.value}%`
                            : formatPKR(promo.value)}
                        </td>
                        <td className="px-4 py-3 text-[#1E191B]/80">
                          {promo.label}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              void onSavePromoCode(
                                { ...promo, active: !promo.active },
                                false
                              )
                            }
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                              promo.active
                                ? "border-[#5A1628]/25 bg-[#F8ECEF] text-[#5A1628]"
                                : "border-[#B91C1C]/20 bg-[#FEF2F2] text-[#991B1B]"
                            }`}
                          >
                            {promo.active ? "Active" : "Paused"}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void onDeletePromoCode(promo.code)}
                            aria-label={`Delete promo ${promo.code}`}
                            className="rounded p-1 text-[#1E191B]/45 hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {activeTab === "team" && (
        <section className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-[#5A1628]/15 bg-[#FAF6F7] p-5 text-xs">
              <h2 className="font-display text-2xl font-semibold text-[#1E191B]">
                Firebase &amp; Security Overview
              </h2>
              <dl className="mt-3 space-y-2">
                <div className="flex justify-between gap-2 border-b border-[#5A1628]/10 pb-2">
                  <dt className="text-[#1E191B]/65">Project ID</dt>
                  <dd className="font-mono-num font-semibold text-[#5A1628]">
                    {firebaseConfig.projectId}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#5A1628]/10 pb-2">
                  <dt className="text-[#1E191B]/65">Primary Owner</dt>
                  <dd className="font-medium text-[#1E191B]">
                    {BOOTSTRAPPED_ADMIN_EMAIL}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#5A1628]/10 pb-2">
                  <dt className="text-[#1E191B]/65">Your UID</dt>
                  <dd className="font-mono-num text-[11px] text-[#1E191B]/80">
                    {adminUid}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedCatalogClick()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#5A1628]/25 bg-white px-4 py-2.5 text-xs font-semibold text-[#5A1628] hover:bg-[#F8ECEF] disabled:opacity-60"
                >
                  <Database className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {seeding
                      ? "Publishing..."
                      : "Publish Starter Catalog (Products & Promos)"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={seeding || orders.length > 0}
                  onClick={() => void handleSeedOrdersClick()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#5A1628]/15 bg-white px-4 py-2 text-[11px] font-medium text-[#1E191B]/75 hover:bg-[#F8ECEF] disabled:opacity-45"
                >
                  <span>
                    {orders.length > 0
                      ? "Orders Collection Already Active"
                      : "Add 4 Sample Demo Orders (Optional)"}
                  </span>
                </button>
              </div>
            </div>

            <form
              onSubmit={(e) => void handleAddAdmin(e)}
              className="rounded-xl border border-[#5A1628]/15 bg-white p-5"
            >
              <h3 className="font-display text-xl font-semibold text-[#1E191B]">
                Add Secondary Admin
              </h3>
              <p className="mt-0.5 text-xs text-[#1E191B]/65">
                Grant Admin Panel access to another verified Google Firebase
                Auth UID.
              </p>
              <div className="mt-3 space-y-3">
                <div>
                  <label
                    htmlFor="admin-uid-input"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Firebase User UID *
                  </label>
                  <input
                    id="admin-uid-input"
                    type="text"
                    value={memberUid}
                    onChange={(e) => setMemberUid(e.target.value)}
                    placeholder="e.g. X9kL2p..."
                    className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-xs focus:border-[#5A1628] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-email-input"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Google Email *
                  </label>
                  <input
                    id="admin-email-input"
                    type="email"
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="manager@gmail.com"
                    className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-xs focus:border-[#5A1628] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-label-input"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Role Label
                  </label>
                  <input
                    id="admin-label-input"
                    type="text"
                    value={memberLabel}
                    onChange={(e) => setMemberLabel(e.target.value)}
                    placeholder="Operations Manager"
                    className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-xs focus:border-[#5A1628] focus:outline-none"
                  />
                </div>
                {memberError && (
                  <p className="text-xs text-[#B91C1C]">{memberError}</p>
                )}
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#5A1628] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#7A1C32]"
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Authorize Admin</span>
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-x-auto rounded-xl border border-[#5A1628]/12 bg-white">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#5A1628]/12 bg-[#FAF6F7] text-[#5A1628]">
                    <th className="px-4 py-3 font-semibold">Admin</th>
                    <th className="px-4 py-3 font-semibold">UID</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5A1628]/10">
                  <tr className="bg-[#F8ECEF]/35">
                    <td className="px-4 py-3 font-semibold text-[#1E191B]">
                      {BOOTSTRAPPED_ADMIN_EMAIL}
                    </td>
                    <td className="font-mono-num px-4 py-3 text-[11px] text-[#1E191B]/65">
                      Primary Owner
                    </td>
                    <td className="px-4 py-3 text-[#5A1628] font-semibold">
                      Owner (Locked)
                    </td>
                    <td className="px-4 py-3 text-right text-[11px] text-[#1E191B]/50">
                      Protected
                    </td>
                  </tr>
                  {adminMembers.map((member) => (
                    <tr key={member.uid} className="hover:bg-[#F8ECEF]/25">
                      <td className="px-4 py-3 font-medium text-[#1E191B]">
                        {member.email}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-[11px] text-[#1E191B]/65">
                        {member.uid}
                      </td>
                      <td className="px-4 py-3">{member.label}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void onRemoveAdminMember(member.uid)}
                          className="rounded p-1 text-[#1E191B]/45 hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                          aria-label={`Remove admin ${member.email}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  );
}
