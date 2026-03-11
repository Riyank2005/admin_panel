import Player from '../models/Player.js';
import { generateUID } from '../utils/cryptoUtils.js';

/**
 * Backfills UIDs for players who don't have one yet.
 * This can be run manually or triggered via dev route.
 */
export const backfillPlayerUIDs = async (req, res) => {
    try {
        const playersWithoutUID = await Player.find({ uid: { $exists: false } });

        let count = 0;
        for (const player of playersWithoutUID) {
            player.uid = generateUID();
            await player.save();
            count++;
        }

        res.json({ message: `Successfully backfilled ${count} player identities with new UIDs.` });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
