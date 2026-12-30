// Turns Stockfish's scores into a rank plus a chess.com-style rating.
import { Chess } from "../vendor/chess.js";

const svg = d => `<svg viewBox="0 0 20 20">${d}</svg>`;
const STAR = svg('<path fill="currentColor" d="M10 .8l2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L10 15.300l-5.700 3.100 1.200-6.400L.8 7.500l6.400-.8z"/>');
const THUMB = svg('<path fill="currentColor" d="M1.500 8.500h3.700V18H1.500zM6.700 8.700L10 1.300c1.900 0 2.900 1.400 2.500 3.300L11.900 7.300h4.900c1.300 0 2.100 1.100 1.800 2.400l-1.500 6.500c-.3 1.100-1.200 1.800-2.300 1.800H6.700z"/>');
const ARROW = svg('<path fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round" d="M2.500 10h14M11 4l6 6-6 6"/>');
const CHECK = svg('<path fill="none" stroke="currentColor" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round" d="M3 10.800l4.600 4.700L17 5"/>');

export const RATINGS = {
  Brilliant: { icon: "!!", about: "the best move on the board, and it gives up material" },
  Great: { icon: "!", about: "the only move that keeps your position this good" },
  Best: { icon: STAR, about: "the engine's top choice" },
  Excellent: { icon: THUMB, about: "almost as good as the top choice" },
  Good: { icon: CHECK, about: "solid, with something slightly better available" },
  Tricky: { icon: "!?", about: "not the engine's favorite, but it puts your opponent in a hard spot" },
  Forced: { icon: ARROW, about: "the only legal move" },
  Inaccuracy: { icon: "?!", about: "a small slip" },
  Miss: { icon: "×", about: "a missed chance to get a winning position" },
  Mistake: { icon: "?", about: "a real error that gives away a lot" },
  Blunder: { icon: "??", about: "a move that badly damages your position" },
};

const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

// Chance of winning (0-100) for a centipawn score, using Lichess's published curve.
export const winChance = v => 100 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, v))));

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

// Is there a capture that looks like free material but loses?
// `before` and `after` are FENs around the move; `replies` is the engine's analysis of `after`.
export const canBeTricky = grade => ["Good", "Inaccuracy"].includes(grade);   // as chess.com defines it
// A hard spot is a trap, or having just one good reply that isn't an obvious one. It is meant to be rare, so it doesn't
// count when you are clearly losing anyway.
export const isHardSpot = (before, after, replies, movedTo) =>
  replies.moves[0].value <= 200 && (setsTrap(before, after, replies, movedTo) || oneGoodReply(after, replies, movedTo));
export function oneGoodReply(after, { moves }, movedTo) {
  if (moves.length < 4 || winChance(moves[0].value) - winChance(moves[1].value) < 15) return false;
  const chess = new Chess(after), m = chess.moves({ verbose: true }).find(m => m.lan === moves[0].uci);
  return !(m.captured && (m.to === movedTo || exchange(chess, m.to) >= 1));   // recaptures and free material are easy to find
}
// Captures on `movedTo` count only if you moved there without capturing: picking the wrong way to retake is no trap.
export function setsTrap(before, after, replies, movedTo) {
  const chess = new Chess(after), best = winChance(replies.moves[0].value);
  const bait = (c, m) => m && m.captured && exchange(c, m.to) >= 1;
  let old = null;   // the same position with the opponent to move before your move, to skip bait that was already there
  try { old = new Chess(before.replace(/ [wb] /, s => s === " b " ? " w " : " b ").replace(/ \S+ (\d+ \d+)$/, " - $1")); } catch { /* no such position */ }
  const start = new Chess(before), traded = !!movedTo && !!start.get(movedTo);
  const legal = new Map(chess.moves({ verbose: true }).map(m => [m.lan, m]));
  return replies.moves.some(r => {
    const m = legal.get(r.uci);
    return best - winChance(r.value) >= 20 && bait(chess, m) && !(traded && m.to === movedTo) && !(old && bait(old, old.moves({ verbose: true }).find(o => o.lan === m.lan)));
  });
}

// Retaking, or a capture that simply wins material, is easy to find. An even trade or a sacrifice isn't.
function isObviousCapture(fen, mv, lastTo) {
  if (!mv.captured) return false;
  return mv.to === lastTo || WORTH[mv.captured] - exchange(new Chess(mv.after), mv.to) >= 2;
}

// lastTo: square of the opponent's previous move, used to spot routine recaptures.
// after: the move's score from a search of the position it leads to, if there was one. That looks a move further.
export function judge(analysis, uci, fen, lastTo, after = -Infinity) {
  const { moves, depth } = analysis, i = moves.findIndex(m => m.uci === uci), best = moves[0], mine = moves[i];
  const drop = winChance(best.value) - winChance(mine.value);
  let grade = i === 0 ? "Best" : drop < 2 ? "Excellent" : drop < 5 ? "Good" : drop < 10 ? "Inaccuracy" : drop < 20 ? "Mistake" : "Blunder";
  if (moves.length === 1) grade = "Forced";
  else if (drop >= 10 && best.value >= 200 && Math.abs(mine.value) < 100) grade = "Miss";
  if (i === 0 && moves.length > 1) {
    const mv = new Chess(fen).move(uci);
    const alreadyWon = moves[1].value > 700;
    if (!alreadyWon && Math.max(mine.value, after) > -100 && isSacrifice(fen, uci)) grade = "Brilliant";
    else if (!alreadyWon && winChance(best.value) - winChance(moves[1].value) >= 10
      && !isObviousCapture(fen, mv, lastTo)) grade = "Great";
  }
  return { rank: i + 1, of: moves.length, depth, grade, value: mine.value, mate: mine.mate,
    loss: best.mate === null && mine.mate === null ? best.value - mine.value : null };
}
