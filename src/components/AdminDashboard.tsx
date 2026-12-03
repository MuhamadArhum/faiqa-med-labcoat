import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  FileText,
  MessageCircle,
  Package,
  Plus,
  Search,
  ShoppingBag,
} from "lucide-react";
import {
  GARMENT_COLORS,
  GARMENT_SIZES,
  ORDER_STATUS_LIST,
  type Order,
  type OrderStatus,
  type Product,
  type ProductCategory,
} from "../types";
import { computeOrderMetrics, filterOrders } from "../utils/storeLogic";
import { buildAdminStatusWhatsAppUrl, formatPKR } from "../utils/whatsapp";
import { InvoiceModal } from "./InvoiceModal";
import { ProductVisual } from "./ProductVisual";

interface AdminDashboardProps {
  orders: Order[];
  products: Product[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onToggleProductStock: (productId: string) => void;
  onUpdateProductPrice: (productId: string, newPricePKR: number) => void;
  onAddProduct: (product: Product) => void;
  onBackToStorefront: () => void;
}

type AdminTab = "orders" | "products";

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
    label: "Pharm-D Belted Coat Photo",
    value: "/src/assets/images/product_pharmd_coat_1796294701283.jpg",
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
    label: "Navy Consultation Coat Photo",
    value: "/src/assets/images/product_navy_blazer_coat_1796294702255.jpg",
  },
];

export function AdminDashboard({
  orders,
  products,
  onUpdateOrderStatus,
  onToggleProductStock,
  onUpdateProductPrice,
  onAddProduct,
  onBackToStorefront,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("orders");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | OrderStatus>("All");
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Price editing state per product
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  // Add Product form state
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] =
    useState<ProductCategory>("Designer Labcoats");
  const [newPrice, setNewPrice] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newImage, setNewImage] = useState("svg:ward-short-coat");
  const [productFormError, setProductFormError] = useState<string | null>(null);

  const metrics = computeOrderMetrics(orders);
  const filteredOrders = filterOrders(orders, {
    searchQuery,
    status: statusFilter,
  });

  const handleCreateProduct = (e: FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number.parseInt(newPrice, 10);
    if (!newName.trim() || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setProductFormError(
        "Please enter a product name and a valid price in PKR."
      );
      return;
    }

    const created: Product = {
      id: `fm-custom-${Date.now()}`,
      name: newName.trim(),
      category: newCategory,
      pricePKR: parsedPrice,
      description:
        newDescription.trim() ||
        "Tailored FAIQORA MED clinical garment with breathable fabric and custom embroidery option.",
      fabricNote: "210 GSM Breathable Clinical Blend",
      colors: [...GARMENT_COLORS],
      sizes: [...GARMENT_SIZES],
      image: newImage,
      popularity: 85,
      inStock: true,
      badge: "New Arrival",
    };

    onAddProduct(created);
    setNewName("");
    setNewPrice("");
    setNewDescription("");
    setProductFormError(null);
  };

  const handleSavePrice = (product: Product) => {
    const draft = priceDrafts[product.id];
    const parsed = Number.parseInt(draft ?? "", 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      onUpdateProductPrice(product.id, parsed);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Admin Breadcrumb Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#5A1628]/12 pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A1C32]">
            ATELIER OPERATIONS
          </p>
          <h1 className="font-display mt-0.5 text-3xl font-bold text-[#1E191B]">
            Admin Order &amp; Stock Management
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex items-center rounded-xl bg-[#F8ECEF] p-1"
            role="tablist"
            aria-label="Admin sections"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "orders"}
              onClick={() => setActiveTab("orders")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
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
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === "products"
                  ? "bg-[#5A1628] text-white"
                  : "text-[#5A1628] hover:bg-white/60"
              }`}
            >
              <Package className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Products &amp; Stock ({products.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onBackToStorefront}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#5A1628]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#5A1628] hover:bg-[#F8ECEF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to Storefront</span>
          </button>
        </div>
      </div>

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
          <p className="text-xs font-medium text-[#F3DCE2]">
            Total Revenue
          </p>
          <p className="font-mono-num mt-1 text-xl font-bold">
            {formatPKR(metrics.totalRevenuePKR)}
          </p>
        </div>
      </section>

      {activeTab === "orders" ? (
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
                placeholder="Search Order ID, customer, or phone..."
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

          {/* Orders Table */}
          {filteredOrders.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[#5A1628]/12 bg-[#FAF6F7] p-10 text-center">
              <p className="font-display text-2xl font-semibold text-[#5A1628]">
                No orders match this filter
              </p>
              <p className="mt-1 text-xs text-[#1E191B]/65">
                Clear the search bar or switch to &ldquo;All&rdquo; statuses.
              </p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto rounded-xl border border-[#5A1628]/12 bg-white">
              <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#5A1628]/12 bg-[#FAF6F7] text-[#5A1628]">
                    <th className="px-4 py-3 font-semibold">Order ID</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Customer &amp; Phone</th>
                    <th className="px-4 py-3 font-semibold">
                      Items (Size / Color / Embroidery)
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">Total</th>
                    <th className="px-4 py-3 font-semibold">Payment</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5A1628]/10">
                  {filteredOrders.map((order) => {
                    const dateLabel = new Date(order.createdAt).toLocaleDateString(
                      "en-PK",
                      { month: "short", day: "numeric", year: "numeric" }
                    );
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
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#1E191B]">
                            {order.customer.fullName}
                          </p>
                          <p className="font-mono-num text-[11px] text-[#1E191B]/65">
                            {order.customer.phone}
                          </p>
                          <p className="text-[11px] text-[#1E191B]/55">
                            {order.customer.city}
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
                              onUpdateOrderStatus(
                                order.id,
                                e.target.value as OrderStatus
                              )
                            }
                            className="rounded-lg border border-[#5A1628]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                          >
                            {ORDER_STATUS_LIST.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInvoiceOrder(order)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#5A1628]/20 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5A1628] whitespace-nowrap hover:bg-[#F8ECEF]"
                            >
                              <FileText className="h-3 w-3" aria-hidden="true" />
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
      ) : (
        <section className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Add New Product Form */}
          <div className="lg:col-span-4">
            <form
              onSubmit={handleCreateProduct}
              className="rounded-xl border border-[#5A1628]/15 bg-[#FAF6F7] p-5"
            >
              <h2 className="font-display text-2xl font-semibold text-[#1E191B]">
                Add New Product
              </h2>
              <p className="mt-0.5 text-xs text-[#1E191B]/65">
                New garments publish immediately to the customer storefront.
              </p>

              <div className="mt-4 space-y-3.5">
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
                      <option value="Designer Labcoats">Designer Labcoats</option>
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
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="5500"
                      className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-3 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="new-product-image"
                    className="mb-1 block text-xs font-semibold text-[#1E191B]"
                  >
                    Visual Style
                  </label>
                  <select
                    id="new-product-image"
                    value={newImage}
                    onChange={(e) => setNewImage(e.target.value)}
                    className="w-full rounded-lg border border-[#5A1628]/20 bg-white px-2.5 py-2 text-xs text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
                  >
                    {IMAGE_PRESETS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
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
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#5A1628] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#7A1C32]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Product to Catalog</span>
                </button>
              </div>
            </form>
          </div>

          {/* Product Inventory List */}
          <div className="lg:col-span-8">
            <div className="overflow-x-auto rounded-xl border border-[#5A1628]/12 bg-white">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#5A1628]/12 bg-[#FAF6F7] text-[#5A1628]">
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Price (PKR)</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Stock Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5A1628]/10">
                  {products.map((product) => {
                    const draftVal =
                      priceDrafts[product.id] ?? String(product.pricePKR);
                    const isDirty =
                      draftVal !== String(product.pricePKR) &&
                      Number.parseInt(draftVal, 10) > 0;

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
                        <td className="px-4 py-3 text-[#7A1C32] font-medium whitespace-nowrap">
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
                                onClick={() => handleSavePrice(product)}
                                className="rounded-md bg-[#5A1628] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#7A1C32]"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onToggleProductStock(product.id)}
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
                      </tr>
                    );
                  })}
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
