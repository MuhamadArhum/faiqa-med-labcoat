import { useEffect, useState } from "react";
import { AdminAuthGate } from "./components/AdminAuthGate";
import { AdminDashboard } from "./components/AdminDashboard";
import { CartDrawer } from "./components/CartDrawer";
import {
  CustomerAccountModal,
  type AccountModalTab,
} from "./components/CustomerAccountModal";
import { CustomerAuthModal } from "./components/CustomerAuthModal";
import { FloatingWhatsApp } from "./components/FloatingWhatsApp";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { OrderTrackingModal } from "./components/OrderTrackingModal";
import { ProductCatalog } from "./components/ProductCatalog";
import { useFirebaseAuth } from "./context/FirebaseContext";
import {
  DEFAULT_STORE_SETTINGS,
  addAdminMemberInFirestore,
  deleteOrderInFirestore,
  deleteProductInFirestore,
  deletePromoCodeInFirestore,
  fetchWishlistDemandSummary,
  lookupPromoCodeFromFirestore,
  placeOrderInFirestore,
  removeAdminMemberInFirestore,
  removeWishlistItemInFirestore,
  saveStoreSettingsInFirestore,
  saveWishlistItemInFirestore,
  seedSampleOrdersToFirestore,
  seedStarterCatalogToFirestore,
  subscribeAdmins,
  subscribeCustomerOrders,
  subscribeOrders,
  subscribeProducts,
  subscribePromoCodes,
  subscribeStoreSettings,
  subscribeUserProfile,
  subscribeWishlist,
  toggleProductStockInFirestore,
  updateOrderInFirestore,
  updateProductPriceInFirestore,
  upsertProductInFirestore,
  upsertPromoCodeInFirestore,
  upsertUserProfileInFirestore,
} from "./services/firestoreService";
import type {
  AdminMember,
  CartItem,
  CategoryFilter,
  CustomerDetails,
  GarmentColor,
  GarmentSize,
  Order,
  Product,
  PromoCodeRule,
  SortOption,
  StoreSettings,
  UserProfile,
  WishlistItem,
} from "./types";
import {
  loadCart,
  loadPromo,
  loadRecentOrderIds,
  saveCart,
  savePromo,
  saveRecentOrderIds,
} from "./utils/storage";
import { calculateCartTotals, createCartItemId } from "./utils/storeLogic";

export default function App() {
  const { user, isAdmin, signOutUser } = useFirebaseAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const [orders, setOrders] = useState<Order[]>([]);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [wishlistPendingId, setWishlistPendingId] = useState<string | null>(
    null
  );
  const [onlySavedFilter, setOnlySavedFilter] = useState(false);
  const [pendingWishlistSave, setPendingWishlistSave] = useState<{
    product: Product;
    preferredColor: GarmentColor;
    preferredSize: GarmentSize;
  } | null>(null);
  const [promoCodes, setPromoCodes] = useState<PromoCodeRule[]>([]);
  const [adminMembers, setAdminMembers] = useState<AdminMember[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(
    DEFAULT_STORE_SETTINGS
  );

  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [promoCode, setPromoCode] = useState<string | null>(() => loadPromo());
  const [activePromoRule, setActivePromoRule] = useState<PromoCodeRule | null>(
    null
  );
  const [recentOrderIds, setRecentOrderIds] = useState<string[]>(() =>
    loadRecentOrderIds()
  );

  const [activeView, setActiveView] = useState<"storefront" | "admin">(
    "storefront"
  );
  const [activeCategory, setActiveCategory] =
    useState<CategoryFilter>("All Products");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("popular");

  const [cartOpen, setCartOpen] = useState(false);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [trackingOrderId, setTrackingOrderId] = useState("");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReasonMessage, setAuthReasonMessage] = useState<string | null>(
    null
  );
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountInitialTab, setAccountInitialTab] =
    useState<AccountModalTab>("orders");

  const handleViewChange = (view: "storefront" | "admin") => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  // Subscribe strictly to live Firestore `/products` & `/settings/storefront`
  useEffect(() => {
    const unsubProducts = subscribeProducts((list) => {
      setProducts(list);
      setProductsLoading(false);
    });
    const unsubSettings = subscribeStoreSettings(setStoreSettings);
    return () => {
      unsubProducts();
      unsubSettings();
    };
  }, []);

  // Subscribe to signed-in customer's saved profile, wishlist & My Orders
  useEffect(() => {
    if (!user) {
      setUserProfile(null);
      setCustomerOrders([]);
      setWishlist([]);
      setOnlySavedFilter(false);
      setAccountModalOpen(false);
      return;
    }

    setAuthModalOpen(false);
    setAuthReasonMessage(null);
    const unsubProfile = subscribeUserProfile(user.uid, setUserProfile);
    const unsubMyOrders = subscribeCustomerOrders(user.uid, setCustomerOrders);
    const unsubWishlist = subscribeWishlist(user.uid, setWishlist);
    return () => {
      unsubProfile();
      unsubMyOrders();
      unsubWishlist();
    };
  }, [user]);

  // Complete a guest's pending heart-save automatically once signed in & verified
  useEffect(() => {
    if (!user || !user.emailVerified || !pendingWishlistSave) return;
    const itemToSave = pendingWishlistSave;
    setPendingWishlistSave(null);
    void saveWishlistItemInFirestore(user.uid, {
      productId: itemToSave.product.id,
      preferredColor: itemToSave.preferredColor,
      preferredSize: itemToSave.preferredSize,
      isExisting: wishlist.some((w) => w.productId === itemToSave.product.id),
    });
  }, [user, pendingWishlistSave, wishlist]);

  // Rehydrate stored promo rule on initial mount
  useEffect(() => {
    if (!promoCode) {
      setActivePromoRule(null);
      return;
    }
    void lookupPromoCodeFromFirestore(promoCode).then((rule) => {
      if (rule) {
        setActivePromoRule(rule);
      } else {
        setPromoCode(null);
        setActivePromoRule(null);
      }
    });
  }, [promoCode]);

  // Subscribe to Admin-only collections ONLY when verified admin is authenticated
  useEffect(() => {
    if (!isAdmin) {
      setOrders([]);
      setPromoCodes([]);
      setAdminMembers([]);
      return;
    }

    const unsubOrders = subscribeOrders(setOrders);
    const unsubPromos = subscribePromoCodes(setPromoCodes);
    const unsubAdmins = subscribeAdmins(setAdminMembers);

    return () => {
      unsubOrders();
      unsubPromos();
      unsubAdmins();
    };
  }, [isAdmin]);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  useEffect(() => {
    savePromo(promoCode);
  }, [promoCode]);

  useEffect(() => {
    saveRecentOrderIds(recentOrderIds);
  }, [recentOrderIds]);

  const deliveryConfig = {
    freeDeliveryThresholdPKR: storeSettings.freeDeliveryThresholdPKR,
    standardDeliveryFeePKR: storeSettings.standardDeliveryFeePKR,
  };
  const cartTotals = calculateCartTotals(
    cart,
    promoCode,
    activePromoRule,
    deliveryConfig
  );

  const handleAddToCart = ({
    product,
    color,
    size,
    embroidery,
  }: {
    product: Product;
    color: GarmentColor;
    size: GarmentSize;
    embroidery: string;
  }) => {
    const itemId = createCartItemId(product.id, color, size, embroidery);
    setCart((prev) => {
      const existing = prev.find((i) => i.cartItemId === itemId);
      if (existing) {
        return prev.map((i) =>
          i.cartItemId === itemId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          cartItemId: itemId,
          productId: product.id,
          name: product.name,
          category: product.category,
          pricePKR: product.pricePKR,
          color,
          size,
          embroidery,
          quantity: 1,
          image: product.image,
        },
      ];
    });
    setCartOpen(true);
  };

  const handleUpdateQuantity = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  const handleValidateAndApplyPromo = async (codeInput: string) => {
    const rule = await lookupPromoCodeFromFirestore(codeInput);
    if (!rule) {
      return {
        valid: false,
        rule: null,
        error: "Invalid or expired code. Try PHARMD10 or FAIQORA500.",
      };
    }
    setPromoCode(rule.code);
    setActivePromoRule(rule);
    return { valid: true, rule };
  };

  const handleClearPromo = () => {
    setPromoCode(null);
    setActivePromoRule(null);
  };

  const handlePlaceOrder = async (
    customer: CustomerDetails
  ): Promise<Order> => {
    const created = await placeOrderInFirestore({
      items: cart,
      customer,
      promoCode,
      promoRule: activePromoRule,
      customerUid: user?.uid ?? null,
      deliveryConfig,
    });
    setRecentOrderIds((prev) => [
      created.id,
      ...prev.filter((id) => id !== created.id),
    ]);
    setCart([]);
    setPromoCode(null);
    setActivePromoRule(null);
    return created;
  };

  const wishlistedIds = new Set(wishlist.map((item) => item.productId));

  const handleToggleWishlist = async (
    product: Product,
    preferredColor: GarmentColor,
    preferredSize: GarmentSize
  ) => {
    if (!user) {
      setPendingWishlistSave({ product, preferredColor, preferredSize });
      setAuthReasonMessage(
        `Sign in or create an account to save "${product.name}" to your favorites.`
      );
      setAuthModalOpen(true);
      return;
    }

    if (!user.emailVerified) {
      setAccountInitialTab("favorites");
      setAccountModalOpen(true);
      return;
    }

    const exists = wishlistedIds.has(product.id);
    setWishlistPendingId(product.id);
    try {
      if (exists) {
        await removeWishlistItemInFirestore(user.uid, product.id);
      } else {
        await saveWishlistItemInFirestore(user.uid, {
          productId: product.id,
          preferredColor,
          preferredSize,
          isExisting: false,
        });
      }
    } finally {
      setWishlistPendingId(null);
    }
  };

  const handleOpenWishlistModal = () => {
    if (!user) {
      setAuthReasonMessage(
        "Sign in or create an account to view and order from your saved favorites."
      );
      setAuthModalOpen(true);
      return;
    }
    setAccountInitialTab("favorites");
    setAccountModalOpen(true);
  };

  const openTrackingWithId = (orderId = "") => {
    setTrackingOrderId(orderId);
    setTrackingOpen(true);
  };

  const trackedOrderHints = isAdmin && orders.length > 0
    ? orders.slice(0, 4).map((o) => o.id)
    : customerOrders.length > 0
    ? customerOrders.slice(0, 4).map((o) => o.id)
    : recentOrderIds;

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#1E191B]">
      {activeView === "storefront" &&
        storeSettings.announcementText.trim().length > 0 && (
          <div className="no-print bg-[#5A1628] px-4 py-2 text-center text-xs font-medium tracking-wide text-[#F8ECEF]">
            {storeSettings.announcementText}
          </div>
        )}

      <Header
        activeView={activeView}
        onChangeView={handleViewChange}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartTotals.itemCount}
        wishlistCount={wishlist.length}
        isAdmin={isAdmin}
        user={user}
        onOpenAuth={() => {
          setAuthReasonMessage(null);
          setAuthModalOpen(true);
        }}
        onOpenAccount={() => {
          setAccountInitialTab("orders");
          setAccountModalOpen(true);
        }}
        onOpenWishlist={handleOpenWishlistModal}
        onOpenCart={() => setCartOpen(true)}
        onOpenTracking={() => openTrackingWithId("")}
      />

      <main className="flex-1">
        {activeView === "storefront" ? (
          <>
            <Hero
              whatsappNumber={storeSettings.whatsappNumber}
              freeDeliveryThresholdPKR={storeSettings.freeDeliveryThresholdPKR}
            />
            <ProductCatalog
              products={products}
              loading={productsLoading}
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              sortBy={sortBy}
              onSortChange={setSortBy}
              wishlistedIds={wishlistedIds}
              wishlistPendingId={wishlistPendingId}
              onlySavedFilter={onlySavedFilter}
              onToggleOnlySaved={() => setOnlySavedFilter((prev) => !prev)}
              onToggleWishlist={(product, color, size) =>
                void handleToggleWishlist(product, color, size)
              }
              onAddToCart={handleAddToCart}
              onOpenAdmin={() => handleViewChange("admin")}
              whatsappNumber={storeSettings.whatsappNumber}
            />
          </>
        ) : !isAdmin || !user ? (
          <AdminAuthGate
            onBackToStorefront={() => handleViewChange("storefront")}
          />
        ) : (
          <AdminDashboard
            adminEmail={user.email ?? ""}
            adminUid={user.uid}
            orders={orders}
            products={products}
            promoCodes={promoCodes}
            adminMembers={adminMembers}
            storeSettings={storeSettings}
            onUpdateOrder={(orderId, updates) =>
              updateOrderInFirestore(orderId, updates)
            }
            onDeleteOrder={(orderId) => deleteOrderInFirestore(orderId)}
            onToggleProductStock={(productId, nextInStock) =>
              toggleProductStockInFirestore(productId, nextInStock)
            }
            onUpdateProductPrice={(productId, newPricePKR) =>
              updateProductPriceInFirestore(productId, newPricePKR)
            }
            onSaveProduct={(product, isNew) =>
              upsertProductInFirestore(product, isNew)
            }
            onDeleteProduct={(productId) => deleteProductInFirestore(productId)}
            onSavePromoCode={(promo, isNew) =>
              upsertPromoCodeInFirestore(promo, isNew)
            }
            onDeletePromoCode={(code) => deletePromoCodeInFirestore(code)}
            onAddAdminMember={(member) =>
              addAdminMemberInFirestore({
                ...member,
                addedBy: user.email ?? user.uid,
              })
            }
            onRemoveAdminMember={(uid) => removeAdminMemberInFirestore(uid)}
            onSaveStoreSettings={(settings) =>
              saveStoreSettingsInFirestore(settings)
            }
            onFetchWishlistSummary={() => fetchWishlistDemandSummary()}
            onSeedStarterCatalog={() => seedStarterCatalogToFirestore()}
            onSeedSampleOrders={() => seedSampleOrdersToFirestore()}
            onSignOut={async () => {
              await signOutUser();
              handleViewChange("storefront");
            }}
            onBackToStorefront={() => handleViewChange("storefront")}
          />
        )}
      </main>

      <Footer
        onOpenTracking={() => openTrackingWithId("")}
        onOpenAdmin={() => handleViewChange("admin")}
        whatsappNumber={storeSettings.whatsappNumber}
        freeDeliveryThresholdPKR={storeSettings.freeDeliveryThresholdPKR}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        promoCode={promoCode}
        promoRule={activePromoRule}
        storeSettings={storeSettings}
        userEmail={user?.email}
        userDisplayName={user?.displayName}
        savedProfile={userProfile}
        onOpenAuth={() => setAuthModalOpen(true)}
        onValidateAndApplyPromo={handleValidateAndApplyPromo}
        onClearPromoCode={handleClearPromo}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onPlaceOrder={handlePlaceOrder}
        onTrackOrder={(orderId) => openTrackingWithId(orderId)}
      />

      <CustomerAuthModal
        open={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setAuthReasonMessage(null);
          setPendingWishlistSave(null);
        }}
        reasonMessage={authReasonMessage}
      />

      {user && (
        <CustomerAccountModal
          open={accountModalOpen}
          initialTab={accountInitialTab}
          onClose={() => setAccountModalOpen(false)}
          user={user}
          profile={userProfile}
          orders={customerOrders}
          products={products}
          wishlist={wishlist}
          onSaveProfile={(profileData, isNew) =>
            upsertUserProfileInFirestore(user.uid, profileData, isNew)
          }
          onRemoveWishlist={(productId) =>
            removeWishlistItemInFirestore(user.uid, productId)
          }
          onAddFromWishlist={handleAddToCart}
          onBrowseCatalog={() => {
            handleViewChange("storefront");
            document
              .getElementById("catalog")
              ?.scrollIntoView({ behavior: "smooth" });
          }}
          onTrackOrder={(orderId) => openTrackingWithId(orderId)}
          whatsappNumber={storeSettings.whatsappNumber}
        />
      )}

      <OrderTrackingModal
        open={trackingOpen}
        onClose={() => setTrackingOpen(false)}
        recentOrderIds={trackedOrderHints}
        initialOrderId={trackingOrderId}
        whatsappNumber={storeSettings.whatsappNumber}
      />

      <FloatingWhatsApp whatsappNumber={storeSettings.whatsappNumber} />
    </div>
  );
}
