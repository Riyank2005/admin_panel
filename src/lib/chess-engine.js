/**
 * ♟️ NEXUS-CORE CHESS ENGINE (V2.0)
 * Industrial-grade, side-effect-free, deterministic chess logic.
 * 
 * Designed for high-performance move generation, checkmate detection,
 * and board simulation without external dependencies.
 */

export const PIECES = {
    PAWN: 'p',
    ROOK: 'r',
    KNIGHT: 'n',
    BISHOP: 'b',
    QUEEN: 'q',
    KING: 'k'
};

export const COLORS = {
    WHITE: 'w',
    BLACK: 'b'
};

export const MOVE_TYPES = {
    NORMAL: 'normal',
    CAPTURE: 'capture',
    EN_PASSANT: 'enpassant',
    CASTLE_KING: 'castle_king',
    CASTLE_QUEEN: 'castle_queen',
    PROMOTION: 'promotion'
};

// --- INITIALIZATION ---

export const createInitialBoard = () => {
    const board = Array(8).fill(null).map(() => Array(8).fill(null));

    const layout = [
        PIECES.ROOK, PIECES.KNIGHT, PIECES.BISHOP, PIECES.QUEEN,
        PIECES.KING, PIECES.BISHOP, PIECES.KNIGHT, PIECES.ROOK
    ];

    // Black pieces (Row 0, 1)
    for (let c = 0; c < 8; c++) {
        board[0][c] = { piece: { type: layout[c], color: COLORS.BLACK, hasMoved: false }, r: 0, c };
        board[1][c] = { piece: { type: PIECES.PAWN, color: COLORS.BLACK, hasMoved: false }, r: 1, c };
    }

    // Empty squares
    for (let r = 2; r < 6; r++) {
        for (let c = 0; c < 8; c++) {
            board[r][c] = { piece: null, r, c };
        }
    }

    // White pieces (Row 6, 7)
    for (let c = 0; c < 8; c++) {
        board[6][c] = { piece: { type: PIECES.PAWN, color: COLORS.WHITE, hasMoved: false }, r: 6, c };
        board[7][c] = { piece: { type: layout[c], color: COLORS.WHITE, hasMoved: false }, r: 7, c };
    }

    return board;
};

// --- CORE UTILS ---

export const isInside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

export const getPieceAt = (board, r, c) => {
    if (!isInside(r, c)) return null;
    return board[r][c].piece;
};

/**
 * DEEP COPY BOARD
 * Essential for side-effect-free simulations.
 */
export const cloneBoard = (board) => {
    return board.map(row => row.map(sq => ({
        ...sq,
        piece: sq.piece ? { ...sq.piece } : null
    })));
};

// --- MOVE GENERATION ---

/**
 * PSEUDO-LEGAL MOVES
 * Generates all moves a piece can make, ignoring check restrictions.
 * For the King, this ONLY includes adjacent squares (needed for threat detection).
 */
export function getPseudoLegalMoves(r, c, board, history = []) {
    const piece = getPieceAt(board, r, c);
    if (!piece) return [];

    switch (piece.type) {
        case PIECES.PAWN: return getPawnMoves(r, c, board, history);
        case PIECES.ROOK: return getSlidingMoves(r, c, board, [[0, 1], [0, -1], [1, 0], [-1, 0]]);
        case PIECES.BISHOP: return getSlidingMoves(r, c, board, [[1, 1], [1, -1], [-1, 1], [-1, -1]]);
        case PIECES.QUEEN: return getSlidingMoves(r, c, board, [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
        case PIECES.KNIGHT: return getSteppingMoves(r, c, board, [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]]);
        case PIECES.KING: return getSteppingMoves(r, c, board, [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
        default: return [];
    }
}

function getPawnMoves(r, c, board, history) {
    const moves = [];
    const piece = board[r][c].piece;
    const dir = piece.color === COLORS.WHITE ? -1 : 1;
    const startRow = piece.color === COLORS.WHITE ? 6 : 1;
    const promoRow = piece.color === COLORS.WHITE ? 0 : 7;

    // 1. Single Push
    if (isInside(r + dir, c) && !board[r + dir][c].piece) {
        const type = (r + dir === promoRow) ? MOVE_TYPES.PROMOTION : MOVE_TYPES.NORMAL;
        moves.push({ r: r + dir, c, type });

        // 2. Double Push
        if (r === startRow && !board[r + (dir * 2)][c].piece) {
            moves.push({ r: r + (dir * 2), c, type: MOVE_TYPES.NORMAL });
        }
    }

    // 3. Diagonal Captures
    [-1, 1].forEach(dc => {
        const nr = r + dir;
        const nc = c + dc;
        if (isInside(nr, nc)) {
            const target = board[nr][nc].piece;
            if (target && target.color !== piece.color) {
                const type = (nr === promoRow) ? MOVE_TYPES.PROMOTION : MOVE_TYPES.CAPTURE;
                moves.push({ r: nr, c: nc, type });
            }

            // 4. En Passant
            const lastMove = history[history.length - 1];
            if (lastMove &&
                lastMove.type === PIECES.PAWN &&
                Math.abs(lastMove.from.r - lastMove.to.r) === 2 &&
                lastMove.to.r === r &&
                lastMove.to.c === nc) {
                moves.push({ r: nr, c: nc, type: MOVE_TYPES.EN_PASSANT });
            }
        }
    });

    return moves;
}

function getSlidingMoves(r, c, board, directions) {
    const moves = [];
    const piece = board[r][c].piece;
    directions.forEach(([dr, dc]) => {
        let nr = r + dr;
        let nc = c + dc;
        while (isInside(nr, nc)) {
            const target = board[nr][nc].piece;
            if (!target) {
                moves.push({ r: nr, c: nc, type: MOVE_TYPES.NORMAL });
            } else {
                if (target.color !== piece.color) {
                    moves.push({ r: nr, c: nc, type: MOVE_TYPES.CAPTURE });
                }
                break; // Path blocked
            }
            nr += dr;
            nc += dc;
        }
    });
    return moves;
}

function getSteppingMoves(r, c, board, steps) {
    const moves = [];
    const piece = board[r][c].piece;
    steps.forEach(([dr, dc]) => {
        const nr = r + dr;
        const nc = c + dc;
        if (isInside(nr, nc)) {
            const target = board[nr][nc].piece;
            if (!target || target.color !== piece.color) {
                moves.push({ r: nr, c: nc, type: target ? MOVE_TYPES.CAPTURE : MOVE_TYPES.NORMAL });
            }
        }
    });
    return moves;
}

/**
 * CASTLING LOGIC
 * Separated from pseudo-legal moves to prevent infinite recursion in check detection.
 */
function getCastlingMoves(r, c, board, history) {
    const piece = board[r][c].piece;
    if (piece.type !== PIECES.KING || piece.hasMoved || isKingInCheck(board, piece.color)) return [];

    const moves = [];
    // Kingside
    const kingsideRook = getPieceAt(board, r, 7);
    if (kingsideRook && !kingsideRook.hasMoved &&
        !board[r][5].piece && !board[r][6].piece &&
        !isSquareUnderAttack(r, 5, board, piece.color) &&
        !isSquareUnderAttack(r, 6, board, piece.color)) {
        moves.push({ r, c: 6, type: MOVE_TYPES.CASTLE_KING });
    }
    // Queenside
    const queensideRook = getPieceAt(board, r, 0);
    if (queensideRook && !queensideRook.hasMoved &&
        !board[r][1].piece && !board[r][2].piece && !board[r][3].piece &&
        !isSquareUnderAttack(r, 2, board, piece.color) &&
        !isSquareUnderAttack(r, 3, board, piece.color)) {
        moves.push({ r, c: 2, type: MOVE_TYPES.CASTLE_QUEEN });
    }
    return moves;
}

// --- VALIDATION & ANALYSIS ---

export function isKingInCheck(board, color) {
    let kingPos = null;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const p = getPieceAt(board, r, c);
            if (p && p.type === PIECES.KING && p.color === color) {
                kingPos = { r, c };
                break;
            }
        }
        if (kingPos) break;
    }
    if (!kingPos) return false;
    return isSquareUnderAttack(kingPos.r, kingPos.c, board, color);
}

export function isSquareUnderAttack(r, c, board, defenderColor) {
    for (let ir = 0; ir < 8; ir++) {
        for (let ic = 0; ic < 8; ic++) {
            const piece = getPieceAt(board, ir, ic);
            if (piece && piece.color !== defenderColor) {
                // Special check for pawns (attack != move)
                if (piece.type === PIECES.PAWN) {
                    const dir = (piece.color === COLORS.WHITE) ? -1 : 1;
                    if (ir + dir === r && (ic - 1 === c || ic + 1 === c)) return true;
                } else {
                    // Critical: getPseudoLegalMoves for King only includes adjacent squares, breaking recursion
                    const moves = getPseudoLegalMoves(ir, ic, board);
                    if (moves.some(m => m.r === r && m.c === c)) return true;
                }
            }
        }
    }
    return false;
}

/**
 * GENERATE LEGAL MOVES
 * High-perf filter that removes moves leading to self-check.
 */
export function generateLegalMoves(r, c, board, history = []) {
    const piece = getPieceAt(board, r, c);
    if (!piece) return [];

    let moves = getPseudoLegalMoves(r, c, board, history);

    // Add specialized moves
    if (piece.type === PIECES.KING) {
        moves = [...moves, ...getCastlingMoves(r, c, board, history)];
    }

    return moves.filter(move => {
        // --- CRITICAL PROTECTION: PREVENT KING CAPTURE ---
        const targetPiece = getPieceAt(board, move.r, move.c);
        if (targetPiece && targetPiece.type === PIECES.KING) return false;

        const simulated = simulateMove(board, { r, c }, move);
        return !isKingInCheck(simulated, piece.color);
    });
}

// --- SIMULATION ---

export function simulateMove(board, from, move) {
    const nextBoard = cloneBoard(board);
    const piece = nextBoard[from.r][from.c].piece;

    // Handle En Passant Capture
    if (move.type === MOVE_TYPES.EN_PASSANT) {
        nextBoard[from.r][move.c].piece = null;
    }

    // Handle Castling Rook Movement
    if (move.type === MOVE_TYPES.CASTLE_KING) {
        const rook = nextBoard[from.r][7].piece;
        nextBoard[from.r][5].piece = { ...rook, hasMoved: true };
        nextBoard[from.r][7].piece = null;
    } else if (move.type === MOVE_TYPES.CASTLE_QUEEN) {
        const rook = nextBoard[from.r][0].piece;
        nextBoard[from.r][3].piece = { ...rook, hasMoved: true };
        nextBoard[from.r][0].piece = null;
    }

    // Handle Standard Move/Capture/Promotion
    const finalPiece = (move.type === MOVE_TYPES.PROMOTION && move.promotion)
        ? { type: move.promotion, color: piece.color, hasMoved: true }
        : { ...piece, hasMoved: true };

    nextBoard[move.r][move.c].piece = finalPiece;
    nextBoard[from.r][from.c].piece = null;

    return nextBoard;
}

// --- GAME STATE DETECTION ---

export function getGameState(board, turn, history) {
    let hasMoves = false;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const p = getPieceAt(board, r, c);
            if (p && p.color === turn) {
                if (generateLegalMoves(r, c, board, history).length > 0) {
                    hasMoves = true;
                    break;
                }
            }
        }
        if (hasMoves) break;
    }

    const inCheck = isKingInCheck(board, turn);
    if (!hasMoves) {
        return inCheck ? 'checkmate' : 'stalemate';
    }
    return inCheck ? 'check' : 'playing';
}
