import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'node:path';
import { seedInitialData } from './seedFleet.js';

dotenv.config({ path: path.join(import.meta.dirname, '.env') });
if (process.env.NODE_ENV === 'production') throw new Error('Demo seeding is for development only.');
try {
  await mongoose.connect(process.env.MONGO_URI);
  await seedInitialData();
} catch {
  console.error('Demo seed failed. Check database configuration.');
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
