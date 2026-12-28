// Board view: tap, drag or keyboard. Shown from the side you play.
const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };

export class Board {
  constructor(el, { canMove, targets, onMove, wake = () => {} }) {
    Object.assign(this, { el, wake, canMove, targets, onMove, sel: null, chess: null });
    el.innerHTML = Array.from({ length: 64 }, (_, i) => `<button class="sq ${(i + (i >> 3)) % 2 ? "dark" : "light"}" tabindex="${i ? -1 : 0}">` +
      (i % 8 ? "" : `<i class="rank"></i>`) + (i > 55 ? `<i class="file"></i>` : "") + `</button>`).join("") +
      `<svg class="arrows" viewBox="0 0 8 8" aria-hidden="true"></svg>`;
    this.orient("b");
    el.addEventListener("pointerdown", e => this.down(e));
    // touch-action alone isn't reliable inside index.svg: without this a phone may scroll and cancel the drag.
    for (const type of ["touchstart", "touchmove"]) el.addEventListener(type, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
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

  orient(side) {
    if (this.side === side) return;
    this.side = side;
    const white = side === "w";
    this.at = s => { const f = "abcdefgh".indexOf(s[0]), y = +s[1]; return white ? [f + .5, 8.5 - y] : [7.5 - f, y - .5]; };
    this.sq = {};
    this.el.querySelectorAll(".sq").forEach((b, i) => {
      const f = "abcdefgh"[white ? i % 8 : 7 - i % 8], r = white ? 8 - (i >> 3) : 1 + (i >> 3);
      b.dataset.sq = f + r; this.sq[f + r] = b;
      const rank = b.querySelector(".rank"), file = b.querySelector(".file");
      if (rank) rank.textContent = r;
      if (file) file.textContent = f;
    });
    this.el.ariaLabel = `Chess board, ${white ? "White" : "Black"} at the bottom`;
  }

  tap(s) {
    if (s) this.wake(s);
    if (!s || !this.canMove()) return;
    if (this.sel && this.targets(this.sel).includes(s)) { const from = this.sel; this.select(null); this.onMove(from, s, true); }
    else this.select(this.chess.get(s)?.color === this.side && s !== this.sel ? s : null);
  }

  select(s) {
    this.sel = s;
    const t = s ? this.targets(s) : [];
    for (const [k, b] of Object.entries(this.sq)) { b.classList.toggle("sel", k === s); b.classList.toggle("to", t.includes(k)); }
  }

  down(e) {
    const s = e.target.closest(".sq")?.dataset.sq;
    if (!s || e.button || !e.isPrimary) return;
    this.wake(s);
    if (!this.canMove()) return;
    if (this.chess.get(s)?.color !== this.side) return this.tap(s);
    const was = this.sel === s, piece = this.sq[s].querySelector("svg"), size = this.sq[s].offsetWidth;
    let moved = false;
    this.select(s);
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      const x = ev.clientX - e.clientX, y = ev.clientY - e.clientY;
      if (!moved && Math.hypot(x, y) < size / 8) return;
      moved = true; piece.classList.add("drag"); piece.style.transform = `translate(${x}px,${y}px) scale(1.12)`;
    };
    const end = ev => {
      if (ev.pointerId !== e.pointerId) return;
      removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
      piece.classList.remove("drag"); piece.style.transform = "";
      if (!moved) { if (was) this.select(null); return; }
      const to = ev.type === "pointerup" && document.elementsFromPoint(ev.clientX, ev.clientY).find(n => n.classList?.contains("sq"))?.dataset.sq;
      if (to && this.canMove() && this.targets(s).includes(to)) { this.select(null); this.onMove(s, to, false); }
    };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  }

  // last: {from,to}; badge: {sq, text, tone}; arrows: [{from, to, setup}]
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
    const at = this.at;
    this.el.querySelector(".arrows").innerHTML = arrows.map(({ from, to, setup }) => {
      const [x, y] = at(from), [X, Y] = at(to), d = Math.hypot(X - x, Y - y), a = Math.atan2(Y - y, X - x) * 180 / Math.PI;
      return `<path${setup ? ` class="${setup}"` : ""} transform="translate(${x} ${y}) rotate(${a})" d="M.25 -.08H${d - .4}V-.24L${d - .02} 0L${d - .4} .24V.08H.25Z"/>`;
    }).join("");
    if (slide && last && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const [x, y] = at(last.from), [X, Y] = at(last.to);
      this.sq[last.to].querySelector("svg")?.animate([{ transform: `translate(${(x - X) * 100}%,${(y - Y) * 100}%)` }, { transform: "none" }], { duration: 180, easing: "ease-out" });
    }
  }
}
