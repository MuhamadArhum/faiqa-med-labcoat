import { useState } from "react";
import type { User } from "firebase/auth";
import {
  Heart,
  Menu,
  PackageSearch,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from "lucide-react";
import type { CategoryFilter } from "../types";
import { BrandLogo } from "./BrandLogo";

interface HeaderProps {
  activeView: "storefront" | "admin";
  onChangeView: (view: "storefront" | "admin") => void;
  activeCategory: CategoryFilter;
  onSelectCategory: (cat: CategoryFilter) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  cartCount: number;
  wishlistCount: number;
  isAdmin?: boolean;
  user: User | null;
  onOpenAuth: () => void;
  onOpenAccount: () => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onOpenTracking: () => void;
}

const CATEGORIES: CategoryFilter[] = [
  "All Products",
  "Designer Labcoats",
  "Scrub Sets",
  "Pharm-D Edition",
];

export function Header({
  activeView,
  onChangeView,
  activeCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  cartCount,
  wishlistCount,
  isAdmin = false,
  user,
  onOpenAuth,
  onOpenAccount,
  onOpenWishlist,
  onOpenCart,
  onOpenTracking,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const handleCategoryClick = (cat: CategoryFilter) => {
    onSelectCategory(cat);
    onChangeView("storefront");
    setMobileMenuOpen(false);
    const el = document.getElementById("catalog");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const firstName =
    user?.displayName?.trim().split(/\s+/)[0] ||
    user?.email?.split("@")[0] ||
    "Account";

  return (
    <header className="sticky top-0 z-40 border-b border-[#5A1628]/10 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1.5 px-2.5 sm:gap-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Crest & Wordmark */}
        <div className="flex items-center gap-1 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#1E191B] hover:bg-[#F8ECEF] lg:hidden"
            aria-label={
              mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onChangeView("storefront");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-label="FAIQORA MED Home"
            className="shrink-0"
          >
            <BrandLogo size="sm" />
          </button>
        </div>

        {/* Zone 2: Category Navigation Links */}
        <nav
          aria-label="Storefront categories"
          className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-[#1E191B]/80"
        >
          {CATEGORIES.map((category) => {
            const isActive =
              activeView === "storefront" && activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => handleCategoryClick(category)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#5A1628] ${
                  isActive ? "font-semibold text-[#5A1628]" : ""
                }`}
              >
                {category}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#5A1628]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenTracking}
            className="inline-flex items-center gap-1.5 py-1 whitespace-nowrap shrink-0 text-[#1E191B]/80 transition-colors hover:text-[#5A1628]"
          >
            <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
            Track Order
          </button>
        </nav>

        {/* Zone 3: Search, Customer Account, Admin Toggle, Cart Trigger */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {searchOpen ? (
            <div className="hidden md:flex items-center rounded-lg border border-[#5A1628]/20 bg-[#F8ECEF]/50 px-2.5 py-1">
              <Search
                className="h-3.5 w-3.5 text-[#5A1628]/70 shrink-0"
                aria-hidden="true"
              />
              <label htmlFor="header-search" className="sr-only">
                Search products
              </label>
              <input
                id="header-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (activeView !== "storefront") onChangeView("storefront");
                }}
                placeholder="Search coats, scrubs..."
                autoFocus
                className="w-36 bg-transparent px-2 text-xs text-[#1E191B] placeholder:text-[#1E191B]/45 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  onSearchChange("");
                }}
                aria-label="Close search"
                className="text-[#1E191B]/50 hover:text-[#5A1628]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open product search"
              className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#5A1628]/15 text-[#1E191B] transition-colors hover:bg-[#F8ECEF] hover:text-[#5A1628]"
            >
              <Search className="h-4 w-4" />
            </button>
          )}

          {/* Saved Favorites Trigger (Tablet/Desktop; mobile uses Drawer & Account) */}
          <button
            type="button"
            onClick={onOpenWishlist}
            aria-label={`Open saved favorites (${wishlistCount})`}
            title="Saved Favorites"
            className="relative hidden sm:inline-flex h-9 items-center gap-1 rounded-lg border border-[#5A1628]/20 bg-white px-2.5 text-xs font-medium text-[#5A1628] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F8ECEF]"
          >
            <Heart
              className={`h-3.5 w-3.5 shrink-0 ${
                wishlistCount > 0 ? "fill-[#5A1628] text-[#5A1628]" : ""
              }`}
              aria-hidden="true"
            />
            {wishlistCount > 0 && (
              <span
                data-testid="wishlist-badge"
                className="font-mono-num text-[11px] font-bold text-[#5A1628]"
              >
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Customer Account / Sign In Trigger */}
          <button
            type="button"
            onClick={() => (user ? onOpenAccount() : onOpenAuth())}
            aria-label={user ? `Open account for ${firstName}` : "Sign in or create account"}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#5A1628]/20 bg-white px-2.5 sm:px-3 text-xs font-medium text-[#5A1628] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F8ECEF]"
          >
            <UserIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline max-w-[96px] truncate">
              {user ? firstName : "Sign In"}
            </span>
            {user && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
            )}
          </button>

          {/* Admin Panel Toggle */}
          <button
            type="button"
            onClick={() =>
              onChangeView(activeView === "admin" ? "storefront" : "admin")
            }
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2 sm:px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeView === "admin"
                ? "border-[#5A1628] bg-[#5A1628] text-white"
                : "border-[#5A1628]/20 bg-white text-[#5A1628] hover:bg-[#F8ECEF]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">
              {activeView === "admin" ? "Shop" : "Admin"}
            </span>
            <span className="hidden sm:inline">
              {activeView === "admin" ? "Storefront" : "Admin Panel"}
            </span>
            {isAdmin && (
              <span
                className="h-2 w-2 rounded-full bg-emerald-500"
                title="Admin signed in"
                aria-hidden="true"
              />
            )}
          </button>

          {/* Bag Trigger */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag with ${cartCount} items`}
            className="relative inline-flex h-9 items-center gap-1.5 sm:gap-2 rounded-lg bg-[#5A1628] px-2.5 sm:px-3.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#7A1C32]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Bag</span>
            <span
              data-testid="cart-badge"
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F3DCE2] px-1.5 text-[11px] font-bold text-[#5A1628] tabular-nums"
            >
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#5A1628]/10 bg-white px-4 py-4 lg:hidden">
          <div className="mb-3 flex items-center rounded-lg border border-[#5A1628]/15 bg-[#F8ECEF]/50 px-3 py-2">
            <Search
              className="h-4 w-4 text-[#5A1628]/70 shrink-0"
              aria-hidden="true"
            />
            <label htmlFor="mobile-header-search" className="sr-only">
              Search products
            </label>
            <input
              id="mobile-header-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeView !== "storefront") onChangeView("storefront");
              }}
              placeholder="Search labcoats, scrubs, Pharm-D..."
              className="w-full bg-transparent px-2.5 text-sm text-[#1E191B] placeholder:text-[#1E191B]/45 focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => handleCategoryClick(category)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                  activeView === "storefront" && activeCategory === category
                    ? "bg-[#F8ECEF] text-[#5A1628] font-semibold"
                    : "text-[#1E191B] hover:bg-[#F8ECEF]/50"
                }`}
              >
                <span>{category}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenTracking();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#5A1628] hover:bg-[#F8ECEF]/50"
            >
              <PackageSearch className="h-4 w-4" aria-hidden="true" />
              <span>Track Order by ID</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenWishlist();
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#5A1628] hover:bg-[#F8ECEF]/50"
            >
              <span className="inline-flex items-center gap-2">
                <Heart
                  className={`h-4 w-4 ${
                    wishlistCount > 0 ? "fill-[#5A1628]" : ""
                  }`}
                  aria-hidden="true"
                />
                <span>Saved Favorites</span>
              </span>
              {wishlistCount > 0 && (
                <span className="rounded-full bg-[#F8ECEF] px-2 py-0.5 text-xs font-semibold text-[#5A1628]">
                  {wishlistCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (user) {
                  onOpenAccount();
                } else {
                  onOpenAuth();
                }
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#5A1628] hover:bg-[#F8ECEF]/50"
            >
              <UserIcon className="h-4 w-4" aria-hidden="true" />
              <span>
                {user ? `My Account (${firstName})` : "Sign In / Create Account"}
              </span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
