import Game from '../models/Game.js';
import Player from '../models/Player.js';
import Tournament from '../models/Tournament.js';
import { Engine } from '../engine/index.js';
import { Chess } from 'chess.js';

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

// Helper: push friend_game_update to all friends of a player
async function notifyFriends(io, playerId, gameId) {
    try {
        const player = await Player.findById(playerId).select('friends').lean();
        if (!player?.friends?.length) return;
        for (const friendId of player.friends) {
            io.to(`user:${friendId}`).emit('friend_game_update', {
                friendId: playerId,
                gameId: gameId || null
            });
        }
    } catch (err) {
        console.error('[SOCKET] notifyFriends error:', err);
    }
}

// In-memory storage for active games and matchmaking queue
const matches = new Map(); // gameId -> { chessInstance, whiteId, blackId, timeControl }
const matchmakingQueue = []; // [{ userId, socketId, timeControl, elo }]
export const playerActiveGames = new Map(); // userId -> gameId (for spectating)

// Helper to validate ObjectId to prevent Mongoose cast errors
const isValidObjectId = (id) => id && id.match(/^[0-9a-fA-F]{24}$/);

export const handleGameSocket = (io, socket) => {
    // Join a private room for DMs
    const userId = socket.handshake.query.userId;
    if (userId) {
        socket.join(`user:${userId}`);
        console.log(`[SOCKET] 👤 User ${userId} connected and joined private room`);
    }

    // --- Direct Messages (disabled - chat system removed) ---
    socket.on('send_dm', async () => { });
    socket.on('edit_message', async () => { });
    socket.on('delete_local', async () => { });
    socket.on('delete_everyone', async () => { });
    socket.on('mark_read', async () => { });

    // --- Matchmaking ---
    socket.on('join_matchmaking', async ({ userId, username, timeControl, elo }) => {
        console.log(`[SOCKET] 🔍 User ${username || userId} joined matchmaking for ${timeControl}`);

        const opponentIndex = matchmakingQueue.findIndex(p => p.timeControl === timeControl && p.userId !== userId);

        if (opponentIndex > -1) {
            const opponent = matchmakingQueue.splice(opponentIndex, 1)[0];
            const player = { userId, username, socketId: socket.id, timeControl, elo };

            try {
                const white = Math.random() > 0.5 ? player : opponent;
                const black = white.userId === player.userId ? opponent : player;

                const newGame = await Game.create({
                    white: white.userId,
                    black: black.userId,
                    whiteElo: white.elo,
                    blackElo: black.elo,
                    timeControl,
                    status: 'playing',
                    moves: '0',
                    pgn: ''
                });

                const gameId = newGame._id.toString();
                matches.set(gameId, {
                    fen: newGame.fen,
                    chess: new Chess(), // live chess.js instance for PGN tracking
                    white: white.userId,
                    black: black.userId,
                    lastMoveTime: Date.now()
                });

                io.to(white.socketId).emit('match_found', {
                    gameId,
                    color: 'white',
                    opponent: { _id: black.userId, username: black.username, elo: black.elo },
                    game: newGame
                });
                io.to(black.socketId).emit('match_found', {
                    gameId,
                    color: 'black',
                    opponent: { _id: white.userId, username: white.username, elo: white.elo },
                    game: newGame
                });

                // Join socket rooms
                io.sockets.sockets.get(white.socketId)?.join(`game:${gameId}`);
                io.sockets.sockets.get(black.socketId)?.join(`game:${gameId}`);

                // Track active games for spectating
                playerActiveGames.set(white.userId, gameId);
                playerActiveGames.set(black.userId, gameId);

                // Notify each player's friends in their private room
                io.to(`user:${white.userId}`).emit('my_game_started', { gameId });
                io.to(`user:${black.userId}`).emit('my_game_started', { gameId });

                // Push friend_game_update to each player's friend list (real-time eye icon)
                notifyFriends(io, white.userId, gameId);
                notifyFriends(io, black.userId, gameId);

                console.log(`[SOCKET] ⚔️ Match created: ${gameId}`);
            } catch (error) {
                console.error('[SOCKET] Error creating match:', error);
                socket.emit('error', 'Failed to create match');
            }
        } else {
            // Prevent duplicate entries in matchmaking queue
            const alreadyInQueue = matchmakingQueue.some(p => p.userId === userId);
            if (!alreadyInQueue) {
                matchmakingQueue.push({ userId, username, socketId: socket.id, timeControl, elo });
                socket.emit('matchmaking_joined');
            } else {
                console.log(`[SOCKET] ℹ️ User ${userId} is already in matchmaking queue`);
                socket.emit('matchmaking_joined'); // Re-ack
            }
        }
    });

    socket.on('cancel_matchmaking', ({ userId }) => {
        const index = matchmakingQueue.findIndex(p => p.userId === userId);
        if (index > -1) {
            matchmakingQueue.splice(index, 1);
            socket.emit('matchmaking_canceled');
        }
    });

    // --- Game Actions ---
    socket.on('make_move', async ({ gameId, move }) => {
        const userId = socket.handshake.query.userId;
        console.log(`[SOCKET] 📥 Move from ${userId} for ${gameId}`);

        let match = matches.get(gameId);
        if (!match) {
            try {
                const game = await Game.findById(gameId);
                if (!game || game.status !== 'playing') return socket.emit('error', 'Session Expired');

                // Restore chess.js instance from FEN or PGN
                const chess = new Chess();
                if (game.pgn) {
                    try { chess.loadPgn(game.pgn); } catch (e) { chess.load(game.fen); }
                } else if (game.fen) {
                    chess.load(game.fen);
                }

                match = {
                    fen: game.fen,
                    chess,
                    white: game.white.toString(),
                    black: game.black.toString(),
                };
                matches.set(gameId, match);
            } catch (err) {
                return socket.emit('error', 'Nexus Restore Failure');
            }
        }

        // Determine current turn from FEN
        const turnChar = match.fen.split(' ')[1];
        const currentTurnColor = turnChar === 'w' ? 'white' : 'black';
        const isPlayersTurn = (currentTurnColor === 'white' && match.white === userId) ||
            (currentTurnColor === 'black' && match.black === userId);

        if (!isPlayersTurn) {
            return socket.emit('error', 'Violation: Active Turn Lockout');
        }

        try {
            // Build move in UCI format for chess.js (e.g. { from: 'e2', to: 'e4' })
            let chessJsMove;
            let engineMove = move;

            if (typeof move.from === 'object' && 'r' in move.from) {
                // Grid format {r, c} — convert to algebraic for chess.js
                const coordsToAlg = ({ r, c }) => `${String.fromCharCode(97 + c)}${8 - r}`;
                chessJsMove = {
                    from: coordsToAlg(move.from),
                    to: coordsToAlg(move.to),
                    promotion: move.promotion || undefined
                };
                engineMove = {
                    from: move.from,
                    to: move.to,
                    promotion: move.promotion
                };
            } else if (typeof move.from === 'string') {
                // Algebraic format — for chess.js directly
                chessJsMove = {
                    from: move.from,
                    to: move.to,
                    promotion: move.promotion || undefined
                };
                // Also convert to grid coords for the custom engine
                const algebraicToCoords = (s) => ({
                    c: s.charCodeAt(0) - 97,
                    r: 8 - parseInt(s[1])
                });
                engineMove = {
                    from: algebraicToCoords(move.from),
                    to: algebraicToCoords(move.to),
                    promotion: move.promotion
                };
            }

            const result = Engine.validateMove(match.fen, engineMove);
            if (!result.legal) return socket.emit('error', 'Unauthorized Vector (Illegal Move)');

            // Update match state
            match.fen = result.nextState;

            // Apply move to chess.js instance for PGN tracking
            let pgn = match.chess?.pgn() || '';
            let uciMove = null;
            if (match.chess && chessJsMove) {
                try {
                    const applied = match.chess.move(chessJsMove);
                    if (applied) {
                        pgn = match.chess.pgn();
                        // Build UCI string e.g. "e2e4" or "e7e8q" for promotion
                        uciMove = `${chessJsMove.from}${chessJsMove.to}${applied.promotion || ''}`;
                    }
                } catch (e) {
                    console.warn('[SOCKET] chess.js move tracking failed:', e.message);
                }
            }

            // Persist to DB (FEN + PGN + moveList)
            const dbUpdate = {
                $set: { fen: match.fen, pgn },
                $inc: { moves: 1 }
            };
            if (uciMove) dbUpdate.$push = { moveList: uciMove };
            await Game.findByIdAndUpdate(gameId, dbUpdate);

            // Broadcast
            io.to(`game:${gameId}`).emit('game_move', {
                move: move, // send back the original move format
                fen: match.fen,
                status: result.status
            });

            // Termination
            if (['checkmate', 'stalemate', 'draw'].includes(result.status.status)) {
                handleGameOver(io, gameId, result.status);
            }
        } catch (e) {
            console.error(e);
            socket.emit('error', 'Core Processing Error');
        }
    });

    // Helper: Game Over Protocol
    async function handleGameOver(io, gameId, engineStatus) {
        const match = matches.get(gameId);
        if (!match) return;

        let reason = engineStatus.status; // 'checkmate', 'stalemate', 'draw'
        let winner = engineStatus.winner;
        let resultBinary = '1/2-1/2';

        if (reason === 'checkmate') {
            resultBinary = winner === 'white' ? '1-0' : '0-1';
        }

        io.to(`game:${gameId}`).emit('game_over', { reason, winner, result: resultBinary });
        matches.delete(gameId);

        // Clean up active game tracking & notify friends
        playerActiveGames.forEach((gId, uId) => {
            if (gId === gameId) {
                playerActiveGames.delete(uId);
                io.to(`user:${uId}`).emit('my_game_ended', { gameId });
                // Push null gameId to friends so the eye icon disappears
                notifyFriends(io, uId, null);
            }
        });

        await Game.findByIdAndUpdate(gameId, { status: 'finished', result: resultBinary });
        await updatePlayerStats(match.white, match.black, resultBinary, gameId);
    }

    // --- Spectating (Permission-Based) ---

    // Step 1: Friend requests to spectate → ask both players permission
    socket.on('request_spectate', async ({ gameId, requesterId, requesterName }) => {
        if (!gameId || !requesterId) return;
        const match = matches.get(gameId);
        if (!match) {
            return socket.emit('spectate_denied', { message: 'Game not found or already ended.' });
        }
        const whiteId = match.white?.toString();
        const blackId = match.black?.toString();
        console.log(`[SOCKET] 👁 Spectate REQUEST from ${requesterName} for game ${gameId}`);
        // Forward the request to BOTH players so either can approve/deny
        io.to(`user:${whiteId}`).emit('spectate_request', {
            gameId,
            requesterId,
            requesterName,
            requesterSocketId: socket.id
        });
        io.to(`user:${blackId}`).emit('spectate_request', {
            gameId,
            requesterId,
            requesterName,
            requesterSocketId: socket.id
        });
    });

    // Step 2a: Player approves the spectate request
    socket.on('approve_spectate', async ({ gameId, requesterId }) => {
        if (!gameId || !requesterId) return;
        console.log(`[SOCKET] ✅ Spectate APPROVED for ${requesterId} in game ${gameId}`);
        // Tell the requester they're approved — they will now call spectate_join
        io.to(`user:${requesterId}`).emit('spectate_approved', { gameId });
    });

    // Step 2b: Player denies the spectate request
    socket.on('deny_spectate', ({ gameId, requesterId }) => {
        if (!gameId || !requesterId) return;
        console.log(`[SOCKET] ❌ Spectate DENIED for ${requesterId} in game ${gameId}`);
        io.to(`user:${requesterId}`).emit('spectate_denied', {
            message: 'The player declined your spectate request.'
        });
    });

    // Step 3: Spectator joins the room after approval and receives board state
    socket.on('spectate_join', async ({ gameId }) => {
        if (!gameId) return;
        socket.join(`game:${gameId}`);
        console.log(`[SOCKET] 👁 Spectator JOINED game:${gameId}`);

        let match = matches.get(gameId);
        if (!match && isValidObjectId(gameId)) {
            try {
                const game = await Game.findById(gameId).populate('white black', 'username elo');
                if (game && game.status === 'playing') {
                    const chess = new Chess();
                    if (game.pgn) chess.loadPgn(game.pgn);
                    else if (game.fen) chess.load(game.fen);
                    match = {
                        chess,
                        white: game.white._id?.toString() || game.white.toString(),
                        black: game.black._id?.toString() || game.black.toString()
                    };
                    matches.set(gameId, match);
                    socket.emit('spectate_state', {
                        fen: chess.fen(),
                        pgn: chess.pgn(),
                        history: chess.history({ verbose: true }),
                        white: game.white,
                        black: game.black
                    });
                } else {
                    socket.emit('spectate_error', { message: 'Game is not currently active' });
                }
            } catch (err) {
                socket.emit('spectate_error', { message: 'Failed to load game' });
            }
        } else if (match) {
            try {
                const game = await Game.findById(gameId).populate('white black', 'username elo');
                socket.emit('spectate_state', {
                    fen: match.chess.fen(),
                    pgn: match.chess.pgn(),
                    history: match.chess.history({ verbose: true }),
                    white: game?.white,
                    black: game?.black
                });
            } catch (e) {
                socket.emit('spectate_state', {
                    fen: match.chess.fen(),
                    history: match.chess.history({ verbose: true })
                });
            }
        }
    });

    socket.on('join_game_room', async ({ gameId }) => {
        socket.join(`game:${gameId}`);
        let match = matches.get(gameId);

        if (!match && isValidObjectId(gameId)) {
            try {
                const game = await Game.findById(gameId);
                if (game && game.status === 'playing') {
                    const chess = new Chess(game.fen || undefined);
                    if (game.pgn) chess.loadPgn(game.pgn);
                    match = {
                        chess,
                        white: game.white,
                        black: game.black,
                        lastMoveTime: Date.now()
                    };
                    matches.set(gameId, match);
                }
            } catch (err) {
                console.error('Failed to restore game:', err);
            }
        }

        if (match) {
            socket.emit('game_state', {
                fen: match.chess.fen(),
                pgn: match.chess.pgn(),
                turn: match.chess.turn(),
                history: match.chess.history({ verbose: true })
            });
        }
    });

    socket.on('resign', ({ gameId, userId }) => {
        const match = matches.get(gameId);
        if (match) {
            const winner = match.white === userId ? 'black' : 'white';
            const reason = 'resignation';
            io.to(`game:${gameId}`).emit('game_over', { reason, winner });
            matches.delete(gameId);

            const resultStr = winner === 'white' ? '1-0' : '0-1';

            if (isValidObjectId(gameId)) {
                Game.findByIdAndUpdate(gameId, {
                    status: 'finished',
                    result: resultStr
                }).then(async (game) => {
                    if (game) {
                        updatePlayerStats(game.white, game.black, resultStr, game._id);
                    }

                    if (game && game.tournamentId) {
                        const tournament = await Tournament.findById(game.tournamentId);
                        if (tournament) {
                            tournament.rounds.forEach(round => {
                                const m = round.pairings.find(p => p.gameId && p.gameId.toString() === gameId);
                                if (m) {
                                    m.result = resultStr;
                                    const wIdx = tournament.enrolledPlayers.findIndex(p => p.player.toString() === m.white.toString());
                                    const bIdx = tournament.enrolledPlayers.findIndex(p => p.player.toString() === m.black.toString());
                                    if (resultStr === '1-0') tournament.enrolledPlayers[wIdx].points += 1;
                                    else if (resultStr === '0-1') tournament.enrolledPlayers[bIdx].points += 1;
                                }
                            });
                            await tournament.save();
                        }
                    }
                }).catch(err => console.error('[SOCKET] Resign Error:', err));
            }
        }
    });

    // --- Chat & Draw ---
    socket.on('send_chat', async ({ gameId, sender, text }) => {
        io.to(`game:${gameId}`).emit('chat_message', { sender, text, time: new Date() });

        // Prevent DB update for local/offline games
        if (!isValidObjectId(gameId)) return;

        try {
            await Game.findByIdAndUpdate(gameId, {
                $push: { messages: { sender, text } }
            });
        } catch (err) {
            console.error('[SOCKET] Chat Persistence Error:', err);
        }
    });

    socket.on('offer_draw', ({ gameId, userId }) => {
        const match = matches.get(gameId);
        if (match) {
            const color = match.white === userId ? 'white' : 'black';
            match.drawOffer = color;
            io.to(`game:${gameId}`).emit('draw_offered', { color });
        }
    });

    socket.on('accept_draw', async ({ gameId, userId }) => {
        const match = matches.get(gameId);
        if (match && match.drawOffer) {
            io.to(`game:${gameId}`).emit('game_over', { reason: 'agreement', winner: 'draw' });
            matches.delete(gameId);

            if (isValidObjectId(gameId)) {
                const game = await Game.findByIdAndUpdate(gameId, {
                    status: 'finished',
                    result: '1/2-1/2'
                });

                if (game) {
                    updatePlayerStats(game.white, game.black, '1/2-1/2', game._id);
                }
            }
        }
    });

    socket.on('reject_draw', ({ gameId }) => {
        if (!gameId || gameId === 'local') return;
        const match = matches.get(gameId);
        if (match) {
            match.drawOffer = null;
            io.to(`game:${gameId}`).emit('draw_rejected');
        }
    });
};
