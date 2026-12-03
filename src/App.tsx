import { useEffect, useState } from "react";
import { AdminAuthGate } from "./components/AdminAuthGate";
import { AdminDashboard } from "./components/AdminDashboard";
import { CartDrawer } from "./components/CartDrawer";
import { FloatingWhatsApp } from "./components/FloatingWhatsApp";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { OrderTrackingModal } from "./components/OrderTrackingModal";
import { ProductCatalog } from "./components/ProductCatalog";
import { useFirebaseAuth } from "./context/FirebaseContext";
import { SEED_PRODUCTS } from "./data/seedData";
import {
  addAdminMemberInFirestore,
  deleteOrderInFirestore,
  deleteProductInFirestore,
  deletePromoCodeInFirestore,
  lookupPromoCodeFromFirestore,
  placeOrderInFirestore,
  removeAdminMemberInFirestore,
  seedStorefrontToFirestore,
  subscribeAdmins,
  subscribeOrders,
  subscribeProducts,
  subscribePromoCodes,
  toggleProductStockInFirestore,
  updateOrderInFirestore,
  updateProductPriceInFirestore,
  upsertProductInFirestore,
  upsertPromoCodeInFirestore,
} from "./services/firestoreService";
import type {
  AdminMember,
  CartItem,
  CategoryFilter,
  CustomerDetails,
  GarmentColor,
  GarmentSize,
  Order,
  OrderStatus,
  Product,
  PromoCodeRule,
  SortOption,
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

  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [productsFromFirestore, setProductsFromFirestore] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [promoCodes, setPromoCodes] = useState<PromoCodeRule[]>([]);
  const [adminMembers, setAdminMembers] = useState<AdminMember[]>([]);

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

  const handleViewChange = (view: "storefront" | "admin") => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  // Subscribe to public product catalog from Firestore
  useEffect(() => {
    const unsub = subscribeProducts((list, fromFirestore) => {
      setProducts(list);
      setProductsFromFirestore(fromFirestore);
    });
    return () => unsub();
  }, []);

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

  const cartTotals = calculateCartTotals(cart, promoCode, activePromoRule);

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

  const openTrackingWithId = (orderId = "") => {
    setTrackingOrderId(orderId);
    setTrackingOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#1E191B]">
      <Header
        activeView={activeView}
        onChangeView={handleViewChange}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartTotals.itemCount}
        isAdmin={isAdmin}
        onOpenCart={() => setCartOpen(true)}
        onOpenTracking={() => openTrackingWithId("")}
      />

      <main className="flex-1">
        {activeView === "storefront" ? (
          <>
            <Hero />
            <ProductCatalog
              products={products}
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              sortBy={sortBy}
              onSortChange={setSortBy}
              onAddToCart={handleAddToCart}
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
            productsFromFirestore={productsFromFirestore}
            promoCodes={promoCodes}
            adminMembers={adminMembers}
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
            onSeedSampleData={() => seedStorefrontToFirestore()}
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
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        promoCode={promoCode}
        promoRule={activePromoRule}
        onValidateAndApplyPromo={handleValidateAndApplyPromo}
        onClearPromoCode={handleClearPromo}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onPlaceOrder={handlePlaceOrder}
        onTrackOrder={(orderId) => openTrackingWithId(orderId)}
      />

      <OrderTrackingModal
        open={trackingOpen}
        onClose={() => setTrackingOpen(false)}
        recentOrderIds={
          isAdmin && orders.length > 0
            ? orders.slice(0, 4).map((o) => o.id)
            : recentOrderIds
        }
        initialOrderId={trackingOrderId}
      />

      <FloatingWhatsApp />
    </div>
  );
}
