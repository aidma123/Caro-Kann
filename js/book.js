// Opening book, built from GothamChess and ChessPage1 videos.
// Each line is a list of moves: "san" or ["san", "coaching note", "source@seconds"].
// Notes are paraphrased; a note with no source is general opening knowledge.
// `moves` is what gets drilled, so end each line on a move by the side you play.

export const OPENINGS = {
  caro: { name: "Caro-Kann", side: "b", tip: "The Caro-Kann comes down to one question: does White push, take or protect the e-pawn?" },
  london: { name: "London System", side: "w", tip: "Build the pyramid: pawns on c3, d4 and e3, bishops on f4 and d3, knights on f3 and d2. Then jump into e5." },
  kid: { name: "King's Indian", side: "b", tip: "Castle behind the g7 bishop first. Then hit the center with ...e5 and attack the king with your f-pawn." },
};

export const SOURCES = {
  crush: { by: "GothamChess", title: "How to CRUSH with the Caro-Kann!", id: "ebfzL_GwiIE" },
  ten: { by: "GothamChess", title: "Learn the Caro-Kann Defense | 10-Minute Chess Openings", id: "rmbU97iftC8" },
  fantasy: { by: "GothamChess", title: "1 Pawn Crushes The Caro-Kann...", id: "z_Q4LaR_ZVY" },
  tal: { by: "GothamChess", title: "CRUSH The Caro-Kann with WGM Nemo Zhou", id: "3gJHE7elWk4" },
  eight: { by: "ChessPage1", title: "Learn the Caro-Kann in 8 Minutes", id: "0p_881Nwoo4" },
  london: { by: "GothamChess", title: "How to WIN with the London System!", id: "ECMMct_jnEM" },
  pyramid: { by: "ChessPage1", title: "London System: One Opening against anything", id: "dksvHyyI_Vo" },
  indian: { by: "GothamChess", title: "Learn the King's Indian Setup | 10-Minute Chess Openings", id: "kK0cq6UBt1Y" },
  only: { by: "ChessPage1", title: "The ONLY Opening you need as Black", id: "5XyayUs6J1M" },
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

/* ---------- London System (you play White) ---------- */
const lonD4 = ["d4", "Queen's pawn first. The same setup works against almost anything Black does.", "london@31"];
const lonBf4 = ["Bf4", "The London bishop. Get it out before e3 locks it in.", "london@64"];
const lonE3 = ["e3", "One side of the pawn pyramid. The bishop is already outside it.", "london@96"];
const lonNf3 = ["Nf3", "Develop and add a guard to e5, the square you want for a knight.", "pyramid@64"];
const lonNd2 = ["Nbd2", "The second knight supports f3 and e4, and it clears the back rank for your rook.", "pyramid@64"];
const lonC3 = ["c3", "The pyramid is complete, and d4 is rock solid. When Black plays ...c5, think c3.", "london@273"];
const lonBd3 = ["Bd3", "The bishop aims at h7, where Black's king usually ends up.", "pyramid@64"];
const lonNe5 = ["Ne5", "The key idea: plant the knight on e5, well protected, and open the queen's path to h5.", "pyramid@97"];
const lonDxe5 = ["dxe5", "Recapture with the pawn. It kicks the f6 knight away from the king's defense.", "london@225"];
const lonQh5 = ["Qh5", "Queen and bishop now point at h7. That is a mate threat.", "pyramid@112"];
const lon = [lonD4, "d5", lonBf4, "Nf6", lonE3];

/* ---------- King's Indian (you play Black) ---------- */
const kNf6 = ["Nf6", "Against anything but e4, start with the knight.", "only@144"];
const kG6 = ["g6", "Make room for the bishop on g7.", "only@144"];
const kBg7 = ["Bg7", "The King's Indian bishop: it guards your king and stares down the long diagonal.", "only@144"];
const kD6 = ["d6", "White has played e4, so stop e5 from chasing your knight.", "only@49"];
const kOO = ["O-O", "Mission one done: your king is safe in its castle.", "only@144"];
const kE5 = ["e5", "Hit the center. Close it first and your kingside attack comes next.", "only@168"];
const pD6 = ["d6", "Against 1.e4 play this first. If you start with ...Nf6, White pushes e5 and chases you.", "indian@250"];
const kid = ["d4", kNf6, "c4", kG6, "Nc3", kBg7, "e4", kD6, "Nf3", kOO, "Be2"];
const pirc = ["e4", pD6, "d4", ["Nf6", "Now it's safe to develop, and you hit e4.", "only@66"], "Nc3", kG6];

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
  { id: "fan-doubled", group: "Fantasy", name: "5.dxe5 queen trade, doubled pawns", moves: [...start, "f3", "dxe4", "fxe4", "e5", "dxe5",
    ["Qxd1+", "The quiet way: White is left with doubled e-pawns and can't castle. ...Qh4+ is stronger, so play this only if you want a calm game."], "Kxd1",
    ["Be6", "Get the bishop out and stop White from using c4."], "Nf3",
    ["Nd7", "Attack the front doubled pawn, and clear the way to castle long."], "Bf4",
    ["O-O-O", "Your king is safe, and your rook lines up with White's king on d1."], "Nbd2",
    ["f6", "Hit the doubled pawns. If White takes, recapture with the knight and go after the e4 pawn."]] },
  { id: "two-knights", group: "Two Knights", name: "2.Nf3 and 3.Nc3", moves: ["e4", c6, "Nf3",
    ["d5", "The same center push, whatever White plays on move two.", "eight@64"], "Nc3",
    ["Bg4", "Pin the knight, just like in the Advance.", "crush@863"], "h3",
    ["Bxf3", "Attacked, so trade.", "crush@863"], "Qxf3",
    ["e6", "Put your pawns on light squares now that the light bishop is gone. Slightly passive, very solid.", "crush@885"]] },

  { opening: "london", id: "lon-pyramid", group: "Main plans", name: "Pyramid and Ne5 attack", moves: [...lon, "e6", lonNf3, "Nc6", lonNd2, "Be7", lonC3, "O-O", lonBd3, "b6", lonNe5, "Nxe5", lonDxe5, "Nd7", lonQh5, "g6",
    ["Qh6", "Settle in next to the king. Black can't easily chase the queen away.", "pyramid@232"]] },
  { opening: "london", id: "lon-c5", group: "Main plans", name: "Against ...c5 and ...f5", moves: [...lon, "c5", lonNf3, "Nc6", lonNd2, "e6", lonC3, "Be7", lonBd3, "O-O", lonNe5, "Nxe5", lonDxe5, "Nd7", lonQh5, "f5",
    ["g4", "Attack the pawn that just blocked your bishop. From the line list in the video description.", "london@0"], "g6",
    ["Qh6", "Keep the queen close to the king.", "london@0"]] },
  { opening: "london", id: "lon-c4", group: "Main plans", name: "Black pushes ...c4", moves: [...lon, "c5", lonNf3, "Nc6", lonNd2, "e6", lonC3, "Be7", lonBd3, "c4",
    ["Bc2", "Just drop back one square. The bishop keeps its view of the kingside.", "pyramid@81"]] },
  { opening: "london", id: "lon-qb6", group: "Black hits back", name: "...Qb6 against b2", moves: [...lon, "c5",
    ["c3", "Say it with Levy: c5, c3. It backs up d4 and gives your queen a path to b3.", "london@273"], "Nc6",
    ["Nd2", "Before Nf3. With the knight off b1, your rook can't get trapped later.", "london@503"], "Qb6",
    ["Qb3", "Protect b2 and offer a queen trade. If Black takes, your a-file opens.", "london@455"], "c4",
    ["Qc2", "Slide away. Black's center is overextended, and e4 is coming.", "london@472"]] },
  { opening: "london", id: "lon-c5-bf5", group: "Black hits back", name: "...c5 with ...Bf5", moves: [...lon, "c5", lonNf3, "Nc6", lonNd2, "Bf5",
    ["dxc5", "The bishop left the queenside, so grab the pawn. From the line list in the video description.", "london@0"], "e6",
    ["Bb5", "Pin the knight before Black wins the pawn back."], "Bxc5",
    ["Nd4", "Hits the f5 bishop and piles up on the pinned c6 knight."]] },
  { opening: "london", id: "lon-early-queen", group: "Black hits back", name: "Early queen grabs b2", moves: [...lon, "c5", lonNf3, "Qb6",
    ["Nc3", "Leave b2 hanging on purpose. From the line list in the video description.", "london@0"], "Qxb2",
    ["Nb5", "The point: Nc7+ is coming, forking the king and rook, and the queen is far from home."]] },
  { opening: "london", id: "lon-bd6", group: "Black hits back", name: "...Bd6 offers a trade", moves: [lonD4, "d5", lonBf4, "e6", lonE3, "Bd6",
    ["Bg3", "Don't take on d6: you'd lose your grip on e5. Rock back and let Black take.", "london@681"], "Bxg3",
    ["hxg3", "Now your h-file is open, pointing at Black's king.", "london@696"], "Nf6", lonNf3, "O-O", lonNd2, "Nbd7", lonC3, "c5", lonBd3] },
  { opening: "london", id: "lon-bf5-c4", group: "Black hits back", name: "...Bf5, switch to c4", moves: [...lon, "Bf5",
    ["c4", "The light bishop left the queenside, so change plans and go after b7.", "london@583"], "e6",
    ["Nc3", "Develop with more pressure on d5.", "london@599"], "Bb4",
    ["Qb3", "Hits the bishop on b4 and the b7 pawn behind it.", "london@599"]] },
  { opening: "london", id: "lon-bf5-bd3", group: "Black hits back", name: "...Bf5, trade bishops", moves: [...lon, "Bf5",
    ["Bd3", "ChessPage1's simple answer: challenge the bishop, and let Black do the taking.", "pyramid@165"], "Bxd3",
    ["Qxd3", "Recapture with the queen. The threat on that diagonal is gone.", "pyramid@165"]] },
  { opening: "london", id: "lon-bb4", group: "Black hits back", name: "...Bb4 pin", moves: [...lon, "e6", lonNf3, "Nc6", lonNd2, "Bb4",
    ["c3", "You wanted this move anyway, and now it wins time against the bishop.", "pyramid@195"], "Bd6",
    ["Bg3", "Same rule as always: don't trade on d6, rock back.", "london@681"], "O-O", lonBd3] },
  { opening: "london", id: "lon-dxc5", group: "Black hits back", name: "4.dxc5 trap", moves: [...lon, "c5",
    ["dxc5", "The greedy option. You can often hold on to this pawn.", "london@291"], "e6",
    ["b4", "Protect it.", "london@308"], "a5",
    ["c3", "Hold the chain together.", "london@308"], "b6",
    ["Bxb8", "The trap. Remove the knight that guards d7 and c6.", "london@324"], "Rxb8",
    ["Bb5+", "Check first, then push the c-pawn. It's very hard to stop.", "london@324"]] },
  { opening: "london", id: "lon-kid", group: "Against ...g6", name: "King's Indian: castle long", moves: [lonD4, "Nf6", lonBf4, "g6",
    ["Nc3", "Drop the pyramid here. Levy's favorite plan is Qd2, Bh6 and castling long.", "london@808"], "Bg7",
    ["e4", "Black allowed it, so take the whole center.", "london@823"], "d6",
    ["Qd2", "Line up with the bishop, ready for Bh6.", "london@823"], "O-O",
    ["O-O-O", "Opposite sides. Your kingside pawns are now free to attack.", "london@823"], "Nbd7",
    ["Bh6", "Trade off the bishop that guards Black's king. Then h4 and h5.", "london@840"]] },
  { opening: "london", id: "lon-g6-d5", group: "Against ...g6", name: "...g6 with ...d5", moves: [lonD4, "Nf6", lonBf4, "g6", "Nc3", "d5",
    ["Qd2", "Same battery, heading for h6.", "london@840"], "Bg7",
    ["Bh6", "Trade the key defender.", "london@840"], "Bxh6",
    ["Qxh6", "Now Black can't castle short.", "london@840"]] },

  { opening: "kid", id: "kid-main", group: "Against d4", name: "Nakamura's kingside attack", moves: [...kid, kE5, "O-O",
    ["Nc6", "The aggressive square. It invites d5, and that's fine.", "only@228"], "d5",
    ["Ne7", "The knight swings toward your kingside attack.", "only@245"], "Ne1",
    ["Nd7", "Clear the way for the f-pawn.", "only@261"], "f3",
    ["f5", "Here it comes. The center is closed, so the attack is on.", "only@261"], "Be3",
    ["f4", "Push with gain of time on the bishop.", "only@277"], "Bf2",
    ["g5", "The pawn storm rolls toward White's king.", "only@277"]] },
  { opening: "kid", id: "kid-exchange", group: "Against d4", name: "White grabs e5", moves: [...kid, kE5, "dxe5",
    ["dxe5", "Take back.", "only@197"], "Qxd8",
    ["Rxd8", "Queens are off, and your rook takes the open file.", "only@197"], "Nxe5",
    ["Nxe4", "You're not down a pawn after all.", "only@213"], "Nxe4",
    ["Bxe5", "The g7 bishop collects the knight. Material is even.", "only@213"]] },
  { opening: "kid", id: "kid-bg4", group: "Against d4", name: "...Bg4 and ...Nfd7", moves: [...kid,
    ["Bg4", "Get this bishop out before a knight blocks it.", "only@115"], "Be3",
    ["Nfd7", "Slide back to unleash the g7 bishop and free your f-pawn.", "indian@404"], "O-O",
    ["Nc6", "Big pressure on d4. You're looking for ...e5 and ...f5.", "indian@404"]] },
  { opening: "kid", id: "kid-h3", group: "Against d4", name: "Early h3, use ...b6", moves: ["d4", kNf6, "Nf3", kG6, "h3", kBg7, "e3", kOO, "Be2",
    ["b6", "h3 took g4 away from your bishop, so send it to b7.", "only@130"], "O-O",
    ["Bb7", "A great diagonal instead.", "only@130"]] },
  { opening: "kid", id: "kid-london", group: "Against d4", name: "Against the London", moves: ["d4", kNf6, "Bf4", kG6, "e3", kBg7, "Nf3", kOO, "Be2",
    ["d6", "Take e5 away from White's knight and bishop.", "indian@352"], "O-O",
    ["Nbd7", "The easier knight square: it can't be chased, and it supports ...e5 and ...c5.", "only@97"]] },
  { opening: "kid", id: "kid-pirc", group: "Against e4", name: "Quiet setup", moves: [...pirc, "Nf3", kBg7, "Be2", kOO, "O-O",
    ["Bg4", "Bishop out first, ready to trade for the knight.", "indian@336"], "h3",
    ["Bxf3", "Attacked, so take.", "indian@336"], "Bxf3",
    ["Nc6", "Hit d4.", "indian@336"], "Be3",
    ["e5", "Now challenge the center.", "indian@336"]] },
  { opening: "kid", id: "kid-e5", group: "Against e4", name: "Early e5 push", moves: ["e4", pD6, "d4", "Nf6", "e5",
    ["dxe5", "If White pushes, always take.", "indian@336"], "dxe5",
    ["Qxd1+", "Trade queens and White can no longer castle.", "only@66"], "Kxd1",
    ["Ng4", "Double attack on f2 and e5."]] },
  { opening: "kid", id: "kid-austrian", group: "Against e4", name: "Austrian Attack, f4", moves: [...pirc, "f4", kBg7, "Nf3",
    ["c5", "Levy warns that you need a weapon here. This is a well-known one: strike the center at once."], "dxc5",
    ["Qa5", "Pins the c3 knight and eyes c5."], "Bd3",
    ["Qxc5", "Pawn back, and White's king is stuck in the center for now."]] },
  { opening: "kid", id: "kid-150", group: "Against e4", name: "Be3 and Qd2", moves: [...pirc, "Be3",
    ["c6", "White wants Bh6 and long castling. Delay your own castling and prepare ...b5.", "indian@298"], "Qd2",
    ["b5", "Start your queenside attack before White's king even gets there.", "indian@298"]] },
].map(l => ({ opening: "caro", ...l, moves: l.moves.map(m => typeof m === "string" ? { san: m } : { san: m[0], note: m[1], src: m[2] }) }));

export const positionKey = fen => fen.split(" ").slice(0, 3).join(" ");

// Position -> { san: {san, note, src, lines:[ids]} }. Keyed by position so transpositions share notes.
export function buildBook(Chess, lines = LINES) {
  const book = new Map();
  for (const line of lines) {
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
