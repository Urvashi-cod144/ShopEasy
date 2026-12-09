
import express from 'express';

import {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus
} from '../controllers/orderController.js';
import {
  createRazorpayOrder,
  verifyRazorpayPayment
} from '../controllers/paymentController.js';

import {
  protect,
  authorize
} from '../middleware/authMiddleware.js';

const router = express.Router();

// Customer routes
router.post('/', protect, createOrder);

router.get('/my-orders', protect, getMyOrders);

// Razorpay payment routes
router.post(
  '/payment/create',
  protect,
  createRazorpayOrder
);

router.post(
  '/payment/verify',
  protect,
  verifyRazorpayPayment
);

// Admin routes
router.get(
  '/admin/all',
  protect,
  authorize('admin'),
  getAllOrders
);

router.patch(
  '/admin/:id/status',
  protect,
  authorize('admin'),
  updateOrderStatus
);

export default router;
