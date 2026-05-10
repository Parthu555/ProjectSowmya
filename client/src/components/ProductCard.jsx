export default function ProductCard({ product, onAdd, onView, animated }) {
  const isAvailable = product.available !== false && product.stock > 0;
  const stockText = isAvailable ? "Available" : "Sold out";
  const rawCollection = product.category || product.collection || (animated ? "kids" : "mens");
  const collectionText = String(rawCollection).toLowerCase() === "dresses" ? "mens" : rawCollection;
  const mainImage = product.images?.[0] || product.image;

  return (
    <article className={`product-card ${animated ? "kids-animated" : ""}`}>
      <button className="product-image-btn" onClick={() => onView(product)}>
        <img src={mainImage} alt={product.name} />
      </button>
      <div className="product-meta">
        <div className="badge-row">
          <span className={`badge ${animated ? "kids" : "adults"}`}>
            {collectionText}
          </span>
          <span className={`stock-text ${isAvailable ? "" : "sold-out"}`}>{stockText}</span>
        </div>
        <h3 className="click-title" onClick={() => onView(product)}>{product.name}</h3>
        <p>{product.description || "Premium fabric and fitting."}</p>
        <div className="product-row">
          <strong>Rs {product.price.toLocaleString("en-IN")}</strong>
          <div className="product-actions">
            <button className="ghost-btn" onClick={() => onView(product)}>View</button>
            <button onClick={() => onAdd(product)} disabled={!isAvailable}>
              {isAvailable ? "Add" : "Sold Out"}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
