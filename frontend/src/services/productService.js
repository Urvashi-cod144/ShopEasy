
import axios from 'axios';

const API_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api';

const getConfig = () => {
  const token = localStorage.getItem('shopkartToken');

  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  };
};

// Get all products

const getProducts = async () => {
  const response = await axios.get(`${API_URL}/products`);

  return {
    ...response.data,

    products: (response.data.products || []).map((product) => ({
      ...product,

      // MongoDB ID
      id: String(product._id),

      // Support both image formats
      image:
        product.image ||
        product.images?.[0]?.url ||
        ''
    }))
  };
};


// Add product
const createProduct = async (productData) => {
  const response = await axios.post(
    `${API_URL}/products`,
    productData,
    getConfig()
  );

  return response.data;
};

// Update product
const updateProduct = async (id, productData) => {
  const response = await axios.put(
    `${API_URL}/products/${id}`,
    productData,
    getConfig()
  );

  return response.data;
};

// Delete product
const deleteProduct = async (id) => {
  const response = await axios.delete(
    `${API_URL}/products/${id}`,
    getConfig()
  );

  return response.data;
};

const productService = {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct
};

export default productService;
