export enum Suit {
  Hearts = '♥',
  Diamonds = '♦',
  Clubs = '♣',
  Spades = '♠'
}

export enum Rank {
  Two = '2', Three = '3', Four = '4', Five = '5', Six = '6',
  Seven = '7', Eight = '8', Nine = '9', Ten = '10',
  Jack = 'J', Queen = 'Q', King = 'K', Ace = 'A'
}

export interface Card {
  suit: Suit;
  rank: Rank;
  value: number;
  isHidden?: boolean;
}

export type GamePhase = 'setup' | 'betting' | 'dealing' | 'playerTurn' | 'dealerTurn' | 'resolving' | 'gameOver';

export interface Player {
  id: number;
  name: string;
  hand: Card[];
  chips: number;
  currentBet: number;
  status: 'active' | 'standing' | 'busted' | 'blackjack';
  result?: 'win' | 'lose' | 'push' | 'blackjack';
}

export interface GameState {
  deck: Card[];
  dealerHand: Card[];
  players: Player[];
  activePlayerIndex: number; // 0 for Player 1, 1 for Player 2
  phase: GamePhase;
  dealerMessage: string;
  isThinking: boolean;
}