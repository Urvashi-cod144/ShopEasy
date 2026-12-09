
import Razorpay from 'razorpay';
import crypto from 'crypto';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Order from '../models/Order.js';

// Initialize Razorpay
const getRazorpayInstance = () => {
  if (
    !process.env.RAZORPAY_KEY_ID ||
    !process.env.RAZORPAY_KEY_SECRET
  ) {
    throw new Error('Razorpay API keys are missing.');
  }

  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
};

// CREATE RAZORPAY PAYMENT ORDER
export const createRazorpayOrder = async (req, res, next) => {
  try {
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: 'Your cart is empty.'
      });
    }

    const quantities = new Map();

    for (const item of items) {
      const productId = String(item.productId || '');
      const quantity = Number(item.quantity);

      if (!mongoose.isValidObjectId(productId)) {
        return res.status(400).json({
          message: 'Invalid product ID.'
        });
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          message: 'Invalid product quantity.'
        });
      }

      quantities.set(
        productId,
        (quantities.get(productId) || 0) + quantity
      );
    }

    let totalAmount = 0;

    for (const [productId, quantity] of quantities) {
      const product = await Product.findById(productId);

      if (!product) {
        return res.status(404).json({
          message: 'Product not found.'
        });
      }

      if (product.stock < quantity) {
        return res.status(409).json({
          message: `${product.name}: insufficient stock.`
        });
      }

      totalAmount += product.price * quantity;
    }

    const razorpay = getRazorpayInstance();

    const paymentOrder = await razorpay.orders.create({
      amount: Math.round(totalAmount * 100),
      currency: 'INR',
      receipt: `shopkart_${Date.now()}`
    });

    res.status(201).json({
      message: 'Payment order created successfully.',
      razorpayOrderId: paymentOrder.id,
      amount: paymentOrder.amount,
      currency: paymentOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID
    });

  } catch (error) {
    next(error);
  }
};

// VERIFY RAZORPAY PAYMENT AND CREATE ORDER
export const verifyRazorpayPayment = async (req, res, next) => {
  const reservedProducts = [];

  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      items,
      shippingAddress
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        message: 'Payment details are incomplete.'
      });
    }

    const existingOrder = await Order.findOne({
      razorpayOrderId: razorpay_order_id
    });

    if (existingOrder) {
      return res.status(200).json({
        message: 'Order already created.',
        order: existingOrder
      });
    }

    const generatedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const signaturesMatch =
      generatedSignature.length === razorpay_signature.length &&
      crypto.timingSafeEqual(
        Buffer.from(generatedSignature),
        Buffer.from(razorpay_signature)
      );

    if (!signaturesMatch) {
      return res.status(400).json({
        message: 'Payment verification failed.'
      });
    }

    const addressFields = [
      'fullName',
      'phone',
      'address',
      'city',
      'state',
      'postalCode'
    ];

    const addressIsValid =
      shippingAddress &&
      addressFields.every(
        (field) =>
          typeof shippingAddress[field] === 'string' &&
          shippingAddress[field].trim().length > 0
      );

    if (!addressIsValid || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: 'Valid items and shipping details are required.'
      });
    }

    const quantities = new Map();

    for (const item of items) {
      const productId = String(item.productId || '');
      const quantity = Number(item.quantity);

      if (
        !mongoose.isValidObjectId(productId) ||
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        return res.status(400).json({
          message: 'Invalid product or quantity.'
        });
      }

      quantities.set(
        productId,
        (quantities.get(productId) || 0) + quantity
      );
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const [productId, quantity] of quantities) {
      const product = await Product.findOneAndUpdate(
        {
          _id: productId,
          stock: { $gte: quantity }
        },
        {
          $inc: { stock: -quantity }
        },
        { new: true }
      );

      if (!product) {
        const error = new Error(
          'Product is unavailable or stock is insufficient.'
        );
        error.statusCode = 409;
        throw error;
      }

      reservedProducts.push({ productId, quantity });

      orderItems.push({
        product: product._id,
        name: product.name,
        image:
          product.image ||
          product.images?.[0]?.url ||
          'https://placehold.co/400x400?text=Product',
        price: product.price,
        quantity
      });

      totalAmount += product.price * quantity;
    }

    const razorpay = getRazorpayInstance();

    const payment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      payment.order_id !== razorpay_order_id ||
      payment.status !== 'captured' ||
      payment.amount !== Math.round(totalAmount * 100)
    ) {
      const error = new Error(
        'Payment is not captured or amount does not match.'
      );
      error.statusCode = 400;
      throw error;
    }

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      totalAmount,
      paymentMethod: 'razorpay',
      paymentStatus: 'paid',
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id
    });

    res.status(201).json({
      message: 'Payment verified and order placed successfully!',
      order
    });

  } catch (error) {
    if (reservedProducts.length > 0) {
      try {
        await Promise.all(
          reservedProducts.map((item) =>
            Product.updateOne(
              { _id: item.productId },
              { $inc: { stock: item.quantity } }
            )
          )
        );
      } catch (rollbackError) {
        console.error('Stock rollback failed:', rollbackError.message);
      }
    }

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message
      });
    }

    next(error);
  }
};
