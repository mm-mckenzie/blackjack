import React from 'react';
import { Player, GamePhase } from '../types';
import CardDisplay from './CardDisplay';
import { calculateScore } from '../utils/gameLogic';
import { User, Coins } from 'lucide-react';

interface PlayerAreaProps {
  player: Player;
  isActive: boolean;
  gamePhase: GamePhase;
  onHit: () => void;
  onStand: () => void;
  onBet: (amount: number) => void;
}

const PlayerArea: React.FC<PlayerAreaProps> = ({ player, isActive, gamePhase, onHit, onStand, onBet }) => {
  const score = calculateScore(player.hand);
  const isBetting = gamePhase === 'betting';
  const isPlaying = gamePhase === 'playerTurn' && isActive;
  
  // Dynamic border based on status
  let borderColor = 'border-slate-700';
  if (isActive) borderColor = 'border-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.3)]';
  if (player.result === 'win') borderColor = 'border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.3)]';
  if (player.result === 'lose') borderColor = 'border-red-500 opacity-75';
  if (player.result === 'blackjack') borderColor = 'border-purple-500 shadow-[0_0_20px_rgba(168,85,247,0.5)]';

  return (
    <div className={`flex flex-col items-center bg-slate-800/80 backdrop-blur-sm p-4 rounded-xl border-2 transition-all duration-300 ${borderColor} min-w-[300px]`}>
      <div className="flex justify-between w-full mb-4 items-center border-b border-slate-700 pb-2">
        <div className="flex items-center space-x-2">
          <div className="bg-slate-700 p-1.5 rounded-full">
            <User size={20} className="text-slate-300" />
          </div>
          <h3 className="font-bold text-lg text-white">{player.name}</h3>
        </div>
        <div className="flex items-center space-x-2 bg-black/40 px-3 py-1 rounded-full">
          <Coins size={16} className="text-yellow-400" />
          <span className="font-mono text-yellow-400 font-bold">{player.chips}</span>
        </div>
      </div>

      {/* Cards Area */}
      <div className="h-40 w-full flex items-center justify-center mb-4">
        {player.hand.length === 0 ? (
          <div className="text-slate-500 text-sm italic border-2 border-dashed border-slate-700 rounded-lg w-24 h-36 flex items-center justify-center">
            Empty Hand
          </div>
        ) : (
          <div className="flex -space-x-12">
            {player.hand.map((card, idx) => (
              <div key={idx} className="relative" style={{ zIndex: idx, transform: `rotate(${(idx - player.hand.length/2) * 5}deg)` }}>
                <CardDisplay card={card} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Score & Status */}
      <div className="mb-4 text-center h-8">
        {player.hand.length > 0 && (
          <div className="inline-flex flex-col">
             <span className="text-xs text-slate-400 font-bold tracking-widest uppercase">Score</span>
             <span className={`text-xl font-mono font-bold ${score > 21 ? 'text-red-500' : 'text-white'}`}>
                {score} {score > 21 && '(BUST)'} {score === 21 && player.hand.length === 2 && '(BLACKJACK)'}
             </span>
          </div>
        )}
        {player.result && (
            <div className={`font-bold text-lg uppercase ${player.result === 'win' || player.result === 'blackjack' ? 'text-green-400' : player.result === 'push' ? 'text-blue-300' : 'text-red-400'}`}>
                {player.result === 'blackjack' ? 'BLACKJACK!' : player.result === 'push' ? 'PUSH' : player.result === 'win' ? 'WINNER!' : 'LOST'}
            </div>
        )}
      </div>

      {/* Betting Controls */}
      {isBetting && !player.currentBet && (
        <div className="w-full grid grid-cols-3 gap-2">
          {[10, 25, 50].map(amt => (
            <button
              key={amt}
              disabled={player.chips < amt}
              onClick={() => onBet(amt)}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold py-2 rounded-lg transition-colors text-sm"
            >
              Bet {amt}
            </button>
          ))}
        </div>
      )}
      
      {isBetting && player.currentBet > 0 && (
          <div className="text-indigo-300 font-mono">Bet Placed: {player.currentBet}</div>
      )}

      {/* Playing Controls */}
      {isPlaying && (
        <div className="flex space-x-4 w-full">
          <button
            onClick={onHit}
            className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-lg shadow-lg transform active:scale-95 transition-all"
          >
            HIT
          </button>
          <button
            onClick={onStand}
            className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-lg shadow-lg transform active:scale-95 transition-all"
          >
            STAND
          </button>
        </div>
      )}
      
      {!isBetting && !isPlaying && !player.result && player.status !== 'standing' && player.status !== 'busted' && player.status !== 'blackjack' && (
          <div className="text-slate-500 text-sm">Waiting...</div>
      )}
      {(player.status === 'standing' || player.status === 'busted' || player.status === 'blackjack') && !player.result && (
          <div className="text-slate-400 text-sm font-bold uppercase tracking-wider">{player.status}</div>
      )}

    </div>
  );
};

export default PlayerArea;