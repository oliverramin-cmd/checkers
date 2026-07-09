# Checkers

A simple, dependency-free checkers game that runs entirely in the browser. Play as black against a basic AI opponent (red).

## How to play

Open `index.html` in any browser — no build step or install required.

- Click a black piece to see its legal moves highlighted.
- Click a highlighted square to move there.
- Captures are mandatory: if any of your pieces can jump an opponent piece, only jump moves are allowed.
- Chain (multi-jump) captures continue automatically with the same piece as long as another jump is available.
- Reaching the far row kings a piece (marked with a star); kings can move and capture in all four diagonal directions.
- The game ends when a side has no pieces left or no legal moves on its turn.
- Click "New Game" to reset the board.

## Files

- `index.html` — page structure
- `style.css` — board and piece styling
- `game.js` — game state, rules, rendering, and the AI opponent

## AI

The AI opponent follows the same rules engine as the human player (including mandatory captures and multi-jump chaining), then picks randomly among its legal moves. It's a lightweight opponent, not a strong one.
