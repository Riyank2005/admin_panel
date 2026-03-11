import { MoveGenerator } from './moveGenerator.js';
import { PIECES } from './constants.js';

export class CheckDetector {
    static isKingInCheck(board, color) {
        // Find king
        let kr, kc;
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = board.getPiece(r, c);
                if (p && p.type === PIECES.KING && p.color === color) {
                    kr = r; kc = c;
                    break;
                }
            }
        }

        const opponentColor = color === 'white' ? 'black' : 'white';
        const opponentMoves = MoveGenerator.getPseudoLegalMoves(board, opponentColor);

        return opponentMoves.some(m => m.to.r === kr && m.to.c === kc);
    }

    static isAttacked(board, r, c, attackerColor) {
        const moves = MoveGenerator.getPseudoLegalMoves(board, attackerColor);
        return moves.some(m => m.to.r === r && m.to.c === c);
    }
}
