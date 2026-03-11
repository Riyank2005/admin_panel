import Game from '../models/Game.js';
import Player from '../models/Player.js';
import { createAuditEntry } from '../utils/auditLogger.js';
import { playerActiveGames } from '../socket/gameSocket.js';
import { Engine } from '../engine/index.js';

// Inline updatePlayerStats since playerService was removed
async function updatePlayerStats(whiteId, blackId, result, gameId) {
    try {
        const whiteUpdate = { $inc: { games: 1 } };
        const blackUpdate = { $inc: { games: 1 } };

        if (result === '1-0') {
            whiteUpdate.$inc.wins = 1;
            whiteUpdate.$inc.elo = 15;
            blackUpdate.$inc.losses = 1;
            blackUpdate.$inc.elo = -15;
        } else if (result === '0-1') {
            blackUpdate.$inc.wins = 1;
            blackUpdate.$inc.elo = 15;
            whiteUpdate.$inc.losses = 1;
            whiteUpdate.$inc.elo = -15;
        } else {
            whiteUpdate.$inc.draws = 1;
            blackUpdate.$inc.draws = 1;
        }

        await Player.findByIdAndUpdate(whiteId, whiteUpdate);
        await Player.findByIdAndUpdate(blackId, blackUpdate);
    } catch (err) {
        console.error('[STATS] Error updating player stats:', err);
    }
}

// @desc    Get all games with advanced filtering
export const getGames = async (req, res) => {
    try {
        const {
            search,
            status,
            white,
            black,
            timeControl,
            dateFrom,
            dateTo,
            minMoves,
            maxMoves,
            sortBy = 'createdAt',
            sortOrder = 'desc',
            page = 1,
            limit = 50
        } = req.query;

        // Build query
        const query = {};

        // Security: If not admin, restrict to own games
        const isAdmin = req.user && (req.user.role === 'admin' || req.user.clearanceLevel);
        if (!isAdmin) {
            query.$or = [
                { white: req.user._id },
                { black: req.user._id }
            ];
        } else if (req.query.participant) {
            // Admin filtering by participant
            query.$or = [
                { white: req.query.participant },
                { black: req.query.participant }
            ];
        }

        // Search filter
        if (search) {
            query.$or = [
                { white: { $regex: search, $options: 'i' } },
                { black: { $regex: search, $options: 'i' } }
            ];
        }

        // Status filter
        if (status) {
            query.status = status;
        }



        if (white) {
            query.white = white;
        }
        if (black) {
            query.black = black;
        }

        // Time control filter
        if (timeControl) {
            query.timeControl = timeControl;
        }

        // Moves range filter
        if (minMoves || maxMoves) {
            query.moves = {};
            if (minMoves) query.moves.$gte = parseInt(minMoves);
            if (maxMoves) query.moves.$lte = parseInt(maxMoves);
        }

        // Date range filter
        if (dateFrom || dateTo) {
            query.createdAt = {};
            if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
            if (dateTo) query.createdAt.$lte = new Date(dateTo);
        }

        // Sort
        const sortOptions = {};
        sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

        // Pagination
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [games, total] = await Promise.all([
            Game.find(query)
                .populate('white black', 'username elo')
                .sort(sortOptions)
                .skip(skip)
                .limit(parseInt(limit)),
            Game.countDocuments(query)
        ]);

        res.json({
            games,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create a new game
export const createGame = async (req, res) => {
    try {
        const { white, black, whiteElo, blackElo, timeControl } = req.body;

        const game = await Game.create({
            white,
            black,
            whiteElo,
            blackElo,
            timeControl
        });

        res.status(201).json(game);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Update game status
export const updateGameStatus = async (req, res) => {
    try {
        const game = await Game.findById(req.params.id);

        if (game) {
            game.status = req.body.status || game.status;
            game.moves = req.body.moves || game.moves;
            game.duration = req.body.duration || game.duration;
            game.pgn = req.body.pgn || game.pgn;

            const updatedGame = await game.save();
            res.json(updatedGame);
        } else {
            res.status(404).json({ message: 'Game not found' });
        }
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Get game by ID
export const getGameById = async (req, res) => {
    try {
        const { id } = req.params;

        // Prevent Mongoose casting errors for non-ObjectId strings (e.g., 'local-123')
        if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({ message: 'Invalid Game ID format. Local games cannot be retrieved from the server.' });
        }

        const game = await Game.findById(id)
            .populate('white', 'username elo')
            .populate('black', 'username elo');

        if (!game) {
            return res.status(404).json({ message: 'Game not found' });
        }

        // Security check: Players can only view their own games 
        const isAdmin = req.user && (req.user.role === 'admin' || req.user.clearanceLevel);

        // Safe check for participants (handling populated objects vs IDs)
        const whiteId = game.white?._id || game.white;
        const blackId = game.black?._id || game.black;
        const userId = req.user?._id;

        const isParticipant = (whiteId && whiteId.toString() === userId.toString()) ||
            (blackId && blackId.toString() === userId.toString());

        if (isAdmin || isParticipant) {
            res.json(game);
        } else {
            res.status(403).json({ message: 'Not authorized to view this game' });
        }
    } catch (error) {
        console.error(`[GAME_CONTROLLER] Error in getGameById: ${error.message}`);
        res.status(500).json({ message: 'Internal server error while retrieving game data' });
    }
};

// @desc    Delete a game
export const deleteGame = async (req, res) => {
    try {
        const game = await Game.findById(req.params.id);

        if (game) {
            const gameId = game._id;
            await game.deleteOne();

            // Audit Log
            await createAuditEntry(req, 'GAME_TERMINATED', gameId.toString(), 'Match record deleted from database');

            res.json({ message: 'Game removed' });
        } else {
            res.status(404).json({ message: 'Game not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Force game end (Draw/Abort)
export const forceGameEnd = async (req, res) => {
    try {
        const { action } = req.body; // 'draw' or 'abort'
        const game = await Game.findById(req.params.id);

        if (!game) {
            return res.status(404).json({ message: 'Game not found' });
        }

        if (action === 'draw') {
            game.status = 'drawn';
            game.result = '1/2-1/2';
            game.description = 'Game drawn by Admin decision';
        } else if (action === 'abort') {
            game.status = 'aborted';
            game.result = 'Aborted';
            game.description = 'Game aborted by Admin';
        } else {
            return res.status(400).json({ message: 'Invalid action' });
        }

        const updatedGame = await game.save();

        // Update player stats if result is draw
        if (action === 'draw') {
            await updatePlayerStats(game.white, game.black, '1/2-1/2', game._id);
        }

        // Audit Log
        await createAuditEntry(req, 'GAME_TERMINATED', game._id.toString(), `Force action: ${action.toUpperCase()}`);

        res.json(updatedGame);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Analyze a game move using Nexus Bridge
// @route   POST /api/games/:id/analyze
export const analyzeGameMove = async (req, res) => {
    try {
        const { fen, playedMove } = req.body;

        res.json({
            fen,
            playedMove,
            message: 'Analysis service not available',
            status: "success"
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Make a move via API (Authoritative)
// @route   POST /api/games/:id/move
export const makeMove = async (req, res) => {
    try {
        const { move } = req.body; // { from: {r,c}, to: {r,c}, promotion? }
        const gameId = req.params.id;
        const userId = req.user._id.toString();

        const game = await Game.findById(gameId);
        if (!game) return res.status(404).json({ message: 'Game not found' });
        if (game.status !== 'playing') return res.status(400).json({ message: 'Game is not active' });

        // Turn validation
        const turnChar = game.fen.split(' ')[1];
        const isWhiteTurn = turnChar === 'w';
        if ((isWhiteTurn && game.white.toString() !== userId) ||
            (!isWhiteTurn && game.black.toString() !== userId)) {
            return res.status(403).json({ message: 'Not your turn' });
        }

        // Engine validation
        const result = Engine.validateMove(game.fen, move);
        if (!result.legal) return res.status(400).json({ message: 'Illegal move' });

        // Update DB
        game.fen = result.nextState;
        game.moves = (parseInt(game.moves) + 1).toString();

        if (['checkmate', 'stalemate', 'draw'].includes(result.status.status)) {
            game.status = 'finished';
            game.result = result.status.status === 'checkmate'
                ? (result.status.winner === 'white' ? '1-0' : '0-1')
                : '1/2-1/2';
        }

        await game.save();

        // If game over, update stats
        if (game.status === 'finished') {
            await updatePlayerStats(game.white, game.black, game.result, game._id);
        }

        res.json({
            success: true,
            fen: game.fen,
            status: result.status,
            result: game.result
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Bulk operations on games
export const bulkGameOperations = async (req, res) => {
    try {
        const { gameIds, operation, data } = req.body;

        if (!gameIds || !Array.isArray(gameIds) || gameIds.length === 0) {
            return res.status(400).json({ message: 'Game IDs array required' });
        }

        if (!operation) {
            return res.status(400).json({ message: 'Operation required' });
        }

        let result;
        let actionType;

        switch (operation) {
            case 'delete':
                result = await Game.deleteMany({ _id: { $in: gameIds } });
                actionType = 'GAME_TERMINATED';
                break;

            case 'abort':
                result = await Game.updateMany(
                    { _id: { $in: gameIds } },
                    {
                        $set: {
                            status: 'aborted',
                            result: 'Aborted',
                            description: 'Bulk aborted by Admin'
                        }
                    }
                );
                actionType = 'GAME_TERMINATED';
                break;

            case 'draw':
                result = await Game.updateMany(
                    { _id: { $in: gameIds } },
                    {
                        $set: {
                            status: 'drawn',
                            result: '1/2-1/2',
                            description: 'Bulk drawn by Admin'
                        }
                    }
                );
                actionType = 'GAME_TERMINATED';
                break;

            default:
                return res.status(400).json({ message: 'Invalid operation' });
        }

        // Audit Log
        await createAuditEntry(
            req,
            actionType,
            `Bulk operation: ${gameIds.length} games`,
            `Operation: ${operation}`
        );

        res.json({
            message: `Bulk ${operation} completed`,
            affected: result.modifiedCount || result.deletedCount || 0
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// @desc    Get active game for a friend (for spectating)
// @route   GET /api/games/active-friend/:friendId
export const getActiveFriendGame = async (req, res) => {
    try {
        const { friendId } = req.params;
        const gameId = playerActiveGames.get(friendId);
        if (!gameId) {
            return res.status(200).json({ message: 'No active game found', gameId: null });
        }
        // Verify the game is still live in DB
        const game = await Game.findById(gameId)
            .populate('white', 'username elo')
            .populate('black', 'username elo');
        if (!game || game.status !== 'playing') {
            playerActiveGames.delete(friendId);
            return res.status(200).json({ message: 'No active game found', gameId: null });
        }
        res.json({ gameId, white: game.white, black: game.black, timeControl: game.timeControl });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// @desc    Record a game (local/computer) to database and update stats
// @route   POST /api/games/record
export const recordGame = async (req, res) => {
    try {
        const { result, mode, timeControl, pgn, opponentId } = req.body;

        // Find current user
        const player = await Player.findById(req.user._id);
        if (!player) return res.status(404).json({ message: 'Player not found' });

        // Update stats
        if (result === '1-0') player.wins += 1;
        else if (result === '0-1') player.losses += 1;
        else player.draws += 1;

        player.games += 1;
        await player.save();

        // Create game record for history
        const newGame = await Game.create({
            white: result === '1-0' ? req.user._id : (opponentId || req.user._id),
            black: result === '0-1' ? req.user._id : (opponentId || req.user._id), // simplified
            whiteElo: player.elo,
            blackElo: 1200,
            timeControl: timeControl || 'casual',
            status: 'finished',
            result: result || '1/2-1/2',
            pgn: pgn || '',
            statsUpdated: true
        });

        res.json({ success: true, games: player.games });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
