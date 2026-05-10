import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";

const statuses = ["Pending", "Packed", "Sent", "Delivered"];
const categoryOptions = ["mens", "kids", "sarees", "gowns", "ethnic"];

const emptyProduct = {
  name: "",
  description: "",
  price: "",
  image: "",
  images: [],
  category: "kids",
  sizes: "S, M, L",
  available: true,
  stock: 10
};

export default function AdminPanel() {
  const [credentials, setCredentials] = useState({
    username: "Sowmyadresses",
    password: "Sowmyadresses"
  });
  const [token, setToken] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [adminError, setAdminError] = useState("");
  const [product, setProduct] = useState(emptyProduct);
  const [products, setProducts] = useState([]);
  const [photoNames, setPhotoNames] = useState([]);
  const [editingProductId, setEditingProductId] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);

  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  const loadAdminData = async (authHeaders = headers) => {
    const [ordersRes, statsRes, productsRes] = await Promise.all([
      api.get("/admin/orders", { headers: authHeaders }),
      api.get("/admin/stats", { headers: authHeaders }),
      api.get("/products")
    ]);
    setOrders(ordersRes.data);
    setStats(statsRes.data);
    setProducts(productsRes.data);
  };

  const login = async () => {
    try {
      const res = await api.post("/admin/login", credentials);
      const authHeaders = { Authorization: `Bearer ${res.data.token}` };
      setToken(res.data.token);
      setAuthorized(true);
      setAdminError("");
      loadAdminData(authHeaders).catch(() => {
        setAdminError("Logged in, but orders/products need MongoDB connection.");
      });
    } catch (error) {
      if (error.response?.status === 401) {
        alert("Invalid username or password.");
        return;
      }
      alert("Backend server is not running. Start it with npm run dev, then try again.");
    }
  };

  const resetProductForm = () => {
    setProduct(emptyProduct);
    setPhotoNames([]);
    setEditingProductId("");
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    setAdminError("");

    if (!product.images.length && !product.image) {
      setAdminError("Please choose at least one product photo before saving.");
      return;
    }

    const sizes = String(product.sizes || "")
      .split(",")
      .map((size) => size.trim().toUpperCase())
      .filter(Boolean);

    const payload = {
      ...product,
      price: Number(product.price),
      stock: Number(product.stock),
      sizes,
      image: product.images[0] || product.image,
      available: product.available && Number(product.stock) > 0
    };

    try {
      setSavingProduct(true);
      if (editingProductId) {
        await api.patch(`/products/${editingProductId}`, payload, { headers });
      } else {
        await api.post("/products", payload, { headers });
      }

      alert(editingProductId ? "Product updated successfully." : "Product added successfully.");
      resetProductForm();
      await loadAdminData();
    } catch (error) {
      const message =
        error.response?.data?.message ||
        (error.response?.status === 413
          ? "Selected photos are too large. Please use smaller images."
          : "Unable to save product. Check MongoDB connection and product details.");
      setAdminError(message);
    } finally {
      setSavingProduct(false);
    }
  };

  const selectProductPhoto = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) {
      return;
    }
    if (files.some((file) => !file.type.startsWith("image/"))) {
      alert("Please choose an image file.");
      return;
    }
    if (files.length > 6) {
      alert("Please choose up to 6 product photos.");
      return;
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      alert("Each image must be smaller than 5MB.");
      return;
    }

    Promise.all(
      files.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(file);
          })
      )
    ).then((images) => {
      setProduct((prev) => ({ ...prev, image: images[0], images }));
      setPhotoNames(files.map((file) => file.name));
    });
  };

  const updateStatus = async (id, status) => {
    await api.patch(`/admin/orders/${id}/status`, { status }, { headers });
    await loadAdminData();
  };

  const startEditProduct = (selectedProduct) => {
    setEditingProductId(selectedProduct._id);
    setProduct({
      name: selectedProduct.name || "",
      description: selectedProduct.description || "",
      price: selectedProduct.price || "",
      image: selectedProduct.image || selectedProduct.images?.[0] || "",
      images: selectedProduct.images?.length ? selectedProduct.images : [selectedProduct.image].filter(Boolean),
      category: selectedProduct.category || "mens",
      sizes: Array.isArray(selectedProduct.sizes) ? selectedProduct.sizes.join(", ") : "",
      available: selectedProduct.available !== false,
      stock: selectedProduct.stock ?? 0
    });
    setPhotoNames([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteProduct = async (selectedProduct) => {
    const confirmed = window.confirm(`Delete ${selectedProduct.name}?`);
    if (!confirmed) {
      return;
    }

    try {
      await api.delete(`/products/${selectedProduct._id}`, { headers });
      if (editingProductId === selectedProduct._id) {
        resetProductForm();
      }
      await loadAdminData();
    } catch (error) {
      setAdminError(error.response?.data?.message || "Unable to delete product.");
    }
  };

  if (!authorized) {
    return (
      <div className="page admin-auth">
        <span className="brand-pill">Admin Panel</span>
        <h2>Secure Access</h2>
        <input
          placeholder="Username"
          value={credentials.username}
          onChange={(event) => setCredentials((prev) => ({ ...prev, username: event.target.value }))}
        />
        <input
          type="password"
          placeholder="Enter password"
          value={credentials.password}
          onChange={(event) => setCredentials((prev) => ({ ...prev, password: event.target.value }))}
        />
        <button onClick={login}>Login</button>
        <Link to="/" className="text-link">Back to Store</Link>
      </div>
    );
  }

  return (
    <div className="page admin-page">
      <header className="top admin-top">
        <div>
          <span className="brand-pill">Admin Panel</span>
          <h1>Dashboard</h1>
          <p>Add products, track orders, and review income.</p>
        </div>
        <Link to="/" className="admin-link">Store</Link>
      </header>

      {stats && (
        <section className="stats">
          <article><h3>{stats.totalOrders}</h3><p>Orders</p></article>
          <article><h3>{stats.pendingOrders}</h3><p>Pending</p></article>
          <article><h3>Rs {stats.totalIncome.toLocaleString("en-IN")}</h3><p>Income</p></article>
          <article><h3>{stats.totalProducts}</h3><p>Products</p></article>
        </section>
      )}

      <section className="admin-grid">
        {adminError && <p className="admin-error">{adminError}</p>}
        <form onSubmit={saveProduct} className="admin-card product-form">
          <div className="admin-card-title">
            <h3>{editingProductId ? "Edit Product" : "Add Product"}</h3>
            {editingProductId && <button type="button" className="secondary small-btn" onClick={resetProductForm}>Cancel Edit</button>}
          </div>
          <input placeholder="Product name" value={product.name} onChange={(event) => setProduct({ ...product, name: event.target.value })} required />
          <textarea placeholder="Description" value={product.description} onChange={(event) => setProduct({ ...product, description: event.target.value })} required />
          <div className="form-row">
            <input type="number" placeholder="Price" value={product.price} onChange={(event) => setProduct({ ...product, price: event.target.value })} required />
            <input type="number" placeholder="Stock" value={product.stock} onChange={(event) => setProduct({ ...product, stock: event.target.value })} min="0" required />
          </div>
          <label className="photo-upload">
            <span>Product Photos</span>
            <input type="file" accept="image/*" multiple onChange={selectProductPhoto} />
          </label>
          {product.images.length > 0 && (
            <div className="photo-preview multi-preview">
              <div className="preview-grid">
                {product.images.map((photo, index) => (
                  <img key={photo.slice(0, 60) + index} src={photo} alt={`Selected product ${index + 1}`} />
                ))}
              </div>
              <p>{photoNames.length} photo{photoNames.length === 1 ? "" : "s"} selected</p>
            </div>
          )}
          <select value={product.category} onChange={(event) => setProduct({ ...product, category: event.target.value })}>
            {categoryOptions.map((category) => (
              <option key={category} value={category}>{category[0].toUpperCase() + category.slice(1)}</option>
            ))}
          </select>
          <input placeholder="Sizes, comma separated" value={product.sizes} onChange={(event) => setProduct({ ...product, sizes: event.target.value })} />
          <label className="toggle-row">
            <input type="checkbox" checked={product.available} onChange={(event) => setProduct({ ...product, available: event.target.checked })} />
            Available for customers
          </label>
          <button type="submit" disabled={savingProduct}>{savingProduct ? "Saving..." : editingProductId ? "Update Product" : "Add Product"}</button>
        </form>

        <div className="admin-card product-manager">
          <h3>Products</h3>
          <div className="managed-products">
            {products.length === 0 && <p className="empty-text">No products available.</p>}
            {products.map((storeProduct) => (
              <article key={storeProduct._id} className="managed-product">
                <img src={storeProduct.images?.[0] || storeProduct.image} alt={storeProduct.name} />
                <div className="managed-product-info">
                  <strong>{storeProduct.name}</strong>
                  <span>{storeProduct.category || "mens"} | Rs {Number(storeProduct.price || 0).toLocaleString("en-IN")}</span>
                  <small>Stock: {storeProduct.stock ?? 0} | {storeProduct.available === false ? "Hidden" : "Available"}</small>
                </div>
                <div className="managed-product-actions">
                  <button type="button" className="secondary small-btn" onClick={() => startEditProduct(storeProduct)}>Edit</button>
                  <button type="button" className="danger-btn small-btn" onClick={() => deleteProduct(storeProduct)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="admin-card orders-panel">
          <h3>Orders</h3>
          <div className="orders">
            {orders.length === 0 && <p className="empty-text">No orders yet.</p>}
            {orders.map((order) => (
              <article key={order._id} className="order-card">
                <p><strong>{order.customer.name}</strong> | {order.customer.phone}</p>
                <p>WhatsApp: {order.customer.whatsapp}</p>
                <p>Address: {order.customer.address}</p>
                <p>Items: {order.items.map((item) => `${item.name} x ${item.quantity}`).join(", ")}</p>
                <p>Total: Rs {order.totalAmount.toLocaleString("en-IN")}</p>
                <select value={order.status} onChange={(event) => updateStatus(order._id, event.target.value)}>
                  {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
