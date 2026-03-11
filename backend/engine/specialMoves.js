import { CheckDetector } from './checkDetector.js';
import { COLORS } from './constants.js';

export class SpecialMoves {
    static getCastlingMoves(board, color) {
        const moves = [];
        const r = color === COLORS.WHITE ? 7 : 0;
        const rights = board.castlingRights[color];

        if (CheckDetector.isKingInCheck(board, color)) return [];

        // King Side
        if (rights.kingSide &&
            board.isEmpty(r, 5) && board.isEmpty(r, 6) &&
            !CheckDetector.isAttacked(board, r, 5, color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE) &&
            !CheckDetector.isAttacked(board, r, 6, color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE)) {
            moves.push({ from: { r, c: 4 }, to: { r, c: 6 }, isCastling: 'king' });
        }

        // Queen Side
        if (rights.queenSide &&
            board.isEmpty(r, 3) && board.isEmpty(r, 2) && board.isEmpty(r, 1) &&
            !CheckDetector.isAttacked(board, r, 3, color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE) &&
            !CheckDetector.isAttacked(board, r, 2, color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE)) {
            moves.push({ from: { r, c: 4 }, to: { r, c: 2 }, isCastling: 'queen' });
        }

        return moves;
    }
}
