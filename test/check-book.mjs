// Checks every book line is legal, ends on a move by the side you play, and has a note for each of your moves.
// With --engine (plus opening names to limit it, such as "london kid"), also reports where Stockfish ranks each book move (slow).
import { Chess } from "../vendor/chess.js";
import { LINES, OPENINGS, SOURCES, buildBook, positionKey } from "../js/book.js";
import { canBeTricky, isHardSpot, judge, oneGoodReply, setsTrap } from "../js/rating.js";
import { lookup } from "../js/openings.js";
import { accuracy, eloEstimate, isOpen, rateFromScores, readPgn } from "../js/review.js";
import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";
let bad = 0; const fail = m => { bad++; console.error("FAIL", m); };
const todo = new Map(), only = Object.keys(OPENINGS).filter(o => process.argv.includes(o));
for (const l of LINES) {
  const mine = OPENINGS[l.opening].side === "w" ? 0 : 1, book = buildBook(Chess, LINES.filter(x => x.opening === l.opening));
  const g = new Chess();
  l.moves.forEach((m, i) => {
    const e = book.get(positionKey(g.fen()))[m.san];
    if (e.src && !SOURCES[e.src.split("@")[0]]) fail(`${l.id}: unknown source ${e.src}`);
    if (i % 2 === mine) { if (!e.note) fail(`${l.id}: no note for ${m.san}`); if (!only.length || only.includes(l.opening)) todo.set(positionKey(g.fen()) + m.san, { fen: g.fen(), san: m.san, id: l.id, lastTo: g.history({ verbose: true }).at(-1)?.to }); }
    if (g.move(m.san).san !== m.san) fail(`${l.id}: write ${m.san} in standard notation`);
  });
  if ((l.moves.length - 1) % 2 !== mine) fail(`${l.id}: must end on your move`);
}
if (new Set(LINES.map(l => l.id)).size !== LINES.length) fail("duplicate line id");
console.log(`${LINES.length} lines, ${todo.size} distinct decisions, ${bad} problems`);
// The named-openings book.
const after = (...moves) => { const g = new Chess(); moves.forEach(m => g.move(m)); return lookup(positionKey(g.fen()))?.name; };
for (const [moves, want] of [["e4 c6", "Caro-Kann Defense"], ["d4 d5 Bf4", "Queen's Pawn Game: Accelerated London System"], ["d4 Nf6 c4 g6 Nc3 Bg7 e4", "King's Indian Defense: Normal Variation"], ["f3 e5 g4", undefined], ["e4 e5 Ke2 Ke7 Ke3", undefined]])
  if (after(...moves.split(" ")) !== want) fail(`opening after ${moves}: got ${after(...moves.split(" "))}, wanted ${want}`);
// Reading PGNs, and accuracy.
const pgn = readPgn(Chess, `[Event "Live Chess"]\n[White "a<b"]\n[Black "?"]\n[Result "1-0"]\n\n1. e4 {[%clk 0:09:58]} 1... c6 $1 (1... e5 2. Nf3) 2. d4 d5 1-0\n\n[Event "Second"]\n\n1. c4 *`);
if (pgn.moves.map(m => m.san).join(" ") !== "e4 c6 d4 d5" || pgn.white !== "a<b" || pgn.black !== "Black" || pgn.result !== "1-0" || pgn.more !== 1) fail(`PGN read as ${JSON.stringify(pgn)}`);
if (readPgn(Chess, "1. e4 e5 2. Nf3").moves.length !== 3) fail("bare moves");
const messy = readPgn(Chess, `[Event "Rated Rapid game"]\n[Site ""]\n[White "A (x) {y}"]\n[WhiteElo "1428"]\n1. e4! { [%clk 0:10:00] } { [%eval 0.2] } e5 $6 { Inaccuracy. } { x } ( 1... c5 { a } { b } ( 1... e6 ) 2. Nf3 ) 2. Nf3?! Nc6 ; to the end\n3. Bc4 Bc5 4. 0-0 Nf6 { a\nb } 1-0`);
if (messy.moves.map(m => m.san).join(" ") !== "e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6" || messy.white !== "A (x) {y}" || messy.elo.w !== 1428) fail(`messy PGN read as ${JSON.stringify(messy)}`);
for (const x of ["", "hello", "1. e4 e4", '[FEN "8/8/8/4k3/8/4K3/4P3/8 w - - 0 1"]\n\n1. Kd3 *']) { try { readPgn(Chess, x); fail(`accepted bad PGN: ${x}`); } catch (e) { if (!/PGN|custom/.test(e.message)) fail(e.message); } }
const even = accuracy([15, 15, 15, 15]), slip = accuracy([15, 15, -100, -100]), blunder = accuracy([15, 15, -600, -600]);
if (even.w !== 100 || even.b !== 100 || slip.b !== 100 || !(blunder.w < slip.w && slip.w < 100) || accuracy([15]).b !== null || accuracy([15, 15, -600, -600], [0, 0, 1, 0]).w !== 100) fail("accuracy");
const cps = (n, len = 12) => Array(len).fill(n), est = eloEstimate(cps(20), 1200);
if (!(eloEstimate(cps(20)) > eloEstimate(cps(90))) || eloEstimate([1, 2]) !== null || !(est > 1200 && est < 1700 && eloEstimate(cps(20, 40), 1200) > est)) fail("elo estimate");
if (!isOpen(0, 50) || !isOpen(900, 100) || isOpen(700, 800) || isOpen(-700, -1e5)) fail("open game");
// Famous moves the review once missed, with the scores a quick search gave them.
const reached = moves => { const c = new Chess(); c.loadPgn(moves); return c.history({ verbose: true }).at(-1); };
const famous = (moves, top, after) => { const m = reached(moves); return rateFromScores({ depth: 13, moves: top.map(([uci, value]) => ({ uci, value, mate: null })) }, m.lan, { value: -after, mate: null }, m.before).grade; };
const MARSHALL = "1. d4 e6 2. e4 d5 3. Nc3 c5 4. Nf3 Nc6 5. exd5 exd5 6. Be2 Nf6 7. O-O Be7 8. Bg5 O-O 9. dxc5 Be6 10. Nd4 Bxc5 11. Nxe6 fxe6 12. Bg4 Qd6 13. Bh3 Rae8 14. Qd2 Bb4 15. Bxf6 Rxf6 16. Rad1 Qc5 17. Qe2 Bxc3 18. bxc3 Qxc3 19. Rxd5 Nd4 20. Qh5 Ref8 21. Re5 Rh6 22. Qg5 Rxh3 23. Rc5 Qg3";
const EVERGREEN = "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O d3 8. Qb3 Qf6 9. e5 Qg6 10. Re1 Nge7 11. Ba3 b5 12. Qxb5 Rb8 13. Qa4 Bb6 14. Nbd2 Bb7 15. Ne4 Qf5 16. Bxd3 Qh5 17. Nf6+ gxf6 18. exf6 Rg8 19. Rad1 Qxf3 20. Rxe7+";
for (const [name, got, want] of [["Marshall's Qg3", famous(MARSHALL, [["c3b4", 540], ["c3g3", 531]], 575), "Brilliant"], ["Evergreen Rxe7+", famous(EVERGREEN, [["e1e7", -70], ["d3e4", -441]], 469), "Great"]]) if (got !== want) fail(`${name}: ${got}`);
// How chess.com rated four moves of a real game, with the scores our engine gives: the brilliant sacrifice that isn't
// quite the top move, the only good reply to a mistake, a Miss for not punishing one, and walking into mate.
const slip2 = (moves, top, after, earlier, theirs) => { const c = new Chess(); c.loadPgn(moves); const m = c.history({ verbose: true }).at(-1);
  return rateFromScores({ depth: 13, moves: top.map(([uci, value]) => ({ uci, value, mate: null })) }, m.lan, { value: -after, mate: null }, m.before, undefined, earlier, theirs).grade; };
const REAL = "1. d4 d5 2. Nc3 Nf6 3. Nf3 Nc6 4. Bf4 e6 5. e3 Bb4 6. Bb5 Bd7 7. Ng5 O-O 8. Bd3 e5 9. Bxh7+ Nxh7 10. dxe5 Nxg5 11. Bxg5 Nxe5 12. Qd2 Nc4 13. Qxd5 c6 14. Qxc4 Qxg5 15. Qxb4 Rfe8 16. O-O b5 17. Rad1 c5 18. Qb3 c4 19. Qa3 a5 20. Rxd7 b4 21. Qxb4 axb4 22. Ne4 Qf5 23. Nd6 Qxd7 24. Nxc4 Red8 25. Ne5 Qd1 26. Rxd1";
const upTo = san => REAL.slice(0, REAL.indexOf(san) + san.length);
for (const [san, want, ...rest] of [["Qd1", "Brilliant", [["d7b7", 755], ["d7a4", 713]], 627, -572, "Good"], ["Nxh7", "Great", [["f6h7", 440], ["g8h8", 42]], 395, 206, "Miss"],
  ["Bxh7+", "Miss", [["d4e5", 206], ["f4e5", 63]], -440, 29, "Blunder"], ["Qb3", "Blunder", [["b4f4", 298], ["c3e4", 183]], -19, 160, "Miss"], ["26. Rxd1", "Mistake", [["e5c6", -627], ["h2h3", -659]], -99999, 755, "Brilliant"]]) {
  const got = slip2(upTo(san), ...rest); if (got !== want) fail(`${san}: ${got}, chess.com says ${want}`);
}
if (eloEstimate(Array(21).fill(205), 291) !== 100) fail("rough game rating");
// Rating rules, on hand-made scores.
const rate = (fen, scores, uci, lastTo) => judge({ depth: 1, moves: scores.map(([uci, value]) => ({ uci, value, mate: null })) }, uci, fen, lastTo).grade;
const expect = (what, got, want) => got === want || fail(`${what}: got ${got}, wanted ${want}`);
const FISCHER = "r3r1k1/pp3pbp/1qp3p1/2B5/2BP2b1/Q1n2N2/P4PPP/3R1K1R b - - 5 17", OPEN = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
expect("queen sacrifice", rate(FISCHER, [["g4e6", 150], ["c3b5", -100]], "g4e6"), "Brilliant");
expect("losing sacrifice", rate(FISCHER, [["g4e6", -300], ["c3b5", -310]], "g4e6"), "Best");
expect("second-best sacrifice", rate(FISCHER, [["c3b5", 155], ["g4e6", 150]], "g4e6"), "Brilliant");
expect("only good move", rate(OPEN, [["e7e5", 0], ["c7c6", -200]], "e7e5"), "Great");
[[0, "Best"], [-10, "Excellent"], [-40, "Good"], [-80, "Inaccuracy"], [-160, "Mistake"], [-400, "Blunder"]].forEach(([v, want]) =>
  expect(`score ${v}`, rate(OPEN, v ? [["e7e5", 0], ["d7d5", 0], ["c7c6", v]] : [["c7c6", 0], ["e7e5", 0]], "c7c6"), want));

expect("missed win", rate(OPEN, [["e7e5", 500], ["c7c6", 0]], "c7c6"), "Miss");
expect("forced", rate("7k/8/8/8/8/8/6q1/7K b - - 0 1", [["g2g1", 0]], "g2g1"), "Forced");
const SHILLING = ["r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3", "r1bqkbnr/pppp1ppp/8/4p3/2BnP3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4"];
const reply = (uci, value) => ({ uci, value, mate: null });
expect("trap", setsTrap(...SHILLING, { moves: [reply("f3d4", 100), reply("f3e5", -150)] }), true);
expect("excellent is never tricky", canBeTricky("Excellent"), false);
const hard = (best, rest, to) => oneGoodReply(SHILLING[1], { moves: [reply(best, 50), ...["a2a3", "h2h3", "b2b3"].map(u => reply(u, rest))] }, to);
expect("one quiet good reply", hard("c2c3", -200, "d4"), true);
expect("several good replies", hard("c2c3", 20, "d4"), false);
expect("obvious recapture", hard("f3d4", -200, "d4"), false);
expect("hard spot while losing", isHardSpot(...SHILLING, { moves: [reply("f3d4", 400), reply("f3e5", -150)] }, "d4"), false);
expect("no trap", setsTrap(...SHILLING, { moves: [reply("f3d4", 100), reply("f3e5", 90)] }), false);

if (process.argv.includes("--engine")) {
  // One engine per CPU, each taking the next position from a shared queue.
  const jobs = [{ fen: FISCHER, san: "Be6", id: "fischer-1956" }, ...todo.values()], out = [];
  const worker = async () => {
    const sf = spawn(process.execPath, [new URL("../vendor/stockfish/stockfish-19-lite-single.js", import.meta.url).pathname]);
    let buf = "", on = () => {};
    sf.stdout.on("data", d => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { on(buf.slice(0, i).trim()); buf = buf.slice(i + 1); } });
    for (let job; (job = jobs.shift());) {
      const g = new Chess(job.fen), n = g.moves().length, pv = [];
      const done = new Promise((ok, no) => {
        sf.once("exit", () => no(new Error("engine exited")));
        on = s => {
          const m = s.match(/ multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/);
          if (m) pv[m[1] - 1] = { v: m[2] === "cp" ? +m[3] : m[3] > 0 ? 9999 : -9999, u: m[4] };
          if (s.startsWith("bestmove")) { sf.removeAllListeners("exit"); ok(); }
        };
      });
      for (const c of ["ucinewgame", `setoption name MultiPV value ${n}`, `position fen ${job.fen}`, "go depth 13"]) sf.stdin.write(c + "\n");
      await done;
      const mv = g.move(job.san), r = pv.findIndex(p => p.u === mv.lan);
      const { grade } = judge({ depth: 13, moves: pv.map(p => ({ uci: p.u, value: p.v, mate: null })) }, mv.lan, job.fen, job.lastTo);
      out.push({ grade, loss: pv[0].v - pv[r].v, text: `${job.id.padEnd(14)} ${job.san.padEnd(6)} #${r + 1}/${n}  costs ${pv[0].v - pv[r].v}cp  eval ${pv[r].v}  ${grade}` });
    }
    sf.kill();
  };
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), 8) }, worker));
  out.sort((a, b) => b.loss - a.loss);
  console.log(`Largest gaps to the engine's best move:\n${out.filter(o => o.loss >= 30).map(o => o.text).join("\n")}\n(${out.length} checked)`);
  console.log(`Brilliant and Great:\n${out.filter(o => /Brilliant|Great/.test(o.grade)).map(o => o.text).join("\n")}`);
}
process.exitCode = bad ? 1 : 0;
