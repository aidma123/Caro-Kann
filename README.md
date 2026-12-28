# Caro-Kann trainer

Practice the Caro-Kann (as Black), the London System (as White) and the King's Indian (as Black), using lines taught by GothamChess and ChessPage1. Book moves are labeled as book. For anything else, Stockfish tells you where it ranked among **every legal move** (for example "#2 of 31, 0.07 pawns behind the best move").

## Run it

```
npm start
```

Then open http://localhost:8000. There is nothing to install or build (`npm start` just runs Python's web server). It needs a server because browsers block the engine on `file://` pages. Any static host, such as GitHub Pages, also works.

### One-file version

`index.svg` is the whole trainer in one file, engine included. Open it in a browser, from disk or from any web host. GitHub's file viewer shows SVGs as still pictures, so it won't play there. After changing the source, rebuild it with `npm run build:svg`.

## How it works

- **Drill:** pick an opening in the top tabs, then one of its lines (41 in all), or let it surprise you. Your opponent follows the book; you find the replies. Coaching notes link to the moment in the video.
- **Setup arrows:** green arrows show where your pieces go in the current line. Turn them off to test yourself; runs with them on don't count toward learning a line.
- **Ratings:** next to the rank, each non-book move is rated Brilliant, Great, Best, Excellent, Good, Tricky, Forced, Inaccuracy, Miss, Mistake or Blunder, based on how much winning chance it gives up. Brilliant means the engine's top move is also a sacrifice; Great means the only move that holds; Tricky means a second-choice move that baits a losing capture. These are our own rules (`js/rating.js`), so they won't always match chess.com.
- **Off book:** you still get your ranking, then choose to try again or play on against Stockfish.
- **Opponent Elo:** the slider goes from 400 to 3150 in steps of 50, then full strength. From 1320 up it is Stockfish's own Elo limit; below that we add random misjudgments, so treat those numbers as rough.
- **Record:** first tries outside the book only. Three clean runs mark a line as learned. Progress is saved in your browser.
- Pawns always promote to a queen.

## Where the book comes from

`js/book.js` holds the lines, notes and sources. They come from the transcripts of eight videos (four per channel), plus the move lists published in the descriptions of four GothamChess videos. Notes are paraphrased. Some connecting moves are standard theory, notes without a video link are ours, and the ChessPage1 game lines are reconstructed from narration.

The videos and engine sometimes disagree. The app does not flag this, since book moves are not ranked; `npm test -- --engine` lists them. The biggest gaps are 3...dxe4 4.f3 **e3**, the Bronstein-Larsen **5...gxf6**, and **9...b6** in the Panov.

## Tests

```
npm test                 # every line is legal and annotated
npm test -- --engine     # also rank every book move with Stockfish (a minute or two)
npm test -- --engine london   # just one opening: caro, london or kid
```

## Licenses

- `vendor/stockfish`: Stockfish 19 lite from [stockfish.js](https://github.com/nmrugg/stockfish.js), GPL-3.0
- `vendor/chess.js`: BSD-2-Clause
- `assets/pieces.svg`: Staunty pieces by sadsnake1, CC BY-NC-SA 4.0 (non-commercial use only)

The interface is modeled on [En Croissant](https://encroissant.org); no code from it is used.

Not affiliated with GothamChess, ChessPage1 or En Croissant.
