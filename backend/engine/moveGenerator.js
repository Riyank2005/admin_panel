import { PIECES, COLORS } from './constants.js';

export class MoveGenerator {
    static getPseudoLegalMoves(board, color) {
        let moves = [];
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = board.getPiece(r, c);
                if (piece && piece.color === color) {
                    moves = moves.concat(this.getPieceMoves(board, r, c));
                }
            }
        }
        return moves;
    }

    static getPieceMoves(board, r, c) {
        const piece = board.getPiece(r, c);
        switch (piece.type) {
            case PIECES.PAWN: return this.getPawnMoves(board, r, c);
            case PIECES.ROOK: return this.getSlidingMoves(board, r, c, [[0, 1], [0, -1], [1, 0], [-1, 0]]);
            case PIECES.BISHOP: return this.getSlidingMoves(board, r, c, [[1, 1], [1, -1], [-1, 1], [-1, -1]]);
            case PIECES.QUEEN: return this.getSlidingMoves(board, r, c, [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
            case PIECES.KNIGHT: return this.getSteppingMoves(board, r, c, [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]]);
            case PIECES.KING: return this.getSteppingMoves(board, r, c, [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
            default: return [];
        }
    }

    static getPawnMoves(board, r, c) {
        const moves = [];
        const piece = board.getPiece(r, c);
        const dir = piece.color === COLORS.WHITE ? -1 : 1;
        const startRow = piece.color === COLORS.WHITE ? 6 : 1;

        // Forward
        if (board.isEmpty(r + dir, c)) {
            moves.push({ from: { r, c }, to: { r: r + dir, c } });
            if (r === startRow && board.isEmpty(r + 2 * dir, c)) {
                moves.push({ from: { r, c }, to: { r: r + 2 * dir, c } });
            }
        }

        // Captures
        for (const dc of [-1, 1]) {
            const target = board.getPiece(r + dir, c + dc);
            if (target && target.color !== piece.color) {
                moves.push({ from: { r, c }, to: { r: r + dir, c: c + dc } });
            }
            // En Passant
            if (board.enPassantTarget && board.enPassantTarget.r === r + dir && board.enPassantTarget.c === c + dc) {
                moves.push({ from: { r, c }, to: { r: r + dir, c: c + dc }, isEnPassant: true });
            }
        }

        return moves;
    }

    static getSlidingMoves(board, r, c, directions) {
        const moves = [];
        const piece = board.getPiece(r, c);
        for (const [dr, dc] of directions) {
            for (let i = 1; i < 8; i++) {
                const nr = r + dr * i;
                const nc = c + dc * i;
                if (nr < 0 || nr > 7 || nc < 0 || nc > 7) break;
                const target = board.getPiece(nr, nc);
                if (!target) {
                    moves.push({ from: { r, c }, to: { r: nr, c: nc } });
                } else {
                    if (target.color !== piece.color) {
                        moves.push({ from: { r, c }, to: { r: nr, c: nc } });
                    }
                    break;
                }
            }
        }
        return moves;
    }

    static getSteppingMoves(board, r, c, offsets) {
        const moves = [];
        const piece = board.getPiece(r, c);
        for (const [dr, dc] of offsets) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
            const target = board.getPiece(nr, nc);
            if (!target || target.color !== piece.color) {
                moves.push({ from: { r, c }, to: { r: nr, c: nc } });
            }
        }
        return moves;
    }
}
