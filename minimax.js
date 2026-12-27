(function (root) {
  function legalMoves(s) {
    if (!s.row.length) return [];
    if (s.row.length === 1) return ['L'];
    const m = [];
    if (!s.leftLocked)  m.push('L');
    if (!s.rightLocked) m.push('R');
    return m;
  }

  function applyMove(s, mv) {
    const row = s.row.slice();
    const taken = mv === 'L' ? row.shift() : row.pop();
    return {
      row,
      leftLocked:  mv === 'L',
      rightLocked: mv === 'R',
      turn: s.turn === 'MAX' ? 'MIN' : 'MAX',
      scoreMAX: s.scoreMAX + (s.turn === 'MAX' ? taken : 0),
      scoreMIN: s.scoreMIN + (s.turn === 'MIN' ? taken : 0),
    };
  }

  const terminal = s => s.row.length === 0;
  const utility  = s => s.scoreMAX - s.scoreMIN;

  function minimax(s, depth, maximizing, nodes) {
    nodes.count++;
    if (terminal(s) || depth === 0) return { score: utility(s), move: null };
    const moves = legalMoves(s).sort();
    let best = maximizing ? -Infinity : Infinity, bestMove = null;
    for (const m of moves) {
      const { score } = minimax(applyMove(s, m), depth - 1, !maximizing, nodes);
      if (maximizing ? score > best : score < best) { best = score; bestMove = m; }
    }
    return { score: best, move: bestMove };
  }

  function alphabeta(s, depth, alpha, beta, maximizing, nodes) {
    nodes.count++;
    if (terminal(s) || depth === 0) return { score: utility(s), move: null };
    const moves = legalMoves(s).sort();
    let bestMove = null;
    if (maximizing) {
      let v = -Infinity;
      for (const m of moves) {
        const { score } = alphabeta(applyMove(s, m), depth - 1, alpha, beta, false, nodes);
        if (score > v) { v = score; bestMove = m; }
        alpha = Math.max(alpha, v);
        if (alpha >= beta) break;
      }
      return { score: v, move: bestMove };
    } else {
      let v = Infinity;
      for (const m of moves) {
        const { score } = alphabeta(applyMove(s, m), depth - 1, alpha, beta, true, nodes);
        if (score < v) { v = score; bestMove = m; }
        beta = Math.min(beta, v);
        if (alpha >= beta) break;
      }
      return { score: v, move: bestMove };
    }
  }

  const api = { legalMoves, applyMove, terminal, utility, minimax, alphabeta };

  // Browser: attach to window
  if (typeof window !== 'undefined') root.RelaySplit = api;
  // Node: export for tests
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);