import { useEffect, useState } from "react";
import { AdminDashboard } from "./components/AdminDashboard";
import { CartDrawer } from "./components/CartDrawer";
import { FloatingWhatsApp } from "./components/FloatingWhatsApp";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { OrderTrackingModal } from "./components/OrderTrackingModal";
import { ProductCatalog } from "./components/ProductCatalog";
import type {
  CartItem,
  CategoryFilter,
  CustomerDetails,
  GarmentColor,
  GarmentSize,
  Order,
  OrderStatus,
  Product,
  SortOption,
} from "./types";
import {
  loadCart,
  loadOrders,
  loadProducts,
  loadPromo,
  saveCart,
  saveOrders,
  saveProducts,
  savePromo,
} from "./utils/storage";
import {
  calculateCartTotals,
  createCartItemId,
  generateNextOrderId,
} from "./utils/storeLogic";

export default function App() {
  const [products, setProducts] = useState<Product[]>(() => loadProducts());
  const [orders, setOrders] = useState<Order[]>(() => loadOrders());
  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [promoCode, setPromoCode] = useState<string | null>(() => loadPromo());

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

  useEffect(() => {
    saveProducts(products);
  }, [products]);

  useEffect(() => {
    saveOrders(orders);
  }, [orders]);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  useEffect(() => {
    savePromo(promoCode);
  }, [promoCode]);

  const cartTotals = calculateCartTotals(cart, promoCode);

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

  const handlePlaceOrder = (customer: CustomerDetails): Order => {
    const totals = calculateCartTotals(cart, promoCode);
    const newOrder: Order = {
      id: generateNextOrderId(orders),
      createdAt: new Date().toISOString(),
      items: cart,
      customer: {
        ...customer,
        fullName: customer.fullName.trim(),
        phone: customer.phone.trim(),
        city: customer.city.trim(),
        address: customer.address.trim(),
        notes: customer.notes.trim(),
      },
      subtotalPKR: totals.subtotalPKR,
      discountPKR: totals.discountPKR,
      promoCode: totals.appliedPromoCode,
      deliveryFeePKR: totals.deliveryFeePKR,
      totalPKR: totals.totalPKR,
      status: "Pending",
    };

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    setPromoCode(null);
    return newOrder;
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status } : order
      )
    );
  };

  const handleToggleProductStock = (productId: string) => {
    setProducts((prev) =>
      prev.map((product) =>
        product.id === productId
          ? { ...product, inStock: !product.inStock }
          : product
      )
    );
  };

  const handleUpdateProductPrice = (productId: string, newPricePKR: number) => {
    setProducts((prev) =>
      prev.map((product) =>
        product.id === productId
          ? { ...product, pricePKR: newPricePKR }
          : product
      )
    );
  };

  const handleAddProduct = (newProduct: Product) => {
    setProducts((prev) => [newProduct, ...prev]);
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
        ) : (
          <AdminDashboard
            orders={orders}
            products={products}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onToggleProductStock={handleToggleProductStock}
            onUpdateProductPrice={handleUpdateProductPrice}
            onAddProduct={handleAddProduct}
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
        onApplyPromoCode={setPromoCode}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onPlaceOrder={handlePlaceOrder}
        onTrackOrder={(orderId) => openTrackingWithId(orderId)}
      />

      <OrderTrackingModal
        open={trackingOpen}
        onClose={() => setTrackingOpen(false)}
        orders={orders}
        initialOrderId={trackingOrderId}
      />

      <FloatingWhatsApp />
    </div>
  );
}
