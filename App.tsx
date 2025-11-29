import React, { useState, useEffect, useCallback } from 'react';
import { GameState, Player, Card, GamePhase } from './types';
import { createDeck, calculateScore, isBlackjack } from './utils/gameLogic';
import { getDealerCommentary } from './services/geminiService';
import Dealer from './components/Dealer';
import PlayerArea from './components/PlayerArea';
import { RefreshCw, Users, Home } from 'lucide-react';

const INITIAL_CHIPS = 50;

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    deck: [],
    dealerHand: [],
    players: [],
    activePlayerIndex: 0,
    phase: 'setup',
    dealerMessage: 'Booting up... How many humans am I crushing today?',
    isThinking: false
  });

  // --- Helpers to update state safely ---
  const updatePlayer = (index: number, updates: Partial<Player>) => {
    setGameState(prev => {
      const newPlayers = [...prev.players];
      newPlayers[index] = { ...newPlayers[index], ...updates };
      return { ...prev, players: newPlayers };
    });
  };

  const updateDealerMessage = async (state: GameState, event: 'welcome' | 'playerBust' | 'dealerTurn' | 'endRound') => {
    setGameState(prev => ({ ...prev, isThinking: true }));
    const msg = await getDealerCommentary(state, event);
    setGameState(prev => ({ ...prev, dealerMessage: msg, isThinking: false }));
  };

  // --- Game Flow Logic ---

  // 0. Setup Phase
  const startGame = (playerCount: number) => {
    const newPlayers: Player[] = Array.from({ length: playerCount }, (_, i) => ({
      id: i + 1,
      name: `Player ${i + 1}`,
      hand: [],
      chips: INITIAL_CHIPS,
      currentBet: 0,
      status: 'active'
    }));

    setGameState(prev => ({
      ...prev,
      players: newPlayers,
      phase: 'betting',
      dealerMessage: 'Welcome to the table. Place your bets, humans.'
    }));
  };

  // 1. Start Betting Phase (handled by UI init)
  
  // 2. Handle Bet Placement
  const handleBet = (playerIndex: number, amount: number) => {
    updatePlayer(playerIndex, { currentBet: amount, chips: gameState.players[playerIndex].chips - amount });
    
    // Check if all players have bet
    setGameState(prev => {
       const allBet = prev.players.every((p, idx) => idx === playerIndex ? true : p.currentBet > 0);
       if (allBet) {
         // Proceed to Dealing
         return { ...prev, phase: 'dealing' };
       }
       return prev;
    });
  };

  // 3. Dealing Logic (Triggered when phase becomes 'dealing')
  useEffect(() => {
    if (gameState.phase === 'dealing') {
      const deck = createDeck();
      
      // Deal 2 cards to each player
      const currentPlayers = [...gameState.players];
      const updatedPlayers = currentPlayers.map(p => {
        const c1 = deck.pop()!;
        const c2 = deck.pop()!;
        const hand = [c1, c2];
        const isBJ = isBlackjack(hand);
        return { ...p, hand, status: isBJ ? 'blackjack' : 'active' } as Player;
      });

      const dealerHand = [deck.pop()!, { ...deck.pop()!, isHidden: true }];

      setGameState(prev => ({
        ...prev,
        deck,
        dealerHand,
        players: updatedPlayers,
        phase: 'playerTurn',
        activePlayerIndex: 0
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState.phase]);

  // 4. Player Turns Auto-Skip Logic
  useEffect(() => {
    if (gameState.phase === 'playerTurn') {
      const currentPlayer = gameState.players[gameState.activePlayerIndex];
      
      // If current player is already done (Blackjack from deal), move next
      if (currentPlayer.status !== 'active') {
        nextTurn();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState.phase, gameState.activePlayerIndex, gameState.players]);

  const nextTurn = () => {
    setGameState(prev => {
      const nextIndex = prev.activePlayerIndex + 1;
      if (nextIndex < prev.players.length) {
        return { ...prev, activePlayerIndex: nextIndex };
      } else {
        // All players done
        return { ...prev, phase: 'dealerTurn' };
      }
    });
  };

  const handleHit = () => {
    const idx = gameState.activePlayerIndex;
    const player = gameState.players[idx];
    const newDeck = [...gameState.deck];
    const card = newDeck.pop()!;
    const newHand = [...player.hand, card];
    const score = calculateScore(newHand);

    let newStatus: Player['status'] = 'active';
    let bustEvent = false;

    if (score > 21) {
      newStatus = 'busted';
      bustEvent = true;
    } else if (score === 21) {
      // Auto stand on 21
      newStatus = 'standing'; 
    }

    setGameState(prev => {
        const newPlayers = [...prev.players];
        newPlayers[idx] = { ...player, hand: newHand, status: newStatus };
        return { ...prev, deck: newDeck, players: newPlayers };
    });

    if (bustEvent) {
       updateDealerMessage({...gameState, players: gameState.players.map((p, i) => i === idx ? {...p, hand: newHand, status: 'busted'} : p)}, 'playerBust');
       setTimeout(() => nextTurn(), 1500);
    } else if (newStatus === 'standing') {
       setTimeout(() => nextTurn(), 500);
    }
  };

  const handleStand = () => {
    updatePlayer(gameState.activePlayerIndex, { status: 'standing' });
    nextTurn();
  };

  // 5. Dealer Turn Logic
  useEffect(() => {
    if (gameState.phase === 'dealerTurn') {
        const playDealer = async () => {
            // Reveal card
            let currentDealerHand = gameState.dealerHand.map(c => ({ ...c, isHidden: false }));
            setGameState(prev => ({ ...prev, dealerHand: currentDealerHand }));
            
            // Initial dealer commentary
            await updateDealerMessage({ ...gameState, dealerHand: currentDealerHand }, 'dealerTurn');

            let deck = [...gameState.deck];
            
            // Dealer draws until 17
            const drawLoop = async () => {
                let score = calculateScore(currentDealerHand);
                while (score < 17) {
                    await new Promise(r => setTimeout(r, 1000));
                    const card = deck.pop()!;
                    currentDealerHand = [...currentDealerHand, card];
                    setGameState(prev => ({ ...prev, dealerHand: currentDealerHand, deck }));
                    score = calculateScore(currentDealerHand);
                }
                
                setTimeout(() => {
                    setGameState(prev => ({ ...prev, phase: 'resolving' }));
                }, 800);
            };
            
            drawLoop();
        };
        playDealer();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState.phase]);

  // 6. Resolution Logic
  useEffect(() => {
    if (gameState.phase === 'resolving') {
        const dealerScore = calculateScore(gameState.dealerHand);
        const dealerBust = dealerScore > 21;
        const dealerBJ = isBlackjack(gameState.dealerHand);

        const newPlayers = gameState.players.map(p => {
            const pScore = calculateScore(p.hand);
            const pBust = pScore > 21;
            const pBJ = p.status === 'blackjack'; 

            let result: Player['result'] = 'lose';
            let winnings = 0;

            if (pBust) {
                result = 'lose';
            } else if (pBJ) {
                if (dealerBJ) {
                    result = 'push';
                    winnings = p.currentBet;
                } else {
                    result = 'blackjack';
                    winnings = p.currentBet + Math.ceil(p.currentBet * 1.5);
                }
            } else if (dealerBJ) {
                result = 'lose';
            } else if (dealerBust) {
                result = 'win';
                winnings = p.currentBet * 2;
            } else {
                if (pScore > dealerScore) {
                    result = 'win';
                    winnings = p.currentBet * 2;
                } else if (pScore === dealerScore) {
                    result = 'push';
                    winnings = p.currentBet;
                } else {
                    result = 'lose';
                }
            }

            return { ...p, chips: p.chips + winnings, result, currentBet: 0 }; 
        });
        
        const finalState = { ...gameState, players: newPlayers, phase: 'gameOver' as GamePhase };
        setGameState(finalState);
        updateDealerMessage(finalState, 'endRound');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState.phase]);

  // 7. Restart
  const handleNextRound = () => {
      const solventPlayers = gameState.players.map(p => {
          if (p.chips < 10) return p; 
          return p;
      });

      const allBroke = solventPlayers.every(p => p.chips < 10);
      let playersToUse = solventPlayers;
      let msg = "Next round! Place your bets.";
      
      if (allBroke) {
          msg = "You all went broke! I've reset your chips out of pity.";
          playersToUse = playersToUse.map(p => ({ ...p, chips: 50 }));
      }

      setGameState({
          deck: [],
          dealerHand: [],
          players: playersToUse.map(p => ({ ...p, hand: [], currentBet: 0, status: 'active', result: undefined })),
          activePlayerIndex: 0,
          phase: 'betting',
          dealerMessage: msg,
          isThinking: false
      });
  };

  const handleReset = () => {
      setGameState({
        deck: [],
        dealerHand: [],
        players: [],
        activePlayerIndex: 0,
        phase: 'setup',
        dealerMessage: 'Back to the start. Who dares challenge me now?',
        isThinking: false
      });
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-start p-4 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black">
      
      {/* Header */}
      <header className="w-full max-w-5xl flex justify-between items-center mb-4 border-b border-slate-700 pb-4">
        <h1 className="text-2xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600 tracking-tighter">
          ROBO-DEALER <span className="text-white font-light">BLACKJACK</span>
        </h1>
        <div className="text-xs text-slate-500 font-mono text-right hidden md:block">
           v1.1 // POWERED BY GEMINI
        </div>
      </header>

      {/* Main Table Area */}
      <main className="flex-1 w-full max-w-7xl flex flex-col items-center justify-around relative">
        
        {/* Dealer Section */}
        <div className="w-full mb-8">
           <Dealer 
             hand={gameState.dealerHand} 
             message={gameState.dealerMessage} 
             isThinking={gameState.isThinking}
           />
        </div>

        {/* SETUP SCREEN */}
        {gameState.phase === 'setup' && (
           <div className="w-full max-w-2xl bg-slate-800/90 backdrop-blur border border-slate-700 p-8 rounded-2xl shadow-2xl text-center">
              <h2 className="text-2xl font-bold text-white mb-6">SELECT NUMBER OF PLAYERS</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                 {[1, 2, 3, 4].map(num => (
                    <button
                      key={num}
                      onClick={() => startGame(num)}
                      className="group relative flex flex-col items-center justify-center p-6 bg-slate-700 hover:bg-cyan-600 rounded-xl transition-all duration-300 border border-slate-600 hover:border-cyan-400"
                    >
                       <Users className="mb-2 text-cyan-400 group-hover:text-white" size={32} />
                       <span className="text-xl font-bold text-white">{num} {num === 1 ? 'Player' : 'Players'}</span>
                    </button>
                 ))}
              </div>
           </div>
        )}

        {/* Players Section - Using flex wrap for dynamic grid */}
        {gameState.phase !== 'setup' && (
            <div className="w-full flex flex-wrap justify-center gap-6 px-2">
                {gameState.players.map((player, idx) => (
                    <div key={player.id} className="flex-1 min-w-[300px] max-w-[400px]">
                        <PlayerArea
                            player={player}
                            isActive={gameState.activePlayerIndex === idx}
                            gamePhase={gameState.phase}
                            onHit={handleHit}
                            onStand={handleStand}
                            onBet={(amt) => handleBet(idx, amt)}
                        />
                    </div>
                ))}
            </div>
        )}

        {/* Game Over / Next Round Controls */}
        {gameState.phase === 'gameOver' && (
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 flex flex-col gap-4">
                <button 
                    onClick={handleNextRound}
                    className="flex items-center space-x-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold py-4 px-8 rounded-full shadow-[0_0_25px_rgba(6,182,212,0.6)] transform hover:scale-105 transition-all text-xl"
                >
                    <RefreshCw size={24} />
                    <span>PLAY NEXT ROUND</span>
                </button>
                <button 
                    onClick={handleReset}
                    className="flex items-center justify-center space-x-2 bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold py-2 px-6 rounded-full shadow-lg transition-colors"
                >
                    <Home size={18} />
                    <span>MENU</span>
                </button>
            </div>
        )}

      </main>

      {/* Footer */}
      <footer className="w-full text-center text-slate-600 text-sm mt-8 py-4">
        {gameState.phase === 'setup' ? 'Choose player count to begin.' : 'Multiplayer Mode: Pass the device or play side-by-side.'}
      </footer>

    </div>
  );
};

export default App;