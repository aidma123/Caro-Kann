import { Chess } from "../vendor/chess.js";
import { LINES, OPENINGS, SOURCES, buildBook, positionKey, sourceLink } from "./book.js";
import { lookup } from "./openings.js";
import { ELO, Engine, formatScore } from "./engine.js";
import { RATINGS, canBeTricky, isHardSpot, judge } from "./rating.js";
import { Board } from "./board.js";

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("caro-" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("caro-" + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};

const linesOf = o => LINES.filter(l => l.opening === o);
const books = Object.fromEntries(Object.keys(OPENINGS).map(o => [o, buildBook(Chess, linesOf(o))])), byId = Object.fromEntries(LINES.map(l => [l.id, l]));
const FRESH = { moves: 0, best: 0, top3: 0, loss: 0, lossMoves: 0 };
let progress = store.get("progress", {}), stats = store.get("stats", { ...FRESH });
let chess = new Chess();
let G = { line: null, surprise: true, hist: [], playOn: false, clean: true };
let phase = "boot";          // you | rating | choose | answered (quiz) | theirs | done | boot | error
let token = 0;               // bumped whenever the position is replaced, so stale async work is dropped
let latest = null;           // the newest finished depth of the current analysis
let analysis = null, depthNow = 0, hinted = false, repeatTry = false;
let hintMove = null, side = "w";   // regular games: the engine's suggestion, and your last color choice
let view = null, showAll = false;   // view: how many half-moves are shown while looking back, null when live

const engine = new Engine();
const board = new Board($("board"), {
  canMove: () => phase === "you" && view === null,
  targets: s => chess.moves({ square: s, verbose: true }).map(m => m.to),
  onMove: (from, to, slide) => yourMove(from, to, slide),
  // Touching one of your pieces gets you unstuck: back to the live position, and past a wrong book move.
  wake: s => {
    if (view !== null && phase !== "done") go(Infinity);
    if (phase === "choose" && chess.get(s)?.color === me()) takeBack(true);
  },
});

// G.game is your color in a regular game, and unset while drilling lines.
const opening = () => G.game ? "game" : byId[G.line]?.opening ?? "caro";
const me = () => G.game ?? OPENINGS[opening()].side;
const tab = () => G.quiz ? "quiz" : opening();
const known = c => lookup(positionKey(c.fen()));
const entries = () => Object.values(books[opening()]?.get(positionKey(chess.fen())) ?? {});
const follows = l => G.hist.every((h, i) => l.moves[i]?.san === h.san);
// Your next two moves in this line, for the arrows.
function setup() {
  const l = byId[G.line];
  if (G.playOn || G.quiz || !l || !follows(l)) return [];
  const c = new Chess(chess.fen());
  return l.moves.slice(G.hist.length).map(m => c.move(m.san)).filter(m => m.color === me()).slice(0, 2)
    .map((m, i) => ({ from: m.from, to: m.to, setup: i ? "setup second" : "setup" }));
}
const save = () => { store.set("game", G); if (G.game) store.set("play", phase === "done" ? null : G); };
const push = m => { view = null; const mv = chess.move(m); G.hist.push({ san: mv.san, from: mv.from, to: mv.to, o: known(chess)?.name }); return mv; };
// The book move to teach here: the chosen line's if we're still on it, else any.
const teach = () => { const e = entries(), l = byId[G.line]; return (l && follows(l) && e.find(x => x.san === l.moves[G.hist.length]?.san)) || e[0]; };

function start(id, from = opening()) {
  token++; view = null;
  const surprise = !id;
  if (surprise) {
    // Lines you have finished cleanly less often come up more.
    const pool = linesOf(from).flatMap(l => l.id === G.line ? [] : Array(Math.max(1, 5 - (progress[l.id]?.clean ?? 0))).fill(l.id));
    id = pick(pool);
  }
  chess = new Chess();
  G = { line: id, surprise, hist: [], playOn: false, clean: true };
  repeatTry = false;
  chess.turn() === me() ? yourTurn() : theirTurn();
}

function startGame(color) {
  token++; view = null; repeatTry = false;
  chess = new Chess();
  G = { line: null, surprise: false, hist: [], playOn: true, clean: false, game: color };
  color === "w" ? yourTurn() : theirTurn();
}

/* A quiz is G.quiz = { of: opening or "all", full, n, total, right, missed, answer, result }. Single questions drop you
   into a line at one of your moves (asked: the positions so far); a full quiz is one whole line from memory
   (slips: the moves missed). result is right | wrong | shown once answered, and end on the score page. */
function startQuiz(of, full) {
  G = { quiz: { of, full, n: 0, right: 0, total: 10, asked: [], missed: [], slips: [] } };
  if (!full) return ask();
  const l = pick(LINES.filter(l => (of === "all" || l.opening === of) && l.id !== lastFull)), white = OPENINGS[l.opening].side === "w";
  lastFull = l.id;
  token++; view = null; repeatTry = false; chess = new Chess();
  G = { line: l.id, surprise: true, hist: [], playOn: false, clean: false, quiz: { ...G.quiz, total: white ? Math.ceil(l.moves.length / 2) : l.moves.length >> 1 } };
  white ? yourTurn() : theirTurn();
}
let lastFull = null;
function ask() {
  const { result, answer, ...q } = G.quiz;
  const o = q.of === "all" ? pick(Object.keys(OPENINGS)) : q.of, mine = OPENINGS[o].side === "w" ? 0 : 1;
  const pool = linesOf(o).flatMap(l => l.moves.map((m, i) => ({ l, i })).filter(({ i }) => i > 1 && i % 2 === mine));
  let l, i, key;
  do {
    ({ l, i } = pick(pool)); token++; view = null; repeatTry = false; chess = new Chess();
    G = { line: l.id, surprise: true, hist: [], playOn: false, clean: false, quiz: q };
    l.moves.slice(0, i).forEach(m => push(m.san));
    key = positionKey(chess.fen());
  } while (q.asked.includes(key));
  q.asked.push(key); q.n++;
  yourTurn(true);
}
function answered(result) {
  const q = G.quiz;
  if (result === "right") q.right++;
  else {
    if (!q.missed.includes(G.line)) q.missed.push(G.line);
    const i = G.hist.length - (result === "wrong"); q.slips.push(moveNo(i) + q.answer.san);
  }
  if (q.full && result === "right") return nextInLine();
  q.result = result; phase = "answered"; save(); draw();
}
// Full line: put the right move on the board if it isn't there yet, then let the opponent reply.
function nextInLine() {
  const q = G.quiz;
  if (q.result === "wrong") { chess.undo(); G.hist.pop(); }
  if (q.result) { push(q.answer.san); delete q.result; }
  if (G.hist.length < byId[G.line].moves.length) { phase = "theirs"; save(); draw(true); return theirTurn(); }
  const p = progress[G.line] ??= { runs: 0, clean: 0 };   // a perfect quiz is a clean run of that line
  p.runs++; if (q.right === q.total) p.clean++;
  store.set("progress", progress);
  endQuiz();
}
function endQuiz() { token++; G.quiz.result = "end"; phase = "done"; view = null; save(); draw(); }

// Picks up a saved game. Returns false if there is none.
function resume(g) {
  try {
    if (!g.game && (!g.hist.length || !byId[g.line])) return false;
    const c = new Chess(); g.hist.forEach(h => c.move(h.san));
    token++; view = null; repeatTry = false; chess = c; G = g;
  } catch { return false; }
  if (G.quiz?.result) { phase = G.quiz.result === "end" ? "done" : "answered"; draw(); }
  else if (G.resigned) finish(); else if (chess.turn() === me() && !chess.isGameOver()) yourTurn(); else theirTurn();
  return true;
}

// Regular games open with a named opening, picked by how many named lines go through it, so they vary.
function openingMove() {
  if (G.hist.length > 7) return null;
  const all = chess.moves().map(san => { const c = new Chess(chess.fen()); c.move(san); return { san, n: known(c)?.lines ?? 0 }; });
  const most = Math.max(...all.map(m => m.n)), good = all.filter(m => m.n && m.n >= most / 8);
  let r = Math.random() * good.reduce((t, m) => t + m.n, 0);
  return good.find(m => (r -= m.n) < 0)?.san ?? null;
}

async function theirTurn() {
  const t = token;
  if (chess.isGameOver()) return finish();
  const l = byId[G.line], options = entries().map(e => e.san);
  let san = l && follows(l) ? l.moves[G.hist.length]?.san : null;
  san ??= options.length ? pick(options) : null;
  if (G.game) san = openingMove();
  if (!san && !G.playOn) return finish();
  phase = "theirs"; draw();
  if (san) await wait(G.hist.length ? 650 : 250);
  else {
    const uci = await engine.play(chess.fen(), +$("elo").value, chess.moves().length).catch(engineFailed);
    if (t !== token || !uci) return;
    san = { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] };
  }
  if (t !== token) return;
  push(san);
  chess.isGameOver() ? finish(true) : yourTurn(true);
}

function yourTurn(slide) {
  const t = token;
  phase = "you"; hinted = !G.game && !G.quiz && $("showbook").checked; hintMove = null; depthNow = 0;
  if (G.quiz) {
    const { san, note, src } = byId[G.line].moves[G.hist.length], m = new Chess(chess.fen()).move(san);
    G.quiz.answer = { san, note, src, from: m.from, to: m.to };
    if (G.quiz.full) G.quiz.n = (G.hist.length >> 1) + 1;
  }
  if (hinted || $("arrows").checked) G.clean = false;
  // Start scoring every legal move now, so the ranking is usually ready when you move.
  const seen = latest = {};
  analysis = engine.analyse(chess.fen(), chess.moves().length, +$("depth").value, a => { seen.a = a; if (t === token) { depthNow = a.depth; bar(a.moves[0].value); status(); } });
  analysis.catch(engineFailed);
  save(); draw(slide);
}

function count(level) {
  const l = stats.levels ??= {};
  l[level] = (l[level] ?? 0) + 1;
  store.set("stats", stats);
}

// Book moves aren't ranked, but say so when Stockfish clearly likes another move more.
const PREFER = 30;   // centipawns
async function betterThan(uci, before) {
  const { a: quick } = latest, t = token, seen = latest;
  if (!(quick?.depth >= 10)) await Promise.race([analysis.catch(() => null), wait(1500)]);
  const a = seen.a, mine = a?.moves.find(m => m.uci === uci), top = a?.moves[0];
  if (t !== token || !mine || a.depth < 8 || Math.abs(top.value) > 90000 || Math.abs(mine.value) > 90000 || top.value - mine.value < PREFER) return null;
  return { san: before.move({ from: top.uci.slice(0, 2), to: top.uci.slice(2, 4), promotion: top.uci[4] }).san, by: top.value - mine.value };
}

// Stockfish's scores wobble a little from run to run, so a rating is worked out once and remembered:
// the same move in the same position always gets the same answer.
const ratings = new Map();
async function rateMove(uci, before, options) {
  const t = token, lastTo = G.hist.at(-2)?.to, key = [before.fen(), uci, lastTo, $("depth").value].join();
  if (ratings.has(key)) return ratings.get(key);
  engine.hurry(+$("depth").value > 13 ? 12 : 4);
  const a = await analysis.catch(() => null) ?? await engine.analyse(before.fen(), before.moves().length, 6).catch(engineFailed);
  if (t !== token || !a) return null;
  const rate = m => judge(a, m, before.fen(), lastTo), v = rate(uci);
  const after = new Chess(before.fen()); after.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  if (canBeTricky(v.grade) && !after.isGameOver()) {
    const replies = await engine.analyse(after.fen(), after.moves().length, 10).catch(() => null);
    if (t !== token) return null;
    if (replies && isHardSpot(before.fen(), after.fen(), replies, uci.slice(2, 4))) v.grade = "Tricky";
  }
  v.top = a.moves.map((m, i) => {
    const c = new Chess(before.fen()), { san } = c.move({ from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), promotion: m.uci[4] });
    return { rank: i + 1, san, grade: m.uci === uci ? v.grade : rate(m.uci).grade, value: m.value, mate: m.mate, book: !!known(c) || options.some(e => e.san === san) };
  });
  ratings.set(key, v);
  return v;
}

async function yourMove(from, to, slide) {
  const t = token, options = entries(), before = new Chess(chess.fen()), assisted = hinted;
  const mv = push({ from, to, promotion: "q" }), entry = options.find(e => e.san === mv.san), h = G.hist.at(-1);
  const otherLine = entry && G.quiz?.full && mv.san !== G.quiz.answer.san;
  const name = known(chess)?.name, isBook = entry || name;
  let better;
  if (isBook) {
    phase = "theirs"; draw(slide); slide = false;
    better = await betterThan(mv.lan, new Chess(before.fen()));
    if (t !== token) return;
  }
  if (entry && !otherLine) {   // book moves are named, not ranked
    h.v = { book: true, better, assisted, note: entry.note, src: entry.src };
    if (!assisted && !repeatTry) count("Book");
    repeatTry = false;
    if (G.quiz) return answered("right");
    // You chose another line's move: switch to that line rather than calling it wrong.
    if (!follows(byId[G.line])) G.line = linesOf(opening()).find(follows)?.id ?? G.line;
    phase = "theirs"; save(); draw(slide);
    return theirTurn();
  }
  if (name || otherLine) {   // a book move, though not one of this trainer's own lines
    h.v = { book: true, better, assisted, name, wanted: options.map(e => e.san) };
    if (!assisted && !repeatTry) count("Book");
    repeatTry = false;
    if (options.length) { G.clean = false; phase = "choose"; return draw(slide); }
    phase = "theirs"; save(); draw(slide);
    return theirTurn();
  }
  phase = "rating"; draw(slide);
  const v = await rateMove(mv.lan, before, options);
  if (t !== token) return;
  if (!v) return phase === "error" ? undefined : takeBack(true);
  showAll = false;
  h.v = { ...v, assisted, book: false, wanted: options.map(e => e.san) };
  if (!assisted && !repeatTry) {
    stats.moves++; if (v.rank === 1) stats.best++; if (v.rank <= 3) stats.top3++;
    if (v.loss !== null) { stats.loss += v.loss; stats.lossMoves++; }
    count(v.grade);
  }
  repeatTry = false;
  if (G.quiz) return answered("wrong");
  if (options.length) { G.clean = false; phase = "choose"; return draw(); }
  save();
  theirTurn();
}

function finish(slide) {
  phase = "done";
  const l = byId[G.line];
  if (!G.playOn && l && follows(l) && G.hist.length === l.moves.length && !G.counted) {
    G.counted = true;
    const p = progress[l.id] ??= { runs: 0, clean: 0 };
    p.runs++; if (G.clean) p.clean++;
    store.set("progress", progress);
  }
  save(); draw(slide);
}

function takeBack(toRetry) {
  if (!G.hist.some(h => h.v)) return;
  token++; view = null;
  do { chess.undo(); G.hist.pop(); } while (chess.turn() !== me());
  G.clean = false; G.counted = false; repeatTry = true;
  if (!toRetry && entries().length) G.playOn = false;
  yourTurn();
}

function playOn() { G.playOn = true; token++; save(); theirTurn(); }
function engineFailed(e) { console.error(e); phase = "error"; $("status").textContent = "The engine could not start. Reload the page, or try another browser."; draw(); }

/* ---------- drawing ---------- */
const rated = g => g === "Best move" ? "Best" : g;   // games saved before ratings had names
const tone = g => rated(g).toLowerCase();
const icon = g => `<i class="icon" data-tone="${tone(g)}" aria-hidden="true">${RATINGS[rated(g)].icon}</i>`;
const tag = g => `<span class="tag" data-tone="${tone(g)}">${icon(g)}${rated(g)}</span>`;
const BOOKICON = `<svg viewBox="0 0 20 20" width="65%"><path fill="currentColor" d="M9 5C7 3.500 4 3.300 1 4v12c3-.7 6-.5 8 1zM11 5c2-1.500 5-1.700 8-1v12c-3-.7-6-.5-8 1z"/></svg>`;
const BOOK = `<span class="tag" data-tone="book"><i class="icon" aria-hidden="true">${BOOKICON}</i>Book</span>`;
const FIGURE = { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞" };
const fig = san => esc(san).replace(/^[KQRBN]|(?<==)[QRBN]/, p => FIGURE[p] + "\ufe0e");
const bar = v => {
  $("evalfill").style.height = 100 / (1 + Math.exp(-0.00368208 * v)) + "%";
  $("evaltext").textContent = Math.abs(v) > 90000 ? "M" : (Math.abs(v) / 100).toFixed(1);
};
const cite = src => { if (!src) return ""; const s = sourceLink(src); return ` <a href="${s.url}" target="_blank" rel="noopener">${esc(s.by)}${s.time === "0:00" ? "" : ", " + s.time}</a>`; };
const moveNo = i => `${(i >> 1) + 1}${i % 2 ? "..." : "."}`;

const eloText = () => +$("elo").value > ELO.engineMax ? "full strength" : $("elo").value;
function showElo() { $("elotext").textContent = eloText(); $("elo").setAttribute("aria-valuetext", eloText()); }

function status() {
  const l = byId[G.line], secret = G.surprise && phase !== "done";
  const at = G.hist.findLast(h => h.o)?.o;
  $("linename").textContent = G.quiz ? (G.quiz.full ? `Full line: ${l.name}` : `Quiz ${G.quiz.n} of ${G.quiz.total}: ${OPENINGS[opening()].name}`) : G.game ? `Stockfish (${eloText()})${at ? ": " + at : ""}` : G.playOn ? `Playing Stockfish (${eloText()})` : secret ? "Surprise line" : `${l.group}: ${l.name}`;
  $("status").textContent = {
    boot: "Loading Stockfish…", theirs: "Your opponent is moving…", rating: `Ranking your move… depth ${depthNow}`,
    you: `Your move as ${me() === "w" ? "White" : "Black"}. ${depthNow ? `Engine at depth ${depthNow}.` : "Engine is warming up."}`,
    answered: `${G.quiz?.result === "right" ? "Correct!" : `${G.quiz?.result === "wrong" ? "Not quite. " : ""}The book plays ${fig(G.quiz?.answer?.san ?? "")}.`} Score: ${G.quiz?.right} of ${G.quiz?.n}.`,
    choose: G.hist.at(-1)?.v?.book ? "A book move, but not in this line." : "That's not the book move.", done: G.quiz ? `Quiz finished: ${G.quiz.right} of ${G.quiz.total}.` : endText(), error: $("status").textContent,
  }[phase];
}

function endText() {
  if (G.resigned) return "You resigned.";
  if (chess.isCheckmate()) return chess.turn() !== me() ? "Checkmate. You win!" : "Checkmate. Stockfish wins.";
  if (chess.isGameOver()) return "Draw.";
  return G.clean ? "Line complete with no slips." : "Line complete.";
}

function draw(slide) {
  const plies = view ?? G.hist.length, hist = G.hist.slice(0, plies), live = view === null;
  let shown = chess;
  if (!live) { shown = new Chess(); hist.forEach(h => shown.move(h.san)); }
  const last = hist.at(-1), mineAt = hist.findLastIndex(h => h.v), mine = hist[mineAt], v = mine?.v, isBook = v?.book;
  const over = live && G.game && phase === "done", busy = live && phase === "rating", e = !G.game && live && phase === "you" && hinted ? teach() : null;
  const q = G.quiz, told = q?.result && q.result !== "end", ended = q?.result === "end";
  const arrows = live && $("arrows").checked && phase !== "done" ? setup() : [];
  const tip = hintMove && live && phase === "you" ? new Chess(chess.fen()).move({ from: hintMove.slice(0, 2), to: hintMove.slice(2, 4), promotion: hintMove[4] }) : null;
  if (tip) arrows.push(tip);
  if (told && q.result !== "right" && live) arrows.push(q.answer);
  if (e) { const m = new Chess(chess.fen()).move(e.san); arrows.splice(0, arrows.length, ...arrows.filter(a => a.from !== m.from || a.to !== m.to), m); }
  board.orient(me());
  $("eval").classList.toggle("white", me() === "w");
  const near = v && !busy && mineAt >= plies - 2 && shown.get(mine.to)?.color === me();
  board.render(shown, { last, arrows, slide, badge: near && { sq: mine.to, text: isBook ? BOOKICON : RATINGS[rated(v.grade)].icon, tone: isBook ? "book" : tone(v.grade) } });
  status();
  if (!hist.length) bar(me() === "w" ? 30 : -30); else if (v && !isBook) bar(v.value);

  $("verdict").innerHTML = ended ? `<p class="big">${q.right} of ${q.total}</p><p>${q.right === q.total ? "A perfect score!" : q.right >= .8 * q.total ? "Strong. Almost there." : q.right >= .5 * q.total ? "A solid start. Practice the ones you missed." : "Plenty to learn here. Practice, then try again."}</p>`
    : told ? `<p class="big">${{ right: "Correct!", wrong: "Not quite", shown: "The answer" }[q.result]}${q.result === "right" ? BOOK : q.result === "wrong" ? tag(v.grade) : ""}</p>${q.result === "wrong" ? `<p>You played <strong>${fig(mine.san)}</strong>, #${v.rank} of ${v.of} for Stockfish.</p>` : ""}`
    : q && phase === "you" ? `<p class="big">What's the book move?</p><p>You're ${me() === "w" ? "White" : "Black"} in the ${esc(OPENINGS[opening()].name)}${q.full ? `: <strong>${esc(byId[G.line].name)}</strong>. Play the whole line from memory` : ""}. You get one try${q.full ? " per move" : ""}.</p>`
    : over ? `<p class="big">${endText()}</p><p>Look back through the moves to see how each one was rated.</p>`
    : busy ? `<p class="big">Rating…</p><p>Scoring your move against every legal move.</p>`
    : isBook ? `<p class="big">${BOOK}</p><p><strong>${moveNo(mineAt)}${fig(mine.san)}</strong> is a book move.</p>`
    : v ? `<p class="big">#${v.rank}<small>of ${v.of}</small>${tag(v.grade)}</p>
      <p><strong>${moveNo(mineAt)}${fig(mine.san)}</strong> is ${RATINGS[rated(v.grade)].about}. ${v.rank === 1 || !v.loss ? "" : `${(v.loss / 100).toFixed(2)} pawns behind #1.`}</p>`
    : `<p class="big">Your move</p><p>${G.game ? "Play any move. Book moves are named, and Stockfish ranks and rates the rest." : "Find the book move. Leave the book and Stockfish ranks and rates your move."}</p>`;

  let coach = "";
  if (ended) coach = (q.full && q.slips.length ? `<strong>Moves you missed:</strong> ${q.slips.map(esc).join(", ")}.<br>` : "") + (q.missed.length ? `<strong>${q.full ? "Practice this line" : "Lines to practice"}:</strong><span class="missed">${q.missed.map(id => `<button data-line="${id}">${esc(byId[id].name)}</button>`).join("")}</span>` : "Nothing missed.");
  else if (told) coach = `<strong>${fig(q.answer.san)}.</strong> ${esc(q.answer.note ?? "")}${cite(q.answer.src)}`;
  else if (q && phase === "you") coach = q.n > 1 ? `Score so far: ${q.right} of ${q.n - 1}.` : "Good luck!";
  else if (q && phase === "choose") coach = `That's a book move, but not the one ${q.full ? "this line plays" : "taught here"}. It doesn't count against you, so try again.`;
  else if (e) coach = `<strong>Book move: ${fig(e.san)}.</strong> ${esc(e.note)}${cite(e.src)}`;
  else if (G.game && live && phase === "you" && hinted) coach = tip ? `<strong>Stockfish suggests ${fig(tip.san)}.</strong>` : "Thinking…";
  else if (live && phase === "you" && hinted) coach = "You're past the book here. Trust your own judgment.";
  else if (v && !busy) {
    if (isBook) coach = v.name ? `${esc(v.name)}.${v.wanted.length ? ` <strong>This line plays ${v.wanted.map(fig).join(" or ")}.</strong>` : ""}` : esc(v.note ?? "") + cite(v.src);
    else if (v.wanted?.length) coach = `<strong>The book plays ${v.wanted.map(fig).join(" or ")}.</strong> ` + (v.rank <= 3 ? "Yours is a sound move too, just not the one from the videos." : "");
    else coach = "No book move here. This one is all you.";
  }
  if (!ended && !busy && isBook && v.better && !(q && phase === "you")) coach += `<br><span class="prefers">${icon("Best")} Stockfish prefers <strong>${fig(v.better.san)}</strong> by ${(v.better.by / 100).toFixed(2)} pawns.</span>`;
  $("coach").innerHTML = coach || (G.game ? "A full game from move one. Set Stockfish's strength with the Elo slider." : OPENINGS[opening()].tip);
  $("newgame").hidden = !G.game; $("newquiz").hidden = !q;
  if (q) for (const b of $("newquiz").querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.of ? b.dataset.of === q.of : !!b.dataset.full === !!q.full); $("arrowbox").hidden = !!G.game || !!q;

  const all = v && !isBook && !busy ? v.top : [], top = showAll ? all : all.filter(m => m.rank <= 5 || m.rank === v.rank);
  $("enginehead").innerHTML = `<i><svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg></i><div><strong>Stockfish</strong><small>${all.length ? `Depth ${v.depth}. Plus is good for you.` : "Scores appear when you leave the book."}</small></div>${all.length ? `<b>${formatScore(all[0])}</b>` : ""}`;
  $("top").innerHTML = top.map(m => `<li${m.rank === v.rank ? ' class="mine"' : ""}><span class="chip${m.value < 0 ? " neg" : ""}">${formatScore(m).replace("Mate in ", "M").replace("Mated in ", "−M")}</span><small>${m.book ? "" : "#" + m.rank}</small><span class="san">${fig(m.san)}</span>${m.book ? BOOK : m.grade ? tag(m.grade) : "<span></span>"}<em>${m.rank === v.rank ? "yours" : ""}</em></li>`).join("");
  $("more").hidden = all.length <= 6;
  $("more").textContent = showAll ? "Show fewer" : `Show all ${all.length} moves`;

  const btn = (act, text, main) => `<button data-act="${act}"${main ? ' class="main"' : ""}>${text}</button>`;
  $("actions").innerHTML = !live ? btn("live", "Back to the game", 1)
    : phase === "choose" ? btn("retry", "Try again", 1) + (q ? "" : btn("playon", "Play on from here"))
    : ended ? btn("requiz", "New quiz", 1)
    : told ? btn("ask", q.n === q.total ? "See your score" : q.full ? "Keep going" : "Next question", 1)
    : q ? btn("reveal", "Show the answer")
    : over ? btn("again", "New game", 1)
    : G.game ? btn("hint", "Hint") + btn("undo", "Take back") + btn("resign", "Resign")
    : phase === "done" ? btn("next", "Next line", 1) + btn("repeat", "Repeat this line") + (chess.isGameOver() ? "" : btn("playon", "Play it out"))
    : btn("hint", "Show me the move") + btn("undo", "Take back") + btn("repeat", "Restart");
  $("actions").querySelector('[data-act="undo"]')?.toggleAttribute("disabled", !G.hist.some(h => h.v) || phase !== "you");
  $("actions").querySelector('[data-act="hint"]')?.toggleAttribute("disabled", phase !== "you" || hinted);

  const mark = h => !h.v ? "" : h.v.book ? ' data-tone="book" title="Book"' : ` data-tone="${tone(h.v.grade)}" title="${rated(h.v.grade)}, #${h.v.rank} of ${h.v.of}"`;
  const sign = h => !h.v || h.v.book ? "" : RATINGS[rated(h.v.grade)].icon.match(/^[!?×□]+$/)?.[0] ?? "";
  $("sheet").innerHTML = G.hist.map((h, i) => `${i % 2 ? "" : `<span>${i / 2 + 1}.</span>`}<button data-ply="${i + 1}"${mark(h)}${i + 1 === plies ? ' aria-current="true"' : ""}>${fig(h.san)}${sign(h)}</button>`).join("") || "<span>No moves yet.</span>";
  if (live) $("sheet").scrollTop = 1e6;
  for (const b of $("nav").children) b.disabled = /first|prev/.test(b.dataset.go) ? plies === 0 : live;

  const pct = n => stats.moves ? Math.round(100 * n / stats.moves) + "%" : "–";
  $("stats").innerHTML = [[pct(stats.best), "engine's top move"], [pct(stats.top3), "in the top 3"],
    [stats.lossMoves ? (stats.loss / stats.lossMoves / 100).toFixed(2) : "–", "pawns lost per move"], [stats.moves, "moves ranked"]]
    .map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join("");
  const level = (t, about, n) => `<li>${t}<span>${about[0].toUpperCase() + about.slice(1)}</span><b>${n ?? 0}</b></li>`;
  $("levels").innerHTML = level(BOOK, "a move from the videos, not ranked", stats.levels?.Book) + Object.entries(RATINGS).map(([k, x]) => level(tag(k), x.about, stats.levels?.[k])).join("");
  $("openings").innerHTML = [...Object.entries(OPENINGS), ["quiz", { name: "Quiz" }], ["game", { name: "Play" }]].map(([k, o]) => `<button data-opening="${k}"${k === tab() ? ' aria-current="true"' : ""}>${o.name.replace(" System", "<span> System</span>")}</button>`).join("");
  $("lines").innerHTML = G.game ? "<p>You're in a regular game. Pick an opening at the top to practice its lines.</p>" : [...new Set(linesOf(opening()).map(l => l.group))].map(g => `<section><h3>${g}</h3>${linesOf(opening()).filter(l => l.group === g).map(l => {
    const p = progress[l.id], c = p?.clean ?? 0;
    return `<button data-line="${l.id}"${!G.surprise && l.id === G.line ? ' aria-current="true"' : ""}><span>${esc(l.name)}</span><small>${c >= 3 ? "Learned" : p ? `${c} of 3 clean` : "New"}</small></button>`;
  }).join("")}</section>`).join("");
}

function openTab(id) {
  for (const b of document.querySelectorAll("[data-tab]")) {
    b.classList.toggle("on", b.dataset.tab === id);
    if (b.role === "tab" || b.getAttribute("role") === "tab") b.setAttribute("aria-selected", b.dataset.tab === id);
  }
  for (const p of document.querySelectorAll(".page")) p.hidden = p.id !== "p-" + id;
}

function go(ply) {
  view = ply >= G.hist.length ? null : Math.max(0, ply);
  showAll = false;
  draw();
}

// On phones the buttons sit right under the board, so "Try again" is never off screen.
const phone = matchMedia("(max-width:860px)");
const place = () => phone.matches ? $("nav").before($("actions")) : $("coach").after($("actions"));
phone.addEventListener("change", place); place();

/* ---------- controls ---------- */
const acts = {
  ask: () => G.quiz.full ? nextInLine() : G.quiz.n < G.quiz.total ? ask() : endQuiz(),
  requiz: () => startQuiz(G.quiz.of, G.quiz.full),
  reveal() { if (phase === "you") { token++; answered("shown"); } },
  hint() {
    hinted = true; G.clean = false; draw();
    if (!G.game) return;
    const t = token; engine.hurry(3);
    analysis.then(a => { if (t === token && a && phase === "you") { hintMove = a.moves[0].uci; draw(); } }).catch(() => {});
  },
  again: () => startGame(side === "r" ? pick("wb") : side),
  resign() { twice($("actions").querySelector('[data-act="resign"]'), "Tap again to resign", () => { token++; G.resigned = true; finish(); }); }, undo: () => takeBack(false), retry: () => takeBack(true), playon: playOn,
  repeat: () => { const s = G.surprise && phase !== "done"; const id = G.line; start(id); G.surprise = s; draw(); }, next: () => start(null), live: () => go(Infinity),
};
$("actions").addEventListener("click", e => acts[e.target.closest("button")?.dataset.act]?.());
$("surprise").addEventListener("click", () => { openTab("practice"); start(null, G.game ? "caro" : opening()); });
// Buttons that throw something away ask for a second tap.
let armed = null;
function twice(b, text, act) {
  if (armed === b) { armed = null; b.textContent = b.dataset.was; return act(); }
  b.dataset.was = b.textContent; b.textContent = text; armed = b;
  setTimeout(() => { if (armed === b) { armed = null; b.textContent = b.dataset.was; } }, 4000);
}
$("newquiz").addEventListener("click", e => {
  const b = e.target.closest("button"), q = G.quiz;
  if (!b) return;
  const go = () => b.dataset.of ? startQuiz(b.dataset.of, q.full) : startQuiz(q.of, !!b.dataset.full);
  q.n > 1 && q.result !== "end" ? twice(b, "Start over?", go) : go();
});
$("newgame").addEventListener("click", e => {
  const b = e.target.closest("[data-side]");
  if (!b) return;
  const go = () => { side = b.dataset.side; store.set("side", side); acts.again(); };
  G.hist.length > 1 && phase !== "done" ? twice(b, "End this game?", go) : go();
});
document.addEventListener("click", e => { const id = e.target.closest("[data-tab]")?.dataset.tab; if (id) openTab(id); });
$("more").addEventListener("click", () => { showAll = !showAll; draw(); });
$("sheet").addEventListener("click", e => { const p = e.target.closest("[data-ply]")?.dataset.ply; if (p) go(+p); });
const step = to => { const at = view ?? G.hist.length; go({ first: 0, prev: at - 1, next: at + 1, last: Infinity }[to]); };
$("nav").addEventListener("click", e => { const to = e.target.closest("[data-go]")?.dataset.go; if (to) step(to); });
addEventListener("keydown", e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.("#board, input, select")) return;
  if (e.key === "ArrowLeft") step("prev"); else if (e.key === "ArrowRight") step("next");
});
openTab("practice");
for (const id of ["lines", "coach"]) $(id).addEventListener("click", e => {
  const line = e.target.closest("[data-line]")?.dataset.line;
  if (line) { openTab("practice"); start(line); scrollTo(0, 0); }
});
if (store.get("elo", null) === "0") store.set("elo", $("elo").max);   // older saves used 0 for full strength
$("openings").addEventListener("click", e => {
  const o = e.target.closest("[data-opening]")?.dataset.opening;
  if (!o || o === tab()) return;
  if (o === "quiz") startQuiz("all"); else if (o !== "game") start(null, o); else if (!resume(store.get("play", null) ?? {})) acts.again();
  openTab("practice");
});
for (const id of ["elo", "depth", "showbook", "arrows"]) {
  const el = $(id), key = el.type === "checkbox" ? "checked" : "value", saved = store.get(id, null);
  if (saved !== null) el[key] = saved;
  el.addEventListener("change", () => {
    store.set(id, el[key]);
    if (id === "showbook" && phase === "you") { hinted = el.checked; if (hinted) G.clean = false; draw(); }
    if (id === "arrows") { if (el.checked && phase === "you") G.clean = false; draw(); }
    if (id === "depth" && phase === "you") { token++; yourTurn(); }
  });
}
$("elo").addEventListener("input", () => { showElo(); status(); });
showElo();
$("reset").addEventListener("click", e => twice(e.target, "Tap again to erase", () => {
  progress = {}; stats = { ...FRESH }; store.set("progress", progress); store.set("stats", stats); draw();
}));
$("sources").innerHTML = Object.values(SOURCES).map(s => `<li><a href="https://www.youtube.com/watch?v=${s.id}" target="_blank" rel="noopener">${esc(s.title)}</a> <span>${s.by}</span></li>`).join("");

/* ---------- boot: resume the last game if there is one ---------- */
async function boot() {
  $("sprite").innerHTML = (globalThis.EMBEDDED?.pieces ?? await (await fetch(new URL("../assets/pieces.svg", import.meta.url))).text()).replace(/^[^]*?(?=<svg)/, "");
  engine.ready.catch(engineFailed);
  side = store.get("side", "w");
  if (!resume(store.get("game", null) ?? {})) start(null, "caro");
}
boot().catch(engineFailed);
