
import Product from '../models/Product.js';

// GET ALL PRODUCTS
export const getProducts = async (req, res, next) => {
  try {
    const products = await Product.find().sort({
      createdAt: -1
    });

    res.status(200).json({
      count: products.length,
      products
    });
  } catch (error) {
    next(error);
  }
};

// GET SINGLE PRODUCT
export const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: 'Product not found.'
      });
    }

    res.status(200).json({ product });
  } catch (error) {
    next(error);
  }
};

// CREATE PRODUCT
export const createProduct = async (req, res, next) => {
  try {
    const product = await Product.create(req.body);

    res.status(201).json({
      message: 'Product created successfully!',
      product
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE PRODUCT
export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!product) {
      return res.status(404).json({
        message: 'Product not found.'
      });
    }

    res.status(200).json({
      message: 'Product updated successfully!',
      product
    });
  } catch (error) {
    next(error);
  }
};

// DELETE PRODUCT
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(
      req.params.id
    );

    if (!product) {
      return res.status(404).json({
        message: 'Product not found.'
      });
    }

    res.status(200).json({
      message: 'Product deleted successfully!'
    });
  } catch (error) {
    next(error);
  }
};
