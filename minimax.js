(function (root) {
  const TRAP_BONUS = 3;
  const DEFAULT_GRID = [
    [0, 3, 3, 4],
    [3, 4, 4, 3],
    [2, 4, 5, 2],
    [4, 2, 3, 4],
  ];

  // Fixed move order for deterministic tie-breaking
  const DIRS = [
    { key: 'U', dr: -1, dc: 0, label: 'Up' },
    { key: 'D', dr: 1,  dc: 0, label: 'Down' },
    { key: 'L', dr: 0,  dc: -1, label: 'Left' },
    { key: 'R', dr: 0,  dc: 1, label: 'Right' },
  ];

  function clone2D(arr) {
    return arr.map(row => row.slice());
  }

  function createState(options) {
    const opts = options || {};
    const grid = clone2D(opts.grid || DEFAULT_GRID);
    const rows = grid.length;
    const cols = grid[0].length;
    const row = opts.row !== undefined ? opts.row : 0;
    const col = opts.col !== undefined ? opts.col : 0;

    let burned;
    if (opts.burned) {
      burned = clone2D(opts.burned);
    } else {
      burned = Array.from({ length: rows }, () => Array(cols).fill(false));
      burned[row][col] = true;
    }

    return {
      grid,
      burned,
      row,
      col,
      turn: opts.turn || 'MAX',
      scoreMAX: opts.scoreMAX || 0,
      scoreMIN: opts.scoreMIN || 0,
      lastMove: null,
    };
  }

  function targetCoords(s, mv) {
    const d = DIRS.find(item => item.key === mv);
    if (!d) return null;
    const nr = s.row + d.dr;
    const nc = s.col + d.dc;
    if (nr < 0 || nr >= s.grid.length || nc < 0 || nc >= s.grid[0].length) {
      return null;
    }
    return { row: nr, col: nc };
  }

  function legalMoves(s) {
    const moves = [];
    for (const d of DIRS) {
      const nr = s.row + d.dr;
      const nc = s.col + d.dc;
      if (
        nr >= 0 &&
        nr < s.grid.length &&
        nc >= 0 &&
        nc < s.grid[0].length &&
        !s.burned[nr][nc]
      ) {
        moves.push(d.key);
      }
    }
    return moves;
  }

  function applyMove(s, mv) {
    const legal = legalMoves(s);
    if (!legal.includes(mv)) {
      throw new Error(`Illegal move "${mv}" from (${s.row}, ${s.col})`);
    }

    const pos = targetCoords(s, mv);
    const burned = clone2D(s.burned);
    burned[pos.row][pos.col] = true;

    const tilePoints = s.grid[pos.row][pos.col];
    const next = {
      grid: s.grid,
      burned,
      row: pos.row,
      col: pos.col,
      turn: s.turn === 'MAX' ? 'MIN' : 'MAX',
      scoreMAX: s.scoreMAX + (s.turn === 'MAX' ? tilePoints : 0),
      scoreMIN: s.scoreMIN + (s.turn === 'MIN' ? tilePoints : 0),
      lastMove: null,
    };

    // If opponent has no legal moves left, mover gets the +3 trap bonus
    const trapped = legalMoves(next).length === 0;
    if (trapped) {
      if (s.turn === 'MAX') next.scoreMAX += TRAP_BONUS;
      else next.scoreMIN += TRAP_BONUS;
    }

    next.lastMove = {
      player: s.turn,
      move: mv,
      toRow: pos.row,
      toCol: pos.col,
      tilePoints,
      trapped,
    };

    return next;
  }

  function terminal(s) {
    return legalMoves(s).length === 0;
  }

  function utility(s) {
    return s.scoreMAX - s.scoreMIN;
  }

  // Heuristic evaluation from MAX's perspective when depth cutoff is reached
  function evaluate(s) {
    if (terminal(s)) return utility(s);
    const scoreDiff = s.scoreMAX - s.scoreMIN;
    const mobility = legalMoves(s).length;
    return scoreDiff + (s.turn === 'MAX' ? mobility : -mobility);
  }

  function minimax(s, depth, maximizing, nodes) {
    const counter = nodes || { count: 0 };
    counter.count++;

    if (terminal(s)) return { score: utility(s), move: null };
    if (depth <= 0) return { score: evaluate(s), move: null };

    const moves = legalMoves(s);
    let best = maximizing ? -Infinity : Infinity;
    let bestMove = moves[0];

    for (const m of moves) {
      const { score } = minimax(applyMove(s, m), depth - 1, !maximizing, counter);
      if (maximizing ? score > best : score < best) {
        best = score;
        bestMove = m;
      }
    }
    return { score: best, move: bestMove };
  }

  function alphabeta(s, depth, alpha, beta, maximizing, nodes) {
    const counter = nodes || { count: 0 };
    counter.count++;

    if (terminal(s)) return { score: utility(s), move: null };
    if (depth <= 0) return { score: evaluate(s), move: null };

    const moves = legalMoves(s);
    let bestMove = moves[0];

    if (maximizing) {
      let v = -Infinity;
      for (const m of moves) {
        const { score } = alphabeta(applyMove(s, m), depth - 1, alpha, beta, false, counter);
        if (score > v) {
          v = score;
          bestMove = m;
        }
        alpha = Math.max(alpha, v);
        if (alpha >= beta) break;
      }
      return { score: v, move: bestMove };
    } else {
      let v = Infinity;
      for (const m of moves) {
        const { score } = alphabeta(applyMove(s, m), depth - 1, alpha, beta, true, counter);
        if (score < v) {
          v = score;
          bestMove = m;
        }
        beta = Math.min(beta, v);
        if (alpha >= beta) break;
      }
      return { score: v, move: bestMove };
    }
  }

  // Worked paper example state: piece at (1,1) on the standard board with 5 open tiles left
  function createPaperTraceState() {
    const burned = [
      [true, false, true,  true],
      [true, true,  true,  true],
      [true, false, false, false],
      [true, false, true,  true],
    ];
    return createState({
      grid: DEFAULT_GRID,
      burned,
      row: 1,
      col: 1,
      turn: 'MAX',
      scoreMAX: 0,
      scoreMIN: 0,
    });
  }

  const api = {
    TRAP_BONUS,
    DEFAULT_GRID,
    DIRS,
    createState,
    createPaperTraceState,
    targetCoords,
    legalMoves,
    applyMove,
    terminal,
    utility,
    evaluate,
    minimax,
    alphabeta,
  };

  if (typeof window !== 'undefined') root.Phaethon = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
