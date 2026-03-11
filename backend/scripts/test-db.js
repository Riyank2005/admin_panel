import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const testConnection = async () => {
    try {
        const uri = process.env.MONGO_URI;
        console.log('Connecting to:', uri.replace(/:([^:@]{3,})@/, ':***@'));
        await mongoose.connect(uri);
        console.log('Connected successfully!');

        const db = mongoose.connection.db;
        const collections = await db.listCollections().toArray();
        console.log('\n--- Collections found ---');
        collections.forEach(c => console.log(c.name));

        // Count documents in 'users' and 'players' and 'games' collections
        for (const name of ['users', 'players', 'games', 'admins']) {
            try {
                const count = await db.collection(name).countDocuments();
                console.log(`- ${name} collection has ${count} documents`);
            } catch (e) {
                console.log(`- ${name} collection check failed`);
            }
        }

        process.exit(0);
    } catch (e) {
        console.error('Error:', e);
        process.exit(1);
    }
};

testConnection();
