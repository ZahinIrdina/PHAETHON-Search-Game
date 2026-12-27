const PC = require('./minimax.js');
const assert = require('assert');

// 1. Paper trace example: orbs [6, 3, 5], heat 5, MAX to move
//    - Move 'L' (6): 5+6=11 > 10 (SCORCH! MAX -6, heat->3) => terminal utility -14
//    - Move 'M' (3): 5+3=8 <= 10 (MAX +3, heat->8, traps MIN!) => terminal utility +14
//    - Move 'R' (5): 5+5=10 <= 10 (MAX +5, heat->10); MIN tries 'L'(6) -> +14 => beta=14 <= alpha=14 => PRUNES 'R'(3)!
{
  const s = PC.createInitialState([6, 3, 5], 5);
  const nMM = { count: 0 };
  const nAB = { count: 0 };
  const rMM = PC.minimax(s, 4, true, nMM);
  const rAB = PC.alphabeta(s, 4, -Infinity, Infinity, true, nAB);

  assert.strictEqual(rAB.move, 'M');
  assert.strictEqual(rAB.score, 14);
  assert.strictEqual(rMM.move, 'M');
  assert.strictEqual(rMM.score, 14);
  assert.strictEqual(nMM.count, 16);
  assert.strictEqual(nAB.count, 14); // 2 nodes pruned on branch R -> R
  console.log(
    `PASS [1. Paper Example]: move=${rAB.move}, score=${rAB.score}, Minimax=${nMM.count} nodes, AlphaBeta=${nAB.count} nodes (pruned ${nMM.count - nAB.count} nodes)`
  );
}

// 2. Illegal move detection & rejection
{
  const twoOrbs = PC.createInitialState([6, 5], 8);
  assert.deepStrictEqual(PC.legalMoves(twoOrbs), ['L', 'R']);
  assert.throws(() => PC.applyMove(twoOrbs, 'M'), /Illegal move "M"/);

  const oneOrb = PC.createInitialState([5], 3);
  assert.deepStrictEqual(PC.legalMoves(oneOrb), ['L']);
  assert.throws(() => PC.applyMove(oneOrb, 'R'), /Illegal move "R"/);
  console.log('PASS [2. Illegal Moves]: "M" rejected on 2 orbs; "R" rejected on 1 orb');
}

// 3. Exact threshold edge case (heat + orb === 10 is SAFE) vs Solar Scorch (> 10)
{
  const s = PC.createInitialState([6, 3, 5], 5);
  const exactTen = PC.applyMove(s, 'R'); // 5 + 5 = 10 (Safe)
  assert.strictEqual(exactTen.heat, 10);
  assert.strictEqual(exactTen.scoreMAX, 5);
  assert.strictEqual(exactTen.lastAction.scorched, false);

  const scorchState = PC.applyMove(s, 'L'); // 5 + 6 = 11 > 10 (Scorch!)
  assert.strictEqual(scorchState.heat, 3);
  assert.strictEqual(scorchState.scoreMAX, -6);
  assert.strictEqual(scorchState.lastAction.scorched, true);
  console.log('PASS [3. Heat Threshold & Scorch]: heat=10 safe (+5), heat=11 scorches (-6, reset to 3)');
}

// 4. Terminal state detection & utility
{
  const termState = {
    orbs: [],
    heat: 6,
    turn: 'MIN',
    scoreMAX: 15,
    scoreMIN: 4,
    lastAction: null,
  };
  assert.strictEqual(PC.terminal(termState), true);
  assert.strictEqual(PC.utility(termState), 11);
  // Terminal check must fire even when depth === 0
  const n = { count: 0 };
  const res = PC.alphabeta(termState, 0, -Infinity, Infinity, false, n);
  assert.strictEqual(res.score, 11);
  assert.strictEqual(res.move, null);
  console.log('PASS [4. Terminal State]: terminal detected first, utility = 11');
}

// 5. Cutoff state & heuristic evaluation from MAX's perspective
{
  // MIN is to move with heat=8 and remaining orbs [6, 5] -> every legal move scorches MIN (minOrb = 5)
  const trapCutoff = {
    orbs: [6, 5],
    heat: 8,
    turn: 'MIN',
    scoreMAX: 3,
    scoreMIN: 0,
    lastAction: null,
  };
  // Base diff = 3 - 0 = 3; MIN faces unavoidable scorch of at least 5 => evaluate = 3 + 5 = 8
  assert.strictEqual(PC.evaluate(trapCutoff), 8);

  // Depth-limited search (cutoff depth = 2) on full 7-orb board
  const start = PC.createInitialState();
  const nCutMM = { count: 0 };
  const nCutAB = { count: 0 };
  const cutMM = PC.minimax(start, 2, true, nCutMM);
  const cutAB = PC.alphabeta(start, 2, -Infinity, Infinity, true, nCutAB);
  assert.strictEqual(cutMM.score, cutAB.score);
  assert.strictEqual(cutMM.move, cutAB.move);
  assert.ok(nCutAB.count < nCutMM.count);
  console.log(
    `PASS [5. Cutoff State (depth=2)]: move=${cutAB.move}, heuristic score=${cutAB.score}, Minimax=${nCutMM.count} nodes, AlphaBeta=${nCutAB.count} nodes`
  );
}

// 6. Full benchmark: Minimax vs Alpha-Beta at GUI search depth (depth = 6) on initial 7-orb board
{
  const start = PC.createInitialState(); // [4, 6, 3, 5, 2, 7, 4], heat = 4
  const n1 = { count: 0 };
  const n2 = { count: 0 };
  const mm = PC.minimax(start, 6, true, n1);
  const ab = PC.alphabeta(start, 6, -Infinity, Infinity, true, n2);

  assert.strictEqual(mm.score, ab.score);
  assert.strictEqual(mm.move, ab.move);
  assert.ok(n2.count < n1.count);
  const savedPct = (((n1.count - n2.count) / n1.count) * 100).toFixed(1);
  console.log(
    `PASS [6. Depth-6 Comparison]: move=${ab.move}, score=${ab.score}; Minimax=${n1.count} nodes vs AlphaBeta=${n2.count} nodes (${savedPct}% pruned)`
  );
}

console.log('All Phaethon Chariot engine tests passed!');
