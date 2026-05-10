import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import ProductCard from "../components/ProductCard";
import {
  addItemToStoredCart,
  getStoredCart,
  getStoredCustomer,
  hasCustomerProfile,
  setStoredCart,
  setStoredCustomer
} from "../utils/shopStorage";

const COLLECTIONS = ["all", "mens", "kids", "sarees", "gowns", "ethnic"];

const MOCK_PRODUCTS = [
  { id: "mk1", name: "Twinkle Star Frock", description: "Shimmer net frock with soft cotton lining for parties.", price: 1299, image: "https://images.unsplash.com/photo-1581044777550-4cfa60707c03?auto=format&fit=crop&w=1200&q=80", type: "kids", category: "kids", sizes: ["S", "M", "L"], available: true, stock: 10 },
  { id: "mk2", name: "Cotton Shirt Set", description: "Comfortable shirt and trouser set for everyday outings.", price: 1099, image: "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=1200&q=80", type: "kids", category: "mens", sizes: ["S", "M"], available: true, stock: 8 },
  { id: "mk3", name: "Royal Birthday Gown", description: "Premium layered gown with pearl details.", price: 1899, image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80", type: "kids", category: "gowns", sizes: ["M", "L"], available: true, stock: 5 },
  { id: "ma1", name: "Classic Linen Shirt", description: "Lightweight and breathable shirt for everyday style.", price: 1699, image: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=1200&q=80", type: "adults", category: "mens", sizes: ["S", "M", "L", "XL"], available: true, stock: 12 },
  { id: "ma2", name: "Silk Festive Saree", description: "Premium festive saree with elegant woven border.", price: 3299, image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=80", type: "adults", category: "sarees", sizes: ["Free"], available: true, stock: 9 },
  { id: "ma3", name: "Soft Linen Kurta", description: "Simple modern design for comfortable all-day wear.", price: 1499, image: "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1200&q=80", type: "adults", category: "ethnic", sizes: ["M", "L", "XL"], available: true, stock: 6 }
];

const normalizeCollection = (category) => {
  const normalized = String(category || "").toLowerCase();
  return normalized === "dresses" ? "mens" : normalized;
};

const inferCollection = (product) => {
  if (product.category) {
    return normalizeCollection(product.category);
  }
  if (product.collection) {
    return normalizeCollection(product.collection);
  }
  const name = `${product.name || ""} ${product.description || ""}`.toLowerCase();
  if (product.type === "kids") {
    return "kids";
  }
  if (name.includes("saree")) {
    return "sarees";
  }
  if (name.includes("gown")) {
    return "gowns";
  }
  if (name.includes("ethnic") || name.includes("kurta")) {
    return "ethnic";
  }
  return "mens";
};

export default function HomePage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [collection, setCollection] = useState("all");
  const [cart, setCart] = useState(getStoredCart);
  const [pendingProduct, setPendingProduct] = useState(null);
  const [showCustomerGate, setShowCustomerGate] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showCartToast, setShowCartToast] = useState(false);
  const [cartPulse, setCartPulse] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [customer, setCustomer] = useState(getStoredCustomer);
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const res = await api.get("/products");
        setProducts(Array.isArray(res.data) && res.data.length ? res.data : MOCK_PRODUCTS);
      } catch {
        setProducts(MOCK_PRODUCTS);
      }
    };
    loadProducts();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("cart") === "open") {
      setShowCart(true);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const visibleProducts = useMemo(() => {
    if (collection === "all") {
      return products;
    }
    return products.filter((product) => inferCollection(product) === collection);
  }, [products, collection]);
  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);
  const deliveryFee = useMemo(() => {
    const normalized = customer.address.toLowerCase();
    if (!normalized.trim()) return 80;
    if (normalized.includes("hyderabad")) return 35;
    if (normalized.includes("telangana")) return 50;
    if (["delhi", "mumbai", "bengaluru", "chennai"].some((city) => normalized.includes(city))) return 60;
    return 80;
  }, [customer.address]);
  const total = subtotal + (cart.length ? deliveryFee : 0);
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const hasProfile = hasCustomerProfile(customer);

  const insertProductToCart = (product) => {
    const updated = addItemToStoredCart(product);
    setCart(updated);
    setCartPulse(true);
    setShowCartToast(true);
    setTimeout(() => setCartPulse(false), 420);
  };

  const addToCart = (product) => {
    if (!hasProfile) {
      setPendingProduct(product);
      setShowCustomerGate(true);
      return;
    }
    insertProductToCart(product);
  };

  const updateQty = (productId, selectedSize, delta) => {
    setCart((prev) => {
      const nextCart = prev
        .map((item) =>
          item.productId === productId && (item.selectedSize || "") === (selectedSize || "")
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0);
      setStoredCart(nextCart);
      return nextCart;
    });
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    try {
      setPlacingOrder(true);
      await api.post("/orders", { customer, items: cart, paymentMethod });
      setCart([]);
      setStoredCart([]);
      setShowCheckout(false);
      setPaymentMethod("cod");
      alert("Order placed successfully.");
    } catch (error) {
      const message =
        error.response?.data?.message ||
        "Unable to place order. Please make sure the backend server is running on http://localhost:5000.";
      alert(message);
    } finally {
      setPlacingOrder(false);
    }
  };

  const saveCustomerBeforeCart = (event) => {
    event.preventDefault();
    setStoredCustomer(customer);
    setShowCustomerGate(false);
    if (pendingProduct) {
      insertProductToCart(pendingProduct);
      setPendingProduct(null);
    }
  };

  return (
    <div className="page">
      <header className="top">
        <div className="brand-block">
          <span className="brand-pill">Sowmya</span>
          <h1>Sowmya Dresses</h1>
          <p>Pretty fashion collections</p>
        </div>
        <button type="button" className={`cart-icon-btn ${cartPulse ? "pulse" : ""}`} onClick={() => setShowCart(true)} aria-label="Open cart">
          <span className="cart-icon">Bag</span>
          <span className="cart-counter">{cartCount}</span>
        </button>
      </header>

      <section className="tabs">
        {COLLECTIONS.map((item) => (
          <button
            key={item}
            className={collection === item ? "active" : ""}
            onClick={() => setCollection(item)}
          >
            {item[0].toUpperCase() + item.slice(1)}
          </button>
        ))}
      </section>

      <section className="products">
        {visibleProducts.length ? (
          visibleProducts.map((product) => (
            <ProductCard
              key={product._id || product.id}
              product={product}
              onAdd={addToCart}
              onView={(selectedProduct) =>
                navigate(`/product/${selectedProduct._id || selectedProduct.id}`, { state: { product: selectedProduct } })
              }
              animated={inferCollection(product) === "kids"}
            />
          ))
        ) : (
          <p className="empty-text">No products available in this category.</p>
        )}
      </section>

      {!hasProfile && (
        <section className="profile-alert">
          Add delivery details before adding products to cart.
          <button type="button" onClick={() => setShowCustomerGate(true)}>Add Details</button>
        </section>
      )}

      {showCartToast && (
        <div className="cart-toast">
          <p>Added to cart</p>
          <div className="toast-actions single-action">
            <button type="button" onClick={() => { setShowCart(true); setShowCartToast(false); }}>View cart</button>
          </div>
        </div>
      )}

      {showCart && (
        <div className="cart-drawer-wrap" onClick={() => setShowCart(false)}>
          <aside className="cart-drawer" onClick={(event) => event.stopPropagation()}>
            <div className="cart-drawer-head">
              <h2>Cart ({cartCount})</h2>
              <button type="button" className="drawer-close" onClick={() => setShowCart(false)}>✕</button>
            </div>
            <div className="cart-drawer-body">
              {cart.length === 0 && <p className="empty-text">Your cart is empty.</p>}
              {cart.map((item) => (
                <div key={`${item.productId}-${item.selectedSize || "default"}`} className="cart-item">
                  <div>
                    <span>{item.name}</span>
                    {item.selectedSize && <small>Size: {item.selectedSize}</small>}
                    <small>Rs {item.price.toLocaleString("en-IN")} each</small>
                  </div>
                  <div className="qty-controls">
                    <button type="button" onClick={() => updateQty(item.productId, item.selectedSize, -1)}>-</button>
                    <strong>{item.quantity}</strong>
                    <button type="button" onClick={() => updateQty(item.productId, item.selectedSize, 1)}>+</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="cart-drawer-foot">
              <div className="price-summary">
                <p>Subtotal <span>Rs {subtotal.toLocaleString("en-IN")}</span></p>
                <p>Delivery <span>Rs {(cart.length ? deliveryFee : 0).toLocaleString("en-IN")}</span></p>
                <h3>Total <span>Rs {total.toLocaleString("en-IN")}</span></h3>
              </div>
              <button disabled={!cart.length} onClick={() => { setShowCart(false); setShowCheckout(true); }}>Checkout</button>
            </div>
          </aside>
        </div>
      )}

      {showCheckout && (
        <div className="modal">
          <form className="modal-card" onSubmit={placeOrder}>
            <h3>Customer Details</h3>
            <input placeholder="Name" value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} required />
            <input placeholder="Phone number" value={customer.phone} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} required />
            <input placeholder="WhatsApp number" value={customer.whatsapp} onChange={(event) => setCustomer({ ...customer, whatsapp: event.target.value })} required />
            <textarea placeholder="Address" value={customer.address} onChange={(event) => setCustomer({ ...customer, address: event.target.value })} required />
            <p className="delivery-note">Delivery fee from address: Rs {deliveryFee.toLocaleString("en-IN")}</p>
            <div className="payment-options">
              <p>Payment Method</p>
              <label><input type="radio" name="paymentMethod" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} />Cash on Delivery</label>
              <label><input type="radio" name="paymentMethod" checked={paymentMethod === "phonepe"} onChange={() => setPaymentMethod("phonepe")} />PhonePe QR</label>
              {paymentMethod === "phonepe" && (
                <div className="phonepe-qr">
                  <img
                    src="/phonepe-qr.png"
                    alt="PhonePe QR code"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                  <small>Scan the PhonePe QR, complete payment, then place the order.</small>
                </div>
              )}
            </div>
            <button type="submit" disabled={placingOrder || !cart.length}>
              {placingOrder ? "Placing..." : "Place Order"}
            </button>
            <button type="button" className="secondary" onClick={() => setShowCheckout(false)}>Cancel</button>
          </form>
        </div>
      )}

      {showCustomerGate && (
        <div className="modal">
          <form className="modal-card" onSubmit={saveCustomerBeforeCart}>
            <h3>Delivery Details</h3>
            <input placeholder="Name" value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} required />
            <input placeholder="Phone number" value={customer.phone} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} required />
            <input placeholder="WhatsApp number" value={customer.whatsapp} onChange={(event) => setCustomer({ ...customer, whatsapp: event.target.value })} required />
            <textarea placeholder="Address" value={customer.address} onChange={(event) => setCustomer({ ...customer, address: event.target.value })} required />
            <button type="submit">Save & Continue</button>
            <button type="button" className="secondary" onClick={() => setShowCustomerGate(false)}>Cancel</button>
          </form>
        </div>
      )}
    </div>
  );
}
