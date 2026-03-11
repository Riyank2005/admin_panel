import { MoveGenerator } from './moveGenerator.js';
import { CheckDetector } from './checkDetector.js';
import { SpecialMoves } from './specialMoves.js';
import { PIECES, COLORS } from './constants.js';

export class MoveValidator {
    static getLegalMoves(board, color) {
        let pseudoMoves = MoveGenerator.getPseudoLegalMoves(board, color);

        // Add castling
        if (color === board.turn) {
            pseudoMoves = pseudoMoves.concat(SpecialMoves.getCastlingMoves(board, color));
        }

        return pseudoMoves.filter(move => {
            const tempBoard = board.clone();
            this.executeMove(tempBoard, move);
            return !CheckDetector.isKingInCheck(tempBoard, color);
        });
    }

    static executeMove(board, move) {
        const piece = board.getPiece(move.from.r, move.from.c);

        // Handle HalfMoveClock (pawn moves or captures reset it)
        if (piece.type === PIECES.PAWN || !board.isEmpty(move.to.r, move.to.c)) {
            board.halfMoveClock = 0;
        } else {
            board.halfMoveClock++;
        }

        // Handle EP Capture
        if (move.isEnPassant) {
            const captureR = move.from.r;
            board.setPiece(captureR, move.to.c, null);
        }

        // Handle Castling
        if (move.isCastling === 'king') {
            const rook = board.getPiece(move.from.r, 7);
            board.setPiece(move.from.r, 5, rook);
            board.setPiece(move.from.r, 7, null);
        } else if (move.isCastling === 'queen') {
            const rook = board.getPiece(move.from.r, 0);
            board.setPiece(move.from.r, 3, rook);
            board.setPiece(move.from.r, 0, null);
        }

        // Update EP target
        if (piece.type === PIECES.PAWN && Math.abs(move.from.r - move.to.r) === 2) {
            board.enPassantTarget = { r: (move.from.r + move.to.r) / 2, c: move.from.c };
        } else {
            board.enPassantTarget = null;
        }

        // Update Castling Rights
        if (piece.type === PIECES.KING) {
            board.castlingRights[piece.color].kingSide = false;
            board.castlingRights[piece.color].queenSide = false;
        }
        if (piece.type === PIECES.ROOK) {
            if (move.from.c === 0) board.castlingRights[piece.color].queenSide = false;
            if (move.from.c === 7) board.castlingRights[piece.color].kingSide = false;
        }

        // Execute piece movement
        board.setPiece(move.to.r, move.to.c, { ...piece, hasMoved: true });
        board.setPiece(move.from.r, move.from.c, null);

        // Handle Promotion
        if (piece.type === PIECES.PAWN && (move.to.r === 0 || move.to.r === 7)) {
            board.setPiece(move.to.r, move.to.c, {
                type: move.promotion || PIECES.QUEEN,
                color: piece.color,
                hasMoved: true
            });
        }

        // Swapping turns
        if (board.turn === COLORS.BLACK) board.fullMoveNumber++;
        board.turn = board.turn === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE;
    }
}
