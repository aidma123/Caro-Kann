# Caro-Kann trainer

Practice the Caro-Kann (as Black), the London System (as White) and the King's Indian (as Black), using lines taught by GothamChess and ChessPage1. You can also play a regular game against Stockfish. Book moves are labeled as book. For anything else, Stockfish tells you where it ranked among **every legal move** (for example "#2 of 31, 0.07 pawns behind the best move").

## Run it

```
npm start
```

Then open http://localhost:8000. There is nothing to install or build (`npm start` just runs Python's web server). It needs a server because browsers block the engine on `file://` pages. Any static host, such as GitHub Pages, also works.

### One-file version

`index.svg` is the whole trainer in one file, engine included. Open it in a browser, from disk or from any web host. GitHub's file viewer shows SVGs as still pictures, so it won't play there. After changing the source, rebuild it with `npm run build:svg`.

## How it works

- **Drill:** pick an opening in the top tabs, then one of its lines (44 in all), or let it surprise you. Your opponent follows the book; you find the replies. Coaching notes link to the moment in the video.
- **Arrows:** green arrows show your next two moves in the current line, the second one gray. Turn them off to test yourself; runs with them on don't count toward learning a line.
- **Ratings:** next to the rank, each non-book move is rated Brilliant, Great, Best, Excellent, Good, Tricky, Forced, Inaccuracy, Miss, Mistake or Blunder, based on how much winning chance it gives up. Brilliant means a sacrifice that is at least nearly the best move; Great means the only good move; Miss means not punishing the opponent's mistake (in reviews); Tricky follows chess.com's wording, a Good move or Inaccuracy that puts your opponent in a hard spot, which we take to mean a free-looking capture that loses, or only one good reply that isn't obvious. These are our own rules (`js/rating.js`), so they won't always match chess.com.
- **Quiz:** no arrows and one try per move, on one opening or all three. "Single moves" asks ten random positions; "Full line" has you play one whole line from memory, and a perfect run counts toward learning it. Both end with your score and what to practice.
- **Regular game:** the Play tab is a full game against Stockfish as White, Black or random. It starts with a named opening so games vary, and every move of yours is rated. An unfinished game is kept while you drill.
- **Game review:** paste a PGN, open a `.pgn` file, or review the game you just played. Both players' moves are rated, with accuracy scores, a count of each rating, a rough Elo estimate, a move-by-move list, a graph of who was winning, and an arrow for the best move. It checks two top moves per position instead of every move, to keep it quick. Accuracy uses Lichess's full formula, on this trainer's own (shallower) engine scores. Only the first game in a file is read, and it must start from the normal position.
- **Named openings:** a move that leads into any of 3,800 named openings is a book move too, even if it isn't in one of the drill lines. The list is Lichess's, not chess.com's, which isn't openly available.
- **Off book:** you still get your ranking, then choose to try again or play on against Stockfish.
- **Opponent Elo:** the slider goes from 400 to 3150 in steps of 50, then full strength. From 1320 up it is Stockfish's own Elo limit; below that we add random misjudgments, so treat those numbers as rough.
- **Record:** first tries outside the book only. Three clean runs mark a line as learned. Progress is saved in your browser.
- Pawns always promote to a queen.

## Where the book comes from

`js/book.js` holds the lines, notes and sources. They come from the transcripts of eight videos, plus the move lists published in the descriptions of four GothamChess videos. Notes are paraphrased. Some connecting moves are standard theory, notes without a video link are ours, and the ChessPage1 game lines are reconstructed from narration.

The videos and engine sometimes disagree. Book moves are not ranked, but the app says so when Stockfish likes another move at least 0.3 pawns more; `npm test -- --engine` lists them all. The biggest gaps are 3...dxe4 4.f3 **e3**, the Bronstein-Larsen **5...gxf6**, and **9...b6** in the Panov.

`js/openings-data.js` holds the named openings, from [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings). `tools/build-openings.mjs` rebuilds it and leaves out named blunders.

## Tests

```
npm test                 # every line is legal and annotated
npm test -- --engine     # also rank every book move with Stockfish (a minute or two)
npm test -- --engine london   # just one opening: caro, london or kid
```

## Licenses

- `vendor/stockfish`: Stockfish 19 lite from [stockfish.js](https://github.com/nmrugg/stockfish.js), GPL-3.0
- `vendor/chess.js`: BSD-2-Clause
- `js/openings-data.js`: Lichess's opening names, CC0
- `assets/pieces.svg`: Staunty pieces by sadsnake1, CC BY-NC-SA 4.0 (non-commercial use only)

The interface is modeled on [En Croissant](https://encroissant.org); no code from it is used.

Not affiliated with GothamChess, ChessPage1 or En Croissant.
