
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

const resetPassword = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const email = 'urvashi@04';
    const newPassword = 'ShopKart@2026';

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    const user = await User.findOneAndUpdate(
      { email },
      { password: hashedPassword, role: 'admin' },
      { new: true }
    );

    if (!user) {
      console.log('Admin user not found!');
    } else {
      console.log('Admin password reset successfully!');
      console.log('Email:', user.email);
      console.log('Role:', user.role);
    }
  } catch (error) {
    console.log('Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
};

resetPassword();
