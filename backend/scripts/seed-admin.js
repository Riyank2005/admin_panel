import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Admin from '../models/Admin.js';
import connectDB from '../config/db.js';

// Load .env from the project root (one level up from /scripts)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

connectDB();

const createAdmin = async () => {
    // Read credentials from environment variables, fall back to safe defaults
    const username = process.env.ADMIN_USERNAME || 'admin';
    const password = process.env.ADMIN_PASSWORD || 'admin123';
    const email    = process.env.ADMIN_EMAIL    || 'admin@chess.com';

    try {
        // Clear existing admins
        await Admin.deleteMany({});
        console.log('Cleared existing admins');

        // Create admin account using env-sourced credentials
        await Admin.create({
            username,
            email,
            phone: '0000000000',
            password,
            clearanceLevel: 'SUPER_ADMIN'
        });

        console.log(`\n✅ Admin account created successfully!\n`);
        console.log(`📋 Admin Details:`);
        console.log(`   Username: ${username}`);
        console.log(`   Email:    ${email}`);
        console.log(`   Password: ${password}`);
        console.log(`   Clearance Level: SUPER_ADMIN\n`);
        console.log(`🔐 You can now login with these credentials at /login\n`);

        process.exit(0);
    } catch (error) {
        console.error('Error creating admin:', error);
        process.exit(1);
    }
};

createAdmin();

