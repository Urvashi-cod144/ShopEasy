
import { Link, useParams } from 'react-router-dom';

function ProductDetails({ products, addToCart }) {
  const { id } = useParams();

  const product = products.find(
    (item) => item.id === Number(id)
  );

  if (!product) {
    return (
      <section className="product-details">
        <h2>Product Not Found</h2>
        <Link to="/">Back to Home</Link>
      </section>
    );
  }

  return (
    <section className="product-details">

      <div className="details-image">
        <img src={product.image} alt={product.name} />
      </div>

      <div className="details-info">

        <h1>{product.name}</h1>

        <p className="details-price">
          ₹{product.price}
        </p>

        <p className="details-description">
          Discover quality and style with this amazing
          product. Shop now and enjoy a great shopping
          experience with ShopKart.
        </p>

        <p><strong>Availability:</strong> In Stock</p>

        <p><strong>Product ID:</strong> {product.id}</p>

        <button
          className="add-btn details-add-btn"
          onClick={() => addToCart(product)}
        >
          Add to Cart
        </button>

        <br />

        <Link to="/" className="back-btn">
          Back to Shopping
        </Link>

      </div>

    </section>
  );
}

export default ProductDetails;
