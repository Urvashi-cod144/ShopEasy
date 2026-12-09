
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

console.log('Razorpay Key ID loaded:', !!process.env.RAZORPAY_KEY_ID);
console.log('Razorpay Secret loaded:', !!process.env.RAZORPAY_KEY_SECRET);

import express from 'express';
import cors from 'cors';

import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173'
}));

app.use(express.json());

// Test API
app.get('/', (req, res) => {
  res.send('ShopKart Backend is Running!');
});

// Authentication routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    message: 'API route not found.'
  });
});

// Error handling
app.use((error, req, res, next) => {
  console.error(error);

  res.status(500).json({
    message: 'Internal server error.'
  });
});

// Connect database and start server
const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`ShopKart Backend running on port ${PORT}`);
    });

  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  }
};

startServer();
