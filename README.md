# Caro-Kann trainer

Play Black against the lines taught by GothamChess and ChessPage1. After each move, Stockfish tells you where it ranked among **every legal move** (for example "#2 of 31, 0.07 pawns behind the best move").

## Run it

```
npm start
```

Then open http://localhost:8000. There is nothing to install or build (`npm start` just runs Python's web server). It needs a server because browsers block the engine on `file://` pages. Any static host, such as GitHub Pages, also works.

## How it works

- **Drill:** pick one of 21 lines or let it surprise you. White follows the book; you find Black's moves. Coaching notes link to the moment in the video.
- **Ratings:** next to the rank, each move is rated Brilliant, Great, Best, Excellent, Good, Inaccuracy, Mistake or Blunder, based on how much winning chance it gives up. Brilliant means a sound sacrifice; Great means the only move that holds. These are our own rules (`js/rating.js`), so they won't always match chess.com.
- **Off book:** you still get your ranking, then choose to try again or play on against Stockfish.
- **Record:** first tries only. Three clean runs mark a line as learned. Progress is saved in your browser.
- Pawns always promote to a queen.

## Where the book comes from

`js/book.js` holds the lines, notes and sources. They come from the transcripts of four videos (two per channel), plus the move lists published in the descriptions of three GothamChess videos. Notes are paraphrased. Some connecting moves are standard theory, and the ChessPage1 game lines are reconstructed from narration.

The videos and engine sometimes disagree. The app says so when a book move costs more than 0.4 pawns. The biggest gaps are 3...dxe4 4.f3 **e3**, the Bronstein-Larsen **5...gxf6**, and **9...b6** in the Panov.

## Tests

```
npm test                 # every line is legal and annotated
npm test -- --engine     # also rank every book move with Stockfish (about a minute)
```

## Licenses

- `vendor/stockfish`: Stockfish 19 lite from [stockfish.js](https://github.com/nmrugg/stockfish.js), GPL-3.0
- `vendor/chess.js`: BSD-2-Clause
- `assets/pieces.svg`: Cburnett pieces, CC BY-SA 3.0

Not affiliated with GothamChess or ChessPage1.
