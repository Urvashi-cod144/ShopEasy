
import axios from 'axios';

const API_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api';

// Common authorization headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('shopkartToken');

  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
};

// COD: Create normal order
const createOrder = async (orderData) => {
  const response = await axios.post(
    `${API_URL}/orders`,
    orderData,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Razorpay: Create payment order
const createRazorpayOrder = async (items) => {
  const response = await axios.post(
    `${API_URL}/orders/payment/create`,
    { items },
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Razorpay: Verify payment
const verifyRazorpayPayment = async (paymentData) => {
  const response = await axios.post(
    `${API_URL}/orders/payment/verify`,
    paymentData,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Get logged-in customer's orders
const getMyOrders = async () => {
  const response = await axios.get(
    `${API_URL}/orders/my-orders`,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Get all orders for admin
const getAllOrders = async () => {
  const response = await axios.get(
    `${API_URL}/orders/admin/all`,
    { headers: getAuthHeaders() }
  );

  return response.data;
};

// Update order status
const updateOrderStatus = async (orderId, status) => {
  const response = await axios.patch(
    `${API_URL}/orders/admin/${orderId}/status`,
    { status },
    { headers: getAuthHeaders() }
  );

  return response.data;
};

const orderService = {
  createOrder,
  createRazorpayOrder,
  verifyRazorpayPayment,
  getMyOrders,
  getAllOrders,
  updateOrderStatus
};

export default orderService;
