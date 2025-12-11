import React, { useState, useEffect, useRef } from 'react';
import Board from './components/Board';
import { useGameLogic } from './hooks/useGameLogic';
import { getBestMove } from './utils/ai';
import { playMoveSound, playFlipSound, playWinSound, playSelectSound } from './utils/audio';
import { PLAYER_1, PLAYER_2 } from './utils/gameRules';
import { RotateCcw, Volume2, VolumeX, HelpCircle, Trophy } from 'lucide-react';
import confetti from 'canvas-confetti';

const Tutorial = ({ onClose }) => {
  const [step, setStep] = useState(0);
  const steps = [
    { title: "Bienvenido a Blanco y Negro", text: "Un juego de mesa estratégico de giros tácticos y saltos. Juegas como las Negras (Comienzan arriba)." },
    { title: "Movimiento", text: "Haz clic en una ficha para seleccionarla. Puedes moverte 1 espacio en cualquier dirección (deslizar) si está vacío." },
    { title: "Saltar y Voltear", text: "¡Salta sobre los enemigos para VOLTEAR su color! Si logras un salto, verifica si puedes saltar de nuevo para un combo." },
    { title: "Cómo ganar", text: "Dos formas de ganar: 1) Formar una línea de 5. 2) Eliminar o inmovilizar a todos los oponentes." },
    { title: "¿Listo?", text: "¡Buena suerte! Puedes cambiar al modo IA en el panel de configuración." }
  ];

  return (
    <div className="overlay">
      <div className="panel max-w-md text-center">
        <h2 className="text-2xl font-bold mb-4 text-amber-500">{steps[step].title}</h2>
        <p className="mb-6 text-lg">{steps[step].text}</p>
        <div className="flex justify-between items-center gap-2">
          {step > 0 && <button className="btn-primary" onClick={() => setStep(s => s - 1)}>Atrás</button>}

          <div className="flex gap-2 ml-auto">
            {step < steps.length - 1 && (
              <button className="btn-primary" onClick={onClose}>
                Saltar
              </button>
            )}
            <button className="btn-primary" onClick={() => {
              if (step < steps.length - 1) setStep(s => s + 1);
              else onClose();
            }}>
              {step < steps.length - 1 ? "Siguiente" : "Jugar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function App() {
  const logic = useGameLogic();
  const {
    board, turn, winner, winReason, selected, validMoves,
    handleSelect, executeMove, isMultiJumping, endTurn, resetGame,
    PLAYER_1: P1, PLAYER_2: P2
  } = logic;

  const [aiMode, setAiMode] = useState(true); // Default to PvAI
  const [difficulty, setDifficulty] = useState('medium');
  const [showTutorial, setShowTutorial] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Sound Effects Hook
  useEffect(() => {
    // We can't easily detect "flip" vs "slide" from hook state changes alone without tracking prev board.
    // Ideally we'd play sound IN the executeMove function, but we wanted to keep logic pure.
    // We'll wrap executeMove here.
  }, [board]);

  const handleSquareClick = (r, c, validMove) => {
    if (winner) return;

    // If AI's turn, ignore clicks
    if (aiMode && turn === P2) return;

    if (validMove) {
      // Execute move
      if (soundEnabled) {
        if (validMove.type === 'jump') playFlipSound();
        else playMoveSound();
      }
      executeMove(validMove);
    } else {
      // Select logic
      if (soundEnabled && board[r][c] === turn) playSelectSound();
      handleSelect(r, c);
    }
  };

  // AI Turn
  useEffect(() => {
    if (!winner && aiMode && turn === P2) {
      const timer = setTimeout(() => {
        const move = getBestMove(board, P2, difficulty, isMultiJumping, selected);
        if (move) {
          if (soundEnabled) {
            if (move.type === 'jump') playFlipSound();
            else playMoveSound();
          }
          executeMove(move);
        } else {
          // Should not happen if game not over, but if stuck
          if (isMultiJumping) endTurn();
        }
      }, 1000); // Think time
      return () => clearTimeout(timer);
    }
  }, [turn, isMultiJumping, board, winner, aiMode, difficulty, selected]);

  // Win Effect
  useEffect(() => {
    if (winner) {
      if (soundEnabled) playWinSound();
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#d4af37', '#ffffff', '#000000']
      });
    }
  }, [winner]);

  return (
    <div className="app-container">
      {/* Tutorial Overlay */}
      {showTutorial && <Tutorial onClose={() => setShowTutorial(false)} />}

      {/* Game Board Section */}
      <div className="flex flex-col items-center">
        <h1 className="text-4xl font-bold mb-6 text-amber-500 tracking-wider drop-shadow-lg" style={{ fontFamily: 'Georgia, serif' }}>
          BLANCO Y NEGRO
        </h1>

        <Board
          board={board}
          selected={selected}
          validMoves={validMoves}
          onSquareClick={handleSquareClick}
        />

        {/* Status Message */}
        <div className="mt-6 h-12 flex items-center justify-center">
          {winner ? (
            <div className="flex items-center gap-2 text-2xl font-bold text-yellow-400 animate-bounce">
              <Trophy /> {winner === P1 ? "¡Ganan las Negras!" : "¡Ganan las Blancas!"} - {winReason}
            </div>
          ) : (
            <div className={`text-xl font-medium ${turn === P1 ? 'text-gray-400' : 'text-white'}`}>
              {turn === P1 ? "Turno de Negras" : "Turno de Blancas"}
              {isMultiJumping && <span className="text-red-400 ml-2">(¡Doble Salto!)</span>}
            </div>
          )}
        </div>
      </div>

      {/* Control Panel */}
      <div className="panel flex flex-col gap-6">
        <div>
          <h3 className="text-gray-400 text-sm uppercase tracking-wider mb-2">Info del Juego</h3>
          <div className="flex justify-between items-center mb-2">
            <span>Modo Actual:</span>
            <span className="font-bold text-amber-500">{aiMode ? `vs IA (${difficulty})` : 'vs Jugador'}</span>
          </div>
          {isMultiJumping && (
            <button className="btn-primary w-full bg-red-800" onClick={endTurn}>
              Terminar Turno (Pasar)
            </button>
          )}
        </div>

        <div>
          <h3 className="text-gray-400 text-sm uppercase tracking-wider mb-2">Configuración</h3>
          <div className="flex flex-col gap-2">
            <label className="flex items-center justify-between cursor-pointer hover:bg-white/5 p-2 rounded">
              <span>IA Activada</span>
              <input type="checkbox" checked={aiMode} onChange={(e) => setAiMode(e.target.checked)} className="accent-amber-500 w-5 h-5" />
            </label>

            {aiMode && (
              <div className="flex gap-2">
                {['fácil', 'medio', 'difícil'].map((dLabel, i) => {
                  const dValue = ['easy', 'medium', 'hard'][i];
                  return (
                    <button
                      key={dValue}
                      onClick={() => setDifficulty(dValue)}
                      className={`flex-1 py-1 px-2 rounded text-xs uppercase font-bold border ${difficulty === dValue ? 'bg-amber-700 border-amber-500' : 'bg-transparent border-gray-600 opacity-50'}`}
                    >
                      {dLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <button className="btn-primary flex-1 flex items-center justify-center gap-2" onClick={resetGame}>
            <RotateCcw size={18} /> Reiniciar
          </button>
          <button className="btn-primary flex items-center justify-center px-3" onClick={() => setSoundEnabled(!soundEnabled)}>
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button className="btn-primary flex items-center justify-center px-3" onClick={() => setShowTutorial(true)}>
            <HelpCircle size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
