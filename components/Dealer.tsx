import React from 'react';
import { Card } from '../types';
import CardDisplay from './CardDisplay';
import { calculateScore } from '../utils/gameLogic';
import { Bot, MessageSquare } from 'lucide-react';

interface DealerProps {
  hand: Card[];
  message: string;
  isThinking: boolean;
}

const Dealer: React.FC<DealerProps> = ({ hand, message, isThinking }) => {
  const score = calculateScore(hand);

  return (
    <div className="flex flex-col items-center justify-center py-8 relative">
      <div className="flex items-center space-x-4 mb-6">
        <div className={`relative p-3 rounded-full ${isThinking ? 'bg-yellow-500 animate-pulse' : 'bg-cyan-600'}`}>
          <Bot size={40} className="text-white" />
          <div className="absolute -bottom-1 -right-1 bg-green-500 w-4 h-4 rounded-full border-2 border-slate-900"></div>
        </div>
        
        <div className="relative max-w-xs md:max-w-md bg-slate-800 p-4 rounded-2xl rounded-tl-none border border-slate-700 shadow-lg">
           <MessageSquare className="absolute -top-3 -left-3 text-slate-700 transform rotate-12" size={24} />
           <p className="text-cyan-100 font-mono text-sm md:text-base">
             {isThinking ? "Processing quantum probabilities..." : message}
           </p>
        </div>
      </div>

      <div className="relative h-40 flex items-center justify-center">
         <div className="flex -space-x-12">
            {hand.map((card, idx) => (
              <div key={idx} className="relative transition-transform" style={{ zIndex: idx, transform: `translateX(${idx * 10}px) rotate(${(idx - hand.length/2) * 5}deg)` }}>
                <CardDisplay card={card} />
              </div>
            ))}
         </div>
      </div>
      
      <div className="mt-4 bg-slate-800 px-4 py-1 rounded-full border border-slate-700">
        <span className="text-slate-400 text-sm font-semibold tracking-wider">DEALER SCORE: </span>
        <span className="text-white font-mono font-bold">{score}</span>
      </div>
    </div>
  );
};

export default Dealer;