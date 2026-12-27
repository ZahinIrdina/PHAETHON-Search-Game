(function (root) {
  const MAX_HEAT = 10;
  const RESET_HEAT = 3;
  const INITIAL_ORBS = [4, 6, 3, 5, 2, 7, 4];
  const INITIAL_HEAT = 4;

  function createInitialState(orbs = INITIAL_ORBS, heat = INITIAL_HEAT) {
    return {
      orbs: orbs.slice(),
      heat,
      turn: 'MAX',
      scoreMAX: 0,
      scoreMIN: 0,
      lastAction: null,
    };
  }

  /**
   * Returns legal moves in deterministic order ['L', 'M', 'R']:
   * - 'L' (Leftmost orb, index 0): legal when >= 1 orb remains
   * - 'M' (2nd-from-Left / Inner Orbit, index 1): legal when >= 3 orbs remain
   * - 'R' (Rightmost orb, index len - 1): legal when >= 2 orbs remain
   */
  function legalMoves(s) {
    if (!s || !Array.isArray(s.orbs) || s.orbs.length === 0) return [];
    if (s.orbs.length === 1) return ['L'];
    if (s.orbs.length === 2) return ['L', 'R'];
    return ['L', 'M', 'R'];
  }

  function moveIndex(s, mv) {
    if (mv === 'L') return 0;
    if (mv === 'M') return 1;
    if (mv === 'R') return s.orbs.length - 1;
    return -1;
  }

  function applyMove(s, mv) {
    const allowed = legalMoves(s);
    if (!allowed.includes(mv)) {
      throw new Error(
        `Illegal move "${mv}" for state with ${s && s.orbs ? s.orbs.length : 0} orb(s). Legal: [${allowed.join(', ')}]`
      );
    }
    const orbs = s.orbs.slice();
    const idx = moveIndex(s, mv);
    const taken = orbs.splice(idx, 1)[0];
    const rawHeat = s.heat + taken;
    const scorched = rawHeat > MAX_HEAT;
    const delta = scorched ? -taken : taken;
    const heat = scorched ? RESET_HEAT : rawHeat;

    return {
      orbs,
      heat,
      turn: s.turn === 'MAX' ? 'MIN' : 'MAX',
      scoreMAX: s.scoreMAX + (s.turn === 'MAX' ? delta : 0),
      scoreMIN: s.scoreMIN + (s.turn === 'MIN' ? delta : 0),
      lastAction: {
        player: s.turn,
        move: mv,
        orb: taken,
        scorched,
        delta,
        prevHeat: s.heat,
        newHeat: heat,
      },
    };
  }

  function terminal(s) {
    return s.orbs.length === 0;
  }

  function utility(s) {
    return s.scoreMAX - s.scoreMIN;
  }

  /**
   * Heuristic evaluation from MAX's perspective for non-terminal cutoff states (depth === 0):
   * - Base term: current score difference (scoreMAX - scoreMIN)
   * - Heat-trap term: if every legal move forces a Solar Scorch (heat + minLegalOrb > 10),
   *   the active player suffers an unavoidable penalty of at least minLegalOrb.
   * - High-heat pressure: if heat >= 8 without guaranteed scorch, slight penalty (-1) to active turn.
   */
  function evaluate(s) {
    if (terminal(s)) return utility(s);
    const diff = s.scoreMAX - s.scoreMIN;
    const moves = legalMoves(s);
    const legalVals = moves.map(m => s.orbs[moveIndex(s, m)]);
    const minOrb = Math.min(...legalVals);

    let heatTerm = 0;
    if (s.heat + minOrb > MAX_HEAT) {
      heatTerm = s.turn === 'MIN' ? minOrb : -minOrb;
    } else if (s.heat >= 8) {
      heatTerm = s.turn === 'MIN' ? 1 : -1;
    }
    return diff + heatTerm;
  }

  function minimax(s, depth, maximizing, nodes) {
    const counter = nodes || { count: 0 };
    counter.count++;

    // Handle terminal states first, then depth cutoff
    if (terminal(s)) return { score: utility(s), move: null };
    if (depth <= 0) return { score: evaluate(s), move: null };

    const moves = legalMoves(s);
    let best = maximizing ? -Infinity : Infinity;
    let bestMove = moves[0] || null;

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

    // Handle terminal states first, then depth cutoff
    if (terminal(s)) return { score: utility(s), move: null };
    if (depth <= 0) return { score: evaluate(s), move: null };

    const moves = legalMoves(s);
    let bestMove = moves[0] || null;

    if (maximizing) {
      let v = -Infinity;
      for (const m of moves) {
        const { score } = alphabeta(applyMove(s, m), depth - 1, alpha, beta, false, counter);
        if (score > v) {
          v = score;
          bestMove = m;
        }
        alpha = Math.max(alpha, v);
        if (alpha >= beta) break; // Beta cutoff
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
        if (alpha >= beta) break; // Alpha cutoff
      }
      return { score: v, move: bestMove };
    }
  }

  const api = {
    MAX_HEAT,
    RESET_HEAT,
    INITIAL_ORBS,
    INITIAL_HEAT,
    createInitialState,
    legalMoves,
    moveIndex,
    applyMove,
    terminal,
    utility,
    evaluate,
    minimax,
    alphabeta,
  };

  if (typeof window !== 'undefined') {
    root.PhaethonChariot = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
