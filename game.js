const BOARD_SIZE = 8;
const HUMAN = 'black';
const AI = 'red';

let board = [];
let currentPlayer = HUMAN;
let selected = null; // {r, c}
let legalDestinations = []; // [{to:{r,c}, captured:{r,c}|null}]
let forcedPiece = null; // {r,c} when mid multi-jump
let gameOver = false;

const boardEl = document.getElementById('board');
const statusEl = document.getElementById('status');
document.getElementById('newGame').addEventListener('click', startGame);
document.getElementById('colorToggle').addEventListener('change', (e) => {
  document.body.classList.toggle('alt-colors', e.target.checked);
});

function isDark(r, c) {
  return (r + c) % 2 === 1;
}

function inBounds(r, c) {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
}

function startGame() {
  board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!isDark(r, c)) continue;
      if (r < 3) board[r][c] = { color: HUMAN, king: false };
      else if (r > 4) board[r][c] = { color: AI, king: false };
    }
  }
  currentPlayer = HUMAN;
  selected = null;
  legalDestinations = [];
  forcedPiece = null;
  gameOver = false;
  statusEl.textContent = 'Your turn (black)';
  render();
}

function directionsFor(piece) {
  if (piece.king) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  return piece.color === HUMAN ? [[1, -1], [1, 1]] : [[-1, -1], [-1, 1]];
}

function getMovesForPiece(r, c) {
  const piece = board[r][c];
  const simples = [];
  const captures = [];
  if (!piece) return { simples, captures };
  for (const [dr, dc] of directionsFor(piece)) {
    const nr = r + dr, nc = c + dc;
    if (inBounds(nr, nc) && !board[nr][nc]) {
      simples.push({ to: { r: nr, c: nc }, captured: null });
    }
    const jr = r + dr * 2, jc = c + dc * 2;
    if (inBounds(jr, jc) && !board[jr][jc] && inBounds(nr, nc) &&
        board[nr][nc] && board[nr][nc].color !== piece.color) {
      captures.push({ to: { r: jr, c: jc }, captured: { r: nr, c: nc } });
    }
  }
  return { simples, captures };
}

function hasAnyCapture(color) {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const p = board[r][c];
      if (p && p.color === color && getMovesForPiece(r, c).captures.length) return true;
    }
  }
  return false;
}

function allLegalMoves(color) {
  const mustCapture = hasAnyCapture(color);
  const moves = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const p = board[r][c];
      if (!p || p.color !== color) continue;
      const { simples, captures } = getMovesForPiece(r, c);
      const options = mustCapture ? captures : simples;
      for (const m of options) moves.push({ from: { r, c }, ...m });
    }
  }
  return moves;
}

function maybePromote(r, c) {
  const p = board[r][c];
  if (!p) return false;
  const shouldKing = (p.color === HUMAN && r === BOARD_SIZE - 1) ||
                      (p.color === AI && r === 0);
  if (shouldKing && !p.king) {
    p.king = true;
    return true;
  }
  return false;
}

function applyMove(from, to, captured) {
  const piece = board[from.r][from.c];
  board[from.r][from.c] = null;
  board[to.r][to.c] = piece;
  if (captured) board[captured.r][captured.c] = null;
  const promoted = maybePromote(to.r, to.c);
  return promoted;
}

function checkGameOver() {
  const humanPieces = board.flat().some(p => p && p.color === HUMAN);
  const aiPieces = board.flat().some(p => p && p.color === AI);
  if (!humanPieces || !allLegalMoves(HUMAN).length) {
    if (currentPlayer === HUMAN) {
      statusEl.textContent = 'Red wins!';
      gameOver = true;
      return true;
    }
  }
  if (!aiPieces || !allLegalMoves(AI).length) {
    if (currentPlayer === AI) {
      statusEl.textContent = 'Black wins!';
      gameOver = true;
      return true;
    }
  }
  return false;
}

function endTurn() {
  selected = null;
  legalDestinations = [];
  forcedPiece = null;
  currentPlayer = currentPlayer === HUMAN ? AI : HUMAN;
  if (checkGameOver()) {
    render();
    return;
  }
  statusEl.textContent = currentPlayer === HUMAN ? 'Your turn (black)' : "Red is thinking...";
  render();
  if (currentPlayer === AI) {
    setTimeout(aiTurn, 500);
  }
}

function selectSquare(r, c) {
  if (gameOver || currentPlayer !== HUMAN) return;
  const p = board[r][c];

  // Clicking a legal destination moves the currently selected piece.
  if (selected) {
    const dest = legalDestinations.find(m => m.to.r === r && m.to.c === c);
    if (dest) {
      const promoted = applyMove(selected, dest.to, dest.captured);
      if (dest.captured && !promoted) {
        const further = getMovesForPiece(dest.to.r, dest.to.c).captures;
        if (further.length) {
          selected = { r: dest.to.r, c: dest.to.c };
          legalDestinations = further;
          forcedPiece = selected;
          render();
          return;
        }
      }
      endTurn();
      return;
    }
    if (forcedPiece) {
      // Mid multi-jump: must continue with the same piece.
      render();
      return;
    }
  }

  if (!p || p.color !== HUMAN) {
    selected = null;
    legalDestinations = [];
    render();
    return;
  }

  const mustCapture = hasAnyCapture(HUMAN);
  const { simples, captures } = getMovesForPiece(r, c);
  const options = mustCapture ? captures : simples;
  if (!options.length) {
    selected = null;
    legalDestinations = [];
    render();
    return;
  }
  selected = { r, c };
  legalDestinations = options;
  render();
}

function aiTurn() {
  if (gameOver) return;
  let moves = allLegalMoves(AI);
  if (!moves.length) {
    endTurn();
    return;
  }
  let move = moves[Math.floor(Math.random() * moves.length)];
  let promoted = applyMove(move.from, move.to, move.captured);
  render();

  if (move.captured && !promoted) {
    const chain = () => {
      const further = getMovesForPiece(move.to.r, move.to.c).captures;
      if (!further.length) {
        endTurn();
        return;
      }
      const next = further[Math.floor(Math.random() * further.length)];
      const promotedNow = applyMove(move.to, next.to, next.captured);
      move = next;
      render();
      if (next.captured && !promotedNow) {
        setTimeout(chain, 400);
      } else {
        setTimeout(endTurn, 300);
      }
    };
    setTimeout(chain, 400);
  } else {
    setTimeout(endTurn, 300);
  }
}

function render() {
  boardEl.innerHTML = '';
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const sq = document.createElement('div');
      sq.className = 'square ' + (isDark(r, c) ? 'dark' : 'light');
      if (selected && selected.r === r && selected.c === c) sq.classList.add('selected');
      if (legalDestinations.some(m => m.to.r === r && m.to.c === c)) sq.classList.add('legal-move');
      sq.addEventListener('click', () => selectSquare(r, c));

      const piece = board[r][c];
      if (piece) {
        const pieceEl = document.createElement('div');
        pieceEl.className = 'piece ' + piece.color + (piece.king ? ' king' : '');
        sq.appendChild(pieceEl);
      }
      boardEl.appendChild(sq);
    }
  }
}

startGame();
