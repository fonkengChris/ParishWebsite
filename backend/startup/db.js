import mongoose from 'mongoose';
import { syncAccountIndexes } from '../utils/accountIndexes.js';

export const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/parish-website';
    
    const conn = await mongoose.connect(mongoURI, {
      // MongoDB connection options
    });

    console.log(`MongoDB connected: ${conn.connection.host}`);

    // Fix old indexes that block accounts/records without a username, email or login (safe to re-run)
    await syncAccountIndexes().catch((err) =>
      console.error('Could not migrate account indexes:', err.message)
    );
    
    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('MongoDB disconnected');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('MongoDB connection closed through app termination');
      process.exit(0);
    });

    return conn;
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

