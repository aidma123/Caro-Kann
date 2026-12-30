// Thin UCI wrapper around Stockfish running in a Web Worker. One search runs at a time.
const MATE = 100000;
export const ELO = { min: 400, engineMin: 1320, engineMax: 3190 };
const gaussian = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

export class Engine {
  constructor() {
    this.job = 0;
    this.queue = Promise.resolve();
    this.start();
  }
  start() {
    this.worker?.terminate();
    this.onLine = () => {};
    // index.svg carries the engine inside itself; otherwise load it from vendor/.
    const file = ext => globalThis.EMBEDDED?.[ext] ?? new URL(`../vendor/stockfish/stockfish-19-lite-single.${ext}`, import.meta.url).href;
    this.worker = new Worker(`${file("js")}#${encodeURIComponent(file("wasm"))}`);
    return this.ready = new Promise((ok, no) => {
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
  stop() { this.send("stop"); this.stopping = true; this.quiet = 0; }
  // Forget earlier searches before the next one, so the same work gives the same scores.
  forget() { this.fresh = true; }
  // Someone is waiting: settle for the depth reached after this many more seconds.
  hurry(seconds) { this.left = seconds; }

  // Cancels whatever is running, then runs `cmds`. Resolves with the "bestmove" line, or null if superseded.
  run(cmds, onLine = () => {}) {
    const id = ++this.job;
    if (this.fresh) { this.fresh = false; cmds = ["ucinewgame", ...cmds]; }
    this.left = Infinity;
    if (this.busy) this.stop();
    return this.queue = this.queue.catch(() => {}).then(async () => {
      await this.ready;
      if (id !== this.job) return null;
      this.busy = true;
      let watch;
      const best = await new Promise((done, fail) => {
        const go = () => {
          this.quiet = 0; this.stopping = false;
          this.onLine = s => { this.quiet = 0; s.startsWith("bestmove") ? done(s) : onLine(s); };
          cmds.forEach(c => this.send(c));
        };
        go();
        // Phones can kill or freeze a worker without an error. If it falls silent, start a new one and ask again.
        watch = setInterval(() => {
          if (--this.left <= 0 && !this.stopping) this.stop();
          else if (++this.quiet > (this.stopping ? 3 : 17)) {
            if (id !== this.job) { this.start().catch(() => {}); return done(null); }
            this.quiet = -45; this.left = Math.max(this.left, 4);
            this.start().then(go, fail);
          }
        }, 1000);
      }).finally(() => { clearInterval(watch); this.busy = false; });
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
      if (+m[2] === count && rows.filter(Boolean).length === count) onDepth(result = { depth: at, moves: rows.slice() });
    });
    return best && result;
  }

  // Picks a move for White. Above ELO.engineMax it plays at full strength. Stockfish can't limit itself
  // below ELO.engineMin, so there we misjudge every move by a random amount that grows as elo drops.
  async play(fen, elo, count) {
    if (elo < ELO.engineMin) {
      const a = await this.analyse(fen, count, 6);
      if (!a) return null;
      // Fitted from test matches against Stockfish at 1320: 150 centipawns of error is about even.
      const spread = 150 * Math.exp((ELO.engineMin - elo) / 750);
      const guess = m => Math.max(-1000, Math.min(1000, m.value)) + spread * gaussian();
      return a.moves.map(m => ({ uci: m.uci, v: guess(m) })).sort((x, y) => y.v - x.v)[0].uci;
    }
    const limit = elo <= ELO.engineMax;
    const best = await this.run([
      `setoption name UCI_LimitStrength value ${limit}`,
      ...(limit ? [`setoption name UCI_Elo value ${elo}`] : []),
      "setoption name MultiPV value 1",
      `position fen ${fen}`,
      "go movetime 500",
    ]);
    return best && best.split(" ")[1];
  }
}

export const formatScore = ({ value, mate }) =>
  mate !== null && mate !== undefined ? (mate > 0 ? `Mate in ${mate}` : `Mated in ${-mate}`) : (value >= 0 ? "+" : "−") + (Math.abs(value) / 100).toFixed(2);
