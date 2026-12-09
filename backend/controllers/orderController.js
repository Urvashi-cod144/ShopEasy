
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

// PLACE ORDER
export const createOrder = async (req, res, next) => {
  const reservedProducts = [];

  try {
    const { items, shippingAddress } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: 'Your cart is empty.'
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

    if (!addressIsValid) {
      return res.status(400).json({
        message: 'Please provide complete shipping details.'
      });
    }

    // Validate and combine duplicate product IDs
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

    const orderItems = [];
    let totalAmount = 0;

    // Check and decrease stock atomically, one product at a time
    for (const [productId, quantity] of quantities) {
      const product = await Product.findOneAndUpdate(
        {
          _id: productId,
          stock: { $gte: quantity }
        },
        {
          $inc: { stock: -quantity }
        },
        {
          new: true
        }
      );

      if (!product) {
        const existingProduct = await Product.findById(
          productId
        ).select('name stock');

        const error = new Error(
          existingProduct
            ? `${existingProduct.name}: only ${existingProduct.stock} items available.`
            : 'Product not found.'
        );

        error.statusCode = existingProduct ? 409 : 404;
        throw error;
      }

      reservedProducts.push({
        productId,
        quantity
      });

      // Always use price from MongoDB, not frontend
      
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

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      totalAmount
    });

    return res.status(201).json({
      message: 'Order placed successfully!',
      order
    });

  } catch (error) {
    // Restore reserved stock if order creation fails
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
        console.error(
          'Stock rollback failed:',
          rollbackError.message
        );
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

// GET CUSTOMER ORDERS
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({
      user: req.user._id
    }).sort({ createdAt: -1 });

    res.status(200).json({
      count: orders.length,
      orders
    });

  } catch (error) {
    next(error);
  }
};




// GET ALL ORDERS (ADMIN ONLY)
export const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: orders.length,
      orders
    });

  } catch (error) {
    next(error);
  }
};

// UPDATE ORDER STATUS (ADMIN ONLY)
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      'placed',
      'processing',
      'shipped',
      'delivered'
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid order status.'
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      {
        new: true,
        runValidators: true
      }
    ).populate('user', 'name email');

    if (!order) {
      return res.status(404).json({
        message: 'Order not found.'
      });
    }

    res.status(200).json({
      message: 'Order status updated successfully!',
      order
    });

  } catch (error) {
    next(error);
  }
};
