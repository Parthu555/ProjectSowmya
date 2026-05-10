import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import {
  addItemToStoredCart,
  getStoredCustomer,
  hasCustomerProfile,
  setStoredCustomer
} from "../utils/shopStorage";

const FALLBACK_SIZES = ["XS", "S", "M", "L", "XL"];

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [product, setProduct] = useState(location.state?.product || null);
  const [selectedSize, setSelectedSize] = useState("M");
  const [activeImage, setActiveImage] = useState(location.state?.product?.images?.[0] || location.state?.product?.image || "");
  const [customer, setCustomer] = useState(getStoredCustomer);
  const [showGate, setShowGate] = useState(false);
  const [showAdded, setShowAdded] = useState(false);

  useEffect(() => {
    const loadProduct = async () => {
      if (product) {
        return;
      }
      const res = await api.get("/products");
      const found = (res.data || []).find((item) => (item._id || item.id) === id);
      setProduct(found || null);
    };
    loadProduct().catch(() => {});
  }, [id, product]);

  const sizes = useMemo(() => product?.sizes?.length ? product.sizes : FALLBACK_SIZES, [product]);
  const isAvailable = product.available !== false && product.stock > 0;
  const productImages = useMemo(() => product?.images?.length ? product.images : [product?.image].filter(Boolean), [product]);

  useEffect(() => {
    if (sizes.length && !sizes.includes(selectedSize)) {
      setSelectedSize(sizes[0]);
    }
  }, [selectedSize, sizes]);

  useEffect(() => {
    if (productImages.length && !productImages.includes(activeImage)) {
      setActiveImage(productImages[0]);
    }
  }, [activeImage, productImages]);

  const addToCart = () => {
    if (!product || !isAvailable) {
      return;
    }
    if (!hasCustomerProfile(customer)) {
      setShowGate(true);
      return;
    }
    addItemToStoredCart({ ...product, selectedSize });
    setShowAdded(true);
  };

  if (!product) {
    return (
      <div className="page">
        <p>Product not found.</p>
        <Link to="/">Back to store</Link>
      </div>
    );
  }

  return (
    <div className="page detail-page">
      <header className="detail-top">
        <button type="button" className="ghost-btn" onClick={() => navigate(-1)}>
          Back
        </button>
        <Link to="/" className="ghost-btn">Store</Link>
      </header>

      <div className="detail-gallery">
        <img className="detail-image" src={activeImage || product.image} alt={product.name} />
        {productImages.length > 1 && (
          <div className="thumb-list">
            {productImages.map((photo, index) => (
              <button
                key={photo.slice(0, 60) + index}
                type="button"
                className={`thumb-btn ${activeImage === photo ? "active-thumb" : ""}`}
                onClick={() => setActiveImage(photo)}
              >
                <img src={photo} alt={`${product.name} view ${index + 1}`} />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="detail-card">
        <h2>{product.name}</h2>
        <p className="detail-price">Rs {product.price.toLocaleString("en-IN")}</p>
        <span className={`detail-stock ${isAvailable ? "" : "sold-out"}`}>
          {isAvailable ? `${product.stock} available` : "Currently unavailable"}
        </span>
        <p className="detail-desc">
          {product.description || "Premium quality dress designed for comfort and style."}
        </p>
        <div className="size-row">
          <p>Select Size</p>
          <div className="size-list">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                className={`size-btn ${selectedSize === size ? "active-size" : ""}`}
                onClick={() => setSelectedSize(size)}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="sticky-actions">
        <button type="button" className="secondary" onClick={() => navigate("/")}>
          Continue Browsing
        </button>
        <button type="button" onClick={addToCart} disabled={!isAvailable}>
          {isAvailable ? "Add to Cart" : "Sold Out"}
        </button>
      </div>

      {showAdded && (
        <div className="cart-toast">
          <p>Added to cart</p>
          <div className="toast-actions single-action">
            <button type="button" onClick={() => navigate("/?cart=open")}>View Cart</button>
          </div>
        </div>
      )}

      {showGate && (
        <div className="modal">
          <form
            className="modal-card"
            onSubmit={(event) => {
              event.preventDefault();
              setStoredCustomer(customer);
              setShowGate(false);
              addItemToStoredCart({ ...product, selectedSize });
              setShowAdded(true);
            }}
          >
            <h3>Delivery Details</h3>
            <input placeholder="Name" value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} required />
            <input placeholder="Phone number" value={customer.phone} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} required />
            <input placeholder="WhatsApp number" value={customer.whatsapp} onChange={(event) => setCustomer({ ...customer, whatsapp: event.target.value })} required />
            <textarea placeholder="Address" value={customer.address} onChange={(event) => setCustomer({ ...customer, address: event.target.value })} required />
            <button type="submit">Save & Add</button>
            <button type="button" className="secondary" onClick={() => setShowGate(false)}>Cancel</button>
          </form>
        </div>
      )}
    </div>
  );
}
