import { Chess } from "../vendor/chess.js";
import { LINES, SOURCES, buildBook, positionKey, sourceLink } from "./book.js";
import { Engine, formatScore } from "./engine.js";
import { RATINGS, judge } from "./rating.js";
import { Board } from "./board.js";

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("caro-" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("caro-" + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};

const book = buildBook(Chess), byId = Object.fromEntries(LINES.map(l => [l.id, l]));
const FRESH = { moves: 0, best: 0, top3: 0, loss: 0, lossMoves: 0 };
let progress = store.get("progress", {}), stats = store.get("stats", { ...FRESH });
let chess = new Chess();
let G = { line: null, surprise: true, hist: [], playOn: false, clean: true };
let phase = "boot";          // you | rating | choose | white | done | boot | error
let token = 0;               // bumped whenever the position is replaced, so stale async work is dropped
let analysis = null, depthNow = 0, hinted = false, repeatTry = false;

const engine = new Engine();
const board = new Board($("board"), {
  canMove: () => phase === "you",
  targets: s => chess.moves({ square: s, verbose: true }).map(m => m.to),
  onMove: (from, to, slide) => yourMove(from, to, slide),
});

const entries = () => Object.values(book.get(positionKey(chess.fen())) ?? {});
const follows = l => G.hist.every((h, i) => l.moves[i]?.san === h.san);
const save = () => store.set("game", G);
const push = m => { const mv = chess.move(m); G.hist.push({ san: mv.san, from: mv.from, to: mv.to }); return mv; };
// The book move to teach here: the chosen line's if we're still on it, else any.
const teach = () => { const e = entries(), l = byId[G.line]; return (l && follows(l) && e.find(x => x.san === l.moves[G.hist.length]?.san)) || e[0]; };

function start(id) {
  token++;
  const surprise = !id;
  if (surprise) {
    // Lines you have finished cleanly less often come up more.
    const pool = LINES.flatMap(l => l.id === G.line ? [] : Array(Math.max(1, 5 - (progress[l.id]?.clean ?? 0))).fill(l.id));
    id = pick(pool);
  }
  chess = new Chess();
  G = { line: id, surprise, hist: [], playOn: false, clean: true };
  repeatTry = false;
  whiteTurn();
}

async function whiteTurn() {
  const t = token;
  if (chess.isGameOver()) return finish();
  const l = byId[G.line], options = entries().map(e => e.san);
  let san = l && follows(l) ? l.moves[G.hist.length]?.san : null;
  san ??= options.length ? pick(options) : null;
  if (!san && !G.playOn) return finish();
  phase = "white"; draw();
  if (san) await wait(G.hist.length ? 650 : 250);
  else {
    const uci = await engine.play(chess.fen(), +$("elo").value).catch(engineFailed);
    if (t !== token || !uci) return;
    san = { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] };
  }
  if (t !== token) return;
  push(san);
  chess.isGameOver() ? finish(true) : yourTurn(true);
}

function yourTurn(slide) {
  const t = token;
  phase = "you"; hinted = $("showbook").checked; depthNow = 0;
  if (hinted) G.clean = false;
  // Start scoring every legal move now, so the ranking is usually ready when you move.
  analysis = engine.analyse(chess.fen(), chess.moves().length, +$("depth").value, d => { if (t === token) { depthNow = d; status(); } });
  analysis.catch(engineFailed);
  save(); draw(slide);
}

async function yourMove(from, to, slide) {
  const t = token, options = entries(), before = new Chess(chess.fen()), assisted = hinted;
  const mv = push({ from, to, promotion: "q" }), entry = options.find(e => e.san === mv.san), h = G.hist.at(-1);
  phase = "rating"; draw(slide);
  const a = await analysis.catch(() => null);
  if (t !== token || !a) return;
  const rate = uci => judge(a, uci, before.fen(), G.hist.at(-2)?.to), v = rate(mv.lan);
  const san = uci => new Chess(before.fen()).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
  h.v = { ...v, assisted, book: !!entry, note: entry?.note, src: entry?.src, wanted: entry ? null : options.map(e => e.san),
    top: a.moves.slice(0, 5).map((m, i) => ({ rank: i + 1, san: san(m.uci), grade: rate(m.uci).grade, value: m.value, mate: m.mate, book: options.some(e => e.san === san(m.uci)) })) };
  if (!assisted && !repeatTry) {
    stats.moves++; if (v.rank === 1) stats.best++; if (v.rank <= 3) stats.top3++;
    if (v.loss !== null) { stats.loss += v.loss; stats.lossMoves++; }
    store.set("stats", stats);
  }
  repeatTry = false;
  if (options.length && !entry) { G.clean = false; phase = "choose"; return draw(); }
  // You chose another line's move: switch to that line rather than calling it wrong.
  if (entry && !follows(byId[G.line])) G.line = LINES.find(follows)?.id ?? G.line;
  save();
  whiteTurn();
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
  if (!G.hist.some((_, i) => i % 2)) return;
  token++;
  do { chess.undo(); G.hist.pop(); } while (chess.turn() !== "b");
  G.clean = false; G.counted = false; repeatTry = true;
  if (!toRetry && entries().length) G.playOn = false;
  yourTurn();
}

function playOn() { G.playOn = true; token++; save(); whiteTurn(); }
function engineFailed(e) { console.error(e); phase = "error"; $("status").textContent = "The engine could not start. Reload the page, or try another browser."; draw(); }

/* ---------- drawing ---------- */
const rated = g => g === "Best move" ? "Best" : g;   // games saved before ratings had names
const tone = g => rated(g).toLowerCase();
const icon = g => `<i class="icon" data-tone="${tone(g)}" aria-hidden="true">${RATINGS[rated(g)].icon}</i>`;
const tag = g => `<span class="tag" data-tone="${tone(g)}">${icon(g)}${rated(g)}</span>`;
const cite = src => { if (!src) return ""; const s = sourceLink(src); return ` <a href="${s.url}" target="_blank" rel="noopener">${esc(s.by)}${s.time === "0:00" ? "" : ", " + s.time}</a>`; };
const moveNo = i => `${(i >> 1) + 1}${i % 2 ? "..." : "."}`;

function status() {
  const l = byId[G.line], secret = G.surprise && phase !== "done";
  $("linename").textContent = G.playOn ? "Playing on against Stockfish" : secret ? "Surprise line" : `${l.group}: ${l.name}`;
  $("status").textContent = {
    boot: "Loading Stockfish…", white: "White is moving…", rating: `Ranking your move… depth ${depthNow}`,
    you: `Your move as Black. ${depthNow ? `Engine at depth ${depthNow}.` : "Engine is warming up."}`,
    choose: "That's not the book move.", done: endText(), error: $("status").textContent,
  }[phase];
}

function endText() {
  if (chess.isCheckmate()) return chess.turn() === "w" ? "Checkmate. You win!" : "Checkmate. White wins.";
  if (chess.isGameOver()) return "Draw.";
  return G.clean ? "Line complete with no slips." : "Line complete.";
}

function draw(slide) {
  const last = G.hist.at(-1), mineAt = G.hist.findLastIndex(h => h.v), mine = G.hist[mineAt], v = mine?.v;
  const e = phase === "you" && hinted ? teach() : null;
  let arrows = [];
  if (e) { const m = new Chess(chess.fen()).move(e.san); arrows = [m]; }
  const showBadge = v && (mineAt === G.hist.length - 1 || mineAt === G.hist.length - 2) && chess.get(mine.to)?.color === "b";
  board.render(chess, { last, arrows, slide, badge: showBadge && { sq: mine.to, text: `${RATINGS[rated(v.grade)].icon} #${v.rank}`, tone: tone(v.grade) } });
  status();

  const val = v?.value ?? -30, share = 100 / (1 + Math.exp(-0.00368208 * val));
  $("evalfill").style.height = share + "%";
  $("eval").title = v ? `Your evaluation: ${formatScore(v)}` : "";

  $("verdict").innerHTML = phase === "rating" ? `<p class="big">…</p><p>Scoring your move against every legal move.</p>`
    : v ? `<p class="big">#${v.rank}<small> of ${v.of}</small> ${tag(v.grade)}</p>
      <p><strong>${esc(moveNo(mineAt) + mine.san)}</strong> is ${RATINGS[rated(v.grade)].about}. ${v.rank === 1 || !v.loss ? "" : v.loss === null ? "" : `${(v.loss / 100).toFixed(2)} pawns behind #1.`}</p>`
    : `<p class="big">#?</p><p>Play a move and Stockfish ranks it against every legal move.</p>`;

  let coach = "";
  if (e) coach = `<strong>Book move: ${esc(e.san)}.</strong> ${esc(e.note)}${cite(e.src)}`;
  else if (phase === "you" && hinted) coach = "You're past the book here. Trust your own judgment.";
  else if (v && phase !== "rating") {
    if (v.book) coach = `<strong>Book move.</strong> ${esc(v.note ?? "")}${cite(v.src)}` + (v.loss > 40 ? `<br>The engine disagrees with the video here: it prefers ${esc(v.top[0].san)}.` : "");
    else if (v.wanted?.length) coach = `<strong>The book plays ${esc(v.wanted.join(" or "))}.</strong> ` + (v.rank <= 3 ? "Yours is a sound move too, just not the one from the videos." : "");
    else coach = "No book move here. This one is all you.";
  }
  $("coach").innerHTML = coach || "Both channels boil it down to one question: does White push, take or protect the e-pawn?";

  const top = v && phase !== "rating" ? [...v.top] : [];
  if (v && top.length && v.rank > 5) top.push({ rank: v.rank, san: mine.san, grade: v.grade, value: v.value, mate: v.mate, book: v.book });
  $("top").innerHTML = top.map(m => `<li${m.rank === v.rank ? ' class="mine"' : ""}><b>${m.rank}</b><span>${esc(m.san)}</span>${m.grade ? tag(m.grade) : "<span></span>"}<em>${[m.rank === v.rank && "yours", m.book && "book"].filter(Boolean).join(", ")}</em><span class="num">${formatScore(m)}</span></li>`).join("");
  $("topnote").hidden = !top.length;
  if (v) $("topnote").textContent = `Depth ${v.depth}. Plus is good for you.`;

  const btn = (act, text, main) => `<button data-act="${act}"${main ? ' class="main"' : ""}>${text}</button>`;
  $("actions").innerHTML = phase === "choose" ? btn("retry", "Try again", 1) + btn("playon", "Play on from here")
    : phase === "done" ? btn("next", "Next line", 1) + btn("repeat", "Repeat this line") + (chess.isGameOver() ? "" : btn("playon", "Play it out"))
    : btn("hint", "Show me the move") + btn("undo", "Take back") + btn("repeat", "Restart");
  $("actions").querySelector('[data-act="undo"]')?.toggleAttribute("disabled", G.hist.length < 2 || phase !== "you");
  $("actions").querySelector('[data-act="hint"]')?.toggleAttribute("disabled", phase !== "you" || hinted);

  $("sheet").innerHTML = Array.from({ length: Math.ceil(G.hist.length / 2) }, (_, i) => {
    const w = G.hist[2 * i], b = G.hist[2 * i + 1];
    return `<li><span>${i + 1}.</span><span>${esc(w.san)}</span><span>${b ? esc(b.san) : ""}</span>${b?.v ? `<b>#${b.v.rank}</b>${tag(b.v.grade)}` : ""}</li>`;
  }).join("") || "<li>No moves yet.</li>";
  $("sheet").scrollTop = 1e6;

  const pct = n => stats.moves ? Math.round(100 * n / stats.moves) + "%" : "–";
  $("stats").innerHTML = [[pct(stats.best), "engine's top move"], [pct(stats.top3), "in the top 3"],
    [stats.lossMoves ? (stats.loss / stats.lossMoves / 100).toFixed(2) : "–", "pawns lost per move"], [stats.moves, "moves ranked"]]
    .map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join("");
  $("lines").innerHTML = [...new Set(LINES.map(l => l.group))].map(g => `<section><h3>${g}</h3>${LINES.filter(l => l.group === g).map(l => {
    const p = progress[l.id], c = p?.clean ?? 0;
    return `<button data-line="${l.id}"${!G.surprise && l.id === G.line ? ' aria-current="true"' : ""}><span>${esc(l.name)}</span><small>${c >= 3 ? "Learned" : p ? `${c} of 3 clean` : "New"}</small></button>`;
  }).join("")}</section>`).join("");
}

/* ---------- controls ---------- */
const acts = {
  hint() { hinted = true; G.clean = false; draw(); }, undo: () => takeBack(false), retry: () => takeBack(true), playon: playOn,
  repeat: () => { const s = G.surprise && phase !== "done"; const id = G.line; start(id); G.surprise = s; draw(); }, next: () => start(null),
};
$("actions").addEventListener("click", e => acts[e.target.closest("button")?.dataset.act]?.());
$("surprise").addEventListener("click", () => start(null));
$("lines").addEventListener("click", e => {
  const id = e.target.closest("[data-line]")?.dataset.line;
  if (id) { start(id); $("stage").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
});
for (const id of ["elo", "depth", "showbook"]) {
  const el = $(id), key = el.type === "checkbox" ? "checked" : "value", saved = store.get(id, null);
  if (saved !== null) el[key] = saved;
  el.addEventListener("change", () => {
    store.set(id, el[key]);
    if (id === "showbook" && phase === "you") { hinted = el.checked; if (hinted) G.clean = false; draw(); }
    if (id === "depth" && phase === "you") { token++; yourTurn(); }
  });
}
let armed = 0;
$("reset").addEventListener("click", e => {
  if (Date.now() - armed > 4000) { armed = Date.now(); e.target.textContent = "Tap again to erase"; setTimeout(() => e.target.textContent = "Reset progress", 4000); return; }
  armed = 0; progress = {}; stats = { ...FRESH }; store.set("progress", progress); store.set("stats", stats); e.target.textContent = "Reset progress"; draw();
});
$("sources").innerHTML = Object.values(SOURCES).map(s => `<li><a href="https://www.youtube.com/watch?v=${s.id}" target="_blank" rel="noopener">${esc(s.title)}</a> <span>${s.by}</span></li>`).join("");

/* ---------- boot: resume the last game if there is one ---------- */
async function boot() {
  $("sprite").innerHTML = await (await fetch(new URL("../assets/pieces.svg", import.meta.url))).text().then(t => t.slice(t.indexOf("<svg")));
  engine.ready.catch(engineFailed);
  const g = store.get("game", null);
  try {
    if (!g?.hist?.length || !byId[g.line]) throw 0;
    const c = new Chess(); g.hist.forEach(h => c.move(h.san));
    chess = c; G = g;
  } catch { return start(null); }
  if (chess.turn() === "b" && !chess.isGameOver()) yourTurn(); else whiteTurn();
}
boot().catch(engineFailed);
