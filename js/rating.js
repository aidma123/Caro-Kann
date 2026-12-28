// Turns Stockfish's scores into a rank plus a chess.com-style rating.
import { Chess } from "../vendor/chess.js";

export const RATINGS = {
  Brilliant: { icon: "!!", about: "a sound sacrifice, and one of the best moves" },
  Great: { icon: "!", about: "the only move that keeps your position this good" },
  Best: { icon: "★", about: "the engine's top choice" },
  Excellent: { icon: "✓", about: "almost as good as the top choice" },
  Good: { icon: "●", about: "solid, with something slightly better available" },
  Inaccuracy: { icon: "?!", about: "a small slip" },
  Mistake: { icon: "?", about: "a real error that gives away a lot" },
  Blunder: { icon: "??", about: "a move that badly damages your position" },
};

const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

// Chance of winning (0-100) for a centipawn score, using Lichess's published curve.
const winChance = v => 100 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, v))));

// Most material the side to move can win by starting captures on one square.
function exchange(chess, square) {
  const m = chess.moves({ verbose: true }).filter(m => m.to === square && m.captured).sort((a, b) => WORTH[a.piece] - WORTH[b.piece])[0];
  if (!m) return 0;
  chess.move(m);
  const net = WORTH[m.captured] - exchange(chess, square);
  chess.undo();
  return Math.max(0, net);
}

// Does this move leave at least two points of material for the taking, after counting what it captured?
function isSacrifice(fen, uci) {
  const chess = new Chess(fen), mv = chess.move(uci);
  const squares = new Set(chess.moves({ verbose: true }).filter(m => m.captured && m.captured !== "p").map(m => m.to));
  const offered = Math.max(0, ...[...squares].map(s => exchange(chess, s)));
  return offered - (mv.captured ? WORTH[mv.captured] : 0) >= 2;
}

// lastTo: square of the opponent's previous move, used to spot routine recaptures.
export function judge(analysis, uci, fen, lastTo) {
  const { moves, depth } = analysis, i = moves.findIndex(m => m.uci === uci), best = moves[0], mine = moves[i];
  const drop = winChance(best.value) - winChance(mine.value);
  let grade = i === 0 ? "Best" : drop < 2 ? "Excellent" : drop < 5 ? "Good" : drop < 10 ? "Inaccuracy" : drop < 20 ? "Mistake" : "Blunder";
  if (drop < 2 && moves.length > 1) {
    const mv = new Chess(fen).move(uci);
    const alreadyWon = moves[1].value > 700;
    if (!alreadyWon && mine.value > -50 && isSacrifice(fen, uci)) grade = "Brilliant";
    else if (i === 0 && !alreadyWon && winChance(best.value) - winChance(moves[1].value) >= 10
      && !(mv.captured && (mv.to === lastTo || WORTH[mv.captured] >= 3))) grade = "Great";
  }
  return { rank: i + 1, of: moves.length, depth, grade, value: mine.value, mate: mine.mate,
    loss: best.mate === null && mine.mate === null ? best.value - mine.value : null };
}
