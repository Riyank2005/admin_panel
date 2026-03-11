import express from 'express';
import { getGames, createGame, updateGameStatus, deleteGame, forceGameEnd, analyzeGameMove, bulkGameOperations, getGameById, getActiveFriendGame, makeMove, recordGame } from '../controllers/gameController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
    .get(protect, getGames)
    .post(protect, admin, createGame);

router.route('/bulk')
    .post(protect, admin, bulkGameOperations);

router.route('/record')
    .post(protect, recordGame);

// Active friend's game (for spectating) — must be ABOVE /:id to avoid conflict
router.route('/active-friend/:friendId')
    .get(protect, getActiveFriendGame);

// Use a regex to ensure :id only matches 24-char hex strings (valid Mongo IDs)
// This prevents strings like "moderation" or "bulk" from hitting these routes
router.route('/:id')
    .get(protect, getGameById)
    .patch(protect, admin, updateGameStatus)
    .delete(protect, admin, deleteGame);

router.route('/:id/end')
    .post(protect, admin, forceGameEnd);

router.route('/:id/analyze')
    .post(protect, admin, analyzeGameMove);

router.route('/:id/move')
    .post(protect, makeMove);

export default router;
