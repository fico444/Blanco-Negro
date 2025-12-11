import { getAllValidMoves, simulateMove, checkWin, getMovesForPiece, PLAYER_1, PLAYER_2 } from './gameRules';

const MAX_DEPTH = 3;

// Heuristic Evaluation
const evaluateBoard = (board, player) => {
    const opponent = player === PLAYER_1 ? PLAYER_2 : PLAYER_1;
    const win = checkWin(board);
    if (win) {
        if (win.winner === player) return 10000;
        if (win.winner === opponent) return -10000;
    }

    let score = 0;
    let myCount = 0;
    let opCount = 0;

    for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
            if (board[r][c] === player) {
                myCount++;
                // Center control bonus
                if (r >= 1 && r <= 3 && c >= 1 && c <= 3) score += 2;
            } else if (board[r][c] === opponent) {
                opCount++;
            }
        }
    }

    score += (myCount - opCount) * 10;

    // Random jitter to prevent identical loops
    score += Math.random();

    return score;
};

// Start Logic
export const getBestMove = (board, player, difficulty, isMultiJumping = false, selectedStart = null) => {
    // Get available moves
    let moves = [];
    if (isMultiJumping && selectedStart) {
        // We are forced to move specifically this piece (continue jump)
        moves = getMovesForPiece(board, selectedStart.r, selectedStart.c, player, true);
        // We also have the option to STOP if logic allows (but here we usually want to max jumps)
        // If we want to allow stopping, we treat "Stop" as a move that keeps current board and swaps turn? 
        // No, the caller handles stopping. AI here suggests a move. If no move returned, we stop.
        if (moves.length === 0) return null;
    } else {
        moves = getAllValidMoves(board, player);
    }

    if (moves.length === 0) return null;

    // Difficulty Levels
    if (difficulty === 'easy') {
        return moves[Math.floor(Math.random() * moves.length)];
    }

    // Medium: Greedy (1-ply)
    if (difficulty === 'medium') {
        let bestScore = -Infinity;
        let bestMove = moves[0];

        for (let move of moves) {
            const nextBoard = simulateMove(board, move, player);
            // If jump, we might have another turn, but greedy ignores that for simplicity or assumes end.
            const score = evaluateBoard(nextBoard, player);
            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }
        return bestMove;
    }

    // Hard: Minimax (Depth 3)
    // To properly handle multi-jumps in recursion would be expensive. 
    // We will use a simplified 3-ply that assumes "Move = End Turn" for non-jumps, 
    // and for jumps, we greedily complete the chain before swapping turn.

    const { move } = minimax(board, player, MAX_DEPTH, -Infinity, Infinity, true, player);
    return move || moves[0];
};

const minimax = (board, player, depth, alpha, beta, isMaximizing, rootPlayer) => {
    const win = checkWin(board);
    if (depth === 0 || win) {
        return { score: evaluateBoard(board, rootPlayer) };
    }

    const moves = getAllValidMoves(board, player);
    if (moves.length === 0) {
        // No moves = check if we lost? immobilization.
        // Effectively a loss if untrapped, but maybe just end game.
        return { score: evaluateBoard(board, rootPlayer) - 500 };
    }

    let bestMove = null;

    if (isMaximizing) {
        let maxEval = -Infinity;
        for (let move of moves) {
            // Apply move
            let nextBoard = simulateMove(board, move, player);
            let nextPlayer = player === PLAYER_1 ? PLAYER_2 : PLAYER_1;
            let nextIsMax = false;

            // Handle Chain Jump Logic locally?
            // If it was a jump, can we jump again? 
            // Simplifying Assumption for Perf: If it complicates, assume turn ends.
            // But we can check fast:
            if (move.type === 'jump') {
                // Check if can jump again from landing
                const extraMoves = getMovesForPiece(nextBoard, move.r, move.c, player, true);
                if (extraMoves.length > 0) {
                    // It's still our turn.
                    // We recursively start from here? Or just evaluate this state?
                    // Let's assume we take the best extra move?
                    // To avoid infinite complexity, we switch turn but give huge bonus?
                    // Correct way: Recursive call with SAME player, same depth.
                    nextPlayer = player;
                    nextIsMax = true;
                    // Lower depth cost usually? Or same depth? 
                    // If we don't reduce depth, infinite loops possible. Reduce depth.
                }
            }

            const evalResult = minimax(nextBoard, nextPlayer, depth - 1, alpha, beta, nextIsMax, rootPlayer);
            if (evalResult.score > maxEval) {
                maxEval = evalResult.score;
                bestMove = move;
            }
            alpha = Math.max(alpha, evalResult.score);
            if (beta <= alpha) break;
        }
        return { score: maxEval, move: bestMove };
    } else {
        let minEval = Infinity;
        for (let move of moves) {
            let nextBoard = simulateMove(board, move, player);
            let nextPlayer = player === PLAYER_1 ? PLAYER_2 : PLAYER_1;
            let nextIsMax = true;

            if (move.type === 'jump') {
                const extraMoves = getMovesForPiece(nextBoard, move.r, move.c, player, true);
                if (extraMoves.length > 0) {
                    nextPlayer = player;
                    nextIsMax = false;
                }
            }

            const evalResult = minimax(nextBoard, nextPlayer, depth - 1, alpha, beta, nextIsMax, rootPlayer);
            if (evalResult.score < minEval) {
                minEval = evalResult.score;
                bestMove = move;
            }
            beta = Math.min(beta, evalResult.score);
            if (beta <= alpha) break;
        }
        return { score: minEval, move: bestMove };
    }
};
