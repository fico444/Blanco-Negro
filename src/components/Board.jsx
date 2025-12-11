import React from 'react';
import { PLAYER_1, PLAYER_2 } from '../utils/gameRules';

const Token = ({ value }) => {
    const isWhite = value === PLAYER_2;
    return (
        <div className={`token ${isWhite ? 'flipped' : ''}`}>
            <div className="face front">
                <div className="face-inner"></div>
            </div>
            <div className="face back">
                <div className="face-inner"></div>
            </div>
        </div>
    );
};

const Board = ({ board, selected, validMoves, onSquareClick }) => {
    return (
        <div className="wood-board">
            {board.map((row, r) => (
                <React.Fragment key={r}>
                    {row.map((cell, c) => {
                        const isSelected = selected?.r === r && selected?.c === c;
                        const move = validMoves.find(m => m.r === r && m.c === c);
                        const isValid = !!move;
                        const isJump = move?.type === 'jump';

                        // Base class + conditionals
                        let className = 'square wood-texture';
                        if (isSelected) className += ' selected';
                        if (isValid) className += ' valid';

                        return (
                            <div
                                key={`${r}-${c}`}
                                onClick={() => onSquareClick(r, c, move)}
                                className={className}
                            >
                                {isValid && (
                                    <div className={`valid-dot ${isJump ? 'kill' : ''}`} />
                                )}
                                {cell !== 0 && (
                                    <Token value={cell} />
                                )}
                            </div>
                        );
                    })}
                </React.Fragment>
            ))}
        </div>
    );
};

export default Board;
