import { GoogleGenAI } from "@google/genai";
import { GameState, Player, Card } from '../types';
import { calculateScore } from '../utils/gameLogic';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

const formatCards = (hand: Card[]) => hand.map(c => `${c.rank}${c.suit}`).join(' ');

export const getDealerCommentary = async (state: GameState, eventType: 'welcome' | 'playerBust' | 'dealerTurn' | 'endRound'): Promise<string> => {
  if (!process.env.API_KEY) {
    return "Beep boop. I am running without an API key, so my wit is limited.";
  }

  const dealerScore = calculateScore(state.dealerHand);
  
  const playerStatus = state.players.map(p => 
    `${p.name}: ${formatCards(p.hand)} (Score: ${calculateScore(p.hand)}) - Result: ${p.result || 'Playing'}`
  ).join('\n');

  const dealerStatus = `Dealer (Me): ${formatCards(state.dealerHand)} (Score: ${dealerScore})`;

  const prompt = `
    You are a witty, slightly sarcastic, and competitive Robot Blackjack Dealer. 
    You are playing against two humans.
    
    Current Game State:
    ${playerStatus}
    ${dealerStatus}

    Event: ${eventType}

    Task: Give a short, punchy 1-2 sentence reaction to the current situation. 
    If a player lost, mock them gently. If they won, be begrudgingly impressed. 
    If it's the start, welcome them to the "Cyber Casino".
    Keep it under 30 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "...";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error calculating witty response... *bzzt*";
  }
};