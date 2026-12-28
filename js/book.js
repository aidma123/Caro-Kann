// Opening book, built from GothamChess and ChessPage1 videos.
// Each line is a list of moves: "san" or ["san", "coaching note", "source@seconds"].
// Notes are paraphrased; a note with no source is general opening knowledge.
// `moves` is what gets drilled, so keep Black's last move at the end of the line.

export const SOURCES = {
  crush: { by: "GothamChess", title: "How to CRUSH with the Caro-Kann!", id: "ebfzL_GwiIE" },
  ten: { by: "GothamChess", title: "Learn the Caro-Kann Defense | 10-Minute Chess Openings", id: "rmbU97iftC8" },
  fantasy: { by: "GothamChess", title: "1 Pawn Crushes The Caro-Kann...", id: "z_Q4LaR_ZVY" },
  tal: { by: "GothamChess", title: "CRUSH The Caro-Kann with WGM Nemo Zhou", id: "3gJHE7elWk4" },
  eight: { by: "ChessPage1", title: "Learn the Caro-Kann in 8 Minutes", id: "0p_881Nwoo4" },
  master: { by: "ChessPage1", title: "Play The Caro-Kann like a Chess Master", id: "wlbwu92R968" },
};

const c6 = ["c6", "The Caro-Kann. The c-pawn prepares ...d5, so if White trades you recapture with a pawn and stay in the center.", "crush@48"];
const d5 = ["d5", "Hit the center. Now White has to choose: push the e-pawn, take on d5, or protect it.", "crush@80"];
const start = ["e4", c6, "d4", d5];
const c5 = ["c5", "Strike right away. Both channels pick this over ...Bf5 for club players: you attack the pawn wedge before the space disadvantage can squeeze you.", "crush@145"];
const Nc6 = ["Nc6", "The knight adds pressure to the center. It belongs here whether White defends d4 or takes on c5.", "eight@97"];
const Bg4 = ["Bg4", "The knight came to f3, so pin it. That knight guards White's center, and the pin takes it out of the fight.", "eight@113"];
const e6adv = ["e6", "Only now that the bishop is outside the pawn chain. This frees the f8-bishop and e7 for the knight.", "crush@201"];
const dxe4 = ["dxe4", "White protected e4 with the knight instead of pushing or taking. Take it: both sides lose a center pawn and you get easy development.", "ten@186"];
const advance = [...start, "e5"], exchange = [...start, "exd5", ["cxd5", "Recapture toward the center. You swapped a side pawn for White's e-pawn.", "master@32"]];
const classical = [...start, "Nc3", dxe4, "Nxe4"];

export const LINES = [
  { id: "adv-main", group: "Advance", name: "3...c5 main line", moves: [...advance, c5, "c3", Nc6, "Nf3", Bg4, "Be2", e6adv, "O-O",
    ["Nge7", "The knight can't use f6, so it goes e7 then f5, where it attacks d4 and any bishop that comes to e3.", "eight@159"], "h3",
    ["Bxf3", "When the bishop is attacked, trade. White's d4 and e5 pawns lose a defender.", "crush@227"], "Bxf3",
    ["cxd4", "Trade first, so White can't answer ...Nf5 by taking on c5. Now no pawn protects d4.", "master@98"], "cxd4",
    ["Nf5", "Both knights hit d4, and f5 is this knight's dream square.", "crush@212"], "Be3",
    ["Qb6", "One more attacker on d4, and b2 hangs too. White can't comfortably hold both.", "eight@387"]] },
  { id: "adv-win-pawn", group: "Advance", name: "Winning the d4 pawn", moves: [...advance, c5, "c3", Nc6, "Nf3", Bg4, "Be2", e6adv, "O-O", "Nge7", "h3", "Bxf3", "Bxf3",
    ["Nf5", "ChessPage1's game order: d4 is attacked three times and guarded twice. The engine prefers ...cxd4 first, because White could take on c5 here.", "eight@370"], "Be3",
    ["Qb6", "One more attacker on d4, and b2 hangs too. White can't comfortably hold both.", "eight@387"], "b3",
    ["cxd4", "White saved b2 and gave up the center. Start the trades on d4.", "eight@387"], "cxd4",
    ["Nfxd4", "You have more attackers than White has defenders, so the pawn falls.", "eight@402"], "Bxd4",
    ["Qxd4", "This also hits the rook on a1, which practically forces White to trade queens.", "eight@402"], "Qxd4",
    ["Nxd4", "A clean extra pawn and the better center. This order is reconstructed from ChessPage1's narrated game.", "eight@402"]] },
  { id: "adv-master", group: "Advance", name: "Early trade on d4", moves: [...advance, c5, "c3", Nc6, "Nf3",
    ["cxd4", "ChessPage1's other move order. After the trade, d4 has no pawn protecting it and becomes a lasting target.", "master@98"], "cxd4", Bg4, "Be2", e6adv, "O-O",
    ["Nge7", "Heading for f5. The opening is still one long attack on d4.", "master@178"], "Nbd2",
    ["Qb6", "A simple way to add an attacker to d4. Not a grandmaster's first choice, but hard to meet at club level.", "master@194"], "Nb3",
    ["Nf5", "Third attacker on d4. White has three defenders, so you need to remove one.", "master@209"], "h3",
    ["Bxf3", "Remove a defender. Count it: you need one more attacker than White has defenders.", "master@226"], "Bxf3",
    ["Ncxd4", "Three attackers against two defenders. Take it.", "master@241"], "Nxd4",
    ["Nxd4", "A pawn up, and the queen on b6 protects your knight.", "master@241"]] },
  { id: "adv-dxc5", group: "Advance", name: "4.dxc5, White grabs the pawn", moves: [...advance, c5, "dxc5",
    ["Nc6", "Don't rush to win the pawn back. Develop first and hit e5.", "crush@260"], "Nf3",
    ["Bg4", "Same plan as always: the knight appears, you pin it.", "crush@260"], "Bf4",
    ["e6", "Opens the line to c5. Your light bishop is already out, so nothing gets locked in.", "ten@454"], "Bd3",
    ["Bxc5", "Pawn regained with development.", "ten@454"]] },
  { id: "adv-c4", group: "Advance", name: "4.c4 surprise", moves: [...advance, c5, "c4",
    ["cxd4", "Rare and tricky. Be concrete here: take on d4, because taking c4 instead lets White push d5.", "crush@1046"], "Nf3",
    ["Nc6", "Hold d4 and develop. White has no pawn left to rebuild the center with.", "crush@1094"], "cxd5",
    ["Qxd5", "You're a pawn up. The queen is active, though Nc3 will gain a tempo on it.", "crush@1094"]] },
  { id: "adv-short", group: "Advance", name: "3...Bf5, Short system", moves: [...advance,
    ["Bf5", "The most popular move in theory: bishop outside the chain first, then ...e6 and ...c5.", "crush@96"], "Nf3",
    ["e6", "The bishop is out, so the pawn chain can close behind it.", "crush@96"], "Be2",
    ["c5", "The break you always need against the Advance. It costs an extra tempo here, but it's necessary.", "ten@470"], "O-O",
    ["Nc6", "Pressure on d4 again.", "crush@96"]] },
  { id: "adv-tal", group: "Advance", name: "3...Bf5 4.h4, don't get trapped", moves: [...advance, "Bf5", "h4",
    ["h5", "When the h-pawn moves, answer with your h-pawn. ...e6 here loses the bishop to g4 and h5.", "ten@506"], "Bg5",
    ["Qb6", "Hits b2 and d4 while White's bishop is away from the queenside. From the line list in the video description.", "tal@39"], "Bd3",
    ["Bxd3", "Trade your light bishop, the piece White wanted to chase.", "tal@39"], "Qxd3",
    ["e6", "Solid. Next comes ...c5.", "tal@39"]] },

  { id: "ex-simple", group: "Exchange", name: "Simple setup", moves: [...exchange, "Nf3",
    ["Nc6", "Knights before bishops. Your next moves are nearly automatic.", "ten@74"], "Be2",
    ["Nf6", "With no pawn on e5, this knight gets its natural square.", "eight@227"], "O-O",
    ["Bf5", "Bishop out before ...e6. Choose g4 when there's something to pin; with a bishop on e2 there isn't.", "ten@92"], "Bf4",
    ["e6", "Now close the chain and open the dark bishop.", "ten@92"], "Re1",
    ["Be7", "e7 or d6 are both fine. Castle next.", "ten@110"], "Nbd2",
    ["O-O", "Fully developed. Look to play on the queenside.", "ten@110"]] },
  { id: "ex-bd3", group: "Exchange", name: "4.Bd3 main line", moves: [...exchange, "Bd3",
    ["Nc6", "Develop and hit d4.", "crush@342"], "c3",
    ["Nf6", "Both knights out, same as the simple setup.", "ten@74"], "Bf4",
    ["Bg4", "Bishop out before ...e6. White's bishop on d3 covers f5, so g4 is the square.", "eight@227"], "Qb3",
    ["Qd7", "Covers b7 and keeps developing. This is the standard reply."]] },
  { id: "ex-fianchetto", group: "Exchange", name: "Gotham's fianchetto", moves: [...exchange, "Nf3",
    ["g6", "Levy's favorite alternative: the bishop goes to g7 and stares at d4.", "crush@454"], "Bd3",
    ["Bg7", "Later, ...f6 and ...e5 can give you a huge center.", "crush@1657"], "O-O",
    ["Nf6", "Develop and prepare to castle.", "crush@1595"], "Re1",
    ["O-O", "King safe. Ideas: ...Bf5 to trade light bishops, or the ...e5 break.", "crush@1595"]] },
  { id: "pan-e6", group: "Panov", name: "Solid ...e6", moves: [...exchange, "c4",
    ["Nf6", "Against c4, bring out the king's knight first. Don't take: White recaptures and develops for free.", "eight@259"], "Nc3",
    ["e6", "Back up d5 so you always recapture with a pawn.", "ten@142"], "Nf3",
    ["Be7", "Simple development, ready to castle."], "Bd3",
    ["dxc4", "Wait for the bishop to move, then take, so it has to move a second time.", "ten@163"], "Bxc4",
    ["O-O", "Castle, then play against the isolated d-pawn.", "ten@163"], "O-O",
    ["b6", "Next is ...Bb7 with a solid structure.", "ten@163"]] },
  { id: "pan-g6", group: "Panov", name: "Active ...g6", moves: [...exchange, "c4", "Nf6", "Nc3",
    ["g6", "The fianchetto version. You may give up d5 for quick development.", "crush@454"], "Qb3",
    ["Bg7", "Let White take. Your pieces come out fast.", "crush@454"], "cxd5",
    ["O-O", "The d5 pawn is weak and can be rounded up later.", "crush@454"]] },

  { id: "cl-tart", group: "Classical", name: "Tartakower", moves: [...classical,
    ["Nf6", "Challenge the knight right away. Levy calls this the easy way to meet the Classical.", "crush@597"], "Nxf6+",
    ["exf6", "Take with the e-pawn. The doubled pawns shield your king and keep White's knight out.", "crush@612"], "Nf3",
    ["Bd6", "Bishop out, then castle.", "crush@612"], "Bd3",
    ["O-O", "King safe behind a sturdy wall.", "crush@612"], "O-O",
    ["Re8", "Fight for the open e-file. It also clears f8.", "crush@634"], "Be3",
    ["Nd7", "This knight is going to f8.", "crush@634"], "c4",
    ["Nf8", "It guards h7 permanently, so getting mated there is off the table.", "crush@644"]] },
  { id: "cl-ng3", group: "Classical", name: "4...Nf6 5.Ng3 retreat", moves: [...classical, "Nf6", "Ng3",
    ["h5", "Levy's aggressive answer to the retreat: threaten ...h4 and kick the knight again.", "ten@254"]] },
  { id: "cl-bronstein", group: "Classical", name: "Bronstein-Larsen", moves: [...classical, "Nf6", "Nxf6+",
    ["gxf6", "The wild option: an open g-file and queenside castling, in return for a looser structure.", "ten@234"]] },
  { id: "cl-bf5", group: "Classical", name: "4...Bf5 main line", moves: [...classical,
    ["Bf5", "The classical main line: hit the knight with the bishop.", "ten@270"], "Ng3",
    ["Bg6", "The knight came back, so step back too.", "ten@270"], "h4",
    ["h6", "Give the bishop an escape square, or it gets trapped.", "eight@308"], "h5",
    ["Bh7", "Tucked away safely.", "crush@725"], "Nf3",
    ["Nd7", "Covers e5 and supports ...Ngf6.", "crush@725"], "Bd3",
    ["Bxd3", "Trade off the light bishops.", "crush@725"], "Qxd3",
    ["e6", "Solid and ready to finish developing.", "crush@725"]] },
  { id: "cl-bdg", group: "Classical", name: "Blackmar-Diemer style gambit", moves: [...start, "Nc3", dxe4, "f3",
    ["e3", "Give the pawn back and leave White's f3 pawn looking silly. White wanted you to take and speed up the attack.", "ten@186"], "Bxe3",
    ["Nf6", "Carry on with natural development.", "ten@199"]] },

  { id: "fan-g6", group: "Fantasy", name: "3.f3 g6 and ...Qxb2", moves: [...start, "f3",
    ["g6", "Don't hand White a big center by taking. Fianchetto and chip away.", "crush@772"], "Nc3",
    ["Bg7", "Aim at d4.", "crush@772"], "Be3",
    ["Qb6", "The bishop left b2 behind, so go after it.", "crush@772"], "Qd2",
    ["Qxb2", "Looks scary, but the queen can get out.", "crush@789"], "Rb1",
    ["Qa3", "Out safely with an extra pawn.", "crush@789"]] },
  { id: "fan-e5", group: "Fantasy", name: "Open: 3...dxe4 4...e5", moves: [...start, "f3",
    ["dxe4", "The open approach: take, then hit back at once.", "ten@341"], "fxe4",
    ["e5", "The point. If White takes, your queen comes to h4 with check.", "ten@341"], "Nf3",
    ["Bg4", "Pin the knight that guards d4. From the line list in the video description.", "fantasy@0"], "Bc4",
    ["Nd7", "Holds e5 and develops.", "fantasy@0"], "O-O",
    ["Ngf6", "Develop with an attack on e4.", "fantasy@0"], "c3",
    ["Bd6", "Ready to castle.", "fantasy@0"]] },
  { id: "fan-trap", group: "Fantasy", name: "Punish 5.dxe5", moves: [...start, "f3", "dxe4", "fxe4", "e5", "dxe5",
    ["Qh4+", "Don't trade queens. This check is why ...e5 works.", "ten@341"], "g3",
    ["Qxe4+", "Forks the king and the h1 rook.", "ten@341"], "Qe2",
    ["Qxh1", "A whole rook up."]] },
  { id: "two-knights", group: "Two Knights", name: "2.Nf3 and 3.Nc3", moves: ["e4", c6, "Nf3",
    ["d5", "The same center push, whatever White plays on move two.", "eight@64"], "Nc3",
    ["Bg4", "Pin the knight, just like in the Advance.", "crush@863"], "h3",
    ["Bxf3", "Attacked, so trade.", "crush@863"], "Qxf3",
    ["e6", "Put your pawns on light squares now that the light bishop is gone. Slightly passive, very solid.", "crush@885"]] },
].map(l => ({ ...l, moves: l.moves.map(m => typeof m === "string" ? { san: m } : { san: m[0], note: m[1], src: m[2] }) }));

export const positionKey = fen => fen.split(" ").slice(0, 3).join(" ");

// Position -> { san: {san, note, src, lines:[ids]} }. Keyed by position so transpositions share notes.
export function buildBook(Chess) {
  const book = new Map();
  for (const line of LINES) {
    const g = new Chess();
    for (const m of line.moves) {
      const k = positionKey(g.fen());
      if (!book.has(k)) book.set(k, {});
      const e = book.get(k)[m.san] ??= { san: m.san, lines: [] };
      e.note ??= m.note; e.src ??= m.note && m.src;
      e.lines.push(line.id);
      g.move(m.san);
    }
  }
  return book;
}

export function sourceLink(ref) {
  const [k, t] = ref.split("@"), s = SOURCES[k];
  return { ...s, url: `https://www.youtube.com/watch?v=${s.id}&t=${t}s`, time: `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}` };
}
