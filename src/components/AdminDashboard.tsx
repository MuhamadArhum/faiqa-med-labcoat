import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  BarChart3,
  Database,
  Download,
  Edit3,
  FileText,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  Printer,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  UserPlus,
} from "lucide-react";
import firebaseConfig from "../../firebase-applet-config.json";
import { BOOTSTRAPPED_ADMIN_EMAIL } from "../context/FirebaseContext";
import {
  COURIER_LIST,
  GARMENT_COLORS,
  GARMENT_SIZES,
  ORDER_STATUS_LIST,
  type AdminMember,
  type CategoryFilter,
  type GarmentColor,
  type GarmentSize,
  type Order,
  type OrderDateRange,
  type OrderStatus,
  type Product,
  type ProductCategory,
  type PromoCodeRule,
  type StoreSettings,
} from "../types";
import { compressProductImageFile } from "../utils/imageCompression";
import {
  buildOrdersCsv,
  computeOrderMetrics,
  computePromoUsageCounts,
  filterAdminProducts,
  filterOrders,
  filterOrdersByDateRange,
} from "../utils/storeLogic";
import { buildAdminStatusWhatsAppUrl, formatPKR } from "../utils/whatsapp";
import { AdminAnalyticsTab } from "./AdminAnalyticsTab";
import { InvoiceModal } from "./InvoiceModal";
import { ProductVisual } from "./ProductVisual";
import { TailorJobSheetModal } from "./TailorJobSheetModal";

interface AdminDashboardProps {
  adminEmail: string;
  adminUid: string;
  orders: Order[];
  products: Product[];
  promoCodes: PromoCodeRule[];
  adminMembers: AdminMember[];
  storeSettings: StoreSettings;
  onUpdateOrder: (
    orderId: string,
    updates: {
      status: OrderStatus;
      adminNote?: string;
      courierName?: string;
      trackingNumber?: string;
    }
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
  onSaveStoreSettings: (
    settings: Omit<StoreSettings, "updatedAt">
  ) => Promise<void>;
  onFetchWishlistSummary: () => Promise<Record<string, number>>;
  onSeedStarterCatalog: () => Promise<{
    productsAdded: number;
    promosAdded: number;
  }>;
  onSeedSampleOrders: () => Promise<{ ordersAdded: number }>;
  onSignOut: () => Promise<void>;
  onBackToStorefront: () => void;
}

type AdminTab = "orders" | "products" | "promos" | "analytics" | "team";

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
  storeSettings,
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
  onSaveStoreSettings,
  onFetchWishlistSummary,
  onSeedStarterCatalog,
  onSeedSampleOrders,
  onSignOut,
  onBackToStorefront,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("orders");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | OrderStatus>("All");
  const [dateRange, setDateRange] = useState<OrderDateRange>("all");
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [jobSheetOpen, setJobSheetOpen] = useState(false);

  // Order note, courier, tracking & delete confirm state
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [courierDrafts, setCourierDrafts] = useState<Record<string, string>>({});
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>(
    {}
  );
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(
    null
  );
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<
    string | null
  >(null);

  // Seeding feedback
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  // Price editing & product table filter state
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [productSearch, setProductSearch] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] =
    useState<CategoryFilter>("All Products");
  const [productStockFilter, setProductStockFilter] = useState<
    "all" | "inStock" | "outOfStock"
  >("all");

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
  const [newColors, setNewColors] = useState<GarmentColor[]>([
    ...GARMENT_COLORS,
  ]);
  const [newSizes, setNewSizes] = useState<GarmentSize[]>([...GARMENT_SIZES]);
  const [newImage, setNewImage] = useState("svg:ward-short-coat");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadStatusMsg, setUploadStatusMsg] = useState<string | null>(null);
  const [productFormError, setProductFormError] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);

  // Promo Code form state
  const [editingPromoCode, setEditingPromoCode] = useState<string | null>(null);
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

  // Store Settings form state
  const [settingsWhatsapp, setSettingsWhatsapp] = useState(
    storeSettings.whatsappNumber
  );
  const [settingsFreeThreshold, setSettingsFreeThreshold] = useState(
    String(storeSettings.freeDeliveryThresholdPKR)
  );
  const [settingsDeliveryFee, setSettingsDeliveryFee] = useState(
    String(storeSettings.standardDeliveryFeePKR)
  );
  const [settingsBankDetails, setSettingsBankDetails] = useState(
    storeSettings.bankTransferDetails
  );
  const [settingsAnnouncement, setSettingsAnnouncement] = useState(
    storeSettings.announcementText
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<string | null>(null);

  useEffect(() => {
    setSettingsWhatsapp(storeSettings.whatsappNumber);
    setSettingsFreeThreshold(String(storeSettings.freeDeliveryThresholdPKR));
    setSettingsDeliveryFee(String(storeSettings.standardDeliveryFeePKR));
    setSettingsBankDetails(storeSettings.bankTransferDetails);
    setSettingsAnnouncement(storeSettings.announcementText);
  }, [storeSettings]);

  const metrics = computeOrderMetrics(orders);
  const ordersInRange = filterOrdersByDateRange(orders, dateRange);
  const filteredOrders = filterOrders(ordersInRange, {
    searchQuery,
    status: statusFilter,
  });
  const filteredProducts = filterAdminProducts(products, {
    searchQuery: productSearch,
    category: productCategoryFilter,
    stock: productStockFilter,
  });
  const promoUsageCounts = computePromoUsageCounts(orders);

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
    setNewColors([...GARMENT_COLORS]);
    setNewSizes([...GARMENT_SIZES]);
    setNewImage("svg:ward-short-coat");
    setUploadStatusMsg(null);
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
    setNewColors(
      product.colors.length > 0 ? [...product.colors] : [...GARMENT_COLORS]
    );
    setNewSizes(
      product.sizes.length > 0 ? [...product.sizes] : [...GARMENT_SIZES]
    );
    setNewImage(product.image);
    setUploadStatusMsg(
      product.image.startsWith("data:image/")
        ? "Using uploaded custom product photo"
        : null
    );
    setProductFormError(null);
  };

  const toggleProductColor = (color: GarmentColor) => {
    setNewColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  };

  const toggleProductSize = (size: GarmentSize) => {
    setNewSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingPhoto(true);
    setProductFormError(null);
    setUploadStatusMsg(null);
    try {
      const { dataUrl, approxKB } = await compressProductImageFile(file);
      setNewImage(dataUrl);
      setUploadStatusMsg(`Photo ready (~${approxKB} KB compressed JPEG)`);
    } catch (err) {
      setProductFormError(
        err instanceof Error ? err.message : "Could not process selected photo."
      );
    } finally {
      setUploadingPhoto(false);
    }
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
    if (newColors.length === 0) {
      setProductFormError("Select at least 1 available color.");
      return;
    }
    if (newSizes.length === 0) {
      setProductFormError("Select at least 1 available size.");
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
      colors: newColors,
      sizes: newSizes,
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

  const handleExportOrdersCsv = () => {
    const csvContent = buildOrdersCsv(filteredOrders);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement("a");
    link.href = url;
    link.download = `faiqora-orders-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const resetPromoForm = () => {
    setEditingPromoCode(null);
    setPromoCodeInput("");
    setPromoType("percent");
    setPromoValue("10");
    setPromoLabel("");
    setPromoError(null);
  };

  const startEditPromo = (promo: PromoCodeRule) => {
    setEditingPromoCode(promo.code);
    setPromoCodeInput(promo.code);
    setPromoType(promo.type);
    setPromoValue(String(promo.value));
    setPromoLabel(promo.label);
    setPromoError(null);
  };

  const handleCreateOrUpdatePromo = async (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = (editingPromoCode ?? promoCodeInput)
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");
    const parsedVal = Number.parseInt(promoValue, 10);
    if (!/^[A-Z0-9_-]{3,24}$/.test(cleanCode)) {
      setPromoError("Code must be 3–24 uppercase letters/numbers (e.g. EID15).");
      return;
    }
    if (Number.isNaN(parsedVal) || parsedVal <= 0) {
      setPromoError("Enter a valid discount amount or percentage.");
      return;
    }
    const existingPromo = editingPromoCode
      ? promoCodes.find((p) => p.code === editingPromoCode)
      : null;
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
        active: existingPromo ? existingPromo.active : true,
      },
      !editingPromoCode
    );
    resetPromoForm();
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

  const handleSaveSettingsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsFeedback(null);
    const parsedThreshold = Number.parseInt(settingsFreeThreshold, 10);
    const parsedFee = Number.parseInt(settingsDeliveryFee, 10);
    if (Number.isNaN(parsedThreshold) || parsedThreshold < 0) {
      setSettingsFeedback("Enter a valid Free Delivery threshold in PKR.");
      return;
    }
    if (Number.isNaN(parsedFee) || parsedFee < 0) {
      setSettingsFeedback("Enter a valid Standard Delivery fee in PKR.");
      return;
    }
    setSavingSettings(true);
    try {
      await onSaveStoreSettings({
        whatsappNumber: settingsWhatsapp,
        freeDeliveryThresholdPKR: parsedThreshold,
        standardDeliveryFeePKR: parsedFee,
        bankTransferDetails: settingsBankDetails,
        announcementText: settingsAnnouncement,
      });
      setSettingsFeedback(
        "Storefront settings saved! Changes are now live across the shop."
      );
    } catch (err) {
      setSettingsFeedback(
        err instanceof Error
          ? err.message
          : "Could not save store settings. Check permissions."
      );
    } finally {
      setSavingSettings(false);
    }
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
              aria-selected={activeTab === "analytics"}
              onClick={() => setActiveTab("analytics")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === "analytics"
                  ? "bg-[#5A1628] text-white"
                  : "text-[#5A1628] hover:bg-white/60"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Analytics</span>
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
              <span>Team &amp; Settings</span>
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
          {/* Search, Date Range, Job Sheet & Export Toolbar */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-72">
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

                {/* Date Range Filter */}
                <div
                  className="inline-flex items-center rounded-lg border border-[#5A1628]/15 bg-[#FAF6F7] p-0.5"
                  role="group"
                  aria-label="Filter orders by date range"
                >
                  {(
                    [
                      { label: "All Time", value: "all" },
                      { label: "Today", value: "today" },
                      { label: "7 Days", value: "7d" },
                      { label: "30 Days", value: "30d" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDateRange(opt.value)}
                      aria-pressed={dateRange === opt.value}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        dateRange === opt.value
                          ? "bg-[#5A1628] text-white"
                          : "text-[#5A1628]/80 hover:bg-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setJobSheetOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#5A1628]/25 bg-[#F8ECEF] px-3 py-2 text-xs font-semibold text-[#5A1628] hover:bg-[#F3DCE2]"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Print Karigar Sheet</span>
                </button>
                <button
                  type="button"
                  disabled={filteredOrders.length === 0}
                  onClick={handleExportOrdersCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs font-semibold text-[#5A1628] hover:bg-[#FAF6F7] disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export CSV ({filteredOrders.length})</span>
                </button>
              </div>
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
                    const draftCourier =
                      courierDrafts[order.id] ?? order.courierName ?? "";
                    const draftTracking =
                      trackingDrafts[order.id] ?? order.trackingNumber ?? "";
                    const hasDispatchOrNoteChanges =
                      draftNote !== (order.adminNote ?? "") ||
                      draftCourier !== (order.courierName ?? "") ||
                      draftTracking !== (order.trackingNumber ?? "");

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
                        <td className="px-4 py-3.5 max-w-[240px]">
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
                          {order.customer.notes.trim() && (
                            <p className="mt-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-900">
                              Customer Note: {order.customer.notes.trim()}
                            </p>
                          )}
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
                        <td className="px-4 py-3.5 min-w-[230px]">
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
                                courierName: draftCourier,
                                trackingNumber: draftTracking,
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

                          <div className="mt-1.5 grid grid-cols-2 gap-1">
                            <select
                              aria-label={`Courier for order ${order.id}`}
                              value={draftCourier}
                              onChange={(e) =>
                                setCourierDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: e.target.value,
                                }))
                              }
                              className="rounded border border-[#5A1628]/15 bg-white px-1.5 py-1 text-[11px] text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                            >
                              <option value="">Courier...</option>
                              {COURIER_LIST.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              maxLength={60}
                              aria-label={`Tracking number for order ${order.id}`}
                              value={draftTracking}
                              onChange={(e) =>
                                setTrackingDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: e.target.value,
                                }))
                              }
                              placeholder="Tracking #..."
                              className="font-mono-num rounded border border-[#5A1628]/15 px-2 py-1 text-[11px] text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                            />
                          </div>

                          <div className="mt-1.5 flex items-center gap-1">
                            <input
                              type="text"
                              maxLength={300}
                              aria-label={`Internal atelier note for order ${order.id}`}
                              value={draftNote}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: e.target.value,
                                }))
                              }
                              placeholder="Tailor / dispatch note..."
                              className="w-full rounded border border-[#5A1628]/15 px-2 py-1 text-[11px] text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                            />
                            {hasDispatchOrNoteChanges && (
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateOrder(order.id, {
                                    status: order.status,
                                    adminNote: draftNote,
                                    courierName: draftCourier,
                                    trackingNumber: draftTracking,
                                  })
                                }
                                className="shrink-0 rounded bg-[#5A1628] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#7A1C32]"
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

                {/* Colors & Sizes Interactive Checkboxes */}
                <div className="space-y-2.5 rounded-lg border border-[#5A1628]/12 bg-white p-3">
                  <div>
                    <span className="mb-1.5 block text-xs font-semibold text-[#1E191B]">
                      Available Colors *
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {GARMENT_COLORS.map((color) => {
                        const checked = newColors.includes(color);
                        return (
                          <button
                            key={color}
                            type="button"
                            onClick={() => toggleProductColor(color)}
                            aria-pressed={checked}
                            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                              checked
                                ? "border-[#5A1628] bg-[#5A1628] text-white"
                                : "border-[#5A1628]/20 bg-[#FAF6F7] text-[#1E191B]/70 hover:bg-[#F8ECEF]"
                            }`}
                          >
                            {color}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-semibold text-[#1E191B]">
                      Available Sizes *
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {GARMENT_SIZES.map((size) => {
                        const checked = newSizes.includes(size);
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => toggleProductSize(size)}
                            aria-pressed={checked}
                            className={`min-w-[36px] rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                              checked
                                ? "border-[#5A1628] bg-[#5A1628] text-white"
                                : "border-[#5A1628]/20 bg-[#FAF6F7] text-[#1E191B]/70 hover:bg-[#F8ECEF]"
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 rounded-lg border border-[#5A1628]/12 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="new-product-image"
                      className="text-xs font-semibold text-[#1E191B]"
                    >
                      Garment Photo / Upload
                    </label>
                    <div className="h-10 w-12 overflow-hidden rounded border border-[#5A1628]/15 bg-[#FAF6F7]">
                      <ProductVisual
                        src={newImage}
                        alt={newName || "Garment preview"}
                        selectedColor={newColors[0]}
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#5A1628]/35 bg-[#F8ECEF]/60 px-3 py-2 text-[11px] font-semibold text-[#5A1628] hover:bg-[#F8ECEF]">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {uploadingPhoto
                        ? "Compressing photo..."
                        : "Upload Photo from Computer / Phone"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handlePhotoUpload(e)}
                      disabled={uploadingPhoto}
                      className="sr-only"
                    />
                  </label>
                  {uploadStatusMsg && (
                    <p className="text-[11px] font-medium text-emerald-700">
                      {uploadStatusMsg}
                    </p>
                  )}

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
                        setUploadStatusMsg(null);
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
                      Uploaded Photo or Custom Image URL
                    </option>
                  </select>
                  {!newImage.startsWith("data:image/") && (
                    <input
                      type="url"
                      maxLength={500}
                      aria-label="Custom product image URL"
                      value={newImage}
                      onChange={(e) => setNewImage(e.target.value)}
                      placeholder="https://... or upload photo above"
                      className="w-full rounded-lg border border-[#5A1628]/20 bg-[#FAF6F7]/50 px-2.5 py-1.5 text-[11px] text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                    />
                  )}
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
                  disabled={savingProduct || uploadingPhoto}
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

            {/* Product Search & Category/Stock Filters */}
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5A1628]/55"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search inventory products"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search product name, fabric, badge..."
                  className="w-full rounded-lg border border-[#5A1628]/20 bg-white py-1.5 pl-8 pr-3 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                />
              </div>

              <select
                aria-label="Filter inventory by category"
                value={productCategoryFilter}
                onChange={(e) =>
                  setProductCategoryFilter(e.target.value as CategoryFilter)
                }
                className="rounded-lg border border-[#5A1628]/20 bg-white px-2.5 py-1.5 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
              >
                <option value="All Products">All Categories</option>
                <option value="Designer Labcoats">Designer Labcoats</option>
                <option value="Scrub Sets">Scrub Sets</option>
                <option value="Pharm-D Edition">Pharm-D Edition</option>
              </select>

              <select
                aria-label="Filter inventory by stock"
                value={productStockFilter}
                onChange={(e) =>
                  setProductStockFilter(
                    e.target.value as "all" | "inStock" | "outOfStock"
                  )
                }
                className="rounded-lg border border-[#5A1628]/20 bg-white px-2.5 py-1.5 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
              >
                <option value="all">All Stock ({products.length})</option>
                <option value="inStock">In Stock Only</option>
                <option value="outOfStock">Out of Stock Only</option>
              </select>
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
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-xs text-[#1E191B]/60"
                      >
                        No products match the current inventory filter.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((product) => {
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
                  })
                  )}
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
              onSubmit={(e) => void handleCreateOrUpdatePromo(e)}
              className="rounded-xl border border-[#5A1628]/15 bg-[#FAF6F7] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-[#1E191B]">
                  {editingPromoCode
                    ? `Edit ${editingPromoCode}`
                    : "Create Promo Code"}
                </h2>
                {editingPromoCode && (
                  <button
                    type="button"
                    onClick={resetPromoForm}
                    className="text-xs font-semibold text-[#7A1C32] hover:underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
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
                    disabled={Boolean(editingPromoCode)}
                    value={promoCodeInput}
                    onChange={(e) =>
                      setPromoCodeInput(e.target.value.toUpperCase())
                    }
                    placeholder="PHARMD20"
                    className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs uppercase text-[#1E191B] disabled:bg-[#F8ECEF]/60 focus:border-[#5A1628] focus:outline-none"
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
                  <span>
                    {editingPromoCode
                      ? "Update Promo Code"
                      : "Save Promo Code"}
                  </span>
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
                    <th className="px-4 py-3 text-center font-semibold">
                      Uses
                    </th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Manage
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5A1628]/10">
                  {promoCodes.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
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
                        <td className="font-mono-num px-4 py-3 text-center font-semibold text-[#5A1628]">
                          {promoUsageCounts[promo.code.toUpperCase()] ?? 0}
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
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditPromo(promo)}
                              aria-label={`Edit promo ${promo.code}`}
                              className="inline-flex items-center gap-1 rounded border border-[#5A1628]/20 px-2 py-1 text-[11px] font-medium text-[#5A1628] hover:bg-[#F8ECEF]"
                            >
                              <Edit3 className="h-3 w-3" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void onDeletePromoCode(promo.code)
                              }
                              aria-label={`Delete promo ${promo.code}`}
                              className="rounded p-1 text-[#1E191B]/45 hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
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

      {activeTab === "analytics" && (
        <AdminAnalyticsTab
          orders={orders}
          products={products}
          onFetchWishlistSummary={onFetchWishlistSummary}
        />
      )}

      {activeTab === "team" && (
        <section className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            {/* Storefront Dynamic Settings Card */}
            <form
              onSubmit={(e) => void handleSaveSettingsSubmit(e)}
              className="rounded-xl border border-[#5A1628]/20 bg-white p-5"
            >
              <div className="flex items-center gap-2">
                <Settings
                  className="h-4 w-4 text-[#5A1628]"
                  aria-hidden="true"
                />
                <h2 className="font-display text-2xl font-semibold text-[#1E191B]">
                  Storefront Settings
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-[#1E191B]/65">
                Update WhatsApp order number, shipping fees, and bank transfer
                details live without redeploying.
              </p>

              <div className="mt-3.5 space-y-3">
                <div>
                  <label
                    htmlFor="settings-whatsapp"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    WhatsApp Order Number *
                  </label>
                  <input
                    id="settings-whatsapp"
                    type="text"
                    value={settingsWhatsapp}
                    onChange={(e) => setSettingsWhatsapp(e.target.value)}
                    placeholder="923456772217"
                    className="font-mono-num w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="settings-free-threshold"
                      className="mb-1 block text-xs font-semibold text-[#1E191B]"
                    >
                      Free Shipping Above (PKR)
                    </label>
                    <input
                      id="settings-free-threshold"
                      type="number"
                      min={0}
                      max={100000}
                      value={settingsFreeThreshold}
                      onChange={(e) => setSettingsFreeThreshold(e.target.value)}
                      className="font-mono-num w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="settings-delivery-fee"
                      className="mb-1 block text-xs font-semibold text-[#1E191B]"
                    >
                      Delivery Fee (PKR)
                    </label>
                    <input
                      id="settings-delivery-fee"
                      type="number"
                      min={0}
                      max={10000}
                      value={settingsDeliveryFee}
                      onChange={(e) => setSettingsDeliveryFee(e.target.value)}
                      className="font-mono-num w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="settings-bank"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Bank Transfer / IBAN Instructions *
                  </label>
                  <textarea
                    id="settings-bank"
                    rows={2}
                    maxLength={240}
                    value={settingsBankDetails}
                    onChange={(e) => setSettingsBankDetails(e.target.value)}
                    placeholder="Meezan Bank IBAN / JazzCash / EasyPaisa details..."
                    className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="settings-announcement"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Top Storefront Banner{" "}
                    <span className="font-normal text-[#1E191B]/50">
                      (Optional)
                    </span>
                  </label>
                  <input
                    id="settings-announcement"
                    type="text"
                    maxLength={140}
                    value={settingsAnnouncement}
                    onChange={(e) => setSettingsAnnouncement(e.target.value)}
                    placeholder="e.g. Convocation Sale: Use code PHARMD10 for 10% off!"
                    className="w-full rounded-lg border border-[#5A1628]/20 px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  />
                </div>

                {settingsFeedback && (
                  <p className="rounded-lg border border-[#5A1628]/15 bg-[#F8ECEF] px-3 py-2 text-xs font-medium text-[#5A1628]">
                    {settingsFeedback}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#5A1628] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#7A1C32] disabled:opacity-60"
                >
                  <span>
                    {savingSettings ? "Saving..." : "Save Storefront Settings"}
                  </span>
                </button>
              </div>
            </form>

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
          </div>

          <div className="space-y-4 lg:col-span-7">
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
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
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
              </div>
              {memberError && (
                <p className="mt-2 text-xs text-[#B91C1C]">{memberError}</p>
              )}
              <button
                type="submit"
                className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#5A1628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7A1C32]"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Authorize Admin</span>
              </button>
            </form>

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
                    <td className="px-4 py-3 font-semibold text-[#5A1628]">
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

      <InvoiceModal
        order={invoiceOrder}
        whatsappNumber={storeSettings.whatsappNumber}
        onClose={() => setInvoiceOrder(null)}
      />
      <TailorJobSheetModal
        open={jobSheetOpen}
        orders={orders}
        onClose={() => setJobSheetOpen(false)}
      />
    </div>
  );
}
