import { useState, useEffect } from 'react';
import {
    BOARD_SIZE, PLAYER_1, PLAYER_2, EMPTY,
    getMovesForPiece, getAllValidMoves, checkWin
} from '../utils/gameRules';

const INITIAL_BOARD = Array(BOARD_SIZE).fill(null).map((_, r) => {
    if (r === 0) return Array(BOARD_SIZE).fill(PLAYER_1);
    if (r === BOARD_SIZE - 1) return Array(BOARD_SIZE).fill(PLAYER_2);
    return Array(BOARD_SIZE).fill(EMPTY);
});

export const useGameLogic = () => {
    const [board, setBoard] = useState(INITIAL_BOARD);
    const [turn, setTurn] = useState(PLAYER_1);
    const [selected, setSelected] = useState(null);
    const [validMoves, setValidMoves] = useState([]);
    const [winner, setWinner] = useState(null);
    const [winReason, setWinReason] = useState(null);
    const [isMultiJumping, setIsMultiJumping] = useState(false);

    const handleSelect = (r, c) => {
        if (winner) return;
        // Prevent selecting empty or enemy unless we are mid-jump (which is handled separately)
        if (board[r][c] !== turn) return;

        // If strict multi-jump enforcement is on, forbid changing selection:
        if (isMultiJumping && (selected?.r !== r || selected?.c !== c)) return;

        if (selected?.r === r && selected?.c === c && !isMultiJumping) {
            // Deselect
            setSelected(null);
            setValidMoves([]);
            return;
        }

        setSelected({ r, c });
        // If multi-jumping, we should have validMoves preset? 
        // Actually, if we re-click the active piece, we just show moves again.
        // But getMovesForPiece logic handles 'justJumps' if needed.
        // Here we rely on the state being consistent.
        if (isMultiJumping) {
            setValidMoves(getMovesForPiece(board, r, c, turn, true));
        } else {
            setValidMoves(getMovesForPiece(board, r, c, turn, false));
        }
    };

    const executeMove = (move) => {
        // Use the move's internal 'from' property if available (AI), otherwise fallback to selected (Human)
        // Note: All generated moves usually have 'from', so this makes 'selected' state less critical for execution.
        const source = move.from || selected;
        if (!source) return;

        const newBoard = board.map(row => [...row]);
        const { r: fr, c: fc } = source;
        const { r: tr, c: tc, type, mid } = move;

        // Move
        newBoard[tr][tc] = newBoard[fr][fc];
        newBoard[fr][fc] = EMPTY;

        let nextTurn = turn === PLAYER_1 ? PLAYER_2 : PLAYER_1;
        let mustContinue = false;

        if (type === 'jump') {
            newBoard[mid.r][mid.c] = turn; // Flip enemy

            // Multi-jump check
            const furtherMoves = getMovesForPiece(newBoard, tr, tc, turn, true);
            if (furtherMoves.length > 0) {
                mustContinue = true;
                setBoard(newBoard);
                setSelected({ r: tr, c: tc });
                setValidMoves(furtherMoves);
                setIsMultiJumping(true);

                // Check win condition instantly (e.g. 5 in a row formed)
                const win = checkWin(newBoard);
                if (win) {
                    setWinner(win.winner);
                    setWinReason(win.reason);
                    setIsMultiJumping(false);
                    setValidMoves([]); // Game Over
                }
                return; // Turn does NOT end
            }
        }

        setBoard(newBoard);
        setIsMultiJumping(false);
        setSelected(null);
        setValidMoves([]);

        // Win Check
        const win = checkWin(newBoard);
        if (win) {
            setWinner(win.winner);
            setWinReason(win.reason);
            return;
        }

        // Immobilization Check against NEXT player
        const opponentMoves = getAllValidMoves(newBoard, nextTurn);
        if (opponentMoves.length === 0) {
            setWinner(turn); // Current player wins if opponent can't move
            setWinReason('¡Oponente Inmovilizado!');
            return;
        }

        setTurn(nextTurn);
    };

    const endTurn = () => {
        // Allow ending turn manually if mid-jump (optional rule)
        if (isMultiJumping) {
            setIsMultiJumping(false);
            setSelected(null);
            setValidMoves([]);
            const nextTurn = turn === PLAYER_1 ? PLAYER_2 : PLAYER_1;

            // Check if next player can move
            const opponentMoves = getAllValidMoves(board, nextTurn);
            if (opponentMoves.length === 0) {
                setWinner(turn);
                setWinReason('¡Oponente Inmovilizado!');
                return;
            }

            setTurn(nextTurn);
        }
    };

    const resetGame = () => {
        setBoard(INITIAL_BOARD);
        setTurn(PLAYER_1);
        setSelected(null);
        setValidMoves([]);
        setWinner(null);
        setWinReason(null);
        setIsMultiJumping(false);
    };

    return {
        board,
        turn,
        selected,
        validMoves,
        winner,
        winReason,
        isMultiJumping,
        handleSelect,
        executeMove,
        endTurn,
        resetGame,
        // Helpers for UI
        PLAYER_1,
        PLAYER_2
    };
};
