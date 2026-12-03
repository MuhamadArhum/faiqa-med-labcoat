import { Heart, Search, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import type {
  CategoryFilter,
  GarmentColor,
  GarmentSize,
  Product,
  SortOption,
} from "../types";
import { filterAndSortProducts } from "../utils/storeLogic";
import { ProductCard } from "./ProductCard";

interface ProductCatalogProps {
  products: Product[];
  loading?: boolean;
  activeCategory: CategoryFilter;
  onSelectCategory: (category: CategoryFilter) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  wishlistedIds?: Set<string>;
  wishlistPendingId?: string | null;
  onlySavedFilter?: boolean;
  onToggleOnlySaved?: () => void;
  onToggleWishlist?: (
    product: Product,
    preferredColor: GarmentColor,
    preferredSize: GarmentSize
  ) => void;
  onAddToCart: (selection: {
    product: Product;
    color: GarmentColor;
    size: GarmentSize;
    embroidery: string;
  }) => void;
  onOpenAdmin?: () => void;
  whatsappNumber?: string;
}

const FILTER_TABS: { label: string; value: CategoryFilter }[] = [
  { label: "All Collection", value: "All Products" },
  { label: "Labcoats", value: "Designer Labcoats" },
  { label: "Scrubs", value: "Scrub Sets" },
  { label: "Pharm-D Edit", value: "Pharm-D Edition" },
];

export function ProductCatalog({
  products,
  loading = false,
  activeCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  wishlistedIds,
  wishlistPendingId = null,
  onlySavedFilter = false,
  onToggleOnlySaved,
  onToggleWishlist,
  onAddToCart,
  onOpenAdmin,
  whatsappNumber,
}: ProductCatalogProps) {
  const filteredByCatalog = filterAndSortProducts(products, {
    category: activeCategory,
    searchQuery,
    sort: sortBy,
  });
  const visibleProducts = onlySavedFilter
    ? filteredByCatalog.filter((product) => wishlistedIds?.has(product.id))
    : filteredByCatalog;
  const savedCount = wishlistedIds?.size ?? 0;

  const isStoreCatalogEmpty =
    !loading &&
    products.length === 0 &&
    activeCategory === "All Products" &&
    !searchQuery.trim();

  return (
    <section
      id="catalog"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
    >
      {/* Section Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#5A1628]/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#7A1C32]">
            CURATED CLINICAL WEAR
          </p>
          <h2 className="font-display mt-1 text-3xl font-semibold text-[#1E191B] sm:text-4xl">
            Designer Labcoats &amp; Scrubs
          </h2>
        </div>

        <p className="text-sm text-[#1E191B]/65 tabular-nums">
          {loading
            ? "Loading live collection..."
            : `Showing ${visibleProducts.length} of ${products.length} tailored pieces`}
        </p>
      </div>

      {/* Filter, Search & Sort Toolbar */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Category Segmented Tabs */}
        <div
          className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F8ECEF]/80 p-1.5"
          role="tablist"
          aria-label="Filter products by category"
        >
          {FILTER_TABS.map((tab) => {
            const active = activeCategory === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(tab.value)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[#5A1628] text-white shadow-xs"
                    : "text-[#5A1628]/80 hover:bg-white/70 hover:text-[#5A1628]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          {onToggleOnlySaved && (savedCount > 0 || onlySavedFilter) && (
            <button
              type="button"
              onClick={onToggleOnlySaved}
              aria-pressed={onlySavedFilter}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                onlySavedFilter
                  ? "bg-[#5A1628] text-white shadow-xs"
                  : "text-[#5A1628] hover:bg-white/70"
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  onlySavedFilter ? "fill-white" : "fill-[#5A1628]"
                }`}
                aria-hidden="true"
              />
              <span>Saved ({savedCount})</span>
            </button>
          )}
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A1628]/55"
              aria-hidden="true"
            />
            <label htmlFor="catalog-search" className="sr-only">
              Search collection
            </label>
            <input
              id="catalog-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search coats, scrubs, Pharm-D..."
              className="w-full rounded-lg border border-[#5A1628]/15 bg-white py-2 pl-9 pr-8 text-xs text-[#1E191B] placeholder:text-[#1E191B]/45 focus:border-[#5A1628] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear catalog search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#1E191B]/45 hover:text-[#5A1628]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal
              className="h-4 w-4 text-[#5A1628]/70 shrink-0"
              aria-hidden="true"
            />
            <label htmlFor="catalog-sort" className="sr-only">
              Sort products
            </label>
            <select
              id="catalog-sort"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="rounded-lg border border-[#5A1628]/15 bg-white px-3 py-2 text-xs font-medium text-[#1E191B] focus:border-[#5A1628] focus:outline-none"
            >
              <option value="popular">Sort: Most Popular</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Loading Skeletons / Empty State / Product Grid */}
      {loading && products.length === 0 ? (
        <div
          aria-label="Loading products"
          className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3"
        >
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-[#5A1628]/10 bg-white p-4"
            >
              <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-[#F8ECEF]/80" />
              <div className="mt-4 h-4 w-2/3 animate-pulse rounded bg-[#F8ECEF]" />
              <div className="mt-2 h-3 w-full animate-pulse rounded bg-[#FAF6F7]" />
              <div className="mt-4 h-9 w-full animate-pulse rounded-lg bg-[#F8ECEF]/70" />
            </div>
          ))}
        </div>
      ) : isStoreCatalogEmpty ? (
        <div className="mt-12 rounded-2xl border border-[#5A1628]/15 bg-[#F8ECEF]/45 px-6 py-14 text-center">
          <p className="text-xs font-semibold tracking-[0.18em] text-[#7A1C32]">
            CLOUD FIRESTORE CATALOG
          </p>
          <p className="font-display mt-1 text-3xl font-semibold text-[#5A1628]">
            No garments published yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#1E191B]/70">
            Your storefront reads live from Cloud Firestore. Sign in to the
            Admin Panel to add your real designer labcoats &amp; scrubs or
            publish the starter collection.
          </p>
          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#5A1628] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#7A1C32]"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Open Admin Panel to Add Products</span>
            </button>
          )}
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-[#5A1628]/12 bg-[#F8ECEF]/45 px-6 py-14 text-center">
          <p className="font-display text-2xl font-semibold text-[#5A1628]">
            No garments match your current filter
          </p>
          <p className="mt-2 text-sm text-[#1E191B]/65">
            Try clearing your search term or browsing all designer labcoats and scrubs.
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory("All Products");
              onSearchChange("");
              if (onlySavedFilter && onToggleOnlySaved) {
                onToggleOnlySaved();
              }
            }}
            className="mt-5 rounded-lg bg-[#5A1628] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#7A1C32]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={Boolean(wishlistedIds?.has(product.id))}
              wishlistBusy={wishlistPendingId === product.id}
              whatsappNumber={whatsappNumber}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </section>
  );
}
