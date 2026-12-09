
import { Link } from 'react-router-dom';

function ProductCard({ product, addToCart }) {
  const imageUrl =
    product.image ||
    product.images?.[0]?.url ||
    'https://placehold.co/300x300?text=No+Image';

  return (
    <div className="product-card">
      <img src={imageUrl} alt={product.name || 'Product'} />

      <div className="product-info">
        <h3>{product.name}</h3>

        <p className="price">
          ₹{product.price}
        </p>

        <button
          className="add-btn"
          onClick={() => addToCart(product)}
        >
          Add to Cart
        </button>

        <Link
          to={`/product/${product.id || product._id}`}
          className="details-btn"
        >
          View Details
        </Link>
      </div>
    </div>
  );
}

export default ProductCard;
