import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Admin from './models/Admin.js';
import config from './config/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const resetAdminPassword = async () => {
    try {
        const mongoUri = config.mongoURI || process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/chessmate';
        console.log(`[RESET] 🔗 Connecting to MongoDB...`);
        
        await mongoose.connect(mongoUri);
        console.log(`[RESET] ✅ Connected.`);

        const adminUsername = process.env.ADMIN_USERNAME || 'admin';
        const newPassword = process.env.ADMIN_PASSWORD || 'admin123';

        const admin = await Admin.findOne({ username: adminUsername });

        if (admin) {
            console.log(`[RESET] 👑 Admin found: ${adminUsername}. Updating password...`);
            admin.password = newPassword;
            await admin.save();
            console.log(`[RESET] ✅ Password updated successfully for ${adminUsername}.`);
        } else {
            console.log(`[RESET] ⚠️  Admin '${adminUsername}' not found. Creating new admin...`);
            await Admin.create({
                username: adminUsername,
                email: process.env.ADMIN_EMAIL || 'admin@example.com',
                password: newPassword,
                clearanceLevel: 'SUPER_ADMIN'
            });
            console.log(`[RESET] ✅ Admin created with username '${adminUsername}'.`);
        }

        process.exit(0);
    } catch (error) {
        console.error(`[RESET] ❌ Error: ${error.message}`);
        if (error.message.includes('IP not whitelisted') || error.message.includes('querySrv ESERVFAIL')) {
            console.log('\n---------------------------------------------------------');
            console.log('🛡️  SECURITY ALERT: IP ACCESS DENIED');
            console.log('To fix this, go to your MongoDB Atlas dashboard:');
            console.log('1. Click "Network Access" on the left sidebar.');
            console.log('2. Click "Add IP Address".');
            console.log('3. Click "Allow Access From Anywhere" (0.0.0.0/0).');
            console.log('4. Wait 1 minute for it to activate and try again.');
            console.log('---------------------------------------------------------\n');
        }
        process.exit(1);
    }
};

resetAdminPassword();
