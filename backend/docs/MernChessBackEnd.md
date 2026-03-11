/**
 * SENIOR MERN DEVELOPER GUIDE: BACKEND & SOCKETS
 * File: backend/controllers/mernGameController.js
 */

// 1. BACKEND MOVE VALIDATION LOGIC
export const validateAndMove = async (req, res) => {
  const { gameId, from, to, board, nextTurn } = req.body;

  try {
    // A. Fetch current game state from DB
    const game = await Game.findById(gameId);
    if (!game) return res.status(404).json({ message: "Game not found" });

    // B. Security Check: It must be the player's turn 
    // (req.user._id comparison omitted for brevity)
    
    // C. Perform SERVER-SIDE Pawn Validation (Never trust the client)
    const piece = game.board[from.row][from.col];
    if (!piece || piece.type !== 'pawn') {
        return res.status(400).json({ message: "No pawn at selection" });
    }

    const isValid = validatePawnPath(from, to, game.board);
    if (!isValid) return res.status(400).json({ message: "Illegal pawn move" });

    // D. Update DB
    game.board = board; 
    game.turn = nextTurn;
    await game.save();

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PAWN PATH VALIDATION (Pure Function)
 */
function validatePawnPath(from, to, board) {
  const piece = board[from.row][from.col];
  const direction = piece.color === 'white' ? -1 : 1;
  const rowDiff = to.row - from.row;
  const colDiff = Math.abs(to.col - from.col);

  // Forward 1
  if (colDiff === 0 && rowDiff === direction) {
    return !board[to.row][to.col]; // Must be empty
  }
  
  // Forward 2 (First move)
  if (colDiff === 0 && rowDiff === direction * 2 && !piece.hasMoved) {
    const middleRow = from.row + direction;
    return !board[middleRow][from.col] && !board[to.row][to.col];
  }

  // Capture
  if (colDiff === 1 && rowDiff === direction) {
    const target = board[to.row][to.col];
    return target && target.color !== piece.color;
  }

  return false;
}

// 2. SOCKET.IO INTEGRATION (server.js / socket.js)
/**
 * io.on('connection', (socket) => {
 *   socket.on('make_move', (data) => {
 *      // Broadcast to other player in the room
 *      socket.to(data.gameId).emit('move_made', data);
 *   });
 * });
 */

// 3. COMMON BUGS & FIXES
/**
 * BUG 1: "Pawn doesn't move after hover"
 * CAUSE: Mouse out event clears the 'highlightedSquares' state, but the click happens 
 * milliseconds after mouse enter. If the highlight state is cleared too aggressively,
 * the click handler thinks the square isn't valid.
 * FIX: In handleSquareClick, check if a move is valid against the BOARD state logic, 
 * not just the 'highlightedSquares' array which is transient UI state.
 * 
 * BUG 2: "Stale State in React"
 * CAUSE: Using 'moveHistory' or 'board' inside a socket listener without functional updates.
 * FIX: Always use `setBoard(prev => ...)` or `useEffect` dependencies correctly.
 * 
 * BUG 3: "Ghost Jumps"
 * CAUSE: Only checking the target square for a 2-step pawn move, not the square in between.
 * FIX: Ensure `!board[middleRow][col]` is checked.
 */
