// Board view: tap, drag or keyboard. Always shown from Black's side.
const FILES = "hgfedcba", NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };

export class Board {
  constructor(el, { canMove, targets, onMove }) {
    Object.assign(this, { el, canMove, targets, onMove, sel: null, chess: null });
    el.innerHTML = Array.from({ length: 64 }, (_, i) => {
      const f = FILES[i % 8], r = 1 + (i >> 3);
      return `<button class="sq ${(i + (i >> 3)) % 2 ? "dark" : "light"}" data-sq="${f}${r}" tabindex="${i ? -1 : 0}">` +
        (i % 8 ? "" : `<i class="rank">${r}</i>`) + (i > 55 ? `<i class="file">${f}</i>` : "") + `</button>`;
    }).join("") + `<svg class="arrows" viewBox="0 0 8 8" aria-hidden="true"></svg>`;
    this.sq = Object.fromEntries([...el.querySelectorAll(".sq")].map(b => [b.dataset.sq, b]));
    el.addEventListener("pointerdown", e => this.down(e));
    el.addEventListener("click", e => { if (e.detail === 0) this.tap(e.target.closest(".sq")?.dataset.sq); });
    el.addEventListener("keydown", e => {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key], all = Object.values(this.sq), i = all.indexOf(document.activeElement);
      if (e.key === "Escape") this.select(null);
      if (!step || i < 0) return;
      e.preventDefault();
      const next = all[i + step];
      if (next) { all.forEach(b => b.tabIndex = -1); next.tabIndex = 0; next.focus(); }
    });
  }

  tap(s) {
    if (!s || !this.canMove()) return;
    if (this.sel && this.targets(this.sel).includes(s)) { const from = this.sel; this.select(null); this.onMove(from, s, true); }
    else this.select(this.chess.get(s)?.color === "b" && s !== this.sel ? s : null);
  }

  select(s) {
    this.sel = s;
    const t = s ? this.targets(s) : [];
    for (const [k, b] of Object.entries(this.sq)) { b.classList.toggle("sel", k === s); b.classList.toggle("to", t.includes(k)); }
  }

  down(e) {
    const s = e.target.closest(".sq")?.dataset.sq;
    if (!s || e.button || !this.canMove()) return;
    if (this.chess.get(s)?.color !== "b") return this.tap(s);
    const was = this.sel === s, piece = this.sq[s].querySelector("svg"), size = this.sq[s].offsetWidth;
    let moved = false;
    this.select(s);
    const move = ev => {
      const x = ev.clientX - e.clientX, y = ev.clientY - e.clientY;
      if (!moved && Math.hypot(x, y) < size / 8) return;
      moved = true; piece.classList.add("drag"); piece.style.transform = `translate(${x}px,${y}px) scale(1.12)`;
    };
    const end = ev => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
      piece.classList.remove("drag"); piece.style.transform = "";
      if (!moved) { if (was) this.select(null); return; }
      const to = ev.type === "pointerup" && document.elementsFromPoint(ev.clientX, ev.clientY).find(n => n.classList?.contains("sq"))?.dataset.sq;
      if (to && this.canMove() && this.targets(s).includes(to)) { this.select(null); this.onMove(s, to, false); }
    };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  }

  // last: {from,to}; badge: {sq, text, tone}; arrows: [{from,to}]
  render(chess, { last, badge, arrows = [], slide } = {}) {
    this.chess = chess;
    const check = chess.inCheck() && chess.findPiece({ type: "k", color: chess.turn() })[0];
    for (const [s, b] of Object.entries(this.sq)) {
      const p = chess.get(s), code = p ? p.color + p.type : "";
      if (b.dataset.p !== code) {
        b.querySelector("svg")?.remove();
        if (p) b.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#${code}"/></svg>`);
        b.dataset.p = code;
      }
      b.classList.toggle("last", s === last?.from || s === last?.to);
      if (badge && last?.to === badge.sq && (s === last.from || s === last.to)) b.dataset.tone = badge.tone; else delete b.dataset.tone;
      b.classList.toggle("check", s === check);
      b.querySelector(".badge")?.remove();
      if (badge?.sq === s) b.insertAdjacentHTML("beforeend", `<b class="badge" data-tone="${badge.tone}">${badge.text}</b>`);
      b.ariaLabel = s + (p ? `, ${p.color === "b" ? "black" : "white"} ${NAMES[p.type]}` : ", empty");
    }
    this.select(null);
    const at = s => [FILES.indexOf(s[0]) + .5, +s[1] - .5];
    this.el.querySelector(".arrows").innerHTML = arrows.map(({ from, to }) => {
      const [x, y] = at(from), [X, Y] = at(to), d = Math.hypot(X - x, Y - y), a = Math.atan2(Y - y, X - x) * 180 / Math.PI;
      return `<path transform="translate(${x} ${y}) rotate(${a})" d="M.25 -.08H${d - .4}V-.24L${d - .02} 0L${d - .4} .24V.08H.25Z"/>`;
    }).join("");
    if (slide && last && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const [x, y] = at(last.from), [X, Y] = at(last.to);
      this.sq[last.to].querySelector("svg")?.animate([{ transform: `translate(${(x - X) * 100}%,${(y - Y) * 100}%)` }, { transform: "none" }], { duration: 180, easing: "ease-out" });
    }
  }
}
