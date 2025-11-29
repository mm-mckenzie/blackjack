import React from 'react';
import { Card, Suit } from '../types';

interface CardProps {
  card: Card;
  small?: boolean;
}

const CardDisplay: React.FC<CardProps> = ({ card, small }) => {
  if (card.isHidden) {
    return (
      <div className={`
        ${small ? 'w-16 h-24 text-xs' : 'w-24 h-36 text-base'}
        bg-blue-900 border-2 border-blue-400 rounded-lg shadow-lg flex items-center justify-center
        card-enter relative overflow-hidden
      `}>
        <div className="absolute inset-0 bg-blue-800 opacity-50 pattern-grid-lg"></div>
        <span className="text-blue-200 text-2xl font-mono z-10">ROBO</span>
      </div>
    );
  }

  const isRed = card.suit === Suit.Hearts || card.suit === Suit.Diamonds;

  return (
    <div className={`
      ${small ? 'w-16 h-24' : 'w-24 h-36'}
      bg-white rounded-lg shadow-xl flex flex-col justify-between p-2
      card-enter select-none transform transition-transform hover:-translate-y-1
    `}>
      <div className={`font-bold ${isRed ? 'text-red-600' : 'text-slate-900'} text-left leading-none`}>
        <div className="text-lg">{card.rank}</div>
        <div className="text-xl">{card.suit}</div>
      </div>
      
      <div className={`text-4xl absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-20 ${isRed ? 'text-red-600' : 'text-slate-900'}`}>
        {card.suit}
      </div>

      <div className={`font-bold ${isRed ? 'text-red-600' : 'text-slate-900'} text-right leading-none transform rotate-180`}>
        <div className="text-lg">{card.rank}</div>
        <div className="text-xl">{card.suit}</div>
      </div>
    </div>
  );
};

export default CardDisplay;