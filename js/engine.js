// Thin UCI wrapper around Stockfish running in a Web Worker. One search runs at a time.
const MATE = 100000;

export class Engine {
  constructor() {
    const dir = new URL("../vendor/stockfish/", import.meta.url).href;
    const wasm = encodeURIComponent(dir + "stockfish-19-lite-single.wasm");
    this.worker = new Worker(`${dir}stockfish-19-lite-single.js#${wasm}`);
    this.onLine = () => {};
    this.job = 0;
    this.queue = Promise.resolve();
    this.ready = new Promise((ok, no) => {
      const timer = setTimeout(() => no(new Error("The engine took too long to start.")), 45000);
      this.worker.onerror = e => no(new Error(e.message || "The engine could not load."));
      this.worker.onmessage = ({ data }) => {
        if (typeof data !== "string") return;
        if (data === "uciok") { clearTimeout(timer); ok(); }
        this.onLine(data);
      };
      this.send("uci");
    });
  }
  send(s) { this.worker.postMessage(s); }

  // Cancels whatever is running, then runs `cmds`. Resolves with the "bestmove" line, or null if superseded.
  run(cmds, onLine = () => {}) {
    const id = ++this.job;
    if (this.busy) this.send("stop");
    return this.queue = this.queue.then(async () => {
      await this.ready;
      if (id !== this.job) return null;
      this.busy = true;
      const best = await new Promise(done => {
        this.onLine = s => s.startsWith("bestmove") ? done(s) : onLine(s);
        cmds.forEach(c => this.send(c));
      });
      this.busy = false;
      return id === this.job ? best : null;
    });
  }

  // Scores every legal move. Returns { depth, moves: [{ uci, value, mate }] } best first,
  // from the side to move, using only a depth at which every move was searched.
  async analyse(fen, count, depth, onDepth = () => {}) {
    let rows = [], at = 0, result = null;
    const best = await this.run([
      "setoption name UCI_LimitStrength value false",
      `setoption name MultiPV value ${count}`,
      `position fen ${fen}`,
      `go depth ${depth} movetime 15000`,
    ], s => {
      const m = s.match(/^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+)(.*?) pv (\S+)/);
      if (!m || m[5].includes("bound")) return;
      if (+m[1] !== at) { at = +m[1]; rows = []; }
      const v = +m[4], mate = m[3] === "mate";
      rows[m[2] - 1] = { uci: m[6], mate: mate ? v : null, value: mate ? (v > 0 ? MATE - v : -MATE - v) : v };
      if (+m[2] === count && rows.filter(Boolean).length === count) onDepth((result = { depth: at, moves: rows.slice() }).depth);
    });
    return best && result;
  }

  // Picks a move for White. elo = 0 means full strength.
  async play(fen, elo) {
    const best = await this.run([
      `setoption name UCI_LimitStrength value ${elo > 0}`,
      ...(elo ? [`setoption name UCI_Elo value ${elo}`] : []),
      "setoption name MultiPV value 1",
      `position fen ${fen}`,
      "go movetime 500",
    ]);
    return best && best.split(" ")[1];
  }
}

// Chance of winning (0-100) for a centipawn score, using Lichess's published curve.
const winChance = v => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, v)))) - 1);

export function judge(analysis, uci) {
  const i = analysis.moves.findIndex(m => m.uci === uci);
  const best = analysis.moves[0], mine = analysis.moves[i];
  const drop = winChance(best.value) - winChance(mine.value);
  const grade = i === 0 ? "Best move" : drop < 2 ? "Excellent" : drop < 5 ? "Good" : drop < 10 ? "Inaccuracy" : drop < 20 ? "Mistake" : "Blunder";
  return { rank: i + 1, of: analysis.moves.length, depth: analysis.depth, grade, value: mine.value, mate: mine.mate,
    loss: best.mate === null && mine.mate === null ? best.value - mine.value : null };
}

export const formatScore = ({ value, mate }) =>
  mate !== null && mate !== undefined ? (mate > 0 ? `Mate in ${mate}` : `Mated in ${-mate}`) : (value >= 0 ? "+" : "−") + (Math.abs(value) / 100).toFixed(2);
