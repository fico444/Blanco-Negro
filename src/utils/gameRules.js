// Shared Constants and Game Logic
export const BOARD_SIZE = 5;
export const PLAYER_1 = 1; // Black
export const PLAYER_2 = 2; // White
export const EMPTY = 0;

export const DIRECTIONS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1]
];

export const isValidPos = (r, c) => r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;

export const getMovesForPiece = (board, r, c, player, justJumps = false) => {
    const moves = [];
    DIRECTIONS.forEach(([dr, dc]) => {
        // 1. Slide
        if (!justJumps) {
            const nr = r + dr, nc = c + dc;
            if (isValidPos(nr, nc) && board[nr][nc] === EMPTY) {
                moves.push({ r: nr, c: nc, type: 'slide', from: { r, c } });
            }
        }

        // 2. Jump
        const jr = r + dr * 2, jc = c + dc * 2;
        const mr = r + dr, mc = c + dc;
        if (isValidPos(jr, jc) && board[jr][jc] === EMPTY) {
            if (board[mr][mc] !== EMPTY && board[mr][mc] !== player) {
                moves.push({ r: jr, c: jc, type: 'jump', mid: { r: mr, c: mc }, from: { r, c } });
            }
        }
    });
    return moves;
};

export const getAllValidMoves = (board, player) => {
    let moves = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            if (board[r][c] === player) {
                moves = moves.concat(getMovesForPiece(board, r, c, player));
            }
        }
    }
    return moves;
};

export const checkWin = (board) => {
    // 1. Line of 5
    for (let i = 0; i < BOARD_SIZE; i++) {
        // Rows
        if (board[i][0] !== 0 && board[i].every(c => c === board[i][0])) {
             // Ignore starting base lines to prevent instant win on game start
             if (i === 0 && board[i][0] === PLAYER_1) continue;
             if (i === BOARD_SIZE - 1 && board[i][0] === PLAYER_2) continue;

             return { winner: board[i][0], reason: 'Línea de 5 (Fila)' };
        }
        // Cols
        if (board[0][i] !== 0 && board.every(r => r[i] === board[0][i]))
            return { winner: board[0][i], reason: 'Línea de 5 (Columna)' };
    }
    // Diagonals
    if (board[0][0] !== 0 && [0, 1, 2, 3, 4].every(i => board[i][i] === board[0][0]))
        return { winner: board[0][0], reason: 'Línea de 5 (Diag)' };
    if (board[0][4] !== 0 && [0, 1, 2, 3, 4].every(i => board[i][4 - i] === board[0][4]))
        return { winner: board[0][4], reason: 'Línea de 5 (Diag)' };

    // 2. All opponents flipped
    let p1 = 0, p2 = 0;
    board.flat().forEach(c => {
        if (c === PLAYER_1) p1++;
        if (c === PLAYER_2) p2++;
    });
    if (p1 === 0) return { winner: PLAYER_2, reason: 'Dominación Total' };
    if (p2 === 0) return { winner: PLAYER_1, reason: 'Dominación Total' };

    return null;
};

// Simulate a move and return new board state
export const simulateMove = (board, move, player) => {
    const newBoard = board.map(row => [...row]);
    const { from, r: toR, c: toC, type, mid } = move;

    newBoard[toR][toC] = player;
    newBoard[from.r][from.c] = EMPTY;

    if (type === 'jump') {
        newBoard[mid.r][mid.c] = player; // Flip
    }
    return newBoard;
};
