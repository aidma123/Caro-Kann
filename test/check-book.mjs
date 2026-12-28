// Checks every book line is legal, ends on Black's move, and has a note for every Black move.
// With --engine, also reports where Stockfish ranks each book move (slow).
import { Chess } from "../vendor/chess.js";
import { LINES, SOURCES, buildBook, positionKey } from "../js/book.js";
import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";
let bad = 0; const fail = m => { bad++; console.error("FAIL", m); };
const book = buildBook(Chess), todo = new Map();
for (const l of LINES) {
  const g = new Chess();
  l.moves.forEach((m, i) => {
    const e = book.get(positionKey(g.fen()))[m.san];
    if (e.src && !SOURCES[e.src.split("@")[0]]) fail(`${l.id}: unknown source ${e.src}`);
    if (i % 2) { if (!e.note) fail(`${l.id}: no note for ${m.san}`); todo.set(positionKey(g.fen()) + m.san, { fen: g.fen(), san: m.san, id: l.id }); }
    if (g.move(m.san).san !== m.san) fail(`${l.id}: write ${m.san} in standard notation`);
  });
  if (l.moves.length % 2) fail(`${l.id}: must end on a Black move`);
}
if (new Set(LINES.map(l => l.id)).size !== LINES.length) fail("duplicate line id");
console.log(`${LINES.length} lines, ${todo.size} distinct Black decisions, ${bad} problems`);
if (process.argv.includes("--engine")) {
  // One engine per CPU, each taking the next position from a shared queue.
  const jobs = [...todo.values()], out = [];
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
      out.push({ loss: pv[0].v - pv[r].v, text: `${job.id.padEnd(14)} ${job.san.padEnd(6)} #${r + 1}/${n}  costs ${pv[0].v - pv[r].v}cp  eval ${pv[r].v}` });
    }
    sf.kill();
  };
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), 8) }, worker));
  out.sort((a, b) => b.loss - a.loss);
  console.log(`Largest gaps to the engine's best move:\n${out.filter(o => o.loss >= 30).map(o => o.text).join("\n")}\n(${out.length} checked)`);
}
process.exitCode = bad ? 1 : 0;
