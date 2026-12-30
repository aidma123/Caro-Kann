// Game review: reading PGNs, rating both sides' moves, accuracy.
import { judge, winChance } from "./rating.js";

export const SLIPS = ["Inaccuracy", "Miss", "Mistake", "Blunder"];

// Leaves only the tags and the moves played. chess.js rejects some things that real exports have, such as two comments
// in a row, and the review has no use for comments, side lines or marks.
function plainPgn(text) {
  const tags = [], rest = [];
  for (const line of text.split("\n")) (/^\s*\[\w+\s+".*"\]\s*$/.test(line) ? tags : rest).push(line.trim());
  let moves = rest.join("\n").replace(/\{[^}]*\}/g, " ").replace(/;.*$/gm, " ");
  for (let last; last !== moves;) { last = moves; moves = moves.replace(/\([^()]*\)/g, " "); }
  moves = moves.replace(/\$\d+/g, " ").replace(/[!?]+/g, " ").replace(/\b0-0-0\b/g, "O-O-O").replace(/\b0-0\b/g, "O-O").replace(/\s+/g, " ").trim();
  return `${tags.join("\n")}\n\n${moves}`;
}

// Reads the first game of a PGN, or a bare list of moves. Throws an Error with a message for the user.
export function readPgn(Chess, text) {
  text = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n").trim();
  if (!text) throw new Error("Paste a PGN first.");
  const starts = [...text.matchAll(/^\[Event\s/gm)].map(m => m.index);
  if (starts.length > 1) text = text.slice(starts[0], starts[1]).trim();
  if (/^\[(FEN|SetUp)\s+"(?!0")/m.test(text)) throw new Error("This game starts from a custom position. Only games from the normal starting position can be reviewed.");
  const c = new Chess();
  try { c.loadPgn(plainPgn(text)); } catch { throw new Error("That doesn't look like a PGN. Copy the whole thing, from the first bracket or from move 1, and try again."); }
  const moves = c.history({ verbose: true }).map(m => ({ san: m.san, from: m.from, to: m.to })), h = c.getHeaders(), tag = k => h[k] && !/^\?+$/.test(h[k]) ? h[k] : "";
  if (!moves.length) throw new Error("There are no moves in that PGN.");
  return { moves, white: tag("White") || "White", black: tag("Black") || "Black", result: tag("Result").replace("*", ""), elo: { w: +tag("WhiteElo") || null, b: +tag("BlackElo") || null }, more: starts.length - 1 };
}

const cap = v => Math.max(-1000, Math.min(1000, v));

// Rates a move from the engine's top lines before it and the score after it (`next`, for the side then to move).
// `earlier` is the engine's top score for the opponent before their last move, to tell whether that move was a mistake; `theirGrade` is its rating.
export function rateFromScores(lines, uci, next, fen, lastTo, earlier, theirGrade) {
  let moves = lines.moves.slice(0, 2);
  const best = moves[0], after = { uci, value: -next.value, mate: next.mate === null ? null : -next.mate };
  if (best.uci !== uci) {
    // The search after the move looks further, so a move that turns out better than the first pick becomes the best one.
    if (after.value > best.value) moves = [after, ...moves.filter(m => m.uci !== uci)];
    else if (!moves.some(m => m.uci === uci)) moves.push(after);
  }
  const v = judge({ depth: lines.depth, moves }, uci, fen, lastTo, { after: after.value,
    ...earlier !== undefined && { gift: winChance(best.value) - winChance(-earlier), wasWinning: earlier <= -150, theyMissed: theirGrade === "Miss" } });
  return { first: v.rank === 1, grade: v.grade, value: v.value, loss: v.loss, cp: Math.max(0, cap(best.value) - cap(v.value)) };
}

// Accuracy for both players, 0-100, the way Lichess works it out (lila's AccuracyPercent). `scores` is White's score in
// centipawns after every half-move. Each move is scored by the winning chance it gave up. The result is the average of a
// mean that counts tense stretches of the game more, and a harmonic mean, which very bad moves drag down.
const one = drop => drop <= 0 ? 100 : Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669 + 1));
// `wasBest[i]` marks the engine's own top choice, which costs nothing: a quick search can like a move, then misjudge it.
export function accuracy(scores, wasBest = []) {
  const win = [15, ...scores].map(winChance), size = Math.max(2, Math.min(8, Math.floor(scores.length / 10)));
  const tension = scores.map((_, i) => {
    const from = Math.max(0, i - size + 2), w = win.slice(from, from + size), mean = w.reduce((a, b) => a + b) / w.length;
    return Math.max(0.5, Math.min(12, Math.sqrt(w.reduce((t, x) => t + (x - mean) ** 2, 0) / w.length)));
  });
  const side = k => {
    let n = 0, sum = 0, weight = 0, inverse = 0;
    for (let i = k; i < scores.length; i += 2) {
      const a = wasBest[i] ? 100 : one((win[i] - win[i + 1]) * (k ? -1 : 1));
      n++; sum += a * tension[i]; weight += tension[i]; inverse += 1 / Math.max(1, a);
    }
    return n ? Math.round((sum / weight + n / inverse) * 5) / 10 : null;
  };
  return { w: side(0), b: side(1) };
}

// Was the game still open around this move? Not when one side had a 90% winning chance both before and after it.
export const isOpen = (before, after) => [before, after].some(v => Math.abs(winChance(v) - 50) < 40);

// A rough playing-strength guess from the average centipawns lost per move, over out-of-book moves while the game was
// open. It starts from the player's real rating (`rated`, else 1500). An accurate game can just be an easy one, so good
// play raises it slowly: half of the way after 40 moves. Bad play is clearer evidence, and pulls it down quickly.
export function eloEstimate(losses, rated) {
  const n = losses.length, start = rated || 1500;
  if (n < 5) return null;
  const played = 3500 * Math.exp(-0.01 * losses.reduce((a, b) => a + b, 0) / n) - 400;
  return Math.round(Math.max(100, start + (played - start) * n / (n + (played > start ? 40 : 5))) / 50) * 50;
}
