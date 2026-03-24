import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Admin from './models/Admin.js';
import Player from './models/Player.js';
import config from './config/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const promoteUser = async (identifier) => {
    try {
        const mongoUri = config.mongoURI || process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/chessmate';
        console.log(`[PROMOTE] 🔗 Connecting to MongoDB...`);
        
        await mongoose.connect(mongoUri);
        console.log(`[PROMOTE] ✅ Connected.`);

        // Try to find the user in Player collection
        const player = await Player.findOne({ 
            $or: [
                { username: identifier }, 
                { email: identifier },
                { _id: mongoose.isValidObjectId(identifier) ? identifier : new mongoose.Types.ObjectId() }
            ] 
        });

        if (!player) {
            console.log(`[PROMOTE] ⚠️  User '${identifier}' not found in Player collection.`);
            process.exit(1);
        }

        console.log(`[PROMOTE] 👤 Found Player: ${player.username} (${player.email})`);

        // Check if already an admin
        const adminExists = await Admin.findOne({ email: player.email });
        if (adminExists) {
            console.log(`[PROMOTE] ⚠️  User is already in Admin collection.`);
            process.exit(0);
        }

        // Create Admin record
        console.log(`[PROMOTE] 👑 Promoting to Admin...`);
        await Admin.create({
            _id: player._id, // Keep the same ID so tokens remain valid
            username: player.username,
            email: player.email,
            password: player.password, // This is already hashed
            phone: player.phone,
            clearanceLevel: 'SUPER_ADMIN'
        });

        // Optionally remove from Player collection
        // await Player.findByIdAndDelete(player._id);
        // console.log(`[PROMOTE] 🗑️ Removed from Player collection.`);

        console.log(`[PROMOTE] ✅ Successfully promoted ${player.username} to Admin.`);
        process.exit(0);
    } catch (error) {
        console.error(`[PROMOTE] ❌ Error: ${error.message}`);
        process.exit(1);
    }
};

// You can pass the username, email or ID
promoteUser('Riyank');
