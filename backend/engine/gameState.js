import { MoveValidator } from './moveValidator.js';
import { CheckDetector } from './checkDetector.js';
import { PIECES } from './constants.js';

export class GameState {
    static getStatus(board) {
        const legalMoves = MoveValidator.getLegalMoves(board, board.turn);
        const inCheck = CheckDetector.isKingInCheck(board, board.turn);

        if (legalMoves.length === 0) {
            if (inCheck) {
                return { status: 'checkmate', winner: board.turn === 'white' ? 'black' : 'white' };
            } else {
                return { status: 'stalemate', winner: null };
            }
        }

        if (board.halfMoveClock >= 100) {
            return { status: 'draw', reason: '50-move rule', winner: null };
        }

        if (this.isInsufficientMaterial(board)) {
            return { status: 'draw', reason: 'insufficient material', winner: null };
        }

        return {
            status: inCheck ? 'check' : 'ongoing',
            winner: null
        };
    }

    static isInsufficientMaterial(board) {
        const pieces = [];
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = board.getPiece(r, c);
                if (p && p.type !== PIECES.KING) pieces.push(p);
            }
        }

        if (pieces.length === 0) return true; // King vs King
        if (pieces.length === 1) {
            const p = pieces[0];
            return p.type === PIECES.BISHOP || p.type === PIECES.KNIGHT;
        }

        // King + Bishop vs King + Bishop (same color squares)
        // Simplification: only check count for now
        return false;
    }
}
