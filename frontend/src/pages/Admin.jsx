
import { useEffect, useState } from 'react';
import productService from '../services/productService';

const initialForm = {
  name: '',
  description: '',
  price: '',
  category: '',
  image: '',
  stock: 0
};

function Admin() {
  const [products, setProducts] = useState([]);
  const [formData, setFormData] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Load products
  const loadProducts = async () => {
    try {
      setLoading(true);

      const data = await productService.getProducts();
      setProducts(data.products || []);

    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        'Unable to load products.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Handle input changes
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Add or update product
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    const productData = {
      ...formData,
      price: Number(formData.price),
      stock: Number(formData.stock)
    };

    try {
      setLoading(true);

      if (editingId) {
        await productService.updateProduct(
          editingId,
          productData
        );
        setMessage('Product updated successfully!');
      } else {
        await productService.createProduct(productData);
        setMessage('Product added successfully!');
      }

      setFormData(initialForm);
      setEditingId(null);

      await loadProducts();

    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        'Unable to save product.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Edit product
  const handleEdit = (product) => {
    setEditingId(product._id);

    setFormData({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      image: product.image,
      stock: product.stock
    });

    setMessage('');
  };

  // Delete product
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;

    try {
      setLoading(true);

      await productService.deleteProduct(id);

      setMessage('Product deleted successfully!');

      await loadProducts();

    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        'Unable to delete product.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="admin-page">

      <h1>Admin Dashboard</h1>
      <p>Manage your ShopKart products.</p>

      <div className="admin-form-container">

        <h2>
          {editingId ? 'Update Product' : 'Add New Product'}
        </h2>

        <form onSubmit={handleSubmit}>

          <label>Product Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
          />

          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
          />

          <label>Price</label>
          <input
            type="number"
            name="price"
            min="0"
            value={formData.price}
            onChange={handleChange}
            required
          />

          <label>Category</label>
          <input
            type="text"
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
          />

          <label>Image URL</label>
          <input
            type="url"
            name="image"
            value={formData.image}
            onChange={handleChange}
            required
          />

          <label>Stock Quantity</label>
          <input
            type="number"
            name="stock"
            min="0"
            value={formData.stock}
            onChange={handleChange}
            required
          />

          <button
            type="submit"
            className="admin-submit-btn"
            disabled={loading}
          >
            {editingId ? 'Update Product' : 'Add Product'}
          </button>

          {editingId && (
            <button
              type="button"
              className="admin-cancel-btn"
              onClick={() => {
                setFormData(initialForm);
                setEditingId(null);
              }}
            >
              Cancel Edit
            </button>
          )}

        </form>

        {message && (
          <p className="admin-message">{message}</p>
        )}

      </div>

      <div className="admin-products">

        <h2>Manage Products</h2>

        {loading && products.length === 0 ? (
          <p>Loading products...</p>
        ) : products.length === 0 ? (
          <p>No products available in database.</p>
        ) : (
          <div className="admin-product-grid">

            {products.map((product) => (
              <div
                className="admin-product-card"
                key={product._id}
              >
                <img
                  src={product.image}
                  alt={product.name}
                />

                <h3>{product.name}</h3>

                <p>Price: ₹{product.price}</p>
                <p>Category: {product.category}</p>
                <p>Stock: {product.stock}</p>

                <div className="admin-actions">

                  <button
                    className="edit-btn"
                    onClick={() => handleEdit(product)}
                    disabled={loading}
                  >
                    Edit
                  </button>

                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(product._id)}
                    disabled={loading}
                  >
                    Delete
                  </button>

                </div>
              </div>
            ))}

          </div>
        )}

      </div>

    </section>
  );
}

export default Admin;
