import mongoose from 'mongoose';
import { ensureParishionerIndexes } from '../models/Parishioner.js';

export const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/parish-website';
    
    const conn = await mongoose.connect(mongoURI, {
      // MongoDB connection options
    });

    console.log(`MongoDB connected: ${conn.connection.host}`);

    // One-off index migration for parishioner records without accounts (safe to re-run)
    await ensureParishionerIndexes().catch((err) =>
      console.error('Could not migrate parishioner indexes:', err.message)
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

