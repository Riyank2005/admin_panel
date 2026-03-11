import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;

const fixAtlas = async () => {
    try {
        console.log('--- 🔗 CONNECTING TO ATLAS ---');
        console.log('URI:', MONGO_URI.replace(/:([^:@]{3,})@/, ':***@'));
        
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected successfully!');

        const db = mongoose.connection.db;
        const collections = await db.listCollections().toArray();
        const collectionNames = collections.map(c => c.name);
        
        console.log('\n--- 📂 COLLECTIONS FOUND ---');
        console.log(collectionNames.join(', '));

        // 1. Check for player collection name
        let playerCollection = 'players';
        if (collectionNames.includes('users') && !collectionNames.includes('players')) {
            playerCollection = 'users';
            console.log('💡 Found "users" collection instead of "players". Mapping accordingly.');
        } else if (collectionNames.includes('players')) {
            console.log('✅ Found "players" collection.');
        } else {
            console.log('⚠️ No player/user collection found yet.');
        }

        // 2. Create Admin Account
        console.log('\n--- 🔐 SETTING UP ADMIN ---');
        const AdminSchema = new mongoose.Schema({
            username: { type: String, required: true, unique: true },
            email: { type: String, required: true, unique: true },
            password: { type: String, required: true },
            clearanceLevel: { type: String, default: 'SUPER_ADMIN' }
        }, { timestamps: true });

        const Admin = mongoose.models.Admin || mongoose.model('Admin', AdminSchema);

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('admin123', salt);

        const adminData = {
            username: 'admin',
            email: 'admin@chess.com',
            password: hashedPassword,
            clearanceLevel: 'SUPER_ADMIN'
        };

        const existing = await Admin.findOne({ username: 'admin' });
        if (existing) {
            await Admin.updateOne({ username: 'admin' }, adminData);
            console.log('✅ Existing "admin" updated with password: admin123');
        } else {
            await Admin.create(adminData);
            console.log('✅ Created new Admin: "admin" / "admin123"');
        }

        console.log('\n--- ✨ NEXT STEPS ---');
        console.log('1. Go to your Admin Panel in the browser.');
        console.log('2. LOG OUT (or clear your browser cookies/localStorage).');
        console.log('3. Login with: admin / admin123');
        if (playerCollection === 'users') {
            console.log('4. NOTE: I will automatically update your code to look for the "users" collection.');
        }

        process.exit(0);
    } catch (e) {
        console.error('❌ Error:', e);
        process.exit(1);
    }
};

fixAtlas();
