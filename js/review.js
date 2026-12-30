// Game review: reading PGNs, rating both sides' moves, accuracy.
import { judge, winChance } from "./rating.js";

export const SLIPS = ["Inaccuracy", "Miss", "Mistake", "Blunder"];

// Reads the first game of a PGN, or a bare list of moves. Throws an Error with a message for the user.
export function readPgn(Chess, text) {
  text = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n").trim();
  if (!text) throw new Error("Paste a PGN first.");
  const starts = [...text.matchAll(/^\[Event\s/gm)].map(m => m.index);
  if (starts.length > 1) text = text.slice(starts[0], starts[1]).trim();
  if (/^\[(FEN|SetUp)\s+"(?!0")/m.test(text)) throw new Error("This game starts from a custom position. Only games from the normal starting position can be reviewed.");
  const c = new Chess();
  try { c.loadPgn(text); } catch { throw new Error("That doesn't look like a PGN. Copy the whole thing, from the first bracket or from move 1, and try again."); }
  const moves = c.history({ verbose: true }).map(m => ({ san: m.san, from: m.from, to: m.to })), h = c.getHeaders(), tag = k => h[k] && !/^\?+$/.test(h[k]) ? h[k] : "";
  if (!moves.length) throw new Error("There are no moves in that PGN.");
  return { moves, white: tag("White") || "White", black: tag("Black") || "Black", result: tag("Result").replace("*", ""), elo: { w: +tag("WhiteElo") || null, b: +tag("BlackElo") || null }, more: starts.length - 1 };
}

const cap = v => Math.max(-1000, Math.min(1000, v));

// Rates a move from the engine's top lines before it and the score after it (`next`, for the side then to move).
export function rateFromScores(lines, uci, next, fen, lastTo) {
  const moves = lines.moves.slice(0, 2), best = moves[0];
  if (!moves.some(m => m.uci === uci)) moves.push({ uci, value: Math.min(best.value, -next.value), mate: next.mate === null ? null : -next.mate });
  const v = judge({ depth: lines.depth, moves }, uci, fen, lastTo);
  return { grade: v.grade, value: v.value, loss: v.loss, cp: Math.max(0, cap(best.value) - cap(v.value)), drop: Math.max(0, winChance(best.value) - winChance(v.value)) };
}

// 0-100 from how much winning chance each move gave up, using Lichess's published curve.
// The harmonic mean pulls the score down when a few moves were very bad.
const one = drop => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669));
export function accuracy(drops) {
  if (!drops.length) return null;
  const a = drops.map(one), mean = a.reduce((x, y) => x + y) / a.length, harmonic = a.length / a.reduce((t, x) => t + 1 / Math.max(x, 1), 0);
  return Math.round((mean + harmonic) * 5) / 10;
}

// A rough playing-strength guess from the average centipawns lost per move, out of book. `rated` is the player's real
// rating when the PGN has one: a single game says little by itself, so the guess is then pulled halfway to it.
export function eloEstimate(losses, rated) {
  if (losses.length < 10) return null;
  const raw = 3100 * Math.exp(-0.01 * losses.reduce((a, b) => a + b, 0) / losses.length);
  return Math.round(Math.max(100, rated ? (raw + rated) / 2 : raw) / 50) * 50;
}
