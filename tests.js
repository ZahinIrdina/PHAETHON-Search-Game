const RS = require('./minimax.js');
const assert = require('assert');

function fresh() {
  return { row:[3,9,1,2,8,4], leftLocked:false, rightLocked:false,
           turn:'MAX', scoreMAX:0, scoreMIN:0 };
}

// 1. Paper example: [3,9,1,2] depth 4 → MAX should take L, score 9
{
  const s = { row:[3,9,1,2], leftLocked:false, rightLocked:false,
              turn:'MAX', scoreMAX:0, scoreMIN:0 };
  const n = { count:0 };
  const r = RS.alphabeta(s, 4, -Infinity, Infinity, true, n);
  assert.strictEqual(r.move, 'L');
  assert.strictEqual(r.score, 9);
  console.log('PASS: paper example → move L, score 9, nodes', n.count);
}

// 2. Illegal move: locked end
{
  const s = { row:[9,1,2], leftLocked:true, rightLocked:false,
              turn:'MIN', scoreMAX:3, scoreMIN:0 };
  assert.deepStrictEqual(RS.legalMoves(s), ['R']);
  console.log('PASS: illegal L move rejected');
}

// 3. Terminal state
{
  const s = { row:[], leftLocked:false, rightLocked:false,
              turn:'MAX', scoreMAX:10, scoreMIN:4 };
  assert.strictEqual(RS.terminal(s), true);
  assert.strictEqual(RS.utility(s), 6);
  console.log('PASS: terminal detected, utility 6');
}

// 4. Minimax vs Alpha-Beta — same score, fewer nodes
{
  const n1 = { count:0 }, n2 = { count:0 };
  const a = RS.minimax(fresh(), 6, true, n1);
  const b = RS.alphabeta(fresh(), 6, -Infinity, Infinity, true, n2);
  assert.strictEqual(a.score, b.score);
  assert.ok(n2.count <= n1.count);
  console.log(`PASS: same score ${a.score}; Minimax ${n1.count} nodes, AlphaBeta ${n2.count} nodes`);
}

console.log('All tests passed.');