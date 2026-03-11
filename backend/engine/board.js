import { PIECES, COLORS } from './constants.js';

export class Board {
    constructor() {
        this.grid = Array(8).fill(null).map(() => Array(8).fill(null));
        this.turn = COLORS.WHITE;
        this.castlingRights = {
            white: { kingSide: true, queenSide: true },
            black: { kingSide: true, queenSide: true }
        };
        this.enPassantTarget = null; // { r, c }
        this.halfMoveClock = 0;
        this.fullMoveNumber = 1;
    }

    static fromFEN(fen) {
        const board = new Board();
        const [pieces, turn, castling, ep, halfMove, fullMove] = fen.split(' ');

        // Parse pieces
        const rows = pieces.split('/');
        rows.forEach((row, r) => {
            let c = 0;
            for (const char of row) {
                if (/\d/.test(char)) {
                    c += parseInt(char);
                } else {
                    const color = char === char.toUpperCase() ? COLORS.WHITE : COLORS.BLACK;
                    const type = this.charToType(char.toLowerCase());
                    board.grid[r][c] = { type, color, hasMoved: false };
                    c++;
                }
            }
        });

        // Parse turn
        board.turn = turn === 'w' ? COLORS.WHITE : COLORS.BLACK;

        // Parse castling
        board.castlingRights.white.kingSide = castling.includes('K');
        board.castlingRights.white.queenSide = castling.includes('Q');
        board.castlingRights.black.kingSide = castling.includes('k');
        board.castlingRights.black.queenSide = castling.includes('q');

        // Parse EP
        if (ep !== '-') {
            board.enPassantTarget = this.algebraicToCoords(ep);
        }

        board.halfMoveClock = parseInt(halfMove);
        board.fullMoveNumber = parseInt(fullMove);

        return board;
    }

    static charToType(char) {
        const map = {
            'p': PIECES.PAWN,
            'r': PIECES.ROOK,
            'n': PIECES.KNIGHT,
            'b': PIECES.BISHOP,
            'q': PIECES.QUEEN,
            'k': PIECES.KING
        };
        return map[char];
    }

    static algebraicToCoords(s) {
        const c = s.charCodeAt(0) - 97;
        const r = 8 - parseInt(s[1]);
        return { r, c };
    }

    clone() {
        const newBoard = new Board();
        newBoard.grid = this.grid.map(row => row.map(cell => cell ? { ...cell } : null));
        newBoard.turn = this.turn;
        newBoard.castlingRights = JSON.parse(JSON.stringify(this.castlingRights));
        newBoard.enPassantTarget = this.enPassantTarget ? { ...this.enPassantTarget } : null;
        newBoard.halfMoveClock = this.halfMoveClock;
        newBoard.fullMoveNumber = this.fullMoveNumber;
        return newBoard;
    }

    getPiece(r, c) {
        if (r < 0 || r > 7 || c < 0 || c > 7) return null;
        return this.grid[r][c];
    }

    setPiece(r, c, piece) {
        this.grid[r][c] = piece;
    }

    isEmpty(r, c) {
        return this.getPiece(r, c) === null;
    }

    isColor(r, c, color) {
        const p = this.getPiece(r, c);
        return p && p.color === color;
    }

    toFEN() {
        let fen = "";
        for (let r = 0; r < 8; r++) {
            let empty = 0;
            for (let c = 0; c < 8; c++) {
                const p = this.getPiece(r, c);
                if (p) {
                    if (empty > 0) fen += empty;
                    empty = 0;
                    fen += Board.typeToChar(p.type, p.color);
                } else {
                    empty++;
                }
            }
            if (empty > 0) fen += empty;
            if (r < 7) fen += "/";
        }

        const turnChar = this.turn === COLORS.WHITE ? 'w' : 'b';
        let castling = "";
        if (this.castlingRights.white.kingSide) castling += 'K';
        if (this.castlingRights.white.queenSide) castling += 'Q';
        if (this.castlingRights.black.kingSide) castling += 'k';
        if (this.castlingRights.black.queenSide) castling += 'q';
        if (castling === "") castling = "-";

        const ep = this.enPassantTarget ? Board.coordsToAlgebraic(this.enPassantTarget) : "-";

        return `${fen} ${turnChar} ${castling} ${ep} ${this.halfMoveClock} ${this.fullMoveNumber}`;
    }

    static typeToChar(type, color) {
        const map = {
            [PIECES.PAWN]: 'p', [PIECES.ROOK]: 'r', [PIECES.KNIGHT]: 'n',
            [PIECES.BISHOP]: 'b', [PIECES.QUEEN]: 'q', [PIECES.KING]: 'k'
        };
        const c = map[type];
        return color === COLORS.WHITE ? c.toUpperCase() : c;
    }

    static coordsToAlgebraic({ r, c }) {
        const file = String.fromCharCode(97 + c);
        const rank = 8 - r;
        return file + rank;
    }
}
