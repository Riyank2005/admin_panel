import { Board } from './board.js';
import { MoveValidator } from './moveValidator.js';
import { GameState } from './gameState.js';
import { INITIAL_FEN } from './constants.js';

export const Engine = {
    createGame(fen = INITIAL_FEN) {
        return Board.fromFEN(fen);
    },

    validateMove(fen, move) {
        const board = Board.fromFEN(fen);
        const legalMoves = MoveValidator.getLegalMoves(board, board.turn);

        const foundMove = legalMoves.find(m =>
            m.from.r === move.from.r &&
            m.from.c === move.from.c &&
            m.to.r === move.to.r &&
            m.to.c === move.to.c
        );

        if (!foundMove) return { legal: false };

        const nextBoard = board.clone();
        MoveValidator.executeMove(nextBoard, { ...foundMove, promotion: move.promotion });

        return {
            legal: true,
            status: GameState.getStatus(nextBoard),
            nextState: nextBoard.toFEN()
        };
    }
};
