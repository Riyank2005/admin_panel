import mongoose from 'mongoose';
import config from './config.js';
import Admin from '../models/Admin.js';

const connectDB = async () => {
    try {
        const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || config.mongoURI;
        
        if (!mongoUri || mongoUri.includes('localhost') && process.env.NODE_ENV === 'production') {
            console.error('[DB] ❌ CRITICAL: No Cloud MongoDB URI provided for production!');
            if (process.env.NODE_ENV === 'production') process.exit(1);
        }

        const isAtlas = mongoUri.includes('mongodb+srv');
        console.log(`[DB] 🔗 Connecting to ${isAtlas ? 'MongoDB Atlas (Cloud)' : 'Local MongoDB'}...`);

        const conn = await mongoose.connect(mongoUri, {
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
            connectTimeoutMS: 5000,
        });

        console.log(`[DB] ✅ MongoDB Connected: ${conn.connection.host}`);
        console.log(`[DB] 📂 Database Name: ${conn.connection.name}`);

        // Initialization: Ensure Master Admin exists
        try {
            const adminCount = await Admin.countDocuments();
            if (adminCount === 0) {
                console.log('[INIT] 👑 No administrators detected. Bootstrapping master account...');
                await Admin.create({
                    username: process.env.ADMIN_USERNAME || 'admin',
                    email: process.env.ADMIN_EMAIL || 'admin@example.com',
                    password: process.env.ADMIN_PASSWORD || 'adminpassword123',
                    clearanceLevel: 'SUPER_ADMIN'
                });
                console.log(`[INIT] ✅ Master Admin created in ${conn.connection.name}`);
            } else {
                console.log(`[INIT] 🛡️  Registry active: ${adminCount} administrator(s) verified.`);
            }
        } catch (initErr) {
            console.error(`[INIT] ⚠️ Initialization warning: ${initErr.message}`);
        }

    } catch (error) {
        console.error(`[DB] ❌ MongoDB Connection Error: ${error.message}`);
        if (error.message.includes('IP not whitelisted')) {
            console.error(`[DB] 🛡️  RESTRICTION: Your IP is not whitelisted in MongoDB Atlas.`);
        }
        console.error(`[DB] ⚠️  Fatal database error. Some features will be unavailable.`);
    }
};

export default connectDB;
